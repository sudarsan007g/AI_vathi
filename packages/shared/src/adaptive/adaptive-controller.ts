import { AIProvider } from '../providers/ai-provider.interface';
import { MockAIProvider } from '../providers/mock-ai-provider';
import { Lesson } from '../schemas/lesson';
import {
  AdaptiveExplanationSession,
  AdaptiveMode,
  AdaptedStep,
} from '../schemas/adaptive';

export const ADAPTIVE_MODE_PROGRESSION: AdaptiveMode[] = [
  'standard',
  'simplified',
  'analogy_focused',
  'visual_focused',
  'worked_example_focused',
  'prerequisite',
];

export class AdaptiveController {
  private provider: AIProvider;

  constructor(provider?: AIProvider) {
    this.provider = provider || new MockAIProvider();
  }

  /**
   * Initializes a new adaptive explanation session for an active lesson
   */
  initSession(lesson: Lesson, activeStepOrder: number = 1): AdaptiveExplanationSession {
    return {
      lessonId: lesson.id,
      activeStepOrder,
      currentMode: 'standard',
      history: [
        {
          mode: 'standard',
          timestamp: Date.now(),
          stepOrder: activeStepOrder,
        },
      ],
      preservedContext: {
        detectedSubject: lesson.detectedSubject,
        detectedTopic: lesson.detectedTopic,
        detectedConcept: lesson.detectedConcept,
        classLevel: lesson.classLevel,
        board: lesson.board,
        language: lesson.language,
      },
      adaptedSteps: {},
    };
  }

  /**
   * Calculates the next recommended explanation mode in the pedagogical progression
   */
  getNextMode(currentMode: AdaptiveMode): AdaptiveMode {
    const currentIndex = ADAPTIVE_MODE_PROGRESSION.indexOf(currentMode);
    if (currentIndex >= 0 && currentIndex < ADAPTIVE_MODE_PROGRESSION.length - 1) {
      return ADAPTIVE_MODE_PROGRESSION[currentIndex + 1];
    }
    return 'simplified';
  }

  /**
   * Adapts a specific step's explanation without altering the rest of the lesson
   */
  async adaptStep(
    session: AdaptiveExplanationSession,
    lesson: Lesson,
    stepOrder: number,
    targetMode?: AdaptiveMode,
    studentDoubt?: string
  ): Promise<{ session: AdaptiveExplanationSession; adaptedStep: AdaptedStep }> {
    const nextMode = targetMode || this.getNextMode(session.currentMode);

    // Call provider to generate adapted step content for the concept
    const adaptedContent = await this.provider.generateAdaptiveStep({
      lesson,
      stepOrder,
      targetMode: nextMode,
      studentDoubt,
    });

    const adaptedStep: AdaptedStep = {
      stepOrder,
      mode: nextMode,
      explanation: adaptedContent.explanation,
      supplementaryBlock: adaptedContent.supplementaryBlock,
    };

    // Update session while preserving immutable lesson context
    const updatedSession: AdaptiveExplanationSession = {
      ...session,
      activeStepOrder: stepOrder,
      currentMode: nextMode,
      history: [
        ...session.history,
        {
          mode: nextMode,
          timestamp: Date.now(),
          stepOrder,
          studentDoubt,
        },
      ],
      adaptedSteps: {
        ...session.adaptedSteps,
        [stepOrder]: adaptedStep,
      },
    };

    return { session: updatedSession, adaptedStep };
  }

  /**
   * Reverts a step back to its standard original explanation
   */
  resetStep(session: AdaptiveExplanationSession, stepOrder: number): AdaptiveExplanationSession {
    const newAdaptedSteps = { ...session.adaptedSteps };
    delete newAdaptedSteps[stepOrder];

    return {
      ...session,
      currentMode: 'standard',
      adaptedSteps: newAdaptedSteps,
    };
  }
}
