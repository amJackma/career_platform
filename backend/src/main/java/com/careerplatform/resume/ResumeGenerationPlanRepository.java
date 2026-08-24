package com.careerplatform.resume;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ResumeGenerationPlanRepository extends JpaRepository<ResumeGenerationPlan, UUID> {
    Optional<ResumeGenerationPlan> findByResumeId(UUID resumeId);
}
