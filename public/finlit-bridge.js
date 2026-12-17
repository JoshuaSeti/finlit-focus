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
  // 1. APPLE EDITORIAL DESIGN & HOME-SCREEN CARD RECTANGLES & PILL BUTTONS
  // ══════════════════════════════════════════════════════════════════════════════
  (function initGlobalAppleStyles() {
    if (!document.getElementById('finlit-google-fonts')) {
      var fontLink = document.createElement('link');
      fontLink.id = 'finlit-google-fonts';
      fontLink.rel = 'stylesheet';
      fontLink.href = 'https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=DM+Mono:wght@500&display=swap';
      document.head.appendChild(fontLink);
    }

    var st = document.createElement('style');
    st.id = 'finlit-apple-design-system';
    st.textContent = [
      '/* ── Base Canvas & Editorial Typography ── */',
      'html, body {',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "DM Sans", system-ui, sans-serif !important;',
      '  background: #F8FAFC !important;',
      '  color: #1E293B !important;',
      '  line-height: 1.72 !important;',
      '  letter-spacing: -0.011em !important;',
      '  -webkit-font-smoothing: antialiased !important;',
      '  -moz-osx-font-smoothing: grayscale !important;',
      '  text-rendering: optimizeLegibility !important;',
      '}',
      '.section {',
      '  max-width: 720px !important;',
      '  margin: 0 auto !important;',
      '  padding: clamp(24px, 5vw, 44px) 24px 64px !important;',
      '}',
      '.section:target {',
      '  display: block !important;',
      '  animation: appleSectionIn 0.45s cubic-bezier(0.16, 1, 0.3, 1) both !important;',
      '}',
      '@keyframes appleSectionIn {',
      '  from { opacity: 0; transform: translateY(12px) scale(0.99); filter: blur(4px); }',
      '  to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }',
      '}',

      '/* ── Headings, Eyebrows & Structural Hierarchy ── */',
      'h1, h2, h3, .sh1, .sh2, .sec-h {',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "DM Sans", system-ui, sans-serif !important;',
      '  font-weight: 700 !important;',
      '  letter-spacing: -0.028em !important;',
      '  color: #0F172A !important;',
      '  line-height: 1.22 !important;',
      '  text-wrap: balance !important;',
      '}',
      'h1 { font-size: clamp(26px, 4vw, 34px) !important; margin: 28px 0 12px !important; }',
      'h2, .sh2 { font-size: clamp(21px, 3.2vw, 26px) !important; margin: 38px 0 12px !important; }',
      'h3 { font-size: clamp(17px, 2.4vw, 20px) !important; margin: 28px 0 10px !important; }',
      'p {',
      '  margin-bottom: 18px !important;',
      '  font-size: 15.5px !important;',
      '  color: #334155 !important;',
      '  text-wrap: pretty !important;',
      '}',
      '.slead {',
      '  font-size: clamp(16px, 2.2vw, 17.5px) !important;',
      '  line-height: 1.65 !important;',
      '  color: #475569 !important;',
      '  font-weight: 450 !important;',
      '  margin-bottom: 24px !important;',
      '  letter-spacing: -0.01em !important;',
      '  text-wrap: pretty !important;',
      '}',

      '/* ── Frosted Micro-Pills (Matches Home Screen Status Tags) ── */',
      '.sec-timer, .kicker, .cover-tag, .finlit-cover-tag, .pill, .badge {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  gap: 6px !important;',
      '  font-size: 11px !important;',
      '  font-weight: 700 !important;',
      '  letter-spacing: 0.06em !important;',
      '  text-transform: uppercase !important;',
      '  color: #15803D !important;',
      '  background: rgba(220, 252, 231, 0.85) !important;',
      '  border: 1px solid #BBF7D0 !important;',
      '  border-radius: 9999px !important;',
      '  backdrop-filter: blur(8px) !important;',
      '  padding: 3px 11px !important;',
      '  margin-bottom: 12px !important;',
      '  width: fit-content !important;',
      '}',

      '/* ── Lists & Tabular Numerics ── */',
      'ul, ol {',
      '  padding-left: 20px !important;',
      '  margin: 16px 0 20px 0 !important;',
      '  color: #334155 !important;',
      '  line-height: 1.68 !important;',
      '}',
      'li { margin-bottom: 8px !important; }',
      'li strong, li b { color: #0F172A !important; }',
      'table, .table, .cc-num, .calc-row, [data-num] {',
      '  font-variant-numeric: tabular-nums !important;',
      '  font-feature-settings: "tnum" 1 !important;',
      '}',

      '/* ── HOME-SCREEN RECTANGLES (rounded-3xl Curves, Crisp White Card, 4-Sided Subtle Borders) ── */',
      '.box {',
      '  border-radius: 22px !important;',
      '  padding: 22px 24px !important;',
      '  margin: 24px 0 !important;',
      '  font-size: 14.5px !important;',
      '  line-height: 1.68 !important;',
      '  background: #FFFFFF !important;',
      '  border: 1px solid #E2E8F0 !important;',
      '  box-shadow: 0 4px 20px -4px rgba(0, 0, 0, 0.04), 0 2px 6px -2px rgba(0, 0, 0, 0.02) !important;',
      '  transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.22s ease !important;',
      '}',
      '.box:hover {',
      '  transform: translateY(-2px) !important;',
      '  box-shadow: 0 12px 28px -6px rgba(0, 0, 0, 0.07) !important;',
      '}',
      '.box b, .box strong.box-t {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  gap: 6px !important;',
      '  font-size: 11px !important;',
      '  font-weight: 700 !important;',
      '  letter-spacing: 0.06em !important;',
      '  text-transform: uppercase !important;',
      '  border-radius: 9999px !important;',
      '  padding: 3px 10px !important;',
      '  margin-bottom: 10px !important;',
      '}',

      '/* 1. Botanical Emerald (Core Principles, Best Practices) */',
      '.box.bg, .box-g, .box.green, .box-green {',
      '  border: 1px solid #BBF7D0 !important;',
      '  border-left: 1px solid #BBF7D0 !important;',
      '  color: #14532D !important;',
      '}',
      '.box.bg b, .box-g b, .box.green b, .box-green b {',
      '  background: #DCFCE7 !important;',
      '  color: #15803D !important;',
      '  border: 1px solid #BBF7D0 !important;',
      '}',

      '/* 2. Zambian Copper & Warm Ochre (Golden Rules, Market Realities) */',
      '.box.by, .box-y, .box.bgol, .box-gold, .box.gold, .box.amber {',
      '  border: 1px solid #FDE68A !important;',
      '  border-left: 1px solid #FDE68A !important;',
      '  color: #78350F !important;',
      '}',
      '.box.by b, .box-y b, .box.bgol b, .box-gold b, .box.gold b, .box.amber b {',
      '  background: #FEF3C7 !important;',
      '  color: #B45309 !important;',
      '  border: 1px solid #FDE68A !important;',
      '}',

      '/* 3. Lake Cerulean & Cobalt (Banking Systems, Deductions, Formal Concepts) */',
      '.box.bb, .box-b, .box.blue, .box-blue, .box.info {',
      '  border: 1px solid #BFDBFE !important;',
      '  border-left: 1px solid #BFDBFE !important;',
      '  color: #1E3A8A !important;',
      '}',
      '.box.bb b, .box-b b, .box.blue b, .box-blue b, .box.info b {',
      '  background: #DBEAFE !important;',
      '  color: #1D4ED8 !important;',
      '  border: 1px solid #BFDBFE !important;',
      '}',

      '/* 4. Coral Crimson & Sunset Rose (Risks, Kaloba, Scams) */',
      '.box.br, .box-r, .box.red, .box-red, .box.warn, .box.danger {',
      '  border: 1px solid #FECACA !important;',
      '  border-left: 1px solid #FECACA !important;',
      '  color: #991B1B !important;',
      '}',
      '.box.br b, .box-r b, .box.red b, .box-red b, .box.warn b, .box.danger b {',
      '  background: #FEE2E2 !important;',
      '  color: #DC2626 !important;',
      '  border: 1px solid #FECACA !important;',
      '}',

      '/* 5. Royal Amethyst & Violet (Compound Growth, Investments) */',
      '.box.purple, .box-purple, .box.future, .box.bp {',
      '  border: 1px solid #E9D5FF !important;',
      '  border-left: 1px solid #E9D5FF !important;',
      '  color: #581C87 !important;',
      '}',
      '.box.purple b, .box-purple b, .box.future b, .box.bp b {',
      '  background: #F3E8FF !important;',
      '  color: #7E22CE !important;',
      '  border: 1px solid #E9D5FF !important;',
      '}',

      '/* 6. Teal Cypress & Jade (Side Hustles, Invoicing, Cashflow) */',
      '.box.teal, .box-teal, .box.cyan {',
      '  border: 1px solid #99F6E4 !important;',
      '  border-left: 1px solid #99F6E4 !important;',
      '  color: #115E59 !important;',
      '}',
      '.box.teal b, .box-teal b, .box.cyan b {',
      '  background: #CCFBF1 !important;',
      '  color: #0F766E !important;',
      '  border: 1px solid #99F6E4 !important;',
      '}',

      '/* 7. Warm Tangerine & Terracotta (Taxes, PAYE, Statutory Deductions) */',
      '.box.orange, .box-orange {',
      '  border: 1px solid #FED7AA !important;',
      '  border-left: 1px solid #FED7AA !important;',
      '  color: #7C2D12 !important;',
      '}',
      '.box.orange b, .box-orange b {',
      '  background: #FFEDD5 !important;',
      '  color: #C2410C !important;',
      '  border: 1px solid #FED7AA !important;',
      '}',

      '/* 8. Neutral Graphite Slate (Foundations & Reflection) */',
      '.box.ink, .box.black, .cl-box, .fl-mind-reflect-box, .box:not(.green):not(.bg):not(.box-g):not(.gold):not(.by):not(.box-y):not(.blue):not(.bb):not(.box-b):not(.red):not(.br):not(.box-r):not(.purple):not(.warn):not(.teal):not(.orange) {',
      '  border: 1px solid #E2E8F0 !important;',
      '  border-left: 1px solid #E2E8F0 !important;',
      '  color: #334155 !important;',
      '}',
      '.box.ink b, .box.black b, .cl-box b, .fl-mind-reflect-box b {',
      '  background: #F1F5F9 !important;',
      '  color: #475569 !important;',
      '  border: 1px solid #E2E8F0 !important;',
      '}',

      '/* ── Concept Cards (22px Rounded Cards, Hover Lift) ── */',
      '.cc {',
      '  background: #FFFFFF !important;',
      '  border: 1px solid #E2E8F0 !important;',
      '  border-radius: 22px !important;',
      '  padding: 22px 24px !important;',
      '  margin-bottom: 16px !important;',
      '  box-shadow: 0 4px 20px -4px rgba(0, 0, 0, 0.04), 0 2px 6px -2px rgba(0, 0, 0, 0.02) !important;',
      '  position: relative !important;',
      '  transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.22s ease !important;',
      '}',
      '.cc:hover {',
      '  transform: translateY(-2px) !important;',
      '  box-shadow: 0 12px 28px -6px rgba(0, 0, 0, 0.07) !important;',
      '}',
      '.cc::before {',
      '  display: none !important;',
      '  content: none !important;',
      '  width: 0 !important;',
      '  height: 0 !important;',
      '}',
      '.cc-num, .cc-ic {',
      '  width: 32px !important;',
      '  height: 32px !important;',
      '  border-radius: 12px !important;',
      '  background: #F1F5F9 !important;',
      '  color: #0F172A !important;',
      '  font-weight: 700 !important;',
      '  font-size: 13px !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  margin-bottom: 10px !important;',
      '}',
      '.cc-t {',
      '  font-size: 15px !important;',
      '  font-weight: 700 !important;',
      '  color: #0F172A !important;',
      '  margin-bottom: 6px !important;',
      '}',
      '.cc-b {',
      '  font-size: 14px !important;',
      '  line-height: 1.65 !important;',
      '  color: #475569 !important;',
      '}',

      '/* ── Real-Life Stories (Clean Editorial Card, 24px Rounded Curves) ── */',
      '.story {',
      '  background: #FFFFFF !important;',
      '  border: 1px solid #E2E8F0 !important;',
      '  border-left: 1px solid #E2E8F0 !important;',
      '  border-radius: 24px !important;',
      '  overflow: hidden !important;',
      '  padding: 0 !important;',
      '  margin: 28px 0 !important;',
      '  box-shadow: 0 4px 20px -4px rgba(0, 0, 0, 0.04), 0 2px 6px -2px rgba(0, 0, 0, 0.02) !important;',
      '}',
      '.story-hdr {',
      '  background: #F8FAFC !important;',
      '  border-bottom: 1px solid #F1F5F9 !important;',
      '  padding: 16px 22px !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  gap: 12px !important;',
      '}',
      '.story-av {',
      '  width: 42px !important;',
      '  height: 42px !important;',
      '  border-radius: 12px !important;',
      '  background: #DCFCE7 !important;',
      '  border: 1px solid #BBF7D0 !important;',
      '  color: #15803D !important;',
      '  font-weight: 700 !important;',
      '  font-size: 16px !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  flex-shrink: 0 !important;',
      '}',
      '.story-nm {',
      '  font-size: 14.5px !important;',
      '  font-weight: 700 !important;',
      '  color: #0F172A !important;',
      '}',
      '.story-tg {',
      '  font-size: 11px !important;',
      '  font-weight: 700 !important;',
      '  letter-spacing: 0.05em !important;',
      '  text-transform: uppercase !important;',
      '  color: #16A34A !important;',
      '  background: #F0FDF4 !important;',
      '  border: 1px solid #DCFCE7 !important;',
      '  border-radius: 9999px !important;',
      '  padding: 2px 10px !important;',
      '  display: inline-block !important;',
      '  margin-top: 2px !important;',
      '}',
      '.story-body {',
      '  padding: 20px 22px !important;',
      '  color: #334155 !important;',
      '  font-size: 15px !important;',
      '  line-height: 1.7 !important;',
      '}',

      '/* ── Key Terms & Glossary Cards (22px Rounded Cards) ── */',
      '.terms, .gloss-grid {',
      '  display: grid !important;',
      '  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)) !important;',
      '  gap: 16px !important;',
      '  margin: 24px 0 !important;',
      '}',
      '.term, .term-card {',
      '  background: #FFFFFF !important;',
      '  border: 1px solid #E2E8F0 !important;',
      '  border-radius: 22px !important;',
      '  padding: 20px 22px !important;',
      '  box-shadow: 0 4px 20px -4px rgba(0, 0, 0, 0.04), 0 2px 6px -2px rgba(0, 0, 0, 0.02) !important;',
      '}',
      '/* Light tinted backgrounds, cycling through 6 colours */',
      '.term:nth-child(6n+1), .term-card:nth-child(6n+1) {',
      '  background: #F0FDF4 !important;',
      '  border-color: #BBF7D0 !important;',
      '}',
      '.term:nth-child(6n+2), .term-card:nth-child(6n+2) {',
      '  background: #EFF6FF !important;',
      '  border-color: #BFDBFE !important;',
      '}',
      '.term:nth-child(6n+3), .term-card:nth-child(6n+3) {',
      '  background: #FFFBEB !important;',
      '  border-color: #FDE68A !important;',
      '}',
      '.term:nth-child(6n+4), .term-card:nth-child(6n+4) {',
      '  background: #FAF5FF !important;',
      '  border-color: #E9D5FF !important;',
      '}',
      '.term:nth-child(6n+5), .term-card:nth-child(6n+5) {',
      '  background: #FFF1F2 !important;',
      '  border-color: #FECDD3 !important;',
      '}',
      '.term:nth-child(6n+6), .term-card:nth-child(6n+6) {',
      '  background: #F0FDFA !important;',
      '  border-color: #99F6E4 !important;',
      '}',
      '.term-hdr {',
      '  background: transparent !important;',
      '  padding: 0 !important;',
      '  margin-bottom: 8px !important;',
      '  display: flex !important;',
      '  align-items: baseline !important;',
      '  gap: 8px !important;',
      '  border: none !important;',
      '}',
      '.term b, .term-card dt, .term-name, .term-word {',
      '  font-size: 16px !important;',
      '  font-weight: 700 !important;',
      '  color: #0F172A !important;',
      '  margin: 0 !important;',
      '}',
      '.term-phonetic {',
      '  font-size: 11px !important;',
      '  color: #64748B !important;',
      '  background: #F1F5F9 !important;',
      '  border-radius: 9999px !important;',
      '  padding: 2px 8px !important;',
      '}',
      '.term-def, .term-d, dd {',
      '  font-size: 14px !important;',
      '  line-height: 1.65 !important;',
      '  color: #334155 !important;',
      '  margin: 0 !important;',
      '}',
      '.term-zambia {',
      '  background: rgba(255, 255, 255, 0.75) !important;',
      '  border: 1px solid rgba(22, 163, 74, 0.22) !important;',
      '  border-radius: 14px !important;',
      '  padding: 12px 14px !important;',
      '  margin-top: 12px !important;',
      '  font-size: 13px !important;',
      '  color: #14532D !important;',
      '  line-height: 1.55 !important;',
      '}',
      '/* Hide the trailing disclaimer while the cover screen is active */',
      '.cover:not(.faded-out) ~ div:last-child {',
      '  display: none !important;',
      '}',

      '/* ── Minimalist Apple Opening Cover ── */',
      '.cover .orb, .cover .grain, .cover .vignette, .cover-pills, .pills { display: none !important; }',
      '.cover {',
      '  position: fixed !important;',
      '  top: 0 !important; left: 0 !important; right: 0 !important; bottom: 0 !important;',
      '  width: 100vw !important; max-width: none !important;',
      '  height: 100vh !important; min-height: 100vh !important;',
      '  margin: 0 !important; z-index: 9999 !important;',
      '  overflow-y: auto !important;',
      '  box-sizing: border-box !important;',
      '  background: #F8FAFC radial-gradient(ellipse 900px 500px at 50% -60px, rgba(34,197,94,0.06), transparent 70%) !important;',
      '  display: flex !important; flex-direction: column !important;',
      '  align-items: center !important; justify-content: center !important;',
      '  padding: clamp(24px, 4vh, 48px) 20px !important;',
      '  opacity: 1 !important; transform: scale(1) translateY(0) !important; filter: blur(0) !important;',
      '  transition: opacity 0.45s cubic-bezier(0.16, 1, 0.3, 1), transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), filter 0.45s cubic-bezier(0.16, 1, 0.3, 1) !important;',
      '}',
      '.cover.faded-out {',
      '  opacity: 0 !important;',
      '  transform: scale(0.96) translateY(-8px) !important;',
      '  filter: blur(8px) !important;',
      '  pointer-events: none !important;',
      '}',
      '.finlit-cover-shell {',
      '  max-width: 740px !important;',
      '  width: 100% !important;',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  align-items: stretch !important;',
      '  margin: auto 0 !important;',
      '}',
      '.finlit-cover-header {',
      '  display: flex !important;',
      '  align-items: flex-start !important;',
      '  justify-content: space-between !important;',
      '  gap: 20px !important;',
      '  margin-bottom: 20px !important;',
      '  width: 100% !important;',
      '  text-align: left !important;',
      '}',
      '.finlit-cover-titles {',
      '  flex: 1 !important;',
      '  min-width: 0 !important;',
      '}',
      '.finlit-cover-tag {',
      '  display: inline-block !important;',
      '  font-size: 11px !important;',
      '  font-weight: 700 !important;',
      '  letter-spacing: 0.08em !important;',
      '  text-transform: uppercase !important;',
      '  color: #16A34A !important;',
      '  margin-bottom: 6px !important;',
      '}',
      '.finlit-cover-h1 {',
      '  font-size: clamp(24px, 4.5vw, 36px) !important;',
      '  line-height: 1.18 !important;',
      '  font-weight: 800 !important;',
      '  letter-spacing: -0.03em !important;',
      '  color: #0F172A !important;',
      '  margin: 0 !important;',
      '}',
      '.finlit-cover-sub {',
      '  font-size: 14.5px !important;',
      '  line-height: 1.5 !important;',
      '  color: #64748B !important;',
      '  font-weight: 500 !important;',
      '  margin-top: 6px !important;',
      '}',
      '.finlit-cover-thumb-card {',
      '  width: 72px !important;',
      '  height: 72px !important;',
      '  border-radius: 16px !important;',
      '  overflow: hidden !important;',
      '  flex-shrink: 0 !important;',
      '  box-shadow: 0 4px 16px rgba(0,0,0,0.06), 0 0 0 1px rgba(0,0,0,0.08) !important;',
      '  background: #FFFFFF !important;',
      '}',
      '.finlit-cover-thumb-img {',
      '  width: 100% !important;',
      '  height: 100% !important;',
      '  object-fit: cover !important;',
      '  display: block !important;',
      '}',
      '.finlit-cover-video-frame {',
      '  width: 100% !important;',
      '  position: relative !important;',
      '  padding-bottom: 56.25% !important;',
      '  height: 0 !important;',
      '  border-radius: 20px !important;',
      '  overflow: hidden !important;',
      '  background: #000000 !important;',
      '  box-shadow: 0 16px 40px -12px rgba(0, 0, 0, 0.16), 0 0 0 1px rgba(0, 0, 0, 0.06) !important;',
      '  margin: 0 0 14px 0 !important;',
      '}',
      '.finlit-cover-video-frame iframe {',
      '  position: absolute !important;',
      '  top: 0 !important; left: 0 !important;',
      '  width: 100% !important; height: 100% !important;',
      '  border: none !important;',
      '}',
      '.finlit-cover-note {',
      '  display: flex !important;',
      '  align-items: flex-start !important;',
      '  gap: 10px !important;',
      '  background: #FFFFFF !important;',
      '  border: 1px solid #E2E8F0 !important;',
      '  border-radius: 16px !important;',
      '  padding: 13px 18px !important;',
      '  font-size: 12.5px !important;',
      '  line-height: 1.5 !important;',
      '  color: #475569 !important;',
      '  margin-bottom: 24px !important;',
      '  text-align: left !important;',
      '  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.02) !important;',
      '}',
      '.finlit-cover-note-icon {',
      '  font-size: 14px !important;',
      '  flex-shrink: 0 !important;',
      '  margin-top: 1px !important;',
      '}',
      '.finlit-cover-note-text strong {',
      '  color: #1E293B !important;',
      '  font-weight: 600 !important;',
      '}',
      '.finlit-cover-cta {',
      '  display: flex !important;',
      '  justify-content: center !important;',
      '  width: 100% !important;',
      '}',

      '/* ── SIGNATURE APPLE PILL BUTTONS (Tactile Spring Physics, Specular Highlight) ── */',
      '.cta-btn::before, .cta-btn::after, .btn::before, .btn::after { display: none !important; content: none !important; }',
      '.cta-btn, .btn-p, a.cta-btn {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  gap: 8px !important;',
      '  background: #16A34A !important;',
      '  color: #FFFFFF !important;',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "DM Sans", system-ui, sans-serif !important;',
      '  font-weight: 600 !important;',
      '  font-size: 15px !important;',
      '  letter-spacing: -0.01em !important;',
      '  border-radius: 9999px !important;',
      '  padding: 13px 34px !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.3) !important;',
      '  cursor: pointer !important;',
      '  text-decoration: none !important;',
      '  touch-action: manipulation !important;',
      '  -webkit-tap-highlight-color: transparent !important;',
      '  box-shadow: 0 4px 18px rgba(22, 163, 74, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.45) !important;',
      '  transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.18s ease, background-color 0.18s ease !important;',
      '}',
      '.cta-btn:hover, .btn-p:hover, a.cta-btn:hover {',
      '  background: #15803D !important;',
      '  color: #FFFFFF !important;',
      '  transform: translateY(-1px) !important;',
      '  box-shadow: 0 6px 24px rgba(22, 163, 74, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.5) !important;',
      '}',
      '.cta-btn:active, .btn-p:active, a.cta-btn:active {',
      '  transform: scale(0.96) !important;',
      '  box-shadow: 0 2px 10px rgba(22, 163, 74, 0.25), inset 0 1px 0 rgba(0, 0, 0, 0.15) !important;',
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
      '  touch-action: manipulation !important;',
      '  -webkit-tap-highlight-color: transparent !important;',
      '  transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.18s ease !important;',
      '}',
      '.btn-s:hover { background: #F8FAFC !important; color: #0F172A !important; border-color: #CBD5E1 !important; }',
      '.btn-s:active { transform: scale(0.96) !important; }',

      '/* ── Suppress Legacy MCQ Quizzes & Obsolete Panels ── */',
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

      '/* ── Apple Protégé Handoff Button (Pill Geometry with Spring Press) ── */',
      '.fin-protege-btn {',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  gap: 8px !important;',
      '  background: #16A34A !important;',
      '  color: #FFFFFF !important;',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "DM Sans", system-ui, sans-serif !important;',
      '  font-weight: 600 !important;',
      '  font-size: 15px !important;',
      '  letter-spacing: -0.01em !important;',
      '  border-radius: 9999px !important;',
      '  padding: 13px 34px !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.3) !important;',
      '  cursor: pointer !important;',
      '  text-decoration: none !important;',
      '  touch-action: manipulation !important;',
      '  -webkit-tap-highlight-color: transparent !important;',
      '  box-shadow: 0 4px 18px rgba(22, 163, 74, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.45) !important;',
      '  transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.18s ease, background-color 0.18s ease !important;',
      '  margin: 32px auto 20px auto !important;',
      '}',
      '.fin-protege-btn:hover {',
      '  background: #15803D !important;',
      '  color: #FFFFFF !important;',
      '  transform: translateY(-1px) !important;',
      '  box-shadow: 0 6px 24px rgba(22, 163, 74, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.5) !important;',
      '}',
      '.fin-protege-btn:active {',
      '  transform: scale(0.96) !important;',
      '  box-shadow: 0 2px 10px rgba(22, 163, 74, 0.25), inset 0 1px 0 rgba(0, 0, 0, 0.15) !important;',
      '}'
    ].join('\n');

    var target = document.head || document.documentElement;
    target.appendChild(st);
    document.addEventListener('DOMContentLoaded', function () {
      if (st.parentNode) st.parentNode.appendChild(st);
    });

        // Validate initial URL hash against real elements in this document.
    // If the hash is '#completed', empty, or points to a non-existent element, clear it
    // so the cover opens properly instead of hiding all sections.
    var rawHash = location.hash || '';
    var hasValidTarget = rawHash && rawHash !== '#' && rawHash !== '#s-cover' && rawHash !== '#cover' && rawHash !== '#completed' && Boolean(document.querySelector(rawHash));

    if (rawHash && !hasValidTarget) {
      try {
        history.replaceState(null, '', location.pathname + location.search);
      } catch (e) {
        location.hash = '';
      }
    }

    if (hasValidTarget && rawHash !== '#s0') {
      var c = document.querySelector('.cover');
      if (c) c.style.setProperty('display', 'none', 'important');
    }
  })();

  // ══════════════════════════════════════════════════════════════════════════════
  // 2. MINIMALIST APPLE COVER & OPENING VIDEO BRIEFING
  // ══════════════════════════════════════════════════════════════════════════════
  (function initMinimalistCoverAndVideo() {
    function setupCover() {
      var cover = document.querySelector('.cover');
      if (!cover || cover.dataset.finlitConfigured) return;
      cover.dataset.finlitConfigured = 'true';

      var meta = CFG.meta || {};
      var tagEl = cover.querySelector('.cover-tag');
      var tagText = tagEl ? tagEl.textContent.trim() : (meta.category || '');

      var headlineEl = cover.querySelector('.cover-headline');
      var headlineAccentEl = cover.querySelector('.cover-headline-accent');
      var sublineEl = cover.querySelector('.cover-subline');

      var titleText = meta.title || '';
      if (!titleText && headlineEl) {
        titleText = headlineEl.textContent.trim() + (headlineAccentEl ? ' ' + headlineAccentEl.textContent.trim() : '');
      }
      var subText = meta.description || (sublineEl ? sublineEl.textContent.trim() : '');
      var coverImageUrl = meta.cover_image_url || '';

      // Locate YouTube opening video (originally inside #s0 or module body)
      var iframe = document.querySelector('iframe[src*="youtube.com"], iframe[src*="youtu.be"]');
      var oldVideoSlot = null;
      if (iframe) {
        oldVideoSlot = iframe.closest('div[style*="margin:0 0 24px"], div[style*="margin: 0 0 24px"]') ||
                       iframe.closest('div[style*="border-radius"]') ||
                       iframe.parentElement;
      }

      cover.innerHTML = '';

      var shell = document.createElement('div');
      shell.className = 'finlit-cover-shell';

      // 1. Header with title & corner artwork thumbnail
      var header = document.createElement('div');
      header.className = 'finlit-cover-header';

      var titles = document.createElement('div');
      titles.className = 'finlit-cover-titles';

      if (tagText) {
        var tagSpan = document.createElement('div');
        tagSpan.className = 'finlit-cover-tag';
        tagSpan.textContent = tagText;
        titles.appendChild(tagSpan);
      }

      var h1 = document.createElement('h1');
      h1.className = 'finlit-cover-h1';
      h1.textContent = titleText || 'Module Overview';
      titles.appendChild(h1);

      if (subText) {
        var sub = document.createElement('div');
        sub.className = 'finlit-cover-sub';
        sub.textContent = subText;
        titles.appendChild(sub);
      }
      header.appendChild(titles);

      // Artwork thumbnail in corner (no stretching, crisp aspect ratio)
      if (coverImageUrl) {
        var thumbCard = document.createElement('div');
        thumbCard.className = 'finlit-cover-thumb-card';
        var img = document.createElement('img');
        img.className = 'finlit-cover-thumb-img';
        img.src = coverImageUrl;
        img.alt = titleText || 'Module artwork';
        thumbCard.appendChild(img);
        header.appendChild(thumbCard);
      }
      shell.appendChild(header);

      // 2. Centerpiece — The Video Player
      if (iframe) {
        var videoFrame = document.createElement('div');
        videoFrame.className = 'finlit-cover-video-frame';
        videoFrame.appendChild(iframe);
        shell.appendChild(videoFrame);

        // Remove old video slot from #s0 so Section 0 is clean
        if (oldVideoSlot && oldVideoSlot.parentNode) {
          oldVideoSlot.remove();
        }

        // Overview Note
        var note = document.createElement('div');
        note.className = 'finlit-cover-note';
        note.innerHTML = [
          '<span class="finlit-cover-note-icon">📌</span>',
          '<div class="finlit-cover-note-text">',
          '  <strong>Overview only:</strong> This video provides an introductory briefing. The interactive module reading is your primary learning guide.',
          '</div>'
        ].join('');
        shell.appendChild(note);
      }

       // 3. CTA Action Button with exact section restoration
      var ctaWrap = document.createElement('div');
      ctaWrap.className = 'finlit-cover-cta';
      var ctaBtn = document.createElement('a');

      var rawProgress = null;
      try { rawProgress = localStorage.getItem(key()); } catch (e) {}
      var savedP = rawProgress ? JSON.parse(rawProgress) : null;
      var isComplete = Boolean(savedP && (savedP.complete || savedP.completed));

      // Resolve candidate section; ensure leading hash
      var rawSection = savedP && savedP.lastSection;
      var candidate = rawSection ? (rawSection.charAt(0) === '#' ? rawSection : '#' + rawSection) : '#s0';
      var isValidTarget = candidate && candidate !== '#cover' && candidate !== '#completed' && Boolean(document.querySelector(candidate));

      // If finished or target invalid, default to section 0 (#s0)
      var targetHash = (!isComplete && isValidTarget) ? candidate : '#s0';
      var hasPriorProgress = Boolean(savedP && (isComplete || (savedP.done && Object.keys(savedP.done).length > 0)));

      ctaBtn.href = targetHash;
      ctaBtn.className = 'cta-btn';
      var ctaLabel = isComplete ? 'Review Module' : (hasPriorProgress && targetHash !== '#s0' ? 'Resume Lesson' : 'Begin Module');
      ctaBtn.innerHTML = '<span>' + ctaLabel + '</span><span class="btn-arrow">→</span>';
      ctaWrap.appendChild(ctaBtn);
      shell.appendChild(ctaWrap);

      // 4. Smooth transition into the restored section
      ctaBtn.addEventListener('click', function (e) {
        e.preventDefault();
        cover.classList.add('faded-out');
        location.hash = targetHash;
        setTimeout(function () {
          cover.style.setProperty('display', 'none', 'important');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 450);
      });


      
      cover.appendChild(shell);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', setupCover);
    } else {
      setupCover();
    }
    window.addEventListener('load', setupCover);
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

    // Auto-detect sections from DOM or fallback
    function resolveSections() {
      var c = window.FINLIT_MODULE || {};
      if (Array.isArray(c.sections) && c.sections.length) return c.sections;
      var secEls = document.querySelectorAll('.section[id], section[id]');
      if (secEls.length) {
        var ids = [];
        secEls.forEach(function (el) {
          if (el.id && el.id !== 'cover' && el.id !== 'completed') ids.push(el.id);
        });
        if (ids.length) return ids;
      }
      return ['s0', 's1', 's2', 's3', 's4'];
    }

    window.addEventListener('hashchange', function () {
      var h = location.hash;
      if (h && h !== '#cover' && h !== '#completed' && document.querySelector(h)) {
        var raw = null; try { raw = localStorage.getItem(key()); } catch (e) {}
        var p = raw ? JSON.parse(raw) : {};
        p.lastSection = h;
        
        // Track visited sections accurately based on position
        var secId = h.replace(/^#/, '');
        p.visited = p.visited || {};
        p.done = p.done || {};
        var allSections = resolveSections();
        var currentIdx = allSections.indexOf(secId);
        
        if (currentIdx >= 0) {
          for (var i = 0; i <= currentIdx; i++) {
            p.visited[allSections[i]] = true;
          }
        } else {
          p.visited[secId] = true;
        }

        try { localStorage.setItem(key(), JSON.stringify(p)); } catch (e) {}
        setTimeout(sync, 100);
      }
    });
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
  function key() { var c = window.FINLIT_MODULE || {}; return 'finlit-progress-' + (c.moduleId || CFG.slug); }
  function sync() {
    var raw = null; try { raw = localStorage.getItem(key()); } catch (e) {}
    if (!raw) return;
    var p = null; try { p = JSON.parse(raw); } catch (e) { return; }
    
    // Resolve dynamic sections so sections_total is always accurate
    var secEls = document.querySelectorAll('.section[id], section[id]');
    var secList = [];
    secEls.forEach(function (el) {
      if (el.id && el.id !== 'cover' && el.id !== 'completed') secList.push(el.id);
    });
    if (!secList.length) secList = ['s0', 's1', 's2', 's3', 's4'];

    post('progress', { progress: p, sections: secList });
  }
  setInterval(sync, 2000);

      window.addEventListener('pagehide', sync);
  window.addEventListener('beforeunload', sync);

  // ══════════════════════════════════════════════════════════════════════════════
  // Select-to-ask: highlight anything in the lesson and a small "Ask Fin" pill appears beside it.
  // ══════════════════════════════════════════════════════════════════════════════
  (function initAskFin() {
    var btn = null, timer = null, lastText = '';
    var touch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

    function build() {
      if (btn) return btn;
      btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-finlit-ask', '1');
      btn.textContent = 'Ask Fin';
      btn.style.cssText = [
        'position:fixed', 'z-index:2147483000', 'display:none', 'align-items:center', 'gap:6px',
        'padding:9px 15px', 'border:0', 'border-radius:999px', 'cursor:pointer',
        'background:rgba(24,26,25,.94)', 'color:#fff', 'font:600 14px/1 "DM Sans",-apple-system,system-ui,sans-serif',
        'letter-spacing:-.01em', 'box-shadow:0 8px 24px -6px rgba(0,0,0,.4)', '-webkit-backdrop-filter:blur(12px)', 'backdrop-filter:blur(12px)',
        '-webkit-tap-highlight-color:transparent', 'user-select:none', '-webkit-user-select:none'
      ].join(';');
      // Keep the highlighted text selected while the pill is pressed.
      btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      btn.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (lastText) post('ask-fin', { text: lastText });
        var s = window.getSelection && window.getSelection();
        if (s && s.removeAllRanges) s.removeAllRanges();
        hide();
      });
      document.body.appendChild(btn);
      return btn;
    }

    function hide() { if (btn) btn.style.display = 'none'; lastText = ''; }

    function update() {
      var sel = window.getSelection && window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return hide();
      var text = String(sel.toString()).replace(/\s+/g, ' ').trim();
      if (text.length < 3 || text.length > 400) return hide();
      var node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
      if (node && node.closest && node.closest('input,textarea,select,[contenteditable="true"],[data-finlit-ask]')) return hide();

      var r = sel.getRangeAt(0).getBoundingClientRect();
      if (!r || (!r.width && !r.height)) return hide();

      lastText = text;
      var b = build();
      b.style.display = 'inline-flex';
      var w = b.offsetWidth || 90, h = b.offsetHeight || 34;
      var vw = window.innerWidth, vh = window.innerHeight;
      var left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), vw - w - 8);
      // Phones show their own copy menu above a selection, so sit below it there.
      var top = touch ? r.bottom + 12 : r.top - h - 10;
      if (top < 8) top = r.bottom + 12;
      if (top > vh - h - 8) top = Math.max(8, r.top - h - 10);
      b.style.left = left + 'px';
      b.style.top = top + 'px';
    }

    function schedule() { clearTimeout(timer); timer = setTimeout(update, touch ? 250 : 120); }
    document.addEventListener('selectionchange', schedule);
    window.addEventListener('scroll', function () { if (lastText) schedule(); }, true);
    window.addEventListener('resize', schedule);
  })();
})();
