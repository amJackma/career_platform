package com.careerplatform.candidate;

import static com.careerplatform.candidate.CandidateDTO.*;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/candidates")
public class CandidateController {
    private final CandidateService service;
    public CandidateController(CandidateService service) { this.service = service; }

    @GetMapping public List<CandidateResponse> list() { return service.list(); }
    @PostMapping @ResponseStatus(HttpStatus.CREATED) public CandidateResponse create(@Valid @RequestBody CandidateRequest request) { return service.create(request); }
    @GetMapping("/{id}") public CandidateResponse get(@PathVariable UUID id) { return service.get(id); }
    @PatchMapping("/{id}") public CandidateResponse update(@PathVariable UUID id, @Valid @RequestBody CandidateRequest request) { return service.update(id, request); }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable UUID id) { service.delete(id); }

    @GetMapping("/{candidateId}/experiences") public List<ExperienceResponse> experiences(@PathVariable UUID candidateId) { return service.listExperiences(candidateId); }
    @PostMapping("/{candidateId}/experiences") @ResponseStatus(HttpStatus.CREATED) public ExperienceResponse addExperience(@PathVariable UUID candidateId, @Valid @RequestBody ExperienceRequest request) { return service.addExperience(candidateId, request); }
    @PatchMapping("/{candidateId}/experiences/{id}") public ExperienceResponse updateExperience(@PathVariable UUID candidateId, @PathVariable UUID id, @Valid @RequestBody ExperienceRequest request) { return service.updateExperience(candidateId, id, request); }
    @DeleteMapping("/{candidateId}/experiences/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void deleteExperience(@PathVariable UUID candidateId, @PathVariable UUID id) { service.deleteExperience(candidateId, id); }

    @GetMapping("/{candidateId}/education") public List<EducationResponse> education(@PathVariable UUID candidateId) { return service.listEducation(candidateId); }
    @PostMapping("/{candidateId}/education") @ResponseStatus(HttpStatus.CREATED) public EducationResponse addEducation(@PathVariable UUID candidateId, @Valid @RequestBody EducationRequest request) { return service.addEducation(candidateId, request); }
    @PatchMapping("/{candidateId}/education/{id}") public EducationResponse updateEducation(@PathVariable UUID candidateId, @PathVariable UUID id, @Valid @RequestBody EducationRequest request) { return service.updateEducation(candidateId, id, request); }
    @DeleteMapping("/{candidateId}/education/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void deleteEducation(@PathVariable UUID candidateId, @PathVariable UUID id) { service.deleteEducation(candidateId, id); }

    @GetMapping("/{candidateId}/skills") public List<SkillResponse> skills(@PathVariable UUID candidateId) { return service.listSkills(candidateId); }
    @PostMapping("/{candidateId}/skills") @ResponseStatus(HttpStatus.CREATED) public SkillResponse addSkill(@PathVariable UUID candidateId, @Valid @RequestBody SkillRequest request) { return service.addSkill(candidateId, request); }
    @DeleteMapping("/{candidateId}/skills/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void deleteSkill(@PathVariable UUID candidateId, @PathVariable UUID id) { service.deleteSkill(candidateId, id); }

    @GetMapping("/{candidateId}/projects") public List<ProjectResponse> projects(@PathVariable UUID candidateId) { return service.listProjects(candidateId); }
    @PostMapping("/{candidateId}/projects") @ResponseStatus(HttpStatus.CREATED) public ProjectResponse addProject(@PathVariable UUID candidateId, @Valid @RequestBody ProjectRequest request) { return service.addProject(candidateId, request); }
    @PatchMapping("/{candidateId}/projects/{id}") public ProjectResponse updateProject(@PathVariable UUID candidateId, @PathVariable UUID id, @Valid @RequestBody ProjectRequest request) { return service.updateProject(candidateId, id, request); }
    @DeleteMapping("/{candidateId}/projects/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void deleteProject(@PathVariable UUID candidateId, @PathVariable UUID id) { service.deleteProject(candidateId, id); }
}
