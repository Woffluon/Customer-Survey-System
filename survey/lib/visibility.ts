import type { AnswerValue, Question } from './types';

/**
 * Evaluates whether a question should be shown given the current answer map.
 */
export function isQuestionVisible(
  question: Question,
  answers: Record<string, AnswerValue>
): boolean {
  const { showIf } = question;
  if (!showIf) {
    return true;
  }

  const target = answers[showIf.questionId];

  if (showIf.equals !== undefined) {
    if (Array.isArray(target) || target === undefined || String(target) !== showIf.equals) {
      return false;
    }
  }

  if (showIf.notEquals !== undefined) {
    if (
      Array.isArray(target) ||
      target === undefined ||
      target === '' ||
      String(target) === showIf.notEquals
    ) {
      return false;
    }
  }

  if (showIf.includes !== undefined) {
    if (!Array.isArray(target) || !target.includes(showIf.includes)) {
      return false;
    }
  }

  return true;
}

/**
 * Filters a survey's questions down to those visible for the current answers.
 */
export function getVisibleQuestions(
  questions: Question[],
  answers: Record<string, AnswerValue>
): Question[] {
  return questions.filter((question) => isQuestionVisible(question, answers));
}
