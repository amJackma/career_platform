package com.careerplatform.reference;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.reference-storage")
public class StorageProperties {
    private String path = "../storage/references";
    private long maxFileSizeBytes = 10 * 1024 * 1024;

    public String getPath() { return path; }
    public void setPath(String path) { this.path = path; }
    public long getMaxFileSizeBytes() { return maxFileSizeBytes; }
    public void setMaxFileSizeBytes(long maxFileSizeBytes) { this.maxFileSizeBytes = maxFileSizeBytes; }
}
