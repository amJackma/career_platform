package com.careerplatform.ai;

import java.util.Map;

public interface AIService {
    AIResult analyzeReference(String prompt, String normalizedText, String model);
    AIResult analyzeTargetJob(String prompt, String normalizedText, String model);
    AIResult generateResumeSection(String prompt, Map<String, Object> context, String model);
    AIResult mergeRoleIntelligence(String prompt, Map<String, Object> structuredInputs, String model);
    boolean isConfigured();
}
