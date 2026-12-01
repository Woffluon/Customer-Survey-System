'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, ChevronLeft, ChevronRight, Send } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AnswerValue, SurveyConfig } from '../lib/types';
import { buildSurveySchema } from '../lib/survey-schema';
import { createSurveySubmitPayload } from '../lib/create-submit-payload';
import { getVisibleQuestions } from '../lib/visibility';
import { useTranslation } from '../i18n/use-translation';
import { TurnstileWidget } from './turnstile-widget';
import { ProgressBar } from './progress-bar';
import { ShortText } from './question-types/short-text';
import { LongText } from './question-types/long-text';
import { SingleChoice } from './question-types/single-choice';
import { MultiChoice } from './question-types/multi-choice';
import { RatingScale } from './question-types/rating-scale';
import { SmoothInput } from './smooth-input';

interface SurveyFormProps {
  config: SurveyConfig;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function SurveyForm({ config }: SurveyFormProps) {
  const { t, language } = useTranslation();
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  const schema = useMemo(() => buildSurveySchema(config), [config]);

  const hasRespondentFields =
    config.respondent.collectName ||
    config.respondent.collectEmail ||
    config.respondent.collectCompany;

  const questionStartIndex = hasRespondentFields ? 1 : 0;

  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [respondent, setRespondent] = useState<{ name?: string; email?: string; company?: string }>({});
  const [honeypot, setHoneypot] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const visibleQuestions = useMemo(
    () => getVisibleQuestions(config.questions, answers),
    [config.questions, answers]
  );

  const totalDisplaySteps = Math.max(
    visibleQuestions.length + (hasRespondentFields ? 1 : 0),
    1
  );
  const safeStep = Math.min(Math.max(currentStep, 0), totalDisplaySteps - 1);
  const isRespondentStep = hasRespondentFields && safeStep === 0;
  const currentQuestion = isRespondentStep
    ? null
    : visibleQuestions[safeStep - questionStartIndex] ?? null;
  const isLastStep = safeStep === totalDisplaySteps - 1;

  const getVisibleAnswers = (currentAnswers: Record<string, AnswerValue>) => {
    const visibleIds = new Set(
      getVisibleQuestions(config.questions, currentAnswers).map((q) => q.id)
    );
    const cleaned: Record<string, AnswerValue> = {};
    for (const [key, val] of Object.entries(currentAnswers)) {
      if (visibleIds.has(key)) {
        cleaned[key] = val;
      }
    }
    return cleaned;
  };

  const clearError = (key: string) =>
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

  const handleAnswerChange = (questionId: string, value: AnswerValue) => {
    const nextAnswers = { ...answers, [questionId]: value };
    const nextTotal = Math.max(
      getVisibleQuestions(config.questions, nextAnswers).length + (hasRespondentFields ? 1 : 0),
      1
    );
    setAnswers(nextAnswers);
    if (currentStep > nextTotal - 1) {
      setCurrentStep(nextTotal - 1);
    }
    clearError(questionId);
  };

  const handleRespondentChange = (field: 'name' | 'email' | 'company', value: string) => {
    setRespondent((prev) => ({ ...prev, [field]: value }));
    clearError('respondent_' + field);
  };

  const validateCurrentStep = (): boolean => {
    const dataToValidate: Record<string, AnswerValue> = getVisibleAnswers(answers);
    if (isRespondentStep) {
      if (config.respondent.collectName) dataToValidate['respondent_name'] = respondent.name || '';
      if (config.respondent.collectEmail) dataToValidate['respondent_email'] = respondent.email || '';
      if (config.respondent.collectCompany) dataToValidate['respondent_company'] = respondent.company || '';
    }
    const result = schema.safeParse(dataToValidate);
    if (!result.success) {
      const stepErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const path = issue.path[0] as string;
        if (
          (isRespondentStep && path.startsWith('respondent_')) ||
          (currentQuestion && path === currentQuestion.id)
        ) {
          stepErrors[path] =
            issue.message === 'required'
              ? t('form.required')
              : issue.message === 'invalid_email'
                ? t('errors.validation')
                : issue.message;
        }
      }
      if (Object.keys(stepErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...stepErrors }));
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setDirection(1);
      setCurrentStep(Math.min(safeStep + 1, totalDisplaySteps - 1));
    }
  };

  const handlePrevious = () => {
    setDirection(-1);
    setCurrentStep(Math.max(safeStep - 1, 0));
  };

  const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== 'Enter') return;
    const target = e.target;
    if (
      target instanceof HTMLInputElement &&
      (target.type === 'text' || target.type === 'email') &&
      !isLastStep
    ) {
      e.preventDefault();
      handleNext();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError(null);

    const visibleAnswers = getVisibleAnswers(answers);
    const dataToValidate: Record<string, AnswerValue> = { ...visibleAnswers };
    if (config.respondent.collectName) dataToValidate['respondent_name'] = respondent.name || '';
    if (config.respondent.collectEmail) dataToValidate['respondent_email'] = respondent.email || '';
    if (config.respondent.collectCompany) dataToValidate['respondent_company'] = respondent.company || '';

    const validation = schema.safeParse(dataToValidate);
    if (!validation.success) {
      const formErrors: Record<string, string> = {};
      for (const issue of validation.error.issues) {
        const path = issue.path[0] as string;
        formErrors[path] =
          issue.message === 'required'
            ? t('form.required')
            : issue.message === 'invalid_email'
              ? t('errors.validation')
              : issue.message;
      }
      setErrors(formErrors);
      setGlobalError(t('errors.validation'));
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/survey/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          createSurveySubmitPayload({
            surveyToken: config.token,
            turnstileToken: turnstileToken || 'dummy_token',
            honeypot,
            respondent,
            answers: visibleAnswers,
            language,
          })
        ),
      });
      const responseData = await res.json();
      if (!res.ok || !responseData.success) {
        if (res.status === 429) setGlobalError(t('errors.rateLimited'));
        else if (res.status === 403) setGlobalError(t('errors.turnstile'));
        else if (responseData.fieldErrors) {
          setErrors(responseData.fieldErrors);
          setGlobalError(t('errors.validation'));
        } else {
          setGlobalError(t('errors.network'));
        }
        setIsSubmitting(false);
        return;
      }
      router.push(responseData.redirect || '/thank-you');
    } catch {
      setGlobalError(t('errors.network'));
      setIsSubmitting(false);
    }
  };

  const stepVariants = {
    enter: (dir: number) =>
      shouldReduceMotion
        ? { opacity: 0 }
        : { opacity: 0, transform: `translateX(${dir > 0 ? 10 : -10}px)` },
    center: {
      opacity: 1,
      ...(shouldReduceMotion ? {} : { transform: 'translateX(0px)' }),
      transition: {
        duration: shouldReduceMotion ? 0.12 : 0.18,
        ease: EASE_OUT,
      },
    },
    exit: (dir: number) => ({
      opacity: 0,
      ...(shouldReduceMotion ? {} : { transform: `translateX(${dir > 0 ? -10 : 10}px)` }),
      transition: {
        duration: shouldReduceMotion ? 0.12 : 0.11,
        ease: EASE_OUT,
      },
    }),
  };

  const stepKey = isRespondentStep
    ? 'respondent'
    : currentQuestion?.id ?? `step-${safeStep}`;

  return (
    <div className="w-full">
      {/* Survey title */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-foreground mb-2 leading-tight">
          {config.title}
        </h1>
        {config.description && (
          <p className="text-muted text-sm sm:text-base leading-relaxed max-w-xl">
            {config.description}
          </p>
        )}
      </div>

      {/* Progress Bar Component */}
      <ProgressBar currentStep={safeStep} totalSteps={totalDisplaySteps} />

      {/* Honeypot */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="website_hp_field">Website</label>
        <input
          id="website_hp_field"
          type="text"
          name="website_hp_field"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setHoneypot(e.target.value)}
        />
      </div>

      <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} noValidate>
        <div className="relative bg-surface border border-border rounded-[2px] p-4 sm:p-8 overflow-hidden">
          {globalError && (
            <div
              role="alert"
              aria-live="assertive"
              className="mb-6 px-4 py-3 rounded-[2px] border border-accent/40 bg-accent/5 text-accent text-[13px] font-mono"
            >
              {globalError}
            </div>
          )}

          {/* Animated step transitions */}
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.div
              key={stepKey}
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
            >
              {/* Respondent step */}
              {isRespondentStep && (
                <div className="space-y-5">
                  <p className="text-[13px] font-mono uppercase tracking-wider text-muted mb-4">
                    {t('respondent.title')}
                  </p>
                  {config.respondent.collectName && (
                    <div className="space-y-1.5">
                      <label htmlFor="respondent_name" className="block text-sm font-medium text-foreground">
                        {t('respondent.name')} <span className="text-accent" aria-hidden="true">*</span>
                      </label>
                      <SmoothInput
                        id="respondent_name"
                        type="text"
                        autoComplete="name"
                        enterKeyHint={isLastStep ? 'send' : 'next'}
                        value={respondent.name || ''}
                        onChange={(e) => handleRespondentChange('name', e.target.value)}
                        aria-invalid={Boolean(errors['respondent_name'])}
                        aria-describedby={errors['respondent_name'] ? 'error-respondent_name' : undefined}
                        className={errors['respondent_name'] ? 'border-accent focus-visible:border-accent' : undefined}
                      />
                      {errors['respondent_name'] && (
                        <p id="error-respondent_name" role="alert" className="text-[13px] text-accent font-mono mt-1">
                          {errors['respondent_name']}
                        </p>
                      )}
                    </div>
                  )}
                  {config.respondent.collectEmail && (
                    <div className="space-y-1.5">
                      <label htmlFor="respondent_email" className="block text-sm font-medium text-foreground">
                        {t('respondent.email')} <span className="text-accent" aria-hidden="true">*</span>
                      </label>
                      <SmoothInput
                        id="respondent_email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        enterKeyHint={isLastStep ? 'send' : 'next'}
                        value={respondent.email || ''}
                        onChange={(e) => handleRespondentChange('email', e.target.value)}
                        aria-invalid={Boolean(errors['respondent_email'])}
                        aria-describedby={errors['respondent_email'] ? 'error-respondent_email' : undefined}
                        className={errors['respondent_email'] ? 'border-accent focus-visible:border-accent' : undefined}
                      />
                      {errors['respondent_email'] && (
                        <p id="error-respondent_email" role="alert" className="text-[13px] text-accent font-mono mt-1">
                          {errors['respondent_email']}
                        </p>
                      )}
                    </div>
                  )}
                  {config.respondent.collectCompany && (
                    <div className="space-y-1.5">
                      <label htmlFor="respondent_company" className="block text-sm font-medium text-foreground">
                        {t('respondent.company')}
                      </label>
                      <SmoothInput
                        id="respondent_company"
                        type="text"
                        autoComplete="organization"
                        enterKeyHint={isLastStep ? 'send' : 'next'}
                        value={respondent.company || ''}
                        onChange={(e) => handleRespondentChange('company', e.target.value)}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Question step */}
              {currentQuestion && (() => {
                const error = errors[currentQuestion.id] || null;
                const value = answers[currentQuestion.id];
                switch (currentQuestion.type) {
                  case 'short_text':
                    return (
                      <ShortText
                        question={currentQuestion}
                        value={typeof value === 'string' ? value : ''}
                        onChange={(v) => handleAnswerChange(currentQuestion.id, v)}
                        error={error}
                        language={language}
                        enterKeyHint={isLastStep ? 'send' : 'next'}
                      />
                    );
                  case 'long_text':
                    return (
                      <LongText
                        question={currentQuestion}
                        value={typeof value === 'string' ? value : ''}
                        onChange={(v) => handleAnswerChange(currentQuestion.id, v)}
                        error={error}
                        language={language}
                      />
                    );
                  case 'single_choice':
                    return (
                      <SingleChoice
                        question={currentQuestion}
                        value={typeof value === 'string' ? value : ''}
                        onChange={(v) => handleAnswerChange(currentQuestion.id, v)}
                        error={error}
                        language={language}
                      />
                    );
                  case 'multi_choice':
                    return (
                      <MultiChoice
                        question={currentQuestion}
                        value={Array.isArray(value) ? value : []}
                        onChange={(v) => handleAnswerChange(currentQuestion.id, v)}
                        error={error}
                        language={language}
                      />
                    );
                  case 'rating':
                    return (
                      <RatingScale
                        question={currentQuestion}
                        value={typeof value === 'number' ? value : null}
                        onChange={(v) => handleAnswerChange(currentQuestion.id, v)}
                        error={error}
                        language={language}
                      />
                    );
                }
              })()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6">
          {safeStep > 0 ? (
            <button
              type="button"
              onClick={handlePrevious}
              disabled={isSubmitting}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-[2px] text-foreground/70 transition-[color,transform] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:hover:text-foreground active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="w-4 h-4" />
              {t('form.previous')}
            </button>
          ) : (
            <div />
          )}

          {isLastStep ? (
            <button
              type="submit"
              disabled={isSubmitting || !turnstileToken}
              className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 bg-foreground text-background text-sm font-medium rounded-[2px] transition-[transform,opacity,background-color] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:hover:opacity-90 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t('form.submitting')}
                </>
              ) : (
                <>
                  {t('form.submit')}
                  <Send className="w-4 h-4" />
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-6 py-2.5 bg-foreground text-background text-sm font-medium rounded-[2px] transition-[transform,opacity,background-color] duration-[160ms] ease-[cubic-bezier(0.22,1,0.36,1)] pointer-fine:hover:opacity-90 active:scale-[0.97]"
            >
              {t('form.next')}
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>

      {/* Render TurnstileWidget outside the form to prevent auto-submission triggers */}
      {isLastStep && (
        <div className="mt-6 flex justify-center">
          <TurnstileWidget
            onSuccess={(token) => setTurnstileToken(token)}
            onExpire={() => setTurnstileToken(null)}
            onError={() => setTurnstileToken(null)}
          />
        </div>
      )}
    </div>
  );
}
