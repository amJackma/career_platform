package com.careerplatform.roleintelligence;

import static com.careerplatform.roleintelligence.RoleIntelligenceDTO.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.careerplatform.ai.PromptService;
import com.careerplatform.common.NotFoundException;
import com.careerplatform.profile.Profile;
import com.careerplatform.profile.ProfileReferenceLink;
import com.careerplatform.profile.ProfileRepository;
import com.careerplatform.reference.ReferenceAnalysis;
import com.careerplatform.reference.ReferenceAnalysisRepository;

@Service
public class RoleIntelligenceService {
    private final ProfileRepository profiles;
    private final ReferenceAnalysisRepository analyses;
    private final RoleIntelligenceRepository roleIntelligence;

    public RoleIntelligenceService(ProfileRepository profiles, ReferenceAnalysisRepository analyses, RoleIntelligenceRepository roleIntelligence) {
        this.profiles = profiles;
        this.analyses = analyses;
        this.roleIntelligence = roleIntelligence;
    }

    @Transactional
    public RoleIntelligenceResponse build(UUID profileId) {
        Profile profile = profiles.findById(profileId).orElseThrow(() -> new NotFoundException("PROFILE_NOT_FOUND", "Profile could not be found."));
        List<UUID> referenceIds = profile.getReferences().stream().map(ProfileReferenceLink::getReference).map(reference -> reference.getId()).toList();
        if (referenceIds.isEmpty()) {
            throw new IllegalArgumentException("Attach processed references before building role intelligence.");
        }
        List<ReferenceAnalysis> sourceAnalyses = analyses.findByReferenceIdInAndAnalysisVersion(referenceIds, PromptService.ANALYSIS_VERSION);
        if (sourceAnalyses.isEmpty()) {
            throw new IllegalArgumentException("No processed reference analyses are available for this profile.");
        }
        RoleIntelligence intelligence = new RoleIntelligence();
        intelligence.setProfile(profile);
        intelligence.setVersion(PromptService.ANALYSIS_VERSION);
        intelligence.setStatus(RoleIntelligenceStatus.ACTIVE);
        intelligence.setGeneratedAt(Instant.now());
        intelligence.setIntelligenceJson(merge(profile, sourceAnalyses));
        sourceAnalyses.forEach(analysis -> intelligence.getSourceReferenceIds().add(analysis.getReference().getId()));
        return toResponse(roleIntelligence.save(intelligence));
    }

    @Transactional(readOnly = true)
    public RoleIntelligenceResponse get(UUID profileId) {
        return roleIntelligence.findTopByProfileIdOrderByUpdatedAtDesc(profileId)
                .map(this::toResponse)
                .orElseThrow(() -> new NotFoundException("ROLE_INTELLIGENCE_NOT_FOUND", "Role Intelligence has not been built for this profile."));
    }

    private Map<String, Object> merge(Profile profile, List<ReferenceAnalysis> sourceAnalyses) {
        Map<String, List<RankedItem>> groups = new LinkedHashMap<>();
        for (String key : List.of("skills", "technologies", "experienceThemes", "metrics", "projectThemes", "keywords", "senioritySignals", "domainTerms")) {
            groups.put(key, aggregate(key, sourceAnalyses));
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("profileDesignation", profile.getDesignation());
        groups.forEach((key, value) -> result.put(key, value.stream().map(RankedItem::toMap).toList()));
        result.put("sourceSummary", Map.of("referenceCount", sourceAnalyses.size(), "referenceIds",
                sourceAnalyses.stream().map(analysis -> analysis.getReference().getId()).toList()));
        return result;
    }

    private List<RankedItem> aggregate(String key, List<ReferenceAnalysis> sourceAnalyses) {
        Map<String, RankedItem> items = new LinkedHashMap<>();
        for (ReferenceAnalysis analysis : sourceAnalyses) {
            Object value = analysis.getAnalysisJson().get(key);
            if (!(value instanceof List<?> list)) {
                continue;
            }
            Set<String> seenInReference = new LinkedHashSet<>();
            for (Object item : list) {
                String name = itemName(item);
                if (name.isBlank()) {
                    continue;
                }
                String normalized = normalize(name);
                RankedItem ranked = items.computeIfAbsent(normalized, ignored -> new RankedItem(name));
                ranked.frequency++;
                ranked.sourceReferenceIds.add(analysis.getReference().getId());
                seenInReference.add(normalized);
            }
            seenInReference.forEach(normalized -> items.get(normalized).sourceCount++);
        }
        return items.values().stream()
                .sorted(Comparator.comparingInt(RankedItem::sourceCount).reversed().thenComparing(RankedItem::name))
                .limit(20)
                .toList();
    }

    private String itemName(Object item) {
        if (item instanceof String text) {
            return text.trim();
        }
        if (item instanceof Map<?, ?> map) {
            Object name = map.get("name");
            return name == null ? "" : String.valueOf(name).trim();
        }
        return "";
    }

    private String normalize(String name) {
        String lower = name.toLowerCase(Locale.ROOT).replace(".", "").trim();
        if (lower.equals("postgres")) {
            return "postgresql";
        }
        return lower;
    }

    private RoleIntelligenceResponse toResponse(RoleIntelligence intelligence) {
        return new RoleIntelligenceResponse(intelligence.getId(), intelligence.getProfile().getId(), intelligence.getVersion(),
                intelligence.getStatus(), intelligence.getGeneratedAt(), new LinkedHashMap<>(intelligence.getIntelligenceJson()),
                new ArrayList<>(intelligence.getSourceReferenceIds()));
    }

    private static final class RankedItem {
        private final String name;
        private int frequency;
        private int sourceCount;
        private final Set<UUID> sourceReferenceIds = new LinkedHashSet<>();

        private RankedItem(String name) {
            this.name = name;
        }

        private String name() { return name; }
        private int sourceCount() { return sourceCount; }

        private Map<String, Object> toMap() {
            String importance = sourceCount >= 3 ? "CRITICAL" : sourceCount >= 2 ? "HIGH" : "MEDIUM";
            return Map.of("name", name, "frequency", frequency, "sourceCount", sourceCount,
                    "importance", importance, "sourceReferenceIds", sourceReferenceIds);
        }
    }
}
