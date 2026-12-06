import { Tense } from '@/conjugation/engine';
import { conjugationItem } from '@/conjugation/items';
import { personsFor, unitsFor, verbWord } from '@/learn/path';
import { PuzzleGenerator } from '@/utils/puzzleGenerator';
import { CrosswordPuzzle, Word } from '@/types/game';

const ATTEMPTS = 12;

// 单元第 ⑤ 步：只用这个动词出的专属填字。
// 主体是本时态的各人称，再混入已学过的其他时态（同一动词内的时态辨别）。
export const buildUnitPuzzle = (
  inf: string,
  tense: Tense,
  vosotros: boolean,
  learnedTenses: Tense[],
  enabled: Tense[]
): CrosswordPuzzle | null => {
  const verb = verbWord(inf);
  if (!verb) return null;
  const items: Word[] = [];
  const seen = new Set<string>();
  const add = (t: Tense, limit: number) => {
    let n = 0;
    for (const p of personsFor(t, vosotros)) {
      if (n >= limit) break;
      const item = conjugationItem(verb, t, p);
      if (!item || seen.has(item.spanish)) continue;
      seen.add(item.spanish);
      items.push(item);
      n++;
    }
  };
  add(tense, 6);
  for (const t of unitsFor(inf, enabled).filter(x => x !== tense && learnedTenses.includes(x))) add(t, 2);

  const size = items.some(w => [...w.spanish].length > 9) ? 11 : 9;
  let best: CrosswordPuzzle | null = null;
  for (let i = 0; i < ATTEMPTS; i++) {
    const shuffled = [...items].sort(() => Math.random() - 0.5);
    const puzzle = new PuzzleGenerator(size).generatePuzzle([], {
      difficulty: 'medium',
      square: true,
      fillers: shuffled,
      maxWords: 7,
    });
    if (!best || puzzle.words.length > best.words.length) best = puzzle;
  }
  return best && best.words.length >= 3 ? best : null;
};
