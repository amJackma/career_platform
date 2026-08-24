package com.careerplatform.reference;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.careerplatform.reference.ReferenceEnums.ReferenceType;

public interface ReferenceRepository extends JpaRepository<Reference, UUID> {
    List<Reference> findByReferenceTypeOrderByUpdatedAtDesc(ReferenceType referenceType);
    List<Reference> findAllByOrderByUpdatedAtDesc();
}
