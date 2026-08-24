package com.careerplatform.targetjob;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TargetJobAnalysisRepository extends JpaRepository<TargetJobAnalysis, UUID> {
    Optional<TargetJobAnalysis> findByTargetJobIdAndAnalysisVersionAndContentHash(UUID targetJobId, String analysisVersion, String contentHash);
    Optional<TargetJobAnalysis> findTopByTargetJobIdOrderByAnalyzedAtDesc(UUID targetJobId);
}
