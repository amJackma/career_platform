package com.careerplatform.resume;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "resume_content")
@EntityListeners(AuditingEntityListener.class)
public class ResumeContent {
    @Id @GeneratedValue private UUID id;
    @OneToOne(fetch = FetchType.LAZY) @JoinColumn(name = "resume_id", nullable = false) private Resume resume;
    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false) private Map<String, Object> contentJson = new LinkedHashMap<>();
    @Column(nullable = false) private String generationVersion;
    @Column(nullable = false) private int revision = 1;
    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false) private Map<String, Object> validationJson = new LinkedHashMap<>();
    @CreatedDate @Column(nullable = false, updatable = false) private Instant createdAt;
    @LastModifiedDate @Column(nullable = false) private Instant updatedAt;

    public UUID getId() { return id; }
    public Resume getResume() { return resume; }
    public void setResume(Resume resume) { this.resume = resume; }
    public Map<String, Object> getContentJson() { return contentJson; }
    public void setContentJson(Map<String, Object> contentJson) { this.contentJson = contentJson == null ? new LinkedHashMap<>() : contentJson; }
    public String getGenerationVersion() { return generationVersion; }
    public void setGenerationVersion(String generationVersion) { this.generationVersion = generationVersion; }
    public int getRevision() { return revision; }
    public void setRevision(int revision) { this.revision = revision; }
    public void incrementRevision() { this.revision = this.revision + 1; }
    public Map<String, Object> getValidationJson() { return validationJson; }
    public void setValidationJson(Map<String, Object> validationJson) { this.validationJson = validationJson == null ? new LinkedHashMap<>() : validationJson; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
