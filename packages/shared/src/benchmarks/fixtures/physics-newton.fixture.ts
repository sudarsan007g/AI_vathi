import { BenchmarkFixture } from './types';

export const PHYSICS_NEWTON_FIXTURE: BenchmarkFixture = {
  id: 'benchmark-physics-newton',
  subjectKey: 'physics',
  title: "Newton's Third Law of Motion",
  rawInput: "Explain Newton's third law.",
  classification: {
    detectedSubject: 'physics',
    confidence: 0.99,
    detectedTopic: 'Laws of Motion',
    detectedConcept: "Newton's Third Law (Action & Reaction)",
    contentType: 'definition_concept',
    suggestedStrategy: 'conceptual_analogy_visual',
    difficulty: 'foundational',
    prerequisites: ['Concept of force as a push or pull', 'Vector direction'],
    likelyMisconceptions: ['Action and reaction forces cancel each other out to zero net force'],
    reasoning: "Input requests conceptual explanation and visual intuition for Newton's 3rd Law of Motion.",
  },
  teachingPlan: {
    id: 'b2222222-2222-4222-a222-222222222222',
    subject: 'physics',
    strategyId: 'conceptual_analogy_visual',
    targetClass: 9,
    language: 'en',
    coreConcept: 'Forces always occur in matched pairs: whenever Object A exerts a force on Object B, Object B exerts an equal and opposite force back on Object A simultaneously on two different bodies.',
    pedagogicalApproach: 'Everyday physical intuition (pushing against a wall) leading into vector arrows and resolution of the net-force misconception.',
    stepOutlines: [
      {
        order: 1,
        goal: 'Define Newton’s Third Law and explain that isolated single forces do not exist in the universe.',
        explanationDepth: 'intuitive',
        visualTypeSuggested: 'force_arrow_diagram',
      },
      {
        order: 2,
        goal: 'Address why action and reaction never cancel: they act on two entirely distinct bodies.',
        explanationDepth: 'formal',
      },
    ],
    recommendedVisual: {
      type: 'force_arrow_diagram',
      purpose: 'Highlight equal magnitude, opposite direction vectors acting on separate free-body diagrams.',
    },
    primaryAnalogy: {
      familiarAnchor: 'Stepping off a small rowboat onto a dock',
      mapping: 'As your foot pushes the boat backward, the boat pushes your body forward onto the shore.',
    },
    potentialStudentMisconceptions: [
      {
        misconception: 'If forces are equal and opposite, why do objects accelerate instead of canceling to zero?',
        correctionStrategy: 'Show that to cancel to zero, forces must act on the SAME body. In Newton 3, each body experiences only ONE of the forces.',
      },
    ],
  },
  lesson: {
    id: '7b9f848b-3e5e-4c74-a0c3-f09d84ef4691',
    detectedSubject: 'physics',
    detectedTopic: 'Forces and Laws of Motion',
    detectedConcept: "Newton's Third Law of Motion",
    contentType: 'definition_concept',
    classLevel: 9,
    board: 'cbse',
    language: 'en',
    teachingStrategy: 'conceptual_analogy_visual',
    bigIdea: {
      title: 'Forces always come in matched, simultaneous pairs',
      summary:
        'To every action, there is always an equal and opposite reaction. You cannot push something without it pushing right back on you with the exact same strength.',
    },
    steps: [
      {
        order: 1,
        title: 'Forces are Two-Way Interactions',
        blocks: [
          {
            type: 'text',
            content: 'Whenever one object exerts a force on another object, the second object instantly exerts an equal and opposite force back on the first. In mathematical vector terms:',
          },
          {
            type: 'equation',
            equations: [
              {
                latex: '\\vec{F}_{AB} = -\\vec{F}_{BA}',
                description: 'The force exerted by body A on body B is equal in magnitude and opposite in sign to the force exerted by B on A.',
              },
            ],
          },
          {
            type: 'visual',
            visualType: 'force_arrow_diagram',
            caption: 'Action-reaction force interaction between two interacting bodies',
            config: {
              objectLabel: 'Swimmer & Water',
              forces: [
                { direction: 'left', magnitude: '50 N', label: 'Action: Swimmer pushes water backward' },
                { direction: 'right', magnitude: '50 N', label: 'Reaction: Water pushes swimmer forward' },
              ],
            },
          },
        ],
        keyTerms: [
          { term: 'Action Force', definition: 'The initial force applied by Object A onto Object B.' },
          { term: 'Reaction Force', definition: 'The simultaneous opposing force exerted by Object B back onto Object A.' },
        ],
      },
      {
        order: 2,
        title: 'Why Don’t These Forces Cancel Out to Zero?',
        blocks: [
          {
            type: 'text',
            content: 'This is the most common doubt among physics students! Two forces only cancel to zero if they act on the EXACT SAME object (like two people pushing the same carton from opposite sides). In Newton’s Third Law, the action acts on Object B, while the reaction acts on Object A. Because each object only feels one force, both objects can accelerate!',
          },
          {
            type: 'highlight',
            variant: 'remember',
            content: 'Action and reaction never act on the same body. They act on two different bodies simultaneously.',
          },
        ],
      },
    ],
    examples: [
      {
        title: 'Rocket Propulsion in Deep Space',
        blocks: [
          {
            type: 'text',
            content: 'A rocket in deep space accelerates because its engines push burning exhaust gases backward with tremendous force (Action). The exhaust gases push the rocket forward with equal force (Reaction), without needing any air or ground to push against.',
          },
        ],
      },
    ],
    analogies: [
      {
        analogy: 'Walking across a solid floor',
        explanation: 'Your foot pushes backward against the floor tiles; the solid floor pushes your body forward. If you try walking on frictionless wet ice, you slip because the floor cannot push back effectively.',
      },
    ],
    realWorldConnection: 'Swimming, bird flight, walking, and spacecraft propulsion all function solely because of Newton’s third law.',
    summary: 'Single isolated forces do not exist in nature. Every interaction produces two equal and opposite forces acting on two different bodies.',
    adaptiveMetadata: {
      currentLevel: 'standard',
      simplificationCount: 0,
      prerequisiteConcepts: ['Force vectors', 'Mass and acceleration'],
    },
  },
  quiz: {
    lessonId: '7b9f848b-3e5e-4c74-a0c3-f09d84ef4691',
    questions: [
      {
        id: 'pq1',
        question: "Why don't action and reaction forces cancel each other out to zero?",
        options: [
          'Because they act on two different objects simultaneously',
          'Because one force happens a millisecond after the other',
          'Because reaction force is slightly weaker than action force',
          'Because gravity cancels out one of the forces',
        ],
        correctIndex: 0,
        explanation: 'For forces to cancel each other into a net force of zero, both forces must be applied to the same body. Action and reaction act on two different bodies.',
        difficulty: 'medium',
        conceptTested: 'Two-Body Force Interaction',
        distractorDiagnosis: {
          '1': 'Misconception: believed forces occur in a sequential cause-and-effect delay.',
          '2': 'Misconception: assumed reaction is weaker due to friction.',
          '3': 'Irrelevant force attribution.',
        },
      },
      {
        id: 'pq2',
        question: 'When a horse pulls a cart, what is the reaction force to the horse’s pull on the cart?',
        options: [
          'The cart pulling backward on the horse',
          'The ground pushing forward on the horse’s hooves',
          'The friction of the wheels on the road',
          'The weight of the horse pressing down',
        ],
        correctIndex: 0,
        explanation: 'The action is (Horse pulls Cart). The exact Newton 3 reaction is (Cart pulls Horse) with equal force in the opposite direction.',
        difficulty: 'medium',
        conceptTested: 'Action-Reaction Identification',
        distractorDiagnosis: {
          '1': 'Confused horse-ground interaction with horse-cart interaction.',
          '2': 'Confused external friction with the paired internal reaction force.',
          '3': 'Confused vertical gravitational weight with horizontal pulling force.',
        },
      },
      {
        id: 'pq3',
        question: 'How do rocket engines accelerate forward in the vacuum of deep space?',
        options: [
          'By pushing backward against the expelled exhaust gas particles',
          'By pushing against the surrounding atmosphere',
          'By reflecting sunlight off solar panels',
          'By turning off gravity',
        ],
        correctIndex: 0,
        explanation: 'The rocket exerts a backward force on the gas; the gas exerts an equal forward force on the rocket.',
        difficulty: 'easy',
        conceptTested: 'Newton Third Law in Vacuum',
        distractorDiagnosis: {
          '1': 'Common error: believed rockets need air or atmosphere to push against.',
          '2': 'Confused solar sail radiation pressure with rocket combustion thrust.',
          '3': 'Nonsensical premise.',
        },
      },
    ],
  },
  adaptiveSteps: {
    1: {
      simplified: {
        explanation: 'Hold your hands together and press your left palm against your right palm as hard as you can. Can your left hand push without feeling pressure on your right hand? No! You can never have a push in one direction without an equal push back. That is Newton’s Third Law.',
      },
    },
  },
};
