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


  // ── 1. Minimalist Editorial Cover with Smooth Dissolve into Module ──
  (function initCoverStyles() {
    var meta = CFG.meta || {};
    var hasCoverImage = meta.cover_image_url && typeof meta.cover_image_url === 'string';

       var st = document.createElement('style');
    st.id = 'finlit-bridge-cover-styles';
    st.textContent = [
      // Hide legacy decorative noise, orbs, and generic pills entirely
      '.cover .orb, .cover .grain, .cover .vignette, .cover-tag, .cover-pills, .pills { display: none !important; }',

      // Fullscreen responsive hero cover (spans full viewport on desktop and mobile)
      '.cover {',
      '  position: fixed !important;',
      '  top: 0 !important;',
      '  left: 0 !important;',
      '  right: 0 !important;',
      '  bottom: 0 !important;',
      '  width: 100vw !important;',
      '  max-width: none !important;',
      '  height: 100vh !important;',
      '  min-height: 100vh !important;',
      '  margin: 0 !important;',
      '  z-index: 9999 !important;',
      '  overflow-y: auto !important;',
      '  box-sizing: border-box !important;',
      '  border-radius: 0 !important;',
      '  padding: clamp(32px, 8vh, 64px) 24px 48px !important;',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  justify-content: center !important;',
      '  align-items: center !important;',
      '  text-align: center !important;',
      '  opacity: 1 !important;',
      '  transition: opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.4s cubic-bezier(0.16, 1, 0.3, 1) !important;',
      hasCoverImage
        ? '  background: linear-gradient(180deg, rgba(6,16,10,0.80) 0%, rgba(6,16,10,0.92) 60%, rgba(6,16,10,0.98) 100%), url("' +
          meta.cover_image_url +
          '") center/cover no-repeat !important;'
        : '  background: radial-gradient(ellipse 1200px 800px at 50% -10%, rgba(34,197,94,0.15) 0%, transparent 60%), linear-gradient(180deg, #09170e 0%, #061009 100%) !important;',
      '}',

      '.cover.faded-out {',
      '  opacity: 0 !important;',
      '  transform: scale(0.98) !important;',
      '  pointer-events: none !important;',
      '  visibility: hidden !important;',
      '}',

      '.cover-content {',
      '  max-width: 760px !important;',
      '  width: 100% !important;',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  align-items: center !important;',
      '  text-align: center !important;',
      '  gap: 12px !important;',
      '  padding: 0 !important;',
      '}',

      '.cover-headline, .cover-headline-accent {',
      '  font-size: clamp(32px, 5.5vw, 56px) !important;',
      '  line-height: 1.1 !important;',
      '  font-weight: 800 !important;',
      '  letter-spacing: -0.03em !important;',
      '  color: #FFFFFF !important;',
      '  -webkit-text-fill-color: #FFFFFF !important;',
      '  background: none !important;',
      '  margin: 0 !important;',
      '  text-align: center !important;',
      '  display: inline !important;',
      '}',

      '.cover-subline {',
      '  font-size: 16px !important;',
      '  font-weight: 400 !important;',
      '  line-height: 1.55 !important;',
      '  color: rgba(255, 255, 255, 0.72) !important;',
      '  max-width: 520px !important;',
      '  margin: 8px 0 0 0 !important;',
      '  text-align: center !important;',
      '}',

      '.cover-bottom-bar {',
      '  margin-top: 36px !important;',
      '  padding: 0 !important;',
      '  border: none !important;',
      '  display: flex !important;',
      '  justify-content: center !important;',
      '  align-items: center !important;',
      '  width: 100% !important;',
      '}',

      // FinLit Solid Green CTA Button Reset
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
      '  backdrop-filter: none !important;',
      '  -webkit-backdrop-filter: none !important;',
      '  box-shadow: 0 4px 16px rgba(34, 197, 94, 0.35) !important;',
      '  transition: transform 0.15s ease, background-color 0.15s ease, filter 0.15s ease !important;',
      '}',
      '.cta-btn .btn-text, .cta-btn .btn-arrow {',
      '  color: #04240F !important;',
      '  font-weight: 600 !important;',
      '  opacity: 1 !important;',
      '}',
      '.cta-btn:hover, .btn-p:hover, a.cta-btn:hover {',
      '  background: #16A34A !important;',
      '  color: #FFFFFF !important;',
      '  filter: brightness(1.05) !important;',
      '  transform: scale(1.02) !important;',
      '  box-shadow: 0 6px 22px rgba(34, 197, 94, 0.45) !important;',
      '}',
      '.cta-btn:hover .btn-text, .cta-btn:hover .btn-arrow {',
      '  color: #FFFFFF !important;',
      '}',
      '.cta-btn:active, .btn-p:active, a.cta-btn:active {',
      '  transform: scale(0.98) !important;',
      '}'
    ].join('\n');

    // Append to document head or root, and re-ensure it is the last child after DOM parses
    var target = document.head || document.documentElement;
    target.appendChild(st);
    document.addEventListener('DOMContentLoaded', function () {
      if (st.parentNode) {
        st.parentNode.appendChild(st);
      }
    });

    // Mount Section 0 underneath so it is already in place at scroll position 0
    if (!location.hash || location.hash === '#' || location.hash === '#s-cover') {
      location.hash = '#s0';
    }

    // Pure cross-fade: cover dissolves directly into Section 0
    function attachFadeHandler() {
      var cover = document.querySelector('.cover');
      var cta = document.querySelector('.cta-btn');
      if (!cover || !cta) return;

      cta.addEventListener('click', function (e) {
        e.preventDefault();
        cover.classList.add('faded-out');
        setTimeout(function () {
          cover.style.setProperty('display', 'none', 'important');
        }, 400);
      });
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', attachFadeHandler);
    } else {
      attachFadeHandler();
    }
  })();

  // ── 2. Hide Quizzes & Redundant Bars, Transform Terms & Handoff ──
  (function () {
    var st = document.createElement('style');
    st.textContent = [
      // Enforce hidden navigation bars and test assertions
      '#fin-next,#fin-back{display:none!important}',
      '#fin-next, #fin-back, #fin-finish, #fin-bar { display: none !important; }',
      'body.fin-bar-on #fin-bar, body.fin-hide-bar #fin-bar { display: none !important; }',
      'body.fin-bar-on, body.fin-hide-bar { padding-bottom: 0 !important; }',
      'body { padding-bottom: 0 !important; }',

      // Suppress all quiz cards, answers, scores, and retake controls
      '.qz-card, .fl-quiz-results, #fl-retake-quiz, #quiz, .quiz, .fin-quiz, #fin-quiz,',
      '.question-card, .practice-card, #fin-practice, #fin-sim, .mcq-card, .quiz-container,',
      '.quiz-section, [data-quiz], .quiz-box, .knowledge-check, .check-understanding,',
      '.assessment, .quiz-wrap, .mcq-container, .mcq-wrapper, .practice-box { display: none !important; }',

      // Suppress legacy in-module certificates, pads, and practice panels
      '#fl-practice, .fl-practice, #fl-practice-panel, .fl-cert, #fl-cert-1, #fl-cert-checklist,',
      '#fl-cert-locked-area, #fl-cert-unlock-area, .cert-backdrop, .cert-sheet, #certBackdrop, #certSheet,',
      '.fl-end-actions, .apple-reset-container { display: none !important; }',

      // FinLit Solid Green Protégé Handoff CTA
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
    (document.head || document.documentElement).appendChild(st);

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

      // 1. Relabel navigation buttons leading to the final section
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

      // 2. Hide quiz headers on the final section and set clear review title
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

      // 3. Inject the "Continue to Mentor Protégé →" CTA button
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

    // Run cleanups on load and check periodically for dynamic section changes
    window.addEventListener('load', transformQuizAndTerms);
    window.addEventListener('hashchange', function () { setTimeout(transformQuizAndTerms, 50); });
    setInterval(transformQuizAndTerms, 400);

    // Global listener for any remaining finish actions
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('#fin-finish, .fin-protege-btn') : null;
      if (!b) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      sync();
      post('enter-protege');
    }, true);
  })();

  
  // ── 3. Hash Links & Progress Syncing ──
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
