package com.careerplatform.roleintelligence;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import com.careerplatform.profile.Profile;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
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
@Table(name = "role_intelligence")
@EntityListeners(AuditingEntityListener.class)
public class RoleIntelligence {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "profile_id", nullable = false) private Profile profile;
    @Column(nullable = false) private String version;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private RoleIntelligenceStatus status = RoleIntelligenceStatus.ACTIVE;
    @JdbcTypeCode(SqlTypes.JSON) @Column(name = "intelligence_json", columnDefinition = "jsonb", nullable = false) private Map<String, Object> intelligenceJson = new LinkedHashMap<>();
    @Column(nullable = false) private Instant generatedAt;
    @ElementCollection
    @CollectionTable(name = "role_intelligence_sources", joinColumns = @JoinColumn(name = "role_intelligence_id"))
    @Column(name = "reference_id")
    private Set<UUID> sourceReferenceIds = new LinkedHashSet<>();
    @CreatedDate @Column(nullable = false, updatable = false) private Instant createdAt;
    @LastModifiedDate @Column(nullable = false) private Instant updatedAt;

    public UUID getId() { return id; }
    public Profile getProfile() { return profile; }
    public void setProfile(Profile profile) { this.profile = profile; }
    public String getVersion() { return version; }
    public void setVersion(String version) { this.version = version; }
    public RoleIntelligenceStatus getStatus() { return status; }
    public void setStatus(RoleIntelligenceStatus status) { this.status = status; }
    public Map<String, Object> getIntelligenceJson() { return intelligenceJson; }
    public void setIntelligenceJson(Map<String, Object> intelligenceJson) { this.intelligenceJson = intelligenceJson == null ? new LinkedHashMap<>() : intelligenceJson; }
    public Instant getGeneratedAt() { return generatedAt; }
    public void setGeneratedAt(Instant generatedAt) { this.generatedAt = generatedAt; }
    public Set<UUID> getSourceReferenceIds() { return sourceReferenceIds; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
