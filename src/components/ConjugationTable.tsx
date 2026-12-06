import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { conjugate, Tense } from '@/conjugation/engine';
import { IMPERATIVE_PERSON_ES, PRONOUN_ES, TENSE_BY_ID } from '@/conjugation/tenses';
import { isIrregularForm, personsFor } from '@/learn/path';
import { speakSpanish } from '@/utils/speech';
import { colors, latin, radius, space, type, webFocus } from '@/theme';

interface Props {
  inf: string;
  tense: Tense;
  vosotros: boolean;
  compact?: boolean;
}

// 一个时态的变位表：每行一个人称；不规则的形式高亮并带"不规则"标记；点一行可以听发音
export const ConjugationTable: React.FC<Props> = ({ inf, tense, vosotros, compact }) => {
  const info = TENSE_BY_ID[tense];
  return (
    <View style={[styles.table, compact && styles.compact]}>
      <View style={styles.head}>
        <Text style={styles.title}>{info.zh}</Text>
        <Text style={[styles.es, latin(600)]}>{info.es}</Text>
      </View>
      {personsFor(tense, vosotros).map(p => {
        const c = conjugate(inf, tense, p);
        if (!c) return null;
        const irregular = isIrregularForm(inf, tense, p);
        const person = tense === 'imperativo' ? IMPERATIVE_PERSON_ES[p] : PRONOUN_ES[p];
        return (
          <Pressable
            key={p}
            role="button"
            aria-label={`${person} ${c.form}${irregular ? '，不规则' : ''}，点按朗读`}
            onPress={() => speakSpanish(c.form)}
            style={s => [styles.row, s.pressed && styles.rowPressed, webFocus(s)]}
          >
            <Text style={[styles.person, latin(600)]}>{person}</Text>
            <Text
              style={[styles.form, latin(800), irregular && styles.irregular]}
              accessibilityLanguage="es-ES"
            >
              {c.form}
            </Text>
            {irregular && <Text style={styles.badge}>不规则</Text>}
            <Text style={styles.speaker} aria-hidden>
              ▸
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  table: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: space.xs,
  },
  compact: { paddingVertical: 0 },
  head: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    paddingBottom: space.xs,
  },
  title: { ...type.heading, color: colors.ink },
  es: { fontSize: 13, color: colors.inkMuted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: space.md,
    gap: space.sm,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceAlt,
  },
  rowPressed: { backgroundColor: colors.surfaceAlt },
  person: { width: 84, fontSize: 14, color: colors.inkMuted },
  form: { flex: 1, fontSize: 18, color: colors.ink },
  irregular: { color: colors.primaryPressed },
  badge: {
    ...type.caption,
    color: colors.warning,
    backgroundColor: colors.warningSoft,
    paddingHorizontal: space.sm,
    paddingVertical: 1,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  speaker: { fontSize: 14, color: colors.inkMuted, width: 16, textAlign: 'center' },
});
