import { createContext, useContext } from 'react';

export const PENDING_PROMPT_KEY = 'lp.pendingPrompt';

export type AppActions = {
  openSettings: () => void;
  openPalette: () => void;
  newApp: (prompt?: string, templateId?: string) => void;
};

export const AppContext = createContext<AppActions>({
  openSettings: () => {},
  openPalette: () => {},
  newApp: () => {},
});

export const useApp = () => useContext(AppContext);
