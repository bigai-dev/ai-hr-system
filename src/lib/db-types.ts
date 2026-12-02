import { z } from 'zod';
import type { Applicant, Interview, Job } from './types';

const ApplicantStatus = z.enum([
  'new',
  'screening',
  'screened',
  'phone_screen',
  'onsite',
  'offer',
  'hired',
  'rejected',
  'archived',
  'withdrawn',
]);
const InterviewStatus = z.enum(['scheduled', 'confirmed', 'completed']);
const JobStatus = z.enum(['active', 'archived']);

const NullableString = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((v) => (v === undefined ? null : v));

const NullableNumber = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((v) => {
    if (v === null || v === undefined) return null;
    if (typeof v === 'string') {
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    }
    return v;
  });

const SkillsField = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((v): string[] | null => {
    if (!v) return null;
    try {
      const parsed = JSON.parse(v);
      return Array.isArray(parsed) ? parsed.map(String) : null;
    } catch {
      return null;
    }
  });

export const ApplicantRow = z
  .object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    phone: NullableString,
    job_title: NullableString,
    job_id: NullableString,
    years_experience: z.coerce.number().int().nonnegative(),
    cover_letter: NullableString,
    resume_url: NullableString,
    resume_text: NullableString,
    status: ApplicantStatus,
    ai_match_score: NullableNumber,
    ai_reasoning: NullableString,
    ai_extracted_skills: SkillsField,
    // .optional() — column may be missing if the pipeline-stages migration
    // hasn't been applied yet. Falls back to updated_at in the transform.
    stage_changed_at: NullableString.optional(),
    manual_review_required: z.coerce.number().nullable().optional(),
    created_at: z.string(),
    updated_at: z.string(),
  })
  .transform((r): Applicant => ({
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone ?? '',
    job_title: r.job_title ?? '',
    job_id: r.job_id,
    years_experience: r.years_experience,
    cover_letter: r.cover_letter ?? '',
    resume_url: r.resume_url,
    resume_text: r.resume_text,
    status: r.status,
    ai_match_score: r.ai_match_score,
    needs_cv_check: (r.manual_review_required ?? 0) > 0,
    ai_reasoning: r.ai_reasoning,
    ai_extracted_skills: r.ai_extracted_skills,
    stage_changed_at: r.stage_changed_at ?? r.updated_at ?? r.created_at,
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));

export const JobRow = z
  .object({
    id: z.string(),
    title: z.string(),
    summary: z.string().default(''),
    responsibilities: z.string().default(''),
    required_skills: z.string().default(''),
    nice_to_have_skills: z.string().default(''),
    min_years_experience: z.coerce.number().int().nonnegative().default(0),
    additional_notes: z.string().default(''),
    status: JobStatus,
    hiring_manager_email: NullableString.optional(),
    created_at: z.string(),
    updated_at: z.string(),
  })
  .transform((r): Job => ({
    id: r.id,
    title: r.title,
    summary: r.summary,
    responsibilities: r.responsibilities,
    required_skills: r.required_skills,
    nice_to_have_skills: r.nice_to_have_skills,
    min_years_experience: r.min_years_experience,
    additional_notes: r.additional_notes,
    status: r.status,
    hiring_manager_email: r.hiring_manager_email ?? null,
    created_at: r.created_at,
    updated_at: r.updated_at,
  }));

export const InterviewRow = z
  .object({
    id: z.string(),
    applicant_id: z.string(),
    scheduled_date: z.string(),
    scheduled_time: z.string(),
    duration_minutes: z.coerce.number().int().positive(),
    type: z.string(),
    status: InterviewStatus,
    created_at: z.string(),
  })
  .transform(
    (r): Interview => ({
      id: r.id,
      applicant_id: r.applicant_id,
      scheduled_date: r.scheduled_date,
      scheduled_time: r.scheduled_time,
      duration_minutes: r.duration_minutes,
      type: r.type,
      status: r.status,
      created_at: r.created_at,
    })
  );

const InterviewWithJoin = z.object({
  id: z.string(),
  applicant_id: z.string(),
  scheduled_date: z.string(),
  scheduled_time: z.string(),
  duration_minutes: z.coerce.number().int().positive(),
  type: z.string(),
  status: InterviewStatus,
  created_at: z.string(),
  // joined applicant fields, prefixed a_
  a_id: z.string().nullish(),
  a_name: z.string().nullish(),
  a_email: z.string().nullish(),
  a_phone: NullableString,
  a_job_title: NullableString,
  a_job_id: NullableString,
  a_years_experience: NullableNumber,
  a_cover_letter: NullableString,
  a_resume_url: NullableString,
  a_resume_text: NullableString,
  a_status: ApplicantStatus.nullish(),
  a_ai_match_score: NullableNumber,
  a_ai_reasoning: NullableString,
  a_ai_extracted_skills: SkillsField,
  a_stage_changed_at: NullableString.optional(),
  a_created_at: z.string().nullish(),
  a_updated_at: z.string().nullish(),
});

export const InterviewWithApplicantRow = InterviewWithJoin.transform(
  (r): Interview & { applicant?: Applicant } => ({
    id: r.id,
    applicant_id: r.applicant_id,
    scheduled_date: r.scheduled_date,
    scheduled_time: r.scheduled_time,
    duration_minutes: r.duration_minutes,
    type: r.type,
    status: r.status,
    created_at: r.created_at,
    applicant: r.a_id
      ? {
          id: r.a_id,
          name: r.a_name ?? '',
          email: r.a_email ?? '',
          phone: r.a_phone ?? '',
          job_title: r.a_job_title ?? '',
          job_id: r.a_job_id,
          years_experience: r.a_years_experience ?? 0,
          cover_letter: r.a_cover_letter ?? '',
          resume_url: r.a_resume_url,
          resume_text: r.a_resume_text,
          status: r.a_status ?? 'new',
          ai_match_score: r.a_ai_match_score,
          ai_reasoning: r.a_ai_reasoning,
          ai_extracted_skills: r.a_ai_extracted_skills,
          stage_changed_at: r.a_stage_changed_at ?? r.a_updated_at ?? r.a_created_at ?? '',
          created_at: r.a_created_at ?? '',
          updated_at: r.a_updated_at ?? '',
        }
      : undefined,
  })
);
