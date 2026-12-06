import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Tense } from '@/conjugation/engine';

// "按动词学"的进度：每个 动词 × 时态 一个单元，记录学到第几步。
// v0.4 会迁移到 SQLite 学习日志；现在先存 AsyncStorage。

const STORAGE_KEY = '@bb_esword_verb_progress';

// 单元的步骤：0 看表 → 1 填词尾 → 2 填整词 → 3 句子填空 → 4 专属填字 → 5 完成
export const UNIT_STEPS = ['看表', '填词尾', '填整词', '句子填空', '专属填字'] as const;
export const UNIT_DONE = UNIT_STEPS.length;

export interface UnitProgress {
  step: number; // 已经完成的步骤数（0–5）
  updatedAt: number;
  mistakes?: number;
}

type ProgressMap = Record<string, UnitProgress>;

export const unitKey = (inf: string, tense: Tense) => `${inf}:${tense}`;

interface VerbProgressState {
  progress: ProgressMap;
  loaded: boolean;
  load: () => Promise<void>;
  // 完成某一步（只会前进，不会倒退）
  completeStep: (inf: string, tense: Tense, step: number, mistakes?: number) => void;
  resetUnit: (inf: string, tense: Tense) => void;
}

const persist = (progress: ProgressMap) =>
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(progress)).catch(e =>
    console.error('Failed to save verb progress:', e)
  );

export const useVerbProgressStore = create<VerbProgressState>((set, get) => ({
  progress: {},
  loaded: false,

  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) set({ progress: JSON.parse(raw) as ProgressMap });
    } catch (e) {
      console.error('Failed to load verb progress:', e);
    } finally {
      set({ loaded: true });
    }
  },

  completeStep: (inf, tense, step, mistakes = 0) => {
    const key = unitKey(inf, tense);
    const prev = get().progress[key];
    const nextStep = Math.max(prev?.step ?? 0, step + 1);
    const progress = {
      ...get().progress,
      [key]: { step: nextStep, updatedAt: Date.now(), mistakes: (prev?.mistakes ?? 0) + mistakes },
    };
    set({ progress });
    persist(progress);
  },

  resetUnit: (inf, tense) => {
    const progress = { ...get().progress };
    delete progress[unitKey(inf, tense)];
    set({ progress });
    persist(progress);
  },
}));

export const unitStep = (progress: ProgressMap, inf: string, tense: Tense) =>
  progress[unitKey(inf, tense)]?.step ?? 0;

export const isUnitDone = (progress: ProgressMap, inf: string, tense: Tense) =>
  unitStep(progress, inf, tense) >= UNIT_DONE;
