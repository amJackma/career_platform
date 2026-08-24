package com.careerplatform.resume;

public final class ResumeEnums {
    private ResumeEnums() {}

    public enum ResumeMode {
        GENERAL_ROLE,
        TARGET_JD,
        REFERENCE_INSPIRED,
        EXISTING_RESUME_IMPROVEMENT
    }

    public enum ResumeStatus {
        DRAFT,
        READY_TO_GENERATE,
        GENERATING,
        GENERATION_FAILED,
        GENERATED,
        EDITING,
        FINAL
    }
}
