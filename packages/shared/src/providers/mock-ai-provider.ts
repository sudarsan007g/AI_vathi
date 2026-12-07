import { AIProvider } from './ai-provider.interface';
import { ClassificationResult, ContentClassification } from '../schemas/classification';
import { CurriculumContext } from '../schemas/curriculum';
import { TeachingPlan } from '../schemas/teaching-plan';
import { ContentBlock, Lesson } from '../schemas/lesson';
import { Quiz } from '../schemas/quiz';
import { AdaptiveMode } from '../schemas/adaptive';
import { ALL_BENCHMARK_FIXTURES, BenchmarkFixture } from '../benchmarks/fixtures';
import { ValidSubjectId } from '../constants/subjects';

function generateHexUuid(): string {
  const hex = () => Math.floor(Math.random() * 16).toString(16);
  const seg = (len: number) => Array.from({ length: len }, hex).join('');
  const variant = ['8', '9', 'a', 'b'][Math.floor(Math.random() * 4)];
  return `${seg(8)}-${seg(4)}-4${seg(3)}-${variant}${seg(3)}-${seg(12)}`;
}

interface SubjectHeuristic {
  subject: ValidSubjectId;
  strategy: string;
  topicEn: string;
  topicTa: string;
  patterns: RegExp[];
}

const SUBJECT_HEURISTICS: SubjectHeuristic[] = [
  {
    subject: 'mathematics',
    strategy: 'worked_examples',
    topicEn: 'Mathematics & Problem Solving',
    topicTa: 'கணிதம் மற்றும் கணக்குத் தீர்வு',
    patterns: [
      /\b(equation|algebra|quadratic|linear|triangle|geometry|theorem|trigonometry|fraction|polynomial|ratio|integral|derivative|matrix|probability|perimeter|area|volume)\b/i,
      /[=+\-*/^]\s*\d|ax\s*\+\s*by|x\^2|√|π|∠/i,
      /(சமன்பாடு|முக்கோணம்|வடிவியல்|இயற்கணிதம்|பரப்பளவு|கூட்டுத்தொகை|விகிதம்)/,
    ],
  },
  {
    subject: 'physics',
    strategy: 'conceptual_analogy_visual',
    topicEn: 'Physics & Natural Laws',
    topicTa: 'இயற்பியல் விதிகள்',
    patterns: [
      /\b(force|motion|velocity|acceleration|gravity|momentum|newton|ohm|voltage|current|resistance|optics|refraction|reflection|energy|work|power|wave|magnet)\b/i,
      /(விசை|இயக்கம்|திசைவேகம்|ஈர்ப்பு|ஆற்றல்|மின்னோட்டம்|ஒளிவிலகல்|நியூட்டன்)/,
    ],
  },
  {
    subject: 'chemistry',
    strategy: 'macroscopic_to_microscopic',
    topicEn: 'Chemistry & Matter',
    topicTa: 'வேதியியல் மற்றும் வினைகள்',
    patterns: [
      /\b(acid|base|salt|ph|atom|molecule|electron|valency|periodic|element|compound|reaction|oxidation|reduction|oxide|carbonate|hydrocarbon|mole|covalent|ionic)\b/i,
      /(அமிலம்|காரம்|உப்பு|அணு|மூலக்கூறு|வேதிவினை|தனிமம்|சேர்மம்)/,
    ],
  },
  {
    subject: 'biology',
    strategy: 'structure_function_systems',
    topicEn: 'Biology & Life Processes',
    topicTa: 'உயிரியல் மற்றும் வாழ்க்கை நிகழ்வுகள்',
    patterns: [
      /\b(cell|mitochondria|photosynthesis|respiration|digestion|heart|blood|nervous|neuron|dna|gene|heredity|ecosystem|plant|tissue|enzyme|organ)\b/i,
      /(செல்|ஒளிச்சேர்க்கை|சுவாசம்|செரிமானம்|இரத்தம்|நரம்பு|மரபணு|தாவரம்)/,
    ],
  },
  {
    subject: 'history',
    strategy: 'narrative_cause_effect',
    topicEn: 'History & Civilization',
    topicTa: 'வரலாறு மற்றும் நாகரிகம்',
    patterns: [
      /\b(empire|dynasty|king|revolt|revolution|freedom|independence|treaty|war|colonial|mughal|chola|pandya|ashoka|gandhi|civilization|ancient|medieval)\b/i,
      /\b(1[5-9]\d{2}|20[0-2]\d)\b/,
      /(வரலாறு|பேரரசு|சுதந்திரம்|புரட்சி|போர்|மன்னர்|சோழர்|பாண்டியர்|நாகரிகம்)/,
    ],
  },
  {
    subject: 'geography',
    strategy: 'spatial_process_impact',
    topicEn: 'Geography & Earth Systems',
    topicTa: 'புவியியல் மற்றும் இயற்கை அமைப்பு',
    patterns: [
      /\b(monsoon|climate|weather|river|mountain|plateau|soil|erosion|latitude|longitude|equator|tectonic|earthquake|volcano|atmosphere|ocean|forest)\b/i,
      /(பருவமழை|காலநிலை|ஆறு|மலை|மண்|அட்சரேகை|தீர்க்கரேகை|பூமி|கடல்|புவியியல்)/,
    ],
  },
  {
    subject: 'grammar',
    strategy: 'rule_pattern_contrastive',
    topicEn: 'Grammar & Language Structure',
    topicTa: 'இலக்கணம் மற்றும் மொழி அமைப்பு',
    patterns: [
      /\b(noun|pronoun|verb|adverb|adjective|preposition|conjunction|tense|voice|active|passive|clause|phrase|metaphor|simile|punctuation|grammar)\b/i,
      /(இலக்கணம்|பெயர்ச்சொல்|வினைச்சொல்|எழுவாய்|பயனிலை|செயப்படுபொருள்|திணை|பால்|அணி|யாப்பு|சந்தி)/,
    ],
  },
  {
    subject: 'literature',
    strategy: 'thematic_character_analysis',
    topicEn: 'Literature & Poetry',
    topicTa: 'இலக்கியம் மற்றும் கவிதை',
    patterns: [
      /\b(poem|poetry|stanza|author|poet|novel|story|character|theme|protagonist|moral|fable|drama|sonnet|prose|thirukkural|kural)\b/i,
      /(கவிதை|பாடல்|கதை|கதாபாத்திரம்|திருக்குறள்|குறள்|சிலப்பதிகாரம்|கம்பராமாயணம்|நூல்|ஆசிரியர்)/,
    ],
  },
];

function inferSubjectHeuristic(text: string): SubjectHeuristic {
  for (const h of SUBJECT_HEURISTICS) {
    if (h.patterns.some((p) => p.test(text))) {
      return h;
    }
  }
  return SUBJECT_HEURISTICS[1]; // Default to physics/science general when unspecified
}

function extractReadableConceptTitle(rawText: string): string {
  const firstLine = rawText.trim().split(/[\n.?!]/)[0]?.trim() || rawText.trim();
  const clean = firstLine.replace(/\s+/g, ' ');
  if (clean.length <= 64) return clean;
  return clean.slice(0, 61).trimEnd() + '...';
}

export class MockAIProvider implements AIProvider {
  readonly id = 'mock-educational-provider';
  readonly name = 'AI Vathi Deterministic Educational Engine';

  /**
   * Helper to find a matching fixture by comparing semantic tokens in input
   */
  private matchFixture(text: string, language?: string): BenchmarkFixture | null {
    const lower = text.toLowerCase();

    // Check Tamil first if language is Tamil or text has Tamil characters
    if (language === 'ta' || /[\u0B80-\u0BFF]/.test(text)) {
      if (lower.includes('ஒளிச்சேர்க்கை') || lower.includes('photosynthesis') || lower.includes('பச்சையம்')) {
        return ALL_BENCHMARK_FIXTURES.find((f) => f.id === 'benchmark-tamil-photosynthesis') || null;
      }
      // If language explicitly requested Tamil and no Tamil fixture exists for this input,
      // fall through to dynamic Tamil generation rather than returning an English fixture.
      if (language === 'ta') {
        return null;
      }
    }

    if (lower.includes('triangle') || lower.includes('1/2') || lower.includes('half base') || lower.includes('area of a triangle')) {
      return ALL_BENCHMARK_FIXTURES.find((f) => f.id === 'benchmark-math-triangle') || null;
    }

    if (lower.includes('newton') || lower.includes('third law') || lower.includes('3rd law') || lower.includes('action and reaction') || lower.includes('action-reaction')) {
      return ALL_BENCHMARK_FIXTURES.find((f) => f.id === 'benchmark-physics-newton') || null;
    }

    if (lower.includes('metal') || lower.includes('acid') || lower.includes('hydrochloric') || lower.includes('zinc') || lower.includes('react with acid')) {
      return ALL_BENCHMARK_FIXTURES.find((f) => f.id === 'benchmark-chemistry-acid-metal') || null;
    }

    if (lower.includes('photosynthesis') || lower.includes('chloroplast') || lower.includes('chlorophyll') || lower.includes('plants make food')) {
      return ALL_BENCHMARK_FIXTURES.find((f) => f.id === 'benchmark-biology-photosynthesis') || null;
    }

    if (lower.includes('1857') || lower.includes('revolt') || lower.includes('mutiny') || lower.includes('doctrine of lapse') || lower.includes('sepoys')) {
      return ALL_BENCHMARK_FIXTURES.find((f) => f.id === 'benchmark-history-revolt-1857') || null;
    }

    if (lower.includes('noun') || lower.includes('pronoun') || lower.includes('antecedent') || lower.includes('parts of speech')) {
      return ALL_BENCHMARK_FIXTURES.find((f) => f.id === 'benchmark-grammar-noun-pronoun') || null;
    }

    return null;
  }

  async classifyContent(
    input: string,
    context: { classLevel: number; board: string; language: 'en' | 'ta' }
  ): Promise<ClassificationResult> {
    const trimmed = input.trim();
    const isTamil = context.language === 'ta';

    // 1. Check for insufficient content
    if (trimmed.length < 10) {
      return {
        status: 'insufficient_content',
        confidence: 0,
        clarificationPrompt: {
          title: isTamil ? 'கூடுதல் தகவல் தேவை' : 'More Context Needed',
          message: isTamil
            ? 'உங்கள் பாடப்புத்தகத்திலிருந்து ஒரு பத்தி, சமன்பாடு அல்லது கேள்வியை (குறைந்தது 10 எழுத்துக்கள்) இங்கே உள்ளிடவும்.'
            : 'Please paste a paragraph, equation, question, or story from your textbook (at least 10 characters).',
          suggestedTopics: isTamil
            ? ['முக்கோணத்தின் பரப்பளவு', 'நியூட்டனின் விதிகள்', 'ஒளிச்சேர்க்கை', 'வேதிவினைகள்']
            : ['Area of a triangle', "Newton's laws", 'Photosynthesis', 'Chemical reactions'],
        },
      };
    }

    // 2. Check for obvious non-educational inputs (casual chat, commerce, gaming)
    const lower = trimmed.toLowerCase();
    const nonEducationalPatterns = [
      /\b(how are you|who are you|hello there|hi vathi|what is your name)\b/i,
      /\b(buy shoes|discount code|iphone price|shopping online)\b/i,
      /\b(play minecraft|roblox cheat|gta v|video game)\b/i,
    ];

    for (const pattern of nonEducationalPatterns) {
      if (pattern.test(lower)) {
        return {
          status: 'non_educational',
          confidence: 0.1,
          clarificationPrompt: {
            title: isTamil ? 'பள்ளிப் பாடக் கற்றல் கவனம்' : 'Learning Space Focus',
            message: isTamil
              ? 'AI வாத்தி பள்ளிப் பாடப்புத்தகக் கருத்துகளைக் கற்பிக்க வடிவமைக்கப்பட்டுள்ளது. உங்கள் பாடத்தில் புரியாத கருத்தை உள்ளிடவும்.'
              : 'AI Vathi is designed to teach school textbook concepts across Maths, Science, Social Science, and Languages. What concept from your syllabus would you like to understand?',
            suggestedTopics: isTamil
              ? ['அறிவியல் (இயற்பியல், வேதியியல், உயிரியல்)', 'கணிதம்', 'சமூக அறிவியல்', 'இலக்கணம்']
              : ['Science (Physics, Chemistry, Biology)', 'Mathematics', 'Social Science', 'Grammar'],
          },
        };
      }
    }

    // 3. Match against benchmark fixtures
    const fixture = this.matchFixture(trimmed, context.language);
    if (fixture) {
      return {
        status: 'classified',
        confidence: fixture.classification.confidence,
        classification: fixture.classification,
      };
    }

    // 4. Subject-aware heuristic classification for general educational inputs
    const heuristic = inferSubjectHeuristic(trimmed);
    const conceptTitle = extractReadableConceptTitle(trimmed);

    return {
      status: 'classified',
      confidence: 0.85,
      classification: {
        detectedSubject: heuristic.subject,
        confidence: 0.85,
        detectedTopic: isTamil ? heuristic.topicTa : heuristic.topicEn,
        detectedConcept: conceptTitle,
        contentType: 'general_explanation',
        suggestedStrategy: heuristic.strategy,
        difficulty: context.classLevel >= 11 ? 'advanced' : context.classLevel >= 9 ? 'intermediate' : 'foundational',
        prerequisites: [
          isTamil
            ? `வகுப்பு ${context.classLevel} அடிப்படைப் பாடக் கருத்துகள்`
            : `Class ${context.classLevel} foundational concepts`,
        ],
        likelyMisconceptions: [
          isTamil
            ? 'விளக்கத்தை முழுமையாகப் படிக்காமல் மனப்பாடம் செய்தல்'
            : 'Memorizing steps without connecting the underlying principle',
        ],
        reasoning: `Input classified under ${heuristic.subject} using school curriculum heuristics.`,
      },
    };
  }

  async createTeachingPlan(
    classification: ContentClassification,
    context: CurriculumContext
  ): Promise<TeachingPlan> {
    const fixture = ALL_BENCHMARK_FIXTURES.find(
      (f) =>
        f.classification.detectedSubject === classification.detectedSubject &&
        f.teachingPlan.language === context.language &&
        f.teachingPlan.coreConcept === classification.detectedConcept
    );
    if (fixture) {
      return fixture.teachingPlan;
    }

    const isTamil = context.language === 'ta';
    return {
      id: generateHexUuid(),
      subject: classification.detectedSubject,
      strategyId: classification.suggestedStrategy || 'worked_examples',
      targetClass: context.classLevel,
      language: context.language,
      coreConcept: classification.detectedConcept,
      pedagogicalApproach: isTamil
        ? `${classification.detectedConcept} கருத்தை படிப்படியாகவும் எளிய உதாரணங்களுடனும் விளக்குதல்.`
        : `Step-by-step breakdown using ${classification.suggestedStrategy.replace(/_/g, ' ')} pedagogy.`,
      stepOutlines: [
        {
          order: 1,
          goal: isTamil
            ? `${classification.detectedConcept} என்பதன் அடிப்படைக் கருத்தைப் புரிந்துகொள்ளுதல்.`
            : `Understand the core intuition and meaning of ${classification.detectedConcept}.`,
          explanationDepth: 'intuitive',
          visualTypeSuggested: 'comparison_table',
        },
        {
          order: 2,
          goal: isTamil
            ? 'முக்கியப் பயன்பாடுகள் மற்றும் பொதுவான சந்தேகங்களைத் தெளிவுபடுத்துதல்.'
            : 'Explore practical application and common misconceptions.',
          explanationDepth: 'formal',
        },
      ],
      recommendedVisual: {
        type: 'comparison_table',
        purpose: isTamil
          ? 'முக்கியக் கூறுகளை எளிமையாக ஒப்பிட்டுப் பார்த்தல்.'
          : 'Structured comparison plate clarifying key dimensions.',
      },
      potentialStudentMisconceptions: classification.likelyMisconceptions.map((m) => ({
        misconception: m,
        correctionStrategy: isTamil
          ? 'உதாரணங்கள் மற்றும் படிப்படியான காரணங்களின் மூலம் தெளிவுபடுத்துதல்.'
          : 'Examine explicit counter-examples and step-by-step reasoning.',
      })),
    };
  }

  async generateLesson(
    plan: TeachingPlan,
    rawInput: string
  ): Promise<Lesson> {
    const fixture = this.matchFixture(rawInput, plan.language);
    if (fixture) {
      return fixture.lesson;
    }

    const isTamil = plan.language === 'ta';
    const excerpt = rawInput.trim().slice(0, 320);

    // Dynamic schema-compliant fallback lesson in student's language
    return {
      id: generateHexUuid(),
      detectedSubject: plan.subject,
      detectedTopic: isTamil ? 'பாடத்திட்ட முக்கியக் கருத்து' : 'Core Syllabus Concepts',
      detectedConcept: plan.coreConcept,
      contentType: 'general_explanation',
      classLevel: plan.targetClass,
      board: 'cbse',
      language: plan.language,
      teachingStrategy: plan.strategyId,
      bigIdea: {
        title: isTamil ? `${plan.coreConcept} — அடிப்படைப் புரிதல்` : `Understanding ${plan.coreConcept}`,
        summary: isTamil
          ? `வகுப்பு ${plan.targetClass} மாணவர்களுக்காக உங்கள் பாடப்பகுதியின் முக்கியக் கருத்தை எளிய நடையில் படிப்படியாக விளக்குகிறோம்.`
          : `A structured Class ${plan.targetClass} breakdown of your textbook excerpt focusing on core reasoning and application.`,
      },
      steps: [
        {
          order: 1,
          title: isTamil ? '1. பாடப்பகுதியின் மையக் கருத்து' : 'Core Meaning & What the Passage States',
          blocks: [
            {
              type: 'text',
              content: isTamil
                ? `நீங்கள் உள்ளிட்ட பாடப்பகுதி: "${excerpt}"\n\nஇதன் முக்கிய நோக்கம்: ${plan.stepOutlines[0]?.goal || plan.coreConcept}`
                : `Based on your textbook passage: "${excerpt}"\n\nCore focus: ${plan.stepOutlines[0]?.goal || plan.coreConcept}`,
            },
            {
              type: 'highlight',
              variant: 'remember',
              content: isTamil
                ? 'ஒரு பாடக் கருத்தைக் கற்கும்போது முதலில் "இது எதைப் பற்றிப் பேசுகிறது?" மற்றும் "ஏன் இவ்வாறு நடக்கிறது?" என்ற இரண்டு கேள்விகளைக் கேளுங்கள்.'
                : 'When studying any textbook topic, first separate WHAT the rule states from WHY it works that way.',
            },
          ],
          keyTerms: [
            {
              term: isTamil ? 'மையக் கருத்து' : 'Core Principle',
              definition: isTamil
                ? 'ஒரு பாடப்பகுதியின் அடிப்படையாக விளங்கும் முக்கிய விதி அல்லது சிந்தனை.'
                : 'The central rule or idea that connects every detail in this textbook section.',
            },
          ],
        },
        {
          order: 2,
          title: isTamil ? '2. பயன்பாடு மற்றும் கவனிக்க வேண்டியவை' : 'How to Apply It & Avoid Common Mistakes',
          blocks: [
            {
              type: 'text',
              content: isTamil
                ? `இந்தக் கருத்தைப் பாடப்புத்தகக் கேள்விகளில் பயன்படுத்தும்போது, கொடுக்கப்பட்ட தகவல்களை முதலில் வரிசைப்படுத்தவும். ${plan.stepOutlines[1]?.goal || ''}`
                : `To apply this idea in textbook problems, list the known quantities or conditions first, then connect them step by step. ${plan.stepOutlines[1]?.goal || ''}`,
            },
            {
              type: 'visual',
              visualType: 'comparison_table',
              caption: isTamil
                ? 'பாடத்தைப் புரிந்துகொள்ளும் படிநிலை ஒப்பீடு'
                : 'Study Breakdown: Reading vs. Understanding',
              config: {
                headers: isTamil
                  ? ['படிநிலை', 'என்ன பார்க்க வேண்டும்', 'நோக்கம்']
                  : ['Stage', 'What to Look For', 'Why It Matters'],
                rows: [
                  {
                    label: isTamil ? '1. पहचान / அடையாளம்' : '1. Identify',
                    values: isTamil
                      ? ['முக்கியச் சொற்கள் & அளவுகள்', 'சரியான சூத்திரம்/விதியைத் தேர்வு செய்ய']
                      : ['Key terms & given values', 'Choose the right concept or rule'],
                  },
                  {
                    label: isTamil ? '2. தொடர்பு' : '2. Connect',
                    values: isTamil
                      ? ['காரணம் மற்றும் விளைவு', 'மனப்பாடம் இல்லாமல் புரிய']
                      : ['Cause and effect relationship', 'Understand why instead of memorizing'],
                  },
                ],
              },
            },
          ],
        },
      ],
      examples: [
        {
          title: isTamil ? 'பாடப்புத்தகப் பயிற்சி அணுகுமுறை' : 'Structured Textbook Approach',
          blocks: [
            {
              type: 'text',
              content: isTamil
                ? `"${plan.coreConcept}" தொடர்பான கேள்விகளை அணுகும்போது: (1) கேள்வியில் உள்ள முக்கியத் தரவுகளை எழுதவும், (2) தொடர்புடைய விதியை குறிப்பிடவும், (3) இறுதி விடையை அலகுகளுடன் (units) சரிபார்க்கவும்.`
                : `When solving a textbook question on "${plan.coreConcept}": (1) Note what is given, (2) State the guiding rule or definition clearly, and (3) Verify that your conclusion matches the conditions.`,
            },
          ],
        },
      ],
      analogies: [
        {
          analogy: isTamil ? 'கட்டிடத்தின் அஸ்திவாரம் போன்றது' : 'Building with foundation blocks',
          explanation: isTamil
            ? 'அடித்தளக் கற்கள் உறுதியாக இருந்தால் மட்டுமே மேலே அடுக்குவது எளிதாகும். அதேபோல் அடிப்படைக் கருத்தைப் புரிந்தால் கடினமான கேள்விகளும் எளிதாகும்.'
            : 'Each concept acts like a foundation stone. Once the core idea is clear, more advanced textbook questions become much easier to solve.',
        },
      ],
      realWorldConnection: isTamil
        ? 'வகுப்பறையில் கற்கும் ஒவ்வொரு பாடக் கருத்தும் நம் அன்றாட வாழ்க்கை நிகழ்வுகள் மற்றும் அறிவியல் சிந்தனையுடன் நேரடியாகத் தொடர்புடையது.'
        : 'Every concept in your school syllabus connects to real-world observations, technology, or communication you use daily.',
      summary: isTamil
        ? `சுருக்கமாக, "${plan.coreConcept}" என்பது வகுப்பு ${plan.targetClass} பாடத்திட்டத்தின் முக்கியப் பகுதியாகும். அடிப்படைக் கருத்தையும் அதன் பயன்பாட்டையும் இணைத்துப் படிப்பது எளிதாக நினைவில் கொள்ள உதவும்.`
        : `In summary, "${plan.coreConcept}" is a key building block for Class ${plan.targetClass}. Focus on why the rule holds and check every step against an example.`,
      adaptiveMetadata: {
        currentLevel: 'standard',
        simplificationCount: 0,
        prerequisiteConcepts: isTamil
          ? ['முந்தைய வகுப்பு அடிப்படைக் கருத்துகள்']
          : ['Prior chapter foundational definitions'],
      },
    };
  }

  async generateAdaptiveStep(context: {
    lesson: Lesson;
    stepOrder: number;
    targetMode: AdaptiveMode;
    studentDoubt?: string;
  }): Promise<{ explanation: string; supplementaryBlock?: ContentBlock }> {
    const fixture = ALL_BENCHMARK_FIXTURES.find((f) => f.lesson.id === context.lesson.id);
    if (fixture?.adaptiveSteps?.[context.stepOrder]?.[context.targetMode]) {
      return fixture.adaptiveSteps[context.stepOrder]![context.targetMode]!;
    }

    const isTamil = context.lesson.language === 'ta';
    const concept = context.lesson.detectedConcept;
    const step = context.lesson.steps.find((s) => s.order === context.stepOrder) || context.lesson.steps[0];
    const firstAnalogy = context.lesson.analogies?.[0];
    const firstExample = context.lesson.examples?.[0];
    const exampleText =
      firstExample?.blocks.find((b) => b.type === 'text')?.type === 'text'
        ? (firstExample.blocks.find((b) => b.type === 'text') as { type: 'text'; content: string }).content
        : '';

    if (context.targetMode === 'simplified') {
      return {
        explanation: isTamil
          ? `எளிய விளக்கம் (${step?.title || concept}): "${concept}" என்பதை அன்றாட வாழ்க்கையில் நடக்கும் சாதாரண நிகழ்வாக நினைத்துப் பாருங்கள். கடினமான சொற்களைத் தவிர்த்து, ஒரு பொருள் மற்றொன்றின் மீது ஏற்படுத்தும் மாற்றத்தை மட்டும் கவனியுங்கள்.`
          : `In everyday terms (${step?.title || concept}): Strip away technical jargon and look at what is actually happening step by step in "${concept}". ${context.lesson.bigIdea.summary}`,
      };
    }

    if (context.targetMode === 'analogy_focused') {
      return {
        explanation: isTamil
          ? firstAnalogy
            ? `உவமை மூலம் புரிந்துகொள்வோம் — ${firstAnalogy.analogy}: ${firstAnalogy.explanation}`
            : `எளிய உவமை: "${concept}" என்பதை ஒரு குழு விளையாட்டில் அனைவரும் தங்கள் பங்கைச் சரியாகச் செய்வது போல நினைத்துப் பாருங்கள்.`
          : firstAnalogy
            ? `Think of it through this familiar analogy (${firstAnalogy.analogy}): ${firstAnalogy.explanation}`
            : `Analogy view: Imagine "${concept}" as parts of a balanced team where changing one part directly shapes what happens next.`,
      };
    }

    if (context.targetMode === 'visual_focused') {
      return {
        explanation: isTamil
          ? `காட்சிப் பார்வை: உங்கள் மனதில் "${concept}" நிகழ்வை ஒரு படமாக வரைந்து பாருங்கள் — முதலில் என்ன தொடங்குகிறது, நடுவில் என்ன மாறுகிறது, இறுதியில் என்ன விளைவு கிடைக்கிறது என்பதை வரிசையாகப் பாருங்கள்.`
          : `Mental picture for "${concept}": Trace the sequence visually from input/cause on the left to the resulting state/effect on the right, paying attention to direction and labels.`,
      };
    }

    if (context.targetMode === 'worked_example_focused') {
      return {
        explanation: isTamil
          ? exampleText
            ? `செயல்முறை உதாரணம்: ${exampleText}`
            : `எடுத்துக்காட்டு அணுகுமுறை: "${concept}" தொடர்பான ஒரு எளிய கணக்கு அல்லது சூழலை எடுத்துக்கொண்டு, கொடுக்கப்பட்ட மதிப்புகளை நேரடியாகப் பிரதியிட்டு விடையைச் சரிபார்க்கவும்.`
          : exampleText
            ? `Concrete worked walk-through: ${exampleText}`
            : `Concrete walk-through for "${concept}": Pick one small known case, apply the rule step by step, and verify the result makes intuitive sense.`,
      };
    }

    const prereq =
      context.lesson.adaptiveMetadata?.prerequisiteConcepts?.join(', ') ||
      (isTamil ? 'அடிப்படைப் பாடக் கருத்துகள்' : 'basic definitions from earlier chapters');

    return {
      explanation: isTamil
        ? `அடிப்படை முன்-அறிவு மீள்பார்வை: "${concept}" என்பதை முழுமையாகப் புரிய, முதலில் (${prereq}) ஆகியவற்றை நினைவுகூர்வது உதவும்.`
        : `Prerequisite check before continuing "${concept}": Make sure you are comfortable with ${prereq}, because this step builds directly on those foundations.`,
    };
  }

  async generateQuiz(lesson: Lesson): Promise<Quiz> {
    const fixture = ALL_BENCHMARK_FIXTURES.find((f) => f.lesson.id === lesson.id);
    if (fixture) {
      return fixture.quiz;
    }

    const isTamil = lesson.language === 'ta';
    const step1Title = lesson.steps[0]?.title || (isTamil ? 'முதல் படி' : 'Step 1');
    const summarySnippet = lesson.bigIdea.summary.length > 90
      ? lesson.bigIdea.summary.slice(0, 87).trimEnd() + '...'
      : lesson.bigIdea.summary;

    // Structured multi-question fallback quiz in student's language
    return {
      lessonId: lesson.id,
      questions: [
        {
          id: 'gen-q1',
          question: isTamil
            ? `"${lesson.detectedConcept}" பாடத்தின் முக்கியக் கருத்து என்ன?`
            : `What is the primary big idea behind ${lesson.detectedConcept}?`,
          options: isTamil
            ? [
                summarySnippet,
                'இதற்குப் பாடப்புத்தகத்தில் எந்தப் பயன்பாடும் இல்லை',
                'இது மனப்பாடம் செய்வதற்கான பெயர் மட்டுமே',
                'மேற்கண்ட எதுவுமில்லை',
              ]
            : [
                summarySnippet,
                'It is an arbitrary convention with no practical application',
                'It applies only when no textbook rules hold',
                'None of the above',
              ],
          correctIndex: 0,
          explanation: isTamil
            ? `முக்கியக் கருத்து: ${lesson.bigIdea.summary}`
            : `The core principle states: ${lesson.bigIdea.summary}`,
          difficulty: 'easy',
          conceptTested: lesson.detectedConcept,
          relatedStepOrder: 1,
          distractorDiagnosis: isTamil
            ? {
                '1': 'பாடக் கருத்துகளுக்கு எப்போதும் நடைமுறைப் பயன்பாடு உண்டு.',
                '2': 'முக்கியக் கருத்தின் பொருளைக் கவனிக்க வேண்டும்.',
                '3': 'முதல் விருப்பம் சரியான விளக்கத்தைத் தருகிறது.',
              }
            : {
                '1': 'Every syllabus concept has real reasoning and application behind it.',
                '2': 'Look back at Step 1 to connect the definition with its reasoning.',
                '3': 'Option A accurately summarizes the lesson’s Big Idea.',
              },
        },
        {
          id: 'gen-q2',
          question: isTamil
            ? `"${step1Title}" பகுதியை எவ்வாறு தெளிவாகப் புரிந்துகொள்வது சிறந்தது?`
            : `What is the best study approach when working through "${step1Title}"?`,
          options: isTamil
            ? [
                'அடிப்படைக் காரணத்தையும் உதாரணத்தையும் இணைத்துப் படிப்பது',
                'விளக்கத்தைப் படிக்காமல் பதிலை மட்டும் மனப்பாடம் செய்வது',
                'எடுத்துக்காட்டுகளைத் தவிர்ப்பது',
                'அலகுகள் மற்றும் நிபந்தனைகளைப் புறக்கணிப்பது',
              ]
            : [
                'Connect why the principle works with a concrete example',
                'Memorize final lines without checking why they hold',
                'Skip worked examples completely',
                'Ignore conditions and units in the question',
              ],
          correctIndex: 0,
          explanation: isTamil
            ? 'அடிப்படைக் காரணத்தையும் நடைமுறை உதாரணத்தையும் இணைத்துப் படிப்பதே நீடித்த புரிதலைத் தரும்.'
            : 'Connecting the underlying principle to concrete examples helps you solve unfamiliar exam problems accurately.',
          difficulty: 'easy',
          conceptTested: lesson.detectedTopic,
          relatedStepOrder: 2,
          distractorDiagnosis: isTamil
            ? {
                '1': 'மனப்பாடம் செய்தால் புதிய கேள்விகளுக்கு விடையளிப்பது கடினமாகும்.',
                '2': 'உதாரணங்கள் கருத்தை உறுதியாகப் புரிய உதவும்.',
                '3': 'நிபந்தனைகளைத் தவறவிடுவது பிழைகளுக்கு வழிவகுக்கும்.',
              }
            : {
                '1': 'Rote memorization breaks down as soon as question numbers or wording change.',
                '2': 'Worked examples test whether you truly understand each step.',
                '3': 'Missing conditions or units is one of the most common exam mistakes.',
              },
        },
      ],
    };
  }

  async answerQuestion(
    lesson: Lesson,
    question: string,
    _history: Array<{ question: string; answer: string }>
  ): Promise<{ answer: string; relatedStepOrder?: number }> {
    const lowerQ = question.toLowerCase();
    const wantsTamil = /\btamil\b|தமிழ்|தமிழில்/.test(lowerQ);
    const isTamil = lesson.language === 'ta' || wantsTamil;

    // 1. Match fixture sample Q&A using meaningful keyword overlap (unless user explicitly requested Tamil translation)
    const fixture = !wantsTamil
      ? ALL_BENCHMARK_FIXTURES.find((f) => f.lesson.id === lesson.id)
      : undefined;
    if (fixture?.sampleQA && fixture.sampleQA.length > 0) {
      const qWords = lowerQ.split(/\W+/).filter((w) => w.length > 3);
      let bestMatch: (typeof fixture.sampleQA)[number] | null = null;
      let bestScore = 0;

      for (const qa of fixture.sampleQA) {
        const qaLower = qa.question.toLowerCase();
        if (qaLower.includes(lowerQ.slice(0, 15)) || lowerQ.includes(qaLower.slice(0, 15))) {
          return { answer: qa.answer, relatedStepOrder: qa.relatedStepOrder };
        }
        const overlap = qWords.filter((w) => qaLower.includes(w)).length;
        if (overlap > bestScore) {
          bestScore = overlap;
          bestMatch = qa;
        }
      }
      if (bestMatch && bestScore >= 2) {
        return { answer: bestMatch.answer, relatedStepOrder: bestMatch.relatedStepOrder };
      }
    }

    // 2. Find the most relevant step in the active lesson
    const qTokens = lowerQ.split(/\s+/).filter((w) => w.length > 2);
    let matchedStep = lesson.steps[0];
    let bestStepOverlap = -1;

    for (const step of lesson.steps) {
      const stepText = [
        step.title,
        ...step.blocks.map((b) => (b.type === 'text' || b.type === 'highlight' ? b.content : '')),
        ...(step.keyTerms || []).map((k) => `${k.term} ${k.definition}`),
      ]
        .join(' ')
        .toLowerCase();

      const overlap = qTokens.filter((tok) => stepText.includes(tok)).length;
      if (overlap > bestStepOverlap) {
        bestStepOverlap = overlap;
        matchedStep = step;
      }
    }

    const asksAnother = /\b(another|more|different|second)\b|மற்றொரு|வேறொரு/.test(lowerQ);
    const asksExample = /\b(example|real|life|daily|use|apply)\b|உதாரணம்|நடைமுறை/.test(lowerQ);
    const asksSimpler = /\b(simpler|simple|easy|easier|part|step)\b|எளிமையாக|எளிய|பகுதி/.test(lowerQ);
    const asksWhy = /\b(why|how|reason|explain)\b|ஏன்|எப்படி/.test(lowerQ);

    const stepSummary =
      matchedStep?.blocks.find((b) => b.type === 'text')?.type === 'text'
        ? (matchedStep.blocks.find((b) => b.type === 'text') as { type: 'text'; content: string }).content
        : lesson.bigIdea.summary;
    const analogy = lesson.analogies?.[0];
    const example =
      asksAnother && lesson.examples.length > 1 ? lesson.examples[1] : lesson.examples?.[0];
    const exampleText =
      example?.blocks.find((b) => b.type === 'text')?.type === 'text'
        ? (example.blocks.find((b) => b.type === 'text') as { type: 'text'; content: string }).content
        : '';

    if (wantsTamil && lesson.language === 'en') {
      const tamilSubjectMap: Record<string, string> = {
        mathematics: 'கணிதம்',
        physics: 'இயற்பியல்',
        chemistry: 'வேதியியல்',
        biology: 'உயிரியல்',
        history: 'வரலாறு',
        geography: 'புவியியல்',
        literature: 'இலக்கியம்',
        grammar: 'இலக்கணம்',
      };
      const taSubject = tamilSubjectMap[lesson.detectedSubject] || lesson.detectedSubject;
      return {
        answer:
          `தமிழ் விளக்கம் (${taSubject} — "${lesson.detectedConcept}"):\n\n` +
          `இந்தப் பாடத்தின் முக்கியக் கருத்து: ${lesson.bigIdea.title}.\n\n` +
          `சுருக்கமாகப் புரிந்துகொள்ள: ${lesson.bigIdea.summary}` +
          (analogy
            ? `\n\nஎளிய உவமை (${analogy.analogy}): ${analogy.explanation}`
            : '') +
          `\n\nமேலும் விவரங்களுக்குப் பாடத்தின் படி ${matchedStep?.order || 1}-ஐப் பார்க்கவும்.`,
        relatedStepOrder: matchedStep?.order || 1,
      };
    }

    if (isTamil) {
      if (asksExample && (exampleText || lesson.realWorldConnection)) {
        return {
          answer:
            asksAnother && lesson.realWorldConnection
              ? `"${lesson.detectedConcept}" என்பதற்கான மற்றுமொரு நடைமுறை உதாரணம்: ${lesson.realWorldConnection}`
              : `"${lesson.detectedConcept}" பாடத்திற்கான உதாரணம் (${example?.title}): ${exampleText}`,
          relatedStepOrder: matchedStep?.order || 1,
        };
      }
      if (asksSimpler && analogy) {
        return {
          answer: `"${lesson.detectedConcept}" என்பதை மிக எளிமையாகப் புரிந்துகொள்ள:\n\nஉவமை — ${analogy.analogy}: ${analogy.explanation}\n\nசுருக்கமாக: ${lesson.bigIdea.summary}`,
          relatedStepOrder: matchedStep?.order || 1,
        };
      }
      if (asksWhy && analogy) {
        return {
          answer: `"${lesson.detectedConcept}" ஏன் இவ்வாறு செயல்படுகிறது என்பதைப் புரிய இந்த உவமையைப் பாருங்கள் (${analogy.analogy}): ${analogy.explanation}\n\nமேலும் படி ${matchedStep?.order || 1}-இல் (${matchedStep?.title || ''}) இதைப் பார்க்கலாம்.`,
          relatedStepOrder: matchedStep?.order || 1,
        };
      }
      return {
        answer: `"${lesson.detectedConcept}" பற்றிய உங்கள் கேள்விக்கு விடை:\n\n${lesson.bigIdea.summary}\n\nபடி ${matchedStep?.order || 1} (${matchedStep?.title || ''}): ${stepSummary.slice(0, 260)}`,
        relatedStepOrder: matchedStep?.order || 1,
      };
    }

    if (asksExample && (exampleText || lesson.realWorldConnection)) {
      if (asksAnother && lesson.examples.length <= 1 && lesson.realWorldConnection) {
        return {
          answer: `Here is another way "${lesson.detectedConcept}" appears in real life: ${lesson.realWorldConnection}`,
          relatedStepOrder: matchedStep?.order || 1,
        };
      }
      return {
        answer: `Here is how "${lesson.detectedConcept}" works in practice (${example?.title}): ${exampleText}`,
        relatedStepOrder: matchedStep?.order || 1,
      };
    }

    if (asksSimpler) {
      return {
        answer:
          `In simple terms, "${lesson.detectedConcept}" means: ${lesson.bigIdea.summary}` +
          (analogy ? `\n\nThink of "${analogy.analogy}": ${analogy.explanation}` : ''),
        relatedStepOrder: matchedStep?.order || 1,
      };
    }

    if (asksWhy && analogy) {
      return {
        answer: `Great question about "${lesson.detectedConcept}". ${lesson.bigIdea.summary} Think of it like "${analogy.analogy}": ${analogy.explanation}`,
        relatedStepOrder: matchedStep?.order || 1,
      };
    }

    return {
      answer: `Regarding "${lesson.detectedConcept}" (${matchedStep ? `Step ${matchedStep.order}: ${matchedStep.title}` : 'Core Concept'}): ${stepSummary.slice(0, 320)}${stepSummary.length > 320 ? '...' : ''}`,
      relatedStepOrder: matchedStep?.order || 1,
    };
  }
}
