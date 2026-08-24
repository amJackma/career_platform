package com.careerplatform.ai;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class ConfiguredAIService implements AIService {
    private final AIProperties properties;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;

    public ConfiguredAIService(AIProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(properties.getConnectTimeoutMs());
        requestFactory.setReadTimeout(properties.getRequestTimeoutMs());
        this.restClient = RestClient.builder()
                .baseUrl("https://api.openai.com/v1")
                .requestFactory(requestFactory)
                .build();
    }

    @Override
    public AIResult analyzeReference(String prompt, String normalizedText, String model) {
        if (!isConfigured()) {
            throw new AIProviderNotConfiguredException();
        }
        if (isMock()) {
            return mockAnalysis(normalizedText, model);
        }
        return callOpenAI(prompt, normalizedText, model);
    }

    @Override
    public AIResult analyzeTargetJob(String prompt, String normalizedText, String model) {
        if (!isConfigured()) {
            throw new AIProviderNotConfiguredException();
        }
        if (isMock()) {
            return mockTargetJobAnalysis(normalizedText, model);
        }
        return callOpenAI(prompt, normalizedText, model);
    }

    @Override
    public AIResult generateResumeSection(String prompt, Map<String, Object> context, String model) {
        if (!isConfigured()) {
            throw new AIProviderNotConfiguredException();
        }
        if (isMock()) {
            return mockResumeSection(context, model);
        }
        return callOpenAI(prompt, write(context), model);
    }

    @Override
    public AIResult mergeRoleIntelligence(String prompt, Map<String, Object> structuredInputs, String model) {
        if (!isConfigured()) {
            throw new AIProviderNotConfiguredException();
        }
        if (isMock()) {
            return new AIResult(structuredInputs, model, null, null, 0);
        }
        return callOpenAI(prompt, write(structuredInputs), model);
    }

    @Override
    public boolean isConfigured() {
        return isMock() || ("openai".equalsIgnoreCase(properties.getProvider()) && properties.getApiKey() != null && !properties.getApiKey().isBlank());
    }

    private boolean isMock() {
        return "mock".equalsIgnoreCase(properties.getProvider());
    }

    private AIResult mockAnalysis(String text, String model) {
        List<String> skills = selectTerms(text, List.of("Python", "Java", "TypeScript", "SQL", "PostgreSQL", "Docker", "AWS", "LLM", "RAG", "Airflow", "Power BI"));
        List<String> technologies = selectTerms(text, List.of("PostgreSQL", "Docker", "AWS", "Next.js", "Airflow", "Tableau", "Meta Ads", "REST APIs", "Vector Search"));
        Map<String, Object> json = new LinkedHashMap<>();
        json.put("skills", toItems(skills.isEmpty() ? List.of("Communication", "Problem Solving") : skills));
        json.put("skillCategories", List.of(Map.of("name", "Core Skills", "items", skills)));
        json.put("experienceThemes", toItems(selectTerms(text, List.of("RAG", "backend services", "reporting", "forecasting", "campaign optimization", "data pipelines"))));
        json.put("responsibilities", toItems(List.of("Build reliable workflows", "Collaborate with stakeholders", "Improve operating outcomes")));
        json.put("technologies", toItems(technologies));
        json.put("metrics", toItems(selectTerms(text, List.of("latency", "accuracy", "cost", "reliability", "automation", "throughput", "ROAS", "CAC"))));
        json.put("projectThemes", toItems(selectTerms(text, List.of("document intelligence", "AI agent", "analytics platform", "forecasting model", "campaign reporting"))));
        json.put("keywords", toItems(selectTerms(text, List.of("LLM", "RAG", "APIs", "cloud", "analytics", "optimization", "automation"))));
        json.put("senioritySignals", toItems(selectTerms(text, List.of("lead", "senior", "owned", "strategy", "stakeholders"))));
        json.put("domainTerms", toItems(selectTerms(text, List.of("enterprise", "finance", "marketing", "operations", "support"))));
        json.put("resumeSectionPatterns", toItems(List.of("summary", "skills", "experience", "projects")));
        json.put("writingStyleCharacteristics", toItems(List.of("concise", "business-impact-focused", "metric-aware")));
        json.put("educationCertificationPatterns", List.of());
        return new AIResult(json, model, estimateTokens(text), estimateTokens(write(json)), 0);
    }

    private AIResult mockTargetJobAnalysis(String text, String model) {
        List<String> requiredSkills = selectTerms(text, List.of("Python", "Java", "TypeScript", "RAG", "Kubernetes", "Docker", "SQL", "Leadership"));
        List<String> technologies = selectTerms(text, List.of("PostgreSQL", "Kubernetes", "Docker", "AWS", "Azure", "REST APIs", "Vector Search"));
        Map<String, Object> json = new LinkedHashMap<>();
        json.put("jobTitle", text.toLowerCase(Locale.ROOT).contains("senior") ? "Senior Role" : "Target Role");
        json.put("roleFamily", "General");
        json.put("seniority", text.toLowerCase(Locale.ROOT).contains("senior") ? "Senior" : "");
        json.put("requiredSkills", requiredSkills);
        json.put("preferredSkills", selectTerms(text, List.of("Airflow", "Power BI", "Tableau", "Terraform", "Monitoring")));
        json.put("technologies", technologies);
        json.put("responsibilities", selectTerms(text, List.of("Build", "Lead", "Collaborate", "Design", "Maintain")));
        json.put("experienceThemes", selectTerms(text, List.of("retrieval-augmented generation", "distributed systems", "backend services", "data pipelines", "campaign optimization")));
        json.put("keywords", selectTerms(text, List.of("LLM", "RAG", "APIs", "cloud", "automation", "analytics")));
        json.put("domainTerms", selectTerms(text, List.of("enterprise", "finance", "marketing", "operations", "healthcare")));
        json.put("educationRequirements", selectTerms(text, List.of("Bachelor", "Master", "Computer Science", "Finance")));
        json.put("certificationRequirements", selectTerms(text, List.of("AWS Certified", "PMP", "CFA")));
        json.put("highPriorityRequirements", requiredSkills);
        json.put("locationWorkArrangement", "");
        return new AIResult(json, model, estimateTokens(text), estimateTokens(write(json)), 0);
    }

    @SuppressWarnings("unchecked")
    private AIResult mockResumeSection(Map<String, Object> context, String model) {
        String type = String.valueOf(context.getOrDefault("sectionType", ""));
        Map<String, Object> json = new LinkedHashMap<>();
        if ("summary".equals(type)) {
            Map<String, Object> candidate = map(context.get("candidate"));
            Map<String, Object> profile = map(context.get("profile"));
            List<String> skills = (List<String>) candidate.getOrDefault("verifiedSkills", List.of());
            String name = String.valueOf(candidate.getOrDefault("name", "Candidate"));
            String designation = String.valueOf(profile.getOrDefault("designation", "professional"));
            String skillText = skills.isEmpty() ? "verified experience" : String.join(", ", skills.stream().limit(3).toList());
            json.put("summary", name + " is a " + designation + " with verified experience in " + skillText + ".");
        } else if ("experience".equals(type)) {
            Map<String, Object> experience = map(context.get("experience"));
            String id = String.valueOf(experience.getOrDefault("id", ""));
            String responsibilities = String.valueOf(experience.getOrDefault("responsibilities", "Contributed to business and technical delivery."));
            List<String> technologies = (List<String>) experience.getOrDefault("technologies", List.of());
            json.put("experienceId", id);
            json.put("bullets", List.of(Map.of(
                    "text", "Delivered " + concise(responsibilities) + technologySuffix(technologies),
                    "sourceFactIds", List.of(id),
                    "keywordsUsed", technologies)));
        } else if ("project".equals(type)) {
            Map<String, Object> project = map(context.get("project"));
            String id = String.valueOf(project.getOrDefault("id", ""));
            String name = String.valueOf(project.getOrDefault("name", "Project"));
            List<String> technologies = (List<String>) project.getOrDefault("technologies", List.of());
            json.put("projectId", id);
            json.put("name", name);
            json.put("description", String.valueOf(project.getOrDefault("description", "")));
            json.put("bullets", List.of(Map.of(
                    "text", "Applied verified project work" + technologySuffix(technologies),
                    "sourceFactIds", List.of(id),
                    "keywordsUsed", technologies)));
            json.put("technologies", technologies);
        } else if ("ai-edit".equals(type)) {
            String currentText = String.valueOf(context.getOrDefault("currentText", ""));
            json.put("text", improveText(currentText, String.valueOf(context.getOrDefault("operation", ""))));
            json.put("sourceFactIds", context.getOrDefault("sourceFactIds", List.of()));
            json.put("keywordsUsed", context.getOrDefault("keywords", List.of()));
        }
        return new AIResult(json, model, estimateTokens(write(context)), estimateTokens(write(json)), 0);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> map(Object value) {
        return value instanceof Map<?, ?> ? (Map<String, Object>) value : Map.of();
    }

    private String concise(String value) {
        if (value == null || value.isBlank()) {
            return "selected responsibilities";
        }
        return value.length() > 120 ? value.substring(0, 120) : value;
    }

    private String technologySuffix(List<String> technologies) {
        return technologies == null || technologies.isEmpty() ? "." : " using " + String.join(", ", technologies) + ".";
    }

    private String improveText(String currentText, String operation) {
        String trimmed = currentText == null ? "" : currentText.trim();
        if (trimmed.isBlank()) {
            return "";
        }
        if (operation.toLowerCase(Locale.ROOT).contains("shorten") && trimmed.length() > 120) {
            return trimmed.substring(0, 120).replaceAll("\\s+\\S*$", "") + ".";
        }
        return trimmed.startsWith("Improved ") || trimmed.startsWith("Built ") ? trimmed : "Improved " + Character.toLowerCase(trimmed.charAt(0)) + trimmed.substring(1);
    }

    @SuppressWarnings("unchecked")
    private AIResult callOpenAI(String prompt, String input, String model) {
        long started = System.currentTimeMillis();
        Map<String, Object> request = Map.of(
                "model", model,
                "response_format", Map.of("type", "json_object"),
                "messages", List.of(
                        Map.of("role", "system", "content", prompt + "\nReturn valid JSON only."),
                        Map.of("role", "user", "content", input)));
        Map<String, Object> response = restClient.post()
                .uri("/chat/completions")
                .header("Authorization", "Bearer " + properties.getApiKey())
                .body(request)
                .retrieve()
                .body(Map.class);
        if (response == null) {
            throw new IllegalArgumentException("AI provider returned an empty response.");
        }
        List<Map<String, Object>> choices = (List<Map<String, Object>>) response.get("choices");
        if (choices == null || choices.isEmpty()) {
            throw new IllegalArgumentException("AI provider returned no structured output.");
        }
        Map<String, Object> message = (Map<String, Object>) choices.get(0).get("message");
        String content = message == null ? "" : String.valueOf(message.get("content"));
        try {
            Map<String, Object> json = objectMapper.readValue(content, Map.class);
            Map<String, Object> usage = usage(response.get("usage"));
            return new AIResult(json, model, intValue(usage.get("prompt_tokens")), intValue(usage.get("completion_tokens")), System.currentTimeMillis() - started);
        } catch (Exception exception) {
            throw new IllegalArgumentException("AI response was malformed.");
        }
    }

    private Integer intValue(Object value) {
        return value instanceof Number number ? number.intValue() : null;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> usage(Object value) {
        return value instanceof Map<?, ?> ? (Map<String, Object>) value : Map.of();
    }

    private List<String> selectTerms(String text, List<String> terms) {
        String lower = text.toLowerCase(Locale.ROOT);
        return terms.stream().filter(term -> lower.contains(term.toLowerCase(Locale.ROOT))).distinct().toList();
    }

    private List<Map<String, Object>> toItems(List<String> names) {
        return names.stream().filter(name -> name != null && !name.isBlank()).distinct()
                .map(name -> Map.<String, Object>of("name", name, "importance", "MEDIUM")).toList();
    }

    private int estimateTokens(String value) {
        return Math.max(1, value.length() / 4);
    }

    private String write(Map<String, Object> value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception exception) {
            return value.toString();
        }
    }
}
