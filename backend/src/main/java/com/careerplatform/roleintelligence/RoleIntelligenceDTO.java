package com.careerplatform.roleintelligence;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class RoleIntelligenceDTO {
    private RoleIntelligenceDTO() {}

    public record RoleIntelligenceResponse(
            UUID id,
            UUID profileId,
            String version,
            RoleIntelligenceStatus status,
            Instant generatedAt,
            Map<String, Object> intelligence,
            List<UUID> sourceReferenceIds) {}
}
