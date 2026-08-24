package com.careerplatform.profile;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ReferenceMetadataRepository extends JpaRepository<ReferenceMetadata, UUID> {
}
