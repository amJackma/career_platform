package com.careerplatform.reference;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import com.careerplatform.reference.ReferenceDTO.ReferenceResponse;
import com.careerplatform.reference.ReferenceEnums.ProcessingStatus;
import com.careerplatform.reference.ReferenceEnums.ReferenceInputType;
import com.careerplatform.reference.ReferenceEnums.ReferenceStatus;
import com.careerplatform.reference.ReferenceEnums.ReferenceType;

@WebMvcTest(ReferenceController.class)
class ReferenceControllerTest {
    @Autowired private MockMvc mvc;
    @MockBean private ReferenceService service;
    @MockBean private ReferenceProcessingService processingService;

    @Test
    void uploadsReferenceResume() throws Exception {
        when(service.createResume(eq("Senior AI Resume"), eq("Pattern reference"), eq("AI Engineer"), any()))
                .thenReturn(response(ReferenceType.RESUME, ReferenceInputType.FILE));
        MockMultipartFile file = new MockMultipartFile("file", "resume.pdf", "application/pdf", "sample".getBytes());

        mvc.perform(multipart("/api/references/resumes")
                .file(file)
                .param("title", "Senior AI Resume")
                .param("description", "Pattern reference")
                .param("suggestedRole", "AI Engineer"))
                .andExpect(status().isCreated());
    }

    @Test
    void createsPastedJobDescription() throws Exception {
        when(service.createJobDescription(any())).thenReturn(response(ReferenceType.JOB_DESCRIPTION, ReferenceInputType.PASTED));

        mvc.perform(post("/api/references/job-descriptions")
                .contentType("application/json")
                .content("{\"title\":\"Enterprise AI JD\",\"company\":\"Example\",\"role\":\"AI Engineer\",\"jdText\":\"Build AI systems\"}"))
                .andExpect(status().isCreated());
    }

    @Test
    void uploadsJobDescriptionFile() throws Exception {
        when(service.uploadJobDescription(eq("Enterprise AI JD"), eq("Example"), eq("AI Engineer"), eq("Notes"), any()))
                .thenReturn(response(ReferenceType.JOB_DESCRIPTION, ReferenceInputType.FILE));
        MockMultipartFile file = new MockMultipartFile("file", "jd.txt", "text/plain", "sample".getBytes());

        mvc.perform(multipart("/api/references/job-descriptions/upload")
                .file(file)
                .param("title", "Enterprise AI JD")
                .param("company", "Example")
                .param("role", "AI Engineer")
                .param("notes", "Notes"))
                .andExpect(status().isCreated());
    }

    @Test
    void retrievesAndUpdatesAndAssignsReferences() throws Exception {
        UUID id = UUID.randomUUID();
        when(service.get(id)).thenReturn(response(ReferenceType.RESUME, ReferenceInputType.FILE));
        when(service.update(eq(id), any())).thenReturn(response(ReferenceType.RESUME, ReferenceInputType.FILE));
        when(service.assignProfiles(eq(id), any())).thenReturn(response(ReferenceType.RESUME, ReferenceInputType.FILE));

        mvc.perform(get("/api/references/{id}", id)).andExpect(status().isOk());
        mvc.perform(patch("/api/references/{id}", id).contentType("application/json").content("{\"title\":\"Updated\",\"status\":\"ARCHIVED\"}")).andExpect(status().isOk());
        mvc.perform(put("/api/references/{id}/profiles", id).contentType("application/json").content("{\"profileIds\":[]}")).andExpect(status().isOk());
    }

    @Test
    void deletesReferenceAndDelegatesAssociationCleanupToService() throws Exception {
        UUID id = UUID.randomUUID();

        mvc.perform(delete("/api/references/{id}", id)).andExpect(status().isNoContent());

        verify(service).delete(id);
    }

    private static ReferenceResponse response(ReferenceType type, ReferenceInputType inputType) {
        return new ReferenceResponse(UUID.randomUUID(), type, inputType, "Reference", "Description", "reference.pdf",
                "application/pdf", 128L, inputType == ReferenceInputType.PASTED ? "JD text" : null, "Example", "Role",
                "Suggested Role", "Notes", ReferenceStatus.ACTIVE, ProcessingStatus.NOT_PROCESSED, null, null, Instant.now(), Instant.now(), List.of());
    }
}
