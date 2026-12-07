import { BenchmarkFixture } from './types';

export const CHEMISTRY_ACID_METAL_FIXTURE: BenchmarkFixture = {
  id: 'benchmark-chemistry-acid-metal',
  subjectKey: 'chemistry',
  title: 'Reaction of Metals with Dilute Acids',
  rawInput: 'Explain why metals react with acids.',
  classification: {
    detectedSubject: 'chemistry',
    confidence: 0.98,
    detectedTopic: 'Acids, Bases and Metals',
    detectedConcept: 'Metal-Acid Reaction & Hydrogen Displacement',
    contentType: 'scientific_experiment_process',
    suggestedStrategy: 'macroscopic_to_microscopic',
    difficulty: 'intermediate',
    prerequisites: ['Reactivity series', 'Acids contain H+ ions', 'Valency and electron transfer'],
    likelyMisconceptions: ['All metals react with acids at the same violent rate'],
    reasoning: 'Input asks for chemical explanation of metal single-displacement reactions with acid releasing hydrogen.',
  },
  teachingPlan: {
    id: 'b3333333-3333-4333-a333-333333333333',
    subject: 'chemistry',
    strategyId: 'macroscopic_to_microscopic',
    targetClass: 10,
    language: 'en',
    coreConcept: 'Metals positioned above hydrogen in the reactivity series displace hydrogen ions from acids, forming metal salts and releasing hydrogen gas ($H_2$).',
    pedagogicalApproach: 'Lab observation (effervescence of bubbles) to atomic electron transfer (oxidation-reduction).',
    stepOutlines: [
      {
        order: 1,
        goal: 'Examine the macroscopic observation: bubbling gas when zinc granules enter dilute hydrochloric acid.',
        explanationDepth: 'intuitive',
        visualTypeSuggested: 'chemical_equation',
      },
      {
        order: 2,
        goal: 'Explain the microscopic electron transfer: metal atoms lose electrons to H+ ions.',
        explanationDepth: 'formal',
      },
    ],
    recommendedVisual: {
      type: 'chemical_equation',
      purpose: 'Balanced chemical equation plate showing reactants yielding zinc chloride and hydrogen gas.',
    },
    primaryAnalogy: {
      familiarAnchor: 'A stronger runner taking the baton in a relay race',
      mapping: 'Because zinc is chemically more reactive than hydrogen, it displaces hydrogen from the chlorine bond.',
    },
    potentialStudentMisconceptions: [
      {
        misconception: 'Gold and copper also bubble furiously when dipped in dilute hydrochloric acid.',
        correctionStrategy: 'Show the reactivity series: metals below hydrogen (Cu, Ag, Au, Pt) do not displace hydrogen from dilute acids.',
      },
    ],
  },
  lesson: {
    id: 'a0000003-0000-4000-8000-000000000003',
    detectedSubject: 'chemistry',
    detectedTopic: 'Chemical Reactions',
    detectedConcept: 'Reactions of Metals with Dilute Acids',
    contentType: 'scientific_experiment_process',
    classLevel: 10,
    board: 'cbse',
    language: 'en',
    teachingStrategy: 'macroscopic_to_microscopic',
    bigIdea: {
      title: 'Reactive metals displace hydrogen from acids to form salts and hydrogen gas',
      summary:
        'When an active metal meets a dilute acid, the metal atoms give up valence electrons to hydrogen ions ($H^+$), forming a metal salt and bubbling out pure hydrogen gas ($H_2$).',
    },
    steps: [
      {
        order: 1,
        title: 'The Displacement Reaction & Pop Sound',
        blocks: [
          {
            type: 'text',
            content: 'When zinc granules are dropped into a test tube containing dilute hydrochloric acid ($HCl$), rapid fizzing (effervescence) begins immediately. If you bring a burning splinter near the mouth of the test tube, the escaping gas burns with a distinctive "pop" sound — proving it is hydrogen gas.',
          },
          {
            type: 'equation',
            equations: [
              {
                latex: '\\text{Metal} + \\text{Dilute Acid} \\rightarrow \\text{Salt} + \\text{Hydrogen Gas}',
                description: 'General word equation for reactive metals and dilute mineral acids.',
              },
            ],
          },
          {
            type: 'visual',
            visualType: 'chemical_equation',
            caption: 'Balanced single displacement reaction of Zinc with Hydrochloric Acid',
            config: {
              reactants: [
                { formula: 'Zn', name: 'Zinc Granules', state: 'solid', coefficient: 1 },
                { formula: 'HCl', name: 'Hydrochloric Acid', state: 'aqueous', coefficient: 2 },
              ],
              products: [
                { formula: 'ZnCl_2', name: 'Zinc Chloride', state: 'aqueous', coefficient: 1 },
                { formula: 'H_2', name: 'Hydrogen Gas', state: 'gas', coefficient: 1 },
              ],
              isBalanced: true,
            },
          },
        ],
        keyTerms: [
          { term: 'Single Displacement', definition: 'A reaction where a more reactive element displaces a less reactive element from its compound.' },
          { term: 'Effervescence', definition: 'The rapid formation and release of gas bubbles from a liquid solution.' },
        ],
      },
      {
        order: 2,
        title: 'The Reactivity Series Gatekeeper',
        blocks: [
          {
            type: 'text',
            content: 'Not every metal can react with dilute acids! A metal can only displace hydrogen if it is ranked HIGHER than hydrogen in the Reactivity Series ($K > Na > Ca > Mg > Al > Zn > Fe > Pb > [H] > Cu > Ag > Au$). Copper ($Cu$) and Gold ($Au$) sit below hydrogen and therefore produce NO reaction with dilute hydrochloric acid.',
          },
          {
            type: 'highlight',
            variant: 'remember',
            content: 'Only metals above Hydrogen in the reactivity series can displace H+ ions from dilute non-oxidizing acids.',
          },
        ],
      },
    ],
    examples: [
      {
        title: 'Magnesium Ribbon Reaction',
        blocks: [
          {
            type: 'text',
            content: '$Mg(s) + 2HCl(aq) \\rightarrow MgCl_2(aq) + H_2(g)$. Magnesium reacts much faster than zinc because it lies higher up in the reactivity series.',
          },
        ],
      },
    ],
    analogies: [
      {
        analogy: 'Musical chairs or seating priority',
        explanation: 'Zinc has a stronger chemical pull for chlorine than hydrogen does. When zinc arrives, it takes chlorine’s seat, kicking hydrogen out into the air as free gas.',
      },
    ],
    realWorldConnection: 'This is why acidic foods like pickles, curd, and tomato chutney must NEVER be stored in brass, copper, or aluminium containers — the acid reacts with the metal, creating toxic metallic salts.',
    summary: 'Metals above hydrogen in the reactivity series donate electrons to hydrogen ions in acids, producing metal salts and hydrogen gas.',
    adaptiveMetadata: {
      currentLevel: 'standard',
      simplificationCount: 0,
      prerequisiteConcepts: ['Acids contain H+ ions', 'Reactivity Series'],
    },
  },
  quiz: {
    lessonId: 'a0000003-0000-4000-8000-000000000003',
    questions: [
      {
        id: 'cq1',
        question: 'Which gas is evolved when zinc granules react with dilute hydrochloric acid?',
        options: ['Hydrogen gas (H₂)', 'Oxygen gas (O₂)', 'Carbon dioxide (CO₂)', 'Chlorine gas (Cl₂)'],
        correctIndex: 0,
        explanation: 'Active metals displace hydrogen from acids, evolving hydrogen gas (H₂) which burns with a "pop" sound.',
        difficulty: 'easy',
        conceptTested: 'Gaseous Reaction Product',
        distractorDiagnosis: {
          '1': 'Confused with decomposition of hydrogen peroxide.',
          '2': 'Confused with metal carbonate reactions.',
          '3': 'Mistook acid constituent element for evolved gas.',
        },
      },
      {
        id: 'cq2',
        question: 'Which of the following metals will NOT react with dilute hydrochloric acid?',
        options: ['Copper (Cu)', 'Magnesium (Mg)', 'Zinc (Zn)', 'Iron (Fe)'],
        correctIndex: 0,
        explanation: 'Copper lies below hydrogen in the reactivity series, so it cannot displace hydrogen from dilute HCl.',
        difficulty: 'medium',
        conceptTested: 'Reactivity Series Rules',
        distractorDiagnosis: {
          '1': 'Magnesium reacts very vigorously.',
          '2': 'Zinc reacts readily.',
          '3': 'Iron reacts steadily.',
        },
      },
      {
        id: 'cq3',
        question: 'Why should curd and pickles not be kept in copper or brass vessels?',
        options: [
          'Acids in curd react with copper/brass to form toxic metal salts',
          'Curd dries up quickly in metal pots',
          'Copper dissolves completely into liquid milk',
          'Brass cools the curd too much',
        ],
        correctIndex: 0,
        explanation: 'Lactic acid in curd and acetic acid in pickles react with copper and zinc in brass to form harmful, poisonous chemical salts.',
        difficulty: 'easy',
        conceptTested: 'Real-world Acid-Metal Hazard',
        distractorDiagnosis: {
          '1': 'Physical evaporation is not the danger.',
          '2': 'Exaggerated physical dissolution.',
          '3': 'Thermal conductivity is irrelevant to toxicity.',
        },
      },
    ],
  },
};
