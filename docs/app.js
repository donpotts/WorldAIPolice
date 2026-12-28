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
      size: 'L'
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

  function renderTeeSvg(product, color, side = 'front', graphicOverride = null) {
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
      </svg>
    `;
  }

  function customPricing(frontGraphic, backGraphic) {
    const cfg = state.catalog?.customBuilder;
    if (!cfg) return { unitPrice: 34, label: 'Front + Back Combo' };
    const count = (frontGraphic !== 'none' ? 1 : 0) + (backGraphic !== 'none' ? 1 : 0);
    if (count === 2) return { unitPrice: roundMoney(cfg.doubleSidePrice), label: 'Front + Back Combo' };
    if (count === 1) return { unitPrice: roundMoney(cfg.singleSidePrice), label: 'Single-Side Print' };
    return { unitPrice: roundMoney(cfg.blankPrice), label: 'Blank Tee' };
  }

  function resolveCartItemInfo(entry) {
    const customCfg = state.catalog?.customBuilder;
    const baseProduct = state.catalog?.products?.[0];
    if (customCfg && entry.productId === customCfg.productId) {
      const colors = baseProduct?.colors || [];
      const color = colors.find(c => c.id === entry.colorId) || colors[0];
      const gfxMap = new Map((customCfg.graphics || []).map(g => [g.id, g.label]));
      const frontId = gfxMap.has(entry.frontGraphic) ? entry.frontGraphic : customCfg.defaultFrontGraphic;
      const backId = gfxMap.has(entry.backGraphic) ? entry.backGraphic : customCfg.defaultBackGraphic;
      const pricing = customPricing(frontId, backId);
      return {
        name: customCfg.name,
        meta: `${color.label} · Size ${entry.size} · Front: ${gfxMap.get(frontId)} · Back: ${gfxMap.get(backId)}`,
        colorLabel: color.label,
        unitPrice: pricing.unitPrice
      };
    }
    const p = state.catalog?.products?.find(x => x.id === entry.productId);
    if (!p) return null;
    const color = p.colors.find(c => c.id === entry.colorId) || p.colors[0];
    return {
      name: p.name,
      meta: `${color.label} · Size ${entry.size}`,
      colorLabel: color.label,
      unitPrice: roundMoney(p.price)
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
    const pricing = customPricing(state.custom.frontGraphic, state.custom.backGraphic);
    const badge = document.getElementById('customPrintBadge');
    if (badge) badge.textContent = `${pricing.label} — ${money(pricing.unitPrice)}`;

    const fakeProduct = { name: cfg.name };
    mount.innerHTML = `
      <div class="wap-builder-preview">
        <div class="wap-builder-stage">
          <span class="wap-stage-label">Front</span>
          ${renderTeeSvg(fakeProduct, color, 'front', state.custom.frontGraphic)}
        </div>
        <div class="wap-builder-stage">
          <span class="wap-stage-label">Back</span>
          ${renderTeeSvg(fakeProduct, color, 'back', state.custom.backGraphic)}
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
        <div class="wap-builder-summary">
          <span class="wap-mini-meta">${esc(pricing.label)}</span>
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
        side: 'front'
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

  function renderProducts() {
    const grid = document.getElementById('productGrid');
    if (!grid || !state.catalog) return;
    grid.innerHTML = state.catalog.products.map(product => {
      const sel = getSelection(product);
      const color = product.colors.find(c => c.id === sel.colorId) || product.colors[0];
      return `
        <article class="wap-card" data-product-id="${esc(product.id)}">
          <div class="wap-mockup-wrap">
            ${product.badge ? `<span class="wap-card-badge">${esc(product.badge)}</span>` : ''}
            <div class="wap-side-toggle" role="group" aria-label="Shirt view">
              <button type="button" class="wap-side-btn ${sel.side !== 'back' ? 'active' : ''}"
                      data-action="side" data-product="${esc(product.id)}" data-side="front"
                      data-testid="side-front-${esc(product.id)}">Front</button>
              <button type="button" class="wap-side-btn ${sel.side === 'back' ? 'active' : ''}"
                      data-action="side" data-product="${esc(product.id)}" data-side="back"
                      data-testid="side-back-${esc(product.id)}">Back</button>
            </div>
            ${renderTeeSvg(product, color, sel.side)}
          </div>
          <div class="wap-card-body">
            <div class="wap-card-top">
              <h3 class="wap-card-title">${esc(product.name)}</h3>
              <span class="wap-card-price">${money(product.price)}</span>
            </div>
            <p class="wap-card-desc">${esc(product.description)}</p>
            <div class="wap-card-spec">${esc(product.material)} · ${esc(product.fit)}</div>

            <div class="wap-control-row">
              <span class="wap-control-label">Color — ${esc(color.label)}</span>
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
              <button type="button" class="wap-btn wap-btn-primary wap-btn-block"
                      data-testid="add-${esc(product.id)}"
                      data-action="add" data-product="${esc(product.id)}">
                Add to Preview Cart — ${money(product.price)}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');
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
    document.getElementById('productGrid').addEventListener('click', e => {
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
        const existing = state.cart.find(i => i.productId === productId && i.colorId === sel.colorId && i.size === sel.size);
        if (existing) existing.quantity += 1;
        else state.cart.push({ productId, colorId: sel.colorId, size: sel.size, quantity: 1 });
        saveCart();
        renderCart();
        const color = product.colors.find(c => c.id === sel.colorId) || product.colors[0];
        showToast(`Added ${product.name} (${color.label}, ${sel.size}) to preview cart.`);
      }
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
        const existing = state.cart.find(i =>
          i.productId === cfg.productId &&
          i.colorId === state.custom.colorId &&
          i.size === state.custom.size &&
          i.frontGraphic === state.custom.frontGraphic &&
          i.backGraphic === state.custom.backGraphic
        );
        if (existing) existing.quantity += 1;
        else state.cart.push({
          productId: cfg.productId,
          frontGraphic: state.custom.frontGraphic,
          backGraphic: state.custom.backGraphic,
          colorId: state.custom.colorId,
          size: state.custom.size,
          quantity: 1
        });
        saveCart();
        renderCart();
        showToast('Added Custom World AI Police Tee to preview cart.');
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
