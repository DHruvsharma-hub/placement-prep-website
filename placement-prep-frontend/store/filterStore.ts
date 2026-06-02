import { create } from 'zustand';

interface FilterState {
  company: string[];
  role: string[];
  topic: string[];
  difficulty: string;
  outcome: string;
  yearRange: [number, number];
  setFilter: (key: keyof Omit<FilterState, 'setFilter' | 'clearFilters'>, value: any) => void;
  clearFilters: () => void;
}

const initialState = {
  company: [],
  role: [],
  topic: [],
  difficulty: '',
  outcome: '',
  yearRange: [2020, new Date().getFullYear()] as [number, number],
};

export const useFilterStore = create<FilterState>((set) => ({
  ...initialState,
  setFilter: (key, value) => set((state) => ({ ...state, [key]: value })),
  clearFilters: () => set(initialState),
}));
