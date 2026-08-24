package com.careerplatform.targetjob;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.careerplatform.targetjob.TargetJobEnums.AnalysisStatus;
import com.careerplatform.targetjob.TargetJobEnums.MatchStatus;
import com.careerplatform.targetjob.TargetJobEnums.RelevanceLevel;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public final class TargetJobDTO {
    private TargetJobDTO() {}

    public record TargetJobRequest(
            @NotNull UUID candidateId,
            @NotNull UUID profileId,
            String company,
            @NotBlank String position,
            String location,
            String jobUrl,
            @NotBlank String jobDescription) {}

    public record TargetJobResponse(
            UUID id,
            UUID candidateId,
            UUID profileId,
            String company,
            String position,
            String location,
            String jobUrl,
            String jobDescription,
            String contentHash,
            AnalysisStatus analysisStatus,
            Instant createdAt,
            Instant updatedAt) {}

    public record TargetJobAnalysisResponse(
            UUID id,
            UUID targetJobId,
            String analysisVersion,
            String contentHash,
            Map<String, Object> analysis,
            String model,
            Instant analyzedAt) {}

    public record MatchRequest(@NotNull UUID candidateId, @NotNull UUID profileId) {}

    public record RequirementMatch(
            String requirement,
            MatchStatus status,
            String category,
            List<String> evidence,
            String explanation) {}

    public record RelevanceItem(
            UUID id,
            String title,
            RelevanceLevel relevance,
            List<String> matches) {}

    public record JDMatchResult(
            UUID targetJobId,
            UUID candidateId,
            UUID profileId,
            int matchScore,
            int strongMatchCount,
            int possibleMatchCount,
            int notFoundCount,
            List<RequirementMatch> requirements,
            List<RelevanceItem> experienceRelevance,
            List<RelevanceItem> projectRelevance,
            List<String> warnings) {}
}
