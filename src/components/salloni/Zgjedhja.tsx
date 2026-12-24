import { Pressable, Text } from 'react-native';

import { krijoStilet } from '@/theme/Tema';
import { hapesira, prekjaMin, rrezja, tipografia } from '@/theme/tokenat';

export default function Zgjedhja({ teksti, zgjedhur, onPress, ndalur }: {
  teksti: string;
  zgjedhur: boolean;
  onPress: () => void;
  ndalur?: boolean;
}) {
  const stilet = useStilet();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: zgjedhur, disabled: ndalur }}
      disabled={ndalur} onPress={onPress} style={[stilet.baza, zgjedhur && stilet.zgjedhur]}>
      <Text style={[stilet.teksti, zgjedhur && stilet.tekstiZgjedhur]}>{teksti}</Text>
    </Pressable>
  );
}

const useStilet = krijoStilet((n) => ({
  baza: { minHeight: prekjaMin, justifyContent: 'center', paddingHorizontal: hapesira.s,
    backgroundColor: n.siperfaqja, borderColor: n.kufiri, borderWidth: 1, borderRadius: rrezja.mesatare },
  zgjedhur: { backgroundColor: n.kryesorja, borderColor: n.kryesorja },
  teksti: { ...tipografia.etiketa, color: n.teksti },
  tekstiZgjedhur: { color: n.mbiKryesoren },
}));
