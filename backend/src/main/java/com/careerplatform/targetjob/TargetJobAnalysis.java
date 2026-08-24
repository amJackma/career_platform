package com.careerplatform.targetjob;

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
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "target_job_analyses")
@EntityListeners(AuditingEntityListener.class)
public class TargetJobAnalysis {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "target_job_id", nullable = false) private TargetJob targetJob;
    @Column(nullable = false) private String analysisVersion;
    @Column(nullable = false) private String contentHash;
    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false) private Map<String, Object> analysisJson = new LinkedHashMap<>();
    private String model;
    @Column(nullable = false) private Instant analyzedAt;
    @CreatedDate @Column(nullable = false, updatable = false) private Instant createdAt;
    @LastModifiedDate @Column(nullable = false) private Instant updatedAt;

    public UUID getId() { return id; }
    public TargetJob getTargetJob() { return targetJob; }
    public void setTargetJob(TargetJob targetJob) { this.targetJob = targetJob; }
    public String getAnalysisVersion() { return analysisVersion; }
    public void setAnalysisVersion(String analysisVersion) { this.analysisVersion = analysisVersion; }
    public String getContentHash() { return contentHash; }
    public void setContentHash(String contentHash) { this.contentHash = contentHash; }
    public Map<String, Object> getAnalysisJson() { return analysisJson; }
    public void setAnalysisJson(Map<String, Object> analysisJson) { this.analysisJson = analysisJson == null ? new LinkedHashMap<>() : analysisJson; }
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }
    public Instant getAnalyzedAt() { return analyzedAt; }
    public void setAnalyzedAt(Instant analyzedAt) { this.analyzedAt = analyzedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
