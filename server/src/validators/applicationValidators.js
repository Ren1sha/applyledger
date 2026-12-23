import { z } from 'zod';
import {
  APPLICATION_STATUSES,
  CURRENCIES,
  INTERVIEW_FORMATS,
  INTERVIEW_OUTCOMES,
  PRIORITIES,
  WORK_MODES,
} from '../models/Application.js';

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid resource ID format.');

const optionalDateSchema = z
  .union([z.string(), z.date(), z.null()])
  .optional()
  .transform((val, ctx) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    const d = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Invalid date value.' });
      return z.NEVER;
    }
    return d;
  });

const optionalNumberSchema = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((val, ctx) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Must be a non-negative number.' });
      return z.NEVER;
    }
    return Math.round(n);
  });

const optionalUrlSchema = z
  .string()
  .trim()
  .max(500, 'URL is too long.')
  .optional()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Job URL must start with http:// or https://' }
  );

const optionalEmailSchema = z
  .string()
  .trim()
  .max(160)
  .optional()
  .refine((val) => !val || z.string().email().safeParse(val).success, {
    message: 'Contact email must be a valid email address.',
  });

const tagsSchema = z
  .union([z.array(z.string()), z.string()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    const raw = Array.isArray(val) ? val : val.split(',');
    const cleaned = raw.map((t) => t.trim()).filter(Boolean).slice(0, 12);
    return [...new Set(cleaned.map((t) => t.slice(0, 32)))];
  });

const baseApplicationShape = {
  company: z.string().trim().min(1, 'Company name is required.').max(120),
  role: z.string().trim().min(1, 'Role title is required.').max(140),
  location: z.string().trim().max(120).optional().default(''),
  workMode: z.enum(WORK_MODES).optional().default('Remote'),
  status: z.enum(APPLICATION_STATUSES).optional().default('Wishlist'),
  priority: z.enum(PRIORITIES).optional().default('Medium'),
  salaryMin: optionalNumberSchema,
  salaryMax: optionalNumberSchema,
  currency: z.enum(CURRENCIES).optional().default('USD'),
  jobUrl: optionalUrlSchema.default(''),
  source: z.string().trim().max(80).optional().default(''),
  contactName: z.string().trim().max(100).optional().default(''),
  contactEmail: optionalEmailSchema.default(''),
  appliedDate: optionalDateSchema,
  followUpDate: optionalDateSchema,
  tags: tagsSchema.default([]),
  notes: z.string().trim().max(4000).optional().default(''),
};

export const createApplicationSchema = z
  .object(baseApplicationShape)
  .superRefine((data, ctx) => {
    if (
      typeof data.salaryMin === 'number' &&
      typeof data.salaryMax === 'number' &&
      data.salaryMin > data.salaryMax
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['salaryMax'],
        message: 'Maximum salary must be greater than or equal to minimum salary.',
      });
    }
  });

export const updateApplicationSchema = z
  .object({
    company: z.string().trim().min(1, 'Company name cannot be empty.').max(120).optional(),
    role: z.string().trim().min(1, 'Role title cannot be empty.').max(140).optional(),
    location: z.string().trim().max(120).optional(),
    workMode: z.enum(WORK_MODES).optional(),
    status: z.enum(APPLICATION_STATUSES).optional(),
    priority: z.enum(PRIORITIES).optional(),
    salaryMin: optionalNumberSchema,
    salaryMax: optionalNumberSchema,
    currency: z.enum(CURRENCIES).optional(),
    jobUrl: optionalUrlSchema,
    source: z.string().trim().max(80).optional(),
    contactName: z.string().trim().max(100).optional(),
    contactEmail: optionalEmailSchema,
    appliedDate: optionalDateSchema,
    followUpDate: optionalDateSchema,
    tags: tagsSchema,
    notes: z.string().trim().max(4000).optional(),
  })
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide at least one field to update.',
      });
    }
    if (
      typeof data.salaryMin === 'number' &&
      typeof data.salaryMax === 'number' &&
      data.salaryMin > data.salaryMax
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['salaryMax'],
        message: 'Maximum salary must be greater than or equal to minimum salary.',
      });
    }
  });

export const statusPatchSchema = z.object({
  status: z.enum(APPLICATION_STATUSES),
});

export const listApplicationsQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(''),
  status: z
    .enum([...APPLICATION_STATUSES, 'Active', 'All'])
    .optional()
    .default('All'),
  workMode: z.enum([...WORK_MODES, 'All']).optional().default('All'),
  priority: z.enum([...PRIORITIES, 'All']).optional().default('All'),
  overdue: z
    .enum(['true', 'false'])
    .optional()
    .default('false'),
  sortBy: z
    .enum(['updatedAt', 'createdAt', 'appliedDate', 'followUpDate', 'company', 'salaryMax'])
    .optional()
    .default('updatedAt'),
  sortDir: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(200).optional().default(50),
});

export const idParamSchema = z.object({
  id: objectIdSchema,
});

export const interviewIdParamSchema = z.object({
  id: objectIdSchema,
  interviewId: objectIdSchema,
});

export const createInterviewSchema = z.object({
  roundName: z.string().trim().min(1, 'Round name is required.').max(100),
  scheduledAt: z.string().refine((v) => !Number.isNaN(new Date(v).getTime()), {
    message: 'Please provide a valid date and time.',
  }).transform((v) => new Date(v)),
  interviewer: z.string().trim().max(120).optional().default(''),
  format: z.enum(INTERVIEW_FORMATS).optional().default('Video'),
  outcome: z.enum(INTERVIEW_OUTCOMES).optional().default('Pending'),
  notes: z.string().trim().max(1000).optional().default(''),
});

export const updateInterviewSchema = z
  .object({
    roundName: z.string().trim().min(1).max(100).optional(),
    scheduledAt: z
      .string()
      .refine((v) => !Number.isNaN(new Date(v).getTime()), {
        message: 'Please provide a valid date and time.',
      })
      .transform((v) => new Date(v))
      .optional(),
    interviewer: z.string().trim().max(120).optional(),
    format: z.enum(INTERVIEW_FORMATS).optional(),
    outcome: z.enum(INTERVIEW_OUTCOMES).optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one interview field to update.',
  });

export const createNoteSchema = z.object({
  message: z.string().trim().min(1, 'Note cannot be empty.').max(500),
});
