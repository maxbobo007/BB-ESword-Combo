import { Person, Tense } from '@/conjugation/engine';

// "如果这个动词完全规则，应该怎么变"：只用标准词尾，不考虑词干变化、拼写变化和不规则表。
// 用来和真实变位比较，比出来不一样的就是不规则形式，在变位表里高亮。

const END = {
  presente: { ar: ['o', 'as', 'a', 'amos', 'áis', 'an'], er: ['o', 'es', 'e', 'emos', 'éis', 'en'], ir: ['o', 'es', 'e', 'imos', 'ís', 'en'] },
  indefinido: { ar: ['é', 'aste', 'ó', 'amos', 'asteis', 'aron'], er: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'], ir: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron'] },
  imperfecto: { ar: ['aba', 'abas', 'aba', 'ábamos', 'abais', 'aban'], er: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'], ir: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'] },
  subj: { ar: ['e', 'es', 'e', 'emos', 'éis', 'en'], er: ['a', 'as', 'a', 'amos', 'áis', 'an'], ir: ['a', 'as', 'a', 'amos', 'áis', 'an'] },
  futuro: ['é', 'ás', 'á', 'emos', 'éis', 'án'],
  condicional: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían'],
} as const;

const HABER = ['he', 'has', 'ha', 'hemos', 'habéis', 'han'];
const HABIA = ['había', 'habías', 'había', 'habíamos', 'habíais', 'habían'];
const ESTAR = ['estoy', 'estás', 'está', 'estamos', 'estáis', 'están'];

const group = (inf: string) => (inf.endsWith('ar') ? 'ar' : inf.endsWith('er') ? 'er' : 'ir') as 'ar' | 'er' | 'ir';
const stem = (inf: string) => inf.slice(0, -2);
const plainInf = (inf: string) => inf.normalize('NFD').replace(/[́]/g, '').normalize('NFC'); // oír → oir

export const regularParticiple = (inf: string) => stem(inf) + (group(inf) === 'ar' ? 'ado' : 'ido');
export const regularGerund = (inf: string) => stem(inf) + (group(inf) === 'ar' ? 'ando' : 'iendo');

export const regularForm = (inf: string, tense: Tense, p: Person): string | null => {
  const g = group(inf);
  const s = stem(inf);
  switch (tense) {
    case 'presente':
      return s + END.presente[g][p];
    case 'indefinido':
      return s + END.indefinido[g][p];
    case 'imperfecto':
      return s + END.imperfecto[g][p];
    case 'futuro':
      return plainInf(inf) + END.futuro[p];
    case 'condicional':
      return plainInf(inf) + END.condicional[p];
    case 'subjPresente':
      return s + END.subj[g][p];
    case 'imperativo':
      if (p === 0) return null;
      if (p === 1) return s + END.presente[g][2];
      if (p === 4) return inf.slice(0, -1) + 'd';
      return s + END.subj[g][p];
    case 'perfecto':
      return `${HABER[p]} ${regularParticiple(inf)}`;
    case 'pluscuamperfecto':
      return `${HABIA[p]} ${regularParticiple(inf)}`;
    case 'gerundio':
      return `${ESTAR[p]} ${regularGerund(inf)}`;
  }
};
