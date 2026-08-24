package com.careerplatform.ai;

import java.util.Map;

import org.springframework.stereotype.Service;

import com.careerplatform.reference.ReferenceEnums.ReferenceType;

@Service
public class PromptService {
    public static final String ANALYSIS_VERSION = "ROLE_INTELLIGENCE_V1";
    public static final String TARGET_JD_ANALYSIS_VERSION = "TARGET_JD_ANALYSIS_V1";
    public static final String RESUME_SUMMARY_VERSION = "RESUME_SUMMARY_V1";
    public static final String RESUME_EXPERIENCE_VERSION = "RESUME_EXPERIENCE_V1";
    public static final String RESUME_PROJECT_VERSION = "RESUME_PROJECT_V1";
    public static final String RESUME_DOCUMENT_VERSION = "RESUME_DOCUMENT_V1";
    public static final String SUMMARY_IMPROVE_VERSION = "SUMMARY_IMPROVE_V1";
    public static final String BULLET_IMPROVE_VERSION = "BULLET_IMPROVE_V1";
    public static final String BULLET_SHORTEN_VERSION = "BULLET_SHORTEN_V1";
    public static final String BULLET_TECHNICAL_VERSION = "BULLET_TECHNICAL_V1";
    public static final String BULLET_IMPACT_VERSION = "BULLET_IMPACT_V1";
    public static final String BULLET_TARGET_ALIGN_VERSION = "BULLET_TARGET_ALIGN_V1";
    public static final String PROJECT_IMPROVE_VERSION = "PROJECT_IMPROVE_V1";

    public String referenceAnalysisPrompt(ReferenceType referenceType) {
        String sourceType = referenceType == ReferenceType.RESUME ? "reference resume" : "reference job description";
        return """
                Analyze this %s as reusable role intelligence only. Return compact JSON with keys:
                skills, skillCategories, experienceThemes, responsibilities, technologies, metrics,
                projectThemes, keywords, senioritySignals, domainTerms, resumeSectionPatterns,
                writingStyleCharacteristics, educationCertificationPatterns.
                Do not invent missing information. Do not extract personal contact information.
                Do not treat reference facts as candidate facts. Identify patterns, not copied prose.
                """.formatted(sourceType);
    }

    public String roleIntelligenceMergePrompt() {
        return """
                Merge the supplied structured reference analyses into compact profile-level role intelligence JSON.
                Deduplicate, preserve source-derived recommendations, and do not create candidate facts.
                Return keys: skills, technologies, experienceThemes, metrics, projectThemes, keywords,
                senioritySignals, domainTerms, sourceSummary.
                """;
    }

    public String targetJobAnalysisPrompt() {
        return """
                Analyze this target job description as a specific job the candidate may apply to.
                Return compact JSON with keys: jobTitle, roleFamily, seniority, requiredSkills,
                preferredSkills, technologies, responsibilities, experienceThemes, keywords,
                domainTerms, educationRequirements, certificationRequirements, highPriorityRequirements,
                locationWorkArrangement.
                Do not invent requirements. Use empty arrays for missing list values.
                """;
    }

    public String resumeSummaryPrompt() {
        return safetyPrefix() + """
                Generate a concise professional summary as JSON: {"summary":"..."}.
                Use 2-4 lines. Do not fabricate years of experience, metrics, skills, seniority, employers, or technologies.
                """;
    }

    public String resumeExperiencePrompt() {
        return safetyPrefix() + """
                Generate resume bullets for exactly one supplied experience.
                Return JSON: {"experienceId":"...","bullets":[{"text":"...","sourceFactIds":["..."],"keywordsUsed":["..."]}]}.
                Do not use facts from other employers. Do not add unsupported technologies, numbers, or responsibilities.
                """;
    }

    public String resumeProjectPrompt() {
        return safetyPrefix() + """
                Generate resume presentation content for exactly one supplied project.
                Return JSON: {"projectId":"...","name":"...","description":"...","bullets":[...],"technologies":[...]}.
                Preserve the factual project name. Do not add unsupported technologies, numbers, or outcomes.
                """;
    }

    public String resumeEditPrompt(String operation) {
        return safetyPrefix() + """
                Improve only the requested resume content unit. Return JSON:
                {"text":"...","sourceFactIds":["..."],"keywordsUsed":["..."]}.
                Operation: %s.
                Do not save automatically. Do not introduce unsupported skills, technologies, numbers, employers, titles, dates, or projects.
                """.formatted(operation);
    }

    private String safetyPrefix() {
        return """
                Use only supplied candidate facts. Do not invent skills, technologies, metrics, responsibilities,
                projects, employers, dates, certifications, titles, locations, revenue, savings, percentages, team sizes,
                or customer counts. If evidence is insufficient, omit the claim.
                """;
    }

    public Map<String, Object> referenceAnalysisSchema() {
        return Map.of("type", "object", "required", STRUCTURED_KEYS, "additionalProperties", false);
    }

    private static final java.util.List<String> STRUCTURED_KEYS = java.util.List.of(
            "skills", "skillCategories", "experienceThemes", "responsibilities", "technologies", "metrics",
            "projectThemes", "keywords", "senioritySignals", "domainTerms", "resumeSectionPatterns",
            "writingStyleCharacteristics", "educationCertificationPatterns");
}
