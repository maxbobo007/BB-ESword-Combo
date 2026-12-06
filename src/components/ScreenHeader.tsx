import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, latin, radius, space, type, webFocus } from '@/theme';

interface Props {
  title: string;
  subtitle?: string;
  latinTitle?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
}

// 二级页面的顶栏：返回 + 标题
export const ScreenHeader: React.FC<Props> = ({ title, subtitle, latinTitle, onBack, right }) => {
  const router = useRouter();
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <View style={styles.bar}>
      <Pressable
        role="button"
        aria-label="返回"
        onPress={back}
        style={s => [styles.icon, s.pressed && styles.iconPressed, webFocus(s)]}
      >
        <Text style={styles.backText}>‹</Text>
      </Pressable>
      <View style={styles.titles}>
        <Text role="heading" style={[styles.title, latinTitle && latin(800)]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.right}>{right}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.sm,
    gap: space.sm,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  icon: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  iconPressed: { backgroundColor: colors.surfaceAlt },
  backText: { fontSize: 32, lineHeight: 34, color: colors.ink, marginTop: -4 },
  titles: { flex: 1 },
  title: { ...type.title, color: colors.ink },
  subtitle: { ...type.caption, color: colors.inkMuted },
  right: { minWidth: 44, alignItems: 'flex-end' },
});
