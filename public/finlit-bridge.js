/* FinLit module bridge — injected into every lesson module at load time. */
(function () {
  var CFG = window.__FINLIT_BRIDGE__ || {};
  function post(type, data) {
    try { window.parent.postMessage(Object.assign({ source: 'finlit-module', type: type, slug: CFG.slug }, data || {}), '*'); } catch (e) {}
  }

  var B = window.FinLitBridge = {
    slug: CFG.slug,
    user: CFG.user || null,
    track: function (kind, payload) { post('event', { kind: kind, payload: payload || {} }); },
    home: function () { sync(); setTimeout(function () { post('home'); }, 60); },
    open: function (slug) { sync(); setTimeout(function () { post('open', { slug: slug }); }, 60); },
    post: post,
  };

  // ══════════════════════════════════════════════════════════════════════════════
  // 1. APPLE EDITORIAL DESIGN SYSTEM (Overrides All Legacy Module Elements)
  // ══════════════════════════════════════════════════════════════════════════════
  (function initGlobalAppleStyles() {
    var meta = CFG.meta || {};
    var hasCoverImage = meta.cover_image_url && typeof meta.cover_image_url === 'string';

    var st = document.createElement('style');
    st.id = 'finlit-apple-design-system';
    st.textContent = [
      '/* ── Base Canvas & Typography ── */',
      'body {',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", system-ui, sans-serif !important;',
      '  background: #F8FAFC !important;',
      '  color: #1E293B !important;',
      '  line-height: 1.7 !important;',
      '  letter-spacing: -0.011em !important;',
      '  -webkit-font-smoothing: antialiased !important;',
      '}',
      '.section {',
      '  max-width: 760px !important;',
      '  margin: 0 auto !important;',
      '  padding: clamp(24px, 5vw, 44px) 24px 64px !important;',
      '}',
      '.kicker {',
      '  font-size: 11px !important;',
      '  font-weight: 700 !important;',
      '  letter-spacing: 0.12em !important;',
      '  text-transform: uppercase !important;',
      '  color: #16A34A !important;',
      '  margin-bottom: 8px !important;',
      '  display: inline-block !important;',
      '}',
      '.sh2, h2.sh2 {',
      '  font-size: clamp(24px, 3.8vw, 34px) !important;',
      '  font-weight: 800 !important;',
      '  letter-spacing: -0.03em !important;',
      '  line-height: 1.2 !important;',
      '  color: #0F172A !important;',
      '  margin: 0 0 16px 0 !important;',
      '}',
      '.slead {',
      '  font-size: 16.5px !important;',
      '  line-height: 1.65 !important;',
      '  color: #475569 !important;',
      '  margin-bottom: 24px !important;',
      '}',
      'p {',
      '  font-size: 15px !important;',
      '  line-height: 1.72 !important;',
      '  color: #334155 !important;',
      '  margin-bottom: 16px !important;',
      '}',

      '/* ── Information Callout Boxes (.box) ── */',
      '/* Strips harsh 4px colored stripes; introduces Apple-style soft rounded cards */',
      '.box {',
      '  border-radius: 16px !important;',
      '  padding: 16px 20px !important;',
      '  margin: 20px 0 !important;',
      '  font-size: 14.5px !important;',
      '  line-height: 1.68 !important;',
      '  border-left: none !important;',
      '  box-shadow: 0 2px 8px rgba(0,0,0,0.02) !important;',
      '  transition: transform 0.2s ease, box-shadow 0.2s ease !important;',
      '}',
      '.box b {',
      '  display: block !important;',
      '  font-size: 10.5px !important;',
      '  font-weight: 700 !important;',
      '  letter-spacing: 0.1em !important;',
      '  text-transform: uppercase !important;',
      '  margin-bottom: 6px !important;',
      '  opacity: 0.9 !important;',
      '}',
      '/* Key Principles / Good Habits (Emerald) */',
      '.box.green {',
      '  background: rgba(34, 197, 94, 0.08) !important;',
      '  border: 1px solid rgba(34, 197, 94, 0.22) !important;',
      '  color: #14532D !important;',
      '}',
      '.box.green b { color: #15803D !important; }',
      '/* Important Notes & Advice (Champagne Gold) */',
      '.box.gold, .box.amber {',
      '  background: rgba(217, 119, 6, 0.08) !important;',
      '  border: 1px solid rgba(217, 119, 6, 0.22) !important;',
      '  color: #78350F !important;',
      '}',
      '.box.gold b, .box.amber b { color: #9A3412 !important; }',
      '/* Cautions & Pitfalls (Rose) */',
      '.box.red {',
      '  background: rgba(239, 68, 68, 0.07) !important;',
      '  border: 1px solid rgba(239, 68, 68, 0.20) !important;',
      '  color: #991B1B !important;',
      '}',
      '.box.red b { color: #B91C1C !important; }',
      '/* Educational Neutral / Reflections (Slate) */',
      '.box.blue, .box.pur, .box.ink {',
      '  background: rgba(15, 23, 42, 0.04) !important;',
      '  border: 1px solid rgba(15, 23, 42, 0.10) !important;',
      '  color: #1E293B !important;',
      '}',
      '.box.blue b, .box.pur b, .box.ink b { color: #475569 !important; }',

      '/* ── Concept Cards (.cc) ── */',
      '.cc {',
      '  background: #FFFFFF !important;',
      '  border: 1px solid #E2E8F0 !important;',
      '  border-radius: 16px !important;',
      '  padding: 18px 20px !important;',
      '  margin-bottom: 14px !important;',
      '  position: relative !important;',
      '  overflow: hidden !important;',
      '  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.03) !important;',
      '  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease !important;',
      '}',
      '.cc:hover {',
      '  transform: translateY(-2px) !important;',
      '  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.06) !important;',
      '  border-color: rgba(34, 197, 94, 0.3) !important;',
      '}',
      '.cc::before { display: none !important; }',
      '.cc-ic {',
      '  font-size: 22px !important;',
      '  margin-bottom: 8px !important;',
      '  display: inline-block !important;',
      '}',
      '.cc-t {',
      '  font-size: 15px !important;',
      '  font-weight: 700 !important;',
      '  color: #0F172A !important;',
      '  margin-bottom: 4px !important;',
      '}',
      '.cc-b {',
      '  font-size: 13.5px !important;',
      '  color: #475569 !important;',
      '  line-height: 1.65 !important;',
      '}',

      '/* ── Story & Dialogue Cards (.story) ── */',
      '.story {',
      '  background: #FFFFFF !important;',
      '  border: 1px solid #E2E8F0 !important;',
      '  border-radius: 18px !important;',
      '  overflow: hidden !important;',
      '  margin: 24px 0 !important;',
      '  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.04) !important;',
      '}',
      '.story-hdr {',
      '  background: #F8FAFC !important;',
      '  border-bottom: 1px solid #E2E8F0 !important;',
      '  padding: 14px 18px !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  gap: 12px !important;',
      '}',
      '.story-av {',
      '  width: 44px !important;',
      '  height: 44px !important;',
      '  border-radius: 50% !important;',
      '  background: rgba(34, 197, 94, 0.12) !important;',
      '  border: 1.5px solid rgba(34, 197, 94, 0.35) !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  font-size: 20px !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.story-nm {',
      '  font-size: 15px !important;',
      '  font-weight: 700 !important;',
      '  color: #0F172A !important;',
      '}',
      '.story-tg {',
      '  font-size: 12px !important;',
      '  color: #64748B !important;',
      '  font-style: normal !important;',
      '}',
      '.story-body {',
      '  padding: 18px 20px !important;',
      '  font-size: 14.5px !important;',
      '  color: #334155 !important;',
      '  line-height: 1.75 !important;',
      '}',

      '/* ── Key Terms & Glossary Cards (.term-card) ── */',
      '.term-card {',
      '  background: #FFFFFF !important;',
      '  border: 1px solid #E2E8F0 !important;',
      '  border-radius: 18px !important;',
      '  overflow: hidden !important;',
      '  margin: 24px 0 !important;',
      '  box-shadow: 0 4px 16px rgba(0,0,0,0.03) !important;',
      '}',
      '.term-hdr {',
      '  background: #0B1910 !important;',
      '  padding: 16px 20px !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 12px !important;',
      '}',
      '.term-word {',
      '  font-size: 19px !important;',
      '  font-weight: 700 !important;',
      '  color: #FFFFFF !important;',
      '  letter-spacing: -0.02em !important;',
      '  margin: 0 !important;',
      '}',
      '.term-phonetic {',
      '  font-size: 11px !important;',
      '  color: rgba(255,255,255,0.6) !important;',
      '  padding: 3px 8px !important;',
      '  background: rgba(255,255,255,0.08) !important;',
      '  border-radius: 6px !important;',
      '}',
      '.term-body { padding: 18px 20px !important; }',
      '.term-def {',
      '  font-size: 15px !important;',
      '  font-weight: 600 !important;',
      '  color: #0F172A !important;',
      '  line-height: 1.65 !important;',
      '  margin-bottom: 12px !important;',
      '  padding-bottom: 12px !important;',
      '  border-bottom: 1px solid #F1F5F9 !important;',
      '}',
      '.term-zambia {',
      '  font-size: 13.5px !important;',
      '  color: #475569 !important;',
      '  line-height: 1.7 !important;',
      '  margin-bottom: 12px !important;',
      '}',
      '.term-zambia strong { color: #15803D !important; }',
      '.term-formula {',
      '  background: #F8FAFC !important;',
      '  border: 1px solid #E2E8F0 !important;',
      '  border-radius: 10px !important;',
      '  padding: 10px 14px !important;',
      '  font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important;',
      '  font-size: 12.5px !important;',
      '  color: #0F172A !important;',
      '  margin-bottom: 12px !important;',
      '}',

      '/* ── Progress Indicators & Visual Bars ── */',
      '.vis-bar-wrap { margin: 16px 0 !important; }',
      '.vis-bar-label { font-size: 12px !important; font-weight: 600 !important; color: #475569 !important; margin-bottom: 6px !important; }',
      '.vis-bar-track {',
      '  height: 10px !important;',
      '  background: #E2E8F0 !important;',
      '  border-radius: 9999px !important;',
      '  overflow: hidden !important;',
      '}',
      '.vis-bar-fill {',
      '  height: 100% !important;',
      '  background: #22C55E !important;',
      '  border-radius: 9999px !important;',
      '  transition: width 0.6s cubic-bezier(0.16, 1, 0.3, 1) !important;',
      '}',

      '/* ── Apple Studio YouTube Cinema Player ── */',
      '.finlit-cinema-stage {',
      '  position: relative !important;',
      '  margin: 36px auto 40px auto !important;',
      '  max-width: 760px !important;',
      '  width: 100% !important;',
      '  border-radius: 20px !important;',
      '  background: #08110B !important;',
      '  box-shadow: 0 0 0 1px rgba(255,255,255,0.08), 0 24px 50px -12px rgba(0,0,0,0.32), 0 0 60px rgba(34,197,94,0.12) !important;',
      '  overflow: hidden !important;',
      '  transition: transform 0.25s ease, box-shadow 0.25s ease !important;',
      '}',
      '.finlit-cinema-stage:hover {',
      '  box-shadow: 0 0 0 1px rgba(255,255,255,0.12), 0 28px 60px -10px rgba(0,0,0,0.4), 0 0 80px rgba(34,197,94,0.18) !important;',
      '}',
      '.finlit-cinema-header {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  padding: 10px 16px !important;',
      '  background: rgba(255,255,255,0.03) !important;',
      '  border-bottom: 1px solid rgba(255,255,255,0.06) !important;',
      '}',
      '.finlit-pips { display: flex !important; gap: 6px !important; align-items: center !important; }',
      '.finlit-pip { width: 9px !important; height: 9px !important; border-radius: 50% !important; background: rgba(255,255,255,0.2) !important; }',
      '.finlit-pip-live { background: #22C55E !important; box-shadow: 0 0 8px #22C55E !important; }',
      '.finlit-cinema-title {',
      '  font-size: 11px !important;',
      '  font-weight: 600 !important;',
      '  letter-spacing: 0.04em !important;',
      '  text-transform: uppercase !important;',
      '  color: rgba(255,255,255,0.7) !important;',
      '}',
      '.finlit-cinema-badge {',
      '  font-size: 9.5px !important;',
      '  font-weight: 700 !important;',
      '  padding: 2px 7px !important;',
      '  border-radius: 4px !important;',
      '  background: rgba(34,197,94,0.15) !important;',
      '  color: #4ADE80 !important;',
      '  letter-spacing: 0.5px !important;',
      '}',
      '.finlit-video-viewport {',
      '  position: relative !important;',
      '  width: 100% !important;',
      '  padding-bottom: 56.25% !important;',
      '  height: 0 !important;',
      '  background: #000 !important;',
      '}',
      '.finlit-video-viewport iframe {',
      '  position: absolute !important;',
      '  top: 0 !important;',
      '  left: 0 !important;',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  border: none !important;',
      '}',
      '.finlit-cinema-dock {',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 12px !important;',
      '  padding: 13px 18px !important;',
      '  background: #0D1912 !important;',
      '  border-top: 1px solid rgba(255,255,255,0.06) !important;',
      '}',
      '.finlit-dock-icon {',
      '  width: 34px !important;',
      '  height: 34px !important;',
      '  border-radius: 10px !important;',
      '  background: rgba(34,197,94,0.12) !important;',
      '  border: 1px solid rgba(34,197,94,0.25) !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  font-size: 15px !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.finlit-dock-meta { flex: 1 !important; min-width: 0 !important; }',
      '.finlit-dock-h { font-size: 13px !important; font-weight: 600 !important; color: #FFFFFF !important; margin-bottom: 2px !important; }',
      '.finlit-dock-sub { font-size: 11.5px !important; color: rgba(255,255,255,0.55) !important; line-height: 1.4 !important; }',
      '.finlit-dock-chip {',
      '  font-size: 11px !important;',
      '  color: rgba(255,255,255,0.7) !important;',
      '  background: rgba(255,255,255,0.05) !important;',
      '  padding: 4px 10px !important;',
      '  border-radius: 9999px !important;',
      '  border: 1px solid rgba(255,255,255,0.08) !important;',
      '  white-space: nowrap !important;',
      '}',

      '/* ── Fullscreen Editorial Hero Cover ── */',
      '.cover .orb, .cover .grain, .cover .vignette, .cover-tag, .cover-pills, .pills { display: none !important; }',
      '.cover {',
      '  position: fixed !important;',
      '  top: 0 !important; left: 0 !important; right: 0 !important; bottom: 0 !important;',
      '  width: 100vw !important; max-width: none !important;',
      '  height: 100vh !important; min-height: 100vh !important;',
      '  margin: 0 !important; z-index: 9999 !important; overflow-y: auto !important;',
      '  box-sizing: border-box !important; border-radius: 0 !important;',
      '  padding: clamp(32px, 8vh, 64px) 24px 48px !important;',
      '  display: flex !important; flex-direction: column !important;',
      '  justify-content: center !important; align-items: center !important; text-align: center !important;',
      '  opacity: 1 !important;',
      '  transition: opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.4s cubic-bezier(0.16, 1, 0.3, 1) !important;',
      hasCoverImage
        ? '  background: linear-gradient(180deg, rgba(6,16,10,0.80) 0%, rgba(6,16,10,0.92) 60%, rgba(6,16,10,0.98) 100%), url("' + meta.cover_image_url + '") center/cover no-repeat !important;'
        : '  background: radial-gradient(ellipse 1200px 800px at 50% -10%, rgba(34,197,94,0.15) 0%, transparent 60%), linear-gradient(180deg, #09170e 0%, #061009 100%) !important;',
      '}',
      '.cover.faded-out { opacity: 0 !important; transform: scale(0.98) !important; pointer-events: none !important; visibility: hidden !important; }',
      '.cover-content { max-width: 760px !important; width: 100% !important; display: flex !important; flex-direction: column !important; align-items: center !important; gap: 12px !important; padding: 0 !important; }',
      '.cover-headline, .cover-headline-accent { font-size: clamp(32px, 5.5vw, 56px) !important; line-height: 1.1 !important; font-weight: 800 !important; letter-spacing: -0.03em !important; color: #FFFFFF !important; -webkit-text-fill-color: #FFFFFF !important; margin: 0 !important; }',
      '.cover-subline { font-size: 16px !important; line-height: 1.55 !important; color: rgba(255, 255, 255, 0.72) !important; max-width: 520px !important; margin: 8px 0 0 0 !important; }',
      '.cover-bottom-bar { margin-top: 36px !important; padding: 0 !important; border: none !important; display: flex !important; justify-content: center !important; }',

      '/* ── FinLit Signature Buttons & Navigation ── */',
      '.cta-btn::before, .cta-btn::after, .btn::before, .btn::after { display: none !important; content: none !important; }',
      '.cta-btn, .btn-p, a.cta-btn {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  gap: 8px !important;',
      '  background: #22C55E !important;',
      '  color: #04240F !important;',
      '  font-weight: 600 !important;',
      '  font-size: 15px !important;',
      '  border-radius: 9999px !important;',
      '  padding: 13px 36px !important;',
      '  border: none !important;',
      '  cursor: pointer !important;',
      '  text-decoration: none !important;',
      '  box-shadow: 0 4px 16px rgba(34, 197, 94, 0.35) !important;',
      '  transition: transform 0.15s ease, background-color 0.15s ease !important;',
      '}',
      '.cta-btn:hover, .btn-p:hover, a.cta-btn:hover {',
      '  background: #16A34A !important;',
      '  color: #FFFFFF !important;',
      '  transform: scale(1.02) !important;',
      '  box-shadow: 0 6px 22px rgba(34, 197, 94, 0.45) !important;',
      '}',
      '.btn-s {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  background: #FFFFFF !important;',
      '  border: 1px solid #E2E8F0 !important;',
      '  color: #475569 !important;',
      '  font-weight: 600 !important;',
      '  font-size: 14px !important;',
      '  border-radius: 9999px !important;',
      '  padding: 11px 24px !important;',
      '  text-decoration: none !important;',
      '  transition: all 0.15s ease !important;',
      '}',
      '.btn-s:hover { background: #F8FAFC !important; color: #0F172A !important; border-color: #CBD5E1 !important; }',

      '/* ── Suppress Legacy MCQ Quizzes & Obsolete Panels ── */',
      '#fin-next,#fin-back{display:none!important}',
      '#fin-next, #fin-back, #fin-finish, #fin-bar { display: none !important; }',
      'body.fin-bar-on #fin-bar, body.fin-hide-bar #fin-bar { display: none !important; }',
      'body.fin-bar-on, body.fin-hide-bar, body { padding-bottom: 0 !important; }',
      '.qz-card, .fl-quiz-results, #fl-retake-quiz, #quiz, .quiz, .fin-quiz, #fin-quiz,',
      '.question-card, .practice-card, #fin-practice, #fin-sim, .mcq-card, .quiz-container,',
      '.quiz-section, [data-quiz], .quiz-box, .knowledge-check, .check-understanding,',
      '.assessment, .quiz-wrap, .mcq-container, .mcq-wrapper, .practice-box { display: none !important; }',
      '#fl-practice, .fl-practice, #fl-practice-panel, .fl-cert, #fl-cert-1, #fl-cert-checklist,',
      '#fl-cert-locked-area, #fl-cert-unlock-area, .cert-backdrop, .cert-sheet, #certBackdrop, #certSheet,',
      '.fl-end-actions, .apple-reset-container { display: none !important; }',

      '/* ── Solid Green Protégé Handoff Button ── */',
      '.fin-protege-btn {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  gap: 8px !important;',
      '  background: #22C55E !important;',
      '  color: #04240F !important;',
      '  font-weight: 700 !important;',
      '  font-size: 16px !important;',
      '  border-radius: 9999px !important;',
      '  padding: 14px 36px !important;',
      '  border: none !important;',
      '  cursor: pointer !important;',
      '  text-decoration: none !important;',
      '  box-shadow: 0 4px 18px rgba(34, 197, 94, 0.35) !important;',
      '  transition: transform 0.15s ease, background-color 0.15s ease !important;',
      '  margin: 32px auto 20px auto !important;',
      '}',
      '.fin-protege-btn:hover {',
      '  background: #16A34A !important;',
      '  color: #FFFFFF !important;',
      '  transform: scale(1.02) !important;',
      '}'
    ].join('\n');

    var target = document.head || document.documentElement;
    target.appendChild(st);
    document.addEventListener('DOMContentLoaded', function () {
      if (st.parentNode) st.parentNode.appendChild(st);
    });

    // Mount Section 0 underneath cover
    if (!location.hash || location.hash === '#' || location.hash === '#s-cover') {
      location.hash = '#s0';
    }

    // Cover dissolve handler
    function attachFadeHandler() {
      var cover = document.querySelector('.cover');
      var cta = document.querySelector('.cta-btn');
      if (!cover || !cta) return;
      cta.addEventListener('click', function (e) {
        e.preventDefault();
        cover.classList.add('faded-out');
        setTimeout(function () { cover.style.setProperty('display', 'none', 'important'); }, 400);
      });
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', attachFadeHandler);
    } else {
      attachFadeHandler();
    }
  })();

  // ══════════════════════════════════════════════════════════════════════════════
  // 2. YOUTUBE CINEMA FRAME CONVERTER
  // ══════════════════════════════════════════════════════════════════════════════
  (function initYouTubeCinema() {
    function enhanceVideoContainers() {
      var iframes = document.querySelectorAll('iframe[src*="youtube.com"], iframe[src*="youtu.be"]');
      iframes.forEach(function (iframe) {
        if (iframe.closest('.finlit-cinema-stage')) return;

        var oldBox = iframe.closest('div[style*="border-radius"], div[style*="box-shadow"]') || iframe.parentElement;

        var stage = document.createElement('div');
        stage.className = 'finlit-cinema-stage';

        var header = document.createElement('div');
        header.className = 'finlit-cinema-header';
        header.innerHTML = [
          '<div class="finlit-pips">',
          '  <span class="finlit-pip finlit-pip-live"></span>',
          '  <span class="finlit-pip"></span>',
          '  <span class="finlit-pip"></span>',
          '</div>',
          '<div class="finlit-cinema-title">FinLit Studio · Visual Briefing</div>',
          '<div class="finlit-cinema-badge">HD 1080p</div>'
        ].join('');

        var viewport = document.createElement('div');
        viewport.className = 'finlit-video-viewport';

        var dock = document.createElement('div');
        dock.className = 'finlit-cinema-dock';
        dock.innerHTML = [
          '<div class="finlit-dock-icon">⚡</div>',
          '<div class="finlit-dock-meta">',
          '  <div class="finlit-dock-h">Concept Breakdown</div>',
          '  <div class="finlit-dock-sub">2–3 min overview • Key principles brought to life</div>',
          '</div>',
          '<div class="finlit-dock-chip">Visual Companion</div>'
        ].join('');

        stage.appendChild(header);
        stage.appendChild(viewport);
        stage.appendChild(dock);

        if (oldBox && oldBox.parentNode) {
          oldBox.parentNode.insertBefore(stage, oldBox);
          viewport.appendChild(iframe);
          oldBox.remove();
        }
      });
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', enhanceVideoContainers);
    } else {
      enhanceVideoContainers();
    }
  })();

  // ══════════════════════════════════════════════════════════════════════════════
  // 3. QUIZ SUPPRESSION, GLOSSARY RETENTION & PROTÉGÉ HANDOFF
  // ══════════════════════════════════════════════════════════════════════════════
  (function initQuizAndHandoff() {
    function getSections() {
      var c = window.FINLIT_MODULE || {};
      return Array.isArray(c.sections) && c.sections.length ? c.sections : ['s0', 's1', 's2', 's3', 's4'];
    }

    function transformQuizAndTerms() {
      var ids = getSections();
      var lastSecId = ids[ids.length - 1];
      var lastSec = document.getElementById(lastSecId);
      if (!lastSec) return;

      var hasTerms = !!lastSec.querySelector('.terms, .term, .term-card, .gloss-grid');

      document.querySelectorAll('a[href="#' + lastSecId + '"], a.btn-p').forEach(function (a) {
        var txt = a.textContent || '';
        if (/quiz|back to path/i.test(txt)) {
          if (hasTerms) {
            a.innerHTML = '<span>Key Terms & Review →</span>';
          } else {
            a.innerHTML = '<span>Continue to Protégé →</span>';
            a.onclick = function (e) {
              e.preventDefault();
              sync();
              post('enter-protege');
            };
          }
        }
      });

      var headers = lastSec.querySelectorAll('.sec-timer, .kicker, .sh2');
      headers.forEach(function (el) {
        var t = el.textContent || '';
        if (/assessment|check your understanding|quick fire|test what you|comprehensive quiz/i.test(t)) {
          if (hasTerms && el.tagName === 'H2') {
            el.textContent = 'Key Terms & Concepts';
          } else if (hasTerms && el.classList.contains('kicker')) {
            el.textContent = 'Lesson Review';
          } else {
            el.style.setProperty('display', 'none', 'important');
          }
        }
      });

      if (!lastSec.querySelector('.fin-protege-btn')) {
        var ctaWrap = document.createElement('div');
        ctaWrap.style.cssText = 'text-align: center; margin: 32px 0 16px 0; width: 100%;';
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fin-protege-btn';
        btn.innerHTML = '<span>Continue to Mentor Protégé →</span>';
        btn.onclick = function (e) {
          e.preventDefault();
          sync();
          post('enter-protege');
        };
        ctaWrap.appendChild(btn);

        var secNav = lastSec.querySelector('.sec-nav');
        if (secNav) {
          var doneSpan = secNav.querySelector('.btn-dis');
          if (doneSpan) doneSpan.style.display = 'none';
          lastSec.insertBefore(ctaWrap, secNav);
        } else {
          lastSec.appendChild(ctaWrap);
        }
      }
    }

    window.addEventListener('load', transformQuizAndTerms);
    window.addEventListener('hashchange', function () { setTimeout(transformQuizAndTerms, 50); });
    setInterval(transformQuizAndTerms, 400);

    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('#fin-finish, .fin-protege-btn') : null;
      if (!b) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      sync();
      post('enter-protege');
    }, true);
  })();

  // ══════════════════════════════════════════════════════════════════════════════
  // 4. HASH ROUTING & PROGRESS SYNC
  // ══════════════════════════════════════════════════════════════════════════════
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.charAt(0) === '#') {
      if (a.getAttribute('onclick') && e.defaultPrevented) return;
      e.preventDefault();
      if (href.length > 1) { location.hash = href; } else { window.scrollTo(0, 0); }
      return;
    }
    var m = href.match(/^(?:\.\/)?(index\.html|module-[\w-]+?)(?:-full)?\.html?(#.*)?$/) || href.match(/^(?:\.\/)?index\.html(#.*)?$/);
    if (m) {
      e.preventDefault();
      if (/^index/.test(href.replace('./', ''))) B.home(); else B.open(m[1]);
    }
  }, true);

  function key() { var c = window.FINLIT_MODULE || {}; return 'finlit-progress-' + (c.moduleId || CFG.slug); }
  function sync() {
    var raw = null; try { raw = localStorage.getItem(key()); } catch (e) {}
    if (!raw) return;
    var p = null; try { p = JSON.parse(raw); } catch (e) { return; }
    var c = window.FINLIT_MODULE || {};
    post('progress', { progress: p, sections: c.sections || [] });
  }
  setInterval(sync, 2000);
  window.addEventListener('hashchange', function () { setTimeout(sync, 100); });
  window.addEventListener('pagehide', sync);
  window.addEventListener('beforeunload', sync);
})();
