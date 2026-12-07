export interface LanguageInfo {
  code: 'en' | 'ta';
  name: string;
  nativeName: string;
  flag: string;
  tagline: string;
}

export const SUPPORTED_LANGUAGES: LanguageInfo[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    flag: '🇮🇳',
    tagline: 'Simple, clear school English',
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    flag: '🇮🇳',
    tagline: 'தெளிவான, எளிமையான தமிழ் விளக்கம்',
  },
];

export const VALID_LANGUAGES = ['en', 'ta'] as const;
export type ValidLanguage = (typeof VALID_LANGUAGES)[number];
