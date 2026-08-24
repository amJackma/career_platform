package com.careerplatform.resume;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.careerplatform.candidate.CandidateExperience;
import com.careerplatform.candidate.CandidateProject;
import com.careerplatform.candidate.CandidateSkill;
import com.careerplatform.candidate.FactStatus;

class ResumeValidationServiceTest {
    private final ResumeValidationService validator = new ResumeValidationService();

    @Test
    void rejectsUnsupportedTargetJdKeyword() {
        CandidateSkill python = skill("Python");
        CandidateSkill docker = skill("Docker");

        List<String> issues = validator.validateSummary(
                "Built Kubernetes-based applications using Python.",
                List.of(python, docker),
                List.of(),
                List.of());

        assertThat(issues).anyMatch(issue -> issue.contains("kubernetes"));
    }

    @Test
    void rejectsUnsupportedNumberClaim() {
        CandidateExperience experience = new CandidateExperience();
        experience.setCompany("Northstar Labs");
        experience.setDesignation("AI Engineer");
        experience.setResponsibilities("Improved processing performance.");

        List<String> issues = validator.validateExperience(
                "Improved processing performance by 40%.",
                experience,
                List.of());

        assertThat(issues).anyMatch(issue -> issue.contains("40%"));
    }

    @Test
    void isolatesTechnologiesByExperience() {
        CandidateExperience experience = new CandidateExperience();
        experience.setCompany("Company B");
        experience.setDesignation("Engineer");
        experience.setTechnologies(List.of("Azure"));

        List<String> issues = validator.validateExperience(
                "Built AWS services for Company B.",
                experience,
                List.of(skill("AWS")));

        assertThat(issues).anyMatch(issue -> issue.contains("aws"));
    }

    @Test
    void validatesProjectTechnologiesIndependently() {
        CandidateProject project = new CandidateProject();
        project.setProjectName("Analytics Platform");
        project.setTechnologies(List.of("PostgreSQL"));

        List<String> issues = validator.validateProject(
                "Delivered Terraform automation for the platform.",
                project,
                List.of());

        assertThat(issues).anyMatch(issue -> issue.contains("terraform"));
    }

    private CandidateSkill skill(String name) {
        CandidateSkill skill = new CandidateSkill();
        skill.setName(name);
        skill.setStatus(FactStatus.VERIFIED);
        return skill;
    }
}
