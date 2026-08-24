package com.careerplatform.resume;

import static com.careerplatform.resume.ResumeDTO.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.careerplatform.candidate.Candidate;
import com.careerplatform.candidate.CandidateRepository;
import com.careerplatform.common.NotFoundException;
import com.careerplatform.profile.Profile;
import com.careerplatform.profile.ProfileRepository;
import com.careerplatform.resume.ResumeEnums.ResumeStatus;
import com.careerplatform.targetjob.TargetJob;
import com.careerplatform.targetjob.TargetJobRepository;

@Service
public class ResumeService {
    private final ResumeRepository resumes;
    private final ResumeGenerationPlanRepository plans;
    private final CandidateRepository candidates;
    private final ProfileRepository profiles;
    private final TargetJobRepository targetJobs;

    public ResumeService(ResumeRepository resumes, ResumeGenerationPlanRepository plans, CandidateRepository candidates,
            ProfileRepository profiles, TargetJobRepository targetJobs) {
        this.resumes = resumes;
        this.plans = plans;
        this.candidates = candidates;
        this.profiles = profiles;
        this.targetJobs = targetJobs;
    }

    @Transactional(readOnly = true)
    public List<ResumeResponse> list() {
        return resumes.findAllByOrderByUpdatedAtDesc().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ResumeResponse get(UUID id) {
        return toResponse(findResume(id));
    }

    @Transactional
    public ResumeResponse create(ResumeRequest request) {
        Candidate candidate = findCandidate(request.candidateId());
        Profile profile = findProfileForCandidate(request.profileId(), request.candidateId());
        Resume resume = new Resume();
        resume.setCandidate(candidate);
        resume.setProfile(profile);
        resume.setTargetJob(resolveTargetJob(request.targetJobId(), request.candidateId(), request.profileId()));
        resume.setName(request.name());
        resume.setMode(request.mode());
        resume.setTemplateId(request.templateId());
        resume.setStatus(request.status() == null ? ResumeStatus.DRAFT : request.status());
        return toResponse(resumes.save(resume));
    }

    @Transactional
    public ResumeResponse update(UUID id, ResumePatchRequest request) {
        Resume resume = findResume(id);
        if (request.name() != null && !request.name().isBlank()) {
            resume.setName(request.name());
        }
        if (request.mode() != null) {
            resume.setMode(request.mode());
        }
        if (request.templateId() != null) {
            resume.setTemplateId(request.templateId());
        }
        if (request.status() != null) {
            resume.setStatus(request.status());
        }
        if (request.targetJobId() != null) {
            resume.setTargetJob(resolveTargetJob(request.targetJobId(), resume.getCandidate().getId(), resume.getProfile().getId()));
        }
        return toResponse(resume);
    }

    @Transactional
    public void delete(UUID id) {
        resumes.delete(findResume(id));
    }

    @Transactional
    public GenerationPlanResponse savePlan(UUID resumeId, GenerationPlanRequest request) {
        Resume resume = findResume(resumeId);
        Candidate candidate = findCandidate(request.candidateId());
        Profile profile = findProfileForCandidate(request.profileId(), request.candidateId());
        TargetJob targetJob = resolveTargetJob(request.targetJobId(), request.candidateId(), request.profileId());
        if (!resume.getCandidate().getId().equals(candidate.getId()) || !resume.getProfile().getId().equals(profile.getId())) {
            throw new NotFoundException("RESUME_CONTEXT_MISMATCH", "Resume does not belong to the selected candidate and profile.");
        }
        ResumeGenerationPlan plan = plans.findByResumeId(resumeId).orElseGet(ResumeGenerationPlan::new);
        plan.setResume(resume);
        plan.setCandidate(candidate);
        plan.setProfile(profile);
        plan.setTargetJob(targetJob);
        plan.setMode(request.mode());
        plan.setSelectedExperienceIds(request.selectedExperienceIds());
        plan.setSelectedProjectIds(request.selectedProjectIds());
        plan.setSelectedSkillIds(request.selectedSkillIds());
        plan.setSelectedSections(request.selectedSections());
        plan.setTemplateId(request.templateId());
        plan.setTemplateSettings(request.templateSettings());
        plan.setPreferences(request.preferences());
        resume.setTargetJob(targetJob);
        resume.setMode(request.mode());
        resume.setTemplateId(request.templateId());
        resume.setStatus(ResumeStatus.READY_TO_GENERATE);
        return toResponse(plans.save(plan));
    }

    @Transactional(readOnly = true)
    public GenerationPlanResponse getPlan(UUID resumeId) {
        return toResponse(plans.findByResumeId(resumeId)
                .orElseThrow(() -> new NotFoundException("GENERATION_PLAN_NOT_FOUND", "Resume generation plan could not be found.")));
    }

    private Resume findResume(UUID id) {
        return resumes.findById(id).orElseThrow(() -> new NotFoundException("RESUME_NOT_FOUND", "Resume could not be found."));
    }

    private Candidate findCandidate(UUID id) {
        return candidates.findById(id).orElseThrow(() -> new NotFoundException("CANDIDATE_NOT_FOUND", "Candidate could not be found."));
    }

    private Profile findProfileForCandidate(UUID profileId, UUID candidateId) {
        Profile profile = profiles.findById(profileId).orElseThrow(() -> new NotFoundException("PROFILE_NOT_FOUND", "Profile could not be found."));
        if (!profile.getCandidate().getId().equals(candidateId)) {
            throw new NotFoundException("PROFILE_NOT_FOUND", "Profile could not be found for this candidate.");
        }
        return profile;
    }

    private TargetJob resolveTargetJob(UUID id, UUID candidateId, UUID profileId) {
        if (id == null) {
            return null;
        }
        TargetJob targetJob = targetJobs.findById(id)
                .orElseThrow(() -> new NotFoundException("TARGET_JOB_NOT_FOUND", "Target job could not be found."));
        if (!targetJob.getCandidate().getId().equals(candidateId) || !targetJob.getProfile().getId().equals(profileId)) {
            throw new NotFoundException("TARGET_JOB_NOT_FOUND", "Target job could not be found for this candidate and profile.");
        }
        return targetJob;
    }

    private ResumeResponse toResponse(Resume resume) {
        return new ResumeResponse(resume.getId(), resume.getCandidate().getId(), resume.getProfile().getId(),
                resume.getTargetJob() == null ? null : resume.getTargetJob().getId(), resume.getName(), resume.getMode(),
                resume.getTemplateId(), resume.getStatus(), resume.getGenerationError(), resume.getCreatedAt(), resume.getUpdatedAt());
    }

    private GenerationPlanResponse toResponse(ResumeGenerationPlan plan) {
        return new GenerationPlanResponse(plan.getId(), plan.getResume().getId(), plan.getCandidate().getId(),
                plan.getProfile().getId(), plan.getTargetJob() == null ? null : plan.getTargetJob().getId(),
                plan.getMode(), plan.getSelectedExperienceIds(), plan.getSelectedProjectIds(), plan.getSelectedSkillIds(),
                plan.getSelectedSections(), plan.getTemplateId(), new LinkedHashMap<>(plan.getTemplateSettings()),
                new LinkedHashMap<>(plan.getPreferences()), plan.getCreatedAt(), plan.getUpdatedAt());
    }
}
