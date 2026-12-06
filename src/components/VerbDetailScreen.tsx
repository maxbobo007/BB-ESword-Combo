import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ConjugationTable } from '@/components/ConjugationTable';
import { unitsFor, verbWord } from '@/learn/path';
import { TENSE_BY_ID, TENSES } from '@/conjugation/tenses';
import { isUsable } from '@/conjugation/examples';
import { participio, gerundio } from '@/conjugation/engine';
import { isUnitDone, UNIT_DONE, UNIT_STEPS, unitStep, useVerbProgressStore } from '@/store/verbProgressStore';
import { useSettingsStore } from '@/store/settingsStore';
import { speakSpanish } from '@/utils/speech';
import { colors, latin, radius, space, type, webFocus } from '@/theme';

// 一个动词的主页：要学的单元（逐级解锁）+ 完整变位表（随时可查）
export const VerbDetailScreen: React.FC<{ inf: string }> = ({ inf }) => {
  const router = useRouter();
  const verb = verbWord(inf);
  const { progress, load } = useVerbProgressStore();
  const { tenses, vosotros, load: loadSettings } = useSettingsStore();

  useEffect(() => {
    load();
    loadSettings();
  }, [load, loadSettings]);

  if (!verb) {
    return (
      <SafeAreaView style={styles.container}>
        <ScreenHeader title="找不到这个动词" />
      </SafeAreaView>
    );
  }

  const units = unitsFor(inf, tenses);
  const doneCount = units.filter(t => isUnitDone(progress, inf, t)).length;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScreenHeader
        title={inf}
        latinTitle
        subtitle={`${verb.chinese} · ${verb.english}`}
        right={
          <Pressable
            role="button"
            aria-label={`朗读 ${inf}`}
            onPress={() => speakSpanish(inf)}
            style={s => [styles.speak, webFocus(s)]}
          >
            <Text style={styles.speakText}>🔊</Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.summary}>
          <Text style={styles.summaryText}>
            已学 <Text style={[styles.summaryNum, latin(800)]}>{doneCount}</Text> / {units.length} 个时态
          </Text>
          <Text style={[styles.forms, latin(600)]} accessibilityLanguage="es-ES">
            {participio(inf)} · {gerundio(inf)}
          </Text>
        </View>

        <Text role="heading" style={styles.section}>
          学习单元 · 一个时态一个单元
        </Text>
        {units.map((t, i) => {
          const step = unitStep(progress, inf, t);
          const done = step >= UNIT_DONE;
          const unlocked = i === 0 || isUnitDone(progress, inf, units[i - 1]) || step > 0;
          const status = done ? '✓ 已学完' : step > 0 ? `学到：${UNIT_STEPS[step]}` : unlocked ? '开始' : '🔒 先学完上一个';
          return (
            <Pressable
              key={t}
              role="button"
              aria-label={`${TENSE_BY_ID[t].zh}，${status}`}
              aria-disabled={!unlocked}
              disabled={!unlocked}
              onPress={() => router.push({ pathname: "/learn/[inf]/[tense]", params: { inf, tense: t } })}
              style={s => [
                styles.unit,
                done && styles.unitDone,
                !unlocked && styles.unitLocked,
                s.pressed && styles.pressed,
                webFocus(s),
              ]}
            >
              <Text style={[styles.unitIndex, latin(800)]}>{i + 1}</Text>
              <View style={styles.unitText}>
                <Text style={styles.unitName}>{TENSE_BY_ID[t].zh}</Text>
                <Text style={[styles.unitEs, latin(600)]}>{TENSE_BY_ID[t].es}</Text>
              </View>
              <View style={styles.steps} aria-hidden>
                {UNIT_STEPS.map((_, k) => (
                  <View key={k} style={[styles.dot, k < step && styles.dotOn]} />
                ))}
              </View>
              <Text style={[styles.status, done && styles.statusDone, !unlocked && styles.statusLocked]}>
                {status}
              </Text>
            </Pressable>
          );
        })}
        {units.length < TENSES.filter(t => isUsable(inf, t.id)).length && (
          <Text style={styles.note}>设置里关掉的时态不会出现在单元里。</Text>
        )}

        <Text role="heading" style={styles.section}>
          完整变位表 · 点一行听发音
        </Text>
        <View style={styles.tables}>
          {TENSES.filter(t => isUsable(inf, t.id) || t.id === 'presente').map(t => (
            <ConjugationTable key={t.id} inf={inf} tense={t.id} vosotros={vosotros} />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.lg, paddingTop: space.sm, width: '100%', maxWidth: 720, alignSelf: 'center', gap: space.sm },
  speak: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  speakText: { fontSize: 20 },
  summary: {
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryText: { ...type.body, color: colors.inkMuted },
  summaryNum: { color: colors.ink },
  forms: { fontSize: 13, color: colors.inkMuted },
  section: { ...type.caption, color: colors.inkMuted, letterSpacing: 1, marginTop: space.lg },
  unit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 60,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  unitDone: { backgroundColor: colors.successSoft, borderColor: colors.tileCorrectEdge },
  unitLocked: { backgroundColor: colors.surfaceAlt, borderStyle: 'dashed' },
  pressed: { opacity: 0.85 },
  unitIndex: { width: 22, fontSize: 16, color: colors.primary },
  unitText: { flex: 1 },
  unitName: { ...type.label, color: colors.ink },
  unitEs: { fontSize: 12, color: colors.inkMuted },
  steps: { flexDirection: 'row', gap: 3 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.border },
  dotOn: { backgroundColor: colors.success },
  status: { ...type.caption, fontWeight: '700', color: colors.primary, minWidth: 64, textAlign: 'right' },
  statusDone: { color: colors.onSuccessSoft },
  statusLocked: { color: colors.inkDisabled },
  note: { ...type.caption, color: colors.inkMuted },
  tables: { gap: space.md },
});
