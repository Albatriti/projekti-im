import { View, Text, StyleSheet } from 'react-native';

import { ngjyrat } from '@/constants/ngjyrat';

type KartaProps = {
  titulli: string;
  pershkrimi: string;
  cmimi: number;
};

export default function Karta({ titulli, pershkrimi, cmimi }: KartaProps) {
  return (
    <View style={styles.karta}>
      <Text style={styles.titulli}>{titulli}</Text>
      <Text style={styles.pershkrimi}>{pershkrimi}</Text>
      <Text style={styles.cmimi}>nga {cmimi} €</Text>
    </View>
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
});
