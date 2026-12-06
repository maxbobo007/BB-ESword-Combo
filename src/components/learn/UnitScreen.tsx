import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Tense } from '@/conjugation/engine';
import { TENSE_BY_ID } from '@/conjugation/tenses';
import { buildExample } from '@/conjugation/examples';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ConjugationTable } from '@/components/ConjugationTable';
import { ExampleSentence } from '@/components/ExampleCard';
import { TableDrill } from '@/components/learn/TableDrill';
import { SentenceDrill } from '@/components/learn/SentenceDrill';
import { unitsFor, verbWord } from '@/learn/path';
import { buildUnitPuzzle } from '@/learn/unitPuzzle';
import { isUnitDone, UNIT_DONE, UNIT_STEPS, unitStep, useVerbProgressStore } from '@/store/verbProgressStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useGameStore } from '@/store/gameStore';
import { colors, radius, space, type, webFocus } from '@/theme';

// 一个学习单元 = 一个动词 × 一个时态：① 看表 → ② 填词尾 → ③ 填整词 → ④ 句子填空 → ⑤ 专属填字
export const UnitScreen: React.FC<{ inf: string; tense: Tense }> = ({ inf, tense }) => {
  const router = useRouter();
  const verb = verbWord(inf);
  const { progress, load, completeStep } = useVerbProgressStore();
  const { tenses, vosotros, load: loadSettings } = useSettingsStore();
  const startGame = useGameStore(s => s.startGame);
  const saved = unitStep(progress, inf, tense);
  const [step, setStep] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    load();
    loadSettings();
  }, [load, loadSettings]);

  // 第一次进入时从上次的进度继续（学完的单元显示完成页）
  // 从专属填字回来时，第 ⑤ 步已经记为完成：直接显示完成页
  const current =
    step === null ? Math.min(saved, UNIT_DONE) : step === UNIT_DONE - 1 && saved >= UNIT_DONE ? UNIT_DONE : step;

  if (!verb || !TENSE_BY_ID[tense]) {
    return (
      <SafeAreaView style={styles.container}>
        <ScreenHeader title="找不到这个单元" />
      </SafeAreaView>
    );
  }

  const info = TENSE_BY_ID[tense];
  const units = unitsFor(inf, tenses);
  const nextTense = units[units.indexOf(tense) + 1];

  const finishStep = (k: number, mistakes = 0) => {
    completeStep(inf, tense, k, mistakes);
    setStep(k + 1);
  };

  const startCrossword = () => {
    const learned = units.filter(t => t !== tense && isUnitDone(progress, inf, t));
    const puzzle = buildUnitPuzzle(inf, tense, vosotros, learned, tenses);
    if (!puzzle) {
      // 这个时态的形式太少或彼此拼不进棋盘：跳过填字，单元直接完成
      setNotice('这个时态的形式拼不成棋盘，已跳过填字。');
      finishStep(4);
      return;
    }
    startGame(puzzle, {
      mode: 'conj',
      level: verb.level,
      topic: 'unit',
      difficulty: 'medium',
      boardSize: puzzle.rows as 9 | 11,
    });
    router.push({ pathname: '/game', params: { unit: `${inf}|${tense}` } });
  };

  const example = buildExample(inf, tense, tense === 'imperativo' ? 1 : 0);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader
        title={`${inf} · ${info.zh}`}
        subtitle={current < UNIT_DONE ? `第 ${current + 1} 步：${UNIT_STEPS[current]}` : '这个单元已学完'}
        onBack={() => router.back()}
      />
      <View style={styles.stepper} role="progressbar" aria-label={`第 ${Math.min(current + 1, UNIT_DONE)} / ${UNIT_DONE} 步`}>
        {UNIT_STEPS.map((name, k) => {
          const done = k < Math.max(saved, current);
          const here = k === current;
          return (
            <Pressable
              key={name}
              role="button"
              aria-label={`${name}${done ? '，已完成' : ''}`}
              disabled={!done || k === 4}
              onPress={() => setStep(k)}
              style={s => [styles.stepItem, webFocus(s)]}
            >
              <View style={[styles.stepDot, done && styles.stepDotDone, here && styles.stepDotHere]}>
                <Text style={[styles.stepNum, (done || here) && styles.stepNumOn]}>{done ? '✓' : k + 1}</Text>
              </View>
              <Text style={[styles.stepName, here && styles.stepNameHere]} numberOfLines={1}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {current === 0 && (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.hint}>先看一遍：6 个人称一起记。不规则的形式已经标出来，点一行可以听发音。</Text>
          <ConjugationTable inf={inf} tense={tense} vosotros={vosotros} />
          {example && (
            <View style={styles.exampleBox}>
              <Text style={styles.exampleLabel}>例句</Text>
              <ExampleSentence
                word={{
                  ...verb,
                  exampleSentence: example.es,
                  exampleTranslation: example.zh,
                  exampleHighlight: example.form,
                }}
              />
            </View>
          )}
          <Pressable
            role="button"
            aria-label="记住了，开始练习"
            onPress={() => finishStep(0)}
            style={s => [styles.primary, s.pressed && styles.pressed, webFocus(s)]}
          >
            <Text style={styles.primaryText}>记住了，开始练习 ›</Text>
          </Pressable>
        </ScrollView>
      )}

      {current === 1 && (
        <TableDrill key="ending" inf={inf} tense={tense} vosotros={vosotros} mode="ending" onDone={m => finishStep(1, m)} />
      )}
      {current === 2 && (
        <TableDrill key="full" inf={inf} tense={tense} vosotros={vosotros} mode="full" onDone={m => finishStep(2, m)} />
      )}
      {current === 3 && <SentenceDrill inf={inf} tense={tense} vosotros={vosotros} onDone={m => finishStep(3, m)} />}

      {current === 4 && (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.big}>最后一步：专属填字</Text>
          <Text style={styles.hint}>
            棋盘里只有 {inf} 的变位：{info.zh}的各个人称，再加上你已经学过的其他时态。线索只告诉你人称和时态。
          </Text>
          <Pressable
            role="button"
            aria-label="开始专属填字"
            onPress={startCrossword}
            style={s => [styles.primary, s.pressed && styles.pressed, webFocus(s)]}
          >
            <Text style={styles.primaryText}>开始专属填字 ›</Text>
          </Pressable>
        </ScrollView>
      )}

      {current >= UNIT_DONE && (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.big}>🎉 {inf} · {info.zh} 学完了</Text>
          {notice && <Text style={styles.hint}>{notice}</Text>}
          <ConjugationTable inf={inf} tense={tense} vosotros={vosotros} compact />
          {nextTense && (
            <Pressable
              role="button"
              aria-label={`下一个时态：${TENSE_BY_ID[nextTense].zh}`}
              onPress={() => router.replace({ pathname: '/learn/[inf]/[tense]', params: { inf, tense: nextTense } })}
              style={s => [styles.primary, s.pressed && styles.pressed, webFocus(s)]}
            >
              <Text style={styles.primaryText}>下一个时态：{TENSE_BY_ID[nextTense].zh} ›</Text>
            </Pressable>
          )}
          <Pressable
            role="button"
            aria-label="再练一遍"
            onPress={() => setStep(1)}
            style={s => [styles.secondary, s.pressed && styles.secondaryPressed, webFocus(s)]}
          >
            <Text style={styles.secondaryText}>再练一遍</Text>
          </Pressable>
          <Pressable
            role="button"
            aria-label={`回到 ${inf}`}
            onPress={() => router.back()}
            style={s => [styles.secondary, s.pressed && styles.secondaryPressed, webFocus(s)]}
          >
            <Text style={styles.secondaryText}>回到 {inf}</Text>
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  stepper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingBottom: space.sm,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  stepItem: { alignItems: 'center', flex: 1, gap: 2, minHeight: 44 },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: { backgroundColor: colors.success, borderColor: colors.success },
  stepDotHere: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepNum: { fontSize: 12, fontWeight: '800', color: colors.inkMuted },
  stepNumOn: { color: colors.onPrimary },
  stepName: { fontSize: 11, color: colors.inkMuted },
  stepNameHere: { color: colors.primary, fontWeight: '700' },
  content: { padding: space.lg, gap: space.md, width: '100%', maxWidth: 560, alignSelf: 'center' },
  hint: { ...type.body, color: colors.inkMuted },
  big: { ...type.title, color: colors.ink },
  exampleBox: {
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: space.xs,
  },
  exampleLabel: { ...type.caption, color: colors.inkMuted },
  primary: {
    minHeight: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.sm,
  },
  pressed: { opacity: 0.85 },
  primaryText: { color: colors.onPrimary, fontSize: 17, fontWeight: '800' },
  secondary: {
    minHeight: 48,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryPressed: { backgroundColor: colors.primarySoft },
  secondaryText: { color: colors.primary, fontSize: 16, fontWeight: '700' },
});
