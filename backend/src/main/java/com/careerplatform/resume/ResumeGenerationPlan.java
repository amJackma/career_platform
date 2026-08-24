package com.careerplatform.resume;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import com.careerplatform.candidate.Candidate;
import com.careerplatform.profile.Profile;
import com.careerplatform.resume.ResumeEnums.ResumeMode;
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
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "resume_generation_plans")
@EntityListeners(AuditingEntityListener.class)
public class ResumeGenerationPlan {
    @Id @GeneratedValue private UUID id;
    @OneToOne(fetch = FetchType.LAZY) @JoinColumn(name = "resume_id", nullable = false) private Resume resume;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "candidate_id", nullable = false) private Candidate candidate;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "profile_id", nullable = false) private Profile profile;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "target_job_id") private TargetJob targetJob;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private ResumeMode mode = ResumeMode.GENERAL_ROLE;
    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false) private List<String> selectedExperienceIds = new ArrayList<>();
    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false) private List<String> selectedProjectIds = new ArrayList<>();
    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false) private List<String> selectedSkillIds = new ArrayList<>();
    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false) private List<String> selectedSections = new ArrayList<>();
    private String templateId;
    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false) private Map<String, Object> templateSettings = new LinkedHashMap<>();
    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb", nullable = false) private Map<String, Object> preferences = new LinkedHashMap<>();
    @CreatedDate @Column(nullable = false, updatable = false) private Instant createdAt;
    @LastModifiedDate @Column(nullable = false) private Instant updatedAt;

    public UUID getId() { return id; }
    public Resume getResume() { return resume; }
    public void setResume(Resume resume) { this.resume = resume; }
    public Candidate getCandidate() { return candidate; }
    public void setCandidate(Candidate candidate) { this.candidate = candidate; }
    public Profile getProfile() { return profile; }
    public void setProfile(Profile profile) { this.profile = profile; }
    public TargetJob getTargetJob() { return targetJob; }
    public void setTargetJob(TargetJob targetJob) { this.targetJob = targetJob; }
    public ResumeMode getMode() { return mode; }
    public void setMode(ResumeMode mode) { this.mode = mode; }
    public List<String> getSelectedExperienceIds() { return selectedExperienceIds; }
    public void setSelectedExperienceIds(List<String> selectedExperienceIds) { this.selectedExperienceIds = selectedExperienceIds == null ? new ArrayList<>() : selectedExperienceIds; }
    public List<String> getSelectedProjectIds() { return selectedProjectIds; }
    public void setSelectedProjectIds(List<String> selectedProjectIds) { this.selectedProjectIds = selectedProjectIds == null ? new ArrayList<>() : selectedProjectIds; }
    public List<String> getSelectedSkillIds() { return selectedSkillIds; }
    public void setSelectedSkillIds(List<String> selectedSkillIds) { this.selectedSkillIds = selectedSkillIds == null ? new ArrayList<>() : selectedSkillIds; }
    public List<String> getSelectedSections() { return selectedSections; }
    public void setSelectedSections(List<String> selectedSections) { this.selectedSections = selectedSections == null ? new ArrayList<>() : selectedSections; }
    public String getTemplateId() { return templateId; }
    public void setTemplateId(String templateId) { this.templateId = templateId; }
    public Map<String, Object> getTemplateSettings() { return templateSettings; }
    public void setTemplateSettings(Map<String, Object> templateSettings) { this.templateSettings = templateSettings == null ? new LinkedHashMap<>() : templateSettings; }
    public Map<String, Object> getPreferences() { return preferences; }
    public void setPreferences(Map<String, Object> preferences) { this.preferences = preferences == null ? new LinkedHashMap<>() : preferences; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
