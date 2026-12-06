import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Tense } from '@/conjugation/engine';
import { buildDrillRows, judge, Verdict } from '@/learn/drill';
import { LetterKeyboard } from '@/components/LetterKeyboard';
import { usePhysicalKeyboard } from '@/learn/useTyping';
import { speakSpanish } from '@/utils/speech';
import { announce } from '@/utils/announce';
import { colors, latin, radius, space, type, webFocus } from '@/theme';

interface Props {
  inf: string;
  tense: Tense;
  vosotros: boolean;
  mode: 'ending' | 'full';
  onDone: (mistakes: number) => void;
}

type RowState = { input: string; verdict?: Verdict; tries: number; revealed?: boolean };

const MAX_TRIES = 2;

// 变位表练习：一行一个人称；"检查"后对的变绿，只错重音变黄，错两次显示答案
export const TableDrill: React.FC<Props> = ({ inf, tense, vosotros, mode, onDone }) => {
  const { width } = useWindowDimensions();
  const rows = useMemo(() => buildDrillRows(inf, tense, vosotros, mode), [inf, tense, vosotros, mode]);
  const [states, setStates] = useState<RowState[]>(() => rows.map(() => ({ input: '', tries: 0 })));
  const [active, setActive] = useState(0);
  const [mistakes, setMistakes] = useState(0);

  const finished = (s: RowState) => s.verdict === 'correct' || s.revealed;
  const allDone = states.every(finished);

  const update = (i: number, patch: Partial<RowState>) =>
    setStates(prev => prev.map((s, k) => (k === i ? { ...s, ...patch } : s)));

  const nextOpen = (from: number) => {
    for (let k = 1; k <= rows.length; k++) {
      const i = (from + k) % rows.length;
      if (!finished(states[i])) return i;
    }
    return from;
  };

  const onLetter = (l: string) => {
    if (allDone || finished(states[active])) return;
    const s = states[active];
    if ([...s.input].length >= [...rows[active].answer].length + 3) return;
    update(active, { input: s.input + l.toLocaleLowerCase('es'), verdict: undefined });
  };

  const onDelete = () => {
    if (allDone || finished(states[active])) return;
    const chars = [...states[active].input];
    chars.pop();
    update(active, { input: chars.join(''), verdict: undefined });
  };

  const onCheck = () => {
    if (allDone) return onDone(mistakes);
    const row = rows[active];
    const s = states[active];
    if (finished(s) || !s.input) return;
    const v = judge(s.input, row.answer);
    if (v === 'correct') {
      update(active, { verdict: v });
      speakSpanish(row.full);
      announce(`${row.label} ${row.full}，正确`);
      setActive(nextOpen(active));
      return;
    }
    const tries = s.tries + 1;
    if (tries >= MAX_TRIES) {
      update(active, { verdict: v, tries, revealed: true, input: row.answer });
      setMistakes(m => m + (v === 'accent' ? 0.5 : 1));
      announce(`正确答案是 ${row.full}`);
      setActive(nextOpen(active));
    } else {
      update(active, { verdict: v, tries });
      announce(v === 'accent' ? '重音不对，再试一次' : '不对，再试一次');
    }
  };

  usePhysicalKeyboard({ onLetter, onDelete, onEnter: onCheck });

  return (
    <View style={styles.wrap}>
      <ScrollView contentContainerStyle={styles.list}>
        <Text style={styles.hint}>
          {mode === 'ending' ? '词干已经给出，只填词尾。' : '整词自己填。'}点一行可以切换；填好按「检查」。
        </Text>
        {rows.map((row, i) => {
          const s = states[i];
          const isActive = i === active && !finished(s);
          const shown = s.verdict === 'correct' || s.revealed ? row.answer : s.input;
          return (
            <Pressable
              key={row.key}
              role="button"
              aria-label={`${row.label}：${row.prefix}${shown || '空'}${row.suffix}${s.verdict === 'correct' ? '，正确' : s.revealed ? '，已显示答案' : s.verdict === 'accent' ? '，重音不对' : s.verdict === 'wrong' ? '，不对' : ''}`}
              aria-selected={isActive}
              onPress={() => !finished(s) && setActive(i)}
              style={sv => [
                styles.row,
                isActive && styles.rowActive,
                s.verdict === 'correct' && styles.rowCorrect,
                s.revealed && styles.rowRevealed,
                webFocus(sv),
              ]}
            >
              <Text style={[styles.label, latin(600)]}>{row.label}</Text>
              <Text style={[styles.cell, latin(800)]} accessibilityLanguage="es-ES">
                <Text style={styles.given}>{row.prefix}</Text>
                <Text
                  style={[
                    styles.typed,
                    s.verdict === 'wrong' && !s.revealed && styles.typedWrong,
                    s.verdict === 'accent' && !s.revealed && styles.typedAccent,
                    s.revealed && styles.typedRevealed,
                  ]}
                >
                  {shown}
                </Text>
                {isActive && <Text style={styles.caret}>▏</Text>}
                <Text style={styles.given}>{row.suffix}</Text>
              </Text>
              <Text style={styles.mark}>
                {s.verdict === 'correct'
                  ? '✓'
                  : s.revealed
                    ? '答案'
                    : s.verdict === 'accent'
                      ? '´ 重音'
                      : s.verdict === 'wrong'
                        ? '✕'
                        : ''}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={styles.tray}>
        {allDone ? (
          <Pressable
            role="button"
            aria-label="完成这一步"
            onPress={() => onDone(mistakes)}
            style={s => [styles.doneButton, s.pressed && styles.pressed, webFocus(s)]}
          >
            <Text style={styles.doneText}>完成这一步 ›</Text>
          </Pressable>
        ) : (
          <LetterKeyboard width={width} onLetter={onLetter} onDelete={onDelete} onEnter={onCheck} enterLabel="检查" />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  list: { padding: space.lg, gap: space.xs, width: '100%', maxWidth: 560, alignSelf: 'center' },
  hint: { ...type.caption, color: colors.inkMuted, marginBottom: space.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 52,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowActive: { borderColor: colors.primary, borderWidth: 2, backgroundColor: colors.primarySoft },
  rowCorrect: { backgroundColor: colors.successSoft, borderColor: colors.tileCorrectEdge },
  rowRevealed: { backgroundColor: colors.surfaceAlt },
  label: { width: 84, fontSize: 14, color: colors.inkMuted },
  cell: { flex: 1, fontSize: 20, color: colors.ink },
  given: { color: colors.inkDisabled },
  typed: { color: colors.ink },
  typedWrong: { color: colors.danger, textDecorationLine: 'underline' },
  typedAccent: { color: colors.warning, textDecorationLine: 'underline' },
  typedRevealed: { color: colors.primaryPressed },
  caret: { color: colors.primary },
  mark: { minWidth: 48, textAlign: 'right', ...type.caption, fontWeight: '700', color: colors.inkMuted },
  tray: {
    backgroundColor: colors.surfaceAlt,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: space.sm,
  },
  doneButton: {
    marginHorizontal: space.lg,
    minHeight: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.85 },
  doneText: { color: colors.onPrimary, fontSize: 17, fontWeight: '800' },
});
