    // =========================================================
    // MESIN MASKOT INTERAKTIF WEBBEL (GSAP 60FPS + CUTE SOUND FX)
    // =========================================================
    const WEBBEL_EXPRESSIONS = ["wajah-idle", "wajah-hype", "wajah-senang", "wajah-pusing", "wajah-kesal"];
    let webbelStateSaatIni = "idle";
    let webbelIdleTimeline = null;
    let webbelActiveTween = null;
    let webbelResetTimer = null;
    let webbelBellyHoldTimer = null;
    let webbelBellySwipeDist = 0;
    let webbelIsRubbingBelly = false;
    let webbelLastPointer = null;
    let webbelLastParticleAt = 0;
    let webbelLastRubSoundDist = 0;

    // =========================================================
    // SYNTHESIZER SUARA IMUT & BERVARIASI (WEB AUDIO API - OFFLINE)
    // =========================================================
    let webbelSoundEnabled = true;
    let webbelAudioCtx = null;
    const webbelLastPresetIndex = { head: -1, belly: -1, tail: -1, greet: -1 };
    let webbelRubScaleStep = 0;

    function getWebbelAudioCtx() {
      if (!webbelSoundEnabled) return null;
      try {
        if (!webbelAudioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          webbelAudioCtx = new AC();
        }
        if (webbelAudioCtx.state === "suspended") {
          webbelAudioCtx.resume();
        }
        return webbelAudioCtx;
      } catch {
        return null;
      }
    }

    function pilihVariasiTanpaUlang(kategori, jumlahPreset) {
      if (jumlahPreset <= 1) return 0;
      let idx = Math.floor(Math.random() * jumlahPreset);
      if (idx === webbelLastPresetIndex[kategori]) {
        idx = (idx + 1 + Math.floor(Math.random() * (jumlahPreset - 1))) % jumlahPreset;
      }
      webbelLastPresetIndex[kategori] = idx;
      return idx;
    }

    function nadaImut(ctx, opts) {
      const {
        t = ctx.currentTime,
        type = "sine",
        fStart = 520,
        fEnd = 780,
        dur = 0.14,
        vol = 0.11,
        slideCurve = "exp"
      } = opts;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;

      const f0 = Math.max(40, fStart);
      const f1 = Math.max(40, fEnd);
      osc.frequency.setValueAtTime(f0, t);
      if (slideCurve === "linear") {
        osc.frequency.linearRampToValueAtTime(f1, t + dur);
      } else {
        osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
      }

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.018, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.015);
    }

    function playCuteSoundWebbel(kategori) {
      const ctx = getWebbelAudioCtx();
      if (!ctx) return;

      const now = ctx.currentTime;
      // Sedikit variasi micro-pitch agar setiap pencetan terasa hidup & organik
      const detune = 0.96 + Math.random() * 0.09;

      if (kategori === "head") {
        const preset = pilihVariasiTanpaUlang("head", 5);
        if (preset === 0) {
          // 1. Mochi Boing membal + lonceng kecil
          nadaImut(ctx, { t: now, type: "sine", fStart: 500 * detune, fEnd: 245 * detune, dur: 0.11, vol: 0.12 });
          nadaImut(ctx, { t: now + 0.09, type: "sine", fStart: 270 * detune, fEnd: 480 * detune, dur: 0.13, vol: 0.10 });
          nadaImut(ctx, { t: now + 0.14, type: "triangle", fStart: 1320 * detune, fEnd: 1380 * detune, dur: 0.18, vol: 0.045 });
        } else if (preset === 1) {
          // 2. Puyo Double-Pop kenyal
          nadaImut(ctx, { t: now, type: "sine", fStart: 360 * detune, fEnd: 640 * detune, dur: 0.09, vol: 0.12 });
          nadaImut(ctx, { t: now + 0.08, type: "sine", fStart: 300 * detune, fEnd: 520 * detune, dur: 0.11, vol: 0.10 });
        } else if (preset === 2) {
          // 3. Dizzy Birdie Chirp (kicau pusing imut)
          nadaImut(ctx, { t: now, type: "triangle", fStart: 720 * detune, fEnd: 430 * detune, dur: 0.11, vol: 0.10 });
          nadaImut(ctx, { t: now + 0.11, type: "triangle", fStart: 620 * detune, fEnd: 350 * detune, dur: 0.13, vol: 0.09 });
        } else if (preset === 3) {
          // 4. Golden Bell Jingle-Bonk
          nadaImut(ctx, { t: now, type: "sine", fStart: 440 * detune, fEnd: 260 * detune, dur: 0.12, vol: 0.11 });
          nadaImut(ctx, { t: now + 0.05, type: "sine", fStart: 1568 * detune, fEnd: 1560 * detune, dur: 0.22, vol: 0.055 });
          nadaImut(ctx, { t: now + 0.13, type: "sine", fStart: 1760 * detune, fEnd: 1750 * detune, dur: 0.20, vol: 0.045 });
        } else {
          // 5. Squeaky Plush Toy
          nadaImut(ctx, { t: now, type: "sine", fStart: 460 * detune, fEnd: 790 * detune, dur: 0.08, vol: 0.11 });
          nadaImut(ctx, { t: now + 0.075, type: "sine", fStart: 760 * detune, fEnd: 410 * detune, dur: 0.12, vol: 0.10 });
        }
      } else if (kategori === "belly") {
        const preset = pilihVariasiTanpaUlang("belly", 5);
        const pentatonik = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
        if (preset === 0) {
          // 1. Cekikikan imut "He-he~" (major third bounce)
          const base = pentatonik[webbelRubScaleStep % 4] * detune;
          webbelRubScaleStep++;
          nadaImut(ctx, { t: now, type: "sine", fStart: base, fEnd: base * 1.18, dur: 0.09, vol: 0.10 });
          nadaImut(ctx, { t: now + 0.085, type: "sine", fStart: base * 1.25, fEnd: base * 1.5, dur: 0.13, vol: 0.10 });
        } else if (preset === 1) {
          // 2. Kawaii Sparkle Arpeggio 3 nada
          nadaImut(ctx, { t: now, type: "sine", fStart: 523.25 * detune, fEnd: 540 * detune, dur: 0.08, vol: 0.09 });
          nadaImut(ctx, { t: now + 0.06, type: "sine", fStart: 659.25 * detune, fEnd: 680 * detune, dur: 0.08, vol: 0.09 });
          nadaImut(ctx, { t: now + 0.12, type: "triangle", fStart: 783.99 * detune, fEnd: 880 * detune, dur: 0.14, vol: 0.08 });
        } else if (preset === 2) {
          // 3. Happy Red Panda Purr-Trill
          nadaImut(ctx, { t: now, type: "triangle", fStart: 587 * detune, fEnd: 698 * detune, dur: 0.08, vol: 0.09 });
          nadaImut(ctx, { t: now + 0.07, type: "triangle", fStart: 622 * detune, fEnd: 740 * detune, dur: 0.08, vol: 0.09 });
          nadaImut(ctx, { t: now + 0.14, type: "sine", fStart: 659 * detune, fEnd: 880 * detune, dur: 0.12, vol: 0.08 });
        } else if (preset === 3) {
          // 4. Bubbly Heart Pop
          nadaImut(ctx, { t: now, type: "sine", fStart: 460 * detune, fEnd: 920 * detune, dur: 0.13, vol: 0.10 });
          nadaImut(ctx, { t: now + 0.09, type: "sine", fStart: 1174 * detune, fEnd: 1318 * detune, dur: 0.12, vol: 0.05 });
        } else {
          // 5. Melodi Pentatonik Naik saat diusap terus
          const f1 = pentatonik[webbelRubScaleStep % pentatonik.length];
          const f2 = pentatonik[(webbelRubScaleStep + 2) % pentatonik.length];
          webbelRubScaleStep++;
          nadaImut(ctx, { t: now, type: "sine", fStart: f1, fEnd: f1 * 1.04, dur: 0.09, vol: 0.10 });
          nadaImut(ctx, { t: now + 0.075, type: "sine", fStart: f2, fEnd: f2 * 1.08, dur: 0.14, vol: 0.095 });
        }
      } else if (kategori === "tail") {
        const preset = pilihVariasiTanpaUlang("tail", 4);
        if (preset === 0) {
          // 1. Tsundere "Hmph!" (nada turun menggemaskan)
          nadaImut(ctx, { t: now, type: "triangle", fStart: 560 * detune, fEnd: 460 * detune, dur: 0.08, vol: 0.11 });
          nadaImut(ctx, { t: now + 0.085, type: "triangle", fStart: 440 * detune, fEnd: 310 * detune, dur: 0.14, vol: 0.11 });
        } else if (preset === 1) {
          // 2. Surprised Panda Yip!
          nadaImut(ctx, { t: now, type: "sine", fStart: 430 * detune, fEnd: 820 * detune, dur: 0.09, vol: 0.11 });
          nadaImut(ctx, { t: now + 0.08, type: "triangle", fStart: 640 * detune, fEnd: 470 * detune, dur: 0.11, vol: 0.09 });
        } else if (preset === 2) {
          // 3. Dual Pouty Boop
          nadaImut(ctx, { t: now, type: "triangle", fStart: 490 * detune, fEnd: 390 * detune, dur: 0.09, vol: 0.11 });
          nadaImut(ctx, { t: now + 0.10, type: "triangle", fStart: 410 * detune, fEnd: 320 * detune, dur: 0.12, vol: 0.10 });
        } else {
          // 4. Tail Swish Trill
          nadaImut(ctx, { t: now, type: "sine", fStart: 520 * detune, fEnd: 660 * detune, dur: 0.07, vol: 0.10 });
          nadaImut(ctx, { t: now + 0.07, type: "triangle", fStart: 580 * detune, fEnd: 340 * detune, dur: 0.15, vol: 0.10 });
        }
      } else if (kategori === "greet") {
        const preset = pilihVariasiTanpaUlang("greet", 3);
        const melodi = preset === 0
          ? [523.25, 659.25, 783.99, 1046.5]
          : preset === 1
            ? [587.33, 739.99, 880.0, 1174.66]
            : [523.25, 783.99, 659.25, 1046.5];
        melodi.forEach((freq, i) => {
          nadaImut(ctx, {
            t: now + i * 0.075,
            type: i === melodi.length - 1 ? "triangle" : "sine",
            fStart: freq * detune,
            fEnd: freq * detune * 1.03,
            dur: i === melodi.length - 1 ? 0.22 : 0.11,
            vol: 0.09
          });
        });
      }
    }

    function toggleSoundWebbel() {
      webbelSoundEnabled = !webbelSoundEnabled;
      const btn = document.getElementById("webbel-sound-btn");
      if (btn) {
        btn.textContent = webbelSoundEnabled ? "🔊" : "🔇";
        btn.title = webbelSoundEnabled ? "Suara Aktif (Ketuk untuk Bisu)" : "Suara Bisu (Ketuk untuk Aktifkan)";
      }
      if (webbelSoundEnabled) {
        playCuteSoundWebbel("belly");
      }
    }

    function spawnParticleWebbel(clientX, clientY, emojiList) {
      const now = performance.now();
      if (now - webbelLastParticleAt < 140) return;
      webbelLastParticleAt = now;

      const stage = document.getElementById("webbel-sb-stage");
      const layer = document.getElementById("webbel-sb-particles");
      if (!stage || !layer) return;

      const rect = stage.getBoundingClientRect();
      const x = (typeof clientX === "number" ? clientX - rect.left : rect.width * 0.5) + (Math.random() * 24 - 12);
      const y = (typeof clientY === "number" ? clientY - rect.top : rect.height * 0.45) + (Math.random() * 14 - 7);

      const el = document.createElement("span");
      el.className = "webbel-sb-particle";
      el.textContent = emojiList[Math.floor(Math.random() * emojiList.length)];
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      layer.appendChild(el);
      el.addEventListener("animationend", () => el.remove(), { once: true });
    }

    function buatMiniAvatarWebbelSVG() {
      return `
        <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle cx="60" cy="62" r="54" fill="#FFF7ED"/>
          <!-- Telinga -->
          <path d="M16 44 L14 14 L44 26 Z" fill="#34100c" stroke="#34100c" stroke-width="4" stroke-linejoin="round"/>
          <path d="M21 38 L20 20 L38 28 Z" fill="#f6f4f0"/>
          <path d="M104 44 L106 14 L76 26 Z" fill="#34100c" stroke="#34100c" stroke-width="4" stroke-linejoin="round"/>
          <path d="M99 38 L100 20 L82 28 Z" fill="#f6f4f0"/>
          <!-- Kepala Oranye Red Panda -->
          <path d="M14 66 C12 40 32 22 60 22 C88 22 108 40 106 66 C112 72 108 82 100 84 C94 100 78 106 60 106 C42 106 26 100 20 84 C12 82 8 72 14 66 Z" fill="#f7660b" stroke="#34100c" stroke-width="4.5" stroke-linejoin="round"/>
          <!-- Alis Putih -->
          <ellipse cx="42" cy="44" rx="10" ry="5.5" transform="rotate(-14 42 44)" fill="#f6f4f0"/>
          <ellipse cx="78" cy="44" rx="10" ry="5.5" transform="rotate(14 78 44)" fill="#f6f4f0"/>
          <!-- Pipi & Moncong Putih -->
          <path d="M24 72 C24 60 36 58 44 66 C48 60 72 60 76 66 C84 58 96 60 96 72 C96 90 80 101 60 101 C40 101 24 90 24 72 Z" fill="#f6f4f0"/>
          <!-- Garis Pipi Oranye -->
          <path d="M31 68 C29 78 33 88 40 93" stroke="#843216" stroke-width="5" stroke-linecap="round" fill="none"/>
          <path d="M89 68 C91 78 87 88 80 93" stroke="#843216" stroke-width="5" stroke-linecap="round" fill="none"/>
          <!-- Mata Ceria -->
          <circle cx="42" cy="64" r="8.5" fill="#34100c"/>
          <circle cx="39.5" cy="61.5" r="3" fill="#f6f4f0"/>
          <circle cx="78" cy="64" r="8.5" fill="#34100c"/>
          <circle cx="75.5" cy="61.5" r="3" fill="#f6f4f0"/>
          <!-- Hidung & Senyum -->
          <ellipse cx="60" cy="73" rx="5.5" ry="3.8" fill="#34100c"/>
          <path d="M51 81 Q60 89 69 81" stroke="#34100c" stroke-width="3.6" stroke-linecap="round" fill="none"/>
          <!-- Syal Biru Mini -->
          <path d="M34 103 Q60 112 86 103 L82 114 Q60 120 38 114 Z" fill="#1D63DC" stroke="#34100c" stroke-width="3.5" stroke-linejoin="round"/>
          <circle cx="60" cy="112" r="6" fill="#FACC15" stroke="#34100c" stroke-width="3"/>
        </svg>
      `;
    }

    function pasangAvatarTutorWebbel() {
      const fabSlot = document.getElementById("webbel-fab-avatar");
      if (fabSlot) fabSlot.innerHTML = buatMiniAvatarWebbelSVG();

      const tutorHeaderBrand = document.querySelector("#tutor-card .companion-header.tutor-hdr span");
      if (tutorHeaderBrand && !tutorHeaderBrand.dataset.webbelAvatarReady) {
        tutorHeaderBrand.dataset.webbelAvatarReady = "1";
        tutorHeaderBrand.className = "tutor-hdr-brand";
        tutorHeaderBrand.innerHTML = `<span class="webbel-mini-avatar">${buatMiniAvatarWebbelSVG()}</span><span>Tanya Tutor Materi Ini</span>`;
      }

      const chatBox = document.getElementById("tutor-chat-box");
      if (!chatBox) return;

      const bungkusPesanAI = (msgEl) => {
        if (!msgEl || msgEl.parentElement?.classList.contains("tutor-msg-ai-row")) return;
        const row = document.createElement("div");
        row.className = "tutor-msg-ai-row";
        row.innerHTML = `<span class="webbel-mini-avatar" title="Tutor Webbel">${buatMiniAvatarWebbelSVG()}</span>`;
        msgEl.parentNode.insertBefore(row, msgEl);
        row.appendChild(msgEl);
      };

      chatBox.querySelectorAll(".tutor-msg.ai").forEach(bungkusPesanAI);

      const observer = new MutationObserver((mutations) => {
        mutations.forEach((m) => {
          m.addedNodes.forEach((node) => {
            if (node.nodeType === 1 && node.classList?.contains("tutor-msg") && node.classList.contains("ai")) {
              bungkusPesanAI(node);
            }
          });
        });
      });
      observer.observe(chatBox, { childList: true });
    }

    function siapkanInlineSVGWebbel() {
      const mount = document.getElementById("webbel-mascot-stage-mount");
      const tpl = document.getElementById("webbel-inline-svg-template");
      if (!mount || !tpl) return null;

      mount.innerHTML = "";
      mount.appendChild(tpl.content.cloneNode(true));
      const svg = mount.querySelector("svg");
      if (!svg) return null;

      setEkspresiWebbel("wajah-idle");
      aturRiggingWebbel();
      pasangInteraksiWebbel(svg);
      return svg;
    }

    function setEkspresiWebbel(namaEkspresi) {
      WEBBEL_EXPRESSIONS.forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          el.style.display = id === namaEkspresi ? "inline" : "none";
        }
      });
    }

    function setMoodBadgeWebbel(teks) {
      const badge = document.getElementById("webbel-mood-badge");
      if (!badge) return;
      badge.textContent = teks;
      badge.classList.remove("sb-pop");
      void badge.offsetWidth;
      badge.classList.add("sb-pop");
    }

    // Sistem Rigging Deterministik berbasis Transform SVG Murni (Anti-Drift / Anti-Tenggelam)