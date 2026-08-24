package com.careerplatform.reference;

public final class ReferenceEnums {
    private ReferenceEnums() {}

    public enum ReferenceType { RESUME, JOB_DESCRIPTION }
    public enum ReferenceStatus { ACTIVE, ARCHIVED }
    public enum ReferenceInputType { FILE, PASTED }
    public enum ProcessingStatus { NOT_PROCESSED, PROCESSING, PROCESSED, FAILED }
}
