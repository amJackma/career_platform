package com.careerplatform.reference;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.careerplatform.reference.ReferenceEnums.ReferenceType;

@Service
public class LocalReferenceStorageService implements StorageService {
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "docx", "txt");
    private static final Map<String, Set<String>> ALLOWED_MIME_TYPES = Map.of(
            "pdf", Set.of("application/pdf"),
            "docx", Set.of("application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
            "txt", Set.of("text/plain", "application/octet-stream"));

    private final StorageProperties properties;
    private final Path rootPath;

    public LocalReferenceStorageService(StorageProperties properties) {
        this.properties = properties;
        this.rootPath = Path.of(properties.getPath()).toAbsolutePath().normalize();
    }

    @Override
    public StoredFile save(MultipartFile file, ReferenceType referenceType) {
        validate(file);
        String originalName = StringUtils.cleanPath(file.getOriginalFilename() == null ? "reference" : file.getOriginalFilename());
        String extension = extension(originalName);
        String storedName = UUID.randomUUID() + "." + extension;
        Path directory = directory(referenceType);
        Path target = directory.resolve(storedName).normalize();
        ensureInsideRoot(target);
        try {
            Files.createDirectories(directory);
            file.transferTo(target);
            return new StoredFile(originalName, storedName, rootPath.relativize(target).toString().replace("\\", "/"), file.getContentType(), file.getSize());
        } catch (IOException exception) {
            throw new IllegalArgumentException("Reference file could not be stored.");
        }
    }

    @Override
    public Path resolve(Reference reference) {
        if (reference.getStoragePath() == null || reference.getStoredFileName() == null) {
            throw new IllegalArgumentException("Reference does not have a stored file.");
        }
        Path target = rootPath.resolve(reference.getStoragePath()).normalize();
        ensureInsideRoot(target);
        return target;
    }

    @Override
    public void delete(Reference reference) {
        if (reference.getStoragePath() == null) {
            return;
        }
        Path target = rootPath.resolve(reference.getStoragePath()).normalize();
        ensureInsideRoot(target);
        try {
            Files.deleteIfExists(target);
        } catch (IOException exception) {
            throw new IllegalArgumentException("Reference file could not be deleted.");
        }
    }

    @Override
    public long maxFileSizeBytes() {
        return properties.getMaxFileSizeBytes();
    }

    private void validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("A PDF, DOCX, or TXT file is required.");
        }
        if (file.getSize() > properties.getMaxFileSizeBytes()) {
            throw new IllegalArgumentException("Reference files must be 10 MB or smaller.");
        }
        String originalName = StringUtils.cleanPath(file.getOriginalFilename() == null ? "" : file.getOriginalFilename());
        if (originalName.contains("..") || originalName.contains("/") || originalName.contains("\\")) {
            throw new IllegalArgumentException("Unsafe file name.");
        }
        String extension = extension(originalName);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException("Only PDF, DOCX, and TXT files are supported.");
        }
        String contentType = file.getContentType();
        if (contentType != null && !contentType.isBlank() && !ALLOWED_MIME_TYPES.get(extension).contains(contentType.toLowerCase(Locale.ROOT))) {
            throw new IllegalArgumentException("File content type is not supported.");
        }
    }

    private Path directory(ReferenceType type) {
        return rootPath.resolve(type == ReferenceType.RESUME ? "resumes" : "jds").normalize();
    }

    private static String extension(String fileName) {
        int index = fileName.lastIndexOf('.');
        return index < 0 ? "" : fileName.substring(index + 1).toLowerCase(Locale.ROOT);
    }

    private void ensureInsideRoot(Path target) {
        if (!target.toAbsolutePath().normalize().startsWith(rootPath)) {
            throw new IllegalArgumentException("Unsafe storage path.");
        }
    }
}
