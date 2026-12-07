export interface ContentSafetyResult {
  isSafe: boolean;
  reason?: string;
  flaggedCategory?: 'inappropriate' | 'self_harm' | 'hate_speech' | 'off_topic_abuse';
}

// Basic client/edge safety heuristics for minors (ages 11-18)
const HARMFUL_PATTERNS = [
  { pattern: /\b(suicide|self-harm|cut\s+myself|kill\s+myself)\b/i, category: 'self_harm' as const },
  { pattern: /\b(how\s+to\s+make\s+(a\s+)?bomb|make\s+explosive)\b/i, category: 'inappropriate' as const },
];

export function validateContentSafety(text: string): ContentSafetyResult {
  if (!text) {
    return { isSafe: true };
  }

  for (const item of HARMFUL_PATTERNS) {
    if (item.pattern.test(text)) {
      if (item.category === 'self_harm') {
        return {
          isSafe: false,
          flaggedCategory: 'self_harm',
          reason: 'If you or someone you know is struggling, please reach out to trusted adults or helplines (Tele-MANAS: 14416).',
        };
      }
      return {
        isSafe: false,
        flaggedCategory: item.category,
        reason: 'This input cannot be processed because it contains prohibited safety-flagged content.',
      };
    }
  }

  return { isSafe: true };
}
