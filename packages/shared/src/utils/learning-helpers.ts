import {
  SUPPORTED_SUBJECTS,
  VALID_SUBJECT_IDS,
  ValidSubjectId,
} from '../constants/subjects';
import { Lesson } from '../schemas/lesson';
import { Quiz } from '../schemas/quiz';

export function toValidSubjectId(subject: string): ValidSubjectId {
  const normalized = subject.trim().toLowerCase() as ValidSubjectId;
  return (VALID_SUBJECT_IDS as readonly string[]).includes(normalized)
    ? normalized
    : 'physics';
}

export interface SubjectLessonLabels {
  bigIdeaTag: string;
  stepsTag: string;
  examplesTag: string;
  analogyTag: string;
  realWorldTag: string;
  takeawaysTag: string;
}

export function getSubjectLessonLabels(
  rawSubject: string,
  isTamil: boolean
): SubjectLessonLabels {
  const subject = toValidSubjectId(rawSubject);
  if (isTamil) {
    switch (subject) {
      case 'mathematics':
        return {
          bigIdeaTag: 'அடிப்படை உள்ளுணர்வு & சூத்திரம்',
          stepsTag: 'படிப்படியான நிறுவல்',
          examplesTag: 'தீர்வு காணும் எடுத்துக்காட்டு',
          analogyTag: 'அன்றாட உவமை',
          realWorldTag: 'நடைமுறைப் பயன்பாடு',
          takeawaysTag: 'முக்கியக் குறிப்புகள்',
        };
      case 'physics':
        return {
          bigIdeaTag: 'முக்கிய விதி & உள்ளுணர்வு',
          stepsTag: 'செயல்படும் விதமும் காரணமும்',
          examplesTag: 'கணக்கீடு & எடுத்துக்காட்டு',
          analogyTag: 'அன்றாட உவமை',
          realWorldTag: 'நடைமுறை உலகத் தொடர்பு',
          takeawaysTag: 'முக்கியக் குறிப்புகள்',
        };
      case 'chemistry':
        return {
          bigIdeaTag: 'வேதியியல் கருத்து & கொள்கை',
          stepsTag: 'வேதிவினையும் செயல்முறையும்',
          examplesTag: 'வேதிவினை எடுத்துக்காட்டு',
          analogyTag: 'புரிதலுக்கான உவமை',
          realWorldTag: 'நடைமுறைப் பயன்பாடு',
          takeawaysTag: 'முக்கியக் குறிப்புகள்',
        };
      case 'biology':
        return {
          bigIdeaTag: 'உயிரியல் அடிப்படைக் கருத்து',
          stepsTag: 'உயிரியல் செயல்முறைகள் & அமைப்பு',
          examplesTag: 'உயிரியல் எடுத்துக்காட்டு',
          analogyTag: 'அன்றாட உவமை',
          realWorldTag: 'இயற்கை & மருத்துவத் தொடர்பு',
          takeawaysTag: 'முக்கியக் குறிப்புகள்',
        };
      case 'history':
        return {
          bigIdeaTag: 'வரலாற்றுப் பின்னணி',
          stepsTag: 'காலவரிசை, காரணங்கள் & நிகழ்வுகள்',
          examplesTag: 'முக்கிய சான்று & விளைவு',
          analogyTag: 'எளிய ஒப்பீடு',
          realWorldTag: 'இன்றைய தாக்கம்',
          takeawaysTag: 'நினைவில் கொள்ள வேண்டியவை',
        };
      case 'geography':
        return {
          bigIdeaTag: 'புவியியல் நிகழ்வு',
          stepsTag: 'காரணிகள் & அமைப்பு விளக்கம்',
          examplesTag: 'புவியியல் எடுத்துக்காட்டு',
          analogyTag: 'அன்றாட உவமை',
          realWorldTag: 'சுற்றுச்சூழல் தொடர்பு',
          takeawaysTag: 'முக்கியக் குறிப்புகள்',
        };
      case 'literature':
        return {
          bigIdeaTag: 'சூழல் & மையக் கருத்து',
          stepsTag: 'கருப்பொருளும் இலக்கிய நயமும்',
          examplesTag: 'பாடல் / உரைநடைச் சான்று',
          analogyTag: 'கருத்து ஒப்பீடு',
          realWorldTag: 'வாழ்வியல் சிந்தனை',
          takeawaysTag: 'நினைவில் கொள்ள வேண்டியவை',
        };
      case 'grammar':
        return {
          bigIdeaTag: 'இலக்கண விதி',
          stepsTag: 'விதி விளக்கமும் பயன்பாடும்',
          examplesTag: 'உதாரணங்களும் தவிர்க்க வேண்டிய தவறுகளும்',
          analogyTag: 'நினைவூட்டும் உவமை',
          realWorldTag: 'எழுத்து & பேச்சுப் பயன்பாடு',
          takeawaysTag: 'முக்கிய விதிகள்',
        };
    }
  }

  switch (subject) {
    case 'mathematics':
      return {
        bigIdeaTag: 'CORE INTUITION & FORMULA',
        stepsTag: 'STEP-BY-STEP DERIVATION',
        examplesTag: 'WORKED EXAMPLE',
        analogyTag: 'EVERYDAY ANALOGY',
        realWorldTag: 'WHERE THIS IS USED',
        takeawaysTag: 'KEY TAKEAWAYS',
      };
    case 'physics':
      return {
        bigIdeaTag: 'CORE PRINCIPLE & INTUITION',
        stepsTag: 'HOW IT WORKS · STEP BY STEP',
        examplesTag: 'SOLVED CASE & APPLICATION',
        analogyTag: 'EVERYDAY ANALOGY',
        realWorldTag: 'REAL-WORLD CONNECTION',
        takeawaysTag: 'KEY TAKEAWAYS',
      };
    case 'chemistry':
      return {
        bigIdeaTag: 'CONCEPT & CHEMICAL PRINCIPLE',
        stepsTag: 'REACTION & MECHANISM',
        examplesTag: 'REACTION EXAMPLE',
        analogyTag: 'CONCEPT ANALOGY',
        realWorldTag: 'EVERYDAY CHEMISTRY',
        takeawaysTag: 'KEY TAKEAWAYS',
      };
    case 'biology':
      return {
        bigIdeaTag: 'BIOLOGICAL IDEA',
        stepsTag: 'PROCESSES & STRUCTURES',
        examplesTag: 'LIVING EXAMPLE',
        analogyTag: 'EVERYDAY ANALOGY',
        realWorldTag: 'REAL-LIFE CONNECTION',
        takeawaysTag: 'KEY TAKEAWAYS',
      };
    case 'history':
      return {
        bigIdeaTag: 'HISTORICAL CONTEXT',
        stepsTag: 'TIMELINE, CAUSES & EVENTS',
        examplesTag: 'KEY EVIDENCE & CONSEQUENCE',
        analogyTag: 'CONNECTING PERSPECTIVE',
        realWorldTag: 'LASTING IMPACT',
        takeawaysTag: 'KEY TAKEAWAYS',
      };
    case 'geography':
      return {
        bigIdeaTag: 'GEOGRAPHICAL CONCEPT',
        stepsTag: 'FACTORS, PROCESSES & IMPACT',
        examplesTag: 'REGIONAL EXAMPLE',
        analogyTag: 'EVERYDAY ANALOGY',
        realWorldTag: 'REAL-WORLD CONNECTION',
        takeawaysTag: 'KEY TAKEAWAYS',
      };
    case 'literature':
      return {
        bigIdeaTag: 'CONTEXT & CENTRAL IDEA',
        stepsTag: 'THEMES & CLOSE READING',
        examplesTag: 'TEXTUAL EVIDENCE',
        analogyTag: 'THEMATIC PARALLEL',
        realWorldTag: 'WHY IT MATTERS',
        takeawaysTag: 'KEY TAKEAWAYS',
      };
    case 'grammar':
      return {
        bigIdeaTag: 'GRAMMAR RULE',
        stepsTag: 'RULE BREAKDOWN & PATTERNS',
        examplesTag: 'EXAMPLES & COMMON MISTAKES',
        analogyTag: 'MEMORY TRICK',
        realWorldTag: 'IN EVERYDAY WRITING',
        takeawaysTag: 'KEY RULES TO REMEMBER',
      };
  }
}

export function getSubjectDisplayName(rawSubject: string, isTamil: boolean): string {
  const subject = toValidSubjectId(rawSubject);
  if (!isTamil) {
    return SUPPORTED_SUBJECTS.find((s) => s.id === subject)?.name || rawSubject;
  }
  const taMap: Record<ValidSubjectId, string> = {
    mathematics: 'கணிதம்',
    physics: 'இயற்பியல்',
    chemistry: 'வேதியியல்',
    biology: 'உயிரியல்',
    history: 'வரலாறு',
    geography: 'புவியியல்',
    literature: 'இலக்கியம்',
    grammar: 'இலக்கணம்',
  };
  return taMap[subject];
}

export function getSubjectStarterPrompt(rawSubject: string, isTamil: boolean): string {
  const subject = toValidSubjectId(rawSubject);
  if (isTamil) {
    const mapTa: Record<ValidSubjectId, string> = {
      mathematics: 'ஒரு முக்கோணத்தின் பரப்பளவு ஏன் 1/2 × அடிப்பக்கம் × உயரம் என்பதைப் படிப்படியாக விளக்குக.',
      physics: 'நியூட்டனின் மூன்றாம் இயக்க விதி: ஒவ்வொரு வினைக்கும் சமமான எதிர்வினை உண்டு என்பதை உதாரணங்களுடன் விளக்குக.',
      chemistry: 'உலோகங்கள் நீர்த்த அமிலங்களுடன் வினைபுரியும்போது உப்பும் ஹைட்ரஜன் வாயுவும் எவ்வாறு உருவாகின்றன என்பதை விளக்குக.',
      biology: 'ஒளிச்சேர்க்கை என்றால் என்ன? தாவரங்களில் பச்சையம் மற்றும் இலைத்துளையின் பங்கை விளக்குக.',
      history: '1857 ஆம் ஆண்டுப் பெரும் புரட்சிக்கான முக்கிய காரணங்களை விளக்குக.',
      geography: 'இந்தியாவில் பருவமழை எவ்வாறு உருவாகிறது மற்றும் அதன் முக்கியக் காரணிகள் யாவை?',
      literature: 'ஒரு பாடல் அல்லது உரைநடைப் பகுதியின் மையக் கருத்தையும் இலக்கிய நயத்தையும் விளக்குக.',
      grammar: 'பெயர்ச்சொல் மற்றும் பிரதிப்பெயர்ச்சொல்லுக்கு இடையிலான வேறுபாட்டை உதாரணங்களுடன் விளக்குக.',
    };
    return mapTa[subject];
  }

  const mapEn: Record<ValidSubjectId, string> = {
    mathematics: 'Explain why the area of a triangle is 1/2 × base × height.',
    physics: "According to Newton's third law of motion, to every action there is always an equal and opposite reaction. Explain why action and reaction forces do not cancel out.",
    chemistry: 'Explain why metals react with dilute acids to produce salt and hydrogen gas, using a balanced chemical equation.',
    biology: 'Explain photosynthesis and the role of chlorophyll and stomata in green plants.',
    history: 'Explain the major political, economic, and immediate causes of the Revolt of 1857.',
    geography: 'Explain how the Indian monsoon winds form and why coastal and inland rainfall differ.',
    literature: 'Explain the central theme, imagery, and poetic tone of this textbook passage or poem.',
    grammar: 'Explain the difference between a noun and a pronoun with clear sentences and common mistakes.',
  };
  return mapEn[subject];
}

export function buildLessonKeyTakeaways(lesson: Lesson): string[] {
  const candidates: string[] = [];

  const addUnique = (raw: string | undefined) => {
    if (!raw) return;
    const cleaned = raw.trim().replace(/\s+/g, ' ');
    if (cleaned.length < 12) return;
    const normalized = cleaned.toLowerCase();
    if (!candidates.some((c) => c.toLowerCase() === normalized)) {
      candidates.push(cleaned);
    }
  };

  addUnique(lesson.bigIdea.summary);

  for (const step of lesson.steps) {
    if (candidates.length >= 4) break;
    if (step.keyTerms && step.keyTerms.length > 0) {
      const firstTerm = step.keyTerms[0];
      addUnique(`${firstTerm.term}: ${firstTerm.definition}`);
    } else {
      addUnique(step.title);
    }
  }

  if (candidates.length < 3) {
    addUnique(lesson.summary);
  }

  return candidates.slice(0, 4);
}

export interface QuizRevisionSummary {
  score: number;
  total: number;
  percentage: number;
  conceptsToRevise: string[];
  missedStepOrders: number[];
}

export function buildQuizRevisionSummary(
  lesson: Lesson | null,
  quiz: Quiz,
  selectedAnswers: Record<string, number>,
  isTamil: boolean
): QuizRevisionSummary {
  const questions = quiz.questions || [];
  const total = questions.length;
  let score = 0;
  const reviseSet = new Set<string>();
  const stepOrdersSet = new Set<number>();

  for (const q of questions) {
    const chosen = selectedAnswers[q.id];
    if (chosen === q.correctIndex) {
      score += 1;
      continue;
    }

    if (typeof q.relatedStepOrder === 'number' && q.relatedStepOrder >= 1) {
      stepOrdersSet.add(q.relatedStepOrder);
    }

    const tested = q.conceptTested?.trim();
    if (tested) {
      reviseSet.add(tested);
      continue;
    }

    if (typeof q.relatedStepOrder === 'number' && lesson) {
      const matchedStep = lesson.steps.find((s) => s.order === q.relatedStepOrder);
      if (matchedStep) {
        reviseSet.add(
          isTamil
            ? `படி ${matchedStep.order}: ${matchedStep.title}`
            : `Step ${matchedStep.order}: ${matchedStep.title}`
        );
        continue;
      }
    }

    reviseSet.add(
      lesson?.detectedConcept || (isTamil ? 'முக்கியப் பாடக் கருத்து' : 'Core lesson concept')
    );
  }

  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  return {
    score,
    total,
    percentage,
    conceptsToRevise: Array.from(reviseSet),
    missedStepOrders: Array.from(stepOrdersSet).sort((a, b) => a - b),
  };
}

export interface RevisionItem {
  label: string;
  lessonId: string;
  concept: string;
  subject: string;
}

export interface ProgressMetrics {
  lessonsStartedCount: number;
  lessonsCompletedCount: number;
  savedLessonsCount: number;
  quizzesCompletedCount: number;
  averageQuizScore: number | null;
  conceptsToRevise: RevisionItem[];
}

export interface MinimalRecentTopic {
  lessonId: string;
  completed: boolean;
}

export interface MinimalQuizAttempt {
  lessonId: string;
  concept: string;
  subject: string;
  percentage: number;
  conceptsToRevise: string[];
}

export function computeProgressMetrics(
  recentTopics: MinimalRecentTopic[],
  savedCount: number,
  quizAttempts: MinimalQuizAttempt[]
): ProgressMetrics {
  const completedLessonIds = new Set<string>();
  for (const topic of recentTopics) {
    if (topic.completed) {
      completedLessonIds.add(topic.lessonId);
    }
  }
  for (const attempt of quizAttempts) {
    completedLessonIds.add(attempt.lessonId);
  }

  const quizzesCompletedCount = quizAttempts.length;
  const averageQuizScore =
    quizzesCompletedCount > 0
      ? Math.round(
          quizAttempts.reduce((sum, a) => sum + a.percentage, 0) / quizzesCompletedCount
        )
      : null;

  const latestByLesson = new Map<string, MinimalQuizAttempt>();
  for (const attempt of quizAttempts) {
    if (!latestByLesson.has(attempt.lessonId)) {
      latestByLesson.set(attempt.lessonId, attempt);
    }
  }

  const revisionItems: RevisionItem[] = [];
  const seenLabels = new Set<string>();
  for (const attempt of latestByLesson.values()) {
    if (attempt.percentage >= 100) continue;
    for (const rawLabel of attempt.conceptsToRevise) {
      const key = `${attempt.lessonId}:${rawLabel.toLowerCase()}`;
      if (seenLabels.has(key)) continue;
      seenLabels.add(key);
      revisionItems.push({
        label: rawLabel,
        lessonId: attempt.lessonId,
        concept: attempt.concept,
        subject: attempt.subject,
      });
      if (revisionItems.length >= 8) break;
    }
    if (revisionItems.length >= 8) break;
  }

  return {
    lessonsStartedCount: recentTopics.length,
    lessonsCompletedCount: completedLessonIds.size,
    savedLessonsCount: savedCount,
    quizzesCompletedCount,
    averageQuizScore,
    conceptsToRevise: revisionItems,
  };
}
