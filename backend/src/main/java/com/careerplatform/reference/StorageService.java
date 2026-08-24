package com.careerplatform.reference;

import java.nio.file.Path;

import org.springframework.web.multipart.MultipartFile;

import com.careerplatform.reference.ReferenceEnums.ReferenceType;

public interface StorageService {
    StoredFile save(MultipartFile file, ReferenceType referenceType);
    Path resolve(Reference reference);
    void delete(Reference reference);
    long maxFileSizeBytes();
}
