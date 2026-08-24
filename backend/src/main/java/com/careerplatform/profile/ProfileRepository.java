package com.careerplatform.profile;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProfileRepository extends JpaRepository<Profile, UUID> {
    List<Profile> findByCandidateIdOrderByUpdatedAtDesc(UUID candidateId);
}
