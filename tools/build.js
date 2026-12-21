// node tools/build.js
//   index.html                    -> website (GitHub Pages): small page, art and question banks load as separate files
//   dist/wira-kebun-satu-fail.html -> single file with everything inside (works offline / as one attachment)
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const catalog = JSON.parse(rd('questions/catalog.json'));
const artDir = path.join(root, 'art/game');
const artFiles = fs.existsSync(artDir) ? fs.readdirSync(artDir).filter(f => f.endsWith('.webp')).sort() : [];
const safe = s => s.replace(/<\/script/gi, '<\\/script');
function make(single) {
  const art = {}, banks = {};
  for (const f of artFiles) art[f.slice(0, -5)] = single
    ? 'data:image/webp;base64,' + fs.readFileSync(path.join(artDir, f)).toString('base64') : 'art/game/' + f;
  if (single) for (const c of catalog) banks[c.id] = JSON.parse(rd('questions/' + c.file));
  return rd('src/game.html')
    .replace('/*SPRITES*/', () => safe(rd('src/sprites.js')) + '\nwindow.ART=' + JSON.stringify(art) + ';')
    .replace('/*BANK*/', () => 'window.CATALOG=' + safe(JSON.stringify(catalog)) + ';window.BANKS=' + safe(JSON.stringify(banks)) + ';')
    .replace('/*GAME*/', () => safe(rd('src/game.js')));
}
const web = make(false), one = make(true);
fs.writeFileSync(path.join(root, 'index.html'), web);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/wira-kebun-satu-fail.html'), one);
console.log('index.html', web.length, 'bytes; dist/wira-kebun-satu-fail.html', one.length, 'bytes;', catalog.length, 'banks,', artFiles.length, 'art files');
