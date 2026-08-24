package com.careerplatform.reference;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import com.careerplatform.profile.ProfileReferenceLink;
import com.careerplatform.reference.ReferenceEnums.ProcessingStatus;
import com.careerplatform.reference.ReferenceEnums.ReferenceInputType;
import com.careerplatform.reference.ReferenceEnums.ReferenceStatus;
import com.careerplatform.reference.ReferenceEnums.ReferenceType;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "reference_library")
@EntityListeners(AuditingEntityListener.class)
public class Reference {
    @Id @GeneratedValue private UUID id;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private ReferenceType referenceType;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private ReferenceInputType inputType = ReferenceInputType.FILE;
    @Column(nullable = false) private String title;
    @Column(columnDefinition = "text") private String description;
    private String originalFileName;
    private String storedFileName;
    private String storagePath;
    private String mimeType;
    private Long fileSize;
    @Column(columnDefinition = "text") private String contentText;
    private String sourceCompany;
    private String sourceRole;
    private String suggestedRole;
    @Column(columnDefinition = "text") private String notes;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private ReferenceStatus status = ReferenceStatus.ACTIVE;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private ProcessingStatus processingStatus = ProcessingStatus.NOT_PROCESSED;
    private Instant processedAt;
    @Column(columnDefinition = "text") private String processingError;
    @Column(columnDefinition = "text") private String extractedText;
    @OneToMany(mappedBy = "reference", cascade = CascadeType.ALL, orphanRemoval = true) private List<ProfileReferenceLink> profiles = new ArrayList<>();
    @CreatedDate @Column(nullable = false, updatable = false) private Instant createdAt;
    @LastModifiedDate @Column(nullable = false) private Instant updatedAt;

    public UUID getId() { return id; }
    public ReferenceType getReferenceType() { return referenceType; }
    public void setReferenceType(ReferenceType referenceType) { this.referenceType = referenceType; }
    public ReferenceInputType getInputType() { return inputType; }
    public void setInputType(ReferenceInputType inputType) { this.inputType = inputType; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getOriginalFileName() { return originalFileName; }
    public void setOriginalFileName(String originalFileName) { this.originalFileName = originalFileName; }
    public String getStoredFileName() { return storedFileName; }
    public void setStoredFileName(String storedFileName) { this.storedFileName = storedFileName; }
    public String getStoragePath() { return storagePath; }
    public void setStoragePath(String storagePath) { this.storagePath = storagePath; }
    public String getMimeType() { return mimeType; }
    public void setMimeType(String mimeType) { this.mimeType = mimeType; }
    public Long getFileSize() { return fileSize; }
    public void setFileSize(Long fileSize) { this.fileSize = fileSize; }
    public String getContentText() { return contentText; }
    public void setContentText(String contentText) { this.contentText = contentText; }
    public String getSourceCompany() { return sourceCompany; }
    public void setSourceCompany(String sourceCompany) { this.sourceCompany = sourceCompany; }
    public String getSourceRole() { return sourceRole; }
    public void setSourceRole(String sourceRole) { this.sourceRole = sourceRole; }
    public String getSuggestedRole() { return suggestedRole; }
    public void setSuggestedRole(String suggestedRole) { this.suggestedRole = suggestedRole; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public ReferenceStatus getStatus() { return status; }
    public void setStatus(ReferenceStatus status) { this.status = status; }
    public ProcessingStatus getProcessingStatus() { return processingStatus; }
    public void setProcessingStatus(ProcessingStatus processingStatus) { this.processingStatus = processingStatus; }
    public Instant getProcessedAt() { return processedAt; }
    public void setProcessedAt(Instant processedAt) { this.processedAt = processedAt; }
    public String getProcessingError() { return processingError; }
    public void setProcessingError(String processingError) { this.processingError = processingError; }
    public String getExtractedText() { return extractedText; }
    public void setExtractedText(String extractedText) { this.extractedText = extractedText; }
    public List<ProfileReferenceLink> getProfiles() { return profiles; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
