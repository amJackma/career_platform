package com.careerplatform.targetjob;

import static com.careerplatform.targetjob.TargetJobDTO.*;

import java.net.URI;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/target-jobs")
public class TargetJobController {
    private final TargetJobService service;

    public TargetJobController(TargetJobService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<TargetJobResponse> create(@Valid @RequestBody TargetJobRequest request) {
        TargetJobResponse response = service.create(request);
        return ResponseEntity.created(URI.create("/api/target-jobs/" + response.id())).body(response);
    }

    @GetMapping("/{id}")
    public TargetJobResponse get(@PathVariable UUID id) {
        return service.get(id);
    }

    @PatchMapping("/{id}")
    public TargetJobResponse update(@PathVariable UUID id, @Valid @RequestBody TargetJobRequest request) {
        return service.update(id, request);
    }

    @PostMapping("/{id}/analyze")
    public TargetJobAnalysisResponse analyze(@PathVariable UUID id) {
        return service.analyze(id);
    }

    @GetMapping("/{id}/analysis")
    public TargetJobAnalysisResponse analysis(@PathVariable UUID id) {
        return service.analysis(id);
    }

    @PostMapping("/{id}/match")
    public JDMatchResult match(@PathVariable UUID id, @Valid @RequestBody MatchRequest request) {
        return service.match(id, request);
    }
}
