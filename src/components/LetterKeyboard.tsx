import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, latin, space, webFocus } from '@/theme';

// 第一行是带重音的元音：重音也算对错，必须能直接输入
const ACCENT_ROW = ['Á', 'É', 'Í', 'Ó', 'Ú', 'Ü'];
const KEY_ROWS = [ACCENT_ROW, ...'QWERTYUIOP ASDFGHJKLÑ ZXCVBNM'.split(' ').map(r => r.split(''))];
const ACCENT_LABEL: Record<string, string> = {
  Á: '带重音的 A',
  É: '带重音的 E',
  Í: '带重音的 I',
  Ó: '带重音的 O',
  Ú: '带重音的 U',
  Ü: '带分音符的 U',
};
const KEY_GAP = 6;

interface Props {
  width: number; // 键盘可用宽度
  onLetter: (letter: string) => void;
  onDelete: () => void;
  // 练习题用：最后一行加一个"确定"键
  onEnter?: () => void;
  enterLabel?: string;
}

// 填字和变位练习共用的屏幕键盘
export const LetterKeyboard: React.FC<Props> = ({ width, onLetter, onDelete, onEnter, enterLabel = '确定' }) => {
  const keyWidth = Math.floor((Math.min(width, 560) - space.sm * 2 - KEY_GAP * 9) / 10);
  const last = KEY_ROWS.length - 1;
  return (
    <View style={styles.keyboard} role="toolbar" aria-label="字母键盘">
      {KEY_ROWS.map((row, i) => (
        <View key={i} style={[styles.keyRow, { gap: KEY_GAP }]}>
          {row.map(letter => (
            <Pressable
              key={letter}
              role="button"
              aria-label={letter === 'Ñ' ? 'Ñ，eñe' : (ACCENT_LABEL[letter] ?? letter)}
              hitSlop={{ top: 3, bottom: 3, left: 3, right: 3 }}
              onPress={() => onLetter(letter)}
              style={s => [
                styles.key,
                i === 0 && styles.accentKey,
                { width: keyWidth },
                s.pressed && styles.keyPressed,
                webFocus(s),
              ]}
            >
              <Text maxFontSizeMultiplier={1.3} style={[styles.keyText, latin(700)]}>
                {letter}
              </Text>
            </Pressable>
          ))}
          {i === last && (
            <Pressable
              role="button"
              aria-label="删除"
              hitSlop={{ top: 3, bottom: 3, left: 3, right: 3 }}
              onPress={onDelete}
              style={s => [
                styles.key,
                styles.deleteKey,
                { width: Math.round(keyWidth * (onEnter ? 1.2 : 1.5)) + KEY_GAP },
                s.pressed && styles.keyPressed,
                webFocus(s),
              ]}
            >
              <Text style={styles.deleteText}>⌫</Text>
            </Pressable>
          )}
          {i === last && onEnter && (
            <Pressable
              role="button"
              aria-label={enterLabel}
              onPress={onEnter}
              style={s => [
                styles.key,
                styles.enterKey,
                { width: Math.round(keyWidth * 1.4) },
                s.pressed && styles.enterPressed,
                webFocus(s),
              ]}
            >
              <Text style={styles.enterText}>{enterLabel}</Text>
            </Pressable>
          )}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  keyboard: { alignItems: 'center', paddingHorizontal: space.sm, gap: 8 },
  keyRow: { flexDirection: 'row' },
  key: {
    height: 46,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomWidth: 3,
    borderBottomColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: { backgroundColor: colors.primarySoft, borderBottomWidth: 1, transform: [{ translateY: 2 }] },
  keyText: { fontSize: 20, color: colors.ink },
  accentKey: { backgroundColor: colors.warningSoft, height: 40 },
  deleteKey: { backgroundColor: '#E9DCC7' },
  deleteText: { fontSize: 20, color: colors.ink },
  enterKey: { backgroundColor: colors.primary, borderColor: colors.primaryPressed, borderBottomColor: colors.primaryPressed },
  enterPressed: { backgroundColor: colors.primaryPressed, transform: [{ translateY: 2 }] },
  enterText: { color: colors.onPrimary, fontSize: 15, fontWeight: '800' },
});
