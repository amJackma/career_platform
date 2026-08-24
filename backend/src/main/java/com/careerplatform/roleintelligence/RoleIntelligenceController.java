package com.careerplatform.roleintelligence;

import static com.careerplatform.roleintelligence.RoleIntelligenceDTO.*;

import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/profiles/{profileId}/role-intelligence")
public class RoleIntelligenceController {
    private final RoleIntelligenceService service;

    public RoleIntelligenceController(RoleIntelligenceService service) {
        this.service = service;
    }

    @PostMapping("/build")
    public RoleIntelligenceResponse build(@PathVariable UUID profileId) {
        return service.build(profileId);
    }

    @GetMapping
    public RoleIntelligenceResponse get(@PathVariable UUID profileId) {
        return service.get(profileId);
    }
}
