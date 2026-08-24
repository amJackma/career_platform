package com.careerplatform.profile;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.careerplatform.profile.ProfileEnums.Importance;

import jakarta.persistence.*;

@Entity @Table(name = "profile_project_themes")
public class ProfileProjectTheme {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "profile_id", nullable = false) private Profile profile;
    @Column(nullable = false) private String name;
    @Column(columnDefinition = "text") private String description;
    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb") private List<String> recommendedTechnologies = new ArrayList<>();
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Importance importance;
    @Column(nullable = false) private int sortOrder;
    public UUID getId() { return id; }
    public Profile getProfile() { return profile; }
    public void setProfile(Profile profile) { this.profile = profile; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public List<String> getRecommendedTechnologies() { return recommendedTechnologies; }
    public void setRecommendedTechnologies(List<String> recommendedTechnologies) { this.recommendedTechnologies = recommendedTechnologies == null ? new ArrayList<>() : recommendedTechnologies; }
    public Importance getImportance() { return importance; }
    public void setImportance(Importance importance) { this.importance = importance; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}
