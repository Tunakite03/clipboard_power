export interface AppSettings {
   hotkey: string;
   maxItems: number;
   autoStart: boolean;
   soundEnabled: boolean;
   showPreview: boolean;
   previewLength: number;
   theme: 'dark' | 'light';
   clearOnQuit: boolean;
   ignoreApps: string[];
}

export const DEFAULT_SETTINGS: AppSettings = {
   hotkey: 'Ctrl+Alt+V',
   maxItems: 200,
   autoStart: false,
   soundEnabled: false,
   showPreview: true,
   previewLength: 150,
   theme: 'dark',
   clearOnQuit: false,
   ignoreApps: [],
};
