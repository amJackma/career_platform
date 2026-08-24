package com.careerplatform.profile;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import com.careerplatform.profile.ProfileEnums.FieldGroup;
import com.careerplatform.profile.ProfileEnums.FieldType;
import com.careerplatform.profile.ProfileEnums.Importance;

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
@Table(name = "profile_fields")
@EntityListeners(AuditingEntityListener.class)
public class ProfileField {
    @Id @GeneratedValue private UUID id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "profile_id", nullable = false) private Profile profile;
    @Column(nullable = false) private String fieldKey;
    @Column(nullable = false) private String label;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private FieldType fieldType;
    @Column(nullable = false) private boolean required;
    @Column(nullable = false) private boolean displayOnResume;
    @Column(nullable = false) private boolean useForAI;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Importance importance = Importance.MEDIUM;
    @JdbcTypeCode(SqlTypes.JSON) @Column(columnDefinition = "jsonb") private List<String> options = new ArrayList<>();
    @Column(nullable = false) private int sortOrder;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private FieldGroup fieldGroup;
    @CreatedDate @Column(nullable = false, updatable = false) private Instant createdAt;
    @LastModifiedDate @Column(nullable = false) private Instant updatedAt;
    public UUID getId() { return id; }
    public Profile getProfile() { return profile; }
    public void setProfile(Profile profile) { this.profile = profile; }
    public String getFieldKey() { return fieldKey; }
    public void setFieldKey(String fieldKey) { this.fieldKey = fieldKey; }
    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }
    public FieldType getFieldType() { return fieldType; }
    public void setFieldType(FieldType fieldType) { this.fieldType = fieldType; }
    public boolean isRequired() { return required; }
    public void setRequired(boolean required) { this.required = required; }
    public boolean isDisplayOnResume() { return displayOnResume; }
    public void setDisplayOnResume(boolean displayOnResume) { this.displayOnResume = displayOnResume; }
    public boolean isUseForAI() { return useForAI; }
    public void setUseForAI(boolean useForAI) { this.useForAI = useForAI; }
    public Importance getImportance() { return importance; }
    public void setImportance(Importance importance) { this.importance = importance; }
    public List<String> getOptions() { return options; }
    public void setOptions(List<String> options) { this.options = options == null ? new ArrayList<>() : options; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
    public FieldGroup getFieldGroup() { return fieldGroup; }
    public void setFieldGroup(FieldGroup fieldGroup) { this.fieldGroup = fieldGroup; }
}
