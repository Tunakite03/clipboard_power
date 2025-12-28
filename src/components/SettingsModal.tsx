import { useState, useEffect, useRef } from 'react';
import { useSettingsStore } from '@/store/settingsStore';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Switch } from './ui/switch';
import { Separator } from './ui/separator';
import { Badge } from './ui/badge';
import { X, Settings as SettingsIcon, Shield, Trash2, Play, Database, Eye, Volume2, VolumeX, Info } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';

interface SettingsModalProps {
   isOpen: boolean;
   onClose: () => void;
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
   const settings = useSettingsStore();
   const [hotkeyInput, setHotkeyInput] = useState(settings.hotkey);
   const [isRecording, setIsRecording] = useState(false);
   const [ignoreAppInput, setIgnoreAppInput] = useState('');
   const hotkeyRef = useRef<HTMLInputElement>(null);

   useEffect(() => {
      setHotkeyInput(settings.hotkey);
   }, [settings.hotkey]);

   if (!isOpen) return null;

   const handleKeyDown = (e: React.KeyboardEvent) => {
      if (!isRecording) return;

      e.preventDefault();
      const modifiers = [];
      if (e.ctrlKey) modifiers.push('Ctrl');
      if (e.shiftKey) modifiers.push('Shift');
      if (e.altKey) modifiers.push('Alt');
      if (e.metaKey) modifiers.push('⌘');

      const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;

      if (!['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
         const newHotkey = [...modifiers, key].join('+');
         setHotkeyInput(newHotkey);
         setIsRecording(false);
      }
   };

   const handleSaveHotkey = async () => {
      try {
         await invoke('update_hotkey', { hotkey: hotkeyInput });
         settings.updateSettings({ hotkey: hotkeyInput });
      } catch (error) {
         console.error('Failed to update hotkey:', error);
         alert("Failed to update hotkey. Make sure it's not already in use.");
      }
   };

   const handleAddIgnoreApp = () => {
      if (ignoreAppInput.trim()) {
         const newIgnoreApps = [...settings.ignoreApps, ignoreAppInput.trim()];
         settings.updateSettings({ ignoreApps: newIgnoreApps });
         setIgnoreAppInput('');
      }
   };

   const handleRemoveIgnoreApp = (app: string) => {
      const newIgnoreApps = settings.ignoreApps.filter((a) => a !== app);
      settings.updateSettings({ ignoreApps: newIgnoreApps });
   };

   const handleClearHistory = async () => {
      if (confirm('Are you sure you want to clear all clipboard history? This cannot be undone.')) {
         try {
            await invoke('clear_all_items');
            window.location.reload();
         } catch (error) {
            console.error('Failed to clear history:', error);
         }
      }
   };

   return (
      <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md animate-fade-in'>
         <div className=' max-h-[85vh] bg-linear-to-br from-background to-card border border-border/50 rounded-2xl shadow-2xl overflow-hidden animate-scale-in ring-1 ring-white/5'>
            {/* Header with gradient */}
            <div className='relative flex items-center justify-between px-6 py-5 border-b border-border/50 bg-linear-to-r from-primary/5 to-transparent'>
               <div className='flex items-center gap-3'>
                  <div className='flex items-center justify-center w-10 h-10 rounded-xl bg-primary/15 shadow-lg shadow-primary/20 border border-primary/20'>
                     <SettingsIcon className='w-5 h-5 text-primary' />
                  </div>
                  <div>
                     <h2 className='text-lg font-bold text-foreground tracking-tight'>Settings</h2>
                     <p className='text-xs text-muted-foreground'>Customize your clipboard experience</p>
                  </div>
               </div>
               <button
                  onClick={onClose}
                  className='flex items-center justify-center w-8 h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-all duration-200 hover:scale-105'
               >
                  <X className='w-4 h-4' />
               </button>
            </div>

            {/* Content */}

            <div className='flex-1 h-[50vh] overflow-hidden'>
               <div className='p-6 space-y-6 h-full overflow-y-auto '>
                  {/* Hotkey Section */}
                  <section className='space-y-3.5'>
                     <div className='flex items-center gap-2.5'>
                        <div>
                           <h3 className='text-sm font-semibold text-foreground'>Keyboard Shortcut</h3>
                        </div>
                     </div>
                     <div className='p-4 rounded-xl bg-linear-to-br from-secondary/60 to-secondary/40 border border-border/50 shadow-sm'>
                        <div className='flex gap-2'>
                           <div className='relative flex-1'>
                              <Input
                                 ref={hotkeyRef}
                                 value={hotkeyInput}
                                 onKeyDown={handleKeyDown}
                                 onFocus={() => setIsRecording(true)}
                                 onBlur={() => setIsRecording(false)}
                                 placeholder='Press keys...'
                                 className='h-10 bg-background border-border/70 font-mono text-sm shadow-inner'
                                 readOnly
                              />
                              {isRecording && (
                                 <div className='absolute right-3 top-1/2 -translate-y-1/2'>
                                    <div className='w-2 h-2 bg-red-500 rounded-full animate-pulse' />
                                 </div>
                              )}
                           </div>
                           <Button
                              onClick={handleSaveHotkey}
                              className='h-10 px-5 shadow-lg shadow-primary/20'
                           >
                              Save
                           </Button>
                        </div>
                        <div className='flex items-center gap-1.5 mt-3 px-1'>
                           <Info className='w-3 h-3 text-muted-foreground' />
                           <p className='text-[11px] text-muted-foreground'>
                              {isRecording
                                 ? '⌨️ Press your desired key combination...'
                                 : 'Click input to record a new hotkey'}
                           </p>
                        </div>
                     </div>
                  </section>

                  <Separator className='bg-border/50' />

                  {/* Performance Section */}
                  <section className='space-y-3.5'>
                     <div className='flex items-center gap-2.5'>
                        <div>
                           <h3 className='text-sm font-semibold text-foreground'>Performance</h3>
                        </div>
                     </div>
                     <div className='space-y-3'>
                        <div className='flex items-center justify-between p-4 rounded-xl bg-linear-to-br from-secondary/60 to-secondary/40 border border-border/50 hover:border-border transition-all'>
                           <div className='flex items-center gap-3'>
                              <div className='flex items-center justify-center w-8 h-8 rounded-lg bg-background/80'>
                                 <Database className='w-4 h-4 text-foreground' />
                              </div>
                              <div>
                                 <label className='text-sm font-medium text-foreground block'>Max items</label>
                                 <p className='text-[10px] text-muted-foreground'>Maximum stored clipboard entries</p>
                              </div>
                           </div>
                           <Input
                              type='number'
                              value={settings.maxItems}
                              onChange={(e) => settings.updateSettings({ maxItems: parseInt(e.target.value) || 200 })}
                              className='w-24 h-9 text-center bg-background border-border/70 font-semibold shadow-inner'
                              min={10}
                              max={1000}
                           />
                        </div>
                        <div className='flex items-center justify-between p-4 rounded-xl bg-linear-to-br from-secondary/60 to-secondary/40 border border-border/50 hover:border-border transition-all'>
                           <div className='flex items-center gap-3'>
                              <div className='flex items-center justify-center w-8 h-8 rounded-lg bg-background/80'>
                                 <Eye className='w-4 h-4 text-foreground' />
                              </div>
                              <div>
                                 <label className='text-sm font-medium text-foreground block'>Preview length</label>
                                 <p className='text-[10px] text-muted-foreground'>Max characters in text preview</p>
                              </div>
                           </div>
                           <Input
                              type='number'
                              value={settings.previewLength}
                              onChange={(e) =>
                                 settings.updateSettings({ previewLength: parseInt(e.target.value) || 150 })
                              }
                              className='w-24 h-9 text-center bg-background border-border/70 font-semibold shadow-inner'
                              min={50}
                              max={500}
                           />
                        </div>
                     </div>
                  </section>

                  <Separator className='bg-border/50' />

                  {/* Appearance Section */}
                  <section className='space-y-3.5'>
                     <div className='flex items-center gap-2.5'>
                        <div>
                           <h3 className='text-sm font-semibold text-foreground'>Appearance</h3>
                        </div>
                     </div>
                     <div className='space-y-3'>
                        <div className='flex items-center justify-between p-4 rounded-xl bg-linear-to-br from-secondary/60 to-secondary/40 border border-border/50 hover:border-border transition-all group'>
                           <div className='flex items-center gap-3'>
                              <div className='flex items-center justify-center w-8 h-8 rounded-lg bg-background/80 group-hover:scale-105 transition-transform'>
                                 <Eye className='w-4 h-4 text-foreground' />
                              </div>
                              <div>
                                 <label className='text-sm font-medium text-foreground block'>Show preview</label>
                                 <p className='text-[10px] text-muted-foreground'>Display text content preview</p>
                              </div>
                           </div>
                           <Switch
                              checked={settings.showPreview}
                              onCheckedChange={(checked) => settings.updateSettings({ showPreview: checked })}
                           />
                        </div>
                        <div className='flex items-center justify-between p-4 rounded-xl bg-linear-to-br from-secondary/60 to-secondary/40 border border-border/50 hover:border-border transition-all group'>
                           <div className='flex items-center gap-3'>
                              <div className='flex items-center justify-center w-8 h-8 rounded-lg bg-background/80 group-hover:scale-105 transition-transform'>
                                 {settings.soundEnabled ? (
                                    <Volume2 className='w-4 h-4 text-foreground' />
                                 ) : (
                                    <VolumeX className='w-4 h-4 text-muted-foreground' />
                                 )}
                              </div>
                              <div>
                                 <label className='text-sm font-medium text-foreground block'>Sound effects</label>
                                 <p className='text-[10px] text-muted-foreground'>Play sounds on copy actions</p>
                              </div>
                           </div>
                           <Switch
                              checked={settings.soundEnabled}
                              onCheckedChange={(checked) => settings.updateSettings({ soundEnabled: checked })}
                           />
                        </div>
                        <div className='flex items-center justify-between p-4 rounded-xl bg-linear-to-br from-secondary/60 to-secondary/40 border border-border/50 hover:border-border transition-all group'>
                           <div className='flex items-center gap-3'>
                              <div className='flex items-center justify-center w-8 h-8 rounded-lg bg-background/80 group-hover:scale-105 transition-transform'>
                                 <Play className='w-4 h-4 text-foreground' />
                              </div>
                              <div>
                                 <label className='text-sm font-medium text-foreground block'>Auto start</label>
                                 <p className='text-[10px] text-muted-foreground'>Launch app on system startup</p>
                              </div>
                           </div>
                           <Switch
                              checked={settings.autoStart}
                              onCheckedChange={(checked) => settings.updateSettings({ autoStart: checked })}
                           />
                        </div>
                     </div>
                  </section>

                  <Separator className='bg-border/50' />

                  {/* Privacy Section */}
                  <section className='space-y-3.5'>
                     <div className='flex items-center gap-2.5'>
                        <div>
                           <h3 className='text-sm font-semibold text-foreground'>Privacy & Security</h3>
                        </div>
                     </div>
                     <div className='space-y-3'>
                        <div className='flex items-center justify-between p-4 rounded-xl bg-linear-to-br from-secondary/60 to-secondary/40 border border-border/50 hover:border-border transition-all group'>
                           <div className='flex items-center gap-3'>
                              <div className='flex items-center justify-center w-8 h-8 rounded-lg bg-background/80 group-hover:scale-105 transition-transform'>
                                 <Trash2 className='w-4 h-4 text-red-500' />
                              </div>
                              <div>
                                 <label className='text-sm font-medium text-foreground block'>Clear on quit</label>
                                 <p className='text-[10px] text-muted-foreground'>Delete all history on app close</p>
                              </div>
                           </div>
                           <Switch
                              checked={settings.clearOnQuit}
                              onCheckedChange={(checked) => settings.updateSettings({ clearOnQuit: checked })}
                           />
                        </div>

                        <div className='space-y-3 p-4 rounded-xl bg-linear-to-br from-secondary/60 to-secondary/40 border border-border/50'>
                           <div className='flex items-center gap-2'>
                              <Shield className='w-3.5 h-3.5 text-muted-foreground' />
                              <label className='text-sm font-medium text-foreground'>Ignore apps</label>
                           </div>
                           <p className='text-[10px] text-muted-foreground pl-5'>
                              Don't capture clipboard from these apps
                           </p>
                           <div className='flex gap-2 pt-1'>
                              <Input
                                 value={ignoreAppInput}
                                 onChange={(e) => setIgnoreAppInput(e.target.value)}
                                 onKeyDown={(e) => e.key === 'Enter' && handleAddIgnoreApp()}
                                 placeholder='e.g., KeePass, 1Password...'
                                 className='flex-1 h-9 bg-background border-border/70 shadow-inner text-sm'
                              />
                              <Button
                                 variant='outline'
                                 onClick={handleAddIgnoreApp}
                                 className='h-9 px-4 bg-background/50 hover:bg-background'
                              >
                                 Add
                              </Button>
                           </div>
                           {settings.ignoreApps.length > 0 && (
                              <div className='flex flex-wrap gap-2 pt-2 border-t border-border/30'>
                                 {settings.ignoreApps.map((app) => (
                                    <Badge
                                       key={app}
                                       variant='secondary'
                                       className='pl-2.5 pr-1.5 py-1 gap-1.5 bg-background/60 border border-border/40 hover:border-border transition-colors'
                                    >
                                       <span className='text-xs'>{app}</span>
                                       <button
                                          onClick={() => handleRemoveIgnoreApp(app)}
                                          className='ml-0.5 hover:text-destructive transition-colors rounded-sm hover:bg-destructive/10 p-0.5'
                                       >
                                          <X className='w-3 h-3' />
                                       </button>
                                    </Badge>
                                 ))}
                              </div>
                           )}
                        </div>

                        <Button
                           variant='outline'
                           onClick={handleClearHistory}
                           className='w-full h-10 text-destructive border-destructive/40 hover:bg-destructive/15 hover:border-destructive/60 transition-all shadow-sm'
                        >
                           <Trash2 className='w-4 h-4 mr-2' />
                           Clear All History
                        </Button>
                     </div>
                  </section>
               </div>
            </div>

            {/* Footer with gradient */}
            <div className='flex items-center justify-between px-6 py-4   backdrop-blur-sm'>
               <Button
                  onClick={() => settings.resetSettings()}
                  className='h-9 text-xs text-muted-foreground shadow-lg shadow-primary/20 hover:text-foreground transition-colors'
               >
                  <X className='w-3.5 h-3.5 mr-1.5' />
                  Reset to Defaults
               </Button>
               <Button
                  onClick={onClose}
                  className='h-9 px-6 text-xs font-medium shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all'
               >
                  Done
               </Button>
            </div>
         </div>
      </div>
   );
}
