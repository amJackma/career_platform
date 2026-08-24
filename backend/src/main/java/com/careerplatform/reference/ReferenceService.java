package com.careerplatform.reference;

import static com.careerplatform.reference.ReferenceDTO.*;

import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.careerplatform.common.NotFoundException;
import com.careerplatform.profile.Profile;
import com.careerplatform.profile.ProfileReferenceLink;
import com.careerplatform.profile.ProfileRepository;
import com.careerplatform.reference.ReferenceEnums.ReferenceInputType;
import com.careerplatform.reference.ReferenceEnums.ReferenceStatus;
import com.careerplatform.reference.ReferenceEnums.ReferenceType;
import com.careerplatform.roleintelligence.RoleIntelligenceRepository;
import com.careerplatform.roleintelligence.RoleIntelligenceStatus;

@Service
public class ReferenceService {
    private final ReferenceRepository references;
    private final ProfileRepository profiles;
    private final StorageService storage;
    private final RoleIntelligenceRepository roleIntelligence;

    public ReferenceService(ReferenceRepository references, ProfileRepository profiles, StorageService storage, RoleIntelligenceRepository roleIntelligence) {
        this.references = references;
        this.profiles = profiles;
        this.storage = storage;
        this.roleIntelligence = roleIntelligence;
    }

    @Transactional(readOnly = true)
    public List<ReferenceResponse> list(ReferenceType type) {
        List<Reference> records = type == null ? references.findAllByOrderByUpdatedAtDesc() : references.findByReferenceTypeOrderByUpdatedAtDesc(type);
        return records.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ReferenceResponse get(UUID id) {
        return toResponse(findReference(id));
    }

    @Transactional
    public ReferenceResponse createResume(String title, String description, String suggestedRole, MultipartFile file) {
        StoredFile storedFile = storage.save(file, ReferenceType.RESUME);
        try {
            Reference reference = new Reference();
            reference.setReferenceType(ReferenceType.RESUME);
            reference.setInputType(ReferenceInputType.FILE);
            reference.setTitle(title);
            reference.setDescription(description);
            reference.setSuggestedRole(suggestedRole);
            applyFile(reference, storedFile);
            return toResponse(references.save(reference));
        } catch (RuntimeException exception) {
            cleanup(storedFile, ReferenceType.RESUME);
            throw exception;
        }
    }

    @Transactional
    public ReferenceResponse createJobDescription(JobDescriptionRequest request) {
        if (request.jdText() == null || request.jdText().isBlank()) {
            throw new IllegalArgumentException("Job description text is required.");
        }
        Reference reference = new Reference();
        reference.setReferenceType(ReferenceType.JOB_DESCRIPTION);
        reference.setInputType(ReferenceInputType.PASTED);
        reference.setTitle(request.title());
        reference.setSourceCompany(request.company());
        reference.setSourceRole(request.role());
        reference.setContentText(request.jdText());
        reference.setNotes(request.notes());
        return toResponse(references.save(reference));
    }

    @Transactional
    public ReferenceResponse uploadJobDescription(String title, String company, String role, String notes, MultipartFile file) {
        StoredFile storedFile = storage.save(file, ReferenceType.JOB_DESCRIPTION);
        try {
            Reference reference = new Reference();
            reference.setReferenceType(ReferenceType.JOB_DESCRIPTION);
            reference.setInputType(ReferenceInputType.FILE);
            reference.setTitle(title);
            reference.setSourceCompany(company);
            reference.setSourceRole(role);
            reference.setNotes(notes);
            applyFile(reference, storedFile);
            return toResponse(references.save(reference));
        } catch (RuntimeException exception) {
            cleanup(storedFile, ReferenceType.JOB_DESCRIPTION);
            throw exception;
        }
    }

    @Transactional
    public ReferenceResponse update(UUID id, ReferenceUpdateRequest request) {
        Reference reference = findReference(id);
        reference.setTitle(request.title());
        reference.setDescription(request.description());
        reference.setSourceCompany(request.company());
        reference.setSourceRole(request.role());
        reference.setSuggestedRole(request.suggestedRole());
        reference.setNotes(request.notes());
        if (reference.getInputType() == ReferenceInputType.PASTED) {
            reference.setContentText(request.contentText());
        }
        reference.setStatus(request.status() == null ? reference.getStatus() : request.status());
        return toResponse(reference);
    }

    @Transactional
    public ReferenceResponse assignProfiles(UUID id, ProfileAssignmentRequest request) {
        Reference reference = findReference(id);
        List<UUID> affectedProfileIds = reference.getProfiles().stream().map(link -> link.getProfile().getId()).collect(java.util.stream.Collectors.toCollection(java.util.ArrayList::new));
        reference.getProfiles().clear();
        for (UUID profileId : nullToList(request.profileIds())) {
            Profile profile = profiles.findById(profileId).orElseThrow(() -> new NotFoundException("PROFILE_NOT_FOUND", "Profile could not be found."));
            ProfileReferenceLink link = new ProfileReferenceLink();
            link.setReference(reference);
            link.setProfile(profile);
            reference.getProfiles().add(link);
            affectedProfileIds.add(profileId);
        }
        markRoleIntelligenceStale(affectedProfileIds);
        return toResponse(reference);
    }

    @Transactional
    public void delete(UUID id) {
        Reference reference = findReference(id);
        references.delete(reference);
        references.flush();
        storage.delete(reference);
    }

    @Transactional
    public ReferenceResponse restore(UUID id) {
        Reference reference = findReference(id);
        reference.setStatus(ReferenceStatus.ACTIVE);
        return toResponse(reference);
    }

    @Transactional(readOnly = true)
    public DownloadFile download(UUID id) {
        Reference reference = findReference(id);
        Path path = storage.resolve(reference);
        return new DownloadFile(path, reference.getOriginalFileName(), reference.getMimeType());
    }

    private void applyFile(Reference reference, StoredFile storedFile) {
        reference.setOriginalFileName(storedFile.originalFileName());
        reference.setStoredFileName(storedFile.storedFileName());
        reference.setStoragePath(storedFile.storagePath());
        reference.setMimeType(storedFile.mimeType());
        reference.setFileSize(storedFile.fileSize());
    }

    private Reference findReference(UUID id) {
        return references.findById(id).orElseThrow(() -> new NotFoundException("REFERENCE_NOT_FOUND", "Reference could not be found."));
    }

    private ReferenceResponse toResponse(Reference r) {
        return new ReferenceResponse(r.getId(), r.getReferenceType(), r.getInputType(), r.getTitle(), r.getDescription(),
                r.getOriginalFileName(), r.getMimeType(), r.getFileSize(), r.getContentText(), r.getSourceCompany(),
                r.getSourceRole(), r.getSuggestedRole(), r.getNotes(), r.getStatus(), r.getProcessingStatus(), r.getProcessedAt(), r.getProcessingError(),
                r.getCreatedAt(), r.getUpdatedAt(), r.getProfiles().stream().map(link -> new ProfileSummary(
                        link.getProfile().getId(), link.getProfile().getDesignation(), link.getProfile().getRoleFamily(),
                        link.getProfile().getStatus().name())).toList());
    }

    private static <T> List<T> nullToList(List<T> values) {
        return values == null ? List.of() : values;
    }

    private void markRoleIntelligenceStale(List<UUID> profileIds) {
        profileIds.stream().distinct().forEach(profileId ->
                roleIntelligence.findByProfileId(profileId).forEach(intelligence -> intelligence.setStatus(RoleIntelligenceStatus.STALE)));
    }

    private void cleanup(StoredFile storedFile, ReferenceType type) {
        Reference cleanup = new Reference();
        cleanup.setReferenceType(type);
        cleanup.setStoredFileName(storedFile.storedFileName());
        cleanup.setStoragePath(storedFile.storagePath());
        storage.delete(cleanup);
    }

    public record DownloadFile(Path path, String originalFileName, String mimeType) {}
}
