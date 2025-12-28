import { useEffect, useRef, useState } from 'react';
import { useClipboardStore } from '@/store/clipboardStore';
import { ClipboardItem } from './ClipboardItem';
import { SettingsModal } from './SettingsModal';
import { Input } from './ui/input';
import { Separator } from './ui/separator';
import { Search, Clipboard, Settings, ArrowUp, ArrowDown, CornerDownLeft } from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';

export function QuickPasteWindow() {
   const { searchQuery, selectedIndex, setSearchQuery, setSelectedIndex, getFilteredItems, togglePin, deleteItem } =
      useClipboardStore();

   const inputRef = useRef<HTMLInputElement>(null);
   const listRef = useRef<HTMLDivElement>(null);
   const scrollContainerRef = useRef<HTMLDivElement>(null);
   const [showSettings, setShowSettings] = useState(false);
   const filteredItems = getFilteredItems();

   useEffect(() => {
      inputRef.current?.focus();
   }, []);

   useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
         if ((e.metaKey || e.ctrlKey) && e.key === ',') {
            e.preventDefault();
            setShowSettings(true);
            return;
         }

         switch (e.key) {
            case 'ArrowDown':
               e.preventDefault();
               setSelectedIndex(Math.min(selectedIndex + 1, filteredItems.length - 1));
               break;
            case 'ArrowUp':
               e.preventDefault();
               setSelectedIndex(Math.max(selectedIndex - 1, 0));
               break;
            case 'Enter':
               e.preventDefault();
               if (filteredItems[selectedIndex]) {
                  handlePaste(filteredItems[selectedIndex].text);
               }
               break;
            case 'Escape':
               e.preventDefault();
               handleClose();
               break;
         }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
   }, [selectedIndex, filteredItems]);

   useEffect(() => {
      if (filteredItems.length === 0) return;

      const scrollContainer = scrollContainerRef.current;
      const listContainer = listRef.current;

      if (!scrollContainer || !listContainer) return;

      const selectedElement = listContainer.children[selectedIndex] as HTMLElement;
      if (!selectedElement) return;

      // Use getBoundingClientRect for accurate positioning
      const containerRect = scrollContainer.getBoundingClientRect();
      const elementRect = selectedElement.getBoundingClientRect();

      const isAboveView = elementRect.top < containerRect.top;
      const isBelowView = elementRect.bottom > containerRect.bottom;

      if (isAboveView) {
         // Element is above the visible area - scroll up
         selectedElement.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
            inline: 'nearest',
         });
      } else if (isBelowView) {
         // Element is below the visible area - scroll down
         selectedElement.scrollIntoView({
            behavior: 'smooth',
            block: 'end',
            inline: 'nearest',
         });
      }
   }, [selectedIndex, filteredItems.length]);

   const handlePaste = async (text: string) => {
      try {
         // Hide window first to allow paste to target application
         const window = getCurrentWindow();
         await window.hide();

         // Small delay to ensure window is hidden
         await new Promise((resolve) => setTimeout(resolve, 100));

         // Now paste
         await invoke('paste_item', { text });

         // Reset state after paste
         setSearchQuery('');
         setSelectedIndex(0);
      } catch (error) {
         console.error('Failed to paste:', error);
         // Show window again on error
         const window = getCurrentWindow();
         await window.show();
      }
   };

   const handleClose = async () => {
      const window = getCurrentWindow();
      await window.hide();
      setSearchQuery('');
      setSelectedIndex(0);
   };

   const handleTogglePin = async (id: string) => {
      togglePin(id);
      try {
         await invoke('toggle_pin_item', { id });
      } catch (error) {
         console.error('Failed to toggle pin:', error);
      }
   };

   const handleDelete = async (id: string) => {
      deleteItem(id);
      try {
         await invoke('delete_item', { id });
      } catch (error) {
         console.error('Failed to delete item:', error);
      }
   };

   return (
      <>
         <div className='flex flex-col h-screen bg-background'>
            {/* Header */}
            <div className=' p-3 pb-2'>
               {/* Title Bar */}
               <div className='flex items-center justify-between mb-3'>
                  <div className='flex items-center gap-2.5'>
                     <div className='flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10'>
                        <Clipboard className='w-4 h-4 text-primary' />
                     </div>
                     <div>
                        <h1 className='text-sm font-semibold text-foreground leading-none'>Clipboard</h1>
                        <p className='text-[10px] text-muted-foreground mt-0.5'>
                           {filteredItems.length} item{filteredItems.length !== 1 ? 's' : ''}
                        </p>
                     </div>
                  </div>
                  <button
                     onClick={() => setShowSettings(true)}
                     className='flex items-center justify-center w-7 h-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors'
                     title='Settings (⌘,)'
                  >
                     <Settings className='w-4 h-4' />
                  </button>
               </div>

               {/* Search */}
               <div className='relative'>
                  <Search className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none' />
                  <Input
                     ref={inputRef}
                     type='text'
                     placeholder='Search clipboard...'
                     value={searchQuery}
                     onChange={(e) => setSearchQuery(e.target.value)}
                     className='pl-9 h-9 bg-secondary border-border text-foreground placeholder:text-muted-foreground rounded-lg'
                  />
               </div>
            </div>

            <Separator className='bg-border' />

            {/* Content */}
            <div
               ref={scrollContainerRef}
               className='flex-1 overflow-y-auto min-h-10 '
            >
               <div
                  ref={listRef}
                  className='p-2'
               >
                  {filteredItems.length === 0 ? (
                     <div className='flex flex-col items-center justify-center py-12 animate-fade-in'>
                        <div className='flex items-center justify-center w-12 h-12 mb-3 rounded-xl bg-secondary'>
                           <Clipboard className='w-6 h-6 text-muted-foreground' />
                        </div>
                        <p className='text-sm font-medium text-muted-foreground'>
                           {searchQuery ? 'No results found' : 'No clipboard history'}
                        </p>
                        <p className='text-xs text-muted-foreground/60 mt-1'>
                           {searchQuery ? 'Try a different search' : 'Copied text will appear here'}
                        </p>
                     </div>
                  ) : (
                     <div className='space-y-1'>
                        {filteredItems.map((item, index) => (
                           <ClipboardItem
                              key={item.id}
                              item={item}
                              isSelected={index === selectedIndex}
                              onTogglePin={handleTogglePin}
                              onDelete={handleDelete}
                              onSelect={() => setSelectedIndex(index)}
                              onPaste={() => handlePaste(item.text)}
                           />
                        ))}
                     </div>
                  )}
               </div>
            </div>

            {/* Footer */}
            <Separator className='bg-border' />
            <div className=' flex items-center justify-center gap-4 px-3 py-2 bg-secondary/30'>
               <div className='flex items-center gap-1.5 text-[10px] text-muted-foreground'>
                  <kbd className='inline-flex items-center justify-center h-4 px-1.5 rounded bg-secondary border border-border font-mono text-[10px]'>
                     <ArrowUp className='w-2.5 h-2.5' />
                     <ArrowDown className='w-2.5 h-2.5' />
                  </kbd>
                  <span>Navigate</span>
               </div>
               <div className='flex items-center gap-1.5 text-[10px] text-muted-foreground'>
                  <kbd className='inline-flex items-center justify-center h-4 px-1.5 rounded bg-secondary border border-border font-mono text-[10px]'>
                     <CornerDownLeft className='w-2.5 h-2.5' />
                  </kbd>
                  <span>Paste</span>
               </div>
               <div className='flex items-center gap-1.5 text-[10px] text-muted-foreground'>
                  <kbd className='inline-flex items-center justify-center h-4 px-1.5 rounded bg-secondary border border-border font-mono text-[10px]'>
                     esc
                  </kbd>
                  <span>Close</span>
               </div>
            </div>
         </div>

         <SettingsModal
            isOpen={showSettings}
            onClose={() => setShowSettings(false)}
         />
      </>
   );
}
