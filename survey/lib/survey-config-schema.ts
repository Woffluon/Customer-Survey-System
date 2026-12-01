import { z } from 'zod';

const localizedStringSchema = z.object({
  tr: z.string().min(1),
  en: z.string().min(1),
});

const questionOptionSchema = z.object({
  id: z.string().min(1),
  label: localizedStringSchema,
});

const showIfConditionSchema = z
  .object({
    questionId: z.string().min(1),
    equals: z.string().optional(),
    notEquals: z.string().optional(),
    includes: z.string().optional(),
  })
  .refine(
    (cond) =>
      cond.equals !== undefined ||
      cond.notEquals !== undefined ||
      cond.includes !== undefined,
    {
      message:
        'showIf must define at least one condition (equals, notEquals, or includes)',
    }
  );

const baseQuestionFields = {
  id: z.string().min(1),
  label: localizedStringSchema,
  helperText: localizedStringSchema.optional(),
  placeholder: localizedStringSchema.optional(),
  required: z.boolean(),
  showIf: showIfConditionSchema.optional(),
};

const questionSchema = z.discriminatedUnion('type', [
  z.object({
    ...baseQuestionFields,
    type: z.literal('short_text'),
  }),
  z.object({
    ...baseQuestionFields,
    type: z.literal('long_text'),
  }),
  z.object({
    ...baseQuestionFields,
    type: z.literal('single_choice'),
    options: z.array(questionOptionSchema).min(1),
  }),
  z.object({
    ...baseQuestionFields,
    type: z.literal('multi_choice'),
    options: z.array(questionOptionSchema).min(1),
  }),
  z.object({
    ...baseQuestionFields,
    type: z.literal('rating'),
    min: z.number().int(),
    max: z.number().int(),
    minLabel: localizedStringSchema.optional(),
    maxLabel: localizedStringSchema.optional(),
  }),
]);

export const surveyConfigSchema = z.object({
  token: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  defaultLanguage: z.enum(['tr', 'en']),
  active: z.boolean(),
  expiresAt: z.string().nullable(),
  respondent: z.object({
    collectName: z.boolean(),
    collectEmail: z.boolean(),
    collectCompany: z.boolean(),
  }),
  questions: z.array(questionSchema).min(1),
});
