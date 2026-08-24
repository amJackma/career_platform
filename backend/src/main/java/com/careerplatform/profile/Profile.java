package com.careerplatform.profile;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import com.careerplatform.candidate.Candidate;
import com.careerplatform.profile.ProfileEnums.ProfileStatus;

import jakarta.persistence.CascadeType;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "profiles")
@EntityListeners(AuditingEntityListener.class)
public class Profile {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "candidate_id", nullable = false) private Candidate candidate;
    @Column(nullable = false) private String designation;
    private String roleFamily;
    @Column(columnDefinition = "text") private String description;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private ProfileStatus status = ProfileStatus.DRAFT;
    @OneToMany(mappedBy = "profile", cascade = CascadeType.ALL, orphanRemoval = true) private List<ProfileField> fields = new ArrayList<>();
    @OneToMany(mappedBy = "profile", cascade = CascadeType.ALL, orphanRemoval = true) private List<ProfileSkill> skills = new ArrayList<>();
    @OneToMany(mappedBy = "profile", cascade = CascadeType.ALL, orphanRemoval = true) private List<ProfileExperienceTheme> experienceThemes = new ArrayList<>();
    @OneToMany(mappedBy = "profile", cascade = CascadeType.ALL, orphanRemoval = true) private List<ProfileMetric> metrics = new ArrayList<>();
    @OneToMany(mappedBy = "profile", cascade = CascadeType.ALL, orphanRemoval = true) private List<ProfileProjectTheme> projectThemes = new ArrayList<>();
    @OneToMany(mappedBy = "profile", cascade = CascadeType.ALL, orphanRemoval = true) private List<ProfileReferenceLink> references = new ArrayList<>();
    @CreatedDate @Column(nullable = false, updatable = false) private Instant createdAt;
    @LastModifiedDate @Column(nullable = false) private Instant updatedAt;
    public UUID getId() { return id; }
    public Candidate getCandidate() { return candidate; }
    public void setCandidate(Candidate candidate) { this.candidate = candidate; }
    public String getDesignation() { return designation; }
    public void setDesignation(String designation) { this.designation = designation; }
    public String getRoleFamily() { return roleFamily; }
    public void setRoleFamily(String roleFamily) { this.roleFamily = roleFamily; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public ProfileStatus getStatus() { return status; }
    public void setStatus(ProfileStatus status) { this.status = status; }
    public List<ProfileField> getFields() { return fields; }
    public List<ProfileSkill> getSkills() { return skills; }
    public List<ProfileExperienceTheme> getExperienceThemes() { return experienceThemes; }
    public List<ProfileMetric> getMetrics() { return metrics; }
    public List<ProfileProjectTheme> getProjectThemes() { return projectThemes; }
    public List<ProfileReferenceLink> getReferences() { return references; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
