package com.careerplatform.reference;

import static com.careerplatform.reference.ReferenceDTO.*;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.careerplatform.ai.AIProviderNotConfiguredException;
import com.careerplatform.ai.AIResult;
import com.careerplatform.ai.AIService;
import com.careerplatform.ai.AIUsage;
import com.careerplatform.ai.AIUsageRepository;
import com.careerplatform.ai.PromptService;
import com.careerplatform.common.NotFoundException;
import com.careerplatform.reference.ReferenceEnums.ProcessingStatus;
import com.careerplatform.reference.ReferenceEnums.ReferenceInputType;

@Service
public class ReferenceProcessingService {
    private static final Logger log = LoggerFactory.getLogger(ReferenceProcessingService.class);
    private final ReferenceRepository references;
    private final ReferenceAnalysisRepository analyses;
    private final StorageService storage;
    private final DocumentTextExtractor extractor;
    private final ContentHashService hashes;
    private final AIService ai;
    private final PromptService prompts;
    private final AIUsageRepository usageRepository;
    private final com.careerplatform.ai.AIProperties aiProperties;

    public ReferenceProcessingService(ReferenceRepository references, ReferenceAnalysisRepository analyses,
            StorageService storage, DocumentTextExtractor extractor, ContentHashService hashes, AIService ai,
            PromptService prompts, AIUsageRepository usageRepository, com.careerplatform.ai.AIProperties aiProperties) {
        this.references = references;
        this.analyses = analyses;
        this.storage = storage;
        this.extractor = extractor;
        this.hashes = hashes;
        this.ai = ai;
        this.prompts = prompts;
        this.usageRepository = usageRepository;
        this.aiProperties = aiProperties;
    }

    @Transactional
    public ReferenceAnalysisResponse process(UUID referenceId, boolean force) {
        long started = System.currentTimeMillis();
        Reference reference = references.findById(referenceId)
                .orElseThrow(() -> new NotFoundException("REFERENCE_NOT_FOUND", "Reference could not be found."));
        reference.setProcessingStatus(ProcessingStatus.PROCESSING);
        reference.setProcessingError(null);
        log.info("Reference processing started referenceId={} force={}", reference.getId(), force);
        try {
            String text = extract(reference);
            String contentHash = hashes.sha256(text, PromptService.ANALYSIS_VERSION);
            if (!force) {
                var cached = analyses.findByReferenceIdAndAnalysisVersionAndContentHash(reference.getId(), PromptService.ANALYSIS_VERSION, contentHash);
                if (cached.isPresent()) {
                    reference.setExtractedText(text);
                    reference.setProcessedAt(cached.get().getProcessedAt());
                    reference.setProcessingStatus(ProcessingStatus.PROCESSED);
                    log.info("Reference processing reused cache referenceId={} model={} durationMs={}",
                            reference.getId(), cached.get().getModel(), System.currentTimeMillis() - started);
                    return toResponse(cached.get());
                }
            }
            AIResult result = ai.analyzeReference(prompts.referenceAnalysisPrompt(reference.getReferenceType()), text, aiProperties.getReferenceAnalysisModel());
            validate(result.json());
            ReferenceAnalysis analysis = new ReferenceAnalysis();
            analysis.setReference(reference);
            analysis.setAnalysisVersion(PromptService.ANALYSIS_VERSION);
            analysis.setContentHash(contentHash);
            analysis.setAnalysisJson(result.json());
            analysis.setModel(result.model());
            analysis.setProcessedAt(Instant.now());
            reference.setExtractedText(text);
            reference.setProcessedAt(analysis.getProcessedAt());
            reference.setProcessingStatus(ProcessingStatus.PROCESSED);
            recordUsage("REFERENCE_ANALYSIS", result, reference.getId(), null);
            log.info("Reference processing succeeded referenceId={} model={} durationMs={}",
                    reference.getId(), result.model(), System.currentTimeMillis() - started);
            return toResponse(analyses.save(analysis));
        } catch (AIProviderNotConfiguredException exception) {
            log.info("Reference processing skipped referenceId={} reason=AI_NOT_CONFIGURED durationMs={}",
                    reference.getId(), System.currentTimeMillis() - started);
            return fail(reference, "AI processing is not configured.");
        } catch (RuntimeException exception) {
            log.warn("Reference processing failed referenceId={} durationMs={}",
                    reference.getId(), System.currentTimeMillis() - started);
            return fail(reference, safeMessage(exception.getMessage()));
        }
    }

    @Transactional(readOnly = true)
    public ReferenceAnalysisResponse get(UUID referenceId) {
        return analyses.findTopByReferenceIdOrderByProcessedAtDesc(referenceId)
                .map(this::toResponse)
                .orElseThrow(() -> new NotFoundException("REFERENCE_ANALYSIS_NOT_FOUND", "Reference analysis could not be found."));
    }

    private String extract(Reference reference) {
        if (reference.getInputType() == ReferenceInputType.PASTED) {
            return extractor.normalize(reference.getContentText());
        }
        return extractor.extract(storage.resolve(reference), reference.getOriginalFileName(), reference.getMimeType());
    }

    private ReferenceAnalysisResponse fail(Reference reference, String message) {
        reference.setProcessingStatus(ProcessingStatus.FAILED);
        reference.setProcessingError(message);
        ReferenceAnalysis failed = new ReferenceAnalysis();
        failed.setReference(reference);
        failed.setAnalysisVersion(PromptService.ANALYSIS_VERSION);
        failed.setContentHash("");
        failed.setAnalysisJson(Map.of());
        failed.setProcessedAt(Instant.now());
        return new ReferenceAnalysisResponse(null, reference.getId(), PromptService.ANALYSIS_VERSION, "", Map.of(), null, null);
    }

    private void validate(Map<String, Object> json) {
        for (String key : java.util.List.of("skills", "technologies", "experienceThemes", "metrics", "projectThemes", "keywords")) {
            if (!json.containsKey(key) || !(json.get(key) instanceof java.util.List<?>)) {
                throw new IllegalArgumentException("AI response was malformed.");
            }
        }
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

    private ReferenceAnalysisResponse toResponse(ReferenceAnalysis analysis) {
        return new ReferenceAnalysisResponse(analysis.getId(), analysis.getReference().getId(), analysis.getAnalysisVersion(),
                analysis.getContentHash(), new LinkedHashMap<>(analysis.getAnalysisJson()), analysis.getModel(), analysis.getProcessedAt());
    }

    private String safeMessage(String message) {
        if (message == null || message.isBlank()) {
            return "Reference analysis failed. You can retry.";
        }
        return message.length() > 220 ? message.substring(0, 220) : message;
    }
}
