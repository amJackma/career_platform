package com.careerplatform.resume;

import java.time.Instant;
import java.util.UUID;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import com.careerplatform.candidate.Candidate;
import com.careerplatform.profile.Profile;
import com.careerplatform.resume.ResumeEnums.ResumeMode;
import com.careerplatform.resume.ResumeEnums.ResumeStatus;
import com.careerplatform.targetjob.TargetJob;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "resumes")
@EntityListeners(AuditingEntityListener.class)
public class Resume {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "candidate_id", nullable = false) private Candidate candidate;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "profile_id", nullable = false) private Profile profile;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "target_job_id") private TargetJob targetJob;
    @Column(nullable = false) private String name;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private ResumeMode mode = ResumeMode.GENERAL_ROLE;
    private String templateId;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private ResumeStatus status = ResumeStatus.DRAFT;
    @Column(columnDefinition = "text") private String generationError;
    @CreatedDate @Column(nullable = false, updatable = false) private Instant createdAt;
    @LastModifiedDate @Column(nullable = false) private Instant updatedAt;

    public UUID getId() { return id; }
    public Candidate getCandidate() { return candidate; }
    public void setCandidate(Candidate candidate) { this.candidate = candidate; }
    public Profile getProfile() { return profile; }
    public void setProfile(Profile profile) { this.profile = profile; }
    public TargetJob getTargetJob() { return targetJob; }
    public void setTargetJob(TargetJob targetJob) { this.targetJob = targetJob; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public ResumeMode getMode() { return mode; }
    public void setMode(ResumeMode mode) { this.mode = mode; }
    public String getTemplateId() { return templateId; }
    public void setTemplateId(String templateId) { this.templateId = templateId; }
    public ResumeStatus getStatus() { return status; }
    public void setStatus(ResumeStatus status) { this.status = status; }
    public String getGenerationError() { return generationError; }
    public void setGenerationError(String generationError) { this.generationError = generationError; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
