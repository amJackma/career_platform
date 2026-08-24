package com.careerplatform.ai;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

@Service
public class ContextBuilder {
    public Map<String, Object> roleIntelligenceInputs(String profileDesignation, List<Map<String, Object>> analyses) {
        return Map.of("profileDesignation", profileDesignation, "referenceAnalyses", analyses);
    }
}
