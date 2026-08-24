package com.careerplatform.resume;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.careerplatform.resume.ResumeEnums.ResumeMode;
import com.careerplatform.resume.ResumeEnums.ResumeStatus;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public final class ResumeDTO {
    private ResumeDTO() {}

    public record ResumeRequest(
            @NotNull UUID candidateId,
            @NotNull UUID profileId,
            UUID targetJobId,
            @NotBlank String name,
            @NotNull ResumeMode mode,
            String templateId,
            ResumeStatus status) {}

    public record ResumePatchRequest(
            String name,
            UUID targetJobId,
            ResumeMode mode,
            String templateId,
            ResumeStatus status) {}

    public record ResumeResponse(
            UUID id,
            UUID candidateId,
            UUID profileId,
            UUID targetJobId,
            String name,
            ResumeMode mode,
            String templateId,
            ResumeStatus status,
            String generationError,
            Instant createdAt,
            Instant updatedAt) {}

    public record GenerationPlanRequest(
            @NotNull UUID candidateId,
            @NotNull UUID profileId,
            UUID targetJobId,
            @NotNull ResumeMode mode,
            List<String> selectedExperienceIds,
            List<String> selectedProjectIds,
            List<String> selectedSkillIds,
            List<String> selectedSections,
            String templateId,
            Map<String, Object> templateSettings,
            Map<String, Object> preferences) {}

    public record GenerationPlanResponse(
            UUID id,
            UUID resumeId,
            UUID candidateId,
            UUID profileId,
            UUID targetJobId,
            ResumeMode mode,
            List<String> selectedExperienceIds,
            List<String> selectedProjectIds,
            List<String> selectedSkillIds,
            List<String> selectedSections,
            String templateId,
            Map<String, Object> templateSettings,
            Map<String, Object> preferences,
            Instant createdAt,
            Instant updatedAt) {}

    public record ResumeContentResponse(
            UUID id,
            UUID resumeId,
            Map<String, Object> document,
            String generationVersion,
            int revision,
            Map<String, Object> validation,
            Instant createdAt,
            Instant updatedAt) {}

    public record ResumeContentUpdateRequest(
            @NotNull Map<String, Object> document,
            @NotNull Integer expectedRevision,
            Map<String, Object> validation) {}

    public record ResumeGenerationResult(
            UUID resumeId,
            ResumeStatus status,
            ResumeContentResponse content,
            List<String> completedSections,
            List<GenerationSectionError> errors,
            boolean cacheUsed) {}

    public record GenerationSectionError(String section, String sourceId, String message) {}

    public record ResumeVersionResponse(
            UUID id,
            UUID resumeId,
            int versionNumber,
            String label,
            String createdByType,
            Map<String, Object> document,
            Instant createdAt) {}

    public record VersionCreateRequest(String label) {}

    public record ResumeAIEditRequest(
            @NotBlank String operation,
            @NotBlank String sectionType,
            UUID experienceId,
            UUID projectId,
            String bulletId) {}

    public record ResumeAIEditSuggestionResponse(
            UUID suggestionId,
            String operation,
            String originalText,
            String suggestedText,
            List<String> sourceFactIds,
            List<String> keywordsUsed,
            String validationStatus,
            List<String> validationIssues) {}
}
