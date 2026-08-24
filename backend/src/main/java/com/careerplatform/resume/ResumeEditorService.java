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
import com.careerplatform.ai.AIResult;
import com.careerplatform.ai.AIService;
import com.careerplatform.ai.AIUsage;
import com.careerplatform.ai.AIUsageRepository;
import com.careerplatform.ai.PromptService;
import com.careerplatform.candidate.CandidateExperience;
import com.careerplatform.candidate.CandidateProject;
import com.careerplatform.common.NotFoundException;
import com.careerplatform.reference.ContentHashService;
import com.careerplatform.resume.ResumeEnums.ResumeStatus;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class ResumeEditorService {
    private final ResumeRepository resumes;
    private final ResumeContentRepository contents;
    private final ResumeVersionRepository versions;
    private final ResumeGenerationPlanRepository plans;
    private final ResumeGenerationCacheRepository cache;
    private final ResumeContextBuilder contexts;
    private final ResumeValidationService validator;
    private final AIService ai;
    private final AIProperties aiProperties;
    private final PromptService prompts;
    private final ContentHashService hashes;
    private final ObjectMapper objectMapper;
    private final AIUsageRepository usageRepository;

    public ResumeEditorService(ResumeRepository resumes, ResumeContentRepository contents,
            ResumeVersionRepository versions, ResumeGenerationPlanRepository plans, ResumeGenerationCacheRepository cache,
            ResumeContextBuilder contexts, ResumeValidationService validator, AIService ai, AIProperties aiProperties,
            PromptService prompts, ContentHashService hashes, ObjectMapper objectMapper, AIUsageRepository usageRepository) {
        this.resumes = resumes;
        this.contents = contents;
        this.versions = versions;
        this.plans = plans;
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
    public ResumeContentResponse updateContent(UUID resumeId, ResumeContentUpdateRequest request) {
        Resume resume = findResume(resumeId);
        ResumeContent content = contents.findByResumeId(resumeId)
                .orElseThrow(() -> new NotFoundException("RESUME_CONTENT_NOT_FOUND", "Resume content could not be found."));
        if (content.getRevision() != request.expectedRevision()) {
            throw new IllegalStateException("Resume content was updated elsewhere. Reload before saving.");
        }
        content.setContentJson(request.document());
        content.setValidationJson(request.validation() == null ? Map.of("valid", true, "issues", List.of()) : request.validation());
        content.incrementRevision();
        if (resume.getStatus() == ResumeStatus.FINAL || resume.getStatus() == ResumeStatus.GENERATED) {
            resume.setStatus(ResumeStatus.EDITING);
        }
        return toResponse(contents.save(content));
    }

    @Transactional
    public ResumeVersionResponse createVersion(UUID resumeId, VersionCreateRequest request) {
        Resume resume = findResume(resumeId);
        ResumeContent content = contents.findByResumeId(resumeId)
                .orElseThrow(() -> new NotFoundException("RESUME_CONTENT_NOT_FOUND", "Resume content could not be found."));
        return toResponse(saveVersion(resume, content.getContentJson(), label(request), "USER"));
    }

    @Transactional(readOnly = true)
    public ResumeVersionResponse getVersion(UUID resumeId, UUID versionId) {
        return toResponse(versions.findByIdAndResumeId(versionId, resumeId)
                .orElseThrow(() -> new NotFoundException("RESUME_VERSION_NOT_FOUND", "Resume version could not be found.")));
    }

    @Transactional
    public ResumeContentResponse restoreVersion(UUID resumeId, UUID versionId) {
        Resume resume = findResume(resumeId);
        ResumeContent content = contents.findByResumeId(resumeId)
                .orElseThrow(() -> new NotFoundException("RESUME_CONTENT_NOT_FOUND", "Resume content could not be found."));
        ResumeVersion version = versions.findByIdAndResumeId(versionId, resumeId)
                .orElseThrow(() -> new NotFoundException("RESUME_VERSION_NOT_FOUND", "Resume version could not be found."));
        saveVersion(resume, content.getContentJson(), "Snapshot Before Restore", "SYSTEM");
        content.setContentJson(new LinkedHashMap<>(version.getContentJson()));
        content.incrementRevision();
        resume.setStatus(ResumeStatus.EDITING);
        return toResponse(contents.save(content));
    }

    @Transactional
    public ResumeAIEditSuggestionResponse suggestEdit(UUID resumeId, ResumeAIEditRequest request) {
        Resume resume = findResume(resumeId);
        ResumeGenerationPlan plan = plans.findByResumeId(resumeId)
                .orElseThrow(() -> new NotFoundException("GENERATION_PLAN_NOT_FOUND", "Resume generation plan could not be found."));
        ResumeContent content = contents.findByResumeId(resumeId)
                .orElseThrow(() -> new NotFoundException("RESUME_CONTENT_NOT_FOUND", "Resume content could not be found."));
        EditTarget target = target(content.getContentJson(), request);
        Map<String, Object> context = new LinkedHashMap<>();
        context.put("sectionType", "ai-edit");
        context.put("operation", request.operation());
        context.put("currentText", target.text());
        context.put("resumeId", resumeId.toString());
        context.put("sourceFactIds", target.sourceFactIds());
        context.put("keywords", target.keywords());
        context.put("supportingContext", supportingContext(resume, plan, request));

        String promptVersion = promptVersion(request.operation());
        String model = aiProperties.getResumeGenerationModel();
        String inputHash = hashes.sha256(write(context), promptVersion + model + request.operation());
        Map<String, Object> output;
        boolean cacheHit = false;
        var cached = cache.findByOperationAndInputHashAndPromptVersionAndModel(request.operation(), inputHash, promptVersion, model);
        if (cached.isPresent()) {
            output = new LinkedHashMap<>(cached.get().getOutputJson());
            cacheHit = true;
            recordUsage(request.operation(), new AIResult(output, model, 0, 0, 0), resume, plan, true);
        } else {
            AIResult result = ai.generateResumeSection(prompts.resumeEditPrompt(request.operation()), context, model);
            output = result.json();
            ResumeGenerationCache entry = new ResumeGenerationCache();
            entry.setOperation(request.operation());
            entry.setInputHash(inputHash);
            entry.setPromptVersion(promptVersion);
            entry.setModel(model);
            entry.setOutputJson(output);
            cache.save(entry);
            recordUsage(request.operation(), result, resume, plan, false);
        }

        String suggestion = string(output.get("text"));
        List<String> issues = validateSuggestion(suggestion, request, plan);
        return new ResumeAIEditSuggestionResponse(UUID.randomUUID(), request.operation(), target.text(), suggestion,
                target.sourceFactIds(), strings(output.get("keywordsUsed")), issues.isEmpty() ? "VALID" : "INVALID", issues);
    }

    private Map<String, Object> supportingContext(Resume resume, ResumeGenerationPlan plan, ResumeAIEditRequest request) {
        if (request.experienceId() != null) {
            return contexts.selectedExperiences(plan.getCandidate(), plan).stream()
                    .filter(item -> item.getId().equals(request.experienceId()))
                    .findFirst()
                    .map(experience -> contexts.experienceContext(resume, plan, experience))
                    .orElseGet(LinkedHashMap::new);
        }
        if (request.projectId() != null) {
            return contexts.selectedProjects(plan.getCandidate(), plan).stream()
                    .filter(item -> item.getId().equals(request.projectId()))
                    .findFirst()
                    .map(project -> contexts.projectContext(resume, plan, project))
                    .orElseGet(LinkedHashMap::new);
        }
        return contexts.summaryContext(resume, plan);
    }

    private List<String> validateSuggestion(String suggestion, ResumeAIEditRequest request, ResumeGenerationPlan plan) {
        if ("SUMMARY".equalsIgnoreCase(request.sectionType())) {
            return validator.validateSummary(suggestion, contexts.selectedSkills(plan.getCandidate(), plan),
                    contexts.selectedExperiences(plan.getCandidate(), plan), contexts.selectedProjects(plan.getCandidate(), plan));
        }
        if (request.experienceId() != null) {
            CandidateExperience experience = contexts.selectedExperiences(plan.getCandidate(), plan).stream()
                    .filter(item -> item.getId().equals(request.experienceId())).findFirst().orElse(null);
            return experience == null ? List.of("Experience context was not found.") : validator.validateExperience(suggestion, experience, List.of());
        }
        if (request.projectId() != null) {
            CandidateProject project = contexts.selectedProjects(plan.getCandidate(), plan).stream()
                    .filter(item -> item.getId().equals(request.projectId())).findFirst().orElse(null);
            return project == null ? List.of("Project context was not found.") : validator.validateProject(suggestion, project, List.of());
        }
        return List.of();
    }

    @SuppressWarnings("unchecked")
    private EditTarget target(Map<String, Object> document, ResumeAIEditRequest request) {
        if ("SUMMARY".equalsIgnoreCase(request.sectionType())) {
            return new EditTarget(string(document.get("summary")), List.of(), List.of());
        }
        String collection = request.projectId() == null ? "experience" : "projects";
        String sourceId = request.projectId() == null ? string(request.experienceId()) : string(request.projectId());
        List<Map<String, Object>> items = document.get(collection) instanceof List<?> list
                ? list.stream().filter(Map.class::isInstance).map(item -> (Map<String, Object>) item).toList()
                : List.of();
        Map<String, Object> item = items.stream().filter(row -> sourceId.equals(string(row.get("id")))).findFirst()
                .orElseThrow(() -> new NotFoundException("RESUME_CONTENT_TARGET_NOT_FOUND", "Resume edit target could not be found."));
        List<Map<String, Object>> bullets = item.get("bullets") instanceof List<?> list
                ? list.stream().filter(Map.class::isInstance).map(row -> (Map<String, Object>) row).toList()
                : List.of();
        int index = parseIndex(request.bulletId());
        if (index < 0 || index >= bullets.size()) {
            throw new NotFoundException("RESUME_BULLET_NOT_FOUND", "Resume bullet could not be found.");
        }
        Map<String, Object> bullet = bullets.get(index);
        return new EditTarget(string(bullet.get("text")), strings(bullet.get("sourceFactIds")), strings(bullet.get("keywordsUsed")));
    }

    private ResumeVersion saveVersion(Resume resume, Map<String, Object> document, String label, String createdByType) {
        ResumeVersion version = new ResumeVersion();
        version.setResume(resume);
        version.setVersionNumber((int) versions.countByResumeId(resume.getId()) + 1);
        version.setLabel(label);
        version.setCreatedByType(createdByType);
        version.setContentJson(new LinkedHashMap<>(document));
        return versions.save(version);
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

    private ResumeContentResponse toResponse(ResumeContent content) {
        return new ResumeContentResponse(content.getId(), content.getResume().getId(), new LinkedHashMap<>(content.getContentJson()),
                content.getGenerationVersion(), content.getRevision(), new LinkedHashMap<>(content.getValidationJson()), content.getCreatedAt(), content.getUpdatedAt());
    }

    private ResumeVersionResponse toResponse(ResumeVersion version) {
        return new ResumeVersionResponse(version.getId(), version.getResume().getId(), version.getVersionNumber(),
                version.getLabel(), version.getCreatedByType(), new LinkedHashMap<>(version.getContentJson()), version.getCreatedAt());
    }

    private String promptVersion(String operation) {
        return switch (operation) {
            case "SUMMARY_IMPROVE" -> PromptService.SUMMARY_IMPROVE_VERSION;
            case "BULLET_SHORTEN" -> PromptService.BULLET_SHORTEN_VERSION;
            case "BULLET_TECHNICAL" -> PromptService.BULLET_TECHNICAL_VERSION;
            case "BULLET_IMPACT" -> PromptService.BULLET_IMPACT_VERSION;
            case "BULLET_TARGET_ALIGN" -> PromptService.BULLET_TARGET_ALIGN_VERSION;
            case "PROJECT_IMPROVE" -> PromptService.PROJECT_IMPROVE_VERSION;
            default -> PromptService.BULLET_IMPROVE_VERSION;
        };
    }

    private String label(VersionCreateRequest request) {
        return request == null || request.label() == null || request.label().isBlank() ? "Manual Snapshot" : request.label();
    }

    private int parseIndex(String value) {
        try {
            return Integer.parseInt(value == null ? "" : value);
        } catch (NumberFormatException exception) {
            return -1;
        }
    }

    private List<String> strings(Object value) {
        return value instanceof List<?> list ? list.stream().filter(String.class::isInstance).map(String.class::cast).toList() : List.of();
    }

    private String string(Object value) {
        return value == null ? "" : String.valueOf(value);
    }

    private String write(Map<String, Object> value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception exception) {
            return value.toString();
        }
    }

    private record EditTarget(String text, List<String> sourceFactIds, List<String> keywords) {}
}
