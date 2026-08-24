package com.careerplatform.reference;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.careerplatform.reference.ReferenceEnums.ProcessingStatus;
import com.careerplatform.reference.ReferenceEnums.ReferenceInputType;
import com.careerplatform.reference.ReferenceEnums.ReferenceStatus;
import com.careerplatform.reference.ReferenceEnums.ReferenceType;

import jakarta.validation.constraints.NotBlank;

public final class ReferenceDTO {
    private ReferenceDTO() {}

    public record JobDescriptionRequest(
            @NotBlank String title,
            String company,
            String role,
            String jdText,
            String notes) {}

    public record ReferenceUpdateRequest(
            @NotBlank String title,
            String description,
            String company,
            String role,
            String suggestedRole,
            String notes,
            String contentText,
            ReferenceStatus status) {}

    public record ProfileAssignmentRequest(List<UUID> profileIds) {}

    public record ProfileSummary(UUID id, String designation, String roleFamily, String status) {}

    public record ReferenceResponse(
            UUID id,
            ReferenceType referenceType,
            ReferenceInputType inputType,
            String title,
            String description,
            String originalFileName,
            String mimeType,
            Long fileSize,
            String contentText,
            String company,
            String role,
            String suggestedRole,
            String notes,
            ReferenceStatus status,
            ProcessingStatus processingStatus,
            Instant processedAt,
            String processingError,
            Instant createdAt,
            Instant updatedAt,
            List<ProfileSummary> profiles) {}

    public record ReferenceAnalysisResponse(
            UUID id,
            UUID referenceId,
            String analysisVersion,
            String contentHash,
            java.util.Map<String, Object> analysis,
            String model,
            Instant processedAt) {}
}
