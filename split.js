const fs = require('fs');
const path = require('path');

// Sesuaikan jika nama file HTML utamamu berbeda
const HTML_PATH = path.join(__dirname, 'public', 'index.html');
const BACKUP_PATH = path.join(__dirname, 'public', 'index.html.backup');
const CSS_DIR = path.join(__dirname, 'public', 'css');
const JS_DIR = path.join(__dirname, 'public', 'js');

if (!fs.existsSync(HTML_PATH)) {
  console.error('❌ File tidak ditemukan di:', HTML_PATH);
  process.exit(1);
}

// 1. Buat backup otomatis demi keamanan
fs.copyFileSync(HTML_PATH, BACKUP_PATH);
console.log('✅ Backup dibuat:', BACKUP_PATH);

let html = fs.readFileSync(HTML_PATH, 'utf8');

// Buat folder public/css dan public/js jika belum ada
fs.mkdirSync(CSS_DIR, { recursive: true });
fs.mkdirSync(JS_DIR, { recursive: true });

// 2. Ekstrak semua tag <style> ke public/css/styles.css
const cssChunks = [];
html = html.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (match, content) => {
  if (content.trim()) {
    cssChunks.push(content.trim());
  }
  return ''; // Hapus tag <style> inline dari HTML
});

if (cssChunks.length > 0) {
  const cssOutPath = path.join(CSS_DIR, 'styles.css');
  fs.writeFileSync(cssOutPath, cssChunks.join('\n\n/* === NEXT STYLE BLOCK === */\n\n'), 'utf8');
  // Sisipkan link CSS sebelum </head>
  html = html.replace(/<\/head>/i, '  <link rel="stylesheet" href="/css/styles.css">\n</head>');
  console.log(`✅ ${cssChunks.length} blok CSS diekstrak ke public/css/styles.css`);
}

// 3. Ekstrak semua tag <script> inline (abaikan <script src="..."> dan JSON)
const jsChunks = [];
html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (match, attrs, content) => {
  const hasSrc = /\bsrc\s*=/i.test(attrs);
  const isJson = /type\s*=\s*["']application\/(ld\+)?json["']/i.test(attrs);

  if (hasSrc || isJson) {
    return match; // Biarkan script CDN eksternal atau data JSON tetap di HTML
  }

  if (content.trim()) {
    jsChunks.push(content.trim());
  }
  return ''; // Hapus tag <script> inline dari HTML
});

const fullJsCode = jsChunks.join('\n\n// === NEXT SCRIPT BLOCK ===\n\n');
const jsOutPath = path.join(JS_DIR, 'bundle-legacy.js');

if (jsChunks.length > 0) {
  fs.writeFileSync(jsOutPath, fullJsCode, 'utf8');
  // Sisipkan script gabungan sebelum </body> agar urutan eksekusi tetap sama
  html = html.replace(/<\/body>/i, '  <script src="/js/bundle-legacy.js"></script>\n</body>');
  console.log(`✅ ${jsChunks.length} blok JS diekstrak ke public/js/bundle-legacy.js`);
}

// 4. Simpan ulang HTML yang sekarang sudah ramping
html = html.replace(/\n{3,}/g, '\n\n'); // Rapikan baris kosong berlebih
fs.writeFileSync(HTML_PATH, html, 'utf8');
console.log(`✅ public/index.html dirampingkan menjadi ${html.split('\n').length} baris.`);

// 5. Buat Peta Struktur (Daftar Isi) dari bundle-legacy.js
const lines = fullJsCode.split('\n');
const mapLines = [
  `TOTAL BARIS JS: ${lines.length}`,
  `=========================================`,
];

lines.forEach((line, idx) => {
  const lineNum = idx + 1;
  const trimmed = line.trim();

  // Deteksi komentar pembatas bagian, deklarasi fungsi, class, atau variabel utama
  const isBanner = /^(\/\/|\/\*)\s*[=\-*#]{3,}/.test(trimmed);
  const isFunc = /^(async\s+)?function\s+[a-zA-Z0-9_$]+\s*\(/.test(trimmed);
  const isArrowFunc = /^(const|let|var)\s+[a-zA-Z0-9_$]+\s*=\s*(async\s*)?\([^)]*\)\s*=>/.test(trimmed);
  const isClass = /^class\s+[a-zA-Z0-9_$]+/.test(trimmed);
  const isStateObj = /^(const|let|var)\s+[A-Z0-9_]{3,}\s*=/.test(trimmed);

  if (isBanner || isFunc || isArrowFunc || isClass || isStateObj) {
    mapLines.push(`Baris ${String(lineNum).padStart(5, ' ')} | ${trimmed.slice(0, 90)}`);
  }
});

const mapOutPath = path.join(JS_DIR, 'STRUCTURE_MAP.txt');
fs.writeFileSync(mapOutPath, mapLines.join('\n'), 'utf8');
console.log(`✅ Peta struktur kode dibuat di: public/js/STRUCTURE_MAP.txt (${mapLines.length} entri)`);