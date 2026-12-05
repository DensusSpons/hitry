// =========================================================
// STATE & RENDERER UI MINIGAME INTERAKTIF PER SUB-BAB (7 GAME)
// =========================================================

function updateProgresMinigameToolbar() {
  const pill = document.getElementById("minigame-progress-pill");
  if (!pill) return;

  const total = Array.isArray(minigameSubbabList) ? minigameSubbabList.length : 0;
  const tuntas = minigameTuntasSet instanceof Set ? minigameTuntasSet.size : 0;

  pill.textContent = `🎮 Tantangan: ${tuntas} / ${total} Tuntas`;
  pill.classList.toggle("all-done", total > 0 && tuntas >= total);
}

function tandaiMinigameTuntas(idx) {
  if (minigameTuntasSet instanceof Set) {
    minigameTuntasSet.add(idx);
  }

  const box = document.getElementById(`minigame-box-${idx}`);
  if (box) {
    box.classList.add("mg-completed");
  }

  const card = document.getElementById(`chapter-card-${idx}`);
  if (card) {
    const hintEl = card.querySelector(".chapter-collapsed-hint");
    if (hintEl) {
      hintEl.textContent = "🏆 Tantangan Tuntas • Ketuk untuk membuka kembali";
      hintEl.style.color = "var(--green-text)";
    }
  }

  updateProgresMinigameToolbar();
}

function buatStateAwalMinigame(mg) {
  if (!mg || typeof mg !== "object") return { completed: false };

  switch (mg.tipe_game) {
    case "tap_match": {
      const pasangan = Array.isArray(mg.pasangan) ? mg.pasangan : [];
      const leftItems = acakTidakIdentik(pasangan.map((p, i) => ({ pairId: i, text: p.kiri })));
      const rightItems = acakTidakIdentik(pasangan.map((p, i) => ({ pairId: i, text: p.kanan })));
      return {
        completed: false,
        leftItems,
        rightItems,
        selectedLeft: null,
        selectedRight: null,
        matchedPairs: new Set(),
        wrongLeft: null,
        wrongRight: null
      };
    }

    case "step_sequencer": {
      const langkah = Array.isArray(mg.langkah) ? mg.langkah : [];
      const cards = acakTidakIdentik(langkah.map((txt, i) => ({ stepIdx: i, text: txt })));
      return {
        completed: false,
        cards,
        nextStep: 0,
        wrongCardPos: null
      };
    }

    case "bucket_sorter": {
      const kartu = Array.isArray(mg.kartu) ? mg.kartu : [];
      const deck = fisherYatesShuffle(
        kartu.map((c, i) => ({ id: i, teks: c.teks, kategori: c.kategori }))
      );
      return {
        completed: false,
        deck,
        cursor: 0,
        cardStatus: "idle",
        wrongBtn: null
      };
    }

    case "fill_blanks": {
      const jawaban = Array.isArray(mg.jawaban) ? mg.jawaban : [];
      const pengecoh = Array.isArray(mg.pengecoh) ? mg.pengecoh : [];
      const pool = fisherYatesShuffle([
        ...jawaban.map((txt, i) => ({ chipId: `ans-${i}`, text: txt })),
        ...pengecoh.map((txt, i) => ({ chipId: `dec-${i}`, text: txt }))
      ]);
      return {
        completed: false,
        slots: new Array(jawaban.length).fill(null),
        pool,
        wrongSlots: new Set()
      };
    }

    case "spot_hoax": {
      const pernyataan = Array.isArray(mg.pernyataan) ? mg.pernyataan : [];
      const items = fisherYatesShuffle(
        pernyataan.map((p, i) => ({ id: i, teks: p.teks, hoaks: Boolean(p.hoaks) }))
      );
      return {
        completed: false,
        items,
        wrongItemId: null
      };
    }

    case "formula_builder": {
      const urutanBenar = Array.isArray(mg.urutan_benar) ? mg.urutan_benar : [];
      const pengecoh = Array.isArray(mg.pengecoh) ? mg.pengecoh : [];
      const bank = fisherYatesShuffle([
        ...urutanBenar.map((txt, i) => ({ tokenId: `ok-${i}`, text: txt })),
        ...pengecoh.map((txt, i) => ({ tokenId: `no-${i}`, text: txt }))
      ]);
      return {
        completed: false,
        bank,
        assembled: [],
        trayWrong: false
      };
    }

    case "which_one":
    default: {
      return {
        completed: false,
        chosen: null,
        wrongChoice: null
      };
    }
  }
}

function ulangMinigameSubbab(idx) {
  const mg = minigameSubbabList[idx];
  if (!mg) return;

  if (minigameTuntasSet instanceof Set) {
    minigameTuntasSet.delete(idx);
  }
  minigameStateMap[idx] = buatStateAwalMinigame(mg);

  const card = document.getElementById(`chapter-card-${idx}`);
  if (card) {
    const hintEl = card.querySelector(".chapter-collapsed-hint");
    if (hintEl) {
      hintEl.textContent = "Sub-bab ditutup • Ketuk untuk membuka kembali";
      hintEl.style.color = "";
    }
  }

  updateProgresMinigameToolbar();
  renderMinigameSubbab(idx);
}

function renderMinigameSubbab(idx) {
  const box = document.getElementById(`minigame-box-${idx}`);
  const mg = minigameSubbabList[idx];
  if (!box || !mg) return;

  if (!minigameStateMap[idx]) {
    minigameStateMap[idx] = buatStateAwalMinigame(mg);
  }

  const st = minigameStateMap[idx];
  const meta = META_MINIGAME[mg.tipe_game] || META_MINIGAME.which_one;

  box.classList.toggle("mg-completed", Boolean(st.completed));

  const successBannerHtml = st.completed
    ? `<div class="mg-success-banner"><span>🏆 Tantangan Tuntas!</span><span style="font-size:12px;font-weight:700;">Sub-bab dikuasai</span></div>`
    : "";

  let bodyHtml = "";

  if (mg.tipe_game === "tap_match") {
    const leftHtml = st.leftItems.map((item, pos) => {
      const isMatched = st.matchedPairs.has(item.pairId);
      const isSelected = st.selectedLeft === pos;
      const isWrong = st.wrongLeft === pos;
      const cls = [
        "mg-match-item",
        isMatched ? "matched" : "",
        isSelected ? "selected" : "",
        isWrong ? "mg-shake-wrong" : ""
      ].filter(Boolean).join(" ");

      return `<button type="button" class="${cls}" ${isMatched ? "disabled" : ""} onclick="aksiTapMatch(${idx}, 'left', ${pos})">
        <span>${formatTeksMinigameAman(item.text)}</span>
        ${isMatched ? "<span>✓</span>" : ""}
      </button>`;
    }).join("");

    const rightHtml = st.rightItems.map((item, pos) => {
      const isMatched = st.matchedPairs.has(item.pairId);
      const isSelected = st.selectedRight === pos;
      const isWrong = st.wrongRight === pos;
      const cls = [
        "mg-match-item",
        isMatched ? "matched" : "",
        isSelected ? "selected" : "",
        isWrong ? "mg-shake-wrong" : ""
      ].filter(Boolean).join(" ");

      return `<button type="button" class="${cls}" ${isMatched ? "disabled" : ""} onclick="aksiTapMatch(${idx}, 'right', ${pos})">
        <span>${formatTeksMinigameAman(item.text)}</span>
        ${isMatched ? "<span>✓</span>" : ""}
      </button>`;
    }).join("");

    bodyHtml = `
      <div class="mg-match-grid">
        <div class="mg-match-col">${leftHtml}</div>
        <div class="mg-match-col">${rightHtml}</div>
      </div>
    `;
  } else if (mg.tipe_game === "step_sequencer") {
    const listHtml = st.cards.map((c, pos) => {
      const isDone = c.stepIdx < st.nextStep;
      const isWrong = st.wrongCardPos === pos;
      const cls = [
        "mg-seq-card",
        isDone ? "done" : "",
        isWrong ? "mg-shake-wrong" : ""
      ].filter(Boolean).join(" ");
      const numBadge = isDone ? `${c.stepIdx + 1}` : "?";

      return `<button type="button" class="${cls}" ${isDone ? "disabled" : ""} onclick="aksiStepSequencer(${idx}, ${pos})">
        <span class="mg-seq-num">${numBadge}</span>
        <span>${formatTeksMinigameAman(c.text)}</span>
      </button>`;
    }).join("");

    bodyHtml = `<div class="mg-seq-list">${listHtml}</div>`;
  } else if (mg.tipe_game === "bucket_sorter") {
    const totalCards = st.deck.length;
    const activeCard = st.deck[st.cursor] || null;
    const cardCls = [
      "mg-bucket-card",
      st.cardStatus === "ok" ? "status-ok" : "",
      st.cardStatus === "wrong" ? "status-wrong mg-shake-wrong" : ""
    ].filter(Boolean).join(" ");

    const cardText = st.completed
      ? `Semua ${totalCards} kartu berhasil dipilah dengan tepat! ✓`
      : formatTeksMinigameAman(activeCard?.teks || "");

    bodyHtml = `
      <div class="mg-bucket-wrap">
        <div class="mg-bucket-meta">
          <span>Antrean Kartu: ${Math.min(st.cursor + (st.completed ? 0 : 1), totalCards)} / ${totalCards}</span>
          <span>Tersortir: ${st.cursor}</span>
        </div>
        <div class="${cardCls}">${cardText}</div>
        <div class="mg-bucket-btns">
          <button type="button" class="mg-bucket-btn cat-a ${st.wrongBtn === "A" ? "mg-shake-wrong" : ""}" ${st.completed ? "disabled" : ""} onclick="aksiBucketSorter(${idx}, 'A')">
            👈 ${formatTeksMinigameAman(mg.kategori_a)}
          </button>
          <button type="button" class="mg-bucket-btn cat-b ${st.wrongBtn === "B" ? "mg-shake-wrong" : ""}" ${st.completed ? "disabled" : ""} onclick="aksiBucketSorter(${idx}, 'B')">
            👉 ${formatTeksMinigameAman(mg.kategori_b)}
          </button>
        </div>
      </div>
    `;
  } else if (mg.tipe_game === "fill_blanks") {
    const segmenList = Array.isArray(mg.segmen) ? mg.segmen : ["Lengkapi konsep berikut: ", "."];
    let sentenceHtml = "";

    segmenList.forEach((seg, sIdx) => {
      sentenceHtml += formatTeksMinigameAman(seg);
      if (sIdx < st.slots.length) {
        const filledChip = st.slots[sIdx];
        const isWrong = st.wrongSlots.has(sIdx);
        const slotCls = [
          "mg-blank-slot",
          filledChip ? "filled" : "",
          st.completed ? "slot-correct" : "",
          isWrong ? "mg-shake-wrong" : ""
        ].filter(Boolean).join(" ");
        const slotLabel = filledChip ? formatTeksMinigameAman(filledChip.text) : "[ ___ ]";

        sentenceHtml += `<button type="button" class="${slotCls}" ${st.completed || !filledChip ? "disabled" : ""} onclick="aksiHapusSlotRumpang(${idx}, ${sIdx})">${slotLabel}</button>`;
      }
    });

    const usedIds = new Set(st.slots.filter(Boolean).map(c => c.chipId));
    const chipsHtml = st.pool.map(chip => {
      const isUsed = usedIds.has(chip.chipId);
      return `<button type="button" class="mg-word-chip ${isUsed ? "used" : ""}" ${st.completed || isUsed ? "disabled" : ""} onclick="aksiPilihKataRumpang(${idx}, '${chip.chipId}')">
        ${formatTeksMinigameAman(chip.text)}
      </button>`;
    }).join("");

    bodyHtml = `
      <div class="mg-blanks-sentence">${sentenceHtml}</div>
      <div class="mg-chips-pool">${chipsHtml}</div>
    `;
  } else if (mg.tipe_game === "spot_hoax") {
    const cardsHtml = st.items.map(item => {
      const isCaught = st.completed && item.hoaks;
      const isFact = st.completed && !item.hoaks;
      const isWrong = st.wrongItemId === item.id;
      const cls = [
        "mg-hoax-card",
        isCaught ? "hoax-caught" : "",
        isFact ? "fact-revealed" : "",
        isWrong ? "mg-shake-wrong" : ""
      ].filter(Boolean).join(" ");

      const tagRight = isCaught
        ? `<span style="flex-shrink:0;font-size:12px;">🚨 HOAKS!</span>`
        : isFact
        ? `<span style="flex-shrink:0;font-size:12px;">✓ Benar</span>`
        : isWrong
        ? `<span style="flex-shrink:0;font-size:11.5px;">Ini Fakta!</span>`
        : "";

      return `<button type="button" class="${cls}" ${st.completed ? "disabled" : ""} onclick="aksiSpotHoax(${idx}, ${item.id})">
        <span>${formatTeksMinigameAman(item.teks)}</span>
        ${tagRight}
      </button>`;
    }).join("");

    const explainHtml = st.completed && mg.penjelasan_hoaks
      ? `<div class="mg-explain-box">💡 <strong>Penjelasan:</strong> ${formatTeksMinigameAman(mg.penjelasan_hoaks)}</div>`
      : "";

    bodyHtml = `<div class="mg-hoax-list">${cardsHtml}</div>${explainHtml}`;
  } else if (mg.tipe_game === "formula_builder") {
    const trayCls = [
      "mg-builder-tray",
      st.completed ? "tray-done" : "",
      st.trayWrong ? "mg-shake-wrong" : ""
    ].filter(Boolean).join(" ");

    const trayContent = st.assembled.length === 0
      ? `<span class="mg-builder-placeholder">Ketuk blok di bawah untuk menyusun di sini...</span>`
      : st.assembled.map((tok, pos) => `
          <button type="button" class="mg-builder-token" ${st.completed ? "disabled" : ""} onclick="aksiHapusBlokBuilder(${idx}, ${pos})">
            ${formatTeksMinigameAman(tok.text)}
          </button>
        `).join("");

    const usedTokenIds = new Set(st.assembled.map(t => t.tokenId));
    const bankHtml = st.bank.map(tok => {
      const isUsed = usedTokenIds.has(tok.tokenId);
      return `<button type="button" class="mg-word-chip ${isUsed ? "used" : ""}" ${st.completed || isUsed ? "disabled" : ""} onclick="aksiTambahBlokBuilder(${idx}, '${tok.tokenId}')">
        ${formatTeksMinigameAman(tok.text)}
      </button>`;
    }).join("");

    bodyHtml = `
      <div style="font-size:12.5px;font-weight:700;color:var(--text-main);margin-bottom:6px;">${formatTeksMinigameAman(mg.label_target || "Susun urutan yang benar:")}</div>
      <div class="${trayCls}">${trayContent}</div>
      <div class="mg-chips-pool">${bankHtml}</div>
    `;
  } else {
    // which_one
    const isACorrect = st.completed && mg.jawaban_benar === "A";
    const isBCorrect = st.completed && mg.jawaban_benar === "B";

    const clsA = [
      "mg-which-card",
      isACorrect ? "which-correct" : "",
      st.completed && !isACorrect ? "which-dimmed" : "",
      st.wrongChoice === "A" ? "mg-shake-wrong" : ""
    ].filter(Boolean).join(" ");

    const clsB = [
      "mg-which-card",
      isBCorrect ? "which-correct" : "",
      st.completed && !isBCorrect ? "which-dimmed" : "",
      st.wrongChoice === "B" ? "mg-shake-wrong" : ""
    ].filter(Boolean).join(" ");

    const explainHtml = st.completed && mg.penjelasan
      ? `<div class="mg-explain-box">💡 <strong>Penjelasan:</strong> ${formatTeksMinigameAman(mg.penjelasan)}</div>`
      : "";

    bodyHtml = `
      <div class="mg-which-question">${formatTeksMinigameAman(mg.pertanyaan || "")}</div>
      <div class="mg-which-grid">
        <button type="button" class="${clsA}" ${st.completed ? "disabled" : ""} onclick="aksiWhichOne(${idx}, 'A')">
          ${formatTeksMinigameAman(mg.opsi_a)} ${isACorrect ? "✓" : ""}
        </button>
        <button type="button" class="${clsB}" ${st.completed ? "disabled" : ""} onclick="aksiWhichOne(${idx}, 'B')">
          ${formatTeksMinigameAman(mg.opsi_b)} ${isBCorrect ? "✓" : ""}
        </button>
      </div>
      ${explainHtml}
    `;
  }

  box.innerHTML = `
    <div class="mg-header">
      <div class="mg-header-info">
        <div class="mg-badge-row">
          <span class="mg-type-badge">${meta.ikon} ${meta.judul}</span>
        </div>
        <p class="mg-instruction">${formatTeksMinigameAman(mg.instruksi || meta.instruksiDefault)}</p>
      </div>
      <button type="button" class="mg-btn-reset" onclick="ulangMinigameSubbab(${idx})" title="Ulangi minigame ini">
        ↻ Ulangi
      </button>
    </div>
    ${successBannerHtml}
    ${bodyHtml}
  `;

  if (typeof renderKaTeXSafe === "function") {
    renderKaTeXSafe(box);
  } else if (window.renderMathInElement) {
    renderMathInElement(box, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false
    });
  }
}