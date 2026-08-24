package com.careerplatform.targetjob;

import static com.careerplatform.targetjob.TargetJobDTO.*;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Component;

import com.careerplatform.candidate.Candidate;
import com.careerplatform.candidate.CandidateExperience;
import com.careerplatform.candidate.CandidateProject;
import com.careerplatform.candidate.FactStatus;
import com.careerplatform.profile.Profile;
import com.careerplatform.targetjob.TargetJobEnums.MatchStatus;
import com.careerplatform.targetjob.TargetJobEnums.RelevanceLevel;

@Component
public class RequirementMatcher {
    public JDMatchResult match(UUID targetJobId, Candidate candidate, Profile profile, Map<String, Object> analysis) {
        List<RequirementMatch> requirements = new ArrayList<>();
        addRequirements(requirements, "Required Skill", strings(analysis.get("requiredSkills")), candidate, profile);
        addRequirements(requirements, "Preferred Skill", strings(analysis.get("preferredSkills")), candidate, profile);
        addRequirements(requirements, "Technology", strings(analysis.get("technologies")), candidate, profile);
        addRequirements(requirements, "Education", strings(analysis.get("educationRequirements")), candidate, profile);
        addRequirements(requirements, "Certification", strings(analysis.get("certificationRequirements")), candidate, profile);

        int verified = count(requirements, MatchStatus.VERIFIED_MATCH);
        int possible = count(requirements, MatchStatus.POSSIBLE_MATCH);
        int missing = count(requirements, MatchStatus.NOT_FOUND);
        int score = score(requirements);
        List<String> warnings = requirements.stream()
                .filter(item -> item.status() == MatchStatus.NOT_FOUND)
                .map(RequirementMatch::requirement)
                .distinct()
                .limit(5)
                .toList();

        return new JDMatchResult(targetJobId, candidate.getId(), profile.getId(), score, verified, possible, missing,
                requirements, experienceRelevance(candidate, analysis), projectRelevance(candidate, analysis),
                warnings.isEmpty() ? List.of() : List.of(warnings.size() + " important JD requirements are not verified: " + String.join(", ", warnings)));
    }

    private void addRequirements(List<RequirementMatch> target, String category, List<String> values, Candidate candidate, Profile profile) {
        Set<String> seen = new LinkedHashSet<>();
        for (String value : values) {
            if (value == null || value.isBlank() || !seen.add(normalize(value))) {
                continue;
            }
            target.add(matchRequirement(value, category, candidate, profile));
        }
    }

    private RequirementMatch matchRequirement(String requirement, String category, Candidate candidate, Profile profile) {
        String normalized = normalize(requirement);
        List<String> evidence = new ArrayList<>();
        candidate.getSkills().stream()
                .filter(skill -> skill.getStatus() == FactStatus.VERIFIED)
                .filter(skill -> equivalent(normalized, skill.getName()))
                .map(skill -> "Verified candidate skill: " + skill.getName())
                .forEach(evidence::add);
        candidate.getExperiences().stream()
                .filter(experience -> containsConcept(experienceText(experience), normalized))
                .map(experience -> "Verified experience evidence: " + experience.getCompany() + " - " + experience.getDesignation())
                .forEach(evidence::add);
        candidate.getProjects().stream()
                .filter(project -> containsConcept(projectText(project), normalized))
                .map(project -> "Verified project evidence: " + project.getProjectName())
                .forEach(evidence::add);
        if (!evidence.isEmpty()) {
            return new RequirementMatch(requirement, MatchStatus.VERIFIED_MATCH, category, evidence,
                    "Matched against verified candidate information.");
        }

        boolean profileMentionsOnly = profile.getSkills().stream().anyMatch(skill -> equivalent(normalized, skill.getSkillName()))
                || profile.getExperienceThemes().stream().anyMatch(theme -> containsConcept(theme.getName() + " " + theme.getDescription(), normalized))
                || profile.getProjectThemes().stream().anyMatch(theme -> containsConcept(theme.getName() + " " + theme.getDescription(), normalized));
        if (profileMentionsOnly) {
            return new RequirementMatch(requirement, MatchStatus.NOT_FOUND, category, List.of(),
                    "Only profile or role guidance mentions this. It is not verified candidate evidence.");
        }

        return new RequirementMatch(requirement, MatchStatus.NOT_FOUND, category, List.of(),
                "Not found in verified candidate information.");
    }

    private List<RelevanceItem> experienceRelevance(Candidate candidate, Map<String, Object> analysis) {
        List<String> themes = matchTerms(analysis);
        return candidate.getExperiences().stream()
                .map(experience -> {
                    List<String> matches = themes.stream().filter(term -> containsConcept(experienceText(experience), normalize(term))).distinct().toList();
                    return new RelevanceItem(experience.getId(), experience.getCompany() + " - " + experience.getDesignation(), relevance(matches), matches);
                })
                .toList();
    }

    private List<RelevanceItem> projectRelevance(Candidate candidate, Map<String, Object> analysis) {
        List<String> themes = matchTerms(analysis);
        return candidate.getProjects().stream()
                .map(project -> {
                    List<String> matches = themes.stream().filter(term -> containsConcept(projectText(project), normalize(term))).distinct().toList();
                    return new RelevanceItem(project.getId(), project.getProjectName(), relevance(matches), matches);
                })
                .toList();
    }

    private RelevanceLevel relevance(List<String> matches) {
        if (matches.size() >= 3) {
            return RelevanceLevel.HIGH;
        }
        if (!matches.isEmpty()) {
            return RelevanceLevel.MEDIUM;
        }
        return RelevanceLevel.LOW;
    }

    private List<String> matchTerms(Map<String, Object> analysis) {
        Set<String> terms = new LinkedHashSet<>();
        for (String key : List.of("requiredSkills", "preferredSkills", "technologies", "experienceThemes", "keywords", "domainTerms")) {
            terms.addAll(strings(analysis.get(key)));
        }
        return terms.stream().toList();
    }

    private int score(List<RequirementMatch> requirements) {
        Map<String, Integer> weights = new LinkedHashMap<>();
        weights.put("Required Skill", 40);
        weights.put("Preferred Skill", 15);
        weights.put("Technology", 10);
        weights.put("Education", 10);
        weights.put("Certification", 10);
        int possibleWeight = 0;
        int earned = 0;
        for (RequirementMatch item : requirements) {
            int weight = weights.getOrDefault(item.category(), 5);
            possibleWeight += weight;
            if (item.status() == MatchStatus.VERIFIED_MATCH) {
                earned += weight;
            } else if (item.status() == MatchStatus.POSSIBLE_MATCH) {
                earned += weight / 2;
            }
        }
        return possibleWeight == 0 ? 0 : Math.round((earned * 100f) / possibleWeight);
    }

    private int count(List<RequirementMatch> requirements, MatchStatus status) {
        return (int) requirements.stream().filter(item -> item.status() == status).count();
    }

    private boolean equivalent(String normalizedRequirement, String candidateText) {
        return normalize(candidateText).equals(normalizedRequirement) || containsConcept(candidateText, normalizedRequirement);
    }

    private boolean containsConcept(String text, String normalizedRequirement) {
        String normalizedText = normalize(text);
        if (normalizedText.contains(normalizedRequirement)) {
            return true;
        }
        return synonyms(normalizedRequirement).stream().anyMatch(normalizedText::contains);
    }

    private List<String> synonyms(String normalized) {
        if ("rag".equals(normalized)) {
            return List.of("retrieval augmented generation", "retrieval-augmented generation");
        }
        if ("rest apis".equals(normalized) || "rest api".equals(normalized)) {
            return List.of("api integrations", "backend apis", "rest endpoints");
        }
        return List.of();
    }

    private String experienceText(CandidateExperience experience) {
        return String.join(" ", List.of(
                value(experience.getResponsibilities()),
                value(experience.getProjects()),
                value(experience.getAchievements()),
                value(experience.getMetrics()),
                value(experience.getBusinessImpact()),
                String.join(" ", experience.getTechnologies())));
    }

    private String projectText(CandidateProject project) {
        return String.join(" ", List.of(
                value(project.getDescription()),
                value(project.getAchievements()),
                value(project.getMetrics()),
                String.join(" ", project.getTechnologies())));
    }

    private List<String> strings(Object value) {
        if (!(value instanceof List<?> list)) {
            return List.of();
        }
        return list.stream().filter(String.class::isInstance).map(String.class::cast).filter(item -> !item.isBlank()).toList();
    }

    private String normalize(String value) {
        return value(value).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9+#.]+", " ").trim();
    }

    private String value(String value) {
        return value == null ? "" : value;
    }
}
