package com.careerplatform.resume;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ResumeGenerationCacheRepository extends JpaRepository<ResumeGenerationCache, UUID> {
    Optional<ResumeGenerationCache> findByOperationAndInputHashAndPromptVersionAndModel(String operation, String inputHash, String promptVersion, String model);
}
