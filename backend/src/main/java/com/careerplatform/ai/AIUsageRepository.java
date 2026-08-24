package com.careerplatform.ai;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AIUsageRepository extends JpaRepository<AIUsage, UUID> {
}
