package com.careerplatform.profile;

import java.time.Instant;
import java.util.UUID;

import com.careerplatform.profile.ProfileEnums.ReferenceType;

import jakarta.persistence.*;

@Entity @Table(name = "reference_metadata")
public class ReferenceMetadata {
    @Id @GeneratedValue private UUID id;
    @Column(nullable = false) private String name;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private ReferenceType referenceType;
    private String fileName;
    private String storagePath;
    @Column(nullable = false) private Instant createdAt = Instant.now();
    public UUID getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public ReferenceType getReferenceType() { return referenceType; }
    public void setReferenceType(ReferenceType referenceType) { this.referenceType = referenceType; }
    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }
    public String getStoragePath() { return storagePath; }
    public void setStoragePath(String storagePath) { this.storagePath = storagePath; }
    public Instant getCreatedAt() { return createdAt; }
}
