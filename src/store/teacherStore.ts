import { create } from 'zustand';
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval';
import { generateMockStudents, type MockStudent } from '@/data/mockStudents';

export type TeacherSection =
  | 'dashboard'
  | 'students'
  | 'scenarios'
  | 'grading'
  | 'export'
  | 'settings';

const STORAGE_KEY = 'tt-teacher-mock-v1';

export interface TeacherFilter {
  group: string | 'all';
  performance: 'all' | 'top' | 'average' | 'struggling';
  search: string;
}

export interface TeacherSort {
  column: string;
  direction: 'asc' | 'desc';
}

interface TeacherStore {
  students: MockStudent[];
  isLoaded: boolean;
  currentSection: TeacherSection;
  selectedStudentId: string | null;
  studentsFilter: TeacherFilter;
  studentsSort: TeacherSort;

  initialize: () => Promise<void>;
  regenerateMockData: (newSeed?: number) => Promise<void>;
  resetToDefault: () => Promise<void>;
  setSection: (section: TeacherSection) => void;
  selectStudent: (id: string | null) => void;
  setFilter: (f: Partial<TeacherFilter>) => void;
  setSort: (sort: TeacherSort) => void;
}

export const useTeacherStore = create<TeacherStore>((set, get) => ({
  students: [],
  isLoaded: false,
  currentSection: 'dashboard',
  selectedStudentId: null,
  studentsFilter: { group: 'all', performance: 'all', search: '' },
  studentsSort: { column: 'lastName', direction: 'asc' },

  initialize: async () => {
    if (get().isLoaded) return;
    const stored = await idbGet<MockStudent[]>(STORAGE_KEY);
    if (stored && Array.isArray(stored) && stored.length > 0) {
      set({ students: stored, isLoaded: true });
      return;
    }
    const fresh = generateMockStudents(42);
    await idbSet(STORAGE_KEY, fresh);
    set({ students: fresh, isLoaded: true });
  },

  regenerateMockData: async (newSeed) => {
    const seed = newSeed ?? Date.now();
    const next = generateMockStudents(seed);
    await idbSet(STORAGE_KEY, next);
    set({ students: next, selectedStudentId: null });
  },

  resetToDefault: async () => {
    await idbDel(STORAGE_KEY);
    const fresh = generateMockStudents(42);
    await idbSet(STORAGE_KEY, fresh);
    set({ students: fresh, selectedStudentId: null });
  },

  setSection: (currentSection) => set({ currentSection }),
  selectStudent: (selectedStudentId) =>
    set((s) => ({
      selectedStudentId,
      currentSection: selectedStudentId ? 'students' : s.currentSection,
    })),
  setFilter: (partial) =>
    set((s) => ({ studentsFilter: { ...s.studentsFilter, ...partial } })),
  setSort: (studentsSort) => set({ studentsSort }),
}));
