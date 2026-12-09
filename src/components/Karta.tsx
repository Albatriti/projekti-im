import { Pressable, Text, StyleSheet } from 'react-native';

import { ngjyrat } from '@/constants/ngjyrat';

type KartaProps = {
  titulli: string;
  pershkrimi: string;
  cmimi: number;
  onPress?: () => void;
};

export default function Karta({ titulli, pershkrimi, cmimi, onPress }: KartaProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.karta, pressed && styles.shtypur]}
      accessibilityRole={onPress ? 'button' : undefined}
    >
      <Text style={styles.titulli}>{titulli}</Text>
      <Text style={styles.pershkrimi}>{pershkrimi}</Text>
      <Text style={styles.cmimi}>{cmimi} €</Text>
      {onPress && <Text style={styles.veprimi}>Rezervo →</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  karta: {
    backgroundColor: ngjyrat.siperfaqja,
    padding: 16,
    marginVertical: 8,
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ngjyrat.kufiri,
  },
  shtypur: {
    borderColor: ngjyrat.vjollce,
  },
  titulli: {
    fontSize: 20,
    fontWeight: 'bold',
    color: ngjyrat.teksti,
    marginBottom: 6,
  },
  pershkrimi: {
    fontSize: 14,
    color: ngjyrat.tekstiDyte,
  },
  cmimi: {
    fontSize: 16,
    fontWeight: 'bold',
    color: ngjyrat.vjollceEHapur,
    marginTop: 10,
  },
  veprimi: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    fontSize: 14,
    fontWeight: '700',
    color: ngjyrat.roze,
  },
});
