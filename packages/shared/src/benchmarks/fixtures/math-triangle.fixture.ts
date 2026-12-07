import { BenchmarkFixture } from './types';

export const MATH_TRIANGLE_FIXTURE: BenchmarkFixture = {
  id: 'benchmark-math-triangle',
  subjectKey: 'mathematics',
  title: 'Area of a Triangle Derivation',
  rawInput: 'Explain why the area of a triangle is 1/2 × base × height.',
  classification: {
    detectedSubject: 'mathematics',
    confidence: 0.98,
    detectedTopic: 'Geometry & Mensuration',
    detectedConcept: 'Area of a Triangle',
    contentType: 'derivation_formula',
    suggestedStrategy: 'worked_examples',
    difficulty: 'foundational',
    prerequisites: ['Area of a rectangle (base × height)', 'Properties of parallel lines'],
    likelyMisconceptions: ['Formula applies only to right-angled triangles'],
    reasoning: 'Input asks for the geometric derivation and proof of the 1/2*b*h triangle area formula.',
  },
  teachingPlan: {
    id: 'b1111111-1111-4111-a111-111111111111',
    subject: 'mathematics',
    strategyId: 'worked_examples',
    targetClass: 9,
    language: 'en',
    coreConcept: 'Every triangle is exactly half of a enclosing parallelogram or rectangle with the same base and height.',
    pedagogicalApproach: 'Visual dissection of a rectangle followed by coordinate verification and algebraic generalization.',
    stepOutlines: [
      {
        order: 1,
        goal: 'Enclose the triangle inside a bounding rectangle with base b and height h.',
        explanationDepth: 'intuitive',
        visualTypeSuggested: 'geometry_figure',
      },
      {
        order: 2,
        goal: 'Show that the altitude splits any triangle into two right triangles, each half of its corresponding rectangular box.',
        explanationDepth: 'formal',
      },
      {
        order: 3,
        goal: 'Calculate a numerical worked example using standard dimensions.',
        explanationDepth: 'applied',
      },
    ],
    recommendedVisual: {
      type: 'geometry_figure',
      purpose: 'Dissecting a rectangle into two congruent triangles sharing identical base and perpendicular height.',
    },
    primaryAnalogy: {
      familiarAnchor: 'Cutting a rectangular sandwich diagonally across its corners',
      mapping: 'Each triangular half has exactly half the area of the whole sandwich ($Area = \\frac{1}{2} \\times \\text{base} \\times \\text{height}$).',
    },
    potentialStudentMisconceptions: [
      {
        misconception: 'The formula only works when the triangle has a 90-degree corner (right-angled).',
        correctionStrategy: 'Drop an altitude from the apex to show that any acute or obtuse triangle can be partitioned into complementary right triangles.',
      },
    ],
  },
  lesson: {
    id: 'a0000001-0000-4000-8000-000000000001',
    detectedSubject: 'mathematics',
    detectedTopic: 'Geometry',
    detectedConcept: 'Area of a Triangle',
    contentType: 'derivation_formula',
    classLevel: 9,
    board: 'cbse',
    language: 'en',
    teachingStrategy: 'worked_examples',
    bigIdea: {
      title: 'Every triangle is exactly half of a rectangle with the same base and height',
      summary:
        'No matter how slanted or skewed a triangle looks, you can always wrap it in a rectangle of base b and perpendicular height h. The triangle always occupies exactly 50% of that rectangular area.',
    },
    steps: [
      {
        order: 1,
        title: 'The Rectangle Bisector Principle',
        blocks: [
          {
            type: 'text',
            content: 'Take a rectangle with width $b$ (base) and height $h$. Its total area is $A_{rect} = b \\times h$. If you draw a single diagonal from one corner to the opposite corner, you cut the rectangle into two identical, congruent right-angled triangles.',
          },
          {
            type: 'equation',
            equations: [
              {
                latex: 'A = \\frac{1}{2} \\times b \\times h',
                description: 'The area of either triangular half is precisely half of the full rectangle.',
              },
            ],
          },
          {
            type: 'visual',
            visualType: 'geometry_figure',
            caption: 'Rectangle ABCD bisected along diagonal AC into two congruent triangles',
            config: {
              figureType: 'triangle',
              dimensions: { base: 10, height: 6 },
              labels: { A: 'Base (b)', B: 'Height (h)', Area: '1/2 × b × h' },
            },
          },
        ],
        keyTerms: [
          { term: 'Base (b)', definition: 'The chosen bottom side of the triangle on which it rests.' },
          { term: 'Perpendicular Height (h)', definition: 'The 90-degree straight line distance from the base up to the opposite apex vertex.' },
        ],
      },
      {
        order: 2,
        title: 'Does this apply to non-right triangles?',
        blocks: [
          {
            type: 'text',
            content: 'Yes! For any triangle, drop a perpendicular line (the altitude) from the top corner down to the base line. This splits the triangle into two separate right-angled triangles. Each smaller triangle is exactly half of its enclosing rectangle. Adding both halves together still totals $\\frac{1}{2} \\times b \\times h$.',
          },
          {
            type: 'highlight',
            variant: 'remember',
            content: 'Height must always be perpendicular (at 90 degrees) to the base line. Never use the slanted edge length as the height!',
          },
        ],
      },
    ],
    examples: [
      {
        title: 'Worked Example: Acute Triangle',
        blocks: [
          {
            type: 'text',
            content: 'A triangular road sign has a base $b = 12\\text{ cm}$ and perpendicular height $h = 7\\text{ cm}$. Calculate its surface area.',
          },
          {
            type: 'equation',
            equations: [
              {
                latex: 'A = \\frac{1}{2} \\times 12 \\times 7 = 6 \\times 7 = 42\\text{ cm}^2',
                description: 'Multiply base and height, then take half.',
              },
            ],
          },
        ],
      },
    ],
    analogies: [
      {
        analogy: 'Cutting a slice of toast or sandwich diagonally',
        explanation: 'A rectangular sandwich has area base × height. One diagonal slice yields two equal triangular sandwiches, each with half the original bread area.',
      },
    ],
    realWorldConnection: 'Engineers designing triangular roof trusses and surveyors calculating land plots rely on this formula to divide complex polygons into measurable triangles.',
    summary: 'The area of any triangle is always one-half the product of its base and perpendicular height because it occupies half the space of a bounding parallelogram.',
    adaptiveMetadata: {
      currentLevel: 'standard',
      simplificationCount: 0,
      prerequisiteConcepts: ['Area of rectangle', 'Perpendicular lines'],
    },
  },
  quiz: {
    lessonId: 'a0000001-0000-4000-8000-000000000001',
    questions: [
      {
        id: 'mq1',
        question: 'Why does the factor 1/2 appear in the triangle area formula?',
        options: [
          'Because any triangle occupies exactly half the area of a rectangle with the same base and height',
          'Because a triangle has only half as many sides as a square',
          'Because the height is always half of the base',
          'Because mathematicians decided it by convention',
        ],
        correctIndex: 0,
        explanation: 'Any triangle can be shown to be exactly half of an enclosing parallelogram or rectangle sharing the same base and perpendicular height.',
        difficulty: 'easy',
        conceptTested: 'Geometric Derivation Principle',
        distractorDiagnosis: {
          '1': 'Confused number of sides with two-dimensional geometric area space.',
          '2': 'Confused height value with geometric fraction multiplier.',
          '3': 'Assumed formula was arbitrary rather than derived from coordinate space.',
        },
      },
      {
        id: 'mq2',
        question: 'What is the area of a triangle with base = 14 cm and perpendicular height = 5 cm?',
        options: ['70 cm²', '35 cm²', '19 cm²', '49 cm²'],
        correctIndex: 1,
        explanation: 'Area = 1/2 × 14 × 5 = 7 × 5 = 35 cm².',
        difficulty: 'easy',
        conceptTested: 'Formula Substitution',
        distractorDiagnosis: {
          '0': 'Forgot to multiply by 1/2 (calculated base × height).',
          '2': 'Added base and height instead of multiplying.',
          '3': 'Multiplied by wrong factor.',
        },
      },
      {
        id: 'mq3',
        question: 'Which measurement must be used as the "height" in the formula?',
        options: [
          'The length of the longest slanted side',
          'The perpendicular distance from the base line to the opposite vertex',
          'The average of all three side lengths',
          'Half the perimeter',
        ],
        correctIndex: 1,
        explanation: 'Height must always be measured at a 90-degree right angle (perpendicular) to the chosen base line.',
        difficulty: 'medium',
        conceptTested: 'Perpendicular Height Invariant',
        distractorDiagnosis: {
          '0': 'Common misconception: mistook the slanted side for true perpendicular height.',
          '2': 'Confused height with mean dimension.',
          '3': 'Confused area with semi-perimeter.',
        },
      },
    ],
  },
  adaptiveSteps: {
    1: {
      simplified: {
        explanation: 'Think of a square piece of paper. Fold it in half diagonally corner to corner. You get two identical triangles! The triangle is obviously half of the square ($1/2 \\times \\text{length} \\times \\text{width}$). That is the whole secret of the formula.',
      },
      analogy_focused: {
        explanation: 'Imagine painting a rectangular wall that is 10 feet wide and 6 feet tall. If you only paint the lower triangular half along a diagonal line, you will buy exactly half a can of paint compared to painting the whole wall.',
      },
    },
  },
  sampleQA: [
    {
      question: 'Does this formula work if the triangle is obtuse and leans way over to the side?',
      answer: 'Yes! For an obtuse triangle, extend the base line outwards with a dotted line and drop a vertical height line down from the top vertex. The formula 1/2 × base × height remains mathematically exact.',
      relatedStepOrder: 2,
    },
  ],
};
