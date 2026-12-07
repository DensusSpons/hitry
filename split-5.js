const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const HTML_PATH = path.join(__dirname, 'public', 'index.html');
const BACKUP_PATH = path.join(__dirname, 'public', 'index.html.backup');
const CSS_DIR = path.join(__dirname, 'public', 'css');
const JS_DIR = path.join(__dirname, 'public', 'js');

if (!fs.existsSync(HTML_PATH)) {
  console.error('❌ File tidak ditemukan di:', HTML_PATH);
  process.exit(1);
}

// 1. Buat backup otomatis sebelum memodifikasi apa pun
fs.copyFileSync(HTML_PATH, BACKUP_PATH);
console.log('✅ Backup aman dibuat:', BACKUP_PATH);

let html = fs.readFileSync(HTML_PATH, 'utf8').replace(/\r\n/g, '\n');

fs.mkdirSync(CSS_DIR, { recursive: true });
fs.mkdirSync(JS_DIR, { recursive: true });

// 2. Ekstrak HANYA <style> di dalam <head> ke public/css/styles.css
// (Melindungi template <style> milik fitur Export HTML di dalam string JS)
const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
if (!headMatch) {
  console.error('❌ Tag <head> tidak ditemukan di public/index.html');
  process.exit(1);
}

const cssChunks = [];
const updatedHead = headMatch[1].replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_, content) => {
  if (content.trim()) cssChunks.push(content.trim());
  return '';
});

if (cssChunks.length > 0) {
  fs.writeFileSync(path.join(CSS_DIR, 'styles.css'), cssChunks.join('\n\n'), 'utf8');
  const headWithLink = updatedHead.replace(/\n{3,}/g, '\n\n') + '\n  <link rel="stylesheet" href="/css/styles.css">\n';
  html = html.replace(headMatch[0], `<head>${headWithLink}</head>`);
  console.log(`✅ [1/5] public/css/styles.css dibuat (${cssChunks.join('\n').split('\n').length} baris)`);
}

// 3. Ekstrak blok <script> inline utama (abaikan CDN eksternal ber-atribut src)
const jsChunks = [];
html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (match, attrs, content) => {
  const hasSrc = /\bsrc\s*=/i.test(attrs);
  const isJson = /type\s*=\s*["']application\/(ld\+)?json["']/i.test(attrs);
  if (hasSrc || isJson) return match;
  if (content.trim()) jsChunks.push(content.replace(/^\n+|\n+$/g, ''));
  return '';
});

const fullJs = jsChunks.join('\n\n');
const jsLines = fullJs.split('\n');

// Cari titik potong berdasarkan penanda fungsi/komentar utama agar 100% presisi
function findAnchorLine(lines, regexList, fallbackLine) {
  for (let i = 0; i < lines.length; i++) {
    if (regexList.some((rx) => rx.test(lines[i]))) {
      // Mundur ke baris komentar pembatas (// ===) tepat di atasnya jika ada
      let cut = i;
      while (cut > 0 && /^\s*\/\//.test(lines[cut - 1])) {
        cut--;
      }
      return cut;
    }
  }
  return fallbackLine;
}

const splitWTipsIdx = findAnchorLine(
  jsLines,
  [/FITUR W TIPS:/, /\bconst\s+DUMMY_W_TIPS\s*=/],
  1142
);

const splitTutorMascotIdx = findAnchorLine(
  jsLines,
  [/RENDERER MATEMATIKA/, /\bfunction\s+bersihkanKarakterRumusMentah\b/, /\bfunction\s+renderKontenDenganMath\b/, /MINI TUTOR AI/],
  4293
);

if (splitWTipsIdx <= 0 || splitTutorMascotIdx <= splitWTipsIdx) {
  console.error('❌ Gagal mendeteksi batas pemotongan JS secara presisi. Tidak ada file JS yang ditimpa.');
  process.exit(1);
}

const coreEngineLines = jsLines.slice(0, splitWTipsIdx);
const workspaceFeaturesLines = jsLines.slice(splitWTipsIdx, splitTutorMascotIdx);
const tutorMascotLines = jsLines.slice(splitTutorMascotIdx);

const filesToWrite = [
  { name: 'core-engine.js', lines: coreEngineLines, label: '[2/5] public/js/core-engine.js' },
  { name: 'workspace-features.js', lines: workspaceFeaturesLines, label: '[3/5] public/js/workspace-features.js' },
  { name: 'tutor-mascot.js', lines: tutorMascotLines, label: '[4/5] public/js/tutor-mascot.js' }
];

let totalJsWritten = 0;
filesToWrite.forEach((f) => {
  const outPath = path.join(JS_DIR, f.name);
  fs.writeFileSync(outPath, f.lines.join('\n') + '\n', 'utf8');
  totalJsWritten += f.lines.length;
  console.log(`✅ ${f.label.padEnd(36)} (${f.lines.length} baris)`);
});

// 4. Perbarui public/index.html agar memuat 3 file JS secara berurutan
const scriptTags = [
  '  <script src="/js/core-engine.js"></script>',
  '  <script src="/js/workspace-features.js"></script>',
  '  <script src="/js/tutor-mascot.js"></script>'
].join('\n');

html = html.replace(/<\/body>/i, `${scriptTags}\n</body>`).replace(/\n{3,}/g, '\n\n');
fs.writeFileSync(HTML_PATH, html, 'utf8');
console.log(`✅ [5/5] public/index.html dirampingkan (${html.split('\n').length} baris)`);

console.log(`\n📊 Verifikasi Total JS: ${totalJsWritten} / ${jsLines.length} baris utuh.`);

// 5. Uji sintaks otomatis dengan node --check
console.log('\n🔍 Mengecek sintaks JavaScript...');
filesToWrite.forEach((f) => {
  const target = path.join(JS_DIR, f.name);
  execSync(`node --check "${target}"`);
  console.log(`   ✔ Sintaks valid: public/js/${f.name}`);
});

console.log('\n🎉 Pemecahan 5 file selesai 100% tanpa error!');