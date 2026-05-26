import { create } from 'zustand';
import type { Preferences } from '../types';

interface PreferencesState {
  preferences: Preferences | null;
  setPreferences: (prefs: Preferences | null) => void;
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  preferences: null,
  setPreferences: (preferences) => set({ preferences }),
}));
