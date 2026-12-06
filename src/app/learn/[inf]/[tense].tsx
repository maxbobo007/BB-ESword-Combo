import { useLocalSearchParams } from 'expo-router';
import { UnitScreen } from '@/components/learn/UnitScreen';
import { Tense } from '@/conjugation/engine';

export default function LearnRoute() {
  const { inf, tense } = useLocalSearchParams<{ inf: string; tense: string }>();
  return <UnitScreen inf={decodeURIComponent(String(inf ?? ''))} tense={String(tense ?? '') as Tense} />;
}
