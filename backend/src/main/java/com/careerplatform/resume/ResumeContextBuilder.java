package com.careerplatform.resume;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.careerplatform.candidate.Candidate;
import com.careerplatform.candidate.CandidateExperience;
import com.careerplatform.candidate.CandidateProject;
import com.careerplatform.candidate.CandidateSkill;
import com.careerplatform.candidate.FactStatus;
import com.careerplatform.profile.Profile;
import com.careerplatform.roleintelligence.RoleIntelligenceRepository;
import com.careerplatform.targetjob.TargetJobAnalysisRepository;

@Service
public class ResumeContextBuilder {
    private final TargetJobAnalysisRepository targetJobAnalyses;
    private final RoleIntelligenceRepository roleIntelligence;

    public ResumeContextBuilder(TargetJobAnalysisRepository targetJobAnalyses, RoleIntelligenceRepository roleIntelligence) {
        this.targetJobAnalyses = targetJobAnalyses;
        this.roleIntelligence = roleIntelligence;
    }

    public Map<String, Object> summaryContext(Resume resume, ResumeGenerationPlan plan) {
        Candidate candidate = plan.getCandidate();
        Profile profile = plan.getProfile();
        Map<String, Object> context = base("summary", resume, plan);
        context.put("candidate", Map.of(
                "name", candidate.getFirstName() + " " + candidate.getLastName(),
                "location", value(candidate.getLocation()),
                "verifiedSkills", selectedSkills(candidate, plan).stream().map(CandidateSkill::getName).toList(),
                "calculatedExperienceYears", calculateYears(selectedExperiences(candidate, plan))));
        context.put("profile", Map.of("designation", profile.getDesignation(), "roleFamily", value(profile.getRoleFamily())));
        context.put("selectedExperience", selectedExperiences(candidate, plan).stream().map(this::compactExperience).toList());
        context.put("targetJob", targetJobAnalysis(plan));
        context.put("roleIntelligence", filteredRoleIntelligence(profile.getId().toString(), List.of("skills", "experienceThemes", "keywords")));
        return context;
    }

    public Map<String, Object> experienceContext(Resume resume, ResumeGenerationPlan plan, CandidateExperience experience) {
        Map<String, Object> context = base("experience", resume, plan);
        context.put("profile", Map.of("designation", plan.getProfile().getDesignation(), "roleFamily", value(plan.getProfile().getRoleFamily())));
        context.put("experience", compactExperience(experience));
        context.put("verifiedSkills", selectedSkills(plan.getCandidate(), plan).stream().map(CandidateSkill::getName).toList());
        context.put("targetJob", targetJobAnalysis(plan));
        context.put("roleIntelligence", filteredRoleIntelligence(plan.getProfile().getId().toString(), List.of("experienceThemes", "skills", "metrics")));
        return context;
    }

    public Map<String, Object> projectContext(Resume resume, ResumeGenerationPlan plan, CandidateProject project) {
        Map<String, Object> context = base("project", resume, plan);
        context.put("profile", Map.of("designation", plan.getProfile().getDesignation(), "roleFamily", value(plan.getProfile().getRoleFamily())));
        context.put("project", compactProject(project));
        context.put("targetJob", targetJobAnalysis(plan));
        context.put("roleIntelligence", filteredRoleIntelligence(plan.getProfile().getId().toString(), List.of("projectThemes", "technologies", "keywords")));
        return context;
    }

    public List<CandidateExperience> selectedExperiences(Candidate candidate, ResumeGenerationPlan plan) {
        return candidate.getExperiences().stream()
                .filter(item -> plan.getSelectedExperienceIds().isEmpty() || plan.getSelectedExperienceIds().contains(item.getId().toString()))
                .toList();
    }

    public List<CandidateProject> selectedProjects(Candidate candidate, ResumeGenerationPlan plan) {
        return candidate.getProjects().stream()
                .filter(item -> plan.getSelectedProjectIds().isEmpty() || plan.getSelectedProjectIds().contains(item.getId().toString()))
                .toList();
    }

    public List<CandidateSkill> selectedSkills(Candidate candidate, ResumeGenerationPlan plan) {
        return candidate.getSkills().stream()
                .filter(skill -> skill.getStatus() == FactStatus.VERIFIED)
                .filter(skill -> plan.getSelectedSkillIds().isEmpty() || plan.getSelectedSkillIds().contains(skill.getId().toString()))
                .toList();
    }

    private Map<String, Object> base(String sectionType, Resume resume, ResumeGenerationPlan plan) {
        Map<String, Object> context = new LinkedHashMap<>();
        context.put("sectionType", sectionType);
        context.put("resumeId", resume.getId().toString());
        context.put("mode", plan.getMode().name());
        context.put("sections", plan.getSelectedSections());
        context.put("preferences", plan.getPreferences());
        return context;
    }

    private Map<String, Object> compactExperience(CandidateExperience experience) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", experience.getId().toString());
        item.put("company", experience.getCompany());
        item.put("designation", experience.getDesignation());
        item.put("location", value(experience.getLocation()));
        item.put("startDate", experience.getStartDate() == null ? "" : experience.getStartDate().toString());
        item.put("endDate", experience.getEndDate() == null ? "" : experience.getEndDate().toString());
        item.put("currentlyWorking", experience.isCurrentlyWorking());
        item.put("responsibilities", value(experience.getResponsibilities()));
        item.put("technologies", experience.getTechnologies());
        item.put("achievements", value(experience.getAchievements()));
        item.put("metrics", value(experience.getMetrics()));
        item.put("businessImpact", value(experience.getBusinessImpact()));
        return item;
    }

    private Map<String, Object> compactProject(CandidateProject project) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("id", project.getId().toString());
        item.put("name", project.getProjectName());
        item.put("description", value(project.getDescription()));
        item.put("role", value(project.getRole()));
        item.put("technologies", project.getTechnologies());
        item.put("achievements", value(project.getAchievements()));
        item.put("metrics", value(project.getMetrics()));
        return item;
    }

    private Map<String, Object> targetJobAnalysis(ResumeGenerationPlan plan) {
        if (plan.getTargetJob() == null) {
            return Map.of();
        }
        return targetJobAnalyses.findTopByTargetJobIdOrderByAnalyzedAtDesc(plan.getTargetJob().getId())
                .map(analysis -> new LinkedHashMap<>(analysis.getAnalysisJson()))
                .orElseGet(LinkedHashMap::new);
    }

    private Map<String, Object> filteredRoleIntelligence(String profileId, List<String> keys) {
        try {
            return roleIntelligence.findTopByProfileIdOrderByUpdatedAtDesc(java.util.UUID.fromString(profileId))
                    .map(intelligence -> {
                        Map<String, Object> filtered = new LinkedHashMap<>();
                        keys.forEach(key -> {
                            if (intelligence.getIntelligenceJson().containsKey(key)) {
                                filtered.put(key, intelligence.getIntelligenceJson().get(key));
                            }
                        });
                        return filtered;
                    })
                    .orElseGet(LinkedHashMap::new);
        } catch (IllegalArgumentException exception) {
            return Map.of();
        }
    }

    private int calculateYears(List<CandidateExperience> experiences) {
        long months = experiences.stream()
                .filter(item -> item.getStartDate() != null)
                .mapToLong(item -> ChronoUnit.MONTHS.between(item.getStartDate(), item.getEndDate() == null ? LocalDate.now() : item.getEndDate()))
                .filter(value -> value > 0)
                .sum();
        return (int) Math.floor(months / 12.0);
    }

    private String value(String value) {
        return value == null ? "" : value;
    }
}
