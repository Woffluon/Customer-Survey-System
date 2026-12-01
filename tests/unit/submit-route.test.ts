import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import onboardingJson from '@/survey/data/surveys/client-onboarding.json';
import completionJson from '@/survey/data/surveys/project-completion.json';
import { surveyConfigSchema } from '@/survey/lib/survey-config-schema';
import { getVisibleQuestions, isQuestionVisible } from '@/survey/lib/visibility';
import type { Question, SurveyConfig } from '@/survey/lib/types';

const mocks = vi.hoisted(() => ({
  verifyTurnstile: vi.fn(),
  checkRateLimit: vi.fn(),
  setRateLimitCookie: vi.fn(),
  getSurvey: vi.fn(),
  buildSurveySchema: vi.fn(),
  sendSurveyEmails: vi.fn(),
}));

vi.mock('@/survey/lib/verify-turnstile', () => ({ verifyTurnstile: mocks.verifyTurnstile }));
vi.mock('@/survey/lib/rate-limit', () => ({
  checkRateLimit: mocks.checkRateLimit,
  setRateLimitCookie: mocks.setRateLimitCookie,
}));
vi.mock('@/survey/lib/get-survey', () => ({ getSurvey: mocks.getSurvey }));
vi.mock('@/survey/lib/survey-schema', () => ({ buildSurveySchema: mocks.buildSurveySchema }));
vi.mock('@/survey/lib/send-notification-email', () => ({ sendSurveyEmails: mocks.sendSurveyEmails }));

import { POST } from '@/app/api/survey/submit/route';

const survey = {
  token: 'sample-survey',
  title: 'Sample Survey',
  description: '',
  defaultLanguage: 'en' as const,
  active: true,
  expiresAt: null,
  respondent: { collectName: true, collectEmail: true, collectCompany: false },
  questions: [],
};

function request(body: Record<string, unknown>) {
  return new NextRequest('http://localhost/api/survey/submit', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('POST /api/survey/submit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    survey.respondent.collectCompany = false;
    mocks.verifyTurnstile.mockResolvedValue({ success: true, errorCodes: [] });
    mocks.checkRateLimit.mockReturnValue({ limited: false });
    mocks.getSurvey.mockResolvedValue(survey);
    mocks.buildSurveySchema.mockReturnValue({
      safeParse: vi.fn(() => ({
        success: true,
        data: {
          respondent_name: 'Alex Smith',
          respondent_email: 'normalized@example.com',
        },
      })),
    });
    mocks.sendSurveyEmails.mockResolvedValue({ success: true });
  });

  it('uses the normalized address and survey default locale when the request locale is invalid', async () => {
    const response = await POST(request({
      surveySlug: 'sample-survey',
      turnstileToken: 'test_token',
      respondent: { name: 'Alex Smith', email: ' raw@example.com ' },
      answers: {},
      language: 'de',
    }));

    expect(response.status).toBe(200);
    expect(mocks.sendSurveyEmails).toHaveBeenCalledWith(expect.objectContaining({
      recipientEmail: 'normalized@example.com',
      language: 'en',
    }));
    expect(mocks.setRateLimitCookie).toHaveBeenCalledTimes(1);
  });

  it('does not mark the submission complete when either email fails', async () => {
    mocks.sendSurveyEmails.mockResolvedValue({ success: false, error: 'email_failed' });

    const response = await POST(request({
      surveySlug: 'sample-survey',
      turnstileToken: 'test_token',
      respondent: { name: 'Alex Smith', email: 'alex@example.com' },
      answers: {},
      language: 'tr',
    }));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ success: false, error: 'email_failed' });
    expect(mocks.setRateLimitCookie).not.toHaveBeenCalled();
  });

  it('returns validation errors before sending either email', async () => {
    mocks.buildSurveySchema.mockReturnValue({
      safeParse: vi.fn(() => ({
        success: false,
        error: { issues: [{ path: ['respondent_email'], message: 'invalid_email' }] },
      })),
    });

    const response = await POST(request({
      surveySlug: 'sample-survey',
      turnstileToken: 'test_token',
      respondent: { name: 'Alex Smith', email: 'not-an-email' },
      answers: {},
    }));

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({
      error: 'validation_failed',
      fieldErrors: { respondent_email: 'invalid_email' },
    });
    expect(mocks.sendSurveyEmails).not.toHaveBeenCalled();
  });

  it('fails safely if a survey that collects no email reaches dispatch', async () => {
    mocks.buildSurveySchema.mockReturnValue({
      safeParse: vi.fn(() => ({ success: true, data: { respondent_name: 'Alex Smith' } })),
    });

    const response = await POST(request({
      surveySlug: 'sample-survey',
      turnstileToken: 'test_token',
      respondent: { name: 'Alex Smith' },
      answers: {},
    }));

    expect(response.status).toBe(500);
    expect(mocks.sendSurveyEmails).not.toHaveBeenCalled();
  });

  it('stops requests that fail Turnstile verification', async () => {
    mocks.verifyTurnstile.mockResolvedValue({ success: false, errorCodes: ['invalid-input-response'] });

    const response = await POST(request({ surveySlug: 'sample-survey' }));

    expect(response.status).toBe(403);
    expect(mocks.getSurvey).not.toHaveBeenCalled();
  });

  it('returns a silent success for honeypot submissions', async () => {
    const response = await POST(request({
      surveySlug: 'sample-survey',
      turnstileToken: 'test_token',
      honeypot: 'https://spam.example',
    }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true, redirect: '/thank-you' });
    expect(mocks.sendSurveyEmails).not.toHaveBeenCalled();
  });
});

describe('surveyConfigSchema and production survey JSONs', () => {
  it('validates client-onboarding.json with 11 questions and conditional branches', () => {
    const parsed = surveyConfigSchema.safeParse(onboardingJson);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.questions).toHaveLength(11);
    const budget = parsed.data.questions.find((q) => q.id === 'budget_range');
    expect(budget?.type).toBe('single_choice');
    if (budget?.type === 'single_choice') {
      expect(budget.options).toHaveLength(5);
    }
  });

  it('validates project-completion.json with 7 questions and consistent 1-5 rating scales', () => {
    const parsed = surveyConfigSchema.safeParse(completionJson);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.questions).toHaveLength(7);
    const ratings = parsed.data.questions.filter((q) => q.type === 'rating');
    expect(ratings).toHaveLength(4);
    for (const rating of ratings) {
      expect(rating.min).toBe(1);
      expect(rating.max).toBe(5);
      expect(rating.minLabel?.tr).toBeTruthy();
      expect(rating.maxLabel?.en).toBeTruthy();
    }
  });

  it('rejects a showIf object that omits equals, notEquals, and includes', () => {
    const invalid = {
      ...completionJson,
      questions: [
        {
          id: 'follow_up',
          type: 'short_text',
          label: { tr: 'Detay', en: 'Details' },
          required: false,
          showIf: { questionId: 'overall_satisfaction' },
        },
      ],
    };
    const parsed = surveyConfigSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
  });
});

describe('visibility helpers and buildSurveySchema conditional validation', () => {
  const conditionalQuestions: Question[] = [
    {
      id: 'status',
      type: 'single_choice',
      label: { tr: 'Durum', en: 'Status' },
      required: true,
      options: [
        { id: 'new', label: { tr: 'Yeni', en: 'New' } },
        { id: 'existing', label: { tr: 'Mevcut', en: 'Existing' } },
      ],
    },
    {
      id: 'existing_note',
      type: 'short_text',
      label: { tr: 'Mevcut detay', en: 'Existing detail' },
      required: true,
      showIf: { questionId: 'status', equals: 'existing' },
    },
    {
      id: 'not_new_rating',
      type: 'rating',
      label: { tr: 'Puan', en: 'Score' },
      required: true,
      min: 1,
      max: 5,
      showIf: { questionId: 'status', notEquals: 'new' },
    },
    {
      id: 'features',
      type: 'multi_choice',
      label: { tr: 'Özellikler', en: 'Features' },
      required: true,
      options: [
        { id: 'app', label: { tr: 'Uygulama', en: 'App' } },
        { id: 'site', label: { tr: 'Site', en: 'Site' } },
      ],
    },
    {
      id: 'app_detail',
      type: 'long_text',
      label: { tr: 'Uygulama akışı', en: 'App workflow' },
      required: true,
      showIf: { questionId: 'features', includes: 'app' },
    },
  ];

  it('evaluates equals, notEquals, and includes conditions', () => {
    expect(getVisibleQuestions(conditionalQuestions, { status: 'new', features: ['site'] }).map((q) => q.id)).toEqual([
      'status',
      'features',
    ]);

    expect(getVisibleQuestions(conditionalQuestions, { status: 'existing', features: ['app'] }).map((q) => q.id)).toEqual([
      'status',
      'existing_note',
      'not_new_rating',
      'features',
      'app_detail',
    ]);

    expect(isQuestionVisible(conditionalQuestions[2], {})).toBe(false);
  });

  it('skips required validation when a conditional question is hidden and enforces it when visible', async () => {
    const { buildSurveySchema: actualBuildSurveySchema } = await vi.importActual<
      typeof import('@/survey/lib/survey-schema')
    >('@/survey/lib/survey-schema');

    const conditionalSurvey: SurveyConfig = {
      ...survey,
      questions: conditionalQuestions,
    };
    const schema = actualBuildSurveySchema(conditionalSurvey);

    const hiddenPass = schema.safeParse({
      respondent_name: 'Ayşe Yılmaz',
      respondent_email: 'ayse@example.com',
      status: 'new',
      features: ['site'],
    });
    expect(hiddenPass.success).toBe(true);

    const visibleFail = schema.safeParse({
      respondent_name: 'Ayşe Yılmaz',
      respondent_email: 'ayse@example.com',
      status: 'existing',
      features: ['app'],
    });
    expect(visibleFail.success).toBe(false);
    if (!visibleFail.success) {
      const issueMap = Object.fromEntries(
        visibleFail.error.issues.map((issue) => [issue.path[0], issue.message])
      );
      expect(issueMap).toMatchObject({
        existing_note: 'required',
        not_new_rating: 'required',
        app_detail: 'required',
      });
    }

    const visiblePass = schema.safeParse({
      respondent_name: 'Ayşe Yılmaz',
      respondent_email: 'ayse@example.com',
      status: 'existing',
      existing_note: 'WordPress',
      not_new_rating: 4,
      features: ['app'],
      app_detail: 'Customer sign-in flow',
    });
    expect(visiblePass.success).toBe(true);
  });
});
