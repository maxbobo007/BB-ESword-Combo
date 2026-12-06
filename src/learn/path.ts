import { conjugate, Person, Tense } from '@/conjugation/engine';
import { isUsable } from '@/conjugation/examples';
import { regularForm } from '@/conjugation/regular';
import { SAMPLE_WORDS } from '@/data/words';
import { Word } from '@/types/game';

// 推荐学习路线：先学三个规则范本，建立"词干 + 词尾"的概念；再按使用频率学不规则动词
export const RECOMMENDED_PATH = [
  'hablar', 'comer', 'vivir',
  'ser', 'estar', 'tener', 'ir', 'hacer', 'poder', 'decir', 'querer', 'saber',
  'venir', 'poner', 'salir', 'dar', 'ver', 'pedir', 'dormir', 'pensar', 'volver',
  'jugar', 'conocer', 'llevar', 'dejar', 'encontrar', 'empezar', 'seguir', 'sentir',
  'oír', 'traer', 'leer', 'escribir', 'abrir', 'trabajar', 'estudiar', 'aprender',
];

// 一个动词里时态的学习顺序（逐级解锁）
export const UNIT_ORDER: Tense[] = [
  'presente', 'indefinido', 'perfecto', 'imperfecto', 'gerundio', 'futuro', 'imperativo',
  'condicional', 'subjPresente', 'pluscuamperfecto',
];

// 这个动词在设置开启的时态里，有哪些能学的单元
export const unitsFor = (inf: string, enabled: Tense[]): Tense[] =>
  UNIT_ORDER.filter(t => enabled.includes(t) && isUsable(inf, t));

export const verbWord = (inf: string): Word | undefined =>
  SAMPLE_WORDS.find(w => w.pos === 'verb' && w.spanish === inf);

// 能出变位题的全部动词（推荐路线里的在前）
export const learnableVerbs = (): Word[] => {
  const verbs = SAMPLE_WORDS.filter(w => w.pos === 'verb' && isUsable(w.spanish, 'presente'));
  const rank = (v: Word) => {
    const i = RECOMMENDED_PATH.indexOf(v.spanish);
    return i < 0 ? 1000 + (v.level === 'A1' ? 0 : 500) : i;
  };
  return [...verbs].sort((a, b) => rank(a) - rank(b));
};

export const personsFor = (tense: Tense, vosotros: boolean): Person[] => {
  const all: Person[] = tense === 'imperativo' ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5];
  return vosotros ? all : all.filter(p => p !== 4);
};

// 这个形式是否不规则（和"完全按规则变"的结果不一样）
export const isIrregularForm = (inf: string, tense: Tense, p: Person) => {
  const real = conjugate(inf, tense, p);
  const reg = regularForm(inf, tense, p);
  return !!real && !!reg && real.form !== reg;
};

// 变位形式和原形的共同前缀长度 = 可以先给出的词干长度
export const stemLength = (form: string, inf: string) => {
  const a = [...form.toLowerCase()];
  const b = [...inf.toLowerCase()];
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return Math.min(i, inf.length - 2);
};
