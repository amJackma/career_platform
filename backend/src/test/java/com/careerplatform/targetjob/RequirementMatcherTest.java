package com.careerplatform.targetjob;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import com.careerplatform.candidate.Candidate;
import com.careerplatform.candidate.CandidateExperience;
import com.careerplatform.candidate.CandidateSkill;
import com.careerplatform.candidate.FactStatus;
import com.careerplatform.profile.Profile;
import com.careerplatform.profile.ProfileEnums.Importance;
import com.careerplatform.profile.ProfileEnums.RequirementType;
import com.careerplatform.profile.ProfileSkill;
import com.careerplatform.targetjob.TargetJobEnums.MatchStatus;

class RequirementMatcherTest {
    private final RequirementMatcher matcher = new RequirementMatcher();

    @Test
    void doesNotVerifySkillFromProfileGuidanceOnly() {
        Candidate candidate = new Candidate();
        candidate.getSkills().add(skill("Python"));
        candidate.getSkills().add(skill("Java"));
        candidate.getSkills().add(skill("Docker"));

        Profile profile = new Profile();
        ProfileSkill profileSkill = new ProfileSkill();
        profileSkill.setProfile(profile);
        profileSkill.setCategory("Platform");
        profileSkill.setSkillName("Kubernetes");
        profileSkill.setImportance(Importance.HIGH);
        profileSkill.setRequirementType(RequirementType.PREFERRED);
        profile.getSkills().add(profileSkill);

        var result = matcher.match(null, candidate, profile, Map.of("requiredSkills", List.of("Kubernetes")));

        assertThat(result.requirements()).singleElement().satisfies(match -> {
            assertThat(match.requirement()).isEqualTo("Kubernetes");
            assertThat(match.status()).isEqualTo(MatchStatus.NOT_FOUND);
            assertThat(match.evidence()).isEmpty();
        });
    }

    @Test
    void verifiesRagFromCandidateExperienceEvidence() {
        Candidate candidate = new Candidate();
        CandidateExperience experience = new CandidateExperience();
        experience.setCompany("Northstar Labs");
        experience.setDesignation("AI Engineer");
        experience.setResponsibilities("Built retrieval-augmented generation pipelines for internal knowledge workflows.");
        candidate.getExperiences().add(experience);

        var result = matcher.match(null, candidate, new Profile(), Map.of("requiredSkills", List.of("RAG")));

        assertThat(result.requirements()).singleElement().satisfies(match -> {
            assertThat(match.requirement()).isEqualTo("RAG");
            assertThat(match.status()).isEqualTo(MatchStatus.VERIFIED_MATCH);
            assertThat(match.evidence()).isNotEmpty();
        });
    }

    private CandidateSkill skill(String name) {
        CandidateSkill skill = new CandidateSkill();
        skill.setName(name);
        skill.setStatus(FactStatus.VERIFIED);
        return skill;
    }
}
