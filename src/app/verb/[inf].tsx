import { useLocalSearchParams } from 'expo-router';
import { VerbDetailScreen } from '@/components/VerbDetailScreen';

export default function VerbRoute() {
  const { inf } = useLocalSearchParams<{ inf: string }>();
  return <VerbDetailScreen inf={decodeURIComponent(String(inf ?? ''))} />;
}
