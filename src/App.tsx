import { useEffect } from 'react';
import { QuickPasteWindow } from './components/QuickPasteWindow';
import { useClipboardStore } from './store/clipboardStore';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { ClipboardItem } from './types/clipboard';
import './App.css';

function App() {
   const { setItems, addItem } = useClipboardStore();

   useEffect(() => {
      // Load initial clipboard items
      const loadItems = async () => {
         try {
            const items = await invoke<ClipboardItem[]>('get_clipboard_items', {
               limit: 200,
            });
            setItems(items);
         } catch (error) {
            console.error('Failed to load clipboard items:', error);
         }
      };

      loadItems();

      // Listen for new clipboard items
      const unlisten = listen<ClipboardItem>('clipboard-new-item', (event) => {
         addItem(event.payload);
      });

      return () => {
         unlisten.then((fn) => fn());
      };
   }, [setItems, addItem]);

   return (
      <div className='main-layout'>
         <QuickPasteWindow />
      </div>
   );
}

export default App;
