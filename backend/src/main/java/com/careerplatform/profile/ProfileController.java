package com.careerplatform.profile;

import static com.careerplatform.profile.ProfileDTO.*;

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
@RequestMapping("/api")
public class ProfileController {
    private final ProfileService service;
    public ProfileController(ProfileService service) { this.service = service; }

    @GetMapping("/profiles") public List<ProfileResponse> list() { return service.list(); }
    @PostMapping("/profiles") @ResponseStatus(HttpStatus.CREATED) public ProfileResponse create(@Valid @RequestBody ProfileRequest request) { return service.create(request); }
    @GetMapping("/profiles/{id}") public ProfileResponse get(@PathVariable UUID id) { return service.get(id); }
    @PatchMapping("/profiles/{id}") public ProfileResponse update(@PathVariable UUID id, @Valid @RequestBody ProfileRequest request) { return service.update(id, request); }
    @DeleteMapping("/profiles/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) public void delete(@PathVariable UUID id) { service.delete(id); }
    @PostMapping("/profiles/{id}/duplicate") @ResponseStatus(HttpStatus.CREATED) public ProfileResponse duplicate(@PathVariable UUID id) { return service.duplicate(id); }
    @GetMapping("/candidates/{candidateId}/profiles") public List<ProfileResponse> byCandidate(@PathVariable UUID candidateId) { return service.listByCandidate(candidateId); }
}
