package com.careerplatform.ai;

public class AIProviderNotConfiguredException extends RuntimeException {
    public AIProviderNotConfiguredException() {
        super("AI processing is not configured.");
    }
}
