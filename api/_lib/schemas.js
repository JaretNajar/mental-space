/** Validación de todas las entradas de la API con Zod. */
import { z } from 'zod';

export const REGIONS = [
  'nacional',
  'valles-centrales',
  'istmo',
  'costa',
  'mixteca',
  'sierra-norte',
  'sierra-sur',
  'canada',
  'papaloapan',
];
export const RESOURCE_TYPES = ['linea', 'centro', 'hospital', 'universidad', 'organizacion'];
export const CONTENT_GROUPS = ['teen', 'young', 'adult', 'senior'];
export const FEEDBACK_GROUPS = [...CONTENT_GROUPS, 'none', 'child'];

const optionalEnum = (values) =>
  z.preprocess((v) => (v === '' ? undefined : v), z.enum(values).optional());

export const resourcesQuery = z.object({
  region: optionalEnum(REGIONS),
  type: optionalEnum(RESOURCE_TYPES),
});

export const contentQuery = z.object({
  group: optionalEnum(CONTENT_GROUPS),
  topic: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z
      .string()
      .regex(/^[a-z0-9-]{1,40}$/)
      .optional(),
  ),
});

export const moodCode = z.object({ code: z.uuid() });

export const moodEntry = z.object({
  id: z.string().regex(/^[\w-]{1,64}$/),
  mood: z.coerce.number().int().min(1).max(5),
  emotion: z.string().trim().max(40).optional().default(''),
  note: z.string().trim().max(500).optional().default(''),
  createdAt: z.iso.datetime({ offset: true }).optional(),
});

export const moodPostBody = z.object({ entries: z.array(moodEntry).min(1).max(200) });

export const feedbackBody = z.object({
  message: z.string().trim().min(3).max(1000),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  age_group: z.enum(FEEDBACK_GROUPS).optional(),
  website: z.string().max(200).optional(), // honeypot: las personas no lo ven ni lo llenan
});

export const CHAT_MESSAGE_MAX = 1000;
export const CHAT_HISTORY_MAX = 10;

export const chatBody = z.object({
  message: z.string().trim().min(1).max(CHAT_MESSAGE_MAX),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().trim().min(1).max(2000),
      }),
    )
    .max(CHAT_HISTORY_MAX)
    .optional()
    .default([]),
});
