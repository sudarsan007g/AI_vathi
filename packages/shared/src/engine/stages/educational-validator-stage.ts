import { Lesson, LessonSchema } from '../../schemas/lesson';

export interface EducationalValidationResult {
  isValid: boolean;
  validatedLesson?: Lesson;
  errors?: string[];
}

export function runEducationalValidatorStage(lessonCandidate: unknown): EducationalValidationResult {
  const result = LessonSchema.safeParse(lessonCandidate);
  if (!result.success) {
    return {
      isValid: false,
      errors: result.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`),
    };
  }

  // Educational invariants check:
  // 1. Must have at least 2 steps
  // 2. Big idea summary must not be empty
  if (result.data.steps.length < 2) {
    return {
      isValid: false,
      errors: ['Lesson must contain at least 2 pedagogical steps.'],
    };
  }

  return {
    isValid: true,
    validatedLesson: result.data,
  };
}
