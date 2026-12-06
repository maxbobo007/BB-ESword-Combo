import { conjugate, Person, Tense } from '@/conjugation/engine';
import { buildExample } from '@/conjugation/examples';
import { IMPERATIVE_PERSON_ES, PRONOUN_ES } from '@/conjugation/tenses';
import { personsFor, stemLength } from '@/learn/path';
import { toGridWord, baseLetter } from '@/utils/letters';

export type Verdict = 'correct' | 'accent' | 'wrong';

// 判定一次作答：完全一致 = 对；只有重音不对 = accent（错一级）；其他 = 错
export const judge = (input: string, answer: string): Verdict => {
  const a = toGridWord(input);
  const b = toGridWord(answer);
  if (a.join('') === b.join('')) return 'correct';
  if (a.length === b.length && a.every((ch, i) => baseLetter(ch) === baseLetter(b[i]))) return 'accent';
  return 'wrong';
};

const COMPOUND: Partial<Record<Tense, { aux: string; partLabel: string }>> = {
  perfecto: { aux: 'haber', partLabel: '过去分词' },
  pluscuamperfecto: { aux: 'haber', partLabel: '过去分词' },
  gerundio: { aux: 'estar', partLabel: '副动词' },
};

export interface DrillRow {
  key: string;
  label: string; // 人称，例如 "yo"
  prefix: string; // 已经给出的部分（填词尾时给词干）
  answer: string; // 要填的部分
  suffix: string; // 后面给出的部分（复合时态显示分词）
  full: string; // 完整形式，用于朗读和展示
}

// 一个 动词 × 时态 的变位表练习
// mode = 'ending'：给出词干，只填词尾；'full'：整词自己填
// 复合时态（现在完成时、过去完成时、进行时）：先填分词/副动词，再填 6 个人称的助动词
export const buildDrillRows = (inf: string, tense: Tense, vosotros: boolean, mode: 'ending' | 'full'): DrillRow[] => {
  const rows: DrillRow[] = [];
  const compound = COMPOUND[tense];
  const persons = personsFor(tense, vosotros);
  if (compound) {
    const sample = conjugate(inf, tense, persons[0])!;
    const part = sample.answer;
    const cut = mode === 'ending' ? stemLength(part, inf) : 0;
    rows.push({ key: 'part', label: compound.partLabel, prefix: part.slice(0, cut), answer: part.slice(cut), suffix: '', full: part });
    for (const p of persons) {
      const c = conjugate(inf, tense, p)!;
      const aux = c.auxiliary!;
      const auxCut = mode === 'ending' ? stemLength(aux, compound.aux) : 0;
      rows.push({
        key: `p${p}`,
        label: PRONOUN_ES[p],
        prefix: aux.slice(0, auxCut),
        answer: aux.slice(auxCut),
        suffix: ` ${part}`,
        full: c.form,
      });
    }
    return rows;
  }
  for (const p of persons) {
    const c = conjugate(inf, tense, p);
    if (!c) continue;
    const cut = mode === 'ending' ? stemLength(c.form, inf) : 0;
    rows.push({
      key: `p${p}`,
      label: tense === 'imperativo' ? IMPERATIVE_PERSON_ES[p] : PRONOUN_ES[p],
      prefix: c.form.slice(0, cut),
      answer: c.form.slice(cut),
      suffix: '',
      full: c.form,
    });
  }
  return rows;
};

export interface SentenceItem {
  key: string;
  person: Person;
  label: string;
  before: string; // 空格前的句子
  after: string; // 空格后的句子
  answer: string;
  sentence: string;
  translation: string;
}

// 句子填空：每个人称一句，顺序打乱
export const buildSentenceItems = (inf: string, tense: Tense, vosotros: boolean, rng: () => number = Math.random): SentenceItem[] => {
  const items: SentenceItem[] = [];
  for (const p of personsFor(tense, vosotros)) {
    const ex = buildExample(inf, tense, p);
    if (!ex) continue;
    const i = ex.es.toLocaleLowerCase('es').indexOf(ex.answer.toLocaleLowerCase('es'));
    if (i < 0) continue;
    items.push({
      key: `s${p}`,
      person: p,
      label: tense === 'imperativo' ? IMPERATIVE_PERSON_ES[p] : PRONOUN_ES[p],
      before: ex.es.slice(0, i),
      after: ex.es.slice(i + ex.answer.length),
      answer: ex.es.slice(i, i + ex.answer.length),
      sentence: ex.es,
      translation: ex.zh,
    });
  }
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
};
