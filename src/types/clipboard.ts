export type ClipboardItem = {
   id: string; // uuid
   kind: 'text'; // MVP text only
   text: string; // clipboard content
   createdAt: number; // epoch ms
   pinned: boolean;
   sourceApp?: string; // optional later
   tags?: string[]; // later
};

export type ClipboardState = {
   items: ClipboardItem[];
   searchQuery: string;
   selectedIndex: number;
   setItems: (items: ClipboardItem[]) => void;
   addItem: (item: ClipboardItem) => void;
   togglePin: (id: string) => void;
   deleteItem: (id: string) => void;
   setSearchQuery: (query: string) => void;
   setSelectedIndex: (index: number) => void;
   getFilteredItems: () => ClipboardItem[];
};
