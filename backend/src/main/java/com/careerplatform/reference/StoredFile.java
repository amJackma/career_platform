package com.careerplatform.reference;

public record StoredFile(String originalFileName, String storedFileName, String storagePath, String mimeType, long fileSize) {}
