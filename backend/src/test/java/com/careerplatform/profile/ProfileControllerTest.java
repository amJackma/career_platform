package com.careerplatform.profile;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import com.careerplatform.profile.ProfileDTO.ProfileResponse;
import com.careerplatform.profile.ProfileEnums.ProfileStatus;

@WebMvcTest(ProfileController.class)
class ProfileControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ProfileService service;

    @Test
    void createsProfileWithDynamicConfiguration() throws Exception {
        UUID id = UUID.randomUUID();
        UUID candidateId = UUID.randomUUID();
        when(service.create(any())).thenReturn(new ProfileResponse(id, candidateId, "AI Engineer", "Engineering",
                null, ProfileStatus.ACTIVE, null, null, 40, List.of(), List.of(), List.of(), List.of(), List.of(), List.of()));

        mockMvc.perform(post("/api/profiles")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "candidateId":"%s",
                                  "designation":"AI Engineer",
                                  "status":"ACTIVE",
                                  "fields":[{"fieldKey":"summary","label":"Summary","fieldType":"TEXTAREA","fieldGroup":"RESUME_OUTPUT"}]
                                }
                                """.formatted(candidateId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.designation").value("AI Engineer"));
    }

    @Test
    void duplicatesProfile() throws Exception {
        UUID id = UUID.randomUUID();
        UUID candidateId = UUID.randomUUID();
        when(service.duplicate(eq(id))).thenReturn(new ProfileResponse(UUID.randomUUID(), candidateId, "AI Engineer Copy",
                "Engineering", null, ProfileStatus.DRAFT, null, null, 20, List.of(), List.of(), List.of(), List.of(), List.of(), List.of()));

        mockMvc.perform(post("/api/profiles/{id}/duplicate", id))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.designation").value("AI Engineer Copy"));
    }
}
