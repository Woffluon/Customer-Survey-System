import { z } from 'zod';
import { AnswerValue, Question, SurveyConfig } from './types';
import { isQuestionVisible } from './visibility';

const emailCheckSchema = z.string().trim().email('invalid_email');

function validateRequiredAnswer(
  question: Question,
  value: unknown,
  ctx: z.RefinementCtx
) {
  switch (question.type) {
    case 'short_text':
    case 'long_text': {
      if (typeof value !== 'string' || value.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [question.id],
          message: 'required',
        });
      }
      break;
    }
    case 'single_choice': {
      if (typeof value !== 'string' || value.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [question.id],
          message: 'required',
        });
      }
      break;
    }
    case 'multi_choice': {
      if (!Array.isArray(value) || value.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [question.id],
          message: 'required',
        });
      }
      break;
    }
    case 'rating': {
      if (typeof value !== 'number' || Number.isNaN(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [question.id],
          message: 'required',
        });
      } else if (
        !Number.isInteger(value) ||
        value < question.min ||
        value > question.max
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [question.id],
          message: 'out_of_range',
        });
      }
      break;
    }
  }
}

export function buildSurveySchema(config: SurveyConfig) {
  const shape: Record<string, z.ZodTypeAny> = {};

  if (config.respondent.collectName) {
    shape['respondent_name'] = z.string().trim().optional();
  }
  if (config.respondent.collectEmail) {
    shape['respondent_email'] = z.string().trim().optional();
  }
  if (config.respondent.collectCompany) {
    shape['respondent_company'] = z.string().optional();
  }

  for (const question of config.questions) {
    switch (question.type) {
      case 'short_text': {
        shape[question.id] = z.string().trim().max(500, 'max_length').optional();
        break;
      }
      case 'long_text': {
        shape[question.id] = z.string().trim().max(2000, 'max_length').optional();
        break;
      }
      case 'single_choice': {
        const optionIds = question.options.map((o) => o.id);
        if (optionIds.length > 0) {
          const enumSchema = z.enum(optionIds as [string, ...string[]]);
          shape[question.id] = enumSchema.optional().or(z.literal(''));
        } else {
          shape[question.id] = z.string().optional();
        }
        break;
      }
      case 'multi_choice': {
        const optionIds = question.options.map((o) => o.id);
        if (optionIds.length > 0) {
          const enumSchema = z.enum(optionIds as [string, ...string[]]);
          shape[question.id] = z.array(enumSchema).optional();
        } else {
          shape[question.id] = z.array(z.string()).optional();
        }
        break;
      }
      case 'rating': {
        shape[question.id] = z
          .number()
          .int()
          .min(question.min, 'out_of_range')
          .max(question.max, 'out_of_range')
          .optional();
        break;
      }
    }
  }

  // Enforce required and email checks in superRefine so Zod v3 does not
  // short-circuit conditional validation when other required fields are empty.
  return z.object(shape).superRefine((data, ctx) => {
    if (config.respondent.collectName) {
      const name = data['respondent_name'];
      if (typeof name !== 'string' || name.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['respondent_name'],
          message: 'required',
        });
      }
    }

    if (config.respondent.collectEmail) {
      const emailCheck = emailCheckSchema.safeParse(data['respondent_email']);
      if (!emailCheck.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['respondent_email'],
          message: 'invalid_email',
        });
      }
    }

    const answerMap = data as Record<string, AnswerValue>;
    for (const question of config.questions) {
      if (!question.required) continue;
      if (!isQuestionVisible(question, answerMap)) continue;
      validateRequiredAnswer(question, answerMap[question.id], ctx);
    }
  });
}
