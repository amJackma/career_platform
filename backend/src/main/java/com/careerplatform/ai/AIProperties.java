package com.careerplatform.ai;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.ai")
public class AIProperties {
    private String provider = "none";
    private String apiKey = "";
    private String model = "gpt-4.1-mini";
    private String referenceAnalysisModel = "gpt-4.1-mini";
    private String roleIntelligenceModel = "gpt-4.1-mini";
    private String resumeGenerationModel = "gpt-4.1-mini";
    private int connectTimeoutMs = 10000;
    private int requestTimeoutMs = 60000;

    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }
    public String getApiKey() { return apiKey; }
    public void setApiKey(String apiKey) { this.apiKey = apiKey; }
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }
    public String getReferenceAnalysisModel() { return referenceAnalysisModel; }
    public void setReferenceAnalysisModel(String referenceAnalysisModel) { this.referenceAnalysisModel = referenceAnalysisModel; }
    public String getRoleIntelligenceModel() { return roleIntelligenceModel; }
    public void setRoleIntelligenceModel(String roleIntelligenceModel) { this.roleIntelligenceModel = roleIntelligenceModel; }
    public String getResumeGenerationModel() { return resumeGenerationModel; }
    public void setResumeGenerationModel(String resumeGenerationModel) { this.resumeGenerationModel = resumeGenerationModel; }
    public int getConnectTimeoutMs() { return connectTimeoutMs; }
    public void setConnectTimeoutMs(int connectTimeoutMs) { this.connectTimeoutMs = connectTimeoutMs; }
    public int getRequestTimeoutMs() { return requestTimeoutMs; }
    public void setRequestTimeoutMs(int requestTimeoutMs) { this.requestTimeoutMs = requestTimeoutMs; }
}
