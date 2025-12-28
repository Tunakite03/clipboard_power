import { create } from 'zustand';
import { ClipboardItem, ClipboardState } from '../types/clipboard';

export const useClipboardStore = create<ClipboardState>((set, get) => ({
  items: [],
  searchQuery: '',
  selectedIndex: 0,

  setItems: (items) => set({ items }),

  addItem: (item) => {
    const { items } = get();
    // Check if duplicate (same text)
    const isDuplicate = items.some(
      (existing) => existing.text === item.text && existing.kind === item.kind
    );
    if (!isDuplicate) {
      set({ items: [item, ...items] });
    }
  },

  togglePin: (id) => {
    const { items } = get();
    const updatedItems = items.map((item) =>
      item.id === id ? { ...item, pinned: !item.pinned } : item
    );
    set({ items: updatedItems });
  },

  deleteItem: (id) => {
    const { items } = get();
    set({ items: items.filter((item) => item.id !== id) });
  },

  setSearchQuery: (searchQuery) => set({ searchQuery, selectedIndex: 0 }),

  setSelectedIndex: (selectedIndex) => set({ selectedIndex }),

  getFilteredItems: () => {
    const { items, searchQuery } = get();
    const query = searchQuery.toLowerCase().trim();

    // Separate pinned and unpinned items
    const pinnedItems = items.filter((item) => item.pinned);
    const unpinnedItems = items.filter((item) => !item.pinned);

    // Filter based on search query
    const filterItems = (itemList: ClipboardItem[]) => {
      if (!query) return itemList;
      return itemList.filter((item) =>
        item.text.toLowerCase().includes(query)
      );
    };

    // Return pinned first, then unpinned
    return [...filterItems(pinnedItems), ...filterItems(unpinnedItems)];
  },
}));
