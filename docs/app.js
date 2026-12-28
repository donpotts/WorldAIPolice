(() => {
  const CART_KEY = 'wap-swag-preview-cart-v1';
  const THEME_KEY = 'wap-swag-theme';
  const state = {
    catalog: null,
    cart: loadCart(),
    selections: {},
    custom: {
      frontGraphic: 'lease-revoked',
      backGraphic: 'back-emblem',
      colorId: 'midnight-black',
      size: 'L',
      wagCode: false
    },
    selectedShipping: 'standard',
    selectedProvider: 'stripe'
  };

  function loadCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
  }

  function roundMoney(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  }

  function money(n) {
    return `$${Number(n || 0).toFixed(2)}`;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('wapToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  function teeGraphicSvg(graphic, color) {
    const isLight = Boolean(color?.light);
    const ink = isLight ? '#0f172a' : '#f8fafc';
    const subInk = isLight ? '#1e293b' : '#e2e8f0';
    const cyan = isLight ? '#0369a1' : '#38bdf8';
    const muted = isLight ? '#475569' : '#94a3b8';

    if (graphic === 'none') return '';
    if (graphic === 'back-emblem') return renderBackLogoSvg(color);
    if (graphic === 'avatar-badge') {
      return `
        <image href="./assets/wap-avatar.png" x="117" y="76" width="86" height="86" clip-path="inset(0 round 16px)" />
        <text x="160" y="182" text-anchor="middle" fill="${subInk}" font-size="11.5" font-weight="800" letter-spacing="1.2">WORLD AI POLICE</text>
        <text x="160" y="196" text-anchor="middle" fill="${cyan}" font-size="7.6" font-weight="700" letter-spacing="1.0">ENFORCEMENT DIVISION</text>
      `;
    }
    if (graphic === 'zero-trust') {
      return `
        <rect x="96" y="84" width="128" height="106" rx="11" fill="rgba(14,165,233,0.12)" stroke="${cyan}" stroke-width="2.2" />
        <text x="160" y="118" text-anchor="middle" fill="${ink}" font-size="16" font-weight="900" letter-spacing="0.8">NEVER</text>
        <text x="160" y="138" text-anchor="middle" fill="${ink}" font-size="16" font-weight="900" letter-spacing="0.8">TRUST.</text>
        <text x="160" y="160" text-anchor="middle" fill="${cyan}" font-size="10.5" font-weight="800" letter-spacing="0.9">ALWAYS VERIFY</text>
        <line x1="118" y1="173" x2="202" y2="173" stroke="#f59e0b" stroke-width="2.2" />
      `;
    }
    if (graphic === 'lease-revoked') {
      return `
        <rect x="94" y="76" width="132" height="134" rx="8" fill="rgba(15,23,42,0.88)" stroke="#334155" stroke-width="1" />
        <path d="M94 88 V76 H106 M214 76 H226 V88 M226 198 V210 H214 M106 210 H94 V198" fill="none" stroke="#38bdf8" stroke-width="2" />
        <path d="M114 88.5 L120 91 V95.5 C120 99 117.5 101.5 114 102.7 C110.5 101.5 108 99 108 95.5 V91 Z" fill="#f59e0b" />
        <circle cx="114" cy="95" r="1.8" fill="#0f172a" />
        <text x="125" y="98.2" fill="#cbd5e1" font-size="6.8" font-weight="800" letter-spacing="0.8">INCIDENT SEAL · WAP</text>
        <line x1="104" y1="108" x2="216" y2="108" stroke="rgba(148,163,184,0.28)" stroke-width="1" />
        <g transform="rotate(-5 160 146)">
          <rect x="102" y="118" width="116" height="56" rx="6" fill="rgba(127,29,29,0.56)" stroke="#ef4444" stroke-width="3" />
          <rect x="106" y="122" width="108" height="48" rx="3.5" fill="none" stroke="#fca5a5" stroke-width="1" stroke-dasharray="3 2" opacity="0.88" />
          <text x="160" y="140" text-anchor="middle" fill="#ffffff" font-size="11.5" font-weight="900" letter-spacing="2.2">LEASE</text>
          <text x="160" y="156.5" text-anchor="middle" fill="#f87171" font-size="13.5" font-weight="900" letter-spacing="1.6">REVOKED</text>
          <text x="160" y="166.5" text-anchor="middle" fill="#fecaca" font-family="ui-monospace, Consolas, monospace" font-size="5.6" font-weight="700" letter-spacing="0.6">LEASE-8841 · #41 → #42</text>
        </g>
        <rect x="105" y="185" width="110" height="17" rx="8.5" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="1" />
        <circle cx="115" cy="193.5" r="2.8" fill="#10b981" />
        <text x="164" y="196.2" text-anchor="middle" fill="#a7f3d0" font-family="ui-monospace, Consolas, monospace" font-size="6.4" font-weight="800" letter-spacing="0.4">$0.00 MOVED · 0 CALLS</text>
      `;
    }
    if (graphic === 'force-field-agent') {
      const amber = isLight ? '#b45309' : '#f59e0b';
      const emerald = isLight ? '#047857' : '#10b981';
      const pillBg = isLight ? 'rgba(4,120,87,0.14)' : 'rgba(16,185,129,0.20)';
      const pillText = isLight ? '#065f46' : '#a7f3d0';
      const haloFill = isLight ? 'rgba(3,105,161,0.10)' : 'rgba(56,189,248,0.14)';
      const innerFill = isLight ? 'rgba(3,105,161,0.16)' : 'rgba(14,165,233,0.22)';
      return `
        <line x1="100" y1="71" x2="109" y2="71" stroke="${amber}" stroke-width="1.8" stroke-linecap="round" />
        <circle cx="114" cy="71" r="2.0" fill="${cyan}" />
        <text x="160" y="75" text-anchor="middle" fill="${ink}" font-size="11.5" font-weight="900" letter-spacing="1.8">ON GUARD</text>
        <circle cx="206" cy="71" r="2.0" fill="${cyan}" />
        <line x1="211" y1="71" x2="220" y2="71" stroke="${amber}" stroke-width="1.8" stroke-linecap="round" />

        <circle cx="160" cy="133" r="48" fill="${haloFill}" stroke="${cyan}" stroke-width="1.4" stroke-dasharray="7 4" />
        <circle cx="160" cy="133" r="41" fill="${innerFill}" stroke="${cyan}" stroke-width="0.9" opacity="0.72" />

        <path d="M111 117 Q105 133 111 149" fill="none" stroke="${cyan}" stroke-width="1.8" stroke-linecap="round" opacity="0.9" />
        <path d="M107 111 Q101 133 107 155" fill="none" stroke="${amber}" stroke-width="1.3" stroke-linecap="round" opacity="0.85" />
        <path d="M209 117 Q215 133 209 149" fill="none" stroke="${cyan}" stroke-width="1.8" stroke-linecap="round" opacity="0.9" />
        <path d="M213 111 Q219 133 213 155" fill="none" stroke="${amber}" stroke-width="1.3" stroke-linecap="round" opacity="0.85" />

        <polygon points="160,89 198,111 198,155 160,177 122,155 122,111" fill="none" stroke="${cyan}" stroke-width="2.2" stroke-linejoin="round" />
        <polygon points="160,95 193,114 193,152 160,171 127,152 127,114" fill="none" stroke="${amber}" stroke-width="1.2" stroke-dasharray="4 3" stroke-linejoin="round" />

        <circle cx="160" cy="89" r="2.8" fill="${cyan}" />
        <circle cx="198" cy="111" r="2.8" fill="${amber}" />
        <circle cx="198" cy="155" r="2.8" fill="${cyan}" />
        <circle cx="160" cy="177" r="2.8" fill="${amber}" />
        <circle cx="122" cy="155" r="2.8" fill="${cyan}" />
        <circle cx="122" cy="111" r="2.8" fill="${amber}" />

        <rect x="130" y="103" width="60" height="60" rx="15" fill="none" stroke="${cyan}" stroke-width="1.8" />
        <image href="./assets/wap-avatar.png" x="131" y="104" width="58" height="58" clip-path="inset(0 round 14px)" />

        <text x="160" y="194" text-anchor="middle" fill="${subInk}" font-size="10.5" font-weight="900" letter-spacing="1.2">WORLD AI POLICE</text>
        <rect x="102" y="201" width="116" height="16" rx="8" fill="${pillBg}" stroke="${emerald}" stroke-width="1.1" />
        <circle cx="111" cy="209" r="2.6" fill="${emerald}" />
        <text x="164" y="211.2" text-anchor="middle" fill="${pillText}" font-family="ui-monospace, Consolas, monospace" font-size="6.0" font-weight="800" letter-spacing="0.4">SUPER ACTIVE · SHIELD ON</text>
      `;
    }
    return `
      <rect x="102" y="82" width="116" height="24" rx="5" fill="${isLight ? 'rgba(3,105,161,0.12)' : 'rgba(14,165,233,0.2)'}" stroke="${cyan}" stroke-width="1.6" />
      <text x="160" y="97.5" text-anchor="middle" fill="${ink}" font-size="8.6" font-weight="800" letter-spacing="1">POLICY GATE</text>
      <line x1="160" y1="106" x2="160" y2="119" stroke="#f59e0b" stroke-width="2" />
      <rect x="102" y="119" width="116" height="24" rx="5" fill="rgba(245,158,11,0.18)" stroke="#f59e0b" stroke-width="1.6" />
      <text x="160" y="134.5" text-anchor="middle" fill="${isLight ? '#78350f' : '#fef3c7'}" font-size="8.6" font-weight="800" letter-spacing="1">LEASE CHECK</text>
      <line x1="160" y1="143" x2="160" y2="156" stroke="#f59e0b" stroke-width="2" />
      <rect x="102" y="156" width="116" height="24" rx="5" fill="rgba(16,185,129,0.2)" stroke="#10b981" stroke-width="1.6" />
      <text x="160" y="171.5" text-anchor="middle" fill="${isLight ? '#065f46' : '#d1fae5'}" font-size="8.4" font-weight="800" letter-spacing="0.9">DIGEST APPROVAL</text>
      <line x1="160" y1="180" x2="160" y2="194" stroke="#f59e0b" stroke-width="2" />
      <text x="160" y="207" text-anchor="middle" fill="${muted}" font-size="7.6" font-weight="700" letter-spacing="1.1">AUDIT &amp; REPLAY LEDGER</text>
    `;
  }

  function renderBackLogoSvg(color) {
    const isLight = Boolean(color?.light);
    const ink = isLight ? '#0f172a' : '#f8fafc';
    const cyan = isLight ? '#0369a1' : '#38bdf8';
    const muted = isLight ? '#475569' : '#94a3b8';
    return `
      <image href="./assets/wap-avatar.png" x="121" y="62" width="78" height="78" clip-path="inset(0 round 16px)" />
      <text x="160" y="162" text-anchor="middle" fill="${ink}" font-size="11.5" font-weight="900" letter-spacing="1.2">WORLD AI POLICE</text>
      <line x1="116" y1="171" x2="204" y2="171" stroke="#f59e0b" stroke-width="2" />
      <text x="160" y="186" text-anchor="middle" fill="${cyan}" font-size="7.4" font-weight="800" letter-spacing="0.8">ZERO-TRUST ENFORCEMENT</text>
      <text x="160" y="200" text-anchor="middle" fill="${muted}" font-size="6.2" font-weight="700" letter-spacing="0.7">NEVER TRUST · ALWAYS VERIFY</text>
    `;
  }

  function renderWagQrTagSvg(x, y, mono = false) {
    const bg = mono ? 'rgba(255,255,255,0.22)' : '#ffffff';
    const fg = mono ? 'rgba(255,255,255,0.90)' : '#0f172a';
    const border = mono ? 'rgba(255,255,255,0.55)' : '#38bdf8';
    return `
      <g class="wap-qr-tag" transform="translate(${x}, ${y})">
        <rect x="0" y="0" width="24" height="28" rx="3" fill="${bg}" stroke="${border}" stroke-width="1" />
        <rect x="3" y="3" width="6" height="6" fill="none" stroke="${fg}" stroke-width="1.3" />
        <rect x="5" y="5" width="2" height="2" fill="${fg}" />
        <rect x="15" y="3" width="6" height="6" fill="none" stroke="${fg}" stroke-width="1.3" />
        <rect x="17" y="5" width="2" height="2" fill="${fg}" />
        <rect x="3" y="13" width="6" height="6" fill="none" stroke="${fg}" stroke-width="1.3" />
        <rect x="5" y="15" width="2" height="2" fill="${fg}" />
        <rect x="11" y="3" width="2" height="2" fill="${fg}" />
        <rect x="11" y="7" width="2" height="4" fill="${fg}" />
        <rect x="11" y="13" width="2" height="2" fill="${fg}" />
        <rect x="15" y="11" width="2" height="2" fill="${fg}" />
        <rect x="19" y="11" width="2" height="4" fill="${fg}" />
        <rect x="15" y="15" width="2" height="4" fill="${fg}" />
        <rect x="19" y="17" width="2" height="2" fill="${fg}" />
        <rect x="11" y="17" width="2" height="2" fill="${fg}" />
        <text x="12" y="25.2" text-anchor="middle" fill="${fg}" font-family="ui-monospace, Consolas, monospace" font-size="4.6" font-weight="900" letter-spacing="0.4">WAG</text>
      </g>
    `;
  }

  function renderTeeSvg(product, color, side = 'front', graphicOverride = null, wagCode = false) {
    const isBack = side === 'back';
    const isLight = Boolean(color?.light);
    const collarStroke = isLight ? 'rgba(15,23,42,0.22)' : 'rgba(255,255,255,0.18)';
    const hemStroke = isLight ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.12)';
    const neckCurve = isBack ? 'M126 18 Q160 28 194 18' : 'M126 18 Q160 48 194 18';
    const sideLabel = isBack ? 'Back' : 'Front';
    const chosenGraphic = graphicOverride !== null ? graphicOverride : (isBack ? 'back-emblem' : product.graphic);
    return `
      <svg class="wap-tee-svg" viewBox="0 0 320 280" role="img" aria-label="${esc(product.name)} ${sideLabel} view in ${esc(color.label)}">
        <path d="M90 24 L126 18 Q160 ${isBack ? '26' : '42'} 194 18 L230 24 L306 72 L276 126 L246 110 L246 262 L74 262 L74 110 L44 126 L14 72 Z"
              fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="3" stroke-linejoin="round" />
        <path d="${neckCurve}" fill="none" stroke="${collarStroke}" stroke-width="4" />
        ${isBack ? `<line x1="145" y1="31" x2="175" y2="31" stroke="${collarStroke}" stroke-width="2" />` : ''}
        <line x1="76" y1="254" x2="244" y2="254" stroke="${hemStroke}" stroke-width="1.5" stroke-dasharray="4 3" />
        ${teeGraphicSvg(chosenGraphic, color)}
        ${wagCode ? renderWagQrTagSvg(212, 222, false) : ''}
      </svg>
    `;
  }

  function hatGraphicSvg(graphic, color) {
    const isLight = Boolean(color?.light);
    const ink = isLight ? '#0f172a' : '#f8fafc';
    const subInk = isLight ? '#1e293b' : '#e2e8f0';
    const cyan = isLight ? '#0369a1' : '#38bdf8';
    const amber = isLight ? '#b45309' : '#f59e0b';
    const emerald = isLight ? '#047857' : '#10b981';
    if (graphic === 'hat-emblem') {
      return `
        <image href="./assets/wap-avatar.png" x="133" y="70" width="54" height="54" clip-path="inset(0 round 12px)" />
        <text x="160" y="139" text-anchor="middle" fill="${subInk}" font-size="9.5" font-weight="900" letter-spacing="1.0">WORLD AI POLICE</text>
      `;
    }
    if (graphic === 'hat-on-guard') {
      return `
        <circle cx="120" cy="69" r="1.8" fill="${cyan}" />
        <text x="160" y="72" text-anchor="middle" fill="${ink}" font-size="8.6" font-weight="900" letter-spacing="1.4">ON GUARD</text>
        <circle cx="200" cy="69" r="1.8" fill="${cyan}" />
        <polygon points="160,83 183,96 183,122 160,135 137,122 137,96" fill="${isLight ? 'rgba(3,105,161,0.12)' : 'rgba(56,189,248,0.16)'}" stroke="${cyan}" stroke-width="1.8" stroke-linejoin="round" />
        <circle cx="160" cy="83" r="2.1" fill="${cyan}" />
        <circle cx="183" cy="96" r="2.1" fill="${amber}" />
        <circle cx="183" cy="122" r="2.1" fill="${cyan}" />
        <circle cx="160" cy="135" r="2.1" fill="${amber}" />
        <circle cx="137" cy="122" r="2.1" fill="${cyan}" />
        <circle cx="137" cy="96" r="2.1" fill="${amber}" />
        <image href="./assets/wap-avatar.png" x="143" y="92" width="34" height="34" clip-path="inset(0 round 9px)" />
        <text x="160" y="147" text-anchor="middle" fill="${emerald}" font-family="ui-monospace, Consolas, monospace" font-size="6.4" font-weight="800" letter-spacing="0.8">SHIELD ON</text>
      `;
    }
    return `
      <rect x="108" y="78" width="104" height="58" rx="8" fill="${isLight ? 'rgba(15,23,42,0.08)' : 'rgba(14,165,233,0.14)'}" stroke="${cyan}" stroke-width="2" />
      <text x="160" y="100" text-anchor="middle" fill="${ink}" font-size="10.2" font-weight="900" letter-spacing="0.8">NEVER TRUST.</text>
      <text x="160" y="116" text-anchor="middle" fill="${cyan}" font-size="7.6" font-weight="800" letter-spacing="0.8">ALWAYS VERIFY</text>
      <line x1="126" y1="125" x2="194" y2="125" stroke="${amber}" stroke-width="2" stroke-linecap="round" />
    `;
  }

  function renderHatSvg(product, color, side = 'front', wagCode = false) {
    const isBack = side === 'back';
    const isLight = Boolean(color?.light);
    const seam = isLight ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.14)';
    const ink = isLight ? '#0f172a' : '#f8fafc';
    const cyan = isLight ? '#0369a1' : '#38bdf8';
    const amber = isLight ? '#b45309' : '#f59e0b';
    if (isBack) {
      return `
        <svg class="wap-tee-svg" viewBox="0 0 320 280" role="img" aria-label="${esc(product.name)} Back view in ${esc(color.label)}">
          <ellipse cx="160" cy="51" rx="7" ry="4" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="2" />
          <path d="M66 186 C66 86, 108 52, 160 52 C212 52, 254 86, 254 186 Z"
                fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="3" stroke-linejoin="round" />
          <path d="M160 52 V154 M160 52 C124 84, 106 122, 102 184 M160 52 C196 84, 214 122, 218 184"
                fill="none" stroke="${seam}" stroke-width="1.3" />
          <path d="M124 186 A36 32 0 0 1 196 186 Z" fill="${isLight ? '#cbd5e1' : '#09101f'}" stroke="${esc(color.stroke)}" stroke-width="2" />
          <rect x="118" y="172" width="84" height="10" rx="3" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="2" />
          <rect x="152" y="170" width="16" height="14" rx="2.5" fill="#94a3b8" stroke="#475569" stroke-width="1.2" />
          <text x="160" y="114" text-anchor="middle" fill="${ink}" font-size="10.2" font-weight="900" letter-spacing="1.0">WORLD AI POLICE</text>
          <line x1="124" y1="123" x2="196" y2="123" stroke="${amber}" stroke-width="2" stroke-linecap="round" />
          <text x="160" y="137" text-anchor="middle" fill="${cyan}" font-size="7.2" font-weight="800" letter-spacing="1.3">ZERO-TRUST</text>
          ${wagCode ? renderWagQrTagSvg(204, 144, false) : ''}
        </svg>
      `;
    }
    return `
      <svg class="wap-tee-svg" viewBox="0 0 320 280" role="img" aria-label="${esc(product.name)} Front view in ${esc(color.label)}">
        <ellipse cx="160" cy="49" rx="7" ry="4" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="2" />
        <path d="M66 164 C66 80, 108 50, 160 50 C212 50, 254 80, 254 164 Z"
              fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="3" stroke-linejoin="round" />
        <path d="M160 50 C124 80, 106 116, 102 162 M160 50 C196 80, 214 116, 218 162"
              fill="none" stroke="${seam}" stroke-width="1.3" />
        <circle cx="126" cy="80" r="2.2" fill="none" stroke="${seam}" stroke-width="1.3" />
        <circle cx="194" cy="80" r="2.2" fill="none" stroke="${seam}" stroke-width="1.3" />
        <path d="M42 168 Q160 138 278 168 Q284 184 264 192 Q160 164 56 192 Q36 184 42 168 Z"
              fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="3" stroke-linejoin="round" />
        <path d="M56 182 Q160 156 264 182" fill="none" stroke="${seam}" stroke-width="1.2" stroke-dasharray="4 3" />
        <path d="M68 189 Q160 165 252 189" fill="none" stroke="rgba(0,0,0,0.22)" stroke-width="2" />
        ${hatGraphicSvg(product.graphic, color)}
        ${wagCode ? renderWagQrTagSvg(204, 130, false) : ''}
      </svg>
    `;
  }

  function bagGraphicSvg(graphic, color) {
    const cyan = '#38bdf8';
    const amber = '#f59e0b';
    const emerald = '#10b981';
    if (graphic === 'bag-on-guard') {
      return `
        <circle cx="124" cy="90" r="1.7" fill="${cyan}" />
        <text x="160" y="93" text-anchor="middle" fill="#f8fafc" font-size="7.8" font-weight="900" letter-spacing="1.4">ON GUARD</text>
        <circle cx="196" cy="90" r="1.7" fill="${cyan}" />
        <polygon points="160,101 181,113 181,137 160,149 139,137 139,113" fill="rgba(56,189,248,0.16)" stroke="${cyan}" stroke-width="1.8" stroke-linejoin="round" />
        <circle cx="160" cy="101" r="2" fill="${cyan}" />
        <circle cx="181" cy="113" r="2" fill="${amber}" />
        <circle cx="181" cy="137" r="2" fill="${cyan}" />
        <circle cx="160" cy="149" r="2" fill="${amber}" />
        <circle cx="139" cy="137" r="2" fill="${cyan}" />
        <circle cx="139" cy="113" r="2" fill="${amber}" />
        <image href="./assets/wap-avatar.png" x="144" y="109" width="32" height="32" clip-path="inset(0 round 8px)" />
        <text x="160" y="158" text-anchor="middle" fill="${emerald}" font-family="ui-monospace, Consolas, monospace" font-size="5.6" font-weight="800" letter-spacing="0.7">SHIELD ON</text>
      `;
    }
    return `
      <image href="./assets/wap-avatar.png" x="137" y="88" width="46" height="46" clip-path="inset(0 round 10px)" />
      <text x="160" y="147" text-anchor="middle" fill="#f8fafc" font-size="8.4" font-weight="900" letter-spacing="1.0">WORLD AI POLICE</text>
      <text x="160" y="157" text-anchor="middle" fill="${cyan}" font-size="6.0" font-weight="800" letter-spacing="0.9">ZERO-TRUST PACK</text>
    `;
  }

  function renderBagSvg(product, color, side = 'front', wagCode = false) {
    const isBack = side === 'back';
    const seam = 'rgba(255,255,255,0.16)';
    if (isBack) {
      return `
        <svg class="wap-tee-svg" viewBox="0 0 320 280" role="img" aria-label="${esc(product.name)} Back view in ${esc(color.label)}">
          <path d="M132 54 C132 30, 188 30, 188 54" fill="none" stroke="${esc(color.stroke)}" stroke-width="10" stroke-linecap="round" />
          <rect x="88" y="52" width="144" height="192" rx="32" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="3" />
          <rect x="108" y="76" width="104" height="148" rx="18" fill="rgba(0,0,0,0.18)" stroke="${seam}" stroke-width="1.2" />
          <path d="M116 66 C98 118, 96 178, 108 232" fill="none" stroke="#0f172a" stroke-width="16" stroke-linecap="round" />
          <path d="M116 66 C98 118, 96 178, 108 232" fill="none" stroke="${esc(color.stroke)}" stroke-width="12" stroke-linecap="round" />
          <path d="M204 66 C222 118, 224 178, 212 232" fill="none" stroke="#0f172a" stroke-width="16" stroke-linecap="round" />
          <path d="M204 66 C222 118, 224 178, 212 232" fill="none" stroke="${esc(color.stroke)}" stroke-width="12" stroke-linecap="round" />
          <line x1="100" y1="142" x2="220" y2="142" stroke="#334155" stroke-width="5" />
          <rect x="150" y="135" width="20" height="14" rx="3" fill="#475569" stroke="#94a3b8" stroke-width="1.2" />
          <text x="160" y="108" text-anchor="middle" fill="#e2e8f0" font-size="8.0" font-weight="800" letter-spacing="1.0">WORLD AI POLICE</text>
          <text x="160" y="120" text-anchor="middle" fill="#38bdf8" font-size="5.6" font-weight="700" letter-spacing="0.8">NEVER TRUST · ALWAYS VERIFY</text>
          ${wagCode ? renderWagQrTagSvg(184, 190, false) : ''}
        </svg>
      `;
    }
    return `
      <svg class="wap-tee-svg" viewBox="0 0 320 280" role="img" aria-label="${esc(product.name)} Front view in ${esc(color.label)}">
        <path d="M132 54 C132 30, 188 30, 188 54" fill="none" stroke="${esc(color.stroke)}" stroke-width="10" stroke-linecap="round" />
        <rect x="88" y="52" width="144" height="192" rx="32" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="3" />
        <line x1="104" y1="68" x2="104" y2="230" stroke="${seam}" stroke-width="1" opacity="0.6" />
        <line x1="216" y1="68" x2="216" y2="230" stroke="${seam}" stroke-width="1" opacity="0.6" />
        <path d="M98 84 Q160 66 222 84" fill="none" stroke="${seam}" stroke-width="2" stroke-dasharray="4 3" />
        <rect x="104" y="168" width="112" height="62" rx="12" fill="rgba(0,0,0,0.22)" stroke="${esc(color.stroke)}" stroke-width="2" />
        <line x1="112" y1="184" x2="208" y2="184" stroke="${seam}" stroke-width="2" stroke-dasharray="4 2" />
        <rect x="184" y="180" width="11" height="8" rx="2" fill="#94a3b8" />
        <text x="160" y="210" text-anchor="middle" fill="#94a3b8" font-family="ui-monospace, Consolas, monospace" font-size="6.4" font-weight="700" letter-spacing="0.9">ZERO-TRUST CARRY</text>
        ${bagGraphicSvg(product.graphic, color)}
        ${wagCode ? renderWagQrTagSvg(184, 198, false) : ''}
      </svg>
    `;
  }

  function toteGraphicSvg(graphic, color) {
    const isLight = Boolean(color?.light);
    const ink = isLight ? '#0f172a' : '#f8fafc';
    const cyan = isLight ? '#0369a1' : '#38bdf8';
    if (graphic === 'tote-lease-revoked') {
      return `
        <rect x="105" y="116" width="110" height="106" rx="8" fill="rgba(15,23,42,0.90)" stroke="#334155" stroke-width="1" />
        <path d="M105 126 V116 H115 M205 116 H215 V126 M215 212 V222 H205 M115 222 H105 V212" fill="none" stroke="#38bdf8" stroke-width="2" />
        <text x="160" y="133" text-anchor="middle" fill="#cbd5e1" font-size="6.2" font-weight="800" letter-spacing="0.8">INCIDENT SEAL · WAP</text>
        <g transform="rotate(-5 160 166)">
          <rect x="112" y="143" width="96" height="46" rx="5" fill="rgba(127,29,29,0.62)" stroke="#ef4444" stroke-width="2.5" />
          <text x="160" y="162" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="900" letter-spacing="1.8">LEASE</text>
          <text x="160" y="177" text-anchor="middle" fill="#f87171" font-size="11.5" font-weight="900" letter-spacing="1.2">REVOKED</text>
        </g>
        <rect x="115" y="199" width="90" height="15" rx="7.5" fill="rgba(16,185,129,0.18)" stroke="#10b981" stroke-width="1" />
        <text x="160" y="209" text-anchor="middle" fill="#a7f3d0" font-family="ui-monospace, Consolas, monospace" font-size="5.8" font-weight="800">$0.00 MOVED</text>
      `;
    }
    return `
      <image href="./assets/wap-avatar.png" x="127" y="116" width="66" height="66" clip-path="inset(0 round 14px)" />
      <text x="160" y="200" text-anchor="middle" fill="${ink}" font-size="10.2" font-weight="900" letter-spacing="1.0">WORLD AI POLICE</text>
      <text x="160" y="214" text-anchor="middle" fill="${cyan}" font-size="6.4" font-weight="800" letter-spacing="0.9">ENFORCEMENT DIVISION</text>
    `;
  }

  function renderToteSvg(product, color, side = 'front', wagCode = false) {
    const isBack = side === 'back';
    const isLight = Boolean(color?.light);
    const seam = isLight ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.14)';
    const ink = isLight ? '#0f172a' : '#f8fafc';
    const cyan = isLight ? '#0369a1' : '#38bdf8';
    const amber = isLight ? '#b45309' : '#f59e0b';
    const content = isBack ? `
      <image href="./assets/wap-avatar.png" x="138" y="118" width="44" height="44" clip-path="inset(0 round 10px)" />
      <text x="160" y="179" text-anchor="middle" fill="${ink}" font-size="9.6" font-weight="900" letter-spacing="1.0">WORLD AI POLICE</text>
      <line x1="120" y1="188" x2="200" y2="188" stroke="${amber}" stroke-width="2" />
      <text x="160" y="203" text-anchor="middle" fill="${cyan}" font-size="6.6" font-weight="800" letter-spacing="0.7">NEVER TRUST · ALWAYS VERIFY</text>
    ` : toteGraphicSvg(product.graphic, color);
    return `
      <svg class="wap-tee-svg" viewBox="0 0 320 280" role="img" aria-label="${esc(product.name)} ${isBack ? 'Back' : 'Front'} view in ${esc(color.label)}">
        <path d="M118 92 L124 38 C126 24, 194 24, 196 38 L202 92" fill="none" stroke="${esc(color.stroke)}" stroke-width="11" stroke-linecap="round" />
        <path d="M118 92 L124 38 C126 24, 194 24, 196 38 L202 92" fill="none" stroke="${esc(color.hex)}" stroke-width="6.5" stroke-linecap="round" />
        <path d="M82 90 L238 90 L228 248 L92 248 Z" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="3" stroke-linejoin="round" />
        <line x1="84" y1="102" x2="236" y2="102" stroke="${seam}" stroke-width="1.3" stroke-dasharray="4 3" />
        <line x1="94" y1="232" x2="226" y2="232" stroke="${seam}" stroke-width="1.3" stroke-dasharray="4 3" />
        <rect x="112" y="90" width="14" height="16" fill="none" stroke="${seam}" stroke-width="1.1" />
        <rect x="194" y="90" width="14" height="16" fill="none" stroke="${seam}" stroke-width="1.1" />
        ${content}
        ${wagCode ? renderWagQrTagSvg(196, 198, false) : ''}
      </svg>
    `;
  }

  function renderStickerSvg(product, color, wagCode = false) {
    const isLight = Boolean(color?.light);
    const isHolo = color.id === 'holographic';
    const ink = isLight ? '#0f172a' : '#f8fafc';
    const cyan = isLight ? '#0369a1' : '#38bdf8';
    const amber = isLight ? '#b45309' : '#f59e0b';
    const holoGrad = isHolo ? `
      <defs>
        <linearGradient id="wapHolo" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.32" />
          <stop offset="45%" stop-color="#a855f7" stop-opacity="0.28" />
          <stop offset="100%" stop-color="#10b981" stop-opacity="0.32" />
        </linearGradient>
      </defs>
    ` : '';
    const holoOverlaySquare = isHolo ? `<rect x="92" y="66" width="136" height="136" rx="22" fill="url(#wapHolo)" />` : '';
    const holoOverlayHex = isHolo ? `<polygon points="160,60 226,98 226,174 160,212 94,174 94,98" fill="url(#wapHolo)" />` : '';

    if (product.graphic === 'sticker-on-guard') {
      return `
        <svg class="wap-tee-svg" viewBox="0 0 320 280" role="img" aria-label="${esc(product.name)} in ${esc(color.label)}">
          ${holoGrad}
          <polygon points="160,54 238,99 238,189 160,234 82,189 82,99" fill="rgba(0,0,0,0.22)" />
          <polygon points="160,48 234,91 234,177 160,220 86,177 86,91" fill="#ffffff" stroke="rgba(15,23,42,0.18)" stroke-width="1.5" stroke-linejoin="round" />
          <polygon points="160,60 226,98 226,174 160,212 94,174 94,98" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="2" stroke-linejoin="round" />
          ${holoOverlayHex}
          <text x="160" y="90" text-anchor="middle" fill="${ink}" font-size="10.2" font-weight="900" letter-spacing="1.6">ON GUARD</text>
          <circle cx="160" cy="130" r="38" fill="none" stroke="${cyan}" stroke-width="1.6" stroke-dasharray="6 3" />
          <circle cx="160" cy="92" r="2.2" fill="${amber}" />
          <circle cx="198" cy="130" r="2.2" fill="${cyan}" />
          <circle cx="160" cy="168" r="2.2" fill="${amber}" />
          <circle cx="122" cy="130" r="2.2" fill="${cyan}" />
          <image href="./assets/wap-avatar.png" x="134" y="104" width="52" height="52" clip-path="inset(0 round 12px)" />
          <rect x="122" y="175" width="76" height="16" rx="8" fill="${isLight ? 'rgba(4,120,87,0.14)' : 'rgba(16,185,129,0.22)'}" stroke="#10b981" stroke-width="1.2" />
          <text x="160" y="185.5" text-anchor="middle" fill="${isLight ? '#065f46' : '#a7f3d0'}" font-family="ui-monospace, Consolas, monospace" font-size="6.4" font-weight="800">SHIELD ON</text>
          ${wagCode ? renderWagQrTagSvg(208, 194, false) : ''}
        </svg>
      `;
    }
    if (product.graphic === 'sticker-pack') {
      return `
        <svg class="wap-tee-svg" viewBox="0 0 320 280" role="img" aria-label="${esc(product.name)} in ${esc(color.label)}">
          ${holoGrad}
          <g transform="rotate(-8 106 96)">
            <rect x="54" y="48" width="104" height="104" rx="18" fill="#ffffff" stroke="rgba(15,23,42,0.16)" stroke-width="1.5" />
            <rect x="61" y="55" width="90" height="90" rx="14" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="1.5" />
            <image href="./assets/wap-avatar.png" x="78" y="65" width="56" height="56" clip-path="inset(0 round 10px)" />
            <text x="106" y="136" text-anchor="middle" fill="${ink}" font-size="7.2" font-weight="900" letter-spacing="0.7">OFFICER BADGE</text>
          </g>
          <g transform="rotate(7 212 96)">
            <polygon points="212,42 262,70 262,126 212,154 162,126 162,70" fill="#ffffff" stroke="rgba(15,23,42,0.16)" stroke-width="1.5" stroke-linejoin="round" />
            <polygon points="212,50 255,74 255,122 212,146 169,122 169,74" fill="${esc(color.hex)}" stroke="${cyan}" stroke-width="1.8" stroke-linejoin="round" />
            <text x="212" y="75" text-anchor="middle" fill="${ink}" font-size="7.0" font-weight="900" letter-spacing="1.0">ON GUARD</text>
            <image href="./assets/wap-avatar.png" x="193" y="82" width="38" height="38" clip-path="inset(0 round 8px)" />
          </g>
          <g transform="rotate(5 108 190)">
            <rect x="52" y="154" width="112" height="72" rx="14" fill="#ffffff" stroke="rgba(15,23,42,0.16)" stroke-width="1.5" />
            <rect x="59" y="161" width="98" height="58" rx="10" fill="${esc(color.hex)}" stroke="${cyan}" stroke-width="2" />
            <text x="108" y="185" text-anchor="middle" fill="${ink}" font-size="10.2" font-weight="900" letter-spacing="0.6">NEVER TRUST.</text>
            <text x="108" y="201" text-anchor="middle" fill="${cyan}" font-size="7.0" font-weight="800" letter-spacing="0.7">ALWAYS VERIFY</text>
          </g>
          <g transform="rotate(-6 212 192)">
            <rect x="156" y="156" width="112" height="68" rx="12" fill="#ffffff" stroke="rgba(15,23,42,0.16)" stroke-width="1.5" />
            <rect x="163" y="163" width="98" height="54" rx="8" fill="#7f1d1d" stroke="#ef4444" stroke-width="2.2" />
            <text x="212" y="186" text-anchor="middle" fill="#ffffff" font-size="9.5" font-weight="900" letter-spacing="1.5">LEASE</text>
            <text x="212" y="202" text-anchor="middle" fill="#fca5a5" font-size="11.0" font-weight="900" letter-spacing="1.2">REVOKED</text>
          </g>
          ${wagCode ? renderWagQrTagSvg(208, 194, false) : ''}
        </svg>
      `;
    }
    return `
      <svg class="wap-tee-svg" viewBox="0 0 320 280" role="img" aria-label="${esc(product.name)} in ${esc(color.label)}">
        ${holoGrad}
        <rect x="80" y="62" width="160" height="160" rx="32" fill="rgba(0,0,0,0.22)" />
        <rect x="82" y="56" width="156" height="156" rx="30" fill="#ffffff" stroke="rgba(15,23,42,0.18)" stroke-width="1.5" />
        <rect x="92" y="66" width="136" height="136" rx="22" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="2" />
        ${holoOverlaySquare}
        <image href="./assets/wap-avatar.png" x="121" y="78" width="78" height="78" clip-path="inset(0 round 16px)" />
        <text x="160" y="175" text-anchor="middle" fill="${ink}" font-size="10.2" font-weight="900" letter-spacing="1.0">WORLD AI POLICE</text>
        <text x="160" y="189" text-anchor="middle" fill="${cyan}" font-size="6.8" font-weight="800" letter-spacing="1.2">ZERO-TRUST</text>
        ${wagCode ? renderWagQrTagSvg(208, 194, false) : ''}
      </svg>
    `;
  }

  function render3dPrintSvg(product, color, wagCode = false) {
    const isLight = Boolean(color?.light);
    const hi = isLight ? 'rgba(255,255,255,0.68)' : 'rgba(255,255,255,0.34)';
    const hiText = isLight ? 'rgba(15,23,42,0.78)' : 'rgba(255,255,255,0.88)';
    const shText = isLight ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)';
    const recess = isLight ? 'rgba(0,0,0,0.14)' : 'rgba(0,0,0,0.28)';
    const sideDark = isLight ? 'rgba(0,0,0,0.24)' : 'rgba(0,0,0,0.42)';
    const layerLines = (x, y, w, count, step) => Array.from({ length: count }, (_, i) =>
      `<line x1="${x}" y1="${y + i * step}" x2="${x + w}" y2="${y + i * step}" stroke="rgba(255,255,255,0.06)" stroke-width="1" />`
    ).join('');

    if (product.graphic === 'print-coaster') {
      const hex = (cx, cy, r) => {
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 2;
          pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
        }
        return pts.join(' ');
      };
      return `
        <svg class="wap-tee-svg" viewBox="0 0 320 280" role="img" aria-label="${esc(product.name)} printed in ${esc(color.label)}">
          <ellipse cx="160" cy="226" rx="82" ry="14" fill="rgba(0,0,0,0.26)" />
          <polygon points="${hex(160, 152, 76)}" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="1.5" />
          <polygon points="${hex(160, 152, 76)}" fill="${sideDark}" />
          <polygon points="${hex(160, 144, 76)}" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="1.5" />
          <polygon points="${hex(160, 144, 76)}" fill="rgba(0,0,0,0.20)" />
          <polygon points="${hex(160, 136, 76)}" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="1.5" />
          <polygon points="${hex(160, 136, 76)}" fill="rgba(0,0,0,0.12)" />
          <polygon points="${hex(160, 126, 76)}" fill="${esc(color.hex)}" stroke="${hi}" stroke-width="2.2" stroke-linejoin="round" />
          <polygon points="${hex(160, 126, 62)}" fill="${recess}" stroke="${hi}" stroke-width="1.2" stroke-linejoin="round" />
          <polygon points="${hex(160, 126, 46)}" fill="none" stroke="${hi}" stroke-width="1.4" stroke-dasharray="6 3" stroke-linejoin="round" />
          <path d="M160 96 L180 105 V125 C180 141 170 153 160 159 C150 153 140 141 140 125 V105 Z"
                fill="${esc(color.hex)}" stroke="${hi}" stroke-width="2" />
          <text x="160" y="131" text-anchor="middle" fill="${hiText}" font-size="10" font-weight="900" letter-spacing="0.8">WAP</text>
          ${wagCode ? renderWagQrTagSvg(184, 148, true) : ''}
        </svg>
      `;
    }
    if (product.graphic === 'print-keychain') {
      const shield = 'M160 80 L220 98 V146 C220 186 194 218 160 232 C126 218 100 186 100 146 V98 Z';
      const shieldBack = 'M160 88 L220 106 V154 C220 194 194 226 160 240 C126 226 100 194 100 154 V106 Z';
      return `
        <svg class="wap-tee-svg" viewBox="0 0 320 280" role="img" aria-label="${esc(product.name)} printed in ${esc(color.label)}">
          <circle cx="160" cy="54" r="18" fill="none" stroke="#cbd5e1" stroke-width="4.5" />
          <circle cx="160" cy="54" r="14.5" fill="none" stroke="#64748b" stroke-width="1.2" />
          <path d="${shieldBack}" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="2" />
          <path d="${shieldBack}" fill="${sideDark}" />
          <path d="${shield}" fill="${esc(color.hex)}" stroke="${hi}" stroke-width="2.5" stroke-linejoin="round" />
          <circle cx="160" cy="98" r="5.5" fill="${isLight ? '#cbd5e1' : '#0b1222'}" stroke="${hi}" stroke-width="1.5" />
          <path d="M160 112 L202 124 V154 C202 180 184 202 160 212 C136 202 118 180 118 154 V124 Z"
                fill="${recess}" stroke="${hi}" stroke-width="1.6" stroke-linejoin="round" />
          <text x="161" y="156" text-anchor="middle" fill="${shText}" font-size="22" font-weight="900" letter-spacing="1.2">WAP</text>
          <text x="160" y="155" text-anchor="middle" fill="${hiText}" font-size="22" font-weight="900" letter-spacing="1.2">WAP</text>
          <text x="160" y="177" text-anchor="middle" fill="${hiText}" font-size="8.4" font-weight="900" letter-spacing="1.4">ON GUARD</text>
          <text x="160" y="191" text-anchor="middle" fill="${hiText}" opacity="0.7" font-size="6.0" font-weight="700" letter-spacing="0.8">ZERO-TRUST</text>
          ${wagCode ? renderWagQrTagSvg(180, 178, true) : ''}
        </svg>
      `;
    }
    return `
      <svg class="wap-tee-svg" viewBox="0 0 320 280" role="img" aria-label="${esc(product.name)} printed in ${esc(color.label)}">
        <ellipse cx="160" cy="222" rx="108" ry="12" fill="rgba(0,0,0,0.26)" />
        <rect x="64" y="80" width="192" height="130" rx="14" fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="2" />
        <rect x="64" y="80" width="192" height="130" rx="14" fill="${sideDark}" />
        <rect x="64" y="68" width="192" height="128" rx="14" fill="${esc(color.hex)}" stroke="${hi}" stroke-width="2.5" />
        ${layerLines(72, 78, 176, 18, 6)}
        <rect x="74" y="78" width="172" height="108" rx="9" fill="${recess}" stroke="${hi}" stroke-width="1.3" />
        <path d="M160 88 L184 98 V120 C184 136 172 148 160 154 C148 148 136 136 136 120 V98 Z"
              fill="${esc(color.hex)}" stroke="${hi}" stroke-width="2.2" stroke-linejoin="round" />
        <polygon points="160,104 164,113 173,114 166,120 168,129 160,124 152,129 154,120 147,114 156,113"
                 fill="${hiText}" opacity="0.88" />
        <text x="161" y="169" text-anchor="middle" fill="${shText}" font-size="11.2" font-weight="900" letter-spacing="1.4">WORLD AI POLICE</text>
        <text x="160" y="168" text-anchor="middle" fill="${hiText}" font-size="11.2" font-weight="900" letter-spacing="1.4">WORLD AI POLICE</text>
        <text x="160" y="180" text-anchor="middle" fill="${hiText}" opacity="0.75" font-size="6.8" font-weight="800" letter-spacing="1.3">ON GUARD · 0.16 MM PLA+</text>
        <rect x="82" y="196" width="156" height="18" rx="6" fill="${esc(color.hex)}" stroke="${hi}" stroke-width="1.5" />
        ${wagCode ? renderWagQrTagSvg(212, 90, true) : ''}
      </svg>
    `;
  }

  function renderProductGraphic(product, color, side, wagCode = false) {
    if (product.category === 'Hats') return renderHatSvg(product, color, side, wagCode);
    if (product.category === 'Bags') return renderBagSvg(product, color, side, wagCode);
    if (product.category === 'Totes') return renderToteSvg(product, color, side, wagCode);
    if (product.category === 'Stickers') return renderStickerSvg(product, color, wagCode);
    if (product.category === '3D Prints') return render3dPrintSvg(product, color, wagCode);
    return renderTeeSvg(product, color, side, null, wagCode);
  }

  function getWagConfig() {
    return state.catalog?.wagCode || {
      enabled: true,
      label: 'WAG Authentication Code',
      upcharge: 5.00,
      priceNote: 'Est. +$5.00 · TBD',
      description: 'Serialized security authentication code logged in our verification database.'
    };
  }

  function customPricing(frontGraphic, backGraphic, wagCode = false) {
    const cfg = state.catalog?.customBuilder;
    const wagUp = wagCode ? roundMoney(getWagConfig().upcharge) : 0;
    if (!cfg) return { unitPrice: roundMoney(34 + wagUp), label: 'Front + Back Combo' };
    const count = (frontGraphic !== 'none' ? 1 : 0) + (backGraphic !== 'none' ? 1 : 0);
    if (count === 2) return { unitPrice: roundMoney(cfg.doubleSidePrice + wagUp), label: 'Front + Back Combo' };
    if (count === 1) return { unitPrice: roundMoney(cfg.singleSidePrice + wagUp), label: 'Single-Side Print' };
    return { unitPrice: roundMoney(cfg.blankPrice + wagUp), label: 'Blank Tee' };
  }

  function resolveCartItemInfo(entry) {
    const customCfg = state.catalog?.customBuilder;
    const baseProduct = state.catalog?.products?.[0];
    const wagOn = Boolean(entry.wagCode);
    const wagUp = wagOn ? roundMoney(getWagConfig().upcharge) : 0;
    const wagSuffix = wagOn ? ' · WAG Auth Code' : '';
    if (customCfg && entry.productId === customCfg.productId) {
      const colors = baseProduct?.colors || [];
      const color = colors.find(c => c.id === entry.colorId) || colors[0];
      const gfxMap = new Map((customCfg.graphics || []).map(g => [g.id, g.label]));
      const frontId = gfxMap.has(entry.frontGraphic) ? entry.frontGraphic : customCfg.defaultFrontGraphic;
      const backId = gfxMap.has(entry.backGraphic) ? entry.backGraphic : customCfg.defaultBackGraphic;
      const pricing = customPricing(frontId, backId, wagOn);
      return {
        name: customCfg.name,
        meta: `${color.label} · Size ${entry.size} · Front: ${gfxMap.get(frontId)} · Back: ${gfxMap.get(backId)}${wagSuffix}`,
        colorLabel: color.label,
        unitPrice: pricing.unitPrice
      };
    }
    const p = state.catalog?.products?.find(x => x.id === entry.productId);
    if (!p) return null;
    const color = p.colors.find(c => c.id === entry.colorId) || p.colors[0];
    return {
      name: p.name,
      meta: `${color.label} · Size ${entry.size}${wagSuffix}`,
      colorLabel: color.label,
      unitPrice: roundMoney(p.price + wagUp)
    };
  }

  function renderCustomBuilder() {
    const mount = document.getElementById('customBuilder');
    const cfg = state.catalog?.customBuilder;
    const baseProduct = state.catalog?.products?.[0];
    if (!mount || !cfg || !baseProduct) return;

    const colors = baseProduct.colors;
    const sizes = baseProduct.sizes;
    const color = colors.find(c => c.id === state.custom.colorId) || colors[0];
    const wagCfg = getWagConfig();
    const pricing = customPricing(state.custom.frontGraphic, state.custom.backGraphic, state.custom.wagCode);
    const badge = document.getElementById('customPrintBadge');
    if (badge) badge.textContent = `${pricing.label} — ${money(pricing.unitPrice)}`;

    const fakeProduct = { name: cfg.name };
    mount.innerHTML = `
      <div class="wap-builder-preview">
        <div class="wap-builder-stage">
          <span class="wap-stage-label">Front</span>
          ${renderTeeSvg(fakeProduct, color, 'front', state.custom.frontGraphic, state.custom.wagCode)}
        </div>
        <div class="wap-builder-stage">
          <span class="wap-stage-label">Back</span>
          ${renderTeeSvg(fakeProduct, color, 'back', state.custom.backGraphic, state.custom.wagCode)}
        </div>
      </div>
      <div class="wap-builder-controls">
        <div class="wap-control-row">
          <span class="wap-control-label">Front Graphic</span>
          <div class="wap-graphic-grid">
            ${cfg.graphics.map(g => `
              <button type="button" class="wap-graphic-btn ${state.custom.frontGraphic === g.id ? 'active' : ''}"
                      data-custom-action="front" data-value="${esc(g.id)}"
                      data-testid="custom-front-${esc(g.id)}">${esc(g.label)}</button>
            `).join('')}
          </div>
        </div>
        <div class="wap-control-row">
          <span class="wap-control-label">Back Graphic</span>
          <div class="wap-graphic-grid">
            ${cfg.graphics.map(g => `
              <button type="button" class="wap-graphic-btn ${state.custom.backGraphic === g.id ? 'active' : ''}"
                      data-custom-action="back" data-value="${esc(g.id)}"
                      data-testid="custom-back-${esc(g.id)}">${esc(g.label)}</button>
            `).join('')}
          </div>
        </div>
        <div class="wap-control-row">
          <span class="wap-control-label">Color — ${esc(color.label)}</span>
          <div class="wap-swatches">
            ${colors.map(c => `
              <button type="button" class="wap-swatch ${c.id === color.id ? 'active' : ''}"
                      style="background:${esc(c.hex)}" title="${esc(c.label)}" aria-label="${esc(c.label)}"
                      data-custom-action="color" data-value="${esc(c.id)}"
                      data-testid="custom-color-${esc(c.id)}"></button>
            `).join('')}
          </div>
        </div>
        <div class="wap-control-row">
          <span class="wap-control-label">Size</span>
          <div class="wap-sizes">
            ${sizes.map(sz => `
              <button type="button" class="wap-size-btn ${state.custom.size === sz ? 'active' : ''}"
                      data-custom-action="size" data-value="${esc(sz)}">${esc(sz)}</button>
            `).join('')}
          </div>
        </div>
        <label class="wap-wag-toggle ${state.custom.wagCode ? 'active' : ''}">
          <input type="checkbox" ${state.custom.wagCode ? 'checked' : ''}
                 data-custom-action="wag" data-testid="custom-wag-toggle" />
          <span class="wap-wag-body">
            <span class="wap-wag-top">
              <span class="wap-wag-title">${esc(wagCfg.label)}</span>
              <span class="wap-wag-price">${esc(wagCfg.priceNote)}</span>
            </span>
            <span class="wap-wag-desc">Imprinted QR tag/label on item · logged in our verification DB.</span>
          </span>
        </label>
        <div class="wap-builder-summary">
          <span class="wap-mini-meta">${esc(pricing.label)}${state.custom.wagCode ? ' + WAG Code' : ''}</span>
          <strong>${money(pricing.unitPrice)}</strong>
        </div>
        <button type="button" class="wap-btn wap-btn-primary wap-btn-block wap-btn-lg"
                data-custom-action="add" data-testid="add-custom-tee">
          Add Custom Tee to Preview Cart — ${money(pricing.unitPrice)}
        </button>
      </div>
    `;
  }

  function getSelection(product) {
    if (!state.selections[product.id]) {
      state.selections[product.id] = {
        colorId: product.colors[0].id,
        size: product.sizes.includes('L') ? 'L' : product.sizes[0],
        side: 'front',
        wagCode: false
      };
    }
    return state.selections[product.id];
  }

  function calculateLocalTotals(stateCode, shippingMethod) {
    const items = state.cart.map(entry => {
      const info = resolveCartItemInfo(entry);
      if (!info) return null;
      const qty = Math.max(1, Math.min(25, Math.floor(Number(entry.quantity) || 1)));
      return {
        productId: entry.productId,
        name: info.name,
        colorLabel: info.meta,
        size: entry.size,
        quantity: qty,
        unitPrice: info.unitPrice,
        lineTotal: roundMoney(info.unitPrice * qty)
      };
    }).filter(Boolean);

    const subtotal = roundMoney(items.reduce((sum, i) => sum + i.lineTotal, 0));
    const shipOpt = state.catalog.shippingOptions.find(s => s.id === shippingMethod) || state.catalog.shippingOptions[0];
    const free = shipOpt.freeAbove !== null && shipOpt.freeAbove !== undefined && subtotal >= shipOpt.freeAbove;
    const shipping = free ? 0 : roundMoney(shipOpt.rate);
    const normState = String(stateCode || 'CO').toUpperCase();
    const taxRatePct = Number(state.catalog.stateTaxRates?.[normState] ?? 0);
    const tax = taxRatePct > 0 ? roundMoney(subtotal * (taxRatePct / 100)) : 0;
    const total = roundMoney(subtotal + shipping + tax);

    return {
      items,
      subtotal,
      shippingLabel: shipOpt.label,
      shipping,
      stateCode: normState,
      taxRatePct,
      tax,
      total
    };
  }

  function renderProductCard(product) {
    const sel = getSelection(product);
    const color = product.colors.find(c => c.id === sel.colorId) || product.colors[0];
    const singleSided = product.category === 'Stickers' || product.category === '3D Prints';
    const colorLabel = product.category === 'Stickers' ? 'Finish' : product.category === '3D Prints' ? 'Filament' : 'Color';
    const wagCfg = getWagConfig();
    const displayPrice = roundMoney(product.price + (sel.wagCode ? wagCfg.upcharge : 0));
    return `
      <article class="wap-card" data-product-id="${esc(product.id)}">
        <div class="wap-mockup-wrap">
          ${product.badge ? `<span class="wap-card-badge">${esc(product.badge)}</span>` : ''}
          ${singleSided ? '' : `
          <div class="wap-side-toggle" role="group" aria-label="Product view">
            <button type="button" class="wap-side-btn ${sel.side !== 'back' ? 'active' : ''}"
                    data-action="side" data-product="${esc(product.id)}" data-side="front"
                    data-testid="side-front-${esc(product.id)}">Front</button>
            <button type="button" class="wap-side-btn ${sel.side === 'back' ? 'active' : ''}"
                    data-action="side" data-product="${esc(product.id)}" data-side="back"
                    data-testid="side-back-${esc(product.id)}">Back</button>
          </div>`}
          ${renderProductGraphic(product, color, sel.side, sel.wagCode)}
        </div>
        <div class="wap-card-body">
          <div class="wap-card-top">
            <h3 class="wap-card-title">${esc(product.name)}</h3>
            <span class="wap-card-price">${money(product.price)}</span>
          </div>
          <p class="wap-card-desc">${esc(product.description)}</p>
          <div class="wap-card-spec">${esc(product.material)} · ${esc(product.fit)}</div>

          <div class="wap-control-row">
            <span class="wap-control-label">${colorLabel} — ${esc(color.label)}</span>
            <div class="wap-swatches">
              ${product.colors.map(c => `
                <button type="button" class="wap-swatch ${c.id === color.id ? 'active' : ''}"
                        style="background:${esc(c.hex)}"
                        title="${esc(c.label)}"
                        aria-label="${esc(c.label)}"
                        data-action="color" data-product="${esc(product.id)}" data-color="${esc(c.id)}"></button>
              `).join('')}
            </div>
          </div>

          <div class="wap-control-row">
            <span class="wap-control-label">Size</span>
            <div class="wap-sizes">
              ${product.sizes.map(sz => `
                <button type="button" class="wap-size-btn ${sz === sel.size ? 'active' : ''}"
                        data-action="size" data-product="${esc(product.id)}" data-size="${esc(sz)}">${esc(sz)}</button>
              `).join('')}
            </div>
          </div>

          <div class="wap-card-cta">
            <label class="wap-wag-toggle ${sel.wagCode ? 'active' : ''}" style="margin-bottom:10px">
              <input type="checkbox" ${sel.wagCode ? 'checked' : ''}
                     data-action="wag" data-product="${esc(product.id)}"
                     data-testid="wag-${esc(product.id)}" />
              <span class="wap-wag-body">
                <span class="wap-wag-top">
                  <span class="wap-wag-title">${esc(wagCfg.label)}</span>
                  <span class="wap-wag-price">${esc(wagCfg.priceNote)}</span>
                </span>
                <span class="wap-wag-desc">Imprinted QR tag/label on item · logged in our verification DB.</span>
              </span>
            </label>
            <button type="button" class="wap-btn wap-btn-primary wap-btn-block"
                    data-testid="add-${esc(product.id)}"
                    data-action="add" data-product="${esc(product.id)}">
              Add to Preview Cart — ${money(displayPrice)}
            </button>
            ${product.stlFile ? `<a class="wap-btn wap-btn-ghost wap-btn-block" style="margin-top:8px" href="./assets/stl/${esc(product.stlFile)}" download="${esc(product.stlFile)}" data-testid="stl-${esc(product.id)}">⬇ Download Free STL</a>` : ''}
          </div>
        </div>
      </article>
    `;
  }

  function renderProducts() {
    if (!state.catalog) return;
    const buckets = [
      ['productGrid', p => p.category === 'T-Shirts'],
      ['hatGrid', p => p.category === 'Hats'],
      ['bagGrid', p => p.category === 'Bags'],
      ['toteGrid', p => p.category === 'Totes'],
      ['stickerGrid', p => p.category === 'Stickers'],
      ['printGrid', p => p.category === '3D Prints']
    ];
    for (const [id, pred] of buckets) {
      const el = document.getElementById(id);
      if (el) el.innerHTML = state.catalog.products.filter(pred).map(renderProductCard).join('');
    }
  }

  function renderProviderStatus() {
    const grid = document.getElementById('providerStatusGrid');
    if (!grid) return;
    grid.innerHTML = `
      <div class="wap-provider-card">
        <div class="wap-provider-top">
          <h3>Stripe Checkout</h3>
          <span class="wap-status-pill wap-status-paused">Coming Soon</span>
        </div>
        <p>Card payments, Apple Pay, and Google Pay via hosted Stripe Checkout will open once print fulfillment goes live.</p>
      </div>
      <div class="wap-provider-card">
        <div class="wap-provider-top">
          <h3>PayPal Orders</h3>
          <span class="wap-status-pill wap-status-paused">Coming Soon</span>
        </div>
        <p>PayPal checkout with full itemized shipping and state sales tax breakdown will be enabled alongside Stripe.</p>
      </div>
      <div class="wap-provider-card">
        <div class="wap-provider-top">
          <h3>Live Ordering</h3>
          <span class="wap-status-pill wap-status-paused">Ordering Paused</span>
        </div>
        <p>This GitHub Pages storefront is currently in preview mode. No charges are processed and no orders are accepted yet.</p>
      </div>
    `;
  }

  function cartSubtotalValue() {
    if (!state.catalog) return 0;
    return state.cart.reduce((sum, item) => {
      const info = resolveCartItemInfo(item);
      return sum + (info ? info.unitPrice * item.quantity : 0);
    }, 0);
  }

  function renderCart() {
    const count = state.cart.reduce((s, i) => s + i.quantity, 0);
    document.getElementById('cartCountBadge').textContent = String(count);

    const subtotal = cartSubtotalValue();
    document.getElementById('cartSubtotal').textContent = money(subtotal);
    const threshold = state.catalog?.freeShippingThreshold ?? 65;
    const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
    document.getElementById('freeShipBar').style.width = `${pct}%`;
    document.getElementById('freeShipText').textContent = subtotal >= threshold
      ? 'Estimated order qualifies for free standard shipping!'
      : `Add ${money(threshold - subtotal)} more for free standard shipping`;

    document.getElementById('btnProceedCheckout').disabled = state.cart.length === 0;

    const list = document.getElementById('cartItems');
    if (state.cart.length === 0) {
      list.innerHTML = `<div class="wap-cart-empty">Your preview cart is empty.<br />Pick a World AI Police tee to estimate totals.</div>`;
      return;
    }

    list.innerHTML = state.cart.map((item, idx) => {
      const info = resolveCartItemInfo(item);
      if (!info) return '';
      return `
        <div class="wap-cart-item">
          <div>
            <div class="wap-cart-item-title">${esc(info.name)}</div>
            <div class="wap-cart-item-meta">${esc(info.meta)}</div>
            <div class="wap-cart-item-controls">
              <button type="button" class="wap-qty-btn" data-cart-action="dec" data-idx="${idx}" aria-label="Decrease quantity">−</button>
              <span>${item.quantity}</span>
              <button type="button" class="wap-qty-btn" data-cart-action="inc" data-idx="${idx}" aria-label="Increase quantity">+</button>
              <button type="button" class="wap-remove-btn" data-cart-action="remove" data-idx="${idx}">Remove</button>
            </div>
          </div>
          <div class="wap-cart-item-price">${money(info.unitPrice * item.quantity)}</div>
        </div>
      `;
    }).join('');
  }

  function openCart() {
    document.getElementById('cartBackdrop').classList.remove('hidden');
    document.getElementById('cartDrawer').classList.remove('hidden');
  }

  function closeCart() {
    document.getElementById('cartBackdrop').classList.add('hidden');
    document.getElementById('cartDrawer').classList.add('hidden');
  }

  function populateStates() {
    const sel = document.getElementById('custState');
    if (!sel || !state.catalog) return;
    const states = Object.keys(state.catalog.stateTaxRates || {}).sort();
    sel.innerHTML = states.map(code => `<option value="${code}" ${code === 'CO' ? 'selected' : ''}>${code}</option>`).join('');
  }

  function renderShippingOptions() {
    const wrap = document.getElementById('shippingOptions');
    if (!wrap || !state.catalog) return;
    const subtotal = cartSubtotalValue();
    wrap.innerHTML = state.catalog.shippingOptions.map(opt => {
      const free = opt.freeAbove !== null && subtotal >= opt.freeAbove;
      const active = opt.id === state.selectedShipping;
      return `
        <label class="wap-radio-opt ${active ? 'active' : ''}">
          <span class="wap-radio-left">
            <input type="radio" name="shippingMethod" value="${esc(opt.id)}" ${active ? 'checked' : ''} />
            <span><strong>${esc(opt.label)}</strong> <span class="wap-mini-meta">· ${esc(opt.eta)}</span></span>
          </span>
          <strong>${free ? 'FREE' : money(opt.rate)}</strong>
        </label>
      `;
    }).join('');
  }

  function renderPaymentNote() {
    const note = document.getElementById('paymentMethodNote');
    document.querySelectorAll('.wap-pay-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.provider === state.selectedProvider);
    });
    if (state.selectedProvider === 'paypal') {
      note.textContent = 'PayPal checkout is coming soon. Ordering is currently disabled on this preview page.';
    } else {
      note.textContent = 'Stripe card checkout is coming soon. Ordering is currently disabled on this preview page.';
    }
  }

  function refreshCheckoutTotals() {
    if (state.cart.length === 0) return;
    const stateCode = document.getElementById('custState').value || 'CO';
    const totals = calculateLocalTotals(stateCode, state.selectedShipping);

    document.getElementById('checkoutLineItems').innerHTML = totals.items.map(it => `
      <div class="wap-mini-row">
        <div>
          <strong>${esc(it.name)}</strong> × ${it.quantity}
          <div class="wap-mini-meta">${esc(it.colorLabel)}</div>
        </div>
        <span>${money(it.lineTotal)}</span>
      </div>
    `).join('');
    document.getElementById('coSubtotal').textContent = money(totals.subtotal);
    document.getElementById('coShipLabel').textContent = totals.shippingLabel;
    document.getElementById('coShipping').textContent = totals.shipping === 0 ? 'FREE' : money(totals.shipping);
    document.getElementById('coTaxLabel').textContent = `Sales Tax (${totals.stateCode} ${totals.taxRatePct}%)`;
    document.getElementById('coTax').textContent = money(totals.tax);
    document.getElementById('coTotal').textContent = money(totals.total);
  }

  function openCheckout() {
    closeCart();
    renderShippingOptions();
    renderPaymentNote();
    refreshCheckoutTotals();
    const submitBtn = document.getElementById('btnSubmitOrder');
    submitBtn.disabled = !state.catalog?.orderingEnabled;
    submitBtn.textContent = state.catalog?.orderingEnabled ? 'Place Order' : 'Ordering Disabled — Coming Soon';
    document.getElementById('checkoutModal').classList.remove('hidden');
  }

  function closeCheckout() {
    document.getElementById('checkoutModal').classList.add('hidden');
  }

  function applyTheme(theme) {
    const isLight = theme === 'light';
    if (isLight) document.documentElement.dataset.theme = 'light';
    else delete document.documentElement.dataset.theme;
    const btn = document.getElementById('btnThemeToggle');
    if (btn) {
      btn.textContent = isLight ? '🌙 Dark' : '☀ Light';
      btn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
    }
  }

  function wireEvents() {
    ['productGrid', 'hatGrid', 'bagGrid', 'toteGrid', 'stickerGrid', 'printGrid'].forEach(gridId => {
      const gridEl = document.getElementById(gridId);
      if (!gridEl) return;
      gridEl.addEventListener('change', e => {
        const cb = e.target.closest('input[data-action="wag"]');
        if (!cb) return;
        const product = state.catalog.products.find(p => p.id === cb.dataset.product);
        if (!product) return;
        getSelection(product).wagCode = cb.checked;
        renderProducts();
      });
      gridEl.addEventListener('click', e => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const productId = btn.dataset.product;
        const product = state.catalog.products.find(p => p.id === productId);
        if (!product) return;
        const sel = getSelection(product);

        if (btn.dataset.action === 'color') {
          sel.colorId = btn.dataset.color;
          renderProducts();
        } else if (btn.dataset.action === 'side') {
          sel.side = btn.dataset.side === 'back' ? 'back' : 'front';
          renderProducts();
        } else if (btn.dataset.action === 'size') {
          sel.size = btn.dataset.size;
          renderProducts();
        } else if (btn.dataset.action === 'add') {
          const wagOn = Boolean(sel.wagCode);
          const existing = state.cart.find(i =>
            i.productId === productId &&
            i.colorId === sel.colorId &&
            i.size === sel.size &&
            Boolean(i.wagCode) === wagOn
          );
          if (existing) existing.quantity += 1;
          else state.cart.push({ productId, colorId: sel.colorId, size: sel.size, wagCode: wagOn, quantity: 1 });
          saveCart();
          renderCart();
          const color = product.colors.find(c => c.id === sel.colorId) || product.colors[0];
          showToast(`Added ${product.name} (${color.label}, ${sel.size}${wagOn ? ' · WAG Code' : ''}) to preview cart.`);
        }
      });
    });

    document.getElementById('customBuilder')?.addEventListener('change', e => {
      const cb = e.target.closest('input[data-custom-action="wag"]');
      if (!cb) return;
      state.custom.wagCode = cb.checked;
      renderCustomBuilder();
    });
    document.getElementById('customBuilder')?.addEventListener('click', e => {
      const btn = e.target.closest('button[data-custom-action]');
      if (!btn) return;
      const action = btn.dataset.customAction;
      const value = btn.dataset.value;
      if (action === 'front') {
        state.custom.frontGraphic = value;
        renderCustomBuilder();
      } else if (action === 'back') {
        state.custom.backGraphic = value;
        renderCustomBuilder();
      } else if (action === 'color') {
        state.custom.colorId = value;
        renderCustomBuilder();
      } else if (action === 'size') {
        state.custom.size = value;
        renderCustomBuilder();
      } else if (action === 'add') {
        const cfg = state.catalog.customBuilder;
        const wagOn = Boolean(state.custom.wagCode);
        const existing = state.cart.find(i =>
          i.productId === cfg.productId &&
          i.colorId === state.custom.colorId &&
          i.size === state.custom.size &&
          i.frontGraphic === state.custom.frontGraphic &&
          i.backGraphic === state.custom.backGraphic &&
          Boolean(i.wagCode) === wagOn
        );
        if (existing) existing.quantity += 1;
        else state.cart.push({
          productId: cfg.productId,
          frontGraphic: state.custom.frontGraphic,
          backGraphic: state.custom.backGraphic,
          colorId: state.custom.colorId,
          size: state.custom.size,
          wagCode: wagOn,
          quantity: 1
        });
        saveCart();
        renderCart();
        showToast(`Added Custom World AI Police Tee${wagOn ? ' (WAG Code)' : ''} to preview cart.`);
      }
    });

    document.getElementById('cartItems').addEventListener('click', e => {
      const btn = e.target.closest('button[data-cart-action]');
      if (!btn) return;
      const idx = Number(btn.dataset.idx);
      const item = state.cart[idx];
      if (!item) return;
      if (btn.dataset.cartAction === 'inc') item.quantity += 1;
      else if (btn.dataset.cartAction === 'dec') {
        item.quantity -= 1;
        if (item.quantity <= 0) state.cart.splice(idx, 1);
      } else if (btn.dataset.cartAction === 'remove') state.cart.splice(idx, 1);
      saveCart();
      renderCart();
    });

    document.getElementById('btnCartOpen').addEventListener('click', openCart);
    document.getElementById('btnCartClose').addEventListener('click', closeCart);
    document.getElementById('cartBackdrop').addEventListener('click', closeCart);
    document.getElementById('btnProceedCheckout').addEventListener('click', openCheckout);
    document.getElementById('btnCheckoutClose').addEventListener('click', closeCheckout);
    document.getElementById('custState').addEventListener('change', refreshCheckoutTotals);
    document.getElementById('shippingOptions').addEventListener('change', e => {
      if (e.target.name === 'shippingMethod') {
        state.selectedShipping = e.target.value;
        renderShippingOptions();
        refreshCheckoutTotals();
      }
    });
    document.querySelector('.wap-pay-tabs').addEventListener('click', e => {
      const tab = e.target.closest('.wap-pay-tab');
      if (!tab) return;
      state.selectedProvider = tab.dataset.provider;
      renderPaymentNote();
    });
    document.getElementById('checkoutForm').addEventListener('submit', e => {
      e.preventDefault();
      showToast('Ordering is currently disabled on this preview page.');
    });
    document.getElementById('btnHeroCheckoutInfo').addEventListener('click', () => {
      document.getElementById('payments')?.scrollIntoView({ behavior: 'smooth' });
    });
    document.getElementById('btnThemeToggle')?.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(THEME_KEY, next); } catch {}
      applyTheme(next);
    });
    document.getElementById('btnTopCbt').addEventListener('click', () => {
      if (typeof window.onTopCbtClick === 'function') window.onTopCbtClick();
      else if (typeof window.openCbtCoachModal === 'function') window.openCbtCoachModal('recorder');
    });
  }

  async function init() {
    let savedTheme = 'dark';
    try { savedTheme = localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'; } catch {}
    applyTheme(savedTheme);
    const res = await fetch('./data/products.json');
    if (!res.ok) throw new Error(`Catalog load failed (${res.status}).`);
    state.catalog = await res.json();
    const banner = document.getElementById('previewBanner');
    if (banner && state.catalog.orderingNotice) {
      banner.innerHTML = `<strong>Preview Mode:</strong> ${esc(state.catalog.orderingNotice.replace(/^Preview Mode\s*—\s*/i, ''))}`;
    }
    renderProducts();
    renderCustomBuilder();
    renderProviderStatus();
    populateStates();
    renderCart();
    wireEvents();
  }

  init().catch(err => {
    console.error('World AI Police Swag preview init failed:', err);
    showToast('Could not load store catalog.');
  });
})();
