import { Linking, Platform, Pressable, Text, View } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import type { InfoSalloni } from '@/data/saloniPublik';
import { salloni } from '@/constants/salloni';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

// Informacionet e sallonit në Kreu. Çdo buton del vetëm kur e dimë të dhënën
// (konfigurimi qendror): pa telefon s'ka "Telefono", pa lokacion s'ka "Harta".
export default function InfoESallonit({ info, orari }: { info?: InfoSalloni | null; orari: string }) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;

  const vendi = [info?.address ?? salloni.adresa, salloni.qyteti].filter(Boolean).join(', ');

  const veprimet: { ikona: EmriIkones; teksti: string; url: string }[] = [];
  if (salloni.telefoni) veprimet.push({ ikona: 'telefono', teksti: 'Telefono', url: `tel:${salloni.telefoni}` });
  if (salloni.lokacioni) {
    const { lat, lng } = salloni.lokacioni;
    const url = Platform.OS === 'ios' ? `maps:0,0?q=${lat},${lng}` : `geo:${lat},${lng}?q=${lat},${lng}`;
    veprimet.push({ ikona: 'harta', teksti: 'Harta', url });
  }
  if (salloni.instagram) {
    veprimet.push({ ikona: 'kamera', teksti: 'Instagram', url: `https://instagram.com/${salloni.instagram}` });
  }

  return (
    <View style={styles.karta}>
      {(info?.description ?? salloni.pershkrimi) && <Text style={styles.pershkrimi}>{info?.description ?? salloni.pershkrimi}</Text>}
      <Rreshti ikona="vendi" teksti={vendi} />
      <Rreshti ikona="ora" teksti={orari} />
      {salloni.email && <Rreshti ikona="emaili" teksti={salloni.email} />}

      {veprimet.length > 0 && (
        <View style={styles.veprimet}>
          {veprimet.map((v) => (
            <Pressable
              key={v.teksti}
              onPress={() => Linking.openURL(v.url).catch(() => {})}
              style={({ pressed }) => [styles.veprimi, pressed && { opacity: 0.7 }]}
              accessibilityRole="button"
            >
              <Ikona emri={v.ikona} ngjyra={n.kryesorja} madhesia={18} />
              <Text style={styles.veprimiTeksti}>{v.teksti}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

function Rreshti({ ikona, teksti }: { ikona: EmriIkones; teksti: string }) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  return (
    <View style={styles.rreshti}>
      <Ikona emri={ikona} ngjyra={n.tekstiDyte} madhesia={16} />
      <Text style={styles.rreshtiTeksti}>{teksti}</Text>
    </View>
  );
}

const useStilet = krijoStilet((n) => ({
  karta: {
    padding: hapesira.m,
    gap: hapesira.s,
    borderRadius: rrezja.shume_e_madhe,
    backgroundColor: n.siperfaqja,
    borderWidth: 1,
    borderColor: n.kufiri,
  },
  pershkrimi: { ...tipografia.teksti, color: n.teksti, marginBottom: hapesira.xxs },
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: hapesira.s },
  rreshtiTeksti: { flex: 1, ...tipografia.pershkrimi, color: n.teksti },
  veprimet: { flexDirection: 'row', gap: hapesira.xs, marginTop: hapesira.xs },
  veprimi: {
    flex: 1,
    minHeight: prekjaMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: rrezja.mesatare,
    backgroundColor: n.kryesorjaEButë,
  },
  veprimiTeksti: { fontFamily: fontet.gjysmeITrashe, fontSize: 13, color: n.kryesorja },
}));
