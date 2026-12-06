import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '@/components/ScreenHeader';
import { learnableVerbs, RECOMMENDED_PATH, unitsFor } from '@/learn/path';
import { isIrregular } from '@/conjugation/engine';
import { isUnitDone, unitStep, useVerbProgressStore } from '@/store/verbProgressStore';
import { useSettingsStore } from '@/store/settingsStore';
import { colors, latin, radius, space, type, webFocus } from '@/theme';
import { Word } from '@/types/game';

type Filter = 'path' | 'A1' | 'A2';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'path', label: '推荐路线' },
  { id: 'A1', label: 'A1' },
  { id: 'A2', label: 'A2' },
];

// 按动词学：选一个动词
export const VerbListScreen: React.FC = () => {
  const router = useRouter();
  const { progress, load } = useVerbProgressStore();
  const { tenses, load: loadSettings } = useSettingsStore();
  const [filter, setFilter] = useState<Filter>('path');
  const [query, setQuery] = useState('');

  useEffect(() => {
    load();
    loadSettings();
  }, [load, loadSettings]);

  const all = useMemo(() => learnableVerbs(), []);

  const unitsDone = (v: Word) => unitsFor(v.spanish, tenses).filter(t => isUnitDone(progress, v.spanish, t)).length;
  const started = (v: Word) => unitsFor(v.spanish, tenses).some(t => unitStep(progress, v.spanish, t) > 0);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      return all.filter(v => v.spanish.includes(q) || v.chinese.includes(q) || v.english.toLowerCase().includes(q));
    }
    if (filter === 'path') return all.filter(v => RECOMMENDED_PATH.includes(v.spanish));
    return all.filter(v => v.level === filter);
  }, [all, filter, query]);

  // 推荐路线上第一个还没学完的动词
  const nextUp = all.find(
    v => RECOMMENDED_PATH.includes(v.spanish) && unitsFor(v.spanish, tenses).some(t => !isUnitDone(progress, v.spanish, t))
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScreenHeader title="按动词学" subtitle="一个动词、一个时态地背，6 个人称一起记" />
      <View style={styles.body}>
        {nextUp && !query && (
          <Pressable
            role="button"
            aria-label={`${started(nextUp) ? "继续学习" : "下一个推荐"}：${nextUp.spanish}，${nextUp.chinese}`}
            onPress={() => router.push({ pathname: "/verb/[inf]", params: { inf: nextUp.spanish } })}
            style={s => [styles.nextCard, s.pressed && styles.pressed, webFocus(s)]}
          >
            <Text style={styles.nextLabel}>{started(nextUp) ? '继续学习' : '下一个推荐'}</Text>
            <Text style={[styles.nextVerb, latin(800)]}>{nextUp.spanish}</Text>
            <Text style={styles.nextZh}>{nextUp.chinese}</Text>
          </Pressable>
        )}

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="搜索动词：西语、中文或英文"
          placeholderTextColor={colors.inkDisabled}
          autoCapitalize="none"
          autoCorrect={false}
          aria-label="搜索动词"
          style={styles.search}
        />
        {!query && (
          <View style={styles.filters} role="radiogroup" aria-label="筛选">
            {FILTERS.map(f => (
              <Pressable
                key={f.id}
                role="radio"
                aria-checked={filter === f.id}
                onPress={() => setFilter(f.id)}
                style={s => [styles.filter, filter === f.id && styles.filterOn, webFocus(s)]}
              >
                <Text style={[styles.filterText, filter === f.id && styles.filterTextOn]}>{f.label}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <FlatList
          data={list}
          keyExtractor={v => v.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>没有找到这个动词</Text>}
          renderItem={({ item: v, index }) => {
            const total = unitsFor(v.spanish, tenses).length;
            const done = unitsDone(v);
            return (
              <Pressable
                role="button"
                aria-label={`${v.spanish}，${v.chinese}，已学 ${done} / ${total} 个时态`}
                onPress={() => router.push({ pathname: "/verb/[inf]", params: { inf: v.spanish } })}
                style={s => [styles.row, s.pressed && styles.pressed, webFocus(s)]}
              >
                {filter === 'path' && !query && <Text style={[styles.index, latin(700)]}>{index + 1}</Text>}
                <View style={styles.rowText}>
                  <Text style={[styles.verb, latin(800)]}>{v.spanish}</Text>
                  <Text style={styles.zh} numberOfLines={1}>
                    {v.chinese}
                  </Text>
                </View>
                {isIrregular(v.spanish) && <Text style={styles.irr}>不规则</Text>}
                <View style={styles.progress}>
                  <Text style={[styles.progressText, done === total && total > 0 && styles.progressDone]}>
                    {done === total && total > 0 ? '✓ 学完' : `${done}/${total}`}
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: space.lg },
  nextCard: {
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    marginBottom: space.md,
  },
  nextLabel: { ...type.caption, color: colors.onPrimary, opacity: 0.85 },
  nextVerb: { fontSize: 28, color: colors.onPrimary, marginTop: 2 },
  nextZh: { ...type.body, color: colors.onPrimary, opacity: 0.9 },
  pressed: { opacity: 0.85 },
  search: {
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: space.md,
    fontSize: 15,
    color: colors.ink,
  },
  filters: { flexDirection: 'row', gap: space.sm, marginTop: space.sm },
  filter: {
    minHeight: 36,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  filterOn: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  filterText: { ...type.label, color: colors.inkMuted },
  filterTextOn: { color: colors.primaryPressed },
  list: { paddingVertical: space.md, gap: space.xs },
  empty: { ...type.body, color: colors.inkMuted, textAlign: 'center', marginTop: space.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 56,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  index: { width: 22, fontSize: 13, color: colors.inkDisabled, textAlign: 'right' },
  rowText: { flex: 1 },
  verb: { fontSize: 18, color: colors.ink },
  zh: { ...type.caption, color: colors.inkMuted },
  irr: {
    ...type.caption,
    color: colors.warning,
    backgroundColor: colors.warningSoft,
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  progress: { minWidth: 52, alignItems: 'flex-end' },
  progressText: { ...type.caption, fontWeight: '700', color: colors.inkMuted },
  progressDone: { color: colors.success },
});
