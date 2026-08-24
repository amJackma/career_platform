package com.careerplatform.resume;

import static com.careerplatform.resume.ResumeDTO.*;

import java.net.URI;
import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/resumes")
public class ResumeController {
    private final ResumeService service;
    private final ResumeGenerationService generation;
    private final ResumeEditorService editor;

    public ResumeController(ResumeService service, ResumeGenerationService generation, ResumeEditorService editor) {
        this.service = service;
        this.generation = generation;
        this.editor = editor;
    }

    @GetMapping
    public List<ResumeResponse> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    public ResumeResponse get(@PathVariable UUID id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<ResumeResponse> create(@Valid @RequestBody ResumeRequest request) {
        ResumeResponse response = service.create(request);
        return ResponseEntity.created(URI.create("/api/resumes/" + response.id())).body(response);
    }

    @PatchMapping("/{id}")
    public ResumeResponse update(@PathVariable UUID id, @RequestBody ResumePatchRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/generation-plan")
    public GenerationPlanResponse savePlan(@PathVariable UUID id, @Valid @RequestBody GenerationPlanRequest request) {
        return service.savePlan(id, request);
    }

    @GetMapping("/{id}/generation-plan")
    public GenerationPlanResponse getPlan(@PathVariable UUID id) {
        return service.getPlan(id);
    }

    @PostMapping("/{id}/generate")
    public ResumeGenerationResult generate(@PathVariable UUID id) {
        return generation.generate(id);
    }

    @GetMapping("/{id}/content")
    public ResumeContentResponse content(@PathVariable UUID id) {
        return generation.getContent(id);
    }

    @PutMapping("/{id}/content")
    public ResumeContentResponse updateContent(@PathVariable UUID id, @Valid @RequestBody ResumeContentUpdateRequest request) {
        return editor.updateContent(id, request);
    }

    @PostMapping("/{id}/sections/summary/regenerate")
    public ResumeContentResponse regenerateSummary(@PathVariable UUID id) {
        return generation.regenerateSummary(id);
    }

    @PostMapping("/{id}/experience/{experienceId}/regenerate")
    public ResumeContentResponse regenerateExperience(@PathVariable UUID id, @PathVariable UUID experienceId) {
        return generation.regenerateExperience(id, experienceId);
    }

    @PostMapping("/{id}/projects/{projectId}/regenerate")
    public ResumeContentResponse regenerateProject(@PathVariable UUID id, @PathVariable UUID projectId) {
        return generation.regenerateProject(id, projectId);
    }

    @GetMapping("/{id}/versions")
    public List<ResumeVersionResponse> versions(@PathVariable UUID id) {
        return generation.versions(id);
    }

    @PostMapping("/{id}/versions")
    public ResumeVersionResponse createVersion(@PathVariable UUID id, @RequestBody VersionCreateRequest request) {
        return editor.createVersion(id, request);
    }

    @GetMapping("/{id}/versions/{versionId}")
    public ResumeVersionResponse version(@PathVariable UUID id, @PathVariable UUID versionId) {
        return editor.getVersion(id, versionId);
    }

    @PostMapping("/{id}/versions/{versionId}/restore")
    public ResumeContentResponse restoreVersion(@PathVariable UUID id, @PathVariable UUID versionId) {
        return editor.restoreVersion(id, versionId);
    }

    @PostMapping("/{id}/ai-edit")
    public ResumeAIEditSuggestionResponse aiEdit(@PathVariable UUID id, @Valid @RequestBody ResumeAIEditRequest request) {
        return editor.suggestEdit(id, request);
    }
}
