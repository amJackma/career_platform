package com.careerplatform.candidate;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public final class CandidateDTO {
    private CandidateDTO() {}

    public record CandidateRequest(
            @NotBlank String firstName,
            @NotBlank String lastName,
            @NotBlank @Email String email,
            String phone,
            String location,
            String linkedin,
            String github,
            String portfolio) {}

    public record CandidateResponse(
            UUID id,
            String firstName,
            String lastName,
            String email,
            String phone,
            String location,
            String linkedin,
            String github,
            String portfolio,
            Instant createdAt,
            Instant updatedAt,
            List<ExperienceResponse> experiences,
            List<EducationResponse> education,
            List<SkillResponse> skills,
            List<ProjectResponse> projects) {}

    public record ExperienceRequest(
            @NotBlank String company,
            @NotBlank String designation,
            String location,
            @NotNull LocalDate startDate,
            LocalDate endDate,
            boolean currentlyWorking,
            String industry,
            String responsibilities,
            List<String> technologies,
            String projects,
            String achievements,
            String metrics,
            String businessImpact,
            String additionalNotes) {}

    public record ExperienceResponse(
            UUID id,
            String company,
            String designation,
            String location,
            LocalDate startDate,
            LocalDate endDate,
            boolean currentlyWorking,
            String industry,
            String responsibilities,
            List<String> technologies,
            String projects,
            String achievements,
            String metrics,
            String businessImpact,
            String additionalNotes) {}

    public record EducationRequest(
            @NotBlank String institution,
            @NotBlank String degree,
            String fieldOfStudy,
            String location,
            LocalDate startDate,
            LocalDate endDate,
            String description) {}

    public record EducationResponse(
            UUID id,
            String institution,
            String degree,
            String fieldOfStudy,
            String location,
            LocalDate startDate,
            LocalDate endDate,
            String description) {}

    public record SkillRequest(@NotBlank String name, String category) {}
    public record SkillResponse(UUID id, String name, String category, FactStatus status) {}

    public record ProjectRequest(
            @NotBlank String projectName,
            String description,
            String role,
            LocalDate startDate,
            LocalDate endDate,
            List<String> technologies,
            String projectUrl,
            String achievements,
            String metrics) {}

    public record ProjectResponse(
            UUID id,
            String projectName,
            String description,
            String role,
            LocalDate startDate,
            LocalDate endDate,
            List<String> technologies,
            String projectUrl,
            String achievements,
            String metrics) {}
}
