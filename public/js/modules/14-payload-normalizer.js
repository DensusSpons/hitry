// =========================================================
<<<<<<< HEAD
// ADAPTER DUAL-ARCHITECTURE (ZERO-REGRESSION PAYLOAD BRIDGE)
// =========================================================

/**
 * Mengonversi format subbab_minigame dari Worker v4.0 ke skema 08-minigame-data.js
 */
function mapV4MinigameToFrontend(mg) {
  if (!mg || typeof mg !== "object") return null;
  if (mg.tipe_game) return mg;

  const type = String(mg.type || "").toLowerCase();
  const p = mg.payload || {};

  if (type === "tap_match" && Array.isArray(p.pairs)) {
    return {
      tipe_game: "tap_match",
      instruksi: p.instruction || "Ketuk kartu di kiri lalu ketuk pasangannya yang sesuai di kanan.",
      pasangan: p.pairs.map(item => ({
        kiri: String(item.left || item.kiri || "").trim(),
        kanan: String(item.right || item.kanan || "").trim()
      }))
    };
  }

  if (type === "order_sequence" && Array.isArray(p.steps)) {
    return {
      tipe_game: "step_sequencer",
      instruksi: p.instruction || "Ketuk kartu tahapan secara berurutan dari langkah ke-1 hingga terakhir.",
      langkah: p.steps.map(s => String(s || "").trim()).filter(Boolean)
    };
  }

  if (type === "true_false_blitz" && Array.isArray(p.items)) {
    return {
      tipe_game: "bucket_sorter",
      instruksi: p.instruction || "Pilah setiap pernyataan ke kategori Benar atau Salah.",
      kategori_a: "Benar (Sesuai Konsep)",
      kategori_b: "Salah (Keliru)",
      kartu: p.items.map(it => ({
        teks: String(it.statement || it.teks || "").trim(),
        kategori: it.is_true ? "A" : "B"
      }))
    };
  }

  if (type === "fill_blank" && Array.isArray(p.answers)) {
    return {
      tipe_game: "fill_blanks",
      instruksi: p.instruction || "Ketuk pilihan kata/simbol di bawah untuk melengkapi bagian kosong.",
      kalimat: String(p.sentence || ""),
      segmen: Array.isArray(p.segments) ? p.segments : undefined,
      jawaban: p.answers.map(a => String(a || "").trim()),
      pengecoh: Array.isArray(p.distractors) ? p.distractors.map(d => String(d || "").trim()) : ["Bukan pilihan", "Asumsi bebas"]
    };
  }

  if (type === "spot_error" && p.faulty_statement && p.correction) {
    return {
      tipe_game: "spot_hoax",
      instruksi: p.instruction || "Temukan dan ketuk 1 pernyataan yang SALAH / mengandung miskonsepsi!",
      pernyataan: [
        { teks: String(p.correction).trim(), hoaks: false },
        { teks: String(p.faulty_statement).trim(), hoaks: true },
        { teks: String(p.reason || "Konsep ini berlaku sesuai syarat dan ketentuan pada sub-bab.").trim(), hoaks: false }
      ],
      penjelasan_hoaks: String(p.reason || "Pernyataan tersebut keliru karena menyalahi prinsip utama sub-bab ini.").trim()
    };
  }

  if ((type === "scenario_choice" || type === "quick_calc") && Array.isArray(p.options) && p.options.length >= 2) {
    const correctIdx = typeof p.correct_index === "number" ? p.correct_index : 0;
    const opsiBenar = String(p.options[correctIdx] || p.options[0] || "").trim();
    const opsiSalah = String(p.options.find((_, i) => i !== correctIdx) || p.options[1] || "").trim();
    const pertanyaan = type === "quick_calc"
      ? `${p.prompt || "Hitung nilai berikut:"}${p.formula_hint ? ` (Petunjuk: ${p.formula_hint})` : ""}`
      : `${p.scenario ? `${p.scenario} — ` : ""}${p.question || "Pilih analisis yang paling tepat:"}`;

    return {
      tipe_game: "which_one",
      instruksi: "Ketuk satu jawaban yang paling tepat berdasarkan konsep sub-bab ini!",
      pertanyaan: pertanyaan.trim(),
      opsi_a: opsiBenar,
      opsi_b: opsiSalah,
      jawaban_benar: "A",
      penjelasan: String(p.rationale || p.formula_hint || "Jawaban sesuai dengan penerapan konsep pada sub-bab ini.").trim()
    };
  }

  return null;
}

/**
 * Mengonversi format w_tips dari Worker v4.0 ke struktur kartu 07-wtips.js
 */
function mapV4WTipToFrontend(w, idx) {
  if (!w || typeof w !== "object") return null;
  if (w.hook_title && w.tag) return w;

  const fallbackTags = ["#Shortcut", "#JembatanKeledai", "#KonsepInti", "#AntiJebakan", "#Analogi", "#Mindset"];
  const rawTag = w.tag || w.badge || fallbackTags[idx % fallbackTags.length];
  const tag = typeof normalisasiTagWTip === "function"
    ? normalisasiTagWTip(rawTag)
    : fallbackTags[idx % fallbackTags.length];

  const title = String(w.hook_title || w.title || `Strategi Taktis ${idx + 1}`).trim();
  const content = String(w.explanation || w.content || "").trim();

  return {
    id: w.id || `wtip-v4-${idx + 1}`,
    tag,
    time_saved: w.time_saved || (tag === "#Shortcut" ? "⚡ Hemat Waktu" : "⚡ Poin UTBK"),
    hook_title: title,
    explanation: content,
    l_way: String(w.l_way || "").trim(),
    w_way: String(w.w_way || "").trim(),
    mnemonic_story: tag === "#JembatanKeledai" ? String(w.mnemonic_story || content).trim() : "",
    mnemonic_breakdown: Array.isArray(w.mnemonic_breakdown) ? w.mnemonic_breakdown : [],
    condition_note: String(w.condition_note || "Gunakan sesuai syarat & konteks konsep pada soal.").trim()
  };
}

/**
 * Jembatan Zero-Regression antara Master JSON Dual-Architecture Worker
 * dengan struktur variabel & DOM existing di index.html.
 */
function normalizeWebbelPayload(raw) {
  const meta = raw.architecture_meta || {};
  const diag = raw.diagnostic_manifest || {};

  // 1. Kompatibilitas Header & Ringkasan Eksekutif (#ws-subject, #ws-title, #exec-summary-content)
  const alertBanner = diag.errata_summary_alert?.has_source_errors
    ? `<div class="errata-alert-banner" style="background:#fef2f2;border-left:4px solid #ef4444;padding:12px 16px;border-radius:10px;margin-bottom:14px;color:#991b1b;font-size:0.92rem;">
        <strong>⚠️ Audit Otomatis Webbel:</strong> ${diag.errata_summary_alert.banner_message}
      </div>`
    : "";

  const normalized = {
    subject: meta.subject || raw.subject || "Materi Belajar",
    title: meta.title || raw.title || "Ruang Belajar Webbel",
    domainMode: meta.domain_mode || "NARRATIVE_DESCRIPTIVE",
    summary: alertBanner + (diag.executive_summary || raw.summary || ""),
    prerequisites: diag.prerequisites || [],
    learningPath: diag.recommended_learning_path || [],
    errataLog: raw.errata_audit_log || [],
    referenceImages: Array.isArray(raw.reference_images) ? raw.reference_images : [],

    // 2. Rumus & Glosarium (#formulas-showcase-wrapper & #definitions-wrapper)
    formulas: (raw.formulas || []).map(f => ({
      name: f.name,
      formula: f.latex || f.formula || "",
      origin: f.formula_origin || f.asal_rumus || "",
      description: f.description || "",
      variables: f.variables || []
    })),
    definitions: raw.definitions || [],

    // 3. Pemetaan Atomic Learning Units -> .chapter-card & .subbab-minigame-box
    chapters: (raw.learning_units || raw.chapters || []).map((u, idx) => ({
      id: u.unit_id || `UNIT-${idx + 1}`,
      index: u.chapter_index || idx + 1,
      title: u.title,
      contentHTML: buildRichUnitHTML(u, meta.domain_mode),
      minigame: mapV4MinigameToFrontend(u.subbab_minigame)
    })),

    // 4. Tab Pendukung (#tab-wtips, #tab-animasi, #tab-video, #tab-kuis)
    tips: (raw.w_tips || raw.tips || []).map((w, idx) => mapV4WTipToFrontend(w, idx)).filter(Boolean),
    visuals: raw.visual_steps || raw.visuals || [],
    videos: raw.videos || [],
    quiz: (raw.quizzes || raw.quiz || []).map(q => ({
      question: q.question_text || q.question,
      options: q.options || [],
      answer: typeof q.correct_index === "number" ? q.correct_index : q.answer,
      bloom: q.bloom_level || "C4",
      explanation: buildQuizExplanationHTML(q)
    }))
  };

  return normalized;
}

/**
 * Merender blok spesifik Pola Claude (EXACT_SCIENCE) & Pola ChatGPT (NARRATIVE_DESCRIPTIVE)
 * di dalam tubuh setiap accordion .chapter-card.
 */
function buildRichUnitHTML(unit, domainMode) {
  let html = "";
  const parseBlock = (txt) => (window.marked ? marked.parse(String(txt || "")) : String(txt || ""));
  const parseInline = (txt) => (window.marked ? marked.parseInline(String(txt || "")) : String(txt || ""));

  // A. Webbel Narrative Hook (Anti-Persona Decay — Aktif di semua mode)
  if (unit.webbel_narrative_hook?.story_text) {
    html += `
      <div class="webbel-hook-box" style="background:linear-gradient(135deg,#fff7ed,#ffedd5);border:1px solid #fdba74;border-radius:12px;padding:12px 16px;margin-bottom:16px;">
        <div style="font-weight:700;color:#c2410c;margin-bottom:4px;">🦊 Analogi Webbel: ${unit.webbel_narrative_hook.analogy_title || "Konsep Dasar"}</div>
        <div style="color:#431407;font-size:0.94rem;">${unit.webbel_narrative_hook.story_text}</div>
      </div>`;
  }

  // B. Penjelasan Konsep Utama + Badge [KOREKSI] jika ada
  if (unit.concept_explanation) {
    const highlighted = unit.concept_explanation.replace(
      /\[KOREKSI\]/g,
      `<span style="background:#dc2626;color:#fff;font-weight:700;font-size:0.75rem;padding:2px 7px;border-radius:6px;vertical-align:middle;">KOREKSI</span>`
    );
    html += `<div class="unit-concept-body" style="margin-bottom:16px;line-height:1.7;">${parseBlock(highlighted)}</div>`;
  }

  // C. MicroNote Callout (Asal-usul rumus / mengapa aturan ini berlaku)
  if (unit.micronote_callout) {
    html += `
      <div class="micronote-box" style="background:#eff6ff;border-left:4px solid #2563eb;padding:10px 14px;border-radius:8px;margin-bottom:16px;">
        <strong>💡 MicroNote Kritis:</strong> ${parseInline(unit.micronote_callout)}
      </div>`;
  }

  // D. Zero-Skip Worked Examples + Tabel M-B-S (EXACT_SCIENCE / HYBRID)
  if (Array.isArray(unit.zero_skip_worked_examples) && unit.zero_skip_worked_examples.length > 0) {
    unit.zero_skip_worked_examples.forEach((ex, i) => {
      const stepsHtml = (ex.step_by_step_derivation || [])
        .map(st => `<li style="margin-bottom:6px;">${parseInline(st)}</li>`)
        .join("");
      const mbsHtml = renderCleanMatrixTable(ex.mbs_table);

      html += `
        <div class="worked-example-card" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
          <div style="font-weight:700;color:#0f172a;margin-bottom:8px;">📐 Contoh Terpandu Zero-Skip #${i + 1}</div>
          <div style="margin-bottom:10px;">${parseBlock(ex.problem_statement || "")}</div>
          <ol style="padding-left:20px;margin-bottom:10px;">${stepsHtml}</ol>
          ${mbsHtml}
          <div style="background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;padding:8px 12px;border-radius:8px;font-weight:600;">
            ✅ Hasil Akhir: ${parseInline(ex.final_answer || "")}
          </div>
        </div>`;
    });
  }

  // E. Causal-Chain Deep Mechanisms (NARRATIVE_DESCRIPTIVE / HYBRID)
  if (Array.isArray(unit.deep_mechanisms) && unit.deep_mechanisms.length > 0) {
    unit.deep_mechanisms.forEach(mech => {
      const steps = (mech.causal_steps || [])
        .map(s => `<li style="margin-bottom:6px;">${parseInline(s)}</li>`)
        .join("");
      html += `
        <div class="causal-chain-card" style="background:#f0fdf4;border:1px solid #86efac;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
          <div style="font-weight:700;color:#166534;margin-bottom:8px;">🔗 Rantai Kausal: ${mech.mechanism_title}</div>
          <ul style="padding-left:18px;margin:0;">${steps}</ul>
        </div>`;
    });
  }

  // F. Structured Comparison Matrix (JSON bersih tanpa ASCII table)
  if (unit.comparison_matrix?.headers?.length && unit.comparison_matrix?.rows?.length) {
    html += renderCleanMatrixTable(unit.comparison_matrix);
  }

  // G. Verbatim Source Anchors (Dasar Hukum / Pasal / Tetapan)
  if (Array.isArray(unit.verbatim_source_anchors) && unit.verbatim_source_anchors.length > 0) {
    const anchorsHtml = unit.verbatim_source_anchors
      .map(a => `<li><strong>${a.reference}:</strong> “${a.exact_content}”</li>`)
      .join("");
    html += `
      <div class="verbatim-anchors-box" style="background:#faf5ff;border-left:4px solid #9333ea;padding:10px 14px;border-radius:8px;margin-bottom:16px;">
        <div style="font-weight:700;color:#6b21a8;margin-bottom:4px;">📌 Jangkar Referensi & Pasal Eksak</div>
        <ul style="padding-left:18px;margin:0;font-size:0.92rem;">${anchorsHtml}</ul>
      </div>`;
  }

  // H. Cognitive Trap Taxonomy (Trap-to-Case Pairing)
  if (Array.isArray(unit.cognitive_traps) && unit.cognitive_traps.length > 0) {
    unit.cognitive_traps.forEach(trap => {
      html += `
        <div class="cognitive-trap-card" style="background:#fffbeb;border:1px solid #fcd34d;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
          <div style="font-weight:700;color:#b45309;margin-bottom:6px;">⚠️ Jebakan Kognitif: ${trap.trap_title}</div>
          <p style="margin:0 0 6px;"><strong>Titik Buta Siswa:</strong> ${parseInline(trap.why_students_fail || "")}</p>
          <p style="margin:0 0 8px;"><strong>Aturan Anti-Jebakan:</strong> ${parseInline(trap.resolution_rule || "")}</p>
          ${
            trap.mini_case_example
              ? `<div style="background:#fff;border:1px dashed #f59e0b;padding:10px;border-radius:8px;font-size:0.92rem;">
                  <div><strong>Studi Kasus Mini:</strong> ${parseInline(trap.mini_case_example.case_prompt || "")}</div>
                  <div style="margin-top:4px;color:#065f46;"><strong>Solusi Tepat:</strong> ${parseInline(trap.mini_case_example.case_solution || "")}</div>
                </div>`
              : ""
          }
        </div>`;
    });
  }

  return html;
}

function renderCleanMatrixTable(matrix) {
  if (!matrix || !Array.isArray(matrix.headers) || !Array.isArray(matrix.rows) || matrix.rows.length === 0) {
    return "";
  }
  const parseInline = (txt) => (window.marked ? marked.parseInline(String(txt ?? "")) : String(txt ?? ""));
  const ths = matrix.headers
    .map(h => `<th style="padding:8px 10px;background:#e2e8f0;text-align:left;border:1px solid #cbd5e1;">${h}</th>`)
    .join("");
  const trs = matrix.rows
    .map(
      row =>
        `<tr>${row
          .map(cell => `<td style="padding:8px 10px;border:1px solid #cbd5e1;">${parseInline(cell)}</td>`)
          .join("")}</tr>`
    )
    .join("");

  return `
    <div style="overflow-x:auto;margin:12px 0;">
      ${matrix.title ? `<div style="font-weight:700;font-size:0.9rem;margin-bottom:6px;">📊 ${matrix.title}</div>` : ""}
      <table style="width:100%;border-collapse:collapse;font-size:0.9rem;background:#fff;">
        <thead><tr>${ths}</tr></thead>
        <tbody>${trs}</tbody>
      </table>
    </div>`;
}

function buildQuizExplanationHTML(q) {
  const parseBlock = (txt) => (window.marked ? marked.parse(String(txt || "")) : String(txt || ""));
  const parseInline = (txt) => (window.marked ? marked.parseInline(String(txt || "")) : String(txt || ""));
=======
// ADAPTER DUAL-ARCHITECTURE v4.0 -> FRONTEND WEBBEL
// (Jembatan Zero-Regression antara Master JSON Worker & DOM)
// =========================================================

const ALLOWED_WTIP_TAGS_V4 = [
  "#Shortcut",
  "#JembatanKeledai",
  "#KonsepInti",
  "#AntiJebakan",
  "#Analogi",
  "#Mindset"
];

function escapeHtmlNormalizer(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripOuterMathDelimiters(latex) {
  return String(latex ?? "")
    .trim()
    .replace(/^\$\$\s*([\s\S]*?)\s*\$\$$/, "$1")
    .replace(/^\$\s*([\s\S]*?)\s*\$$/, "$1")
    .trim();
}

/**
 * Merender Markdown sambil melindungi sintaks KaTeX ($...$ dan $$...$$)
 * agar karakter _ atau * di dalam rumus tidak diubah menjadi <em> oleh Marked.js.
 */
function renderMarkdownSafeWithMath(rawText, inline = false) {
  const teks = String(rawText ?? "").trim();
  if (!teks) return "";

  if (!window.marked) {
    return escapeHtmlNormalizer(teks).replace(/\n/g, "<br>");
  }

  const mathTokens = [];
  const protectedText = teks.replace(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g, (match) => {
    const token = `@@WEBBELMATH${mathTokens.length}@@`;
    mathTokens.push(match);
    return token;
  });

  let html = inline && typeof marked.parseInline === "function"
    ? marked.parseInline(protectedText)
    : marked.parse(protectedText);

  html = html.replace(/@@WEBBELMATH(\d+)@@/g, (_, idxStr) => {
    return mathTokens[Number(idxStr)] || "";
  });

  return html;
}

function normalisasiTagWTipV4(rawTag, fallbackIndex = 0) {
  const bersih = String(rawTag ?? "").trim();
  const cocok = ALLOWED_WTIP_TAGS_V4.find((t) => t.toLowerCase() === bersih.toLowerCase());
  if (cocok) return cocok;

  const tanpaPagar = bersih.replace(/^#/, "").toLowerCase();
  const cocokTanpaPagar = ALLOWED_WTIP_TAGS_V4.find(
    (t) => t.slice(1).toLowerCase() === tanpaPagar
  );
  return cocokTanpaPagar || ALLOWED_WTIP_TAGS_V4[fallbackIndex % ALLOWED_WTIP_TAGS_V4.length];
}

function normalisasiDaftarWTipsV4(rawTips) {
  if (!Array.isArray(rawTips)) return [];

  return rawTips
    .filter((t) => t && (t.hook_title || t.title || t.explanation || t.description))
    .slice(0, 8)
    .map((t, idx) => ({
      id: String(t.id || `wtip-v4-${idx + 1}`),
      tag: normalisasiTagWTipV4(t.tag, idx),
      time_saved: String(t.time_saved || "⚡ Taktis").trim(),
      hook_title: String(t.hook_title || t.title || `Strategi Taktis #${idx + 1}`).trim(),
      explanation: String(t.explanation || t.description || "").trim(),
      l_way: String(t.l_way || "").trim(),
      w_way: String(t.w_way || "").trim(),
      mnemonic_story: String(t.mnemonic_story || "").trim(),
      mnemonic_breakdown: Array.isArray(t.mnemonic_breakdown)
        ? t.mnemonic_breakdown
            .filter((m) => m && (m.code || m.meaning))
            .map((m) => ({
              code: String(m.code || "").trim(),
              meaning: String(m.meaning || "").trim()
            }))
        : [],
      condition_note: String(
        t.condition_note || "Terapkan sesuai syarat batas konsep pada materi ini."
      ).trim()
    }));
}

function normalisasiGambarReferensiV4(rawImages) {
  if (!Array.isArray(rawImages)) return [];

  return rawImages
    .map((img, idx) => {
      if (!img) return null;
      if (typeof img === "string") {
        if (!/^https?:\/\//i.test(img.trim())) return null;
        return {
          title: `Diagram Referensi #${idx + 1}`,
          image_url: img.trim(),
          page_url: img.trim(),
          description: "",
          license: "Wikimedia Commons"
        };
      }

      const imageUrl = String(
        img.image_url || img.thumb_url || img.url || img.src || ""
      ).trim();
      if (!/^https?:\/\//i.test(imageUrl)) return null;
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)

  let html = `<div>${parseBlock(q.step_by_step_solution || "")}</div>`;
  if (q.misconception_map && typeof q.misconception_map === "object") {
    const labels = ["A", "B", "C", "D", "E"];
    const items = Object.entries(q.misconception_map)
      .map(([idx, reason]) => `<li><strong>Opsi ${labels[Number(idx)] || idx}:</strong> ${parseInline(reason)}</li>`)
      .join("");
    html += `
      <div style="margin-top:10px;padding:10px 12px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;">
        <div style="font-weight:700;margin-bottom:4px;">🧭 Peta Miskonsepsi Opsi:</div>
        <ul style="padding-left:18px;margin:0;font-size:0.9rem;">${items}</ul>
      </div>`;
  }
  return html;
}

function adaptDualArchitecturePayload(raw) {
  if (!raw || typeof raw !== "object") return raw;

  const isDualArchitecture = !!(
    raw.architecture_meta ||
    raw.diagnostic_manifest ||
    Array.isArray(raw.learning_units)
  );
  if (!isDualArchitecture) return raw;

  const normalized = normalizeWebbelPayload(raw);
  const toText = value => (value == null ? "" : String(value));

  const formulas = (normalized.formulas || []).map(f => ({
    nama: toText(f.name || "Rumus"),
    rumus_latex: toText(f.formula),
    asal_rumus: toText(f.origin),
    simbol: (f.variables || []).map(v => {
      if (typeof v === "string") return { simbol: "", arti: v };
      const sym = toText(v.symbol || v.simbol || "").replace(/^\$+|\$+$/g, "");
      const mean = toText(v.meaning || v.arti || "");
      const unit = toText(v.unit || v.satuan || "");
      return {
<<<<<<< HEAD
        simbol: sym ? `$${sym}$` : "",
        arti: unit ? `${mean} (${unit})` : mean
      };
    }),
    kapan_dipakai: toText(f.description)
  }));

  const definitions = (normalized.definitions || [])
    .map(d => {
      if (typeof d === "string") return { istilah: d, definisi: "" };
      return {
        istilah: toText(d.term || d.istilah || ""),
        definisi: toText(d.definition || d.definisi || "")
      };
    })
    .filter(d => d.istilah);

  const quizzes = (normalized.quiz || []).map(q => {
    let answer = q.answer;
    if (typeof answer === "string") {
      const letter = answer.trim().toUpperCase().match(/[A-E]/);
      if (letter) answer = { A: 0, B: 1, C: 2, D: 3, E: 4 }[letter[0]];
      else if (/^\d+$/.test(answer.trim())) answer = Number(answer);
    }
    return {
      tingkat: toText(q.bloom || "C4").toUpperCase(),
      pertanyaan: toText(q.question),
      opsi: Array.isArray(q.options) ? q.options : [],
      jawaban_benar: Number.isInteger(answer) ? answer : 0,
      pembahasan: toText(q.explanation)
    };
  });

  const videos = (normalized.videos || []).map(v => ({
    judul_topik: toText(v.title || v.judul_topik || v.topic || "Video pendukung"),
    fokus_belajar: toText(v.focus || v.fokus_belajar || v.description || ""),
    kata_kunci_youtube: toText(v.youtube_query || v.keyword || v.kata_kunci_youtube || v.title || "")
  }));

  const visualSteps = (normalized.visuals || []).map((v, i) => ({
    label_pendek: toText(v.label_pendek || v.label || v.title || `Tahap ${i + 1}`),
=======
        title: String(img.title || img.caption || `Diagram Referensi #${idx + 1}`).trim(),
        image_url: imageUrl,
        page_url: String(img.page_url || img.source_url || imageUrl).trim(),
        description: String(img.description || img.caption || "").trim(),
        license: String(img.license || "Wikimedia Commons").trim()
      };
    })
    .filter(Boolean)
    .slice(0, 6);
}

function petakanBloomKeTingkat(bloomLevel, rawTingkat) {
  const eksplisit = String(rawTingkat || "").trim().toUpperCase();
  if (["MUDAH", "SEDANG", "SULIT"].includes(eksplisit)) return eksplisit;

  const bloom = String(bloomLevel || "").trim().toUpperCase();
  if (bloom === "C1" || bloom === "C2") return "MUDAH";
  if (bloom === "C5" || bloom === "C6") return "SULIT";
  return "SEDANG";
}

function ekstrakQueryYoutubeDariUrl(searchUrl, fallbackTitle, subject) {
  const urlStr = String(searchUrl || "").trim();
  if (urlStr) {
    try {
      const u = new URL(urlStr);
      const q = u.searchParams.get("search_query") || u.searchParams.get("q");
      if (q && q.trim()) return q.trim();
    } catch {}
  }
  return `${fallbackTitle} ${subject || ""} SMA`.trim();
}

/**
 * Merender tabel perbandingan atau tabel M-B-S dalam bentuk HTML bersih & responsif.
 */
function renderCleanMatrixTable(matrix) {
  if (!matrix || !Array.isArray(matrix.headers) || matrix.headers.length === 0) {
    return "";
  }
  const rows = Array.isArray(matrix.rows) ? matrix.rows : [];
  if (rows.length === 0) return "";

  const titleHtml = matrix.title
    ? `<div style="font-weight:800;font-size:0.9rem;color:#1E3A8A;margin-bottom:8px;">📊 ${escapeHtmlNormalizer(matrix.title)}</div>`
    : "";

  const thHtml = matrix.headers
    .map(
      (h) =>
        `<th style="text-align:left;padding:8px 10px;background:#EFF6FF;color:#1E40AF;border-bottom:1.5px solid #BFDBFE;font-size:0.84rem;font-weight:800;">${renderMarkdownSafeWithMath(h, true)}</th>`
    )
    .join("");

  const trHtml = rows
    .map((row, rIdx) => {
      const cells = Array.isArray(row) ? row : Object.values(row || {});
      const bg = rIdx % 2 === 1 ? "#F8FAFC" : "#FFFFFF";
      const tdHtml = matrix.headers
        .map((_, cIdx) => {
          const val = cells[cIdx] ?? "-";
          return `<td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;font-size:0.86rem;color:#1E293B;vertical-align:top;">${renderMarkdownSafeWithMath(val, true)}</td>`;
        })
        .join("");
      return `<tr style="background:${bg};">${tdHtml}</tr>`;
    })
    .join("");

  return `
    <div class="clean-matrix-wrapper" style="margin:12px 0 16px;overflow-x:auto;border:1px solid #CBD5E1;border-radius:12px;background:#FFFFFF;">
      ${titleHtml ? `<div style="padding:10px 12px 0;">${titleHtml}</div>` : ""}
      <table style="width:100%;border-collapse:collapse;min-width:320px;">
        <thead><tr>${thHtml}</tr></thead>
        <tbody>${trHtml}</tbody>
      </table>
    </div>
  `;
}

/**
 * Merender pembahasan kuis lengkap beserta peta miskonsepsi per opsi jawaban.
 */
function buildQuizExplanationHTML(q) {
  if (!q || typeof q !== "object") return "";

  let html = "";
  const solutionText = q.step_by_step_solution || q.pembahasan || q.explanation || "";
  if (solutionText) {
    html += `<div style="line-height:1.62;">${renderMarkdownSafeWithMath(solutionText, false)}</div>`;
  }

  if (q.misconception_map && typeof q.misconception_map === "object") {
    const labels = ["A", "B", "C", "D", "E"];
    const entries = Object.entries(q.misconception_map).filter(
      ([, reason]) => reason && String(reason).trim()
    );

    if (entries.length > 0) {
      const items = entries
        .map(([idxKey, reason]) => {
          const numIdx = Number(idxKey);
          const opsiLabel = Number.isFinite(numIdx) && labels[numIdx]
            ? `Opsi ${labels[numIdx]}`
            : `Opsi ${escapeHtmlNormalizer(idxKey)}`;
          return `<li style="margin-bottom:4px;"><strong>${opsiLabel}:</strong> ${renderMarkdownSafeWithMath(reason, true)}</li>`;
        })
        .join("");

      html += `
        <div style="margin-top:10px;padding:10px 12px;background:#F8FAFC;border-radius:10px;border:1px solid #E2E8F0;">
          <div style="font-weight:800;font-size:0.86rem;color:#334155;margin-bottom:5px;">🧭 Analisis Pilihan & Peta Miskonsepsi:</div>
          <ul style="padding-left:18px;margin:0;font-size:0.88rem;color:#475569;">${items}</ul>
        </div>
      `;
    }
  }

  return html;
}

/**
 * Merender blok pedagogis Dual-Architecture (EXACT_SCIENCE & NARRATIVE_DESCRIPTIVE)
 * di dalam tubuh setiap accordion .chapter-card.
 */
function buildRichUnitHTML(unit, domainMode) {
  if (!unit || typeof unit !== "object") return "";
  let html = "";

  // A. Webbel Narrative Hook (Analogi Pembuka Anti-Persona Decay)
  if (unit.webbel_narrative_hook?.story_text) {
    const analogyTitle = escapeHtmlNormalizer(
      unit.webbel_narrative_hook.analogy_title || "Intuisi Konsep Dasar"
    );
    const storyHtml = renderMarkdownSafeWithMath(unit.webbel_narrative_hook.story_text, true);
    html += `
      <div class="webbel-hook-box" style="background:linear-gradient(135deg,#FFF7ED,#FFEDD5);border:1px solid #FDBA74;border-radius:12px;padding:12px 16px;margin-bottom:16px;">
        <div style="font-weight:800;color:#C2410C;margin-bottom:4px;font-size:0.92rem;">🦊 Analogi Webbel: ${analogyTitle}</div>
        <div style="color:#431407;font-size:0.94rem;line-height:1.6;">${storyHtml}</div>
      </div>
    `;
  }

  // B. Penjelasan Konsep Utama (mendukung core_exposition_markdown v4.0 maupun concept_explanation)
  const mainExposition =
    unit.core_exposition_markdown ||
    unit.concept_explanation ||
    unit.explanation ||
    "";

  if (mainExposition) {
    const renderedMain = renderMarkdownSafeWithMath(mainExposition, false).replace(
      /\[KOREKSI\]/g,
      `<span style="display:inline-block;background:#DC2626;color:#FFFFFF;font-weight:800;font-size:0.74rem;padding:2px 7px;border-radius:6px;vertical-align:middle;letter-spacing:0.3px;">KOREKSI</span>`
    );
    html += `<div class="unit-core-exposition" style="margin-bottom:14px;">${renderedMain}</div>`;
  }

  // C. MicroNote Callout (Syarat Batas & Alasan Mengapa Konsep Berlaku)
  if (unit.micronote_callout && String(unit.micronote_callout).trim()) {
    html += `
      <div class="unit-micronote-box" style="background:#EFF6FF;border-left:4px solid #2563EB;border-radius:0 10px 10px 0;padding:10px 14px;margin-bottom:16px;color:#1E3A8A;font-size:0.92rem;">
        <strong>💡 Catatan Syarat Batas:</strong> ${renderMarkdownSafeWithMath(unit.micronote_callout, true)}
      </div>
    `;
  }

  // D. Zero-Skip Worked Examples + Tabel M-B-S (EXACT_SCIENCE / HYBRID)
  if (Array.isArray(unit.zero_skip_worked_examples) && unit.zero_skip_worked_examples.length > 0) {
    unit.zero_skip_worked_examples.forEach((ex, i) => {
      if (!ex) return;
      const stepsHtml = (Array.isArray(ex.step_by_step_derivation) ? ex.step_by_step_derivation : [])
        .filter(Boolean)
        .map((st) => `<li style="margin-bottom:6px;">${renderMarkdownSafeWithMath(st, true)}</li>`)
        .join("");

      const mbsHtml = renderCleanMatrixTable(ex.mbs_table);

      html += `
        <div class="worked-example-card" style="background:#F8FAFC;border:1px solid #CBD5E1;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
          <div style="font-weight:800;color:#0F172A;margin-bottom:8px;font-size:0.94rem;">📐 Contoh Terpandu Zero-Skip #${i + 1}</div>
          <div style="margin-bottom:10px;">${renderMarkdownSafeWithMath(ex.problem_statement || "", false)}</div>
          ${stepsHtml ? `<ol style="padding-left:20px;margin-bottom:10px;">${stepsHtml}</ol>` : ""}
          ${mbsHtml}
          ${
            ex.final_answer
              ? `<div style="background:#ECFDF5;border:1px solid #6EE7B7;color:#065F46;padding:8px 12px;border-radius:8px;font-weight:700;font-size:0.92rem;">
                  ✅ Hasil Akhir: ${renderMarkdownSafeWithMath(ex.final_answer, true)}
                </div>`
              : ""
          }
        </div>
      `;
    });
  }

  // E. Causal-Chain Deep Mechanisms (NARRATIVE_DESCRIPTIVE / HYBRID)
  if (Array.isArray(unit.deep_mechanisms) && unit.deep_mechanisms.length > 0) {
    unit.deep_mechanisms.forEach((mech) => {
      if (!mech) return;
      const steps = (Array.isArray(mech.causal_steps) ? mech.causal_steps : [])
        .filter(Boolean)
        .map((s) => `<li style="margin-bottom:6px;">${renderMarkdownSafeWithMath(s, true)}</li>`)
        .join("");

      if (!steps) return;
      html += `
        <div class="causal-chain-card" style="background:#F0FDF4;border:1px solid #86EFAC;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
          <div style="font-weight:800;color:#166534;margin-bottom:8px;font-size:0.94rem;">🔗 Rantai Kausal: ${escapeHtmlNormalizer(mech.mechanism_title || "Mekanisme Konsep")}</div>
          <ul style="padding-left:18px;margin:0;">${steps}</ul>
        </div>
      `;
    });
  }

  // F. Structured Comparison Matrix (JSON bersih tanpa ASCII table)
  if (unit.comparison_matrix?.headers?.length && unit.comparison_matrix?.rows?.length) {
    html += renderCleanMatrixTable(unit.comparison_matrix);
  }

  // G. Verbatim Source Anchors (Dasar Hukum / Pasal / Tetapan)
  if (Array.isArray(unit.verbatim_source_anchors) && unit.verbatim_source_anchors.length > 0) {
    const anchorItems = unit.verbatim_source_anchors
      .filter((a) => a && (a.exact_quote || a.exact_content))
      .map(
        (a) =>
          `<li style="margin-bottom:5px;"><strong>${escapeHtmlNormalizer(a.reference || "Rujukan")}:</strong> "${renderMarkdownSafeWithMath(a.exact_quote || a.exact_content, true)}"</li>`
      )
      .join("");

    if (anchorItems) {
      html += `
        <div class="verbatim-anchor-box" style="background:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;padding:10px 14px;margin-bottom:16px;font-size:0.9rem;">
          <div style="font-weight:800;color:#334155;margin-bottom:5px;">📜 Kutipan & Tetapan Kunci:</div>
          <ul style="padding-left:18px;margin:0;color:#1E293B;">${anchorItems}</ul>
        </div>
      `;
    }
  }

  // H. Cognitive Trap Taxonomy (Titik Buta Siswa + Studi Kasus Mini)
  if (Array.isArray(unit.cognitive_traps) && unit.cognitive_traps.length > 0) {
    unit.cognitive_traps.forEach((trap) => {
      if (!trap || (!trap.why_students_fail && !trap.resolution_rule)) return;

      const miniCase = trap.mini_case_example;
      const miniCaseSol =
        miniCase?.solution_note ||
        miniCase?.correct_resolution ||
        miniCase?.answer ||
        "";

      html += `
        <div class="cognitive-trap-card" style="background:#FFFBEB;border:1px solid #FCD34D;border-radius:12px;padding:13px 15px;margin-bottom:14px;font-size:0.92rem;">
          <div style="font-weight:800;color:#B45309;margin-bottom:6px;">⚠️ Waspada Jebakan: ${escapeHtmlNormalizer(trap.trap_title || "Miskonsepsi Umum")}</div>
          ${trap.why_students_fail ? `<p style="margin:0 0 6px;color:#78350F;"><strong>Titik Buta Siswa:</strong> ${renderMarkdownSafeWithMath(trap.why_students_fail, true)}</p>` : ""}
          ${trap.resolution_rule ? `<p style="margin:0 0 8px;color:#065F46;"><strong>Aturan Anti-Jebakan:</strong> ${renderMarkdownSafeWithMath(trap.resolution_rule, true)}</p>` : ""}
          ${
            miniCase?.case_prompt
              ? `<div style="background:#FFFFFF;border:1px dashed #F59E0B;padding:9px 11px;border-radius:8px;font-size:0.89rem;color:#1E293B;">
                  <div><strong>Studi Kasus Mini:</strong> ${renderMarkdownSafeWithMath(miniCase.case_prompt, true)}</div>
                  ${miniCaseSol ? `<div style="margin-top:4px;color:#047857;"><strong>Penyelesaian:</strong> ${renderMarkdownSafeWithMath(miniCaseSol, true)}</div>` : ""}
                </div>`
              : ""
          }
        </div>
      `;
    });
  }

  return html;
}

/**
 * Mengonversi Master JSON v4.0 dari Worker menjadi struktur intermediate terstandar.
 */
function normalizeWebbelPayload(raw) {
  const meta = raw.architecture_meta || {};
  const diag = raw.diagnostic_manifest || {};

  const alertBanner = diag.errata_summary_alert?.has_source_errors
    ? `<div class="errata-alert-banner" style="background:#FEF2F2;border-left:4px solid #EF4444;padding:12px 16px;border-radius:10px;margin-bottom:14px;color:#991B1B;font-size:0.92rem;">
        <strong>⚠️ Audit Otomatis Webbel:</strong> ${escapeHtmlNormalizer(diag.errata_summary_alert.banner_message || "Ditemukan kekeliruan pada teks sumber dan telah ditandai [KOREKSI].")}
      </div>`
    : "";

  return {
    subject: meta.subject || raw.subject || raw.bidang || "Materi Belajar",
    title: meta.title || raw.title || raw.judul || "Ruang Belajar Webbel",
    domainMode: meta.domain_mode || "NARRATIVE_DESCRIPTIVE",
    summary: alertBanner + (diag.executive_summary || raw.summary || raw.ringkasan_eksekutif || ""),
    prerequisites: Array.isArray(diag.prerequisites) ? diag.prerequisites : [],
    learningPath: Array.isArray(diag.recommended_learning_path) ? diag.recommended_learning_path : [],
    errataLog: Array.isArray(raw.errata_audit_log) ? raw.errata_audit_log : [],
    referenceImages: normalisasiGambarReferensiV4(raw.reference_images || raw.gambar_referensi),

    formulas: (Array.isArray(raw.formulas) ? raw.formulas : []).map((f) => ({
      name: f.name || f.nama || "",
      formula: stripOuterMathDelimiters(f.latex || f.formula || f.rumus_latex || ""),
      origin: f.formula_origin || f.asal_rumus || f.origin || "",
      description: f.when_to_use || f.description || f.kapan_dipakai || "",
      variables: Array.isArray(f.variables) ? f.variables : []
    })),

    definitions: Array.isArray(raw.definitions) ? raw.definitions : [],

    chapters: (Array.isArray(raw.learning_units) ? raw.learning_units : raw.chapters || []).map(
      (u, idx) => ({
        id: u.unit_id || `UNIT-${idx + 1}`,
        index: u.chapter_index || idx + 1,
        title: u.title || u.subjudul || `Sub-Bab ${idx + 1}`,
        contentHTML: buildRichUnitHTML(u, meta.domain_mode),
        minigame: u.subbab_minigame && typeof u.subbab_minigame === "object" ? u.subbab_minigame : null
      })
    ),

    tips: normalisasiDaftarWTipsV4(raw.w_tips || raw.tips),
    visuals: Array.isArray(raw.visual_steps) ? raw.visual_steps : raw.visuals || [],
    videos: Array.isArray(raw.videos) ? raw.videos : [],

    quiz: (Array.isArray(raw.quizzes) ? raw.quizzes : raw.quiz || []).map((q) => {
      const bloom = String(q.bloom_level || q.bloom || "C4").toUpperCase();
      return {
        question: q.question_text || q.question || q.pertanyaan || "",
        options: Array.isArray(q.options) ? q.options : q.opsi || [],
        answer:
          typeof q.correct_index === "number"
            ? q.correct_index
            : typeof q.answer === "number"
            ? q.answer
            : 0,
        bloom,
        tingkat: petakanBloomKeTingkat(bloom, q.tingkat || q.difficulty),
        explanation: buildQuizExplanationHTML(q)
      };
    })
  };
}

/**
 * Adapter utama yang dipanggil oleh 06-learning-pipeline.js & 15-workspace-ui.js.
 * Menghasilkan objek materiAktif yang 100% selaras dengan seluruh modul frontend.
 */
function adaptDualArchitecturePayload(raw) {
  if (!raw || typeof raw !== "object") return raw;

  const isDualArchitecture = Boolean(
    raw.architecture_meta ||
    raw.diagnostic_manifest ||
    Array.isArray(raw.learning_units)
  );

  if (!isDualArchitecture) {
    // Pastikan sesi lama/legacy tetap memiliki gambar_referensi & w_tips tervalidasi
    if (!Array.isArray(raw.gambar_referensi)) {
      raw.gambar_referensi = normalisasiGambarReferensiV4(raw.reference_images);
    }
    return raw;
  }

  const normalized = normalizeWebbelPayload(raw);
  const toText = (value) => (value == null ? "" : String(value));

  const formulas = (normalized.formulas || [])
    .filter((f) => f && (f.name || f.formula))
    .map((f, idx) => ({
      nama: toText(f.name || `Rumus Utama #${idx + 1}`),
      rumus_latex: stripOuterMathDelimiters(f.formula),
      asal_rumus: toText(f.origin),
      simbol: (Array.isArray(f.variables) ? f.variables : [])
        .filter((v) => v && (v.symbol || v.meaning))
        .map((v) => {
          const mean = toText(v.meaning).trim();
          const unit = toText(v.unit).trim();
          return {
            simbol: stripOuterMathDelimiters(v.symbol),
            arti: unit ? `${mean} (${unit})` : mean
          };
        }),
      kapan_dipakai: toText(f.description)
    }));

  const definitions = (normalized.definitions || [])
    .map((d) => {
      if (typeof d === "string") return { istilah: d, definisi: "" };
      return {
        istilah: toText(d.term || d.istilah).trim(),
        definisi: toText(d.definition || d.definisi).trim()
      };
    })
    .filter((d) => d.istilah);

  const quizzes = (normalized.quiz || [])
    .filter((q) => q && q.question && Array.isArray(q.options) && q.options.length >= 2)
    .map((q) => {
      const opsiList = q.options.map((op) => toText(op));
      const idxBenar =
        Number.isInteger(q.answer) && q.answer >= 0 && q.answer < opsiList.length ? q.answer : 0;

      return {
        tingkat: q.tingkat || "SEDANG",
        bloom: q.bloom || "C4",
        pertanyaan: toText(q.question),
        opsi: opsiList,
        jawaban_benar: idxBenar,
        pembahasan: toText(q.explanation || "Pembahasan sesuai konsep pada materi.")
      };
    });

  const videos = (normalized.videos || [])
    .filter((v) => v && (v.title || v.judul_topik))
    .map((v) => {
      const judulTopik = toText(v.title || v.judul_topik || "Video Pembelajaran").trim();
      const fokusUtama = toText(v.why_watch || v.focus || v.fokus_belajar || v.description).trim();
      const kanal = toText(v.channel_suggestion).trim();
      const fokusGabungan = [fokusUtama, kanal ? `Rekomendasi kanal: ${kanal}` : ""]
        .filter(Boolean)
        .join(" • ");
      const kataKunci =
        toText(v.youtube_query || v.keyword || v.kata_kunci_youtube).trim() ||
        ekstrakQueryYoutubeDariUrl(v.search_url, judulTopik, normalized.subject);

      return {
        judul_topik: judulTopik,
        fokus_belajar: fokusGabungan || `Simak penjelasan visual tentang ${judulTopik}.`,
        kata_kunci_youtube: kataKunci,
        search_url: toText(v.search_url).trim()
      };
    });

  const visualSteps = (normalized.visuals || []).map((v, i) => ({
    label_pendek: toText(v.label_pendek || v.label || v.title || `Tahap ${i + 1}`).slice(0, 24),
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
    judul: toText(v.title || v.judul || `Tahap ${i + 1}`),
    penjelasan: toText(v.description || v.penjelasan || ""),
    contoh: toText(v.formula_or_key_label || v.contoh || "")
  }));

<<<<<<< HEAD
  return {
    bidang: toText(normalized.subject),
    judul: toText(normalized.title),
    ringkasan_eksekutif: toText(normalized.summary),
    teks_sumber: toText(raw.teks_sumber || ""),
    gambar_referensi: normalized.referenceImages || [],
    rumus_utama: formulas,
    definisi_kunci: definitions,
    bab_materi: (normalized.chapters || []).map((chapter, i) => ({
      subjudul: toText(chapter.title || `Sub-Bab ${i + 1}`),
      penjelasan: toText(chapter.contentHTML || ""),
      isPreRenderedHTML: true
    })),
    minigame_subbab: (normalized.chapters || []).map(chapter => chapter.minigame),
    kuis: quizzes,
    w_tips: normalized.tips || [],
    visual_interaktif: {
      judul_visual: toText(raw.visual_title || raw.visual_interaktif?.judul_visual || `Peta Konsep: ${normalized.title}`),
      subjudul_visual: toText(raw.visual_subtitle || raw.visual_interaktif?.subjudul_visual || "Ikuti tahapan untuk memahami hubungan antarkonsep."),
=======
  const chapters = normalized.chapters || [];

  return {
    bidang: toText(normalized.subject),
    judul: toText(normalized.title),
    domain_mode: toText(normalized.domainMode),
    ringkasan_eksekutif: toText(normalized.summary),
    teks_sumber: toText(raw.teks_sumber || ""),
    gambar_referensi: normalized.referenceImages,
    rumus_utama: formulas,
    definisi_kunci: definitions,
    bab_materi: chapters.map((chapter, i) => ({
      subjudul: toText(chapter.title || `Sub-Bab ${i + 1}`),
      penjelasan: toText(chapter.contentHTML || "")
    })),
    // Pertahankan posisi indeks 1:1 dengan bab_materi (jangan difilter agar tidak mismatch panjang array)
    minigame_subbab: chapters.map((chapter) => chapter.minigame || null),
    kuis: quizzes,
    w_tips: normalized.tips,
    visual_interaktif: {
      judul_visual: toText(
        raw.visual_title ||
          raw.visual_interaktif?.judul_visual ||
          `Peta Konsep: ${normalized.title}`
      ),
      subjudul_visual: toText(
        raw.visual_subtitle ||
          raw.visual_interaktif?.subjudul_visual ||
          "Ketuk setiap tahapan untuk memahami hubungan antarkonsep."
      ),
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
      tahapan: visualSteps
    },
    referensi_youtube: videos
  };
<<<<<<< HEAD
}
=======
}
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
