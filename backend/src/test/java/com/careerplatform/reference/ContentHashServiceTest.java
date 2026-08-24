package com.careerplatform.reference;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ContentHashServiceTest {
    @Test
    void hashChangesWhenAnalysisVersionChanges() {
        ContentHashService service = new ContentHashService();

        String first = service.sha256("normalized text", "ROLE_INTELLIGENCE_V1");
        String second = service.sha256("normalized text", "ROLE_INTELLIGENCE_V2");

        assertThat(first).hasSize(64);
        assertThat(second).hasSize(64);
        assertThat(first).isNotEqualTo(second);
    }

    @Test
    void hashIsDeterministicForSameInput() {
        ContentHashService service = new ContentHashService();

        assertThat(service.sha256("same text", "ROLE_INTELLIGENCE_V1"))
                .isEqualTo(service.sha256("same text", "ROLE_INTELLIGENCE_V1"));
    }
}
