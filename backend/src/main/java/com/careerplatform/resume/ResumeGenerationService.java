package com.careerplatform.resume;

import static com.careerplatform.resume.ResumeDTO.*;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.careerplatform.ai.AIProperties;
import com.careerplatform.ai.AIProviderNotConfiguredException;
import com.careerplatform.ai.AIResult;
import com.careerplatform.ai.AIService;
import com.careerplatform.ai.AIUsage;
import com.careerplatform.ai.AIUsageRepository;
import com.careerplatform.ai.PromptService;
import com.careerplatform.candidate.Candidate;
import com.careerplatform.candidate.CandidateEducation;
import com.careerplatform.candidate.CandidateExperience;
import com.careerplatform.candidate.CandidateProject;
import com.careerplatform.common.NotFoundException;
import com.careerplatform.reference.ContentHashService;
import com.careerplatform.resume.ResumeEnums.ResumeMode;
import com.careerplatform.resume.ResumeEnums.ResumeStatus;
import com.careerplatform.targetjob.TargetJobEnums.AnalysisStatus;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class ResumeGenerationService {
    private final ResumeRepository resumes;
    private final ResumeGenerationPlanRepository plans;
    private final ResumeContentRepository contents;
    private final ResumeVersionRepository versions;
    private final ResumeGenerationCacheRepository cache;
    private final ResumeContextBuilder contexts;
    private final ResumeValidationService validator;
    private final AIService ai;
    private final AIProperties aiProperties;
    private final PromptService prompts;
    private final ContentHashService hashes;
    private final ObjectMapper objectMapper;
    private final AIUsageRepository usageRepository;

    public ResumeGenerationService(ResumeRepository resumes, ResumeGenerationPlanRepository plans,
            ResumeContentRepository contents, ResumeVersionRepository versions, ResumeGenerationCacheRepository cache,
            ResumeContextBuilder contexts, ResumeValidationService validator, AIService ai, AIProperties aiProperties,
            PromptService prompts, ContentHashService hashes, ObjectMapper objectMapper, AIUsageRepository usageRepository) {
        this.resumes = resumes;
        this.plans = plans;
        this.contents = contents;
        this.versions = versions;
        this.cache = cache;
        this.contexts = contexts;
        this.validator = validator;
        this.ai = ai;
        this.aiProperties = aiProperties;
        this.prompts = prompts;
        this.hashes = hashes;
        this.objectMapper = objectMapper;
        this.usageRepository = usageRepository;
    }

    @Transactional
    public ResumeGenerationResult generate(UUID resumeId) {
        Resume resume = findResume(resumeId);
        if (resume.getStatus() == ResumeStatus.GENERATING) {
            throw new IllegalStateException("Resume generation is already running.");
        }
        ResumeGenerationPlan plan = findPlan(resumeId);
        if (plan.getMode() == ResumeMode.TARGET_JD && plan.getTargetJob() == null) {
            throw new IllegalArgumentException("Target JD resume generation requires a target job.");
        }
        if (plan.getTargetJob() != null && plan.getTargetJob().getAnalysisStatus() == AnalysisStatus.FAILED) {
            throw new IllegalArgumentException("Target job analysis must be available before generation.");
        }
        resume.setStatus(ResumeStatus.GENERATING);
        resume.setGenerationError(null);

        List<String> completed = new ArrayList<>();
        List<GenerationSectionError> errors = new ArrayList<>();
        boolean cacheUsed = false;
        Map<String, Object> document = deterministicShell(resume, plan);
        List<CandidateExperience> selectedExperiences = contexts.selectedExperiences(plan.getCandidate(), plan);
        List<CandidateProject> selectedProjects = contexts.selectedProjects(plan.getCandidate(), plan);

        try {
            SectionResult summary = generateSummary(resume, plan, false);
            document.put("summary", summary.output().get("summary"));
            completed.add("summary");
            cacheUsed = cacheUsed || summary.cacheHit();
        } catch (RuntimeException exception) {
            errors.add(new GenerationSectionError("summary", null, safeMessage(exception)));
        }

        List<Map<String, Object>> experienceContent = new ArrayList<>();
        for (CandidateExperience experience : selectedExperiences) {
            try {
                SectionResult section = generateExperience(resume, plan, experience, false);
                experienceContent.add(experienceDocument(experience, section.output()));
                completed.add("experience:" + experience.getId());
                cacheUsed = cacheUsed || section.cacheHit();
            } catch (RuntimeException exception) {
                experienceContent.add(experienceDocument(experience, Map.of("bullets", List.of())));
                errors.add(new GenerationSectionError("experience", experience.getId().toString(), safeMessage(exception)));
            }
        }
        document.put("experience", experienceContent);

        List<Map<String, Object>> projectContent = new ArrayList<>();
        for (CandidateProject project : selectedProjects) {
            try {
                SectionResult section = generateProject(resume, plan, project, false);
                projectContent.add(projectDocument(project, section.output()));
                completed.add("project:" + project.getId());
                cacheUsed = cacheUsed || section.cacheHit();
            } catch (RuntimeException exception) {
                projectContent.add(projectDocument(project, Map.of("bullets", List.of())));
                errors.add(new GenerationSectionError("project", project.getId().toString(), safeMessage(exception)));
            }
        }
        document.put("projects", projectContent);

        Map<String, Object> validation = validator.validationJson(errors.stream().map(GenerationSectionError::message).toList());
        ResumeContent content = saveContent(resume, document, validation);
        if (errors.isEmpty()) {
            resume.setStatus(ResumeStatus.GENERATED);
            createVersion(resume, document);
        } else {
            resume.setStatus(ResumeStatus.GENERATION_FAILED);
            resume.setGenerationError(errors.size() + " section(s) failed during generation.");
        }
        return new ResumeGenerationResult(resume.getId(), resume.getStatus(), toResponse(content), completed, errors, cacheUsed);
    }

    @Transactional(readOnly = true)
    public ResumeContentResponse getContent(UUID resumeId) {
        return toResponse(contents.findByResumeId(resumeId)
                .orElseThrow(() -> new NotFoundException("RESUME_CONTENT_NOT_FOUND", "Resume content could not be found.")));
    }

    @Transactional(readOnly = true)
    public List<ResumeVersionResponse> versions(UUID resumeId) {
        return versions.findByResumeIdOrderByVersionNumberDesc(resumeId).stream().map(this::toResponse).toList();
    }

    @Transactional
    public ResumeContentResponse regenerateSummary(UUID resumeId) {
        Resume resume = findResume(resumeId);
        ResumeGenerationPlan plan = findPlan(resumeId);
        SectionResult section = generateSummary(resume, plan, true);
        ResumeContent content = currentOrEmpty(resume);
        content.getContentJson().put("summary", section.output().get("summary"));
        return toResponse(contents.save(content));
    }

    @Transactional
    public ResumeContentResponse regenerateExperience(UUID resumeId, UUID experienceId) {
        Resume resume = findResume(resumeId);
        ResumeGenerationPlan plan = findPlan(resumeId);
        CandidateExperience experience = contexts.selectedExperiences(plan.getCandidate(), plan).stream()
                .filter(item -> item.getId().equals(experienceId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("EXPERIENCE_NOT_FOUND", "Selected experience could not be found."));
        SectionResult section = generateExperience(resume, plan, experience, true);
        ResumeContent content = currentOrEmpty(resume);
        replaceById(content.getContentJson(), "experience", experience.getId().toString(), experienceDocument(experience, section.output()));
        return toResponse(contents.save(content));
    }

    @Transactional
    public ResumeContentResponse regenerateProject(UUID resumeId, UUID projectId) {
        Resume resume = findResume(resumeId);
        ResumeGenerationPlan plan = findPlan(resumeId);
        CandidateProject project = contexts.selectedProjects(plan.getCandidate(), plan).stream()
                .filter(item -> item.getId().equals(projectId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("PROJECT_NOT_FOUND", "Selected project could not be found."));
        SectionResult section = generateProject(resume, plan, project, true);
        ResumeContent content = currentOrEmpty(resume);
        replaceById(content.getContentJson(), "projects", project.getId().toString(), projectDocument(project, section.output()));
        return toResponse(contents.save(content));
    }

    private SectionResult generateSummary(Resume resume, ResumeGenerationPlan plan, boolean force) {
        Map<String, Object> context = contexts.summaryContext(resume, plan);
        SectionResult result = generate("RESUME_SUMMARY", PromptService.RESUME_SUMMARY_VERSION, prompts.resumeSummaryPrompt(), context, force, resume, plan);
        String summary = string(result.output().get("summary"));
        List<String> issues = validator.validateSummary(summary, contexts.selectedSkills(plan.getCandidate(), plan),
                contexts.selectedExperiences(plan.getCandidate(), plan), contexts.selectedProjects(plan.getCandidate(), plan));
        if (!issues.isEmpty()) {
            throw new IllegalArgumentException(String.join("; ", issues));
        }
        return result;
    }

    private SectionResult generateExperience(Resume resume, ResumeGenerationPlan plan, CandidateExperience experience, boolean force) {
        Map<String, Object> context = contexts.experienceContext(resume, plan, experience);
        SectionResult result = generate("RESUME_EXPERIENCE", PromptService.RESUME_EXPERIENCE_VERSION, prompts.resumeExperiencePrompt(), context, force, resume, plan);
        String text = bulletsText(result.output());
        List<String> issues = validator.validateExperience(text, experience, contexts.selectedSkills(plan.getCandidate(), plan));
        if (!issues.isEmpty()) {
            throw new IllegalArgumentException(String.join("; ", issues));
        }
        return result;
    }

    private SectionResult generateProject(Resume resume, ResumeGenerationPlan plan, CandidateProject project, boolean force) {
        Map<String, Object> context = contexts.projectContext(resume, plan, project);
        SectionResult result = generate("RESUME_PROJECT", PromptService.RESUME_PROJECT_VERSION, prompts.resumeProjectPrompt(), context, force, resume, plan);
        String text = string(result.output().get("description")) + " " + bulletsText(result.output());
        List<String> issues = validator.validateProject(text, project, contexts.selectedSkills(plan.getCandidate(), plan));
        if (!issues.isEmpty()) {
            throw new IllegalArgumentException(String.join("; ", issues));
        }
        return result;
    }

    private SectionResult generate(String operation, String promptVersion, String prompt, Map<String, Object> context,
            boolean force, Resume resume, ResumeGenerationPlan plan) {
        String model = aiProperties.getResumeGenerationModel();
        String inputHash = hashes.sha256(write(context), promptVersion + model + operation);
        if (!force) {
            var cached = cache.findByOperationAndInputHashAndPromptVersionAndModel(operation, inputHash, promptVersion, model);
            if (cached.isPresent()) {
                recordUsage(operation, new AIResult(cached.get().getOutputJson(), model, 0, 0, 0), resume, plan, true);
                return new SectionResult(new LinkedHashMap<>(cached.get().getOutputJson()), true);
            }
        }
        AIResult result = ai.generateResumeSection(prompt, context, model);
        ResumeGenerationCache cached = new ResumeGenerationCache();
        cached.setOperation(operation);
        cached.setInputHash(inputHash);
        cached.setPromptVersion(promptVersion);
        cached.setModel(model);
        cached.setOutputJson(result.json());
        cache.save(cached);
        recordUsage(operation, result, resume, plan, false);
        return new SectionResult(result.json(), false);
    }

    private Map<String, Object> deterministicShell(Resume resume, ResumeGenerationPlan plan) {
        Candidate candidate = plan.getCandidate();
        Map<String, Object> document = new LinkedHashMap<>();
        document.put("contact", Map.of(
                "name", candidate.getFirstName() + " " + candidate.getLastName(),
                "email", value(candidate.getEmail()),
                "phone", value(candidate.getPhone()),
                "location", value(candidate.getLocation()),
                "linkedIn", value(candidate.getLinkedin()),
                "gitHub", value(candidate.getGithub()),
                "portfolio", value(candidate.getPortfolio())));
        document.put("designation", plan.getProfile().getDesignation());
        document.put("skills", contexts.selectedSkills(candidate, plan).stream().map(skill -> Map.of("name", skill.getName(), "category", value(skill.getCategory()))).toList());
        document.put("education", candidate.getEducation().stream().map(this::educationDocument).toList());
        document.put("certifications", List.of());
        document.put("customSections", List.of());
        document.put("template", Map.of("id", value(plan.getTemplateId()), "settings", plan.getTemplateSettings()));
        document.put("generationVersion", PromptService.RESUME_DOCUMENT_VERSION);
        return document;
    }

    private Map<String, Object> educationDocument(CandidateEducation education) {
        return Map.of("id", education.getId().toString(), "institution", education.getInstitution(), "degree", education.getDegree(),
                "fieldOfStudy", value(education.getFieldOfStudy()), "endDate", education.getEndDate() == null ? "" : education.getEndDate().toString());
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> experienceDocument(CandidateExperience experience, Map<String, Object> generated) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", experience.getId().toString());
        item.put("company", experience.getCompany());
        item.put("designation", experience.getDesignation());
        item.put("location", value(experience.getLocation()));
        item.put("startDate", experience.getStartDate() == null ? "" : experience.getStartDate().toString());
        item.put("endDate", experience.getEndDate() == null ? "" : experience.getEndDate().toString());
        item.put("currentlyWorking", experience.isCurrentlyWorking());
        item.put("bullets", generated.getOrDefault("bullets", List.of()));
        return item;
    }

    private Map<String, Object> projectDocument(CandidateProject project, Map<String, Object> generated) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", project.getId().toString());
        item.put("name", project.getProjectName());
        item.put("description", generated.getOrDefault("description", value(project.getDescription())));
        item.put("technologies", project.getTechnologies());
        item.put("bullets", generated.getOrDefault("bullets", List.of()));
        return item;
    }

    private ResumeContent saveContent(Resume resume, Map<String, Object> document, Map<String, Object> validation) {
        ResumeContent content = contents.findByResumeId(resume.getId()).orElseGet(ResumeContent::new);
        content.setResume(resume);
        content.setContentJson(document);
        content.setGenerationVersion(PromptService.RESUME_DOCUMENT_VERSION);
        content.setValidationJson(validation);
        return contents.save(content);
    }

    private void createVersion(Resume resume, Map<String, Object> document) {
        if (versions.countByResumeId(resume.getId()) > 0) {
            return;
        }
        ResumeVersion version = new ResumeVersion();
        version.setResume(resume);
        version.setVersionNumber(1);
        version.setLabel("V1 - Initial Generation");
        version.setCreatedByType("AI");
        version.setContentJson(document);
        versions.save(version);
    }

    private ResumeContent currentOrEmpty(Resume resume) {
        return contents.findByResumeId(resume.getId()).orElseGet(() -> {
            ResumeContent content = new ResumeContent();
            content.setResume(resume);
            content.setGenerationVersion(PromptService.RESUME_DOCUMENT_VERSION);
            content.setContentJson(new LinkedHashMap<>());
            content.setValidationJson(Map.of("valid", true, "issues", List.of()));
            return content;
        });
    }

    @SuppressWarnings("unchecked")
    private void replaceById(Map<String, Object> document, String key, String id, Map<String, Object> replacement) {
        List<Map<String, Object>> current = document.get(key) instanceof List<?> list
                ? list.stream().filter(Map.class::isInstance).map(item -> (Map<String, Object>) item).toList()
                : List.of();
        List<Map<String, Object>> next = new ArrayList<>();
        boolean replaced = false;
        for (Map<String, Object> item : current) {
            if (id.equals(String.valueOf(item.get("id")))) {
                next.add(replacement);
                replaced = true;
            } else {
                next.add(item);
            }
        }
        if (!replaced) {
            next.add(replacement);
        }
        document.put(key, next);
    }

    @SuppressWarnings("unchecked")
    private String bulletsText(Map<String, Object> output) {
        Object value = output.get("bullets");
        if (!(value instanceof List<?> list)) {
            return "";
        }
        return String.join(" ", list.stream().filter(Map.class::isInstance)
                .map(item -> string(((Map<String, Object>) item).get("text"))).toList());
    }

    private void recordUsage(String operation, AIResult result, Resume resume, ResumeGenerationPlan plan, boolean cacheHit) {
        AIUsage usage = new AIUsage();
        usage.setOperation(operation);
        usage.setModel(result.model());
        usage.setInputTokens(result.inputTokens());
        usage.setOutputTokens(result.outputTokens());
        usage.setResumeId(resume.getId());
        usage.setCandidateId(plan.getCandidate().getId());
        usage.setProfileId(plan.getProfile().getId());
        usage.setTargetJobId(plan.getTargetJob() == null ? null : plan.getTargetJob().getId());
        usage.setCacheHit(cacheHit);
        usage.setDurationMs(result.durationMs());
        usageRepository.save(usage);
    }

    private Resume findResume(UUID id) {
        return resumes.findById(id).orElseThrow(() -> new NotFoundException("RESUME_NOT_FOUND", "Resume could not be found."));
    }

    private ResumeGenerationPlan findPlan(UUID resumeId) {
        return plans.findByResumeId(resumeId).orElseThrow(() -> new NotFoundException("GENERATION_PLAN_NOT_FOUND", "Resume generation plan could not be found."));
    }

    private ResumeContentResponse toResponse(ResumeContent content) {
        return new ResumeContentResponse(content.getId(), content.getResume().getId(), new LinkedHashMap<>(content.getContentJson()),
                content.getGenerationVersion(), content.getRevision(), new LinkedHashMap<>(content.getValidationJson()), content.getCreatedAt(), content.getUpdatedAt());
    }

    private ResumeVersionResponse toResponse(ResumeVersion version) {
        return new ResumeVersionResponse(version.getId(), version.getResume().getId(), version.getVersionNumber(),
                version.getLabel(), version.getCreatedByType(), new LinkedHashMap<>(version.getContentJson()), version.getCreatedAt());
    }

    private String write(Map<String, Object> value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception exception) {
            return value.toString();
        }
    }

    private String string(Object value) {
        return value instanceof String text ? text : "";
    }

    private String value(String value) {
        return value == null ? "" : value;
    }

    private String safeMessage(RuntimeException exception) {
        if (exception instanceof AIProviderNotConfiguredException) {
            return "AI resume generation is not configured.";
        }
        String message = exception.getMessage();
        return message == null || message.isBlank() ? "Section generation failed." : message;
    }

    private record SectionResult(Map<String, Object> output, boolean cacheHit) {}
}
