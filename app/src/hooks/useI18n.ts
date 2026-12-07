import { usePreferences } from '../stores/preferences';
import { en, ta } from '@ai-vathi/shared';

export function useI18n() {
  const { preferences } = usePreferences();
  const t = preferences.language === 'ta' ? ta : en;
  return { t, isTamil: preferences.language === 'ta' };
}
