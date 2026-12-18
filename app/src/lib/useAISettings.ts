import { AI_SETTINGS_KEY, DEFAULT_AI_SETTINGS, type AISettings } from './ai';
import { useStored } from './storage';

export function useAISettings() {
  return useStored<AISettings>(AI_SETTINGS_KEY, DEFAULT_AI_SETTINGS);
}
