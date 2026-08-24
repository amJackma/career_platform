package com.careerplatform.targetjob;

import static com.careerplatform.targetjob.TargetJobDTO.*;

import java.time.Instant;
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
import com.careerplatform.candidate.CandidateRepository;
import com.careerplatform.common.NotFoundException;
import com.careerplatform.profile.Profile;
import com.careerplatform.profile.ProfileRepository;
import com.careerplatform.reference.ContentHashService;
import com.careerplatform.reference.DocumentTextExtractor;
import com.careerplatform.targetjob.TargetJobEnums.AnalysisStatus;

@Service
public class TargetJobService {
    private final TargetJobRepository targetJobs;
    private final TargetJobAnalysisRepository analyses;
    private final CandidateRepository candidates;
    private final ProfileRepository profiles;
    private final ContentHashService hashes;
    private final DocumentTextExtractor extractor;
    private final AIService ai;
    private final PromptService prompts;
    private final AIProperties aiProperties;
    private final AIUsageRepository usageRepository;
    private final RequirementMatcher matcher;

    public TargetJobService(TargetJobRepository targetJobs, TargetJobAnalysisRepository analyses,
            CandidateRepository candidates, ProfileRepository profiles, ContentHashService hashes,
            DocumentTextExtractor extractor, AIService ai, PromptService prompts, AIProperties aiProperties,
            AIUsageRepository usageRepository, RequirementMatcher matcher) {
        this.targetJobs = targetJobs;
        this.analyses = analyses;
        this.candidates = candidates;
        this.profiles = profiles;
        this.hashes = hashes;
        this.extractor = extractor;
        this.ai = ai;
        this.prompts = prompts;
        this.aiProperties = aiProperties;
        this.usageRepository = usageRepository;
        this.matcher = matcher;
    }

    @Transactional
    public TargetJobResponse create(TargetJobRequest request) {
        Candidate candidate = findCandidate(request.candidateId());
        Profile profile = findProfileForCandidate(request.profileId(), request.candidateId());
        TargetJob job = new TargetJob();
        job.setCandidate(candidate);
        job.setProfile(profile);
        apply(job, request);
        return toResponse(targetJobs.save(job));
    }

    @Transactional(readOnly = true)
    public TargetJobResponse get(UUID id) {
        return toResponse(findTargetJob(id));
    }

    @Transactional
    public TargetJobResponse update(UUID id, TargetJobRequest request) {
        TargetJob job = findTargetJob(id);
        findProfileForCandidate(request.profileId(), request.candidateId());
        job.setCandidate(findCandidate(request.candidateId()));
        job.setProfile(findProfile(request.profileId()));
        apply(job, request);
        return toResponse(job);
    }

    @Transactional
    public TargetJobAnalysisResponse analyze(UUID id) {
        TargetJob job = findTargetJob(id);
        job.setAnalysisStatus(AnalysisStatus.ANALYZING);
        String normalized = extractor.normalize(job.getJobDescription());
        String contentHash = hashes.sha256(normalized, PromptService.TARGET_JD_ANALYSIS_VERSION);
        job.setContentHash(contentHash);
        var cached = analyses.findByTargetJobIdAndAnalysisVersionAndContentHash(job.getId(), PromptService.TARGET_JD_ANALYSIS_VERSION, contentHash);
        if (cached.isPresent()) {
            job.setAnalysisStatus(AnalysisStatus.ANALYZED);
            return toResponse(cached.get());
        }
        try {
            AIResult result = ai.analyzeTargetJob(prompts.targetJobAnalysisPrompt(), normalized, aiProperties.getModel());
            validate(result.json());
            TargetJobAnalysis analysis = new TargetJobAnalysis();
            analysis.setTargetJob(job);
            analysis.setAnalysisVersion(PromptService.TARGET_JD_ANALYSIS_VERSION);
            analysis.setContentHash(contentHash);
            analysis.setAnalysisJson(result.json());
            analysis.setModel(result.model());
            analysis.setAnalyzedAt(Instant.now());
            job.setAnalysisStatus(AnalysisStatus.ANALYZED);
            recordUsage("TARGET_JD_ANALYSIS", result, null, job.getProfile().getId());
            return toResponse(analyses.save(analysis));
        } catch (AIProviderNotConfiguredException exception) {
            job.setAnalysisStatus(AnalysisStatus.FAILED);
            throw exception;
        } catch (RuntimeException exception) {
            job.setAnalysisStatus(AnalysisStatus.FAILED);
            throw new IllegalArgumentException("Target JD analysis failed.");
        }
    }

    @Transactional(readOnly = true)
    public TargetJobAnalysisResponse analysis(UUID id) {
        return toResponse(analyses.findTopByTargetJobIdOrderByAnalyzedAtDesc(id)
                .orElseThrow(() -> new NotFoundException("TARGET_JOB_ANALYSIS_NOT_FOUND", "Target job analysis could not be found.")));
    }

    @Transactional(readOnly = true)
    public JDMatchResult match(UUID id, MatchRequest request) {
        TargetJob job = findTargetJob(id);
        Candidate candidate = findCandidate(request.candidateId());
        Profile profile = findProfileForCandidate(request.profileId(), request.candidateId());
        Map<String, Object> analysis = analyses.findTopByTargetJobIdOrderByAnalyzedAtDesc(id)
                .map(TargetJobAnalysis::getAnalysisJson)
                .orElseGet(() -> deterministicAnalysis(job.getJobDescription()));
        return matcher.match(job.getId(), candidate, profile, analysis);
    }

    private void apply(TargetJob job, TargetJobRequest request) {
        job.setCompany(request.company());
        job.setPosition(request.position());
        job.setLocation(request.location());
        job.setJobUrl(request.jobUrl());
        if (!request.jobDescription().equals(job.getJobDescription())) {
            job.setAnalysisStatus(AnalysisStatus.NOT_ANALYZED);
            job.setContentHash(null);
        }
        job.setJobDescription(request.jobDescription());
    }

    private Map<String, Object> deterministicAnalysis(String description) {
        String lower = extractor.normalize(description).toLowerCase();
        Map<String, Object> analysis = new LinkedHashMap<>();
        analysis.put("requiredSkills", terms(lower, List.of("Python", "Java", "RAG", "Kubernetes", "Docker", "SQL", "Leadership")));
        analysis.put("preferredSkills", terms(lower, List.of("Terraform", "Airflow", "Tableau", "Power BI")));
        analysis.put("technologies", terms(lower, List.of("PostgreSQL", "Kubernetes", "Docker", "AWS", "REST APIs", "Vector Search")));
        analysis.put("experienceThemes", terms(lower, List.of("retrieval-augmented generation", "distributed systems", "backend services", "data pipelines")));
        analysis.put("keywords", terms(lower, List.of("LLM", "RAG", "cloud", "automation", "analytics")));
        analysis.put("domainTerms", List.of());
        analysis.put("educationRequirements", terms(lower, List.of("Bachelor", "Master", "Computer Science")));
        analysis.put("certificationRequirements", List.of());
        return analysis;
    }

    private List<String> terms(String lower, List<String> terms) {
        return terms.stream().filter(term -> lower.contains(term.toLowerCase())).toList();
    }

    private void validate(Map<String, Object> json) {
        for (String key : List.of("requiredSkills", "preferredSkills", "technologies", "responsibilities",
                "experienceThemes", "keywords", "domainTerms", "educationRequirements", "certificationRequirements")) {
            if (!json.containsKey(key) || !(json.get(key) instanceof List<?>)) {
                throw new IllegalArgumentException("AI response was malformed.");
            }
        }
    }

    private Candidate findCandidate(UUID id) {
        return candidates.findById(id).orElseThrow(() -> new NotFoundException("CANDIDATE_NOT_FOUND", "Candidate could not be found."));
    }

    private Profile findProfile(UUID id) {
        return profiles.findById(id).orElseThrow(() -> new NotFoundException("PROFILE_NOT_FOUND", "Profile could not be found."));
    }

    private Profile findProfileForCandidate(UUID profileId, UUID candidateId) {
        Profile profile = findProfile(profileId);
        if (!profile.getCandidate().getId().equals(candidateId)) {
            throw new NotFoundException("PROFILE_NOT_FOUND", "Profile could not be found for this candidate.");
        }
        return profile;
    }

    private TargetJob findTargetJob(UUID id) {
        return targetJobs.findById(id).orElseThrow(() -> new NotFoundException("TARGET_JOB_NOT_FOUND", "Target job could not be found."));
    }

    private void recordUsage(String operation, AIResult result, UUID referenceId, UUID profileId) {
        AIUsage usage = new AIUsage();
        usage.setOperation(operation);
        usage.setModel(result.model());
        usage.setInputTokens(result.inputTokens());
        usage.setOutputTokens(result.outputTokens());
        usage.setReferenceId(referenceId);
        usage.setProfileId(profileId);
        usage.setDurationMs(result.durationMs());
        usageRepository.save(usage);
    }

    private TargetJobResponse toResponse(TargetJob job) {
        return new TargetJobResponse(job.getId(), job.getCandidate().getId(), job.getProfile().getId(), job.getCompany(),
                job.getPosition(), job.getLocation(), job.getJobUrl(), job.getJobDescription(), job.getContentHash(),
                job.getAnalysisStatus(), job.getCreatedAt(), job.getUpdatedAt());
    }

    private TargetJobAnalysisResponse toResponse(TargetJobAnalysis analysis) {
        return new TargetJobAnalysisResponse(analysis.getId(), analysis.getTargetJob().getId(), analysis.getAnalysisVersion(),
                analysis.getContentHash(), new LinkedHashMap<>(analysis.getAnalysisJson()), analysis.getModel(), analysis.getAnalyzedAt());
    }
}
