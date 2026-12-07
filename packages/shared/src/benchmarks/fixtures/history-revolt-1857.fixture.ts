import { BenchmarkFixture } from './types';

export const HISTORY_REVOLT_1857_FIXTURE: BenchmarkFixture = {
  id: 'benchmark-history-revolt-1857',
  subjectKey: 'history',
  title: 'Causes of the Great Revolt of 1857',
  rawInput: 'Explain the causes of the Revolt of 1857.',
  classification: {
    detectedSubject: 'history',
    confidence: 0.98,
    detectedTopic: "India's Struggle for Independence",
    detectedConcept: 'The Revolt of 1857 (First War of Indian Independence)',
    contentType: 'historical_event_story',
    suggestedStrategy: 'narrative_cause_effect',
    difficulty: 'intermediate',
    prerequisites: ['East India Company expansion', 'Colonial economic policies'],
    likelyMisconceptions: ['The greased cartridges were the sole cause rather than the immediate catalyst of the rebellion'],
    reasoning: 'Input asks for historical causal analysis of the multi-dimensional causes of the 1857 Indian Uprising.',
  },
  teachingPlan: {
    id: 'b5555555-5555-4555-a555-555555555555',
    subject: 'history',
    strategyId: 'narrative_cause_effect',
    targetClass: 8,
    language: 'en',
    coreConcept: 'The Revolt of 1857 was not triggered by a single incident; it was the explosive culmination of deep-rooted political, economic, military, and socio-religious grievances against British East India Company rule.',
    pedagogicalApproach: 'Distinguishing long-term systemic causes (Doctrine of Lapse, ruin of artisans) from the immediate spark (Enfield rifle cartridge).',
    stepOutlines: [
      {
        order: 1,
        goal: 'Outline the four long-term pillars of resentment: Political, Economic, Social, and Military.',
        explanationDepth: 'formal',
        visualTypeSuggested: 'timeline',
      },
      {
        order: 2,
        goal: 'Examine the immediate trigger: the greased cartridge controversy and Mangal Pandey at Barrackpore.',
        explanationDepth: 'intuitive',
      },
    ],
    recommendedVisual: {
      type: 'timeline',
      purpose: 'Chronological timeline showing escalating colonial annexation and sepoy mutinies leading up to Delhi liberation.',
    },
    primaryAnalogy: {
      familiarAnchor: 'A room filled with dry gunpowder waiting for a tiny spark',
      mapping: 'Decades of colonial injustice piled up the gunpowder; the greased Enfield rifle cartridge was merely the match that lit it.',
    },
    potentialStudentMisconceptions: [
      {
        misconception: 'The revolt started purely because soldiers did not want to touch animal fat.',
        correctionStrategy: 'Show that Indian rulers (Rani Lakshmibai, Nana Saheb), peasants, and artisans had been simmering with fury for decades before the cartridge issue arose.',
      },
    ],
  },
  lesson: {
    id: 'a0000005-0000-4000-8000-000000000005',
    detectedSubject: 'history',
    detectedTopic: 'Modern Indian History',
    detectedConcept: 'Causes of the Revolt of 1857',
    contentType: 'historical_event_story',
    classLevel: 8,
    board: 'cbse',
    language: 'en',
    teachingStrategy: 'narrative_cause_effect',
    bigIdea: {
      title: 'A century of colonial exploitation culminated in India’s First War of Independence',
      summary:
        'The uprising of 1857 was the combined result of British political annexations, excessive land revenue taxes that impoverished farmers, discrimination against Indian soldiers (sepoys), and fears of forced religious conversion.',
    },
    steps: [
      {
        order: 1,
        title: 'The Four Underlying Pillars of Resentment',
        blocks: [
          {
            type: 'text',
            content: '1. **Political Causes**: Lord Dalhousie’s aggressive "Doctrine of Lapse" stripped Indian rulers of their kingdoms if they had no natural male heir (annexing Jhansi, Satara, and Nagpur). Awadh was annexed under the pretext of "misgovernance", outraging aristocrats and sepoys alike.\n2. **Economic Causes**: Heavy land taxes ruined Indian peasants. Influx of machine-made British cloth destroyed millions of traditional Indian weavers and craftsmen.\n3. **Military Causes**: Indian sepoys were paid less than one-third the salary of European soldiers, faced severe racial discrimination, and were denied promotions.\n4. **Social & Religious Causes**: Conservative Indians feared the British intended to destroy Hindu and Muslim customs through missionary interference.',
          },
          {
            type: 'visual',
            visualType: 'timeline',
            caption: 'Timeline of Escalating Tensions Leading to the 1857 Uprising',
            config: {
              orientation: 'vertical',
              events: [
                { date: '1848', title: 'Doctrine of Lapse Enacted', description: 'Lord Dalhousie annexes kingdoms without biological male heirs.' },
                { date: '1856', title: 'Annexation of Awadh & General Service Enlistment Act', description: 'Sepoys mandated to serve overseas, threatening religious caste norms.' },
                { date: 'March 1857', title: 'Barrackpore Mutiny', description: 'Mangal Pandey revolts against greased cartridges.' },
                { date: 'May 10, 1857', title: 'Meerut Uprising & March to Delhi', description: 'Sepoys march to Delhi and crown Bahadur Shah Zafar Emperor of Hindustan.' },
              ],
            },
          },
        ],
        keyTerms: [
          { term: 'Doctrine of Lapse', definition: 'Colonial annexation policy stating any princely state without a biological male heir would lapse to the British East India Company.' },
          { term: 'Sepoy', definition: 'An Indian soldier serving under British command in the East India Company army.' },
        ],
      },
      {
        order: 2,
        title: 'The Immediate Trigger: The Greased Cartridges',
        blocks: [
          {
            type: 'text',
            content: 'In 1856, the British army introduced the new Enfield rifle. Soldiers had to bite off the paper cartridge wrapper before loading powder. Rumours spread rapidly that the grease contained a mixture of cow fat (sacred to Hindus) and pig lard (forbidden to Muslims). When British officers forced soldiers to use the cartridges, it served as the immediate spark that detonated the mutiny at Meerut.',
          },
          {
            type: 'highlight',
            variant: 'remember',
            content: 'The Enfield cartridge was the immediate catalyst, but the deep root was 100 years of colonial subjugation starting after the Battle of Plassey (1757).',
          },
        ],
      },
    ],
    examples: [
      {
        title: 'Rani Lakshmibai of Jhansi',
        blocks: [
          {
            type: 'text',
            content: 'When the British refused to recognize her adopted son Anand Rao as heir under the Doctrine of Lapse, Rani Lakshmibai declared: "Main meri Jhansi nahi doongi!" and led her troops heroically into battle.',
          },
        ],
      },
    ],
    analogies: [
      {
        analogy: 'A dam holding back decades of rising floodwaters',
        explanation: 'Economic, social, and military abuses filled the reservoir of Indian anger to the brim. The greased cartridge was the final crack in the dam wall that unleashed the flood.',
      },
    ],
    realWorldConnection: 'The 1857 uprising ended the rule of the East India Company. The British Crown took direct control through the Government of India Act 1858.',
    summary: 'The Revolt of 1857 arose from widespread political, economic, socio-religious, and military discontent, triggered into open warfare by the greased cartridge controversy.',
    adaptiveMetadata: {
      currentLevel: 'standard',
      simplificationCount: 0,
      prerequisiteConcepts: ['East India Company expansion'],
    },
  },
  quiz: {
    lessonId: 'a0000005-0000-4000-8000-000000000005',
    questions: [
      {
        id: 'hq1',
        question: 'Which British policy annexed Indian princely states that lacked a natural male heir?',
        options: ['Doctrine of Lapse', 'Subsidiary Alliance', 'Permanent Settlement', 'Rowlatt Act'],
        correctIndex: 0,
        explanation: 'Lord Dalhousie’s Doctrine of Lapse annexed states like Jhansi and Satara when a ruler died without a biological son.',
        difficulty: 'easy',
        conceptTested: 'Doctrine of Lapse Policy',
        distractorDiagnosis: {
          '1': 'Subsidiary Alliance was Lord Wellesley’s earlier military stationing treaty.',
          '2': 'Permanent Settlement was a land revenue policy in Bengal.',
          '3': 'Rowlatt Act happened much later in 1919.',
        },
      },
      {
        id: 'hq2',
        question: 'What was the immediate spark that triggered the revolt in 1857?',
        options: [
          'The introduction of Enfield rifle cartridges greased with cow and pig fat',
          'A sudden increase in tea import taxes',
          'The arrest of Mahatma Gandhi',
          'The partition of Bengal',
        ],
        correctIndex: 0,
        explanation: 'The religious taboo associated with biting the Enfield rifle cartridges was the direct spark that ignited the uprising at Meerut.',
        difficulty: 'easy',
        conceptTested: 'Immediate Trigger of 1857',
        distractorDiagnosis: {
          '1': 'Confused with the Boston Tea Party.',
          '2': 'Gandhi was not yet born in 1857.',
          '3': 'Partition of Bengal occurred in 1905.',
        },
      },
      {
        id: 'hq3',
        question: 'Who did the rebel sepoys proclaim as the Emperor of India upon capturing Delhi in May 1857?',
        options: ['Bahadur Shah Zafar II', 'Tipu Sultan', 'Nana Saheb', 'Rani Lakshmibai'],
        correctIndex: 0,
        explanation: 'The rebel sepoys rode from Meerut to Delhi and crowned the last Mughal Emperor, Bahadur Shah Zafar, as their symbolic leader.',
        difficulty: 'medium',
        conceptTested: 'Leadership of 1857 Rebellion',
        distractorDiagnosis: {
          '1': 'Tipu Sultan died in 1799 during the Fourth Anglo-Mysore War.',
          '2': 'Nana Saheb led the revolt in Kanpur.',
          '3': 'Rani Lakshmibai led the revolt in Jhansi.',
        },
      },
    ],
  },
};
