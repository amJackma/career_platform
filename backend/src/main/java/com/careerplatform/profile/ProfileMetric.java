package com.careerplatform.profile;

import java.util.UUID;

import com.careerplatform.profile.ProfileEnums.Importance;
import com.careerplatform.profile.ProfileEnums.MetricUnitType;

import jakarta.persistence.*;

@Entity @Table(name = "profile_metrics")
public class ProfileMetric {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "profile_id", nullable = false) private Profile profile;
    @Column(nullable = false) private String name;
    @Column(columnDefinition = "text") private String description;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Importance importance;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private MetricUnitType unitType;
    @Column(nullable = false) private int sortOrder;
    public UUID getId() { return id; }
    public Profile getProfile() { return profile; }
    public void setProfile(Profile profile) { this.profile = profile; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Importance getImportance() { return importance; }
    public void setImportance(Importance importance) { this.importance = importance; }
    public MetricUnitType getUnitType() { return unitType; }
    public void setUnitType(MetricUnitType unitType) { this.unitType = unitType; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}
