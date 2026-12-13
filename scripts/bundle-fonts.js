// Build-time step: copy the two game fonts into www/fonts and switch index.html to them,
// so the app makes no request to Google Fonts (works offline, no third-party data transfer).
// If a font file is missing the script warns and leaves the Google Fonts link in place.
const fs = require('fs'), path = require('path');
const files = [
  ['lilita-one', 'Lilita One', 400, 'lilita-one-latin-400-normal.woff2'],
  ['nunito', 'Nunito', 600, 'nunito-latin-600-normal.woff2'],
  ['nunito', 'Nunito', 700, 'nunito-latin-700-normal.woff2'],
  ['nunito', 'Nunito', 800, 'nunito-latin-800-normal.woff2'],
  ['nunito', 'Nunito', 900, 'nunito-latin-900-normal.woff2'],
];
fs.mkdirSync('www/fonts', { recursive: true });
let css = '', ok = true;
for (const [pkg, family, weight, file] of files) {
  const src = path.join('node_modules', '@fontsource', pkg, 'files', file);
  if (!fs.existsSync(src)) { console.warn('MISSING font file', src); ok = false; continue; }
  fs.copyFileSync(src, path.join('www/fonts', file));
  css += `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:swap;src:url(fonts/${file}) format('woff2')}\n`;
}
if (!ok) { console.warn('Fonts NOT bundled; keeping Google Fonts link'); process.exit(0); }
let html = fs.readFileSync('www/index.html', 'utf8');
const before = html.length;
html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*/, '')
           .replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, `<style>\n${css}</style>`)
           .replace(' https://fonts.googleapis.com', '').replace(' https://fonts.gstatic.com', '');
if (html.includes('fonts.googleapis.com')) { console.error('Google Fonts link still present'); process.exit(1); }
fs.writeFileSync('www/index.html', html);
console.log(`Fonts bundled (${files.length} files); index.html ${before} -> ${html.length} bytes`);
