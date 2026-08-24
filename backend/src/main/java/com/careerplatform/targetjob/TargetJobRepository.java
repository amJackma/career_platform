package com.careerplatform.targetjob;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TargetJobRepository extends JpaRepository<TargetJob, UUID> {
}
