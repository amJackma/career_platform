package com.careerplatform.roleintelligence;

import java.util.Optional;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface RoleIntelligenceRepository extends JpaRepository<RoleIntelligence, UUID> {
    Optional<RoleIntelligence> findTopByProfileIdOrderByUpdatedAtDesc(UUID profileId);
    List<RoleIntelligence> findByProfileId(UUID profileId);
}
