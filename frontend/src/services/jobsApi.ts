import { api } from "./api";

export interface JobAnalysisResult {
  job_url: string;
  company: string | null;
  job_title: string | null;
  location: string | null;
  experience: string | null;
  education: string | null;
  job_description: string;
  required_skills: string[];
  application_questions: string[];
}

export interface SavedJob extends JobAnalysisResult {
  id: string;
  user_id: string;
  created_at: string;
}

export interface SkillMatchDetail {
  skill: string;
  score: number;
  matched: boolean;
  evidence: string | null;
}

export interface JobMatchResponse {
  overall_score: number;
  semantic_similarity: number;
  skill_coverage: number;
  matched_skills: SkillMatchDetail[];
  missing_skills: string[];
  recommendations: string[];
  engine: string;
}

export interface AnswerGenerateResponse {
  question: string;
  category: string;
  requires_manual_input: boolean;
  draft_answer: string;
  grounded_skills: string[];
  warning: string | null;
}

export async function analyzeJob(jobUrl: string, rawText?: string): Promise<JobAnalysisResult> {
  const { data } = await api.post<JobAnalysisResult>("/api/jobs/analyze", {
    job_url: jobUrl,
    raw_text: rawText?.trim() || undefined,
  });
  return data;
}

export async function saveJob(job: JobAnalysisResult): Promise<SavedJob> {
  const { data } = await api.post<SavedJob>("/api/jobs", job);
  return data;
}

export async function listJobs(): Promise<SavedJob[]> {
  const { data } = await api.get<SavedJob[]>("/api/jobs");
  return data;
}

export async function deleteJob(jobId: string): Promise<void> {
  await api.delete(`/api/jobs/${jobId}`);
}

export async function matchResume(params: {
  jobId?: string;
  jobDescription?: string;
  requiredSkills?: string[];
  resumeText: string;
}): Promise<JobMatchResponse> {
  const { data } = await api.post<JobMatchResponse>("/api/jobs/match", {
    job_id: params.jobId,
    job_description: params.jobDescription,
    required_skills: params.requiredSkills ?? [],
    resume_text: params.resumeText,
  });
  return data;
}

export async function generateAnswer(params: {
  question: string;
  jobTitle?: string | null;
  company?: string | null;
  jobDescription: string;
  requiredSkills: string[];
  profileSkills: string[];
  education?: string | null;
  redactedResumeText?: string;
}): Promise<AnswerGenerateResponse> {
  const { data } = await api.post<AnswerGenerateResponse>("/api/jobs/generate-answer", {
    question: params.question,
    job_title: params.jobTitle ?? undefined,
    company: params.company ?? undefined,
    job_description: params.jobDescription,
    required_skills: params.requiredSkills,
    profile_skills: params.profileSkills,
    education: params.education ?? undefined,
    redacted_resume_text: params.redactedResumeText?.trim() || undefined,
  });
  return data;
}
