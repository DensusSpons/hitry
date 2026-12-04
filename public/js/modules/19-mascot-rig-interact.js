    const WEBBEL_RIG_DEF = {
      ekor: { selector: "#webbel-ekor", cx: 194, cy: 326 },
      lenganKiri: { selector: "#webbel-lengan-kiri", cx: 76, cy: 224 },
      lenganKanan: { selector: "#webbel-lengan-kanan", cx: 186, cy: 226 },
      lonceng: { selector: "#webbel-lonceng", cx: 130, cy: 206 },
      tas: { selector: "#webbel-tas", cx: 80, cy: 216 },
      kepala: { selector: "#webbel-kepala-group", cx: 134, cy: 198 },
      badan: { selector: "#webbel-badan", cx: 126, cy: 398 },
      syal: { selector: "#webbel-syal", cx: 130, cy: 208 }
    };

    const webbelPose = {
      ekor: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      lenganKiri: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      lenganKanan: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      lonceng: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      tas: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      kepala: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      badan: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      syal: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 }
    };

    function renderWebbelRig() {
      const svg = document.getElementById("webbel-mascot-svg");
      if (!svg) return;
      for (const key in WEBBEL_RIG_DEF) {
        const def = WEBBEL_RIG_DEF[key];
        const p = webbelPose[key];
        const el = svg.querySelector(def.selector);
        if (!el) continue;
        const tx = (def.cx + p.x).toFixed(3);
        const ty = (def.cy + p.y).toFixed(3);
        const rot = p.rot.toFixed(3);
        const sx = p.sx.toFixed(4);
        const sy = p.sy.toFixed(4);
        el.setAttribute(
          "transform",
          `translate(${tx} ${ty}) rotate(${rot}) scale(${sx} ${sy}) translate(${-def.cx} ${-def.cy})`
        );
      }
    }

    function aturRiggingWebbel() {
      for (const key in webbelPose) {
        const p = webbelPose[key];
        p.x = 0;
        p.y = 0;
        p.rot = 0;
        p.sx = 1;
        p.sy = 1;
        const def = WEBBEL_RIG_DEF[key];
        const el = document.querySelector(def.selector);
        if (el) {
          el.style.transform = "";
        }
      }
      renderWebbelRig();
    }

    function hentikanAnimasiWebbel() {
      clearTimeout(webbelResetTimer);
      clearTimeout(webbelBellyHoldTimer);
      if (webbelIdleTimeline) {
        webbelIdleTimeline.kill();
        webbelIdleTimeline = null;
      }
      if (webbelActiveTween) {
        webbelActiveTween.kill();
        webbelActiveTween = null;
      }
      if (window.gsap) {
        gsap.killTweensOf([
          webbelPose.ekor,
          webbelPose.badan,
          webbelPose.lenganKiri,
          webbelPose.lenganKanan,
          webbelPose.tas,
          webbelPose.syal,
          webbelPose.lonceng,
          webbelPose.kepala
        ]);
      }
    }

    // STATE 1B: LOOP IDLE SANTAI
    function jalankanIdleWebbel() {
      hentikanAnimasiWebbel();
      webbelStateSaatIni = "idle";
      setEkspresiWebbel("wajah-idle");
      setMoodBadgeWebbel("🐾 Santai • Siap menemani belajarmu");

      if (!window.gsap) {
        aturRiggingWebbel();
        return;
      }

      gsap.to(Object.values(webbelPose), {
        x: 0,
        y: 0,
        rot: 0,
        sx: 1,
        sy: 1,
        duration: 0.3,
        ease: "power2.out",
        onUpdate: renderWebbelRig
      });

      webbelIdleTimeline = gsap.timeline({
        repeat: -1,
        yoyo: true,
        delay: 0.12,
        onUpdate: renderWebbelRig
      });
      webbelIdleTimeline
        .to(webbelPose.badan, { sy: 1.022, sx: 0.99, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.kepala, { y: -3.5, rot: 2.2, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.syal, { y: -2.2, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.lonceng, { y: -2.2, rot: -5, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.lenganKiri, { rot: 4.5, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.lenganKanan, { rot: -4.5, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.tas, { rot: 2, y: -1.8, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.ekor, { rot: 6, duration: 1.8, ease: "sine.inOut" }, 0);
    }

    // STATE 1A: ALUR SAPAAN AWAL KE IDLE (Tangan kiri melambai rapi dari bahu!)
    function jalankanSapaanAwalWebbel() {
      hentikanAnimasiWebbel();
      aturRiggingWebbel();
      webbelStateSaatIni = "hype";
      setEkspresiWebbel("wajah-hype");
      setMoodBadgeWebbel("✨ Yeay! Halo, semangat belajar ya!");
      playCuteSoundWebbel("greet");

      if (!window.gsap) return;
      webbelActiveTween = gsap.timeline({
        onUpdate: renderWebbelRig,
        onComplete: () => jalankanIdleWebbel()
      });

      webbelActiveTween
        .to(webbelPose.kepala, { y: -5, rot: -3.5, duration: 0.25, ease: "power2.out" }, 0)
        .to(webbelPose.lenganKiri, { rot: 118, duration: 0.30, ease: "back.out(1.6)" }, 0)
        .to(webbelPose.lenganKiri, { rot: 94, duration: 0.18, yoyo: true, repeat: 5, ease: "sine.inOut" }, 0.30)
        .to(webbelPose.ekor, { rot: 10, duration: 0.24, yoyo: true, repeat: 5, ease: "sine.inOut" }, 0.1)
        .to(webbelPose.lonceng, { rot: 14, duration: 0.16, yoyo: true, repeat: 6, ease: "sine.inOut" }, 0.2)
        .to(webbelPose.tas, { rot: -4, duration: 0.22, yoyo: true, repeat: 4, ease: "sine.inOut" }, 0.2)
        .to(webbelPose.lenganKiri, { rot: 0, duration: 0.34, ease: "power2.inOut" }, 1.42)
        .to(webbelPose.kepala, { y: 0, rot: 0, duration: 0.3, ease: "power2.out" }, 1.42);
    }

    // STATE 2: KETUK / TINJU KEPALA (SQUASH & ELASTIC BOUNCE — ANTI TENGGELAM SAAT SPAM TAP)
    function picuBonkKepalaWebbel(clientX, clientY) {
      hentikanAnimasiWebbel();
      webbelStateSaatIni = "pusing";
      setEkspresiWebbel("wajah-pusing");
      setMoodBadgeWebbel("💫 Aduh! Kepalaku membal kayak mochi~");
      playCuteSoundWebbel("head");
      spawnParticleWebbel(clientX, clientY, ["💫", "✨", "🌀"]);
      if (navigator.vibrate) navigator.vibrate([35, 30, 50]);

      if (window.gsap) {
        webbelPose.lenganKiri.x = 0;
        webbelPose.lenganKiri.y = 0;
        webbelPose.lenganKiri.rot = 0;
        webbelPose.lenganKanan.x = 0;
        webbelPose.lenganKanan.y = 0;
        webbelPose.lenganKanan.rot = 0;
        renderWebbelRig();

        const arahMiring = Math.random() > 0.5 ? -4.5 : 4.5;
        webbelActiveTween = gsap.timeline({
          onUpdate: renderWebbelRig
        });
        webbelActiveTween
          .to(webbelPose.kepala, {
            x: 0,
            y: 11,
            rot: arahMiring,
            sx: 1.13,
            sy: 0.81,
            duration: 0.10,
            ease: "power3.out"
          }, 0)
          .to(webbelPose.syal, {
            x: 0,
            y: 3.5,
            rot: arahMiring * 0.4,
            duration: 0.10,
            ease: "power3.out"
          }, 0)
          .to(webbelPose.badan, {
            sx: 1.028,
            sy: 0.974,
            duration: 0.10,
            ease: "power3.out"
          }, 0)
          .to(webbelPose.kepala, {
            x: 0,
            y: 0,
            rot: 0,
            sx: 1,
            sy: 1,
            duration: 0.82,
            ease: "elastic.out(1.25, 0.34)"
          }, 0.10)
          .to(webbelPose.syal, {
            x: 0,
            y: 0,
            rot: 0,
            duration: 0.72,
            ease: "elastic.out(1.1, 0.4)"
          }, 0.10)
          .to(webbelPose.badan, {
            sx: 1,
            sy: 1,
            duration: 0.65,
            ease: "elastic.out(1.1, 0.42)"
          }, 0.10)
          .to(webbelPose.lenganKiri, { rot: 16, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" }, 0)
          .to(webbelPose.lenganKanan, { rot: -16, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" }, 0)
          .to(webbelPose.lonceng, {
            y: 2,
            rot: 22,
            duration: 0.12,
            yoyo: true,
            repeat: 5,
            ease: "sine.inOut"
          }, 0.08)
          .to(webbelPose.lonceng, {
            y: 0,
            rot: 0,
            duration: 0.2,
            ease: "power2.out"
          }, 0.80)
          .to(webbelPose.tas, {
            rot: -6,
            duration: 0.15,
            yoyo: true,
            repeat: 4,
            ease: "sine.inOut"
          }, 0.08)
          .to(webbelPose.tas, {
            rot: 0,
            duration: 0.2,
            ease: "power2.out"
          }, 0.83);
      }

      webbelResetTimer = setTimeout(() => {
        jalankanIdleWebbel();
      }, 1600);
    }

    // STATE 3: USAP MEMUTAR DI PERUT
    function mulaiUsapPerutWebbel(clientX, clientY) {
      if (webbelIsRubbingBelly) return;
      hentikanAnimasiWebbel();
      webbelIsRubbingBelly = true;
      webbelStateSaatIni = "senang";
      setEkspresiWebbel("wajah-senang");
      setMoodBadgeWebbel("🥰 Hehe geli~ Enak banget diusap perutnya!");
      playCuteSoundWebbel("belly");
      spawnParticleWebbel(clientX, clientY, ["💛", "💖", "✨", "🥰"]);
      if (navigator.vibrate) navigator.vibrate(20);

      if (!window.gsap) return;
      gsap.to(webbelPose.kepala, { x: 0, y: 2.5, sx: 1, sy: 1, duration: 0.22, ease: "power2.out", onUpdate: renderWebbelRig });
      gsap.to(webbelPose.syal, { x: 0, y: 0, rot: 0, duration: 0.22, ease: "power2.out", onUpdate: renderWebbelRig });
      gsap.to(webbelPose.lenganKiri, { rot: 118, duration: 0.26, ease: "back.out(1.5)", onUpdate: renderWebbelRig });
      gsap.to(webbelPose.lenganKanan, { rot: -118, duration: 0.26, ease: "back.out(1.5)", onUpdate: renderWebbelRig });

      webbelActiveTween = gsap.timeline({
        repeat: -1,
        yoyo: true,
        onUpdate: renderWebbelRig
      });
      webbelActiveTween
        .to(webbelPose.badan, { sx: 1.045, sy: 0.965, duration: 0.24, ease: "sine.inOut" }, 0)
        .to(webbelPose.kepala, { rot: 4, y: 2.5, duration: 0.24, ease: "sine.inOut" }, 0)
        .to(webbelPose.lonceng, { rot: 14, duration: 0.18, ease: "sine.inOut" }, 0)
        .to(webbelPose.tas, { rot: 5, duration: 0.22, ease: "sine.inOut" }, 0)
        .to(webbelPose.ekor, { rot: 14, duration: 0.22, ease: "sine.inOut" }, 0);
    }

    function akhiriUsapPerutWebbel() {
      clearTimeout(webbelBellyHoldTimer);
      webbelBellySwipeDist = 0;
      webbelLastRubSoundDist = 0;
      webbelLastPointer = null;
      if (!webbelIsRubbingBelly) return;
      webbelIsRubbingBelly = false;
      jalankanIdleWebbel();
    }

    // STATE 4: SENTUH EKOR
    function picuSentuhEkorWebbel(clientX, clientY) {
      hentikanAnimasiWebbel();
      webbelStateSaatIni = "kesal";
      setEkspresiWebbel("wajah-kesal");
      setMoodBadgeWebbel("😤 Hmph! Jangan pegang-pegang ekorku!");
      playCuteSoundWebbel("tail");
      spawnParticleWebbel(clientX, clientY, ["💢", "😤", "⚡"]);
      if (navigator.vibrate) navigator.vibrate([45, 25, 45]);

      if (window.gsap) {
        webbelPose.lenganKiri.rot = 0;
        webbelPose.lenganKiri.x = 0;
        webbelPose.lenganKiri.y = 0;
        webbelPose.lenganKanan.rot = 0;
        webbelPose.lenganKanan.x = 0;
        webbelPose.lenganKanan.y = 0;
        renderWebbelRig();

        webbelActiveTween = gsap.timeline({
          onUpdate: renderWebbelRig
        });
        webbelActiveTween
          .to(webbelPose.kepala, { x: 0, sx: 1, sy: 1, rot: -6, y: 2, duration: 0.22, ease: "power2.out" }, 0)
          .to(webbelPose.ekor, { rot: -14, duration: 0.11, ease: "power2.out" }, 0)
          .to(webbelPose.ekor, { rot: 16, duration: 0.13, yoyo: true, repeat: 6, ease: "sine.inOut" }, 0.11)
          .to(webbelPose.ekor, { rot: 0, duration: 0.22, ease: "power2.out" }, 0.92)
          .to(webbelPose.kepala, { rot: 0, y: 0, duration: 0.28, ease: "power2.out" }, 1.0);
      }

      webbelResetTimer = setTimeout(() => {
        jalankanIdleWebbel();
      }, 1500);
    }

    function pasangInteraksiWebbel(svg) {
      const kepala = svg.querySelector("#webbel-kepala-group");
      const badan = svg.querySelector("#webbel-badan");
      const tas = svg.querySelector("#webbel-tas");
      const ekor = svg.querySelector("#webbel-ekor");
      const hitPerut = svg.querySelector("#webbel-hit-perut");

      if (kepala) {
        kepala.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          akhiriUsapPerutWebbel();
          picuBonkKepalaWebbel(e.clientX, e.clientY);
        });
      }

      if (ekor) {
        ekor.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          akhiriUsapPerutWebbel();
          picuSentuhEkorWebbel(e.clientX, e.clientY);
        });
      }

      const areaPerut = [hitPerut, badan, tas].filter(Boolean);
      areaPerut.forEach((el) => {
        el.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          try { el.setPointerCapture(e.pointerId); } catch {}
          webbelBellySwipeDist = 0;
          webbelLastRubSoundDist = 0;
          webbelLastPointer = { x: e.clientX, y: e.clientY };

          clearTimeout(webbelBellyHoldTimer);
          webbelBellyHoldTimer = setTimeout(() => {
            if (webbelLastPointer && !webbelIsRubbingBelly) {
              mulaiUsapPerutWebbel(webbelLastPointer.x, webbelLastPointer.y);
            }
          }, 170);
        });

        el.addEventListener("pointermove", (e) => {
          if (!webbelLastPointer) return;
          const dx = e.clientX - webbelLastPointer.x;
          const dy = e.clientY - webbelLastPointer.y;
          const stepDist = Math.hypot(dx, dy);
          webbelBellySwipeDist += stepDist;
          webbelLastRubSoundDist += stepDist;
          webbelLastPointer = { x: e.clientX, y: e.clientY };

          if (webbelBellySwipeDist >= 14 && !webbelIsRubbingBelly) {
            clearTimeout(webbelBellyHoldTimer);
            mulaiUsapPerutWebbel(e.clientX, e.clientY);
          } else if (webbelIsRubbingBelly && stepDist > 2.5) {
            spawnParticleWebbel(e.clientX, e.clientY, ["💛", "💖", "✨", "🐾"]);
            if (webbelLastRubSoundDist >= 155) {
              webbelLastRubSoundDist = 0;
              playCuteSoundWebbel("belly");
            }
          }
        });

        el.addEventListener("pointerup", akhiriUsapPerutWebbel);
        el.addEventListener("pointercancel", akhiriUsapPerutWebbel);
        el.addEventListener("lostpointercapture", akhiriUsapPerutWebbel);
      });

      window.addEventListener("pointerup", akhiriUsapPerutWebbel);
      window.addEventListener("pointercancel", akhiriUsapPerutWebbel);
    }

    function bukaStressBallWebbel() {
      const overlay = document.getElementById("webbel-stressball-overlay");
      if (!overlay) return;
      if (!document.getElementById("webbel-mascot-svg")) {
        siapkanInlineSVGWebbel();
      }
      overlay.classList.remove("hidden");
      // Pastikan SVG sudah terlihat di viewport sebelum mengunci titik engsel (svgOrigin)
      requestAnimationFrame(() => {
        aturRiggingWebbel();
        jalankanSapaanAwalWebbel();
      });
    }

    function tutupStressBallWebbel() {
      const overlay = document.getElementById("webbel-stressball-overlay");
      if (!overlay) return;
      akhiriUsapPerutWebbel();
      hentikanAnimasiWebbel();
      overlay.classList.add("hidden");
    }

    if (typeof toggleExpandTutor === "function") {
      const _asliToggleExpandTutor = toggleExpandTutor;
      toggleExpandTutor = function(forceState = null) {
        _asliToggleExpandTutor(forceState);
        document.body.classList.toggle("tutor-is-expanded", Boolean(tutorSedangDiperbesar));
      };
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const sbOverlay = document.getElementById("webbel-stressball-overlay");
        if (sbOverlay && !sbOverlay.classList.contains("hidden")) {
          tutupStressBallWebbel();
        }
      }
    });

    window.addEventListener("DOMContentLoaded", () => {
      pasangAvatarTutorWebbel();
      siapkanInlineSVGWebbel();
    });