package com.careerplatform.reference;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ReferenceAnalysisRepository extends JpaRepository<ReferenceAnalysis, UUID> {
    Optional<ReferenceAnalysis> findTopByReferenceIdOrderByProcessedAtDesc(UUID referenceId);
    Optional<ReferenceAnalysis> findByReferenceIdAndAnalysisVersionAndContentHash(UUID referenceId, String analysisVersion, String contentHash);
    List<ReferenceAnalysis> findByReferenceIdInAndAnalysisVersion(List<UUID> referenceIds, String analysisVersion);
}
