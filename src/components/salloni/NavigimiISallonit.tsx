import { Stack } from 'expo-router';

import type { GjendjaEQasjes } from '@/lib/salloni/qasja';

export default function NavigimiISallonit({ qasja }: { qasja: GjendjaEQasjes }) {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={qasja === 'pronari'}>
        <Stack.Screen name="(pronari)" />
        <Stack.Screen name="menaxhimi" />
        <Stack.Screen name="sherbimet" />
        <Stack.Screen name="orari" />
        <Stack.Screen name="rregullat" />
        <Stack.Screen name="manual" />
        <Stack.Screen name="galeria" />
        <Stack.Screen name="informacioni" />
        <Stack.Screen name="klientet" />
        <Stack.Screen name="statistikat" />
        <Stack.Screen name="njoftimet" />
        <Stack.Screen name="pritja" />
        <Stack.Screen name="vleresimet" />
        <Stack.Screen name="termini/[id]" />
      </Stack.Protected>
    </Stack>
  );
}
