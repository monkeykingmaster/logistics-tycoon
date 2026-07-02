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
  importStudentsFromCSV: (csvText: string) => Promise<{ ok: boolean; count: number; errors: string[] }>;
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
    // Always reset to the dashboard on entry so a previously selected student
    // doesn't reopen a stale profile when the teacher comes back to the cabinet.
    set({ selectedStudentId: null, currentSection: 'dashboard' });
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

  importStudentsFromCSV: async (csvText) => {
    const errors: string[] = [];
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'));
    if (lines.length === 0) {
      return { ok: false, count: 0, errors: ['empty'] };
    }
    // Skip header if it looks like one (contains "FIO", "ФИО", "group" etc).
    const firstLine = lines[0]!.toLowerCase();
    const hasHeader = /(фио|fio|group|группа|grade|оценка)/.test(firstLine);
    const dataLines = hasHeader ? lines.slice(1) : lines;
    const imported: MockStudent[] = [];
    for (let i = 0; i < dataLines.length; i++) {
      const raw = dataLines[i]!;
      const cells = raw.split(/[,;\t]/).map((c) => c.trim());
      if (cells.length < 2) {
        errors.push(`line ${i + 1}: expected at least FIO,group`);
        continue;
      }
      const [fio, group, gradeRaw] = cells;
      if (!fio || !group) {
        errors.push(`line ${i + 1}: missing FIO or group`);
        continue;
      }
      const grade = Math.max(2, Math.min(5, Number(gradeRaw) || 3));
      const parts = fio.split(/\s+/);
      const lastName = parts[0] ?? 'Иванов';
      const firstName = parts[1] ?? 'Иван';
      const patronymic = parts.slice(2).join(' ') || '';
      const id = `csv-${Date.now()}-${i}`;
      imported.push({
        id,
        firstName,
        lastName,
        patronymic,
        avatarColor: '#2B4570',
        groupId: group,
        studentBookNumber: `CSV-${String(i + 1).padStart(4, '0')}`,
        email: `${lastName}.${firstName}@imported.edu`.toLowerCase(),
        enrollDate: new Date().toISOString().slice(0, 10),
        performance: 'average',
        sessions: [],
        currentGrade: grade,
        totalPlaytimeMinutes: 0,
        lastActiveDate: new Date().toISOString(),
      });
    }
    if (imported.length === 0) {
      return { ok: false, count: 0, errors };
    }
    const merged = [...get().students, ...imported];
    await idbSet(STORAGE_KEY, merged);
    set({ students: merged });
    return { ok: true, count: imported.length, errors };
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
