import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Tense } from '@/conjugation/engine';
import { buildSentenceItems, judge, Verdict } from '@/learn/drill';
import { TENSE_BY_ID } from '@/conjugation/tenses';
import { LetterKeyboard } from '@/components/LetterKeyboard';
import { usePhysicalKeyboard } from '@/learn/useTyping';
import { speakSpanish } from '@/utils/speech';
import { announce } from '@/utils/announce';
import { colors, latin, radius, space, type, webFocus } from '@/theme';

interface Props {
  inf: string;
  tense: Tense;
  vosotros: boolean;
  onDone: (mistakes: number) => void;
}

const MAX_TRIES = 2;

// 句子填空：人称打乱，一次一句；答对后朗读整句
export const SentenceDrill: React.FC<Props> = ({ inf, tense, vosotros, onDone }) => {
  const { width } = useWindowDimensions();
  const items = useMemo(() => buildSentenceItems(inf, tense, vosotros), [inf, tense, vosotros]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [verdict, setVerdict] = useState<Verdict | undefined>();
  const [tries, setTries] = useState(0);
  const [settled, setSettled] = useState<'correct' | 'revealed' | null>(null);
  const [mistakes, setMistakes] = useState(0);

  const item = items[index];
  const last = index >= items.length - 1;

  const advance = () => {
    if (!settled) return;
    if (last) return onDone(mistakes);
    setIndex(i => i + 1);
    setInput('');
    setVerdict(undefined);
    setTries(0);
    setSettled(null);
  };

  const onLetter = (l: string) => {
    if (settled) return;
    if ([...input].length >= [...item.answer].length + 3) return;
    setInput(input + l.toLocaleLowerCase('es'));
    setVerdict(undefined);
  };
  const onDelete = () => {
    if (settled) return;
    const chars = [...input];
    chars.pop();
    setInput(chars.join(''));
    setVerdict(undefined);
  };
  const onCheck = () => {
    if (settled) return advance();
    if (!input) return;
    const v = judge(input, item.answer);
    setVerdict(v);
    if (v === 'correct') {
      setSettled('correct');
      speakSpanish(item.sentence);
      announce(`正确。${item.sentence}`);
      return;
    }
    const t = tries + 1;
    setTries(t);
    if (t >= MAX_TRIES) {
      setSettled('revealed');
      setMistakes(m => m + (v === 'accent' ? 0.5 : 1));
      announce(`正确答案是 ${item.answer}。${item.sentence}`);
    } else {
      announce(v === 'accent' ? '重音不对，再试一次' : '不对，再试一次');
    }
  };

  usePhysicalKeyboard({ onLetter, onDelete, onEnter: onCheck });

  if (!item) return null;
  const shown = settled ? item.answer : input;

  return (
    <View style={styles.wrap}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.progress}>
          第 {index + 1} / {items.length} 句 · {TENSE_BY_ID[tense].zh}
        </Text>
        <View style={styles.card}>
          <Text style={styles.person}>
            人称：<Text style={latin(700)}>{item.label}</Text>
          </Text>
          <Text style={[styles.sentence, latin(600)]} accessibilityLanguage="es-ES">
            {item.before}
            <Text
              style={[
                styles.blank,
                latin(800),
                settled === 'correct' && styles.blankCorrect,
                settled === 'revealed' && styles.blankRevealed,
                !settled && verdict === 'wrong' && styles.blankWrong,
                !settled && verdict === 'accent' && styles.blankAccent,
              ]}
            >
              {shown || '＿＿＿'}
            </Text>
            {item.after}
          </Text>
          <Text style={styles.translation}>{item.translation}</Text>
          {!settled && verdict === 'accent' && <Text style={styles.feedbackAccent}>字母对了，重音不对</Text>}
          {!settled && verdict === 'wrong' && <Text style={styles.feedbackWrong}>不对，再试一次</Text>}
          {settled === 'revealed' && (
            <Text style={styles.feedbackWrong}>
              正确答案：<Text style={latin(800)}>{item.answer}</Text>
            </Text>
          )}
          {settled === 'correct' && <Text style={styles.feedbackCorrect}>✓ 正确</Text>}
        </View>
      </ScrollView>
      <View style={styles.tray}>
        {settled ? (
          <Pressable
            role="button"
            aria-label={last ? '完成这一步' : '下一句'}
            onPress={advance}
            style={s => [styles.nextButton, s.pressed && styles.pressed, webFocus(s)]}
          >
            <Text style={styles.nextText}>{last ? '完成这一步 ›' : '下一句 ›'}</Text>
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
  content: { padding: space.lg, width: '100%', maxWidth: 560, alignSelf: 'center', gap: space.md },
  progress: { ...type.caption, color: colors.inkMuted },
  card: {
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: space.sm,
  },
  person: { ...type.caption, color: colors.inkMuted },
  sentence: { fontSize: 22, lineHeight: 34, color: colors.ink },
  blank: {
    color: colors.primary,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 4,
  },
  blankCorrect: { color: colors.tileCorrectText, backgroundColor: colors.tileCorrectBg },
  blankRevealed: { color: colors.primaryPressed, backgroundColor: colors.surfaceAlt },
  blankWrong: { color: colors.danger, backgroundColor: colors.dangerSoft },
  blankAccent: { color: colors.ink, backgroundColor: colors.warningTile },
  translation: { ...type.body, color: colors.inkMuted },
  feedbackCorrect: { ...type.label, color: colors.success },
  feedbackWrong: { ...type.label, color: colors.danger },
  feedbackAccent: { ...type.label, color: colors.warning },
  tray: {
    backgroundColor: colors.surfaceAlt,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: space.sm,
  },
  nextButton: {
    marginHorizontal: space.lg,
    minHeight: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.85 },
  nextText: { color: colors.onPrimary, fontSize: 17, fontWeight: '800' },
});
