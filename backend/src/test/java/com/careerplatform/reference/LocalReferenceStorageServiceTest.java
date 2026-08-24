package com.careerplatform.reference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.file.Files;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import com.careerplatform.reference.ReferenceEnums.ReferenceType;

class LocalReferenceStorageServiceTest {
    @TempDir java.nio.file.Path tempDir;

    @Test
    void storesFilesWithUniqueSafeNames() {
        LocalReferenceStorageService service = service(10 * 1024 * 1024);
        MockMultipartFile first = new MockMultipartFile("file", "resume.pdf", "application/pdf", "one".getBytes());
        MockMultipartFile second = new MockMultipartFile("file", "resume.pdf", "application/pdf", "two".getBytes());

        StoredFile firstStored = service.save(first, ReferenceType.RESUME);
        StoredFile secondStored = service.save(second, ReferenceType.RESUME);

        assertThat(firstStored.originalFileName()).isEqualTo("resume.pdf");
        assertThat(firstStored.storedFileName()).isNotEqualTo(secondStored.storedFileName());
        assertThat(firstStored.storagePath()).startsWith("resumes/");
        assertThat(Files.exists(tempDir.resolve(firstStored.storagePath()))).isTrue();
    }

    @Test
    void rejectsUnsupportedAndOversizedFiles() {
        LocalReferenceStorageService service = service(4);
        MockMultipartFile executable = new MockMultipartFile("file", "script.exe", "application/octet-stream", "bad".getBytes());
        MockMultipartFile oversized = new MockMultipartFile("file", "resume.pdf", "application/pdf", "too large".getBytes());

        assertThatThrownBy(() -> service.save(executable, ReferenceType.RESUME)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.save(oversized, ReferenceType.RESUME)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rejectsPathTraversalNames() {
        LocalReferenceStorageService service = service(10 * 1024 * 1024);
        MockMultipartFile unsafe = new MockMultipartFile("file", "../resume.pdf", "application/pdf", "bad".getBytes());

        assertThatThrownBy(() -> service.save(unsafe, ReferenceType.RESUME)).isInstanceOf(IllegalArgumentException.class);
    }

    private LocalReferenceStorageService service(long maxBytes) {
        StorageProperties properties = new StorageProperties();
        properties.setPath(tempDir.toString());
        properties.setMaxFileSizeBytes(maxBytes);
        return new LocalReferenceStorageService(properties);
    }
}
