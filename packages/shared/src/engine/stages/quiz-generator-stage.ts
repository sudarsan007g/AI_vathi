import { AIProvider } from '../../providers/ai-provider.interface';
import { Lesson } from '../../schemas/lesson';
import { Quiz, QuizSchema } from '../../schemas/quiz';

export interface QuizGenerationResult {
  isValid: boolean;
  quiz: Quiz;
  error?: string;
}

export async function runQuizGeneratorStage(
  provider: AIProvider,
  lesson: Lesson
): Promise<QuizGenerationResult> {
  const isTamil = lesson.language === 'ta';
  try {
    const rawQuiz = await provider.generateQuiz(lesson);
    const parsed = QuizSchema.safeParse(rawQuiz);
    if (!parsed.success) {
      // Fallback 1-question quiz if generated quiz was malformed
      return {
        isValid: false,
        quiz: {
          lessonId: lesson.id,
          questions: [
            {
              id: 'fallback-q1',
              question: isTamil
                ? `"${lesson.detectedConcept}" பாடத்தின் முக்கியக் கருத்து என்ன?`
                : `What is the key takeaway of ${lesson.detectedConcept}?`,
              options: isTamil
                ? [
                    lesson.bigIdea.summary,
                    'மேற்கண்ட எதுவுமில்லை',
                    'இந்தக் கருத்துக்குப் பயன்பாடு இல்லை',
                    'இது கற்பனை மாதிரி மட்டுமே',
                  ]
                : [
                    lesson.bigIdea.summary,
                    'None of the above',
                    'This concept has no valid application',
                    'The concept only applies to hypothetical models',
                  ],
              correctIndex: 0,
              explanation: lesson.bigIdea.summary,
              difficulty: 'easy',
              conceptTested: lesson.detectedConcept,
              relatedStepOrder: 1,
            },
          ],
        },
        error: parsed.error.message,
      };
    }

    return {
      isValid: true,
      quiz: parsed.data,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      isValid: false,
      quiz: {
        lessonId: lesson.id,
        questions: [
          {
            id: 'fallback-err-q1',
            question: isTamil
              ? `"${lesson.detectedConcept}" என்பதன் அடிப்படைக் கருத்து எது?`
              : `What is the core idea of ${lesson.detectedConcept}?`,
            options: isTamil
              ? [lesson.bigIdea.summary, 'விருப்பம் B', 'விருப்பம் C', 'விருப்பம் D']
              : [lesson.bigIdea.summary, 'Option B', 'Option C', 'Option D'],
            correctIndex: 0,
            explanation: lesson.bigIdea.summary,
            difficulty: 'easy',
            conceptTested: lesson.detectedConcept,
            relatedStepOrder: 1,
          },
        ],
      },
      error: msg,
    };
  }
}
