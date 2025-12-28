import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AppSettings, DEFAULT_SETTINGS } from '@/types/settings';

interface SettingsState extends AppSettings {
   updateSettings: (settings: Partial<AppSettings>) => void;
   resetSettings: () => void;
}

export const useSettingsStore = create<SettingsState>()(
   persist(
      (set) => ({
         ...DEFAULT_SETTINGS,

         updateSettings: (settings) => set((state) => ({ ...state, ...settings })),

         resetSettings: () => set(DEFAULT_SETTINGS),
      }),
      {
         name: 'app-settings',
      }
   )
);
