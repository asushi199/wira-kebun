// node tools/build.js -> index.html (repo root, served by GitHub Pages)
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const banks = { en4: JSON.parse(rd('questions/en-y4-vocab.json')), m4: JSON.parse(rd('questions/math-y4-1.6.json')) };
const art = {};
const artDir = path.join(root, 'art/game');
if (fs.existsSync(artDir)) for (const f of fs.readdirSync(artDir).filter(f => f.endsWith('.webp')).sort())
  art[f.slice(0, -5)] = 'data:image/webp;base64,' + fs.readFileSync(path.join(artDir, f)).toString('base64');
const safe = s => s.replace(/<\/script/gi, '<\\/script');
let html = rd('src/game.html');
html = html.replace('/*SPRITES*/', () => safe(rd('src/sprites.js')) + '\nwindow.ART=' + JSON.stringify(art) + ';')
  .replace('/*BANK*/', () => 'window.BANKS=' + safe(JSON.stringify(banks)) + ';')
  .replace('/*GAME*/', () => safe(rd('src/game.js')));
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('index.html', html.length, 'bytes,', Object.keys(art).length, 'art files');
