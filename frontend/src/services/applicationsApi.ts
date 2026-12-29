import { api } from "./api";

export type ApplicationStatus = "Draft" | "Applied" | "Interview" | "Offer" | "Rejected";

export interface ApplicationRecord {
  id: string;
  user_id: string;
  job_id: string;
  job_title: string | null;
  company: string | null;
  job_url: string | null;
  status: ApplicationStatus;
  confirmation_ref: string | null;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationAnalytics {
  total: number;
  draft: number;
  applied: number;
  interview: number;
  offer: number;
  rejected: number;
  applied_today: number;
}

export async function listApplications(): Promise<ApplicationRecord[]> {
  const { data } = await api.get<ApplicationRecord[]>("/api/applications");
  return data;
}

export async function getApplicationAnalytics(): Promise<ApplicationAnalytics> {
  const { data } = await api.get<ApplicationAnalytics>("/api/applications/analytics");
  return data;
}

export async function createApplication(params: {
  jobId: string;
  status: ApplicationStatus;
  confirmationRef?: string;
}): Promise<ApplicationRecord> {
  const { data } = await api.post<ApplicationRecord>("/api/applications", {
    job_id: params.jobId,
    status: params.status,
    confirmation_ref: params.confirmationRef?.trim() || undefined,
  });
  return data;
}

export async function updateApplicationStatus(
  id: string,
  status: ApplicationStatus,
  confirmationRef?: string
): Promise<ApplicationRecord> {
  const { data } = await api.patch<ApplicationRecord>(`/api/applications/${id}`, {
    status,
    confirmation_ref: confirmationRef?.trim() || undefined,
  });
  return data;
}

export async function deleteApplication(id: string): Promise<void> {
  await api.delete(`/api/applications/${id}`);
}
