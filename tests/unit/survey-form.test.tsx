// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock('@/survey/components/turnstile-widget', () => ({
  TurnstileWidget: ({ onSuccess }: { onSuccess: (token: string) => void }) => (
    <button type="button" onClick={() => onSuccess('test_token')}>Verify</button>
  ),
}));

import { SurveyForm } from '@/survey/components/survey-form';
import { LanguageProvider } from '@/survey/i18n/use-translation';
import type { SurveyConfig } from '@/survey/lib/types';

function createMemoryStorage(): Storage {
  let store: Record<string, string> = {};
  return {
    get length() {
      return Object.keys(store).length;
    },
    clear() {
      store = {};
    },
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
    },
    key(index: number) {
      return Object.keys(store)[index] ?? null;
    },
    removeItem(key: string) {
      delete store[key];
    },
    setItem(key: string, value: string) {
      store[key] = String(value);
    },
  };
}

const config: SurveyConfig = {
  token: 'sample-survey',
  title: 'Sample Survey',
  description: '',
  defaultLanguage: 'en',
  active: true,
  expiresAt: null,
  respondent: { collectName: true, collectEmail: true, collectCompany: false },
  questions: [],
};

const conditionalConfig: SurveyConfig = {
  token: 'conditional-survey',
  title: 'Conditional Survey',
  description: 'Testing conditional steps',
  defaultLanguage: 'en',
  active: true,
  expiresAt: null,
  respondent: { collectName: false, collectEmail: false, collectCompany: false },
  questions: [
    {
      id: 'project_type',
      type: 'multi_choice',
      label: { tr: 'Proje türü', en: 'Project type' },
      helperText: { tr: 'Birden fazla seçin', en: 'Select all that apply' },
      required: true,
      options: [
        { id: 'website', label: { tr: 'Web sitesi', en: 'Website' } },
        { id: 'application', label: { tr: 'Uygulama', en: 'Application' } },
      ],
    },
    {
      id: 'project_status',
      type: 'single_choice',
      label: { tr: 'Proje durumu', en: 'Project status' },
      required: true,
      options: [
        { id: 'new', label: { tr: 'Yeni', en: 'Starting from scratch' } },
        { id: 'existing', label: { tr: 'Mevcut', en: 'Updating an existing site' } },
      ],
    },
    {
      id: 'existing_details',
      type: 'long_text',
      label: { tr: 'Mevcut detaylar', en: 'Existing site details' },
      helperText: { tr: 'Adres paylaşın', en: 'Share the current website link' },
      placeholder: { tr: 'Örn: ornek.com', en: 'e.g. example.com' },
      required: false,
      showIf: { questionId: 'project_status', equals: 'existing' },
    },
    {
      id: 'app_workflow',
      type: 'short_text',
      label: { tr: 'Uygulama akışı', en: 'Application workflow' },
      helperText: { tr: 'Ana akışı yazın', en: 'Describe the main user flow' },
      placeholder: { tr: 'Örn: Müşteri paneli', en: 'e.g. Client portal' },
      required: false,
      showIf: { questionId: 'project_type', includes: 'application' },
    },
    {
      id: 'satisfaction',
      type: 'rating',
      label: { tr: 'Puanınız', en: 'Rate the experience' },
      helperText: { tr: '1 ile 5 arasında seçin', en: 'Pick a score from 1 to 5' },
      min: 1,
      max: 5,
      minLabel: { tr: 'Kötü', en: 'Needs work' },
      maxLabel: { tr: 'Harika', en: 'Excellent' },
      required: true,
    },
  ],
};

describe('SurveyForm', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    const storage = createMemoryStorage();
    vi.stubGlobal('localStorage', storage);
    Object.defineProperty(window, 'localStorage', {
      value: storage,
      writable: true,
      configurable: true,
    });
    localStorage.clear();
    mocks.push.mockReset();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, redirect: '/thank-you' }),
    }));
  });

  it('submits the selected interface language with the form payload', async () => {
    const user = userEvent.setup();

    render(
      <LanguageProvider defaultLanguage="en">
        <SurveyForm config={config} />
      </LanguageProvider>
    );

    await user.type(screen.getByLabelText(/full name/i), 'Alex Smith');
    await user.type(screen.getByLabelText(/email address/i), 'alex@example.com');
    await user.click(screen.getByRole('button', { name: 'Verify' }));
    await user.click(screen.getByRole('button', { name: /submit responses/i }));

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    const [, options] = vi.mocked(fetch).mock.calls[0];
    expect(JSON.parse(String(options?.body))).toMatchObject({
      surveySlug: 'sample-survey',
      language: 'en',
    });
  });

  it('skips hidden showIf questions and reveals them when equals and includes conditions match', async () => {
    const user = userEvent.setup();

    render(
      <LanguageProvider defaultLanguage="en">
        <SurveyForm config={conditionalConfig} />
      </LanguageProvider>
    );

    const progress = screen.getByRole('progressbar');
    expect(progress.getAttribute('aria-valuenow')).toBe('33');
    expect(screen.getByText('Step 1 of 3')).toBeTruthy();
    expect(screen.getByText('Select all that apply')).toBeTruthy();

    await user.click(screen.getByRole('checkbox', { name: 'Website' }));
    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(screen.getByText('Project status')).toBeTruthy();
    await user.click(screen.getByLabelText('Starting from scratch'));
    await user.click(screen.getByRole('button', { name: /next/i }));

    // Both conditional questions are skipped, landing directly on rating step
    expect(screen.getByText('Rate the experience')).toBeTruthy();
    expect(screen.getByText('Step 3 of 3')).toBeTruthy();

    // Go back to project_status and select existing -> reveals existing_details
    await user.click(screen.getByRole('button', { name: /back/i }));
    await user.click(screen.getByLabelText('Updating an existing site'));
    expect(screen.getByText('Step 2 of 4')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getByLabelText(/existing site details/i)).toBeTruthy();
    expect(screen.getByText('Share the current website link')).toBeTruthy();
    expect(screen.getByPlaceholderText('e.g. example.com')).toBeTruthy();

    // Go back to project_type and also check Application -> reveals app_workflow
    await user.click(screen.getByRole('button', { name: /back/i }));
    await user.click(screen.getByRole('button', { name: /back/i }));
    await user.click(screen.getByLabelText('Application'));
    expect(screen.getByText('Step 1 of 5')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /next/i }));
    await user.click(screen.getByRole('button', { name: /next/i }));
    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getByLabelText(/application workflow/i)).toBeTruthy();
    expect(screen.getByText('Describe the main user flow')).toBeTruthy();
    expect(screen.getByPlaceholderText('e.g. Client portal')).toBeTruthy();
  });

  it('strips stale answers of hidden conditional questions when submitting', async () => {
    const user = userEvent.setup();

    const stripConfig: SurveyConfig = {
      token: 'strip-survey',
      title: 'Strip Hidden Answers',
      description: '',
      defaultLanguage: 'en',
      active: true,
      expiresAt: null,
      respondent: { collectName: true, collectEmail: true, collectCompany: false },
      questions: [
        {
          id: 'project_status',
          type: 'single_choice',
          label: { tr: 'Durum', en: 'Project status' },
          required: true,
          options: [
            { id: 'new', label: { tr: 'Yeni', en: 'New' } },
            { id: 'existing', label: { tr: 'Mevcut', en: 'Existing' } },
          ],
        },
        {
          id: 'existing_details',
          type: 'short_text',
          label: { tr: 'Mevcut sistem', en: 'Existing system' },
          required: false,
          showIf: { questionId: 'project_status', equals: 'existing' },
        },
        {
          id: 'final_note',
          type: 'short_text',
          label: { tr: 'Son not', en: 'Final note' },
          required: false,
        },
      ],
    };

    render(
      <LanguageProvider defaultLanguage="en">
        <SurveyForm config={stripConfig} />
      </LanguageProvider>
    );

    await user.type(screen.getByLabelText(/full name/i), 'Alex Smith');
    await user.type(screen.getByLabelText(/email address/i), 'alex@example.com');
    await user.click(screen.getByRole('button', { name: /next/i }));

    await user.click(screen.getByLabelText('Existing'));
    await user.click(screen.getByRole('button', { name: /next/i }));

    await user.type(screen.getByLabelText(/existing system/i), 'Legacy WordPress');
    await user.click(screen.getByRole('button', { name: /back/i }));

    // Switch back to New, hiding existing_details
    await user.click(screen.getByLabelText('New'));
    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(screen.getByLabelText(/final note/i)).toBeTruthy();
    await user.type(screen.getByLabelText(/final note/i), 'Fresh start');
    await user.click(screen.getByRole('button', { name: 'Verify' }));
    await user.click(screen.getByRole('button', { name: /submit responses/i }));

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    const [, options] = vi.mocked(fetch).mock.calls[0];
    const payload = JSON.parse(String(options?.body));
    expect(payload.answers).toEqual({
      project_status: 'new',
      final_note: 'Fresh start',
    });
    expect(payload.answers).not.toHaveProperty('existing_details');
  });

  it('renders helperText, placeholder, minLabel, maxLabel, localized rating aria-label, and validation alerts', async () => {
    const user = userEvent.setup();

    const validationConfig: SurveyConfig = {
      token: 'validation-survey',
      title: 'Validation Survey',
      description: '',
      defaultLanguage: 'en',
      active: true,
      expiresAt: null,
      respondent: { collectName: false, collectEmail: false, collectCompany: false },
      questions: [
        {
          id: 'business_name',
          type: 'short_text',
          label: { tr: 'İşletme adı', en: 'Business name' },
          helperText: { tr: 'Marka adınız', en: 'Your working brand name' },
          placeholder: { tr: 'Örn: Kuzey', en: 'e.g. North Studio' },
          required: true,
        },
        {
          id: 'overall_score',
          type: 'rating',
          label: { tr: 'Genel puan', en: 'Overall score' },
          helperText: { tr: 'Puan verin', en: 'Choose a rating' },
          min: 1,
          max: 5,
          minLabel: { tr: 'Düşük', en: 'Not satisfied' },
          maxLabel: { tr: 'Yüksek', en: 'Very satisfied' },
          required: true,
        },
      ],
    };

    render(
      <LanguageProvider defaultLanguage="en">
        <SurveyForm config={validationConfig} />
      </LanguageProvider>
    );

    const shortInput = screen.getByLabelText(/business name/i);
    expect(screen.getByText('Your working brand name')).toBeTruthy();
    expect(screen.getByPlaceholderText('e.g. North Studio')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /next/i }));
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('This field is required.');
    expect(shortInput.getAttribute('aria-invalid')).toBe('true');

    await user.type(shortInput, 'North Studio');
    await user.click(screen.getByRole('button', { name: /next/i }));

    expect(screen.getByText('Choose a rating')).toBeTruthy();
    expect(screen.getByText('1 (Not satisfied)')).toBeTruthy();
    expect(screen.getByText('5 (Very satisfied)')).toBeTruthy();
    const rateThree = screen.getByRole('button', { name: 'Rate 3 out of 5' });
    await user.click(rateThree);
    expect(rateThree.getAttribute('aria-pressed')).toBe('true');
  });
});
