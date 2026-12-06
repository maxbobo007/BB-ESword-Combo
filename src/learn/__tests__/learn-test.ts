import { buildDrillRows, buildSentenceItems, judge } from '@/learn/drill';
import { isIrregularForm, learnableVerbs, RECOMMENDED_PATH, stemLength, unitsFor } from '@/learn/path';
import { buildUnitPuzzle } from '@/learn/unitPuzzle';
import { DEFAULT_TENSES, TENSES } from '@/conjugation/tenses';
import { regularForm } from '@/conjugation/regular';
import { createRng } from '@/utils/puzzleGenerator';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const ALL = TENSES.map(t => t.id);

describe('答案判定', () => {
  it('完全一致算对，只差重音算"错一级"，其他算错；不区分大小写', () => {
    expect(judge('hablé', 'hablé')).toBe('correct');
    expect(judge('HABLÉ', 'hablé')).toBe('correct');
    expect(judge('hable', 'hablé')).toBe('accent');
    expect(judge('hablo', 'hablé')).toBe('wrong');
    expect(judge('habl', 'hablé')).toBe('wrong');
    // Ñ 是独立字母，不能当成"只差重音"
    expect(judge('ano', 'año')).toBe('wrong');
  });
});

describe('变位表练习的题目', () => {
  it('填词尾：给出词干，只填词尾；拼起来就是完整形式', () => {
    const rows = buildDrillRows('hablar', 'presente', true, 'ending');
    expect(rows.map(r => r.prefix + r.answer)).toEqual(['hablo', 'hablas', 'habla', 'hablamos', 'habláis', 'hablan']);
    expect(rows.every(r => r.prefix === 'habl')).toBe(true);
  });

  it('不规则动词的词干只给到和原形相同的部分（tengo → ten + go）', () => {
    const rows = buildDrillRows('tener', 'presente', true, 'ending');
    expect(rows[0]).toMatchObject({ prefix: 'ten', answer: 'go' });
    expect(rows[1]).toMatchObject({ prefix: 't', answer: 'ienes' });
    // ser 和原形没有共同前缀：整词都要填
    expect(buildDrillRows('ser', 'indefinido', true, 'ending')[0]).toMatchObject({ prefix: '', answer: 'fui' });
  });

  it('填整词：不给任何字母', () => {
    const rows = buildDrillRows('comer', 'indefinido', true, 'full');
    expect(rows.every(r => r.prefix === '')).toBe(true);
    expect(rows.map(r => r.answer)).toEqual(['comí', 'comiste', 'comió', 'comimos', 'comisteis', 'comieron']);
  });

  it('复合时态：先填分词，再填 6 个人称的助动词', () => {
    const rows = buildDrillRows('hacer', 'perfecto', true, 'full');
    expect(rows[0]).toMatchObject({ label: '过去分词', answer: 'hecho' });
    expect(rows.slice(1).map(r => r.answer)).toEqual(['he', 'has', 'ha', 'hemos', 'habéis', 'han']);
    expect(rows.slice(1).every(r => r.suffix === ' hecho')).toBe(true);
    const prog = buildDrillRows('leer', 'gerundio', true, 'ending');
    expect(prog[0]).toMatchObject({ label: '副动词', prefix: 'le', answer: 'yendo' });
    expect(prog[1]).toMatchObject({ prefix: 'est', answer: 'oy' });
  });

  it('关掉 vosotros 后没有 vosotros 这一行；命令式没有 yo', () => {
    expect(buildDrillRows('hablar', 'presente', false, 'full').map(r => r.label)).not.toContain('vosotros');
    expect(buildDrillRows('hablar', 'imperativo', true, 'full').map(r => r.label)).toEqual([
      'tú', 'usted', 'nosotros', 'vosotros', 'ustedes',
    ]);
  });
});

describe('句子填空', () => {
  it('每个人称一句，空格处就是答案，拼回去等于原句；顺序打乱', () => {
    const items = buildSentenceItems('vivir', 'presente', true, createRng(3));
    expect(items).toHaveLength(6);
    for (const it of items) {
      expect(it.before + it.answer + it.after).toBe(it.sentence);
      expect(it.translation.length).toBeGreaterThan(0);
    }
    expect(items.map(i => i.person)).not.toEqual([0, 1, 2, 3, 4, 5]);
  });
});

describe('学习路线与不规则形式', () => {
  it('规则动词没有不规则形式；tener、ser 有', () => {
    expect([0, 1, 2, 3, 4, 5].some(p => isIrregularForm('hablar', 'presente', p as 0))).toBe(false);
    expect(isIrregularForm('tener', 'presente', 0)).toBe(true);
    expect(isIrregularForm('tener', 'presente', 3)).toBe(false); // tenemos 是规则的
    expect(isIrregularForm('ser', 'indefinido', 0)).toBe(true);
    expect(regularForm('oír', 'futuro', 0)).toBe('oiré');
  });

  it('推荐路线从三个规则范本开始，路线上的动词都能学', () => {
    expect(RECOMMENDED_PATH.slice(0, 3)).toEqual(['hablar', 'comer', 'vivir']);
    const learnable = learnableVerbs().map(v => v.spanish);
    for (const v of RECOMMENDED_PATH) expect(learnable).toContain(v);
    expect(learnable.slice(0, 3)).toEqual(['hablar', 'comer', 'vivir']);
  });

  it('单元按学习顺序排列，只包含设置里开启、且这个动词能出题的时态', () => {
    expect(unitsFor('hablar', DEFAULT_TENSES)[0]).toBe('presente');
    expect(unitsFor('hablar', DEFAULT_TENSES)).not.toContain('condicional');
    expect(unitsFor('poder', ALL)).not.toContain('imperativo'); // poder 不出命令式
    expect(unitsFor('querer', ALL)).not.toContain('indefinido');
  });

  it('词干长度：不会把要考的词尾也算进词干', () => {
    expect(stemLength('hablé', 'hablar')).toBe(4);
    expect(stemLength('hablaremos', 'hablar')).toBe(4);
    expect(stemLength('fui', 'ir')).toBe(0);
  });
});

describe('单元的专属填字', () => {
  it('只用这一个动词的变位，正方形棋盘，至少 3 个词', () => {
    for (const [inf, tense] of [['hablar', 'presente'], ['tener', 'indefinido'], ['vivir', 'imperfecto']] as const) {
      const puzzle = buildUnitPuzzle(inf, tense, true, ['presente'], ALL)!;
      expect(puzzle).not.toBeNull();
      expect(puzzle.rows).toBe(puzzle.cols);
      expect(puzzle.words.length).toBeGreaterThanOrEqual(3);
      for (const w of puzzle.words) expect(w.id.startsWith(`c:${inf}:`)).toBe(true);
    }
  });
});
