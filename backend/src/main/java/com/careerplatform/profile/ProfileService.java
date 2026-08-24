package com.careerplatform.profile;

import static com.careerplatform.profile.ProfileDTO.*;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.careerplatform.candidate.Candidate;
import com.careerplatform.candidate.CandidateRepository;
import com.careerplatform.common.NotFoundException;
import com.careerplatform.profile.ProfileEnums.*;
import com.careerplatform.reference.Reference;
import com.careerplatform.reference.ReferenceRepository;

@Service
public class ProfileService {
    private final ProfileRepository profiles;
    private final CandidateRepository candidates;
    private final ReferenceRepository references;

    public ProfileService(ProfileRepository profiles, CandidateRepository candidates, ReferenceRepository references) {
        this.profiles = profiles;
        this.candidates = candidates;
        this.references = references;
    }

    @Transactional(readOnly = true)
    public List<ProfileResponse> list() { return profiles.findAll().stream().map(this::toResponse).toList(); }

    @Transactional(readOnly = true)
    public List<ProfileResponse> listByCandidate(UUID candidateId) {
        ensureCandidate(candidateId);
        return profiles.findByCandidateIdOrderByUpdatedAtDesc(candidateId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ProfileResponse get(UUID id) { return toResponse(findProfile(id)); }

    @Transactional
    public ProfileResponse create(ProfileRequest request) {
        Profile profile = new Profile();
        apply(profile, request);
        return toResponse(profiles.save(profile));
    }

    @Transactional
    public ProfileResponse update(UUID id, ProfileRequest request) {
        Profile profile = findProfile(id);
        apply(profile, request);
        return toResponse(profile);
    }

    @Transactional
    public void delete(UUID id) { profiles.delete(findProfile(id)); }

    @Transactional
    public ProfileResponse duplicate(UUID id) {
        Profile source = findProfile(id);
        Profile copy = new Profile();
        copy.setCandidate(source.getCandidate());
        copy.setDesignation(source.getDesignation() + " Copy");
        copy.setRoleFamily(source.getRoleFamily());
        copy.setDescription(source.getDescription());
        copy.setStatus(ProfileStatus.DRAFT);
        source.getFields().forEach(field -> copy.getFields().add(copyField(copy, field)));
        source.getSkills().forEach(skill -> copy.getSkills().add(copySkill(copy, skill)));
        source.getExperienceThemes().forEach(theme -> copy.getExperienceThemes().add(copyTheme(copy, theme)));
        source.getMetrics().forEach(metric -> copy.getMetrics().add(copyMetric(copy, metric)));
        source.getProjectThemes().forEach(theme -> copy.getProjectThemes().add(copyProjectTheme(copy, theme)));
        source.getReferences().forEach(link -> {
            ProfileReferenceLink next = new ProfileReferenceLink();
            next.setProfile(copy);
            next.setReference(link.getReference());
            copy.getReferences().add(next);
        });
        return toResponse(profiles.save(copy));
    }

    private void apply(Profile profile, ProfileRequest request) {
        validateActiveProfile(request);
        profile.setCandidate(ensureCandidate(request.candidateId()));
        profile.setDesignation(request.designation());
        profile.setRoleFamily(request.roleFamily());
        profile.setDescription(request.description());
        profile.setStatus(request.status() == null ? ProfileStatus.DRAFT : request.status());
        profile.getFields().clear();
        nullToList(request.fields()).forEach(field -> profile.getFields().add(toEntity(profile, field)));
        profile.getSkills().clear();
        nullToList(request.skills()).forEach(skill -> profile.getSkills().add(toEntity(profile, skill)));
        profile.getExperienceThemes().clear();
        nullToList(request.experienceThemes()).forEach(theme -> profile.getExperienceThemes().add(toEntity(profile, theme)));
        profile.getMetrics().clear();
        nullToList(request.metrics()).forEach(metric -> profile.getMetrics().add(toEntity(profile, metric)));
        profile.getProjectThemes().clear();
        nullToList(request.projectThemes()).forEach(theme -> profile.getProjectThemes().add(toEntity(profile, theme)));
        profile.getReferences().clear();
        nullToList(request.referenceIds()).forEach(referenceId -> {
            Reference reference = references.findById(referenceId)
                    .orElseThrow(() -> new NotFoundException("REFERENCE_NOT_FOUND", "Reference could not be found."));
            ProfileReferenceLink link = new ProfileReferenceLink();
            link.setProfile(profile);
            link.setReference(reference);
            profile.getReferences().add(link);
        });
    }

    private void validateActiveProfile(ProfileRequest request) {
        if (request.status() == ProfileStatus.ACTIVE) {
            if (request.fields() == null || request.fields().stream().noneMatch(field -> field.fieldGroup() == FieldGroup.RESUME_OUTPUT)) {
                throw new IllegalArgumentException("Active profiles require at least one resume-output field.");
            }
        }
        nullToList(request.fields()).forEach(field -> {
            if ((field.fieldType() == FieldType.SELECT || field.fieldType() == FieldType.MULTI_SELECT)
                    && (field.options() == null || field.options().isEmpty())) {
                throw new IllegalArgumentException("Select and multi-select fields require at least one option.");
            }
        });
    }

    private Candidate ensureCandidate(UUID id) {
        return candidates.findById(id).orElseThrow(() -> new NotFoundException("CANDIDATE_NOT_FOUND", "Candidate could not be found."));
    }
    private Profile findProfile(UUID id) {
        return profiles.findById(id).orElseThrow(() -> new NotFoundException("PROFILE_NOT_FOUND", "Profile could not be found."));
    }
    private static <T> List<T> nullToList(List<T> values) { return values == null ? List.of() : values; }

    private ProfileField toEntity(Profile profile, FieldRequest r) {
        ProfileField e = new ProfileField();
        e.setProfile(profile); e.setFieldKey(r.fieldKey()); e.setLabel(r.label()); e.setFieldType(r.fieldType());
        e.setRequired(r.required()); e.setDisplayOnResume(r.displayOnResume()); e.setUseForAI(r.useForAI());
        e.setImportance(r.importance() == null ? Importance.MEDIUM : r.importance()); e.setOptions(r.options());
        e.setSortOrder(r.sortOrder()); e.setFieldGroup(r.fieldGroup()); return e;
    }
    private ProfileSkill toEntity(Profile profile, SkillRequest r) {
        ProfileSkill e = new ProfileSkill(); e.setProfile(profile); e.setCategory(r.category()); e.setSkillName(r.skillName());
        e.setImportance(r.importance() == null ? Importance.MEDIUM : r.importance()); e.setRequirementType(r.requirementType() == null ? RequirementType.PREFERRED : r.requirementType()); e.setSortOrder(r.sortOrder()); return e;
    }
    private ProfileExperienceTheme toEntity(Profile profile, ExperienceThemeRequest r) {
        ProfileExperienceTheme e = new ProfileExperienceTheme(); e.setProfile(profile); e.setName(r.name()); e.setDescription(r.description()); e.setImportance(r.importance() == null ? Importance.MEDIUM : r.importance()); e.setSortOrder(r.sortOrder()); return e;
    }
    private ProfileMetric toEntity(Profile profile, MetricRequest r) {
        ProfileMetric e = new ProfileMetric(); e.setProfile(profile); e.setName(r.name()); e.setDescription(r.description()); e.setImportance(r.importance() == null ? Importance.MEDIUM : r.importance()); e.setUnitType(r.unitType() == null ? MetricUnitType.TEXT : r.unitType()); e.setSortOrder(r.sortOrder()); return e;
    }
    private ProfileProjectTheme toEntity(Profile profile, ProjectThemeRequest r) {
        ProfileProjectTheme e = new ProfileProjectTheme(); e.setProfile(profile); e.setName(r.name()); e.setDescription(r.description()); e.setRecommendedTechnologies(r.recommendedTechnologies()); e.setImportance(r.importance() == null ? Importance.MEDIUM : r.importance()); e.setSortOrder(r.sortOrder()); return e;
    }

    private ProfileResponse toResponse(Profile p) {
        return new ProfileResponse(p.getId(), p.getCandidate().getId(), p.getDesignation(), p.getRoleFamily(), p.getDescription(), p.getStatus(), p.getCreatedAt(), p.getUpdatedAt(), completeness(p),
                p.getFields().stream().map(this::toResponse).toList(), p.getSkills().stream().map(this::toResponse).toList(),
                p.getExperienceThemes().stream().map(this::toResponse).toList(), p.getMetrics().stream().map(this::toResponse).toList(),
                p.getProjectThemes().stream().map(this::toResponse).toList(), p.getReferences().stream().map(link -> toResponse(link.getReference())).toList());
    }
    private FieldResponse toResponse(ProfileField f) { return new FieldResponse(f.getId(), f.getFieldKey(), f.getLabel(), f.getFieldType(), f.isRequired(), f.isDisplayOnResume(), f.isUseForAI(), f.getImportance(), f.getOptions(), f.getSortOrder(), f.getFieldGroup()); }
    private SkillResponse toResponse(ProfileSkill s) { return new SkillResponse(s.getId(), s.getCategory(), s.getSkillName(), s.getImportance(), s.getRequirementType(), s.getSortOrder()); }
    private ExperienceThemeResponse toResponse(ProfileExperienceTheme t) { return new ExperienceThemeResponse(t.getId(), t.getName(), t.getDescription(), t.getImportance(), t.getSortOrder()); }
    private MetricResponse toResponse(ProfileMetric m) { return new MetricResponse(m.getId(), m.getName(), m.getDescription(), m.getImportance(), m.getUnitType(), m.getSortOrder()); }
    private ProjectThemeResponse toResponse(ProfileProjectTheme t) { return new ProjectThemeResponse(t.getId(), t.getName(), t.getDescription(), t.getRecommendedTechnologies(), t.getImportance(), t.getSortOrder()); }
    private ReferenceResponse toResponse(Reference r) { return new ReferenceResponse(r.getId(), r.getTitle(), r.getReferenceType(), r.getOriginalFileName(), r.getCreatedAt()); }

    private int completeness(Profile p) {
        int checks = 0;
        checks += p.getCandidate() != null && p.getDesignation() != null && !p.getDesignation().isBlank() ? 1 : 0;
        checks += !p.getFields().isEmpty() ? 1 : 0;
        checks += !p.getSkills().isEmpty() ? 1 : 0;
        checks += !p.getExperienceThemes().isEmpty() ? 1 : 0;
        checks += !p.getMetrics().isEmpty() ? 1 : 0;
        return Math.round((checks / 5.0f) * 100);
    }
    private ProfileField copyField(Profile profile, ProfileField source) { return toEntity(profile, new FieldRequest(source.getFieldKey(), source.getLabel(), source.getFieldType(), source.isRequired(), source.isDisplayOnResume(), source.isUseForAI(), source.getImportance(), source.getOptions(), source.getSortOrder(), source.getFieldGroup())); }
    private ProfileSkill copySkill(Profile profile, ProfileSkill source) { return toEntity(profile, new SkillRequest(source.getCategory(), source.getSkillName(), source.getImportance(), source.getRequirementType(), source.getSortOrder())); }
    private ProfileExperienceTheme copyTheme(Profile profile, ProfileExperienceTheme source) { return toEntity(profile, new ExperienceThemeRequest(source.getName(), source.getDescription(), source.getImportance(), source.getSortOrder())); }
    private ProfileMetric copyMetric(Profile profile, ProfileMetric source) { return toEntity(profile, new MetricRequest(source.getName(), source.getDescription(), source.getImportance(), source.getUnitType(), source.getSortOrder())); }
    private ProfileProjectTheme copyProjectTheme(Profile profile, ProfileProjectTheme source) { return toEntity(profile, new ProjectThemeRequest(source.getName(), source.getDescription(), source.getRecommendedTechnologies(), source.getImportance(), source.getSortOrder())); }
}
