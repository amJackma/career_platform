package com.careerplatform.profile;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.careerplatform.profile.ProfileEnums.*;
import com.careerplatform.reference.ReferenceEnums.ReferenceType;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public final class ProfileDTO {
    private ProfileDTO() {}

    public record ProfileRequest(
            @NotNull UUID candidateId,
            @NotBlank String designation,
            String roleFamily,
            String description,
            ProfileStatus status,
            @Valid List<FieldRequest> fields,
            @Valid List<SkillRequest> skills,
            @Valid List<ExperienceThemeRequest> experienceThemes,
            @Valid List<MetricRequest> metrics,
            @Valid List<ProjectThemeRequest> projectThemes,
            List<UUID> referenceIds) {}

    public record ProfileResponse(
            UUID id,
            UUID candidateId,
            String designation,
            String roleFamily,
            String description,
            ProfileStatus status,
            Instant createdAt,
            Instant updatedAt,
            int completeness,
            List<FieldResponse> fields,
            List<SkillResponse> skills,
            List<ExperienceThemeResponse> experienceThemes,
            List<MetricResponse> metrics,
            List<ProjectThemeResponse> projectThemes,
            List<ReferenceResponse> references) {}

    public record FieldRequest(
            @NotBlank String fieldKey,
            @NotBlank String label,
            @NotNull FieldType fieldType,
            boolean required,
            boolean displayOnResume,
            boolean useForAI,
            Importance importance,
            List<String> options,
            int sortOrder,
            @NotNull FieldGroup fieldGroup) {}
    public record FieldResponse(UUID id, String fieldKey, String label, FieldType fieldType, boolean required,
            boolean displayOnResume, boolean useForAI, Importance importance, List<String> options, int sortOrder, FieldGroup fieldGroup) {}

    public record SkillRequest(@NotBlank String category, @NotBlank String skillName, Importance importance, RequirementType requirementType, int sortOrder) {}
    public record SkillResponse(UUID id, String category, String skillName, Importance importance, RequirementType requirementType, int sortOrder) {}

    public record ExperienceThemeRequest(@NotBlank String name, String description, Importance importance, int sortOrder) {}
    public record ExperienceThemeResponse(UUID id, String name, String description, Importance importance, int sortOrder) {}

    public record MetricRequest(@NotBlank String name, String description, Importance importance, MetricUnitType unitType, int sortOrder) {}
    public record MetricResponse(UUID id, String name, String description, Importance importance, MetricUnitType unitType, int sortOrder) {}

    public record ProjectThemeRequest(@NotBlank String name, String description, List<String> recommendedTechnologies, Importance importance, int sortOrder) {}
    public record ProjectThemeResponse(UUID id, String name, String description, List<String> recommendedTechnologies, Importance importance, int sortOrder) {}

    public record ReferenceResponse(UUID id, String title, ReferenceType referenceType, String originalFileName, Instant createdAt) {}
}
