// Rigjeneron logon dhe ikonat (assets/brand/*.svg, assets/images/*.png) nga një gjeometri e vetme.
// Përdorimi (nga rrënja e projektit):  npm i --no-save @resvg/resvg-js  &&  node scripts/gjenero-ikonat.js .
// Gjeometria duhet të mbetet e njëjtë me src/components/Logo.tsx.
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const P = process.argv[2]; // rrënja e projektit

// Gjeometria në kuti 1024×1024: petale (sythi), harku (pasqyra / ora) dhe pika (momenti).
const PETALJA = 'M512 190 C 684 318 690 588 512 742 C 334 588 340 318 512 190 Z';
const VIJA = 'M512 300 C 588 390 596 520 512 642'; // vija e brendshme e petales
const HARKU = 'M286 610 A 232 232 0 0 0 738 610';
const PIKA = { cx: 742, cy: 610, r: 26 };

function simboli({ petale, harku, pika, vija, id }) {
  const mbushja = Array.isArray(petale) ? `url(#g${id})` : petale;
  const grad = Array.isArray(petale)
    ? `<linearGradient id="g${id}" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="${petale[0]}"/><stop offset="1" stop-color="${petale[1]}"/></linearGradient>`
    : '';
  return `<defs>${grad}</defs>
  <path d="${PETALJA}" fill="${mbushja}"/>
  <path d="${VIJA}" fill="none" stroke="${vija}" stroke-width="10" stroke-linecap="round" opacity="0.55"/>
  <path d="${HARKU}" fill="none" stroke="${harku}" stroke-width="30" stroke-linecap="round"/>
  <circle cx="${PIKA.cx}" cy="${PIKA.cy}" r="${PIKA.r}" fill="${pika}"/>`;
}

const ERRET = { petale: ['#D9C6FA', '#C3A6F4'], harku: '#C3A6F4', pika: '#E2B6BF', vija: '#100E14' };
const CELET = { petale: ['#8A5BB5', '#72459B'], harku: '#72459B', pika: '#B87589', vija: '#FFFFFF' };
const NJENGJYRESH = { petale: '#FFFFFF', harku: '#FFFFFF', pika: '#FFFFFF', vija: '#000000' };

// shkalla: sa e madhe del simboli në kanavacë (1 = si në gjeometri)
function svg({ variant, sfondi, shkalla = 1, id = 'a' }) {
  const t = 512 - 512 * shkalla;
  const bg = sfondi
    ? (Array.isArray(sfondi)
        ? `<defs><radialGradient id="bg" cx="0.5" cy="0.38" r="0.75"><stop offset="0" stop-color="${sfondi[0]}"/><stop offset="1" stop-color="${sfondi[1]}"/></radialGradient></defs><rect width="1024" height="1024" fill="url(#bg)"/>`
        : `<rect width="1024" height="1024" fill="${sfondi}"/>`)
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  ${bg}
  <g transform="translate(${t} ${t + 18 * shkalla}) scale(${shkalla})">
  ${simboli({ ...variant, id })}
  </g>
</svg>
`;
}

function png(svgTekst, dalja, gjeresia = 1024) {
  const r = new Resvg(svgTekst, { fitTo: { mode: 'width', value: gjeresia } });
  fs.writeFileSync(dalja, r.render().asPng());
}

const B = path.join(P, 'assets/brand');
const I = path.join(P, 'assets/images');
const burimet = {
  'simboli-dark.svg': svg({ variant: ERRET }), // për sfond të errët
  'simboli-light.svg': svg({ variant: CELET }), // për sfond të çelët
  'ikona-aplikacionit.svg': svg({ variant: ERRET, sfondi: ['#2A2135', '#120E17'], shkalla: 0.94 }),
};
for (const [emri, tekst] of Object.entries(burimet)) fs.writeFileSync(path.join(B, emri), tekst);

png(burimet['ikona-aplikacionit.svg'], path.join(I, 'icon.png'));
// Android adaptive: simboli brenda zonës së sigurt (rrethi qendror ~66%), prandaj më i vogël.
png(svg({ variant: ERRET, shkalla: 0.56 }), path.join(I, 'android-icon-foreground.png'));
png(svg({ variant: ERRET, sfondi: '#1B1423', shkalla: 0 }).replace(/<g [\s\S]*<\/g>/, ''), path.join(I, 'android-icon-background.png'));
png(svg({ variant: NJENGJYRESH, shkalla: 0.56 }), path.join(I, 'android-icon-monochrome.png'));
// Splash: simboli pa sfond (ngjyra e sfondit vendoset në app.json, e errët dhe e çelët).
png(svg({ variant: ERRET }), path.join(I, 'splash-icon-dark.png'));
png(svg({ variant: CELET }), path.join(I, 'splash-icon.png'));
png(burimet['ikona-aplikacionit.svg'], path.join(I, 'favicon.png'), 48);
// Pamje paraprake për kontroll
// pamje paraprake opsionale: node scripts/gjenero-ikonat.js . <dosja>
if (process.argv[3]) png(burimet['ikona-aplikacionit.svg'], path.join(process.argv[3], 'pamja-ikona.png'), 512);
console.log('gati');
