package com.careerplatform.ai;

import java.time.Instant;
import java.util.UUID;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "ai_usage")
@EntityListeners(AuditingEntityListener.class)
public class AIUsage {
    @Id @GeneratedValue private UUID id;
    @Column(nullable = false) private String operation;
    private String model;
    private Integer inputTokens;
    private Integer outputTokens;
    private UUID referenceId;
    private UUID resumeId;
    private UUID candidateId;
    private UUID profileId;
    private UUID targetJobId;
    private Boolean cacheHit;
    private Long durationMs;
    @CreatedDate @Column(nullable = false, updatable = false) private Instant createdAt;

    public void setOperation(String operation) { this.operation = operation; }
    public void setModel(String model) { this.model = model; }
    public void setInputTokens(Integer inputTokens) { this.inputTokens = inputTokens; }
    public void setOutputTokens(Integer outputTokens) { this.outputTokens = outputTokens; }
    public void setReferenceId(UUID referenceId) { this.referenceId = referenceId; }
    public void setResumeId(UUID resumeId) { this.resumeId = resumeId; }
    public void setCandidateId(UUID candidateId) { this.candidateId = candidateId; }
    public void setProfileId(UUID profileId) { this.profileId = profileId; }
    public void setTargetJobId(UUID targetJobId) { this.targetJobId = targetJobId; }
    public void setCacheHit(Boolean cacheHit) { this.cacheHit = cacheHit; }
    public void setDurationMs(Long durationMs) { this.durationMs = durationMs; }
}
