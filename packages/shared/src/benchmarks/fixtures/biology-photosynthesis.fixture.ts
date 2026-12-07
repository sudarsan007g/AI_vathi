import { BenchmarkFixture } from './types';

export const BIOLOGY_PHOTOSYNTHESIS_FIXTURE: BenchmarkFixture = {
  id: 'benchmark-biology-photosynthesis',
  subjectKey: 'biology',
  title: 'Photosynthesis: Structure & Process',
  rawInput: 'Explain photosynthesis.',
  classification: {
    detectedSubject: 'biology',
    confidence: 0.99,
    detectedTopic: 'Life Processes (Nutrition)',
    detectedConcept: 'Photosynthesis in Green Plants',
    contentType: 'scientific_experiment_process',
    suggestedStrategy: 'structure_function_systems',
    difficulty: 'intermediate',
    prerequisites: ['Plant cell organelles (Chloroplasts)', 'Stomata gas exchange', 'Autotrophic nutrition'],
    likelyMisconceptions: ['Plants photosynthesize instead of respiring; plants do not need oxygen'],
    reasoning: 'Input requests complete biological process explanation for photosynthesis in autotrophs.',
  },
  teachingPlan: {
    id: 'b4444444-4444-4444-a444-444444444444',
    subject: 'biology',
    strategyId: 'structure_function_systems',
    targetClass: 10,
    language: 'en',
    coreConcept: 'Green plants use solar energy absorbed by chlorophyll to convert carbon dioxide and water into glucose and oxygen inside chloroplasts.',
    pedagogicalApproach: 'Structure of the chloroplast/leaf organelle linked to the light-dependent and dark reaction biochemical steps.',
    stepOutlines: [
      {
        order: 1,
        goal: 'Identify the raw materials (water, carbon dioxide, sunlight) and cellular site (chloroplast with chlorophyll).',
        explanationDepth: 'intuitive',
        visualTypeSuggested: 'biological_process',
      },
      {
        order: 2,
        goal: 'Trace the 3 core events: absorption of light, splitting of water (photolysis), and reduction of CO2 to carbohydrates.',
        explanationDepth: 'formal',
      },
    ],
    recommendedVisual: {
      type: 'biological_process',
      purpose: 'Visual stage flow of chloroplast inputs converting into stored glucose and oxygen release.',
    },
    primaryAnalogy: {
      familiarAnchor: 'A solar-powered bakery inside the leaf kitchen',
      mapping: 'Sunlight is the electrical power grid, carbon dioxide and water are flour and water, and glucose is the baked loaf of bread.',
    },
    potentialStudentMisconceptions: [
      {
        misconception: 'Plants do not breathe oxygen; they only consume carbon dioxide.',
        correctionStrategy: 'Clarify that plants respire day and night using oxygen for cellular energy, but during daytime photosynthesis produces far more oxygen than the plant consumes.',
      },
    ],
  },
  lesson: {
    id: 'a0000004-0000-4000-8000-000000000004',
    detectedSubject: 'biology',
    detectedTopic: 'Life Processes',
    detectedConcept: 'Photosynthesis in Green Plants',
    contentType: 'scientific_experiment_process',
    classLevel: 10,
    board: 'cbse',
    language: 'en',
    teachingStrategy: 'structure_function_systems',
    bigIdea: {
      title: 'Green leaves transform sunlight into chemical food for planet Earth',
      summary:
        'Photosynthesis is the autotrophic biological process by which green plants trap sunlight using chlorophyll pigment to convert carbon dioxide ($CO_2$) and water ($H_2O$) into energy-rich glucose sugar ($C_6H_{12}O_6$) and oxygen ($O_2$).',
    },
    steps: [
      {
        order: 1,
        title: 'The Raw Ingredients & Chloroplast Factory',
        blocks: [
          {
            type: 'text',
            content: 'Photosynthesis occurs inside specialized plant cell organelles called chloroplasts, which contain the green pigment chlorophyll. The plant draws water ($H_2O$) from soil through its roots and absorbs carbon dioxide ($CO_2$) from the air through microscopic leaf pores called stomata.',
          },
          {
            type: 'equation',
            equations: [
              {
                latex: '6CO_2 + 6H_2O \\xrightarrow{\\text{Sunlight, Chlorophyll}} C_6H_{12}O_6 + 6O_2',
                description: 'Overall balanced chemical equation of photosynthesis.',
              },
            ],
          },
          {
            type: 'visual',
            visualType: 'biological_process',
            caption: 'Chloroplast Input-Output Life Process Sequence',
            config: {
              title: 'Photosynthesis Ingestion and Synthesis',
              stages: [
                { stageNumber: 1, name: 'Light Absorption', description: 'Chlorophyll traps photon energy from sunlight.', keyStructure: 'Thylakoid Membrane' },
                { stageNumber: 2, name: 'Photolysis of Water', description: 'Light energy splits water into hydrogen ions, electrons, and oxygen gas.', keyStructure: 'Granum' },
                { stageNumber: 3, name: 'Carbon Fixation', description: 'Hydrogen reduces carbon dioxide into energy-storing glucose molecules.', keyStructure: 'Stroma' },
              ],
            },
          },
        ],
        keyTerms: [
          { term: 'Chloroplast', definition: 'The cellular organelle where photosynthesis takes place.' },
          { term: 'Chlorophyll', definition: 'Green pigment that traps photon light energy from sunlight.' },
          { term: 'Stomata', definition: 'Tiny pores on leaf surfaces that regulate carbon dioxide entry and oxygen exit.' },
        ],
      },
      {
        order: 2,
        title: 'The Three Sequential Events',
        blocks: [
          {
            type: 'text',
            content: '1. Absorption of light energy by chlorophyll.\n2. Conversion of light energy to chemical energy and splitting of water molecules ($H_2O \\rightarrow H^+ + e^- + O_2$).\n3. Reduction of carbon dioxide ($CO_2$) to carbohydrates (glucose).',
          },
          {
            type: 'highlight',
            variant: 'remember',
            content: 'The oxygen released during photosynthesis comes entirely from the splitting of water (H₂O), NOT from carbon dioxide!',
          },
        ],
      },
    ],
    examples: [
      {
        title: 'Desert Plants (CAM Adaptations)',
        blocks: [
          {
            type: 'text',
            content: 'Desert plants like cacti take up $CO_2$ at night when temperatures are cooler to prevent moisture loss through stomata. They store it as an intermediate acid and complete glucose synthesis during the sunny daytime.',
          },
        ],
      },
    ],
    analogies: [
      {
        analogy: 'Solar panels connected to a food pantry',
        explanation: 'Chlorophyll works just like rooftop photovoltaic solar panels: it captures light rays to generate cellular electricity (ATP), which the leaf kitchen uses to cook starch pantry reserves.',
      },
    ],
    realWorldConnection: 'Almost all biological life on Earth directly or indirectly feeds on the carbohydrates created by plant photosynthesis, while all aerobic organisms breathe the oxygen it produces.',
    summary: 'Photosynthesis converts inorganic atmospheric carbon dioxide and water into organic glucose and oxygen using light absorbed by leaf chlorophyll.',
    adaptiveMetadata: {
      currentLevel: 'standard',
      simplificationCount: 0,
      prerequisiteConcepts: ['Plant cell organelles', 'Autotrophic nutrition'],
    },
  },
  quiz: {
    lessonId: 'a0000004-0000-4000-8000-000000000004',
    questions: [
      {
        id: 'bq1',
        question: 'Where does the oxygen released into the atmosphere during photosynthesis originate from?',
        options: ['The splitting of water molecules (H₂O)', 'The breakdown of carbon dioxide (CO₂)', 'Glucose metabolism', 'Soil nitrates'],
        correctIndex: 0,
        explanation: 'Through the process of photolysis, light energy splits water molecules into protons, electrons, and free oxygen gas (O₂).',
        difficulty: 'medium',
        conceptTested: 'Photolysis Origin of Oxygen',
        distractorDiagnosis: {
          '1': 'Classic misconception: students assume oxygen comes from CO2.',
          '2': 'Glucose is the product, not source.',
          '3': 'Soil nitrates provide nitrogen for proteins, not photosynthesis oxygen.',
        },
      },
      {
        id: 'bq2',
        question: 'What is the role of chlorophyll in plant leaves?',
        options: [
          'To absorb and trap solar light energy',
          'To pump water upwards from roots',
          'To absorb carbon dioxide directly through roots',
          'To digest insects',
        ],
        correctIndex: 0,
        explanation: 'Chlorophyll pigments absorb blue and red light wavelengths from sunlight to drive the photosynthetic electron transport chain.',
        difficulty: 'easy',
        conceptTested: 'Chlorophyll Function',
        distractorDiagnosis: {
          '1': 'Xylem tissue transports water, not chlorophyll.',
          '2': 'Stomata absorb CO2 from air, not roots.',
          '3': 'Only carnivorous plants capture insects.',
        },
      },
      {
        id: 'bq3',
        question: 'Which organelle serves as the primary site of photosynthesis in plant cells?',
        options: ['Chloroplast', 'Mitochondria', 'Endoplasmic Reticulum', 'Ribosome'],
        correctIndex: 0,
        explanation: 'Photosynthesis occurs exclusively within chloroplasts containing thylakoids and stroma.',
        difficulty: 'easy',
        conceptTested: 'Organelle Identification',
        distractorDiagnosis: {
          '1': 'Mitochondria is the site of cellular respiration.',
          '2': 'ER synthesizes lipids and proteins.',
          '3': 'Ribosomes assemble proteins.',
        },
      },
    ],
  },
};
