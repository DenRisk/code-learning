import localFont from 'next/font/local';

// Schriften liegen im Projekt (aus @fontsource), es geht keine Anfrage an Google.
// next/font lädt sie vor und passt die Ersatzschrift an, damit beim Laden nichts springt.
export const montserrat = localFont({
  src: '../../node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-montserrat',
  display: 'swap',
});

export const schibsted = localFont({
  src: '../../node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2',
  weight: '400 900',
  variable: '--font-schibsted',
  display: 'swap',
});
