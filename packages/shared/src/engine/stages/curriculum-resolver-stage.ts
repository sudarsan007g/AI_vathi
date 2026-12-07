import { CurriculumContext } from '../../schemas/curriculum';
import { ContentClassification } from '../../schemas/classification';

export function runCurriculumResolverStage(
  classification: ContentClassification,
  studentContext: { classLevel: number; board: string; language: 'en' | 'ta' }
): CurriculumContext {
  const isTN = studentContext.board === 'tn_state';
  const syllabusStandard = isTN
    ? `Tamil Nadu State Board Samacheer Kalvi Class ${studentContext.classLevel}`
    : `CBSE NCERT Curriculum Class ${studentContext.classLevel}`;

  return {
    board: isTN ? 'tn_state' : 'cbse',
    classLevel: studentContext.classLevel,
    subject: classification.detectedSubject,
    language: studentContext.language,
    chapter: classification.detectedTopic,
    syllabusStandard,
  };
}
