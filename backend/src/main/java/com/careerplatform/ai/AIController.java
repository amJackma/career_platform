package com.careerplatform.ai;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
public class AIController {
    private final AIService service;

    public AIController(AIService service) {
        this.service = service;
    }

    @GetMapping("/status")
    public AIStatus status() {
        return new AIStatus(service.isConfigured());
    }

    public record AIStatus(boolean configured) {}
}
