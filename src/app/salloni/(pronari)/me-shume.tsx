import { router } from 'expo-router';
import { Alert } from 'react-native';

import Faqja from '@/components/salloni/KornizaSallonit';
import { ListaNeKarte, Rreshti, Seksioni } from '@/components/salloni/Pjeset';
import { pastroKujtesat } from '@/lib/kujtesat';
import { dil } from '@/lib/sesioni';

function pyetPerDalje() {
  Alert.alert('Dil nga llogaria?', undefined, [
    { text: 'Kthehu', style: 'cancel' },
    { text: 'Dil', style: 'destructive', onPress: () => {
      void pastroKujtesat().then(dil).catch(() => Alert.alert('Dalja nuk u krye'));
    } },
  ]);
}

export default function MeShume() {
  return (
    <Faqja title="Më shumë">
      <Seksioni titulli="Puna" />
      <ListaNeKarte>
        <Rreshti ikona="shkendija" teksti="Shërbimet" pershkrimi="Çmimet, kohëzgjatja, kategoritë" onPress={() => router.push('/salloni/sherbimet')} />
        <Rreshti ikona="ora" teksti="Orari i punës" pershkrimi="Orari javor, pushimet, festat" onPress={() => router.push('/salloni/orari')} />
        <Rreshti ikona="filtri" teksti="Rregullat e rezervimit" pershkrimi="Sa kërkesa dhe sa ditë përpara" onPress={() => router.push('/salloni/rregullat')} />
        <Rreshti ikona="njerez" teksti="Klientet" pershkrimi="Vizitat dhe historia" onPress={() => router.push('/salloni/klientet')} />
        <Rreshti ikona="pritje" teksti="Lista e pritjes" pershkrimi="Kush pret një orë të lirë" onPress={() => router.push('/salloni/pritja')} />
        <Rreshti ikona="statistika" teksti="Statistikat" pershkrimi="Ditët, shërbimet dhe orët" onPress={() => router.push('/salloni/statistikat')} />
      </ListaNeKarte>
      <Seksioni titulli="Çfarë shohin klientet" />
      <ListaNeKarte>
        <Rreshti ikona="foto" teksti="Galeria" pershkrimi="Fotot e punës" onPress={() => router.push('/salloni/galeria')} />
        <Rreshti ikona="ylli" teksti="Vlerësimet" pershkrimi="Yjet dhe komentet pas vizitës" onPress={() => router.push('/salloni/vleresimet')} />
        <Rreshti ikona="info" teksti="Informacioni i sallonit" pershkrimi="Emri, përshkrimi, adresa" onPress={() => router.push('/salloni/informacioni')} />
        <Rreshti ikona="syri" teksti="Shiko si klientja" pershkrimi="Hap faqen kryesore të aplikacionit" onPress={() => router.navigate('/')} />
      </ListaNeKarte>
      <Seksioni titulli="Llogaria" />
      <ListaNeKarte>
        <Rreshti ikona="zilja" teksti="Njoftimet" onPress={() => router.push('/salloni/njoftimet')} />
        <Rreshti ikona="perdoruesi" teksti="Profili dhe pamja" pershkrimi="Të dhënat e tua, tema e errët ose e çelët" onPress={() => router.push('/profili')} />
        <Rreshti ikona="dil" teksti="Dil nga llogaria" rrezik onPress={pyetPerDalje} />
      </ListaNeKarte>
    </Faqja>
  );
}
