import { describe, expect, it } from 'vitest';
import onboardingJson from '@/survey/data/surveys/client-onboarding.json';
import completionJson from '@/survey/data/surveys/project-completion.json';
import {
  buildSurveyResponseExport,
  createSurveyResponseAttachment,
} from '@/survey/lib/survey-response-export';
import type { SurveyConfig } from '@/survey/lib/types';

const survey: SurveyConfig = {
  token: 'client/onboarding',
  title: 'Müşteri Başlangıç Anketi',
  description: '',
  defaultLanguage: 'tr',
  active: true,
  expiresAt: null,
  respondent: { collectName: true, collectEmail: true, collectCompany: true },
  questions: [
    {
      id: 'project_name',
      type: 'short_text',
      label: { tr: 'Proje adı', en: 'Project name' },
      required: true,
    },
    {
      id: 'priority',
      type: 'single_choice',
      label: { tr: 'Öncelik', en: 'Priority' },
      required: true,
      options: [
        { id: 'urgent', label: { tr: 'Acil', en: 'Urgent' } },
        { id: 'normal', label: { tr: 'Normal', en: 'Normal' } },
      ],
    },
    {
      id: 'services',
      type: 'multi_choice',
      label: { tr: 'Hizmetler', en: 'Services' },
      required: false,
      options: [
        { id: 'web', label: { tr: 'Web sitesi', en: 'Website' } },
        { id: 'brand', label: { tr: 'Marka kimliği', en: 'Brand identity' } },
      ],
    },
    {
      id: 'score',
      type: 'rating',
      label: { tr: 'Hazırlık puanı', en: 'Readiness score' },
      required: true,
      min: 1,
      max: 5,
    },
    {
      id: 'notes',
      type: 'long_text',
      label: { tr: 'Notlar', en: 'Notes' },
      required: false,
    },
  ],
};

const submittedAt = new Date('2026-08-27T11:30:00.000Z');
const respondent = {
  name: 'Ayşe Yılmaz',
  email: 'ayse@example.com',
  company: 'Örnek A.Ş.',
};
const answers = {
  project_name: 'Nova',
  priority: 'urgent',
  services: ['web', 'brand'],
  score: 4,
};

describe('survey response export', () => {
  it('builds a Turkish export with raw option identifiers and localized display values', () => {
    const exported = buildSurveyResponseExport({
      surveyConfig: survey,
      answers,
      respondent,
      language: 'tr',
      submittedAt,
    });

    expect(exported).toEqual({
      format: 'survey-response/v1',
      survey: {
        token: 'client/onboarding',
        title: 'Müşteri Başlangıç Anketi',
        language: 'tr',
      },
      submittedAt: '2026-08-27T11:30:00.000Z',
      respondent,
      answers: [
        {
          questionId: 'project_name',
          question: 'Proje adı',
          type: 'short_text',
          value: 'Nova',
          displayValue: 'Nova',
        },
        {
          questionId: 'priority',
          question: 'Öncelik',
          type: 'single_choice',
          value: 'urgent',
          displayValue: 'Acil',
        },
        {
          questionId: 'services',
          question: 'Hizmetler',
          type: 'multi_choice',
          value: ['web', 'brand'],
          displayValue: ['Web sitesi', 'Marka kimliği'],
        },
        {
          questionId: 'score',
          question: 'Hazırlık puanı',
          type: 'rating',
          value: 4,
          displayValue: 4,
        },
        {
          questionId: 'notes',
          question: 'Notlar',
          type: 'long_text',
          value: null,
          displayValue: null,
        },
      ],
    });
    expect(JSON.stringify(exported)).not.toContain('127.0.0.1');
  });

  it('uses English question and option labels and serializes a safe attachment', () => {
    const attachment = createSurveyResponseAttachment({
      surveyConfig: survey,
      answers,
      respondent,
      language: 'en',
      submittedAt,
    });

    expect(attachment.filename).toBe('client_onboarding-response-2026-08-27T11-30-00-000Z.json');
    expect(attachment.contentType).toBe('application/json; charset=utf-8');
    expect(Buffer.isBuffer(attachment.content)).toBe(true);

    const exported = JSON.parse(attachment.content.toString('utf8'));
    expect(exported.survey.language).toBe('en');
    expect(exported.answers).toEqual(expect.arrayContaining([
      expect.objectContaining({ question: 'Priority', value: 'urgent', displayValue: 'Urgent' }),
      expect.objectContaining({ question: 'Services', value: ['web', 'brand'], displayValue: ['Website', 'Brand identity'] }),
    ]));
    expect(JSON.stringify(exported)).not.toContain('127.0.0.1');
  });

  it('omits showIf-hidden questions from client-onboarding export and includes active branches', () => {
    const onboarding = onboardingJson as SurveyConfig;

    const newSiteExport = buildSurveyResponseExport({
      surveyConfig: onboarding,
      answers: {
        business_name: 'Kuzey Fırın',
        project_type: ['corporate_website'],
        project_goal: 'Ürünleri sergilemek',
        project_status: 'new',
        existing_system_details: 'stale note that should not export',
        practical_features: ['contact_whatsapp'],
        budget_range: '10000_20000',
        timeline: 'within_1_2_months',
        communication_channel: 'whatsapp_phone',
      },
      respondent,
      language: 'tr',
      submittedAt,
    });

    expect(newSiteExport.format).toBe('survey-response/v1');
    expect(newSiteExport.answers.map((item) => item.questionId)).not.toContain('existing_system_details');
    expect(newSiteExport.answers.map((item) => item.questionId)).not.toContain('app_workflow');
    expect(newSiteExport.answers).toHaveLength(9);
    expect(newSiteExport.answers.find((item) => item.questionId === 'design_and_content')).toMatchObject({
      value: null,
      displayValue: null,
    });

    const appExport = buildSurveyResponseExport({
      surveyConfig: onboarding,
      answers: {
        business_name: 'Kuzey Klinik',
        project_type: ['application'],
        project_goal: 'Hasta portalı',
        project_status: 'existing',
        existing_system_details: 'ornek.com WordPress',
        app_workflow: 'Hasta randevu takibi',
        practical_features: ['member_login'],
        budget_range: '20000_35000',
        timeline: 'flexible',
        communication_channel: 'email',
      },
      respondent,
      language: 'en',
      submittedAt,
    });

    expect(appExport.answers).toHaveLength(11);
    expect(appExport.answers.find((item) => item.questionId === 'app_workflow')?.value).toBe('Hasta randevu takibi');
  });

  it('exports project-completion responses cleanly under survey-response/v1', () => {
    const completion = completionJson as SurveyConfig;

    const exported = buildSurveyResponseExport({
      surveyConfig: completion,
      answers: {
        overall_satisfaction: 5,
        communication_and_process: 5,
        value_for_money: 4,
        recommendation_score: 5,
        testimonial_permission: 'with_name',
      },
      respondent,
      language: 'tr',
      submittedAt,
    });

    expect(exported.format).toBe('survey-response/v1');
    expect(exported.answers).toHaveLength(7);
    expect(exported.answers.find((item) => item.questionId === 'testimonial_permission')).toMatchObject({
      value: 'with_name',
      displayValue: 'Evet, adım ve işletmemle birlikte paylaşılabilir',
    });
  });
});
