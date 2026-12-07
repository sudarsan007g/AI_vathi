import { BenchmarkFixture } from './types';

export const GRAMMAR_NOUN_PRONOUN_FIXTURE: BenchmarkFixture = {
  id: 'benchmark-grammar-noun-pronoun',
  subjectKey: 'grammar',
  title: 'Difference Between Noun and Pronoun',
  rawInput: 'Explain the difference between a noun and a pronoun.',
  classification: {
    detectedSubject: 'grammar',
    confidence: 0.99,
    detectedTopic: 'Parts of Speech',
    detectedConcept: 'Nouns vs Pronouns & Antecedent Agreement',
    contentType: 'grammar_rule_passage',
    suggestedStrategy: 'rule_pattern_contrastive',
    difficulty: 'foundational',
    prerequisites: ['Basic sentence structure (Subject + Verb + Object)'],
    likelyMisconceptions: ['Using pronouns without establishing the antecedent noun first; vague pronoun reference'],
    reasoning: 'Input requests grammar distinction between naming words (nouns) and replacing words (pronouns).',
  },
  teachingPlan: {
    id: 'b6666666-6666-4666-a666-666666666666',
    subject: 'grammar',
    strategyId: 'rule_pattern_contrastive',
    targetClass: 6,
    language: 'en',
    coreConcept: 'A noun names a person, place, thing, or idea. A pronoun replaces a previously mentioned noun to avoid awkward and repetitive sentences.',
    pedagogicalApproach: 'Before-and-after contrastive sentences demonstrating why paragraphs sound terrible without pronouns.',
    stepOutlines: [
      {
        order: 1,
        goal: 'Define nouns (naming words) and pronouns (substitute words) side by side.',
        explanationDepth: 'intuitive',
        visualTypeSuggested: 'comparison_table',
      },
      {
        order: 2,
        goal: 'Demonstrate antecedent relationship: a pronoun must always agree with the noun it replaces.',
        explanationDepth: 'formal',
      },
    ],
    recommendedVisual: {
      type: 'comparison_table',
      purpose: 'Comparison table displaying Nouns side-by-side with their corresponding replacement Pronouns.',
    },
    primaryAnalogy: {
      familiarAnchor: 'A substitute player in a cricket match',
      mapping: 'The main batsman is the noun; when the batsman needs a runner or substitute on field, the pronoun takes their exact spot.',
    },
    potentialStudentMisconceptions: [
      {
        misconception: 'Starting a story with "He went to the market" without ever saying who "He" is.',
        correctionStrategy: 'Explain the Antecedent Rule: you must introduce the noun first before substituting it with a pronoun.',
      },
    ],
  },
  lesson: {
    id: 'a0000006-0000-4000-8000-000000000006',
    detectedSubject: 'grammar',
    detectedTopic: 'Grammar & Parts of Speech',
    detectedConcept: 'Nouns vs Pronouns',
    contentType: 'grammar_rule_passage',
    classLevel: 6,
    board: 'cbse',
    language: 'en',
    teachingStrategy: 'rule_pattern_contrastive',
    bigIdea: {
      title: 'Nouns name the world; pronouns keep speech smooth and natural',
      summary:
        'A noun is a naming word (naming people, places, animals, things, or concepts). A pronoun is a helper word that steps in to take the place of a noun so you don’t have to repeat the same name over and over again.',
    },
    steps: [
      {
        order: 1,
        title: 'Side-by-Side Comparison',
        blocks: [
          {
            type: 'text',
            content: 'Notice how repetitive English sounds without pronouns:\n*Awkward*: "Kavitha bought a bicycle because Kavitha wanted to ride Kavitha’s bicycle to Kavitha’s school."\n*Natural (using pronouns)*: "Kavitha bought a bicycle because **she** wanted to ride **it** to **her** school."',
          },
          {
            type: 'visual',
            visualType: 'comparison_table',
            caption: 'Nouns vs Pronouns Characteristics and Examples',
            config: {
              headers: ['Feature', 'Noun (Naming Word)', 'Pronoun (Replacing Word)'],
              rows: [
                { label: 'Role in Sentence', values: ['Names a specific person, place, thing, or idea', 'Replaces a previously stated noun'] },
                { label: 'Singular Examples', values: ['Ramu, Chennai, book, honesty, tiger', 'He, she, it, I, you, me, him'] },
                { label: 'Plural Examples', values: ['Students, mountains, mangoes, cities', 'They, we, them, us'] },
              ],
            },
          },
        ],
        keyTerms: [
          { term: 'Noun', definition: 'A word used to identify any of a class of people, places, or things.' },
          { term: 'Pronoun', definition: 'A word that can function by itself as a noun phrase and that refers either to the participants or to something mentioned elsewhere.' },
          { term: 'Antecedent', definition: 'The original noun that a pronoun refers to and replaces.' },
        ],
      },
      {
        order: 2,
        title: 'The Golden Antecedent Rule',
        blocks: [
          {
            type: 'text',
            content: 'A pronoun can only replace a noun if the listener already knows who or what you are talking about. The original noun is called the **Antecedent**. The pronoun must match the antecedent in gender (he/she/it) and number (singular/plural).',
          },
          {
            type: 'highlight',
            variant: 'remember',
            content: 'Always name the noun first! Never start an essay with "They were happy" without first stating who "They" are.',
          },
        ],
      },
    ],
    examples: [
      {
        title: 'Spot the Pronouns',
        blocks: [
          {
            type: 'text',
            content: '"**Ravi** dropped **his** keys, so **he** had to look for **them** in the grass."\n*Nouns*: Ravi, keys, grass\n*Pronouns*: his, he, them',
          },
        ],
      },
    ],
    analogies: [
      {
        analogy: 'A substitute player on a sports team',
        explanation: 'The noun is the star player on the team sheet. The pronoun is the substitute who steps in during the game to do the exact same job without tiring out the listener.',
      },
    ],
    realWorldConnection: 'Clear pronoun usage prevents misunderstandings in everyday conversation, legal contracts, and news reports.',
    summary: 'Nouns name things; pronouns replace nouns to avoid clumsy repetition while preserving clarity.',
    adaptiveMetadata: {
      currentLevel: 'standard',
      simplificationCount: 0,
      prerequisiteConcepts: ['Subject and verb agreement'],
    },
  },
  quiz: {
    lessonId: 'a0000006-0000-4000-8000-000000000006',
    questions: [
      {
        id: 'gq1',
        question: 'What is the primary grammatical purpose of a pronoun?',
        options: [
          'To replace a noun to avoid awkward repetition',
          'To describe the color of an object',
          'To show an action occurring in time',
          'To connect two sentences together',
        ],
        correctIndex: 0,
        explanation: 'Pronouns substitute for nouns so sentences remain natural, fluent, and unrepetitive.',
        difficulty: 'easy',
        conceptTested: 'Pronoun Function',
        distractorDiagnosis: {
          '1': 'Adjectives describe properties/colors.',
          '2': 'Verbs show actions.',
          '3': 'Conjunctions connect sentences.',
        },
      },
      {
        id: 'gq2',
        question: 'In the sentence "Arun lost his umbrella in the rain", what is the antecedent of the pronoun "his"?',
        options: ['Arun', 'Umbrella', 'Rain', 'Lost'],
        correctIndex: 0,
        explanation: '"Arun" is the original noun that the possessive pronoun "his" refers back to.',
        difficulty: 'easy',
        conceptTested: 'Antecedent Identification',
        distractorDiagnosis: {
          '1': 'Umbrella is the object owned, not the person referred to.',
          '2': 'Rain is the setting noun.',
          '3': 'Lost is a past-tense verb.',
        },
      },
      {
        id: 'gq3',
        question: 'Which of the following contains ONLY pronouns?',
        options: ['She, they, it, we', 'School, they, pencil, him', 'Quickly, he, beautiful, she', 'Jumped, us, into, them'],
        correctIndex: 0,
        explanation: '"She", "they", "it", and "we" are all pronouns representing third-person and first-person references.',
        difficulty: 'easy',
        conceptTested: 'Pronoun Set Identification',
        distractorDiagnosis: {
          '1': 'Contains nouns (school, pencil).',
          '2': 'Contains adverbs (quickly) and adjectives (beautiful).',
          '3': 'Contains verbs (jumped) and prepositions (into).',
        },
      },
    ],
  },
};
