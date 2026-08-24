package com.careerplatform.candidate;

import static com.careerplatform.candidate.CandidateDTO.*;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.careerplatform.common.NotFoundException;

@Service
public class CandidateService {
    private final CandidateRepository candidates;
    private final CandidateExperienceRepository experiences;
    private final CandidateEducationRepository education;
    private final CandidateSkillRepository skills;
    private final CandidateProjectRepository projects;

    public CandidateService(CandidateRepository candidates, CandidateExperienceRepository experiences,
            CandidateEducationRepository education, CandidateSkillRepository skills, CandidateProjectRepository projects) {
        this.candidates = candidates;
        this.experiences = experiences;
        this.education = education;
        this.skills = skills;
        this.projects = projects;
    }

    @Transactional(readOnly = true)
    public List<CandidateResponse> list() {
        return candidates.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public CandidateResponse get(UUID id) {
        return toResponse(findCandidate(id));
    }

    @Transactional
    public CandidateResponse create(CandidateRequest request) {
        Candidate candidate = new Candidate();
        apply(candidate, request);
        return toResponse(candidates.save(candidate));
    }

    @Transactional
    public CandidateResponse update(UUID id, CandidateRequest request) {
        Candidate candidate = findCandidate(id);
        apply(candidate, request);
        return toResponse(candidate);
    }

    @Transactional
    public void delete(UUID id) {
        candidates.delete(findCandidate(id));
    }

    @Transactional
    public ExperienceResponse addExperience(UUID candidateId, ExperienceRequest request) {
        CandidateExperience entity = new CandidateExperience();
        entity.setCandidate(findCandidate(candidateId));
        apply(entity, request);
        return toResponse(experiences.save(entity));
    }

    @Transactional(readOnly = true)
    public List<ExperienceResponse> listExperiences(UUID candidateId) {
        ensureCandidate(candidateId);
        return experiences.findByCandidateIdOrderByStartDateDesc(candidateId).stream().map(this::toResponse).toList();
    }

    @Transactional
    public ExperienceResponse updateExperience(UUID candidateId, UUID id, ExperienceRequest request) {
        ensureCandidate(candidateId);
        CandidateExperience entity = experiences.findById(id).filter(item -> item.getCandidate().getId().equals(candidateId))
                .orElseThrow(() -> new NotFoundException("EXPERIENCE_NOT_FOUND", "Candidate experience could not be found."));
        apply(entity, request);
        return toResponse(entity);
    }

    @Transactional
    public void deleteExperience(UUID candidateId, UUID id) {
        ensureCandidate(candidateId);
        experiences.delete(experiences.findById(id).filter(item -> item.getCandidate().getId().equals(candidateId))
                .orElseThrow(() -> new NotFoundException("EXPERIENCE_NOT_FOUND", "Candidate experience could not be found.")));
    }

    @Transactional public EducationResponse addEducation(UUID candidateId, EducationRequest request) {
        CandidateEducation entity = new CandidateEducation();
        entity.setCandidate(findCandidate(candidateId));
        apply(entity, request);
        return toResponse(education.save(entity));
    }
    @Transactional(readOnly = true) public List<EducationResponse> listEducation(UUID candidateId) {
        ensureCandidate(candidateId);
        return education.findByCandidateIdOrderByEndDateDesc(candidateId).stream().map(this::toResponse).toList();
    }
    @Transactional public EducationResponse updateEducation(UUID candidateId, UUID id, EducationRequest request) {
        ensureCandidate(candidateId);
        CandidateEducation entity = education.findById(id).filter(item -> item.getCandidate().getId().equals(candidateId))
                .orElseThrow(() -> new NotFoundException("EDUCATION_NOT_FOUND", "Candidate education could not be found."));
        apply(entity, request);
        return toResponse(entity);
    }
    @Transactional public void deleteEducation(UUID candidateId, UUID id) {
        ensureCandidate(candidateId);
        education.delete(education.findById(id).filter(item -> item.getCandidate().getId().equals(candidateId))
                .orElseThrow(() -> new NotFoundException("EDUCATION_NOT_FOUND", "Candidate education could not be found.")));
    }

    @Transactional public SkillResponse addSkill(UUID candidateId, SkillRequest request) {
        CandidateSkill entity = new CandidateSkill();
        entity.setCandidate(findCandidate(candidateId));
        entity.setName(request.name());
        entity.setCategory(request.category());
        entity.setStatus(FactStatus.VERIFIED);
        return toResponse(skills.save(entity));
    }
    @Transactional(readOnly = true) public List<SkillResponse> listSkills(UUID candidateId) {
        ensureCandidate(candidateId);
        return skills.findByCandidateIdOrderByNameAsc(candidateId).stream().map(this::toResponse).toList();
    }
    @Transactional public void deleteSkill(UUID candidateId, UUID id) {
        ensureCandidate(candidateId);
        skills.delete(skills.findById(id).filter(item -> item.getCandidate().getId().equals(candidateId))
                .orElseThrow(() -> new NotFoundException("SKILL_NOT_FOUND", "Candidate skill could not be found.")));
    }

    @Transactional public ProjectResponse addProject(UUID candidateId, ProjectRequest request) {
        CandidateProject entity = new CandidateProject();
        entity.setCandidate(findCandidate(candidateId));
        apply(entity, request);
        return toResponse(projects.save(entity));
    }
    @Transactional(readOnly = true) public List<ProjectResponse> listProjects(UUID candidateId) {
        ensureCandidate(candidateId);
        return projects.findByCandidateIdOrderByProjectNameAsc(candidateId).stream().map(this::toResponse).toList();
    }
    @Transactional public ProjectResponse updateProject(UUID candidateId, UUID id, ProjectRequest request) {
        ensureCandidate(candidateId);
        CandidateProject entity = projects.findById(id).filter(item -> item.getCandidate().getId().equals(candidateId))
                .orElseThrow(() -> new NotFoundException("PROJECT_NOT_FOUND", "Candidate project could not be found."));
        apply(entity, request);
        return toResponse(entity);
    }
    @Transactional public void deleteProject(UUID candidateId, UUID id) {
        ensureCandidate(candidateId);
        projects.delete(projects.findById(id).filter(item -> item.getCandidate().getId().equals(candidateId))
                .orElseThrow(() -> new NotFoundException("PROJECT_NOT_FOUND", "Candidate project could not be found.")));
    }

    private Candidate findCandidate(UUID id) {
        return candidates.findById(id).orElseThrow(() -> new NotFoundException("CANDIDATE_NOT_FOUND", "Candidate could not be found."));
    }
    private void ensureCandidate(UUID id) { findCandidate(id); }
    private void apply(Candidate c, CandidateRequest r) {
        c.setFirstName(r.firstName()); c.setLastName(r.lastName()); c.setEmail(r.email()); c.setPhone(r.phone());
        c.setLocation(r.location()); c.setLinkedin(r.linkedin()); c.setGithub(r.github()); c.setPortfolio(r.portfolio());
    }
    private void apply(CandidateExperience e, ExperienceRequest r) {
        e.setCompany(r.company()); e.setDesignation(r.designation()); e.setLocation(r.location()); e.setStartDate(r.startDate());
        e.setCurrentlyWorking(r.currentlyWorking()); e.setEndDate(r.currentlyWorking() ? null : r.endDate()); e.setIndustry(r.industry());
        e.setResponsibilities(r.responsibilities()); e.setTechnologies(r.technologies()); e.setProjects(r.projects());
        e.setAchievements(r.achievements()); e.setMetrics(r.metrics()); e.setBusinessImpact(r.businessImpact()); e.setAdditionalNotes(r.additionalNotes());
    }
    private void apply(CandidateEducation e, EducationRequest r) {
        e.setInstitution(r.institution()); e.setDegree(r.degree()); e.setFieldOfStudy(r.fieldOfStudy()); e.setLocation(r.location());
        e.setStartDate(r.startDate()); e.setEndDate(r.endDate()); e.setDescription(r.description());
    }
    private void apply(CandidateProject p, ProjectRequest r) {
        p.setProjectName(r.projectName()); p.setDescription(r.description()); p.setRole(r.role()); p.setStartDate(r.startDate());
        p.setEndDate(r.endDate()); p.setTechnologies(r.technologies()); p.setProjectUrl(r.projectUrl());
        p.setAchievements(r.achievements()); p.setMetrics(r.metrics());
    }
    private CandidateResponse toResponse(Candidate c) {
        return new CandidateResponse(c.getId(), c.getFirstName(), c.getLastName(), c.getEmail(), c.getPhone(), c.getLocation(),
                c.getLinkedin(), c.getGithub(), c.getPortfolio(), c.getCreatedAt(), c.getUpdatedAt(),
                c.getExperiences().stream().map(this::toResponse).toList(), c.getEducation().stream().map(this::toResponse).toList(),
                c.getSkills().stream().map(this::toResponse).toList(), c.getProjects().stream().map(this::toResponse).toList());
    }
    private ExperienceResponse toResponse(CandidateExperience e) { return new ExperienceResponse(e.getId(), e.getCompany(), e.getDesignation(), e.getLocation(), e.getStartDate(), e.getEndDate(), e.isCurrentlyWorking(), e.getIndustry(), e.getResponsibilities(), e.getTechnologies(), e.getProjects(), e.getAchievements(), e.getMetrics(), e.getBusinessImpact(), e.getAdditionalNotes()); }
    private EducationResponse toResponse(CandidateEducation e) { return new EducationResponse(e.getId(), e.getInstitution(), e.getDegree(), e.getFieldOfStudy(), e.getLocation(), e.getStartDate(), e.getEndDate(), e.getDescription()); }
    private SkillResponse toResponse(CandidateSkill s) { return new SkillResponse(s.getId(), s.getName(), s.getCategory(), s.getStatus()); }
    private ProjectResponse toResponse(CandidateProject p) { return new ProjectResponse(p.getId(), p.getProjectName(), p.getDescription(), p.getRole(), p.getStartDate(), p.getEndDate(), p.getTechnologies(), p.getProjectUrl(), p.getAchievements(), p.getMetrics()); }
}
