import { expect, test } from '@playwright/test';

test('accepts a valid project-completion survey in mock email mode', async ({ request }) => {
  const response = await request.post('/api/survey/submit', {
    data: {
      surveySlug: 'project-completion',
      turnstileToken: 'test_e2e_token',
      respondent: {
        name: 'Test Participant',
        email: 'participant@example.com',
        company: 'North Studio',
      },
      answers: {
        overall_satisfaction: 5,
        communication_and_process: 5,
        value_for_money: 4,
        recommendation_score: 5,
        best_part: 'Clear communication and fast mobile pages',
        improvement_note: 'No issues',
        testimonial_permission: 'with_name',
      },
      language: 'en',
    },
  });

  expect(response.status()).toBe(200);
  await expect(response.json()).resolves.toMatchObject({
    success: true,
    redirect: expect.stringContaining('/thank-you'),
  });
});

test('accepts a valid client-onboarding survey with conditional showIf branches in mock email mode', async ({ request }) => {
  const response = await request.post('/api/survey/submit', {
    data: {
      surveySlug: 'client-onboarding',
      turnstileToken: 'test_e2e_token',
      respondent: {
        name: 'Test Client',
        email: 'client@example.com',
      },
      answers: {
        business_name: 'Kuzey Studio',
        project_type: ['corporate_website', 'application'],
        project_goal: 'A fast website and client portal where customers track orders.',
        project_status: 'existing',
        existing_system_details: 'Currently on slow WordPress hosting at example.com.',
        app_workflow: 'Clients log in to view project status and download invoices.',
        practical_features: ['contact_whatsapp', 'google_speed'],
        design_and_content: 'Logo is ready, copy is in progress.',
        budget_range: '10000_20000',
        timeline: 'within_1_2_months',
        communication_channel: 'email',
      },
      language: 'tr',
    },
  });

  expect(response.status()).toBe(200);
  await expect(response.json()).resolves.toMatchObject({
    success: true,
    redirect: expect.stringContaining('/thank-you'),
  });
});

test('evaluates conditional showIf steps interactively on client-onboarding', async ({ page }) => {
  await page.goto('/client-onboarding');

  const progress = page.getByRole('progressbar');
  await expect(progress).toBeVisible();
  // 1 respondent step + 9 unconditional questions = 10 initial steps
  await expect(page.getByText('1 / 10')).toBeVisible();

  await page.getByLabel(/Adınız Soyadınız/i).fill('Efe Test');
  await page.getByLabel(/E-posta Adresiniz/i).fill('efe@example.com');
  await page.getByRole('button', { name: /İleri/i }).click();

  // Step 2: business_name with helperText and placeholder
  await expect(page.getByPlaceholder(/Kuzey Diş Kliniği/i)).toBeVisible();
  await page.getByLabel(/İşletmenizin veya markanızın adı nedir/i).fill('Kuzey Diş Kliniği');
  await page.getByRole('button', { name: /İleri/i }).click();

  // Step 3: project_type — select application -> adds app_workflow (11 steps)
  await page.getByLabel(/Özel web uygulaması veya müşteri portalı/i).check();
  await expect(page.getByText('3 / 11')).toBeVisible();
  await page.getByRole('button', { name: /İleri/i }).click();

  // Step 4: project_goal
  await page.getByLabel(/Bu çalışma ile neyi başarmak istiyorsunuz/i).fill('Randevu ve müşteri takibi.');
  await page.getByRole('button', { name: /İleri/i }).click();

  // Step 5: project_status — select existing -> adds existing_system_details (12 steps)
  await page.getByLabel(/Mevcut bir site veya sistem var/i).check();
  await expect(page.getByText('5 / 12')).toBeVisible();
  await page.getByRole('button', { name: /İleri/i }).click();

  // Step 6: conditional existing_system_details is shown
  await expect(page.getByLabel(/Mevcut siteniz veya sisteminiz hakkında bildiklerinizi/i)).toBeVisible();
  await page.getByRole('button', { name: /İleri/i }).click();

  // Step 7: conditional app_workflow is shown
  await expect(page.getByLabel(/Web uygulaması veya portal içinde kullanıcılar/i)).toBeVisible();
});
