import { create } from 'zustand';
import type { StyleData } from '../types/style';
import type { GenerateOptions, PromptResult, HistoryItem } from '../types/prompt';
import { generatePrompt } from '../lib/prompt-generator';
import { saveToHistory, getHistory, getFavorites, addToFavorites, removeFromFavorites } from '../lib/storage';

interface PromptStore {
  // Loaded styles
  styles: StyleData[];
  loadedStyles: boolean;

  // Current configuration
  selectedStyleId: string | null;
  selectedLookId: number | null;
  selectedSceneId: number | null;
  selectedPropIds: number[];
  N: number;
  ratio: string;
  customYaml: any | null;

  // Generated result
  currentPrompt: PromptResult | null;

  // History and favorites
  history: HistoryItem[];
  favorites: HistoryItem[];

  // Actions
  loadStyles: (styles: StyleData[]) => void;
  setStyle: (id: string) => void;
  setLook: (id: number) => void;
  setScene: (id: number) => void;
  toggleProp: (id: number) => void;
  setN: (n: number) => void;
  setRatio: (ratio: string) => void;
  uploadYaml: (yaml: any) => void;
  generate: () => void;
  toggleFavorite: (item: HistoryItem) => void;
  loadFromHistory: (item: HistoryItem) => void;
  refreshHistory: () => void;
}

export const usePromptStore = create<PromptStore>((set, get) => ({
  // Initial state
  styles: [],
  loadedStyles: false,
  selectedStyleId: null,
  selectedLookId: null,
  selectedSceneId: null,
  selectedPropIds: [],
  N: 5,
  ratio: '3:4',
  customYaml: null,
  currentPrompt: null,
  history: getHistory(),
  favorites: getFavorites(),

  // Actions
  loadStyles: (styles) => set({ styles, loadedStyles: true }),

  setStyle: (id) => set({
    selectedStyleId: id,
    selectedLookId: null,
    selectedSceneId: null,
    selectedPropIds: []
  }),

  setLook: (id) => set({ selectedLookId: id }),

  setScene: (id) => set({ selectedSceneId: id }),

  toggleProp: (id) => set((state) => {
    const propIds = state.selectedPropIds.includes(id)
      ? state.selectedPropIds.filter(p => p !== id)
      : [...state.selectedPropIds, id];
    return { selectedPropIds: propIds };
  }),

  setN: (n) => set({ N: n }),

  setRatio: (ratio) => set({ ratio }),

  uploadYaml: (yaml) => set({ customYaml: yaml }),

  generate: () => {
    const state = get();
    const { selectedStyleId, selectedLookId, selectedSceneId, selectedPropIds, N, ratio, styles } = state;

    if (!selectedStyleId || !selectedLookId || !selectedSceneId) {
      console.error('Missing required selections');
      return;
    }

    const style = styles.find(s => s.id === selectedStyleId);
    if (!style) {
      console.error('Style not found');
      return;
    }

    const options: GenerateOptions = {
      styleId: selectedStyleId,
      lookId: selectedLookId,
      sceneId: selectedSceneId,
      propIds: selectedPropIds,
      N,
      ratio
    };

    try {
      const result = generatePrompt(style, options);

      // Create history item
      const historyItem: HistoryItem = {
        ...result,
        id: Date.now().toString(),
        timestamp: Date.now(),
        config: options
      };

      // Save to history
      saveToHistory(historyItem);

      set({
        currentPrompt: result,
        history: getHistory()
      });
    } catch (error) {
      console.error('Generation failed:', error);
    }
  },

  toggleFavorite: (item) => {
    const state = get();
    const isFavorited = state.favorites.some(f => f.id === item.id);

    if (isFavorited) {
      removeFromFavorites(item.id);
    } else {
      addToFavorites(item);
    }

    set({ favorites: getFavorites() });
  },

  loadFromHistory: (item) => {
    const { config } = item;
    set({
      selectedStyleId: config.styleId,
      selectedLookId: config.lookId,
      selectedSceneId: config.sceneId,
      selectedPropIds: config.propIds || [],
      N: config.N,
      ratio: config.ratio,
      currentPrompt: item
    });
  },

  refreshHistory: () => {
    set({
      history: getHistory(),
      favorites: getFavorites()
    });
  }
}));
