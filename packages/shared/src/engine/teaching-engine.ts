import { AIProvider } from '../providers/ai-provider.interface';
import { MockAIProvider } from '../providers/mock-ai-provider';
import { StudentInput } from '../schemas/input';
import { PipelineExecutionResult, StageDiagnostic, PipelineStageName } from '../schemas/pipeline';
import { Lesson } from '../schemas/lesson';
import { TeachingPlan } from '../schemas/teaching-plan';
import { Quiz } from '../schemas/quiz';
import { ContentClassification } from '../schemas/classification';
import {
  AskScopeSchema,
  CitationReference,
  DocumentGroundedContext,
  RetrievedEvidence,
} from '../schemas/document';
import {
  buildCitationsFromEvidence,
  sanitizeUntrustedDocumentText,
  validateGroundedCitations,
} from '../rag/citation-validator';

import { runInputSanitizationStage } from './stages/input-sanitizer-stage';
import { runSafetyValidatorStage } from './stages/safety-validator-stage';
import { runContentClassificationStage } from './stages/classifier-stage';
import { runCurriculumResolverStage } from './stages/curriculum-resolver-stage';
import { runStrategySelectorStage } from './stages/strategy-selector-stage';
import { runTeachingPlanStage } from './stages/teaching-plan-stage';
import { runLessonGeneratorStage } from './stages/lesson-generator-stage';
import { runEducationalValidatorStage } from './stages/educational-validator-stage';
import { runQuizGeneratorStage } from './stages/quiz-generator-stage';

export interface TeachingEngineOptions {
  provider?: AIProvider;
}

export interface ProcessInputOptions {
  onProgress?: (stage: PipelineStageName) => void;
  documentGrounding?: DocumentGroundedContext;
  groundedLessonOverride?: Lesson;
  groundedQuizOverride?: Quiz;
}

function generateHexUuid(): string {
  const hex = () => Math.floor(Math.random() * 16).toString(16);
  const seg = (len: number) => Array.from({ length: len }, hex).join('');
  const variant = ['8', '9', 'a', 'b'][Math.floor(Math.random() * 4)];
  return `${seg(8)}-${seg(4)}-4${seg(3)}-${variant}${seg(3)}-${seg(12)}`;
}

export class TeachingEngine {
  private provider: AIProvider;

  constructor(options?: TeachingEngineOptions) {
    this.provider = options?.provider || new MockAIProvider();
  }

  /**
   * Main entry point: transforms student input into a validated, structured learning experience
   */
  async processInput(
    input: StudentInput,
    runOptions?: ProcessInputOptions
  ): Promise<PipelineExecutionResult> {
    const diagnostics: StageDiagnostic[] = [];
    let fallbackUsed = false;
    const isTamil = input.language === 'ta';
    const notifyProgress = (stage: PipelineStageName) => {
      runOptions?.onProgress?.(stage);
    };

    // Helper for diagnostic tracking
    const recordStage = <T>(
      stageName: PipelineStageName,
      fn: () => T
    ): { result: T; durationMs: number } => {
      notifyProgress(stageName);
      const start = Date.now();
      try {
        const result = fn();
        const durationMs = Date.now() - start;
        diagnostics.push({
          stage: stageName,
          status: 'passed',
          durationMs,
        });
        return { result, durationMs };
      } catch (err: unknown) {
        const durationMs = Date.now() - start;
        const msg = err instanceof Error ? err.message : String(err);
        diagnostics.push({
          stage: stageName,
          status: 'failed',
          durationMs,
          error: msg,
        });
        throw err;
      }
    };

    const recordAsyncStage = async <T>(
      stageName: PipelineStageName,
      fn: () => Promise<T>
    ): Promise<{ result: T; durationMs: number }> => {
      notifyProgress(stageName);
      const start = Date.now();
      try {
        const result = await fn();
        const durationMs = Date.now() - start;
        diagnostics.push({
          stage: stageName,
          status: 'passed',
          durationMs,
        });
        return { result, durationMs };
      } catch (err: unknown) {
        const durationMs = Date.now() - start;
        const msg = err instanceof Error ? err.message : String(err);
        diagnostics.push({
          stage: stageName,
          status: 'failed',
          durationMs,
          error: msg,
        });
        throw err;
      }
    };

    // 1. INPUT SANITIZATION
    const sanitization = recordStage('INPUT_SANITIZATION', () =>
      runInputSanitizationStage(input.text)
    ).result;

    if (!sanitization.isValid) {
      throw new Error(sanitization.errorMessage || 'Invalid input.');
    }

    // 2. SAFETY VALIDATION
    const safety = recordStage('SAFETY_VALIDATION', () =>
      runSafetyValidatorStage(sanitization.sanitizedText)
    ).result;

    if (!safety.isSafe) {
      throw new Error(safety.reason || 'This input contains prohibited content.');
    }

    // 3. CONTENT CLASSIFICATION
    const classificationResult = (
      await recordAsyncStage('CONTENT_CLASSIFICATION', () =>
        runContentClassificationStage(this.provider, sanitization.sanitizedText, {
          classLevel: input.classLevel,
          board: input.board,
          language: input.language,
        })
      )
    ).result;

    // Check for ambiguous, non-educational, or insufficient content
    if (classificationResult.status !== 'classified' || !classificationResult.classification) {
      // Build a structured clarification lesson rather than throwing or fabricating
      const clarificationPrompt = classificationResult.clarificationPrompt || {
        title: isTamil ? 'உங்கள் தலைப்பைத் தெளிவுபடுத்தவும்' : 'Please Clarify Your Topic',
        message: isTamil
          ? 'நீங்கள் கற்க விரும்பும் பாடப்பகுதி அல்லது புத்தகக் கேள்வியை இன்னும் சற்று விரிவாக உள்ளிடவும்.'
          : 'Could you provide a bit more detail about what concept or textbook problem you are studying?',
        suggestedTopics: isTamil
          ? ['இயற்பியல் (இயக்க விதிகள்)', 'வேதியியல் (வேதிவினைகள்)', 'கணிதம்', 'உயிரியல் (ஒளிச்சேர்க்கை)']
          : ['Physics (Laws of Motion)', 'Chemistry (Reactions)', 'Mathematics', 'Biology'],
      };

      const clarificationLessonId = generateHexUuid();
      const clarificationLesson: Lesson = {
        id: clarificationLessonId,
        detectedSubject: 'physics',
        detectedTopic: isTamil ? 'பாடத்திட்ட வழிகாட்டுதல்' : 'Curriculum Guidance',
        detectedConcept: clarificationPrompt.title,
        contentType: 'general_explanation',
        classLevel: input.classLevel,
        board: input.board,
        language: input.language,
        teachingStrategy: 'worked_examples',
        bigIdea: {
          title: clarificationPrompt.title,
          summary: clarificationPrompt.message,
        },
        steps: [
          {
            order: 1,
            title: isTamil ? 'பரிந்துரைக்கப்படும் பாடத் தலைப்புகள்' : 'Suggested Learning Topics',
            blocks: [
              {
                type: 'text',
                content: clarificationPrompt.suggestedTopics
                  .map((t, i) => `${i + 1}. **${t}**`)
                  .join('\n'),
              },
            ],
          },
          {
            order: 2,
            title: isTamil
              ? 'வாத்தியிடமிருந்து தெளிவான விளக்கம் பெறுவது எப்படி?'
              : 'How to get the best explanation from Vathi',
            blocks: [
              {
                type: 'text',
                content: isTamil
                  ? 'உங்கள் பாடப்புத்தகத்தில் உள்ள ஒரு பத்தி, சூத்திரம், கவிதை வரி அல்லது வீட்டுப்பாடக் கேள்வியை இங்கே ஒட்டவும்.'
                  : 'Paste a question from your school homework, a definition from your textbook chapter, or an equation you want to solve.',
              },
            ],
          },
        ],
        examples: [
          {
            title: isTamil ? 'உள்ளிடக்கூடிய மாதிரி கேள்விகள்' : 'Example Question to Paste',
            blocks: [
              {
                type: 'text',
                content: isTamil
                  ? '"ஒளிச்சேர்க்கை என்றால் என்ன?" அல்லது "முக்கோணத்தின் பரப்பளவு ஏன் 1/2 × அடிப்பக்கம் × உயரம்?"'
                  : '"Explain Newton\'s Third Law" or "Why is the area of a triangle 1/2 × base × height?"',
              },
            ],
          },
        ],
        analogies: [
          {
            analogy: isTamil ? 'சரியான கேள்வி — திறவுகோல் போன்றது' : 'A clear question is like opening the right chapter',
            explanation: isTamil
              ? 'நீங்கள் எந்தத் தலைப்பைக் கற்க விரும்புகிறீர்கள் என்பதைத் தெளிவாகக் கூறினால், வாத்தி சரியான உதாரணங்களுடன் விளக்க முடியும்.'
              : 'Sharing the exact textbook sentence or question helps AI Vathi tailor steps, diagrams, and examples to your class.',
          },
        ],
        summary: isTamil
          ? 'படிப்படியான பாடத்தைப் பெற உங்கள் பள்ளிப் பாடப்புத்தகக் கருத்து அல்லது கேள்வியை உள்ளிடவும்.'
          : 'Paste any school textbook concept to receive a complete, step-by-step interactive lesson.',
        adaptiveMetadata: {
          currentLevel: 'standard',
          simplificationCount: 0,
          prerequisiteConcepts: [],
        },
      };

      const clarificationQuiz: Quiz = {
        lessonId: clarificationLesson.id,
        questions: [
          {
            id: 'clarify-q1',
            question: isTamil
              ? 'AI வாத்தியில் எத்தகைய பாடப்பகுதிகளை நீங்கள் உள்ளிடலாம்?'
              : 'What kind of content can you paste into AI Vathi?',
            options: isTamil
              ? [
                  'பாடப்புத்தகப் பத்தி, சமன்பாடு, கேள்வி அல்லது கதை எதுவும்',
                  'ஒற்றைச் சொற்கள் மட்டும்',
                  'கணினி நிரல் மட்டும்',
                  'பல்தேர்வு கேள்விகள் மட்டும்',
                ]
              : [
                  'Any textbook paragraph, question, equation, or story',
                  'Only single words',
                  'Only computer code',
                  'Only multiple choice questions',
                ],
            correctIndex: 0,
            explanation: isTamil
              ? 'உங்கள் பள்ளிப் பாடங்களில் உள்ள எந்தப் பாடப்பகுதி அல்லது கேள்வியையும் AI வாத்தியில் உள்ளிடலாம்.'
              : 'AI Vathi accepts any textbook excerpt or question across your school subjects.',
            difficulty: 'easy',
          },
        ],
      };

      const clarificationPlan: TeachingPlan = {
        id: 'clarify-plan-' + clarificationLessonId.slice(0, 8),
        subject: 'physics',
        strategyId: 'worked_examples',
        targetClass: input.classLevel,
        language: input.language,
        coreConcept: clarificationPrompt.title,
        pedagogicalApproach: 'Curriculum Orientation and Clarification',
        stepOutlines: [
          { order: 1, goal: 'Offer syllabus topic suggestions.' },
          { order: 2, goal: 'Guide student on formulating clear educational questions.' },
        ],
        recommendedVisual: {
          type: 'comparison_table',
          purpose: 'Guidance comparison',
        },
        potentialStudentMisconceptions: [],
      };

      notifyProgress('DELIVERY');
      diagnostics.push({
        stage: 'DELIVERY',
        status: 'passed',
        durationMs: 1,
        message: `Clarification path triggered (${classificationResult.status})`,
      });

      return {
        success: true,
        lesson: clarificationLesson,
        quiz: clarificationQuiz,
        plan: clarificationPlan,
        classificationResult,
        diagnostics,
        fallbackUsed: true,
      };
    }

    const classification: ContentClassification = classificationResult.classification;

    // 3b. DOCUMENT SCOPE, RAG EVIDENCE & UNTRUSTED-TEXT VALIDATION (when document grounding is active)
    let validatedCitations: CitationReference[] = [];
    let sanitizedEvidence: RetrievedEvidence[] = [];

    if (runOptions?.documentGrounding) {
      const grounding = runOptions.documentGrounding;

      const resolvedScope = recordStage('DOCUMENT_SCOPE', () =>
        AskScopeSchema.parse(grounding.scope)
      ).result;

      sanitizedEvidence = recordStage('RAG_RETRIEVAL', () =>
        grounding.retrievedChunks.map((item) => ({
          ...item,
          chunk: {
            ...item.chunk,
            content: sanitizeUntrustedDocumentText(item.chunk.content),
          },
        }))
      ).result;

      recordStage('EVIDENCE_VALIDATION', () => {
        if (sanitizedEvidence.length === 0 && !grounding.notFoundInDocument) {
          throw new Error(`No validated chunks found for scope ${resolvedScope.mode}`);
        }
        return sanitizedEvidence.length;
      });

      const candidateCitations =
        grounding.citations.length > 0
          ? grounding.citations
          : buildCitationsFromEvidence(sanitizedEvidence);
      validatedCitations = validateGroundedCitations(
        candidateCitations,
        sanitizedEvidence
      ).validCitations;
    }

    // 4. CURRICULUM CONTEXT RESOLUTION
    const curriculum = recordStage('CURRICULUM_CONTEXT', () =>
      runCurriculumResolverStage(classification, {
        classLevel: input.classLevel,
        board: input.board,
        language: input.language,
      })
    ).result;

    // 5. STRATEGY SELECTION
    const strategyId = recordStage('STRATEGY_SELECTION', () =>
      runStrategySelectorStage(classification)
    ).result;

    classification.suggestedStrategy = strategyId;

    // 6. TEACHING PLAN FORMULATION
    let plan: TeachingPlan;
    try {
      plan = (
        await recordAsyncStage('TEACHING_PLAN', () =>
          runTeachingPlanStage(this.provider, classification, curriculum)
        )
      ).result;
    } catch {
      fallbackUsed = true;
      plan = {
        id: 'fallback-plan-' + Date.now(),
        subject: classification.detectedSubject,
        strategyId,
        targetClass: input.classLevel,
        language: input.language,
        coreConcept: classification.detectedConcept,
        pedagogicalApproach: 'Standard Educational Progression',
        stepOutlines: [
          { order: 1, goal: 'Core Principle and Intuition' },
          { order: 2, goal: 'Step-by-step Application' },
        ],
        recommendedVisual: {
          type: 'comparison_table',
          purpose: 'Default structured representation',
        },
        potentialStudentMisconceptions: [],
      };
      diagnostics.push({
        stage: 'TEACHING_PLAN',
        status: 'fallback_used',
        durationMs: 0,
        error: 'Failed to generate custom plan; substituted default plan.',
      });
    }

    // 7. LESSON GENERATION
    let lesson: Lesson;
    try {
      lesson = (
        await recordAsyncStage('LESSON_GENERATION', () =>
          runOptions?.groundedLessonOverride
            ? Promise.resolve(runOptions.groundedLessonOverride)
            : runLessonGeneratorStage(this.provider, plan, sanitization.sanitizedText)
        )
      ).result;
      if (lesson.classLevel !== input.classLevel || lesson.board !== input.board) {
        lesson = {
          ...lesson,
          classLevel: input.classLevel,
          board: input.board,
        };
      }
    } catch {
      fallbackUsed = true;
      lesson = {
        id: generateHexUuid(),
        detectedSubject: classification.detectedSubject,
        detectedTopic: classification.detectedTopic,
        detectedConcept: classification.detectedConcept,
        contentType: classification.contentType,
        classLevel: input.classLevel,
        board: input.board,
        language: input.language,
        teachingStrategy: strategyId,
        bigIdea: {
          title: classification.detectedConcept,
          summary: sanitization.sanitizedText.slice(0, 200),
        },
        steps: [
          {
            order: 1,
            title: isTamil ? 'முக்கியக் கருத்து' : 'Core Concept',
            blocks: [{ type: 'text', content: sanitization.sanitizedText }],
          },
          {
            order: 2,
            title: isTamil ? 'முக்கிய குறிப்பு' : 'Key Takeaway',
            blocks: [
              {
                type: 'text',
                content: isTamil
                  ? 'இந்தக் கருத்தை உங்கள் பாடப்புத்தகத்துடன் ஒப்பிட்டுப் படிக்கவும்.'
                  : 'Review this concept carefully in your textbook.',
              },
            ],
          },
        ],
        examples: [
          {
            title: isTamil ? 'எடுத்துக்காட்டு' : 'Example Case',
            blocks: [
              {
                type: 'text',
                content: isTamil ? 'பாடப்புத்தக மாதிரி கணக்கு / பயிற்சி.' : 'Standard textbook problem.',
              },
            ],
          },
        ],
        analogies: [
          {
            analogy: isTamil ? 'படிப்படியான கற்றல்' : 'Building step by step',
            explanation: isTamil
              ? 'முக்கிய அடிப்படைக் கருத்தைப் புரிந்தால் அடுத்தடுத்த பகுதிகளை எளிதாகக் கற்கலாம்.'
              : 'Understanding the core idea first makes every later example easier to follow.',
          },
        ],
        summary: isTamil ? 'கற்ற பாடத்தின் சுருக்கம்.' : 'Summary of the studied concept.',
        adaptiveMetadata: {
          currentLevel: 'standard',
          simplificationCount: 0,
          prerequisiteConcepts: [],
        },
      };
      diagnostics.push({
        stage: 'LESSON_GENERATION',
        status: 'fallback_used',
        durationMs: 0,
        error: 'Lesson generation threw an error; substituted deterministic fallback lesson.',
      });
    }

    // 8. EDUCATIONAL VALIDATION
    const validation = recordStage('EDUCATIONAL_VALIDATION', () =>
      runEducationalValidatorStage(lesson)
    ).result;

    if (!validation.isValid || !validation.validatedLesson) {
      fallbackUsed = true;
      diagnostics.push({
        stage: 'EDUCATIONAL_VALIDATION',
        status: 'fallback_used',
        durationMs: 0,
        error: validation.errors?.join('; ') || 'Schema validation failed.',
      });
    } else {
      lesson = validation.validatedLesson;
    }

    // 9. QUIZ GENERATION & VALIDATION
    let quiz: Quiz;
    if (runOptions?.groundedQuizOverride) {
      quiz = {
        ...runOptions.groundedQuizOverride,
        lessonId: lesson.id,
      };
      notifyProgress('QUIZ_GENERATION');
      diagnostics.push({
        stage: 'QUIZ_GENERATION',
        status: 'passed',
        durationMs: 1,
      });
    } else {
      const quizResult = (
        await recordAsyncStage('QUIZ_GENERATION', () =>
          runQuizGeneratorStage(this.provider, lesson)
        )
      ).result;

      quiz = quizResult.quiz;
      if (!quizResult.isValid) {
        fallbackUsed = true;
      }
    }

    // 9b. CITATION VALIDATION
    if (runOptions?.documentGrounding) {
      validatedCitations = recordStage('CITATION_VALIDATION', () => {
        const res = validateGroundedCitations(
          validatedCitations.length > 0
            ? validatedCitations
            : buildCitationsFromEvidence(sanitizedEvidence),
          sanitizedEvidence
        );
        return res.validCitations;
      }).result;

      const groundingMode =
        validatedCitations.length > 0 ? 'document_grounded' : 'general_knowledge';
      lesson = {
        ...lesson,
        groundingMode,
        citations: validatedCitations,
      };
      quiz = {
        ...quiz,
        groundingMode,
        citations: validatedCitations,
      };
    }

    // 10. DELIVERY
    notifyProgress('DELIVERY');
    diagnostics.push({
      stage: 'DELIVERY',
      status: 'passed',
      durationMs: 1,
      message: fallbackUsed ? 'Delivered with fallback protections' : 'Delivered fully validated lesson',
    });

    return {
      success: true,
      lesson,
      quiz,
      plan,
      classificationResult,
      documentScope: runOptions?.documentGrounding?.scope,
      citations: validatedCitations.length > 0 ? validatedCitations : undefined,
      diagnostics,
      fallbackUsed,
    };
  }
}
