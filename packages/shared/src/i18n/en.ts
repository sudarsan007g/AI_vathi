export const en = {
  app: {
    name: 'AI Vathi',
    tagline: 'Your personal AI teacher for school success',
    subtitle: 'Transform tough textbook chapters into easy, interactive visual lessons',
  },
  onboarding: {
    selectClass: {
      title: 'Which class are you studying in?',
      subtitle: 'We tailor the explanation depth, vocabulary, and examples to your class.',
      continue: 'Next: Select Board',
    },
    selectBoard: {
      title: 'Select your curriculum board',
      subtitle: 'This helps us align with your textbook format and syllabus requirements.',
      continue: 'Next: Choose Language',
      back: 'Back to Class',
    },
    selectLanguage: {
      title: 'In which language do you want to learn?',
      subtitle: 'You can change this anytime from settings.',
      startLearning: 'Start Learning with Vathi',
      back: 'Back to Board',
    },
  },
  learn: {
    input: {
      title: 'Teach Me This',
      subtitle: 'Paste any difficult concept, formula, paragraph, or question from your book.',
      placeholder: 'e.g., Explain Newton’s Third Law of Motion with examples, or paste a paragraph about Photosynthesis...',
      button: 'Teach Me Step-by-Step',
      charCount: 'characters',
      suggestedTitle: 'Or try one of these examples:',
    },
    loading: {
      step1: 'Analyzing your textbook content...',
      step2: 'Detecting subject, core concepts, and formulas...',
      step3: 'Selecting the best visual teaching strategy...',
      step4: 'Crafting your personalized interactive lesson...',
    },
    lesson: {
      bigIdea: 'The Big Idea',
      steps: 'Step-by-Step Breakdown',
      examples: 'Practical Examples',
      analogies: 'Everyday Analogies',
      visuals: 'Visual Explanation',
      askVathi: 'Ask Vathi a Question',
      simplify: 'Explain Simpler',
      quiz: 'Check Your Understanding',
      nextStep: 'Next Step',
      prevStep: 'Previous Step',
      completed: 'Lesson Complete! 🎉',
    },
    quiz: {
      title: 'Quick Concept Check',
      subtitle: '3–5 short questions to see how well you grasped the concept.',
      submit: 'Submit Answers',
      score: 'Your Score',
      review: 'Review Answers',
      retry: 'Try Again',
      backToLesson: 'Back to Lesson',
    },
    askVathi: {
      title: 'Ask Vathi',
      placeholder: 'Ask anything you didn’t understand...',
      send: 'Ask',
      suggestedQuestions: 'Suggested questions:',
    },
  },
  common: {
    loading: 'Loading...',
    error: 'Something went wrong',
    retry: 'Try Again',
    save: 'Save',
    cancel: 'Cancel',
    settings: 'Settings',
  },
};

export type TranslationKeys = typeof en;
