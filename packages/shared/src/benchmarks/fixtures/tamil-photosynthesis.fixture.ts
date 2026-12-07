import { BenchmarkFixture } from './types';

export const TAMIL_PHOTOSYNTHESIS_FIXTURE: BenchmarkFixture = {
  id: 'benchmark-tamil-photosynthesis',
  subjectKey: 'tamil',
  title: 'ஒளிச்சேர்க்கை (Photosynthesis in Tamil)',
  rawInput: 'ஒளிச்சேர்க்கை என்றால் என்ன என்று விளக்குக.',
  classification: {
    detectedSubject: 'biology',
    confidence: 0.99,
    detectedTopic: 'உயிர் வாழும் முறைகள் (தாவரங்களின் ஊட்டச்சத்து)',
    detectedConcept: 'ஒளிச்சேர்க்கை (Photosynthesis)',
    contentType: 'scientific_experiment_process',
    suggestedStrategy: 'structure_function_systems',
    difficulty: 'intermediate',
    prerequisites: ['பச்சையம் (Chlorophyll)', 'இலைத்துளை (Stomata)', 'தற்சார்பு ஊட்டமுறை'],
    likelyMisconceptions: ['தாவரங்கள் சுவாசிப்பதில்லை; ஒளிச்சேர்க்கை மட்டுமே செய்கின்றன'],
    reasoning: 'Input requests first-class Tamil biological explanation of photosynthesis and plant nutrition.',
  },
  teachingPlan: {
    id: 'b7777777-7777-4777-a777-777777777777',
    subject: 'biology',
    strategyId: 'structure_function_systems',
    targetClass: 10,
    language: 'ta',
    coreConcept: 'பச்சைத் தாவரங்கள் சூரிய ஒளியைப் பயன்படுத்தி, பச்சையத்தின் உதவியுடன் கார்பன் டை ஆக்சைடு மற்றும் நீரை குளுக்கோஸ் உணவாகவும் ஆக்ஸிஜனாகவும் மாற்றும் செயல்முறையே ஒளிச்சேர்க்கை ஆகும்.',
    pedagogicalApproach: 'இலையின் பசுங்கணிக அமைப்பு மற்றும் ஒளி மற்றும் இருள் வினைகளின் செயல்முறைகளை தமிழ் அறிவியலில் விளக்குதல்.',
    stepOutlines: [
      {
        order: 1,
        goal: 'ஒளிச்சேர்க்கைக்குத் தேவையான மூலப்பொருட்கள் (சூரிய ஒளி, பச்சையம், நீர், கார்பன் டை ஆக்சைடு) மற்றும் நடைபெறும் இடத்தை விளக்குதல்.',
        explanationDepth: 'intuitive',
        visualTypeSuggested: 'chemical_equation',
      },
      {
        order: 2,
        goal: 'ஒளிச்சேர்க்கையின் மூன்று முக்கிய படிநிலைகள் மற்றும் ஆக்ஸிஜன் வெளிவரும் விதம்.',
        explanationDepth: 'formal',
      },
    ],
    recommendedVisual: {
      type: 'chemical_equation',
      purpose: 'கார்பன் டை ஆக்சைடு மற்றும் நீர் சூரிய ஒளியால் குளுக்கோஸாக மாறும் சமன்பாடு.',
    },
    primaryAnalogy: {
      familiarAnchor: 'சூரிய ஒளியில் இயங்கும் சமையலறை',
      mapping: 'சூரிய ஒளி என்பது அடுப்பின் வெப்பம், பச்சையம் என்பது சமையல் பாத்திரம், கார்பன் டை ஆக்சைடு மற்றும் நீர் என்பவை மூலப்பொருட்கள், உருவாகும் உணவு தான் குளுக்கோஸ்.',
    },
    potentialStudentMisconceptions: [
      {
        misconception: 'தாவரங்கள் ஆக்ஸிஜனை சுவாசிப்பதில்லை; கார்பன் டை ஆக்சைடை மட்டுமே சுவாசிக்கின்றன என்று நினைப்பது.',
        correctionStrategy: 'தாவரங்களும் மனிதர்களைப் போல இரவும் பகலும் ஆக்ஸிஜனை சுவாசிக்கின்றன; ஆனால் பகலில் ஒளிச்சேர்க்கையின் போது அதிக அளவு ஆக்ஸிஜனை வெளியேற்றுகின்றன என்பதை தெளிவுபடுத்துதல்.',
      },
    ],
  },
  lesson: {
    id: 'a0000007-0000-4000-8000-000000000007',
    detectedSubject: 'biology',
    detectedTopic: 'தாவர உடலியல்',
    detectedConcept: 'ஒளிச்சேர்க்கை (Photosynthesis)',
    contentType: 'scientific_experiment_process',
    classLevel: 10,
    board: 'tn_state',
    language: 'ta',
    teachingStrategy: 'structure_function_systems',
    bigIdea: {
      title: 'சூரிய ஆற்றலை உணவாக மாற்றும் தாவரங்களின் அற்புதம்',
      summary:
        'தாவரங்கள் தங்கள் இலைகளில் உள்ள பச்சையம் (Chlorophyll) மூலம் சூரிய ஒளியை ஈர்த்து, வேர்கள் உறிஞ்சும் நீரையும் காற்றில் உள்ள கார்பன் டை ஆக்சைடையும் கொண்டு குளுக்கோஸ் மற்றும் ஆக்ஸிஜனை தயாரிக்கும் வினையே ஒளிச்சேர்க்கை ஆகும்.',
    },
    steps: [
      {
        order: 1,
        title: 'ஒளிச்சேர்க்கையின் மூலப்பொருட்கள் மற்றும் சமன்பாடு',
        blocks: [
          {
            type: 'text',
            content: 'பசுந்தாவரங்கள் தமக்குத் தேவையான உணவைத் தாமே தயாரித்துக் கொள்கின்றன. இதற்கு நான்கு முக்கிய காரணிகள் தேவை:\n1. **சூரிய ஒளி**: ஆற்றல் மூலம்.\n2. **பச்சையம் (Chlorophyll)**: இலைகளில் உள்ள பசுங்கணிகத்தில் காணப்படும் நிறமி.\n3. **நீர் (H₂O)**: வேர்கள் மூலம் மண்ணிலிருந்து உறிஞ்சப்படுகிறது.\n4. **கார்பன் டை ஆக்சைடு (CO₂)**: இலைத்துளைகள் (Stomata) வழியாக காற்றில் இருந்து பெறப்படுகிறது.',
          },
          {
            type: 'equation',
            equations: [
              {
                latex: '6CO_2 + 6H_2O \\xrightarrow{\\text{சூரிய ஒளி, பச்சையம்}} C_6H_{12}O_6 + 6O_2',
                description: 'ஒளிச்சேர்க்கையின் முழுமையான சமன்பாடு (கார்பன் டை ஆக்சைடு + நீர் -> குளுக்கோஸ் + ஆக்ஸிஜன்).',
              },
            ],
          },
          {
            type: 'visual',
            visualType: 'chemical_equation',
            caption: 'ஒளிச்சேர்க்கை வேதிவினை சமன்பாடு',
            config: {
              reactants: [
                { formula: 'CO_2', name: 'கார்பன் டை ஆக்சைடு', state: 'gas', coefficient: 6 },
                { formula: 'H_2O', name: 'நீர்', state: 'liquid', coefficient: 6 },
              ],
              products: [
                { formula: 'C_6H_{12}O_6', name: 'குளுக்கோஸ் (சர்க்கரை)', state: 'solid', coefficient: 1 },
                { formula: 'O_2', name: 'ஆக்ஸிஜன் வாயு', state: 'gas', coefficient: 6 },
              ],
              isBalanced: true,
            },
          },
        ],
        keyTerms: [
          { term: 'பச்சையம் (Chlorophyll)', definition: 'சூரிய ஒளியை ஈர்க்கும் பச்சை நிறமி.' },
          { term: 'இலைத்துளை (Stomata)', definition: 'வாயுப் பரிமாற்றத்தை நடத்தும் இலையின் நுண்துளைகள்.' },
          { term: 'பசுங்கணிகம் (Chloroplast)', definition: 'ஒளிச்சேர்க்கை நடைபெறும் செல்லின் நுண்ணுறுப்பு.' },
        ],
      },
      {
        order: 2,
        title: 'நடைபெறும் மூன்று முக்கிய நிகழ்வுகள்',
        blocks: [
          {
            type: 'text',
            content: '1. பச்சையத்தால் ஒளி ஆற்றல் உறிஞ்சப்படுதல்.\n2. ஒளி ஆற்றல் வேதி ஆற்றலாக மாற்றப்பட்டு, நீர் மூலக்கூறுகள் பிளக்கப்பட்டு ஆக்ஸிஜன் வெளியேறுதல்.\n3. கார்பன் டை ஆக்சைடு கார்போஹைட்ரேட்டாக (குளுக்கோஸ்) ஒடுக்கமடைதல்.',
          },
          {
            type: 'highlight',
            variant: 'remember',
            content: 'வெளியேறும் ஆக்ஸிஜன் நீரிலிருந்து (H₂O) மட்டுமே பெறப்படுகிறது, கார்பன் டை ஆக்சைடில் இருந்து அல்ல!',
          },
        ],
      },
    ],
    examples: [
      {
        title: 'நீர்த் தாவரங்களின் ஒளிச்சேர்க்கை (Hydrilla Experiment)',
        blocks: [
          {
            type: 'text',
            content: 'ஹைட்ரில்லா செடியை நீரில் வைத்து சூரிய ஒளியில் வைக்கும் போது, சோதனைக் குழாயின் மேற்பகுதியில் குமிழ்கள் வெளியேறுவதைக் காணலாம். அந்த வாயு ஆக்ஸிஜன் ஆகும்.',
          },
        ],
      },
    ],
    analogies: [
      {
        analogy: 'சூரிய மின்சார அடுப்பில் சமைப்பது போன்றது',
        explanation: 'சூரிய ஒளி மின்சார அடுப்புக்கு மின்சாரம் வழங்குவது போல இலைகளுக்கு ஆற்றல் தருகிறது; நீர் மற்றும் மாவு கொண்டு ரொட்டி செய்வது போல இலைகள் குளுக்கோஸ் செய்கின்றன.',
      },
    ],
    realWorldConnection: 'பூமியில் உள்ள அனைத்து உயிரினங்களின் சுவாசம் மற்றும் உணவுச் சங்கிலிக்கு ஒளிச்சேர்க்கையே அடிப்படை ஆதாரமாகும்.',
    summary: 'பச்சைத் தாவரங்கள் சூரிய ஒளியைப் பயன்படுத்தி நீரையும் கார்பன் டை ஆக்சைடையும் குளுக்கோஸ் மற்றும் ஆக்ஸிஜனாக மாற்றுகின்றன.',
    adaptiveMetadata: {
      currentLevel: 'standard',
      simplificationCount: 0,
      prerequisiteConcepts: ['தாவர செல் நுண்ணுறுப்புகள்'],
    },
  },
  quiz: {
    lessonId: 'a0000007-0000-4000-8000-000000000007',
    questions: [
      {
        id: 'tq1',
        question: 'ஒளிச்சேர்க்கையின் போது வெளியிடப்படும் ஆக்ஸிஜன் வாயு எதிலிருந்து பிரிகிறது?',
        options: ['நீர் மூலக்கூறுகள் (H₂O)', 'கார்பன் டை ஆக்சைடு (CO₂)', 'குளுக்கோஸ்', 'மண்ணின் சத்துக்கள்'],
        correctIndex: 0,
        explanation: 'ஒளி ஆற்றலால் நீர் மூலக்கூறுகள் பிளக்கப்படும் போது (நீராற்பகுப்பு) ஆக்ஸிஜன் வாயு வெளியேறுகிறது.',
        difficulty: 'medium',
        conceptTested: 'நீர் பிளத்தல் மற்றும் ஆக்ஸிஜன் உற்பத்தி',
        distractorDiagnosis: {
          '1': 'பெரும்பாலான மாணவர்கள் கார்பன் டை ஆக்சைடில் இருந்து ஆக்ஸிஜன் வருகிறது என தவறாக நினைக்கின்றனர்.',
          '2': 'குளுக்கோஸ் என்பது இறுதி தயாரிப்பு.',
          '3': 'மண்ணின் சத்துக்கள் ஆக்ஸிஜன் தராது.',
        },
      },
      {
        id: 'tq2',
        question: 'இலைகளில் வாயுப் பரிமாற்றம் எதன் வழியாக நடைபெறுகிறது?',
        options: ['இலைத்துளைகள் (Stomata)', 'வேர் தூவிகள்', 'தண்டின் பட்டை', 'மலர்கள்'],
        correctIndex: 0,
        explanation: 'இலைகளில் உள்ள நுண்ணிய இலைத்துளைகள் (Stomata) வழியே கார்பன் டை ஆக்சைடு உள்ளே சென்று ஆக்ஸிஜன் வெளியேறுகிறது.',
        difficulty: 'easy',
        conceptTested: 'வாயுப் பரிமாற்ற உறுப்பு',
        distractorDiagnosis: {
          '1': 'வேர் தூவிகள் நீர் உறிஞ்சும்.',
          '2': 'தண்டு தாங்குதல் செய்கிறது.',
          '3': 'மலர்கள் இனப்பெருக்க உறுப்பு.',
        },
      },
      {
        id: 'tq3',
        question: 'ஒளிச்சேர்க்கை நடைபெறும் தாவர செல்லின் நுண்ணுறுப்பு எது?',
        options: ['பசுங்கணிகம் (Chloroplast)', 'மைட்டோகாண்ட்ரியா', 'ரிபோசோம்', 'கோல்கை உறுப்பு'],
        correctIndex: 0,
        explanation: 'பச்சையம் நிறைந்துள்ள பசுங்கணிகத்தில் (Chloroplast) மட்டுமே ஒளிச்சேர்க்கை நடைபெறுகிறது.',
        difficulty: 'easy',
        conceptTested: 'ஒளிச்சேர்க்கை நடைபெறும் தளம்',
        distractorDiagnosis: {
          '1': 'மைட்டோகாண்ட்ரியா சுவாச தளம்.',
          '2': 'ரிபோசோம் புரத உற்பத்தி செய்கிறது.',
          '3': 'கோல்கை உறுப்பு சுரத்தல் செய்கிறது.',
        },
      },
    ],
  },
};
