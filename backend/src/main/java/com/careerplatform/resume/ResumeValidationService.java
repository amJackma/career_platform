package com.careerplatform.resume;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;

import com.careerplatform.candidate.CandidateExperience;
import com.careerplatform.candidate.CandidateProject;
import com.careerplatform.candidate.CandidateSkill;

@Service
public class ResumeValidationService {
    private static final Pattern SUSPICIOUS_NUMBER = Pattern.compile("(\\$\\s?\\d|\\d+\\s?%|\\d+\\s?\\+|\\d+\\s?(users|customers|people|person|member|members|transactions|requests|teams?))", Pattern.CASE_INSENSITIVE);

    public List<String> validateSummary(String summary, List<CandidateSkill> skills, List<CandidateExperience> experiences, List<CandidateProject> projects) {
        Set<String> allowed = allowedTerms(skills, experiences, projects);
        return unsupportedTerms(summary, allowed);
    }

    public List<String> validateExperience(String text, CandidateExperience experience, List<CandidateSkill> selectedSkills) {
        Set<String> allowed = allowedTerms(List.of(), List.of(experience), List.of());
        List<String> issues = unsupportedTerms(text, allowed);
        issues.addAll(unsupportedNumbers(text, experienceFacts(experience)));
        return issues;
    }

    public List<String> validateProject(String text, CandidateProject project, List<CandidateSkill> selectedSkills) {
        Set<String> allowed = allowedTerms(List.of(), List.of(), List.of(project));
        List<String> issues = unsupportedTerms(text, allowed);
        issues.addAll(unsupportedNumbers(text, projectFacts(project)));
        return issues;
    }

    public Map<String, Object> validationJson(List<String> issues) {
        return Map.of("valid", issues.isEmpty(), "issues", issues);
    }

    private Set<String> allowedTerms(List<CandidateSkill> skills, List<CandidateExperience> experiences, List<CandidateProject> projects) {
        Set<String> allowed = new LinkedHashSet<>();
        skills.forEach(skill -> allowed.add(normalize(skill.getName())));
        experiences.forEach(experience -> {
            allowed.add(normalize(experience.getCompany()));
            allowed.add(normalize(experience.getDesignation()));
            experience.getTechnologies().forEach(tech -> allowed.add(normalize(tech)));
        });
        projects.forEach(project -> {
            allowed.add(normalize(project.getProjectName()));
            project.getTechnologies().forEach(tech -> allowed.add(normalize(tech)));
        });
        allowed.addAll(List.of("rag", "retrieval augmented generation", "api", "apis", "rest", "sql"));
        return allowed;
    }

    private List<String> unsupportedTerms(String text, Set<String> allowed) {
        String normalizedText = normalize(text);
        List<String> controlledTerms = List.of("kubernetes", "terraform", "aws", "azure", "docker", "python", "java", "postgresql", "openai", "rag");
        List<String> issues = new ArrayList<>();
        for (String term : controlledTerms) {
            if (normalizedText.contains(term) && !allowed.contains(term) && !synonymAllowed(term, allowed)) {
                issues.add("Unsupported factual term: " + term);
            }
        }
        return issues;
    }

    private List<String> unsupportedNumbers(String text, String facts) {
        if (!SUSPICIOUS_NUMBER.matcher(text).find()) {
            return List.of();
        }
        String normalizedFacts = normalize(facts);
        return SUSPICIOUS_NUMBER.matcher(text).results()
                .map(match -> match.group())
                .filter(number -> !normalizedFacts.contains(normalize(number)))
                .distinct()
                .map(number -> "Unsupported numeric claim: " + number)
                .toList();
    }

    private boolean synonymAllowed(String term, Set<String> allowed) {
        return "rag".equals(term) && allowed.contains("retrieval augmented generation");
    }

    private String experienceFacts(CandidateExperience experience) {
        return String.join(" ", List.of(value(experience.getResponsibilities()), value(experience.getAchievements()),
                value(experience.getMetrics()), value(experience.getBusinessImpact()), String.join(" ", experience.getTechnologies())));
    }

    private String projectFacts(CandidateProject project) {
        return String.join(" ", List.of(value(project.getDescription()), value(project.getAchievements()),
                value(project.getMetrics()), String.join(" ", project.getTechnologies())));
    }

    private String normalize(String value) {
        return value(value).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9%$+.]+", " ").trim();
    }

    private String value(String value) {
        return value == null ? "" : value;
    }
}
