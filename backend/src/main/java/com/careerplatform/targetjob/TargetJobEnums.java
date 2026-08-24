package com.careerplatform.targetjob;

public final class TargetJobEnums {
    private TargetJobEnums() {}

    public enum AnalysisStatus {
        NOT_ANALYZED,
        ANALYZING,
        ANALYZED,
        FAILED
    }

    public enum MatchStatus {
        VERIFIED_MATCH,
        POSSIBLE_MATCH,
        NOT_FOUND
    }

    public enum RelevanceLevel {
        HIGH,
        MEDIUM,
        LOW
    }
}
