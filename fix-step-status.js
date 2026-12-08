const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const TARGET_FILE = path.join(__dirname, 'public', 'js', 'workspace-features.js');

if (!fs.existsSync(TARGET_FILE)) {
  console.error('❌ File tidak ditemukan:', TARGET_FILE);
  process.exit(1);
}

let content = fs.readFileSync(TARGET_FILE, 'utf8').replace(/\r\n/g, '\n');

const helperBlock = `// =========================================================
// INDIKATOR PROGRES LOADING OVERLAY (DIPANGGIL OLEH CORE-ENGINE)
// =========================================================
function setStepStatus(stepNum, state, text) {
  const el = document.getElementById(\`step-\${stepNum}\`);
  if (!el) return;
  el.className = "step-item" + (state ? \` \${state}\` : "");
  const cleanLabel = (typeof text === "string" && text.trim().length > 0)
    ? text.trim()
    : el.innerText.replace(/^[⏳✅⚪]\\s*/, "").trim();
  const icon = state === "done" ? "✅" : state === "active" ? "⏳" : "⚪";
  el.innerText = \`\${icon} \${cleanLabel}\`;
}

`;

if (/\bfunction\s+setStepStatus\s*\(/.test(content)) {
  console.log('ℹ️ Fungsi setStepStatus() sudah ada di public/js/workspace-features.js.');
} else {
  content = helperBlock + content;
  fs.writeFileSync(TARGET_FILE, content, 'utf8');
  console.log('✅ Fungsi setStepStatus() berhasil ditambahkan ke public/js/workspace-features.js');
}

execSync(`node --check "${TARGET_FILE}"`, { stdio: 'inherit' });
console.log('✔ Sintaks valid: public/js/workspace-features.js');