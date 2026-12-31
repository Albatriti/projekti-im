import { Platform, Pressable, Text, View } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import type { InfoSalloni } from '@/data/saloniPublik';
import { salloni } from '@/constants/salloni';
import { hapLidhjen } from '@/lib/lidhjet';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

// Informacionet e sallonit në Kreu. Çdo buton del vetëm kur e dimë të dhënën
// (konfigurimi qendror): pa telefon s'ka "Telefono", pa lokacion s'ka "Harta".
export default function InfoESallonit({ info, orari }: { info?: InfoSalloni | null; orari: string }) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;

  const vendi = [info?.address ?? salloni.adresa, salloni.qyteti].filter(Boolean).join(', ');

  const veprimet: { ikona: EmriIkones; teksti: string; adresat: string[]; ndihma: string }[] = [];
  if (salloni.telefoni) {
    veprimet.push({
      ikona: 'telefono',
      teksti: 'Telefono',
      adresat: [`tel:${salloni.telefoni}`],
      ndihma: `Telefonoje sallonin në numrin ${salloni.telefoni}.`,
    });
  }
  if (salloni.lokacioni) {
    const { lat, lng } = salloni.lokacioni;
    const uebi = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    // Pa aplikacion harte në telefon, harta hapet në shfletues.
    const adresat = Platform.OS === 'ios' ? [`https://maps.apple.com/?q=${lat},${lng}`, uebi] : [`geo:${lat},${lng}?q=${lat},${lng}`, uebi];
    veprimet.push({ ikona: 'harta', teksti: 'Harta', adresat, ndihma: `Salloni është te: ${vendi}.` });
  }
  if (salloni.instagram) {
    veprimet.push({
      ikona: 'kamera',
      teksti: 'Instagram',
      adresat: [`https://instagram.com/${salloni.instagram}`],
      ndihma: `Kërkoje në Instagram: ${salloni.instagram}`,
    });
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
              onPress={() => void hapLidhjen(v.adresat, `${v.teksti}: nuk u hap`, v.ndihma)}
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
      <Ikona emri={ikona} ngjyra={n.tekstiDyte} madhesia={18} />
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
    gap: hapesira.xs,
    borderRadius: rrezja.mesatare,
    backgroundColor: n.kryesorjaEButë,
  },
  veprimiTeksti: { fontFamily: fontet.gjysmeITrashe, fontSize: 13, color: n.kryesorja },
}));
