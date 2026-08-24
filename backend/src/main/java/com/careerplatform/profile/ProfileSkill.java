package com.careerplatform.profile;

import java.util.UUID;

import com.careerplatform.profile.ProfileEnums.Importance;
import com.careerplatform.profile.ProfileEnums.RequirementType;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity @Table(name = "profile_skills")
public class ProfileSkill {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "profile_id", nullable = false) private Profile profile;
    @Column(nullable = false) private String category;
    @Column(nullable = false) private String skillName;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Importance importance;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private RequirementType requirementType;
    @Column(nullable = false) private int sortOrder;
    public UUID getId() { return id; }
    public Profile getProfile() { return profile; }
    public void setProfile(Profile profile) { this.profile = profile; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getSkillName() { return skillName; }
    public void setSkillName(String skillName) { this.skillName = skillName; }
    public Importance getImportance() { return importance; }
    public void setImportance(Importance importance) { this.importance = importance; }
    public RequirementType getRequirementType() { return requirementType; }
    public void setRequirementType(RequirementType requirementType) { this.requirementType = requirementType; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}
