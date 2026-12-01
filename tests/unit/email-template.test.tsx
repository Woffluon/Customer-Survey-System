import { render } from '@react-email/components';
import { describe, expect, it } from 'vitest';
import onboardingJson from '@/survey/data/surveys/client-onboarding.json';
import completionJson from '@/survey/data/surveys/project-completion.json';
import { SurveyEmailTemplate } from '@/survey/lib/email-template';
import type { SurveyConfig } from '@/survey/lib/types';

const survey: SurveyConfig = {
  token: 'sample-survey',
  title: 'Sample Survey',
  description: '',
  defaultLanguage: 'tr',
  active: true,
  expiresAt: null,
  respondent: { collectName: true, collectEmail: true, collectCompany: false },
  questions: [],
};

describe('SurveyEmailTemplate', () => {
  it('notes that a JSON export is attached using the Mimari EA Vermilion accent color', async () => {
    const html = await render(SurveyEmailTemplate({
      surveyConfig: survey,
      answers: {},
      respondent: { name: 'Ayşe Yılmaz' },
      submittedAt: '27 Ağustos 2026 14:30',
      ipAddress: '127.0.0.1',
    }));

    expect(html).toContain('JSON dışa aktarma dosyası e-postaya eklenmiştir');
    expect(html).toContain('#c73b1c');
  });

  it('omits showIf-hidden questions and renumbers visible questions sequentially', async () => {
    const onboarding = onboardingJson as SurveyConfig;
    const html = await render(SurveyEmailTemplate({
      surveyConfig: onboarding,
      answers: {
        business_name: 'Kuzey Diş Kliniği',
        project_type: ['corporate_website'],
        project_goal: 'Online randevu talebi toplamak',
        project_status: 'new',
        existing_system_details: 'stale note that should stay hidden',
        practical_features: ['contact_whatsapp'],
        budget_range: '10000_20000',
        timeline: 'within_1_2_months',
        communication_channel: 'whatsapp_phone',
      },
      respondent: { name: 'Ayşe Yılmaz', email: 'ayse@example.com' },
      submittedAt: '27 Ağustos 2026 14:30',
      ipAddress: '127.0.0.1',
    }));

    expect(html).toContain('Kuzey Diş Kliniği');
    expect(html).toMatch(/Soru\s*(?:<!--\s*-->)?\s*9/);
    expect(html).not.toMatch(/Soru\s*(?:<!--\s*-->)?\s*10/);
    expect(html).not.toContain('Mevcut siteniz veya sisteminiz hakkında');
    expect(html).not.toContain('Web uygulaması veya portal içinde');
    expect(html).not.toContain('stale note that should stay hidden');
  });

  it('renders project-completion responses cleanly with optional blanks as dashes', async () => {
    const completion = completionJson as SurveyConfig;
    const html = await render(SurveyEmailTemplate({
      surveyConfig: completion,
      answers: {
        overall_satisfaction: 5,
        communication_and_process: 5,
        value_for_money: 4,
        recommendation_score: 5,
        testimonial_permission: 'anonymous',
      },
      respondent: { name: 'Ayşe Yılmaz', email: 'ayse@example.com' },
      submittedAt: '27 Ağustos 2026 14:30',
      ipAddress: '127.0.0.1',
    }));

    expect(html).toContain('Evet, ancak isim olmadan sektör bilgisiyle paylaşılabilir');
    expect(html).toMatch(/Soru\s*(?:<!--\s*-->)?\s*7/);
  });
});
