export interface BoardInfo {
  id: string;
  name: string;
  shortName: string;
  description: string;
}

export const SUPPORTED_BOARDS: BoardInfo[] = [
  {
    id: 'cbse',
    name: 'Central Board of Secondary Education',
    shortName: 'CBSE',
    description: 'National curriculum followed across India (NCERT based)',
  },
  {
    id: 'tn_state',
    name: 'Tamil Nadu State Board',
    shortName: 'TN State Board',
    description: 'Samacheer Kalvi syllabus for Tamil Nadu schools',
  },
];

export const VALID_BOARD_IDS = ['cbse', 'tn_state'] as const;
export type ValidBoardId = (typeof VALID_BOARD_IDS)[number];
