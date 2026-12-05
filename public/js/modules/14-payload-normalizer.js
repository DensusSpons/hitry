// =========================================================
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
    judul: toText(v.title || v.judul || `Tahap ${i + 1}`),
    penjelasan: toText(v.description || v.penjelasan || ""),
    contoh: toText(v.formula_or_key_label || v.contoh || "")
  }));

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
      tahapan: visualSteps
    },
    referensi_youtube: videos
  };
}
