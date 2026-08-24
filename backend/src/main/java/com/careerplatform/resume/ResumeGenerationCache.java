package com.careerplatform.resume;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "resume_generation_cache")
@EntityListeners(AuditingEntityListener.class)
public class ResumeGenerationCache {
    @Id @GeneratedValue private UUID id;
    @Column(nullable = false) private String operation;
    @Column(nullable = false) private String inputHash;
    @Column(nullable = false) private String promptVersion;
    @Column(nullable = false) private String model;
    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false) private Map<String, Object> outputJson = new LinkedHashMap<>();
    @CreatedDate @Column(nullable = false, updatable = false) private Instant createdAt;

    public UUID getId() { return id; }
    public String getOperation() { return operation; }
    public void setOperation(String operation) { this.operation = operation; }
    public String getInputHash() { return inputHash; }
    public void setInputHash(String inputHash) { this.inputHash = inputHash; }
    public String getPromptVersion() { return promptVersion; }
    public void setPromptVersion(String promptVersion) { this.promptVersion = promptVersion; }
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }
    public Map<String, Object> getOutputJson() { return outputJson; }
    public void setOutputJson(Map<String, Object> outputJson) { this.outputJson = outputJson == null ? new LinkedHashMap<>() : outputJson; }
    public Instant getCreatedAt() { return createdAt; }
}
