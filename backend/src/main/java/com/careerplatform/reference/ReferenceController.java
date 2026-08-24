package com.careerplatform.reference;

import static com.careerplatform.reference.ReferenceDTO.*;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.careerplatform.reference.ReferenceEnums.ReferenceType;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

@RestController
@RequestMapping("/api/references")
public class ReferenceController {
    private final ReferenceService service;
    private final ReferenceProcessingService processingService;

    public ReferenceController(ReferenceService service, ReferenceProcessingService processingService) {
        this.service = service;
        this.processingService = processingService;
    }

    @GetMapping
    public List<ReferenceResponse> list(@RequestParam(required = false) ReferenceType type) {
        return service.list(type);
    }

    @GetMapping("/{id}")
    public ReferenceResponse get(@PathVariable UUID id) {
        return service.get(id);
    }

    @PostMapping("/{id}/process")
    public ReferenceAnalysisResponse process(@PathVariable UUID id) {
        return processingService.process(id, false);
    }

    @PostMapping("/{id}/reprocess")
    public ReferenceAnalysisResponse reprocess(@PathVariable UUID id) {
        return processingService.process(id, true);
    }

    @GetMapping("/{id}/analysis")
    public ReferenceAnalysisResponse analysis(@PathVariable UUID id) {
        return processingService.get(id);
    }

    @PostMapping(path = "/resumes", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ReferenceResponse createResume(@Valid @ModelAttribute ResumeUploadRequest request) {
        return service.createResume(request.title(), request.description(), request.suggestedRole(), request.file());
    }

    @PostMapping("/job-descriptions")
    @ResponseStatus(HttpStatus.CREATED)
    public ReferenceResponse createJobDescription(@Valid @RequestBody JobDescriptionRequest request) {
        return service.createJobDescription(request);
    }

    @PostMapping(path = "/job-descriptions/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ReferenceResponse uploadJobDescription(@Valid @ModelAttribute JobDescriptionUploadRequest request) {
        return service.uploadJobDescription(request.title(), request.company(), request.role(), request.notes(), request.file());
    }

    @PatchMapping("/{id}")
    public ReferenceResponse update(@PathVariable UUID id, @Valid @RequestBody ReferenceUpdateRequest request) {
        return service.update(id, request);
    }

    @PutMapping("/{id}/profiles")
    public ReferenceResponse assignProfiles(@PathVariable UUID id, @RequestBody ProfileAssignmentRequest request) {
        return service.assignProfiles(id, request);
    }

    @PostMapping("/{id}/restore")
    public ReferenceResponse restore(@PathVariable UUID id) {
        return service.restore(id);
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable UUID id) {
        ReferenceService.DownloadFile file = service.download(id);
        FileSystemResource resource = new FileSystemResource(file.path());
        String filename = file.originalFileName() == null ? "reference" : file.originalFileName();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(URLEncoder.encode(filename, StandardCharsets.UTF_8), StandardCharsets.UTF_8).build().toString())
                .contentType(MediaType.parseMediaType(file.mimeType() == null ? MediaType.APPLICATION_OCTET_STREAM_VALUE : file.mimeType()))
                .body(resource);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        service.delete(id);
    }

    public record ResumeUploadRequest(@NotBlank String title, String description, String suggestedRole, MultipartFile file) {}
    public record JobDescriptionUploadRequest(@NotBlank String title, String company, String role, String notes, MultipartFile file) {}
}
