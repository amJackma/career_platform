package com.careerplatform.profile;

public final class ProfileEnums {
    private ProfileEnums() {}
    public enum ProfileStatus { DRAFT, ACTIVE }
    public enum FieldType { TEXT, TEXTAREA, NUMBER, PERCENTAGE, CURRENCY, DATE, DATE_RANGE, BOOLEAN, SELECT, MULTI_SELECT, TAGS, URL }
    public enum Importance { LOW, MEDIUM, HIGH, CRITICAL }
    public enum FieldGroup { RESUME_OUTPUT, INFORMATION_COLLECTION }
    public enum RequirementType { REQUIRED, PREFERRED }
    public enum MetricUnitType { NUMBER, PERCENTAGE, CURRENCY, DURATION, RATIO, TEXT }
    public enum ReferenceType { RESUME, JOB_DESCRIPTION }
}
