// Rigjeneron logon dhe ikonat (assets/brand/*.svg, assets/images/*.png) nga një gjeometri e vetme.
// Përdorimi (nga rrënja e projektit):  npm i --no-save @resvg/resvg-js  &&  node scripts/gjenero-ikonat.js .
// Gjeometria duhet të mbetet e njëjtë me src/components/Logo.tsx.
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const P = process.argv[2]; // rrënja e projektit

// Simboli "Syri me qerpikë": vetulla, qepalla e mbyllur dhe pesë qerpikë, në kuti 1024×1024.
// Qetësi dhe kujdes për veten; lidhet edhe me kategorinë "Vetulla & qerpikë".
const VETULLA = 'M300 330 C 400 270 600 262 724 320';
const QEPALLA = 'M286 500 C 400 620 624 620 738 500';
const QERPIKET = [
  [360, 560, 330, 620],
  [430, 588, 416, 656],
  [512, 596, 512, 668],
  [594, 588, 608, 656],
  [664, 560, 694, 620],
];
const ZHVENDOSJA_Y = 47; // që simboli të jetë në qendër vertikale

function simboli({ kryesore, theksi, qerpiket, id }) {
  return `<defs><linearGradient id="v${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${theksi}"/><stop offset="1" stop-color="${kryesore[1]}"/></linearGradient>
  <linearGradient id="q${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${kryesore[0]}"/><stop offset="1" stop-color="${kryesore[1]}"/></linearGradient></defs>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${VETULLA}" stroke="url(#v${id})" stroke-width="30"/>
    <path d="${QEPALLA}" stroke="url(#q${id})" stroke-width="36"/>
    ${QERPIKET.map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${qerpiket}" stroke-width="24"/>`).join('\n    ')}
  </g>`;
}

const ERRET = { kryesore: ['#DCCBFB', '#C3A6F4'], theksi: '#E2B6BF', qerpiket: '#C3A6F4' };
const CELET = { kryesore: ['#8A5BB5', '#72459B'], theksi: '#B87589', qerpiket: '#72459B' };
const NJENGJYRESH = { kryesore: ['#FFFFFF', '#FFFFFF'], theksi: '#FFFFFF', qerpiket: '#FFFFFF' };

// shkalla: sa e madhe del simboli në kanavacë (1 = si në gjeometri)
function svg({ variant, sfondi, shkalla = 1, id = 'a' }) {
  const t = 512 - 512 * shkalla;
  const bg = sfondi
    ? Array.isArray(sfondi)
      ? `<defs><radialGradient id="bg" cx="0.5" cy="0.38" r="0.75"><stop offset="0" stop-color="${sfondi[0]}"/><stop offset="1" stop-color="${sfondi[1]}"/></radialGradient></defs><rect width="1024" height="1024" fill="url(#bg)"/>`
      : `<rect width="1024" height="1024" fill="${sfondi}"/>`
    : '';
  const simb = shkalla > 0 ? `<g transform="translate(${t} ${t + ZHVENDOSJA_Y * shkalla}) scale(${shkalla})">${simboli({ ...variant, id })}</g>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  ${bg}
  ${simb}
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
  'ikona-aplikacionit.svg': svg({ variant: ERRET, sfondi: ['#2A2135', '#120E17'], shkalla: 1.08 }),
};
for (const [emri, tekst] of Object.entries(burimet)) fs.writeFileSync(path.join(B, emri), tekst);

png(burimet['ikona-aplikacionit.svg'], path.join(I, 'icon.png'));
// Android adaptive: simboli brenda zonës së sigurt (rrethi qendror ~66%), prandaj më i vogël.
png(svg({ variant: ERRET, shkalla: 0.66 }), path.join(I, 'android-icon-foreground.png'));
png(svg({ variant: ERRET, sfondi: '#1B1423', shkalla: 0 }), path.join(I, 'android-icon-background.png'));
png(svg({ variant: NJENGJYRESH, shkalla: 0.66 }), path.join(I, 'android-icon-monochrome.png'));
// Splash: simboli pa sfond (ngjyra e sfondit vendoset në app.json, e errët dhe e çelët).
png(svg({ variant: ERRET }), path.join(I, 'splash-icon-dark.png'));
png(svg({ variant: CELET }), path.join(I, 'splash-icon.png'));
png(burimet['ikona-aplikacionit.svg'], path.join(I, 'favicon.png'), 48);
// pamje paraprake opsionale: node scripts/gjenero-ikonat.js . <dosja>
if (process.argv[3]) {
  png(burimet['ikona-aplikacionit.svg'], path.join(process.argv[3], 'pamja-ikona.png'), 512);
  png(svg({ variant: CELET, sfondi: '#FBF9FC' }), path.join(process.argv[3], 'pamja-celet.png'), 512);
}
console.log('gati');
