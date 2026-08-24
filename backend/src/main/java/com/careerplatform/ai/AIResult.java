package com.careerplatform.ai;

import java.util.Map;

public record AIResult(Map<String, Object> json, String model, Integer inputTokens, Integer outputTokens, long durationMs) {}
