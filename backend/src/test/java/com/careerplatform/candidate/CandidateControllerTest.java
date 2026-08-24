package com.careerplatform.candidate;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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

import com.careerplatform.candidate.CandidateDTO.CandidateResponse;

@WebMvcTest(CandidateController.class)
class CandidateControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private CandidateService service;

    @Test
    void createsCandidate() throws Exception {
        UUID id = UUID.randomUUID();
        when(service.create(any())).thenReturn(new CandidateResponse(id, "Maya", "Raman", "maya@example.com", null,
                null, null, null, null, null, null, List.of(), List.of(), List.of(), List.of()));

        mockMvc.perform(post("/api/candidates")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"Maya","lastName":"Raman","email":"maya@example.com"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.email").value("maya@example.com"));
    }

    @Test
    void rejectsInvalidCandidateEmail() throws Exception {
        mockMvc.perform(post("/api/candidates")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"Maya","lastName":"Raman","email":"not-an-email"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    void listsCandidates() throws Exception {
        when(service.list()).thenReturn(List.of());
        mockMvc.perform(get("/api/candidates")).andExpect(status().isOk());
    }
}
