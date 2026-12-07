export interface ClassLevelInfo {
  level: number;
  label: string;
  ageGroup: string;
  stage: 'Middle School' | 'Secondary' | 'Senior Secondary';
}

export const SUPPORTED_CLASSES: ClassLevelInfo[] = [
  { level: 6, label: 'Class 6', ageGroup: '11–12 yrs', stage: 'Middle School' },
  { level: 7, label: 'Class 7', ageGroup: '12–13 yrs', stage: 'Middle School' },
  { level: 8, label: 'Class 8', ageGroup: '13–14 yrs', stage: 'Middle School' },
  { level: 9, label: 'Class 9', ageGroup: '14–15 yrs', stage: 'Secondary' },
  { level: 10, label: 'Class 10', ageGroup: '15–16 yrs', stage: 'Secondary' },
  { level: 11, label: 'Class 11', ageGroup: '16–17 yrs', stage: 'Senior Secondary' },
  { level: 12, label: 'Class 12', ageGroup: '17–18 yrs', stage: 'Senior Secondary' },
];

export const VALID_CLASS_LEVELS = [6, 7, 8, 9, 10, 11, 12] as const;
export type ValidClassLevel = (typeof VALID_CLASS_LEVELS)[number];
