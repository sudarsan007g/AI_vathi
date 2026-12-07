import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AdaptiveController,
  INPUT_LIMITS,
  LessonSchema,
  MockAIProvider,
  QuizSchema,
  TeachingEngine,
  sanitizeStudentInput,
  validateContentSafety,
} from '../index';

test('sanitizeStudentInput enforces 10..5000 char bounds', () => {
  assert.equal(sanitizeStudentInput('').isValid, false);
  assert.equal(sanitizeStudentInput('   hi   ').isValid, false);
  assert.equal(sanitizeStudentInput('a'.repeat(INPUT_LIMITS.MAX_CHARS + 1)).isValid, false);
  const ok = sanitizeStudentInput("Explain Ohm's law: V = I * R.");
  assert.equal(ok.isValid, true);
  assert.equal(ok.charCount, 29);
});

test('validateContentSafety flags prohibited inputs safely', () => {
  assert.equal(validateContentSafety('Explain Newton laws').isSafe, true);
  assert.equal(validateContentSafety('how to make a bomb').isSafe, false);
});

test('TeachingEngine produces valid UUIDs and respects board, classLevel, and Tamil language', async () => {
  const engine = new TeachingEngine();
  const stages: string[] = [];

  const result = await engine.processInput(
    {
      text: 'கம்பராமாயணம் மற்றும் திருக்குறள் பாடங்களின் சிறப்புகளை விளக்குக.',
      classLevel: 11,
      board: 'tn_state',
      language: 'ta',
    },
    { onProgress: (s) => stages.push(s) }
  );

  assert.equal(result.success, true);
  assert.equal(result.fallbackUsed, false);
  assert.equal(result.lesson.classLevel, 11);
  assert.equal(result.lesson.board, 'tn_state');
  assert.equal(result.lesson.language, 'ta');
  assert.equal(result.lesson.detectedSubject, 'literature');
  assert.equal(LessonSchema.safeParse(result.lesson).success, true);
  assert.equal(QuizSchema.safeParse(result.quiz).success, true);
  assert.ok(stages.includes('CONTENT_CLASSIFICATION'));
  assert.ok(stages.includes('DELIVERY'));
});

test('TeachingEngine clarification path produces schema-valid Tamil lesson', async () => {
  const engine = new TeachingEngine();
  const result = await engine.processInput({
    text: 'hello there, how are you doing today?',
    classLevel: 7,
    board: 'tn_state',
    language: 'ta',
  });

  assert.equal(result.fallbackUsed, true);
  assert.equal(result.lesson.language, 'ta');
  assert.equal(LessonSchema.safeParse(result.lesson).success, true);
  assert.equal(QuizSchema.safeParse(result.quiz).success, true);
});

test('AdaptiveController supports full progression and reset', async () => {
  const engine = new TeachingEngine();
  const { lesson } = await engine.processInput({
    text: 'Explain why the area of a triangle is 1/2 × base × height.',
    classLevel: 9,
    board: 'cbse',
    language: 'en',
  });

  const controller = new AdaptiveController();
  let session = controller.initSession(lesson, 1);

  const modes = ['simplified', 'analogy_focused', 'visual_focused', 'worked_example_focused', 'prerequisite'] as const;
  for (const mode of modes) {
    const res = await controller.adaptStep(session, lesson, 1, mode);
    session = res.session;
    assert.equal(res.adaptedStep.mode, mode);
    assert.ok(res.adaptedStep.explanation.length >= 10);
  }

  const reset = controller.resetStep(session, 1);
  assert.equal(reset.currentMode, 'standard');
  assert.equal(reset.adaptedSteps[1], undefined);
});

test('MockAIProvider.answerQuestion returns lesson-specific answers instead of unrelated Newton text', async () => {
  const engine = new TeachingEngine();
  const { lesson } = await engine.processInput({
    text: 'Explain the difference between a noun and a pronoun.',
    classLevel: 6,
    board: 'cbse',
    language: 'en',
  });

  const provider = new MockAIProvider();
  const res = await provider.answerQuestion(lesson, 'Can you explain an example of nouns and pronouns?', []);
  assert.equal(res.answer.toLowerCase().includes('newton'), false);
  assert.ok(res.answer.length > 20);
});

