import { forwardRef, useState, type ComponentRef } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Ikona, type EmriIkones } from '@/components/Ikona';
import { krijoStilet, useTema } from '@/theme/Tema';
import { fontet, hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

type Props = TextInputProps & {
  etiketa: string;
  ikona?: EmriIkones;
  /** Gabimi shfaqet poshtë fushës, me ngjyrë dhe me tekst (jo vetëm me ngjyrë). */
  gabimi?: string | null;
  /** Ndihmë e vogël poshtë fushës, kur s'ka gabim. */
  ndihma?: string;
  /** Për fjalëkalimin: shton butonin "shfaq / fshih". */
  fjalekalim?: boolean;
};

// Fushë teksti me etiketë sipër, ikonë, gabim poshtë dhe kufi që ndryshon kur je brenda saj.
export type InstancaEFushes = ComponentRef<typeof TextInput>;

const Fusha = forwardRef<InstancaEFushes, Props>(function Fusha(
  { etiketa, ikona, gabimi, ndihma, fjalekalim, onFocus, onBlur, ...props },
  ref,
) {
  const styles = useStilet();
  const n = useTema().tema.ngjyrat;
  const [brenda, setBrenda] = useState(false);
  const [shfaq, setShfaq] = useState(false);

  return (
    <View style={styles.mbajtesi}>
      <Text style={styles.etiketa}>{etiketa}</Text>
      <View style={[styles.kutia, brenda && styles.kutiaBrenda, !!gabimi && styles.kutiaGabim]}>
        {ikona && <Ikona emri={ikona} ngjyra={gabimi ? n.gabim : brenda ? n.kryesorja : n.tekstiZbehte} madhesia={18} />}
        <TextInput
          ref={ref}
          style={styles.fusha}
          placeholderTextColor={n.tekstiZbehte}
          secureTextEntry={fjalekalim && !shfaq}
          accessibilityLabel={etiketa}
          accessibilityHint={gabimi ?? ndihma}
          onFocus={(e) => {
            setBrenda(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setBrenda(false);
            onBlur?.(e);
          }}
          {...props}
        />
        {fjalekalim && (
          <Pressable
            onPress={() => setShfaq((s) => !s)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={shfaq ? 'Fshih fjalëkalimin' : 'Shfaq fjalëkalimin'}
          >
            <Ikona emri={shfaq ? 'syriMbyllur' : 'syri'} ngjyra={n.tekstiDyte} madhesia={18} />
          </Pressable>
        )}
      </View>
      {gabimi ? (
        <Text style={styles.gabimi} accessibilityLiveRegion="polite">
          {gabimi}
        </Text>
      ) : ndihma ? (
        <Text style={styles.ndihma}>{ndihma}</Text>
      ) : null}
    </View>
  );
});

export default Fusha;

const useStilet = krijoStilet((n) => ({
  mbajtesi: { gap: hapesira.xs },
  etiketa: { fontFamily: fontet.gjysmeITrashe, fontSize: 13, color: n.tekstiDyte },
  kutia: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: hapesira.s,
    minHeight: prekjaMin + 4,
    paddingHorizontal: hapesira.m,
    borderRadius: rrezja.mesatare,
    borderWidth: 1.5,
    borderColor: n.kufiri,
    backgroundColor: n.siperfaqja,
  },
  kutiaBrenda: { borderColor: n.kryesorja },
  kutiaGabim: { borderColor: n.gabim },
  fusha: { flex: 1, paddingVertical: hapesira.s, ...tipografia.teksti, color: n.teksti },
  gabimi: { ...tipografia.gabimi, color: n.gabim },
  ndihma: { ...tipografia.etiketa, color: n.tekstiZbehte },
}));
