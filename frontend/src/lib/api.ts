const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api";

export async function apiRequest<TResponse>(path: string, init?: RequestInit): Promise<TResponse> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    throw new Error("Request failed. Please try again.");
  }

  return response.json() as Promise<TResponse>;
}

async function apiRequestMaybeEmpty<TResponse>(path: string, init?: RequestInit): Promise<TResponse | undefined> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    throw new Error("Request failed. Please try again.");
  }

  if (response.status === 204) {
    return undefined;
  }

  return response.json() as Promise<TResponse>;
}

async function apiRequestForm<TResponse>(path: string, formData: FormData): Promise<TResponse> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Request failed. Please try again.");
  }

  return response.json() as Promise<TResponse>;
}

export const candidateApi = {
  list: () => apiRequest<unknown[]>("/candidates"),
  get: (id: string) => apiRequest<unknown>(`/candidates/${id}`),
  create: (payload: unknown) => apiRequest<unknown>("/candidates", { method: "POST", body: JSON.stringify(payload) }),
  update: (id: string, payload: unknown) => apiRequest<unknown>(`/candidates/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  delete: (id: string) => apiRequestMaybeEmpty<void>(`/candidates/${id}`, { method: "DELETE" }),
  addExperience: (candidateId: string, payload: unknown) =>
    apiRequest<unknown>(`/candidates/${candidateId}/experiences`, { method: "POST", body: JSON.stringify(payload) }),
  updateExperience: (candidateId: string, id: string, payload: unknown) =>
    apiRequest<unknown>(`/candidates/${candidateId}/experiences/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteExperience: (candidateId: string, id: string) =>
    apiRequestMaybeEmpty<void>(`/candidates/${candidateId}/experiences/${id}`, { method: "DELETE" }),
  addEducation: (candidateId: string, payload: unknown) =>
    apiRequest<unknown>(`/candidates/${candidateId}/education`, { method: "POST", body: JSON.stringify(payload) }),
  updateEducation: (candidateId: string, id: string, payload: unknown) =>
    apiRequest<unknown>(`/candidates/${candidateId}/education/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteEducation: (candidateId: string, id: string) =>
    apiRequestMaybeEmpty<void>(`/candidates/${candidateId}/education/${id}`, { method: "DELETE" }),
  addSkill: (candidateId: string, payload: unknown) =>
    apiRequest<unknown>(`/candidates/${candidateId}/skills`, { method: "POST", body: JSON.stringify(payload) }),
  deleteSkill: (candidateId: string, id: string) =>
    apiRequestMaybeEmpty<void>(`/candidates/${candidateId}/skills/${id}`, { method: "DELETE" }),
  addProject: (candidateId: string, payload: unknown) =>
    apiRequest<unknown>(`/candidates/${candidateId}/projects`, { method: "POST", body: JSON.stringify(payload) }),
  updateProject: (candidateId: string, id: string, payload: unknown) =>
    apiRequest<unknown>(`/candidates/${candidateId}/projects/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteProject: (candidateId: string, id: string) =>
    apiRequestMaybeEmpty<void>(`/candidates/${candidateId}/projects/${id}`, { method: "DELETE" }),
};

export const profileApi = {
  list: () => apiRequest<unknown[]>("/profiles"),
  get: (id: string) => apiRequest<unknown>(`/profiles/${id}`),
  create: (payload: unknown) => apiRequest<unknown>("/profiles", { method: "POST", body: JSON.stringify(payload) }),
  update: (id: string, payload: unknown) => apiRequest<unknown>(`/profiles/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  delete: (id: string) => apiRequestMaybeEmpty<void>(`/profiles/${id}`, { method: "DELETE" }),
  duplicate: (id: string) => apiRequest<unknown>(`/profiles/${id}/duplicate`, { method: "POST" }),
  byCandidate: (candidateId: string) => apiRequest<unknown[]>(`/candidates/${candidateId}/profiles`),
};

export const referenceApi = {
  list: (type?: "RESUME" | "JOB_DESCRIPTION") => apiRequest<unknown[]>(`/references${type ? `?type=${type}` : ""}`),
  get: (id: string) => apiRequest<unknown>(`/references/${id}`),
  uploadResume: (formData: FormData) => apiRequestForm<unknown>("/references/resumes", formData),
  createJobDescription: (payload: unknown) => apiRequest<unknown>("/references/job-descriptions", { method: "POST", body: JSON.stringify(payload) }),
  uploadJobDescription: (formData: FormData) => apiRequestForm<unknown>("/references/job-descriptions/upload", formData),
  update: (id: string, payload: unknown) => apiRequest<unknown>(`/references/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  assignProfiles: (id: string, profileIds: string[]) =>
    apiRequest<unknown>(`/references/${id}/profiles`, { method: "PUT", body: JSON.stringify({ profileIds }) }),
  process: (id: string) => apiRequest<unknown>(`/references/${id}/process`, { method: "POST" }),
  reprocess: (id: string) => apiRequest<unknown>(`/references/${id}/reprocess`, { method: "POST" }),
  analysis: (id: string) => apiRequest<unknown>(`/references/${id}/analysis`),
  restore: (id: string) => apiRequest<unknown>(`/references/${id}/restore`, { method: "POST" }),
  delete: (id: string) => apiRequestMaybeEmpty<void>(`/references/${id}`, { method: "DELETE" }),
  downloadUrl: (id: string) => `${apiBaseUrl}/references/${id}/download`,
};

export const roleIntelligenceApi = {
  get: (profileId: string) => apiRequest<unknown>(`/profiles/${profileId}/role-intelligence`),
  build: (profileId: string) => apiRequest<unknown>(`/profiles/${profileId}/role-intelligence/build`, { method: "POST" }),
};

export const targetJobApi = {
  create: (payload: unknown) => apiRequest<unknown>("/target-jobs", { method: "POST", body: JSON.stringify(payload) }),
  get: (id: string) => apiRequest<unknown>(`/target-jobs/${id}`),
  update: (id: string, payload: unknown) => apiRequest<unknown>(`/target-jobs/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  analyze: (id: string) => apiRequest<unknown>(`/target-jobs/${id}/analyze`, { method: "POST" }),
  analysis: (id: string) => apiRequest<unknown>(`/target-jobs/${id}/analysis`),
  match: (id: string, payload: unknown) => apiRequest<unknown>(`/target-jobs/${id}/match`, { method: "POST", body: JSON.stringify(payload) }),
};

export const resumeApi = {
  list: () => apiRequest<unknown[]>("/resumes"),
  get: (id: string) => apiRequest<unknown>(`/resumes/${id}`),
  create: (payload: unknown) => apiRequest<unknown>("/resumes", { method: "POST", body: JSON.stringify(payload) }),
  update: (id: string, payload: unknown) => apiRequest<unknown>(`/resumes/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  delete: (id: string) => apiRequestMaybeEmpty<void>(`/resumes/${id}`, { method: "DELETE" }),
  saveGenerationPlan: (id: string, payload: unknown) =>
    apiRequest<unknown>(`/resumes/${id}/generation-plan`, { method: "PUT", body: JSON.stringify(payload) }),
  getGenerationPlan: (id: string) => apiRequest<unknown>(`/resumes/${id}/generation-plan`),
  generate: (id: string) => apiRequest<unknown>(`/resumes/${id}/generate`, { method: "POST" }),
  content: (id: string) => apiRequest<unknown>(`/resumes/${id}/content`),
  saveContent: (id: string, payload: unknown) => apiRequest<unknown>(`/resumes/${id}/content`, { method: "PUT", body: JSON.stringify(payload) }),
  regenerateSummary: (id: string) => apiRequest<unknown>(`/resumes/${id}/sections/summary/regenerate`, { method: "POST" }),
  regenerateExperience: (id: string, experienceId: string) =>
    apiRequest<unknown>(`/resumes/${id}/experience/${experienceId}/regenerate`, { method: "POST" }),
  regenerateProject: (id: string, projectId: string) =>
    apiRequest<unknown>(`/resumes/${id}/projects/${projectId}/regenerate`, { method: "POST" }),
  versions: (id: string) => apiRequest<unknown[]>(`/resumes/${id}/versions`),
  createVersion: (id: string, payload: unknown) => apiRequest<unknown>(`/resumes/${id}/versions`, { method: "POST", body: JSON.stringify(payload) }),
  getVersion: (id: string, versionId: string) => apiRequest<unknown>(`/resumes/${id}/versions/${versionId}`),
  restoreVersion: (id: string, versionId: string) => apiRequest<unknown>(`/resumes/${id}/versions/${versionId}/restore`, { method: "POST" }),
  aiEdit: (id: string, payload: unknown) => apiRequest<unknown>(`/resumes/${id}/ai-edit`, { method: "POST", body: JSON.stringify(payload) }),
};
