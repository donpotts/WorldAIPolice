(() => {
  const CART_KEY = 'wap-swag-preview-cart-v1';
  const state = {
    catalog: null,
    cart: loadCart(),
    selections: {},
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

  function teeGraphicSvg(graphic) {
    if (graphic === 'avatar-badge') {
      return `
        <image href="./assets/wap-avatar.png" x="108" y="88" width="84" height="84" clip-path="inset(0 round 16px)" />
        <text x="150" y="192" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="800" letter-spacing="1.6">WORLD AI POLICE</text>
        <text x="150" y="206" text-anchor="middle" fill="#38bdf8" font-size="8.5" font-weight="700" letter-spacing="1.4">ENFORCEMENT DIVISION</text>
      `;
    }
    if (graphic === 'zero-trust') {
      return `
        <rect x="92" y="92" width="116" height="96" rx="10" fill="rgba(14,165,233,0.12)" stroke="#38bdf8" stroke-width="2" />
        <text x="150" y="122" text-anchor="middle" fill="#f8fafc" font-size="15" font-weight="900" letter-spacing="0.8">NEVER</text>
        <text x="150" y="140" text-anchor="middle" fill="#f8fafc" font-size="15" font-weight="900" letter-spacing="0.8">TRUST.</text>
        <text x="150" y="160" text-anchor="middle" fill="#38bdf8" font-size="11.5" font-weight="800" letter-spacing="1">ALWAYS VERIFY</text>
        <line x1="112" y1="172" x2="188" y2="172" stroke="#f59e0b" stroke-width="2" />
      `;
    }
    if (graphic === 'lease-revoked') {
      return `
        <rect x="88" y="82" width="124" height="128" rx="8" fill="rgba(15,23,42,0.72)" stroke="#334155" stroke-width="1" />
        <path d="M88 94 V82 H100 M200 82 H212 V94 M212 198 V210 H200 M100 210 H88 V198" fill="none" stroke="#38bdf8" stroke-width="2" />
        <path d="M106 94 L112 96.5 V101 C112 104.5 109.5 107 106 108.2 C102.5 107 100 104.5 100 101 V96.5 Z" fill="#f59e0b" />
        <circle cx="106" cy="100.5" r="1.8" fill="#0f172a" />
        <text x="116" y="103.5" fill="#cbd5e1" font-size="6.8" font-weight="800" letter-spacing="0.9">INCIDENT SEAL · WAP</text>
        <line x1="98" y1="112" x2="202" y2="112" stroke="rgba(148,163,184,0.28)" stroke-width="1" />
        <g transform="rotate(-6 150 148)">
          <rect x="92" y="121" width="116" height="54" rx="6" fill="rgba(127,29,29,0.52)" stroke="#ef4444" stroke-width="3" />
          <rect x="96" y="125" width="108" height="46" rx="3.5" fill="none" stroke="#fca5a5" stroke-width="1" stroke-dasharray="3 2" opacity="0.88" />
          <text x="150" y="143" text-anchor="middle" fill="#ffffff" font-size="11.5" font-weight="900" letter-spacing="2.2">LEASE</text>
          <text x="150" y="159" text-anchor="middle" fill="#f87171" font-size="13.5" font-weight="900" letter-spacing="1.8">REVOKED</text>
          <text x="150" y="168.5" text-anchor="middle" fill="#fecaca" font-family="ui-monospace, Consolas, monospace" font-size="5.8" font-weight="700" letter-spacing="0.7">LEASE-8841 · #41 → #42</text>
        </g>
        <rect x="97" y="185" width="106" height="17" rx="8.5" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="1" />
        <circle cx="107" cy="193.5" r="2.8" fill="#10b981" />
        <text x="154" y="196.2" text-anchor="middle" fill="#a7f3d0" font-family="ui-monospace, Consolas, monospace" font-size="6.4" font-weight="800" letter-spacing="0.5">$0.00 MOVED · 0 CALLS</text>
      `;
    }
    return `
      <rect x="98" y="88" width="104" height="22" rx="5" fill="rgba(14,165,233,0.2)" stroke="#38bdf8" stroke-width="1.5" />
      <text x="150" y="103" text-anchor="middle" fill="#e0f2fe" font-size="8.5" font-weight="800" letter-spacing="1">POLICY GATE</text>
      <line x1="150" y1="110" x2="150" y2="122" stroke="#f59e0b" stroke-width="2" />
      <rect x="98" y="122" width="104" height="22" rx="5" fill="rgba(245,158,11,0.18)" stroke="#f59e0b" stroke-width="1.5" />
      <text x="150" y="137" text-anchor="middle" fill="#fef3c7" font-size="8.5" font-weight="800" letter-spacing="1">LEASE CHECK</text>
      <line x1="150" y1="144" x2="150" y2="156" stroke="#f59e0b" stroke-width="2" />
      <rect x="98" y="156" width="104" height="22" rx="5" fill="rgba(16,185,129,0.2)" stroke="#10b981" stroke-width="1.5" />
      <text x="150" y="171" text-anchor="middle" fill="#d1fae5" font-size="8.5" font-weight="800" letter-spacing="1">DIGEST APPROVAL</text>
      <line x1="150" y1="178" x2="150" y2="190" stroke="#f59e0b" stroke-width="2" />
      <text x="150" y="203" text-anchor="middle" fill="#94a3b8" font-size="8" font-weight="700" letter-spacing="1.4">AUDIT &amp; REPLAY LEDGER</text>
    `;
  }

  function renderTeeSvg(product, color) {
    return `
      <svg class="wap-tee-svg" viewBox="0 0 300 265" role="img" aria-label="${esc(product.name)} in ${esc(color.label)}">
        <path d="M96 24 L120 18 Q150 42 180 18 L204 24 L276 74 L244 124 L216 106 L216 246 L84 246 L84 106 L56 124 L24 74 Z"
              fill="${esc(color.hex)}" stroke="${esc(color.stroke)}" stroke-width="3" stroke-linejoin="round" />
        <path d="M120 18 Q150 50 180 18" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="4" />
        <line x1="86" y1="238" x2="214" y2="238" stroke="rgba(255,255,255,0.12)" stroke-width="1.5" stroke-dasharray="4 3" />
        ${teeGraphicSvg(product.graphic)}
      </svg>
    `;
  }

  function getSelection(product) {
    if (!state.selections[product.id]) {
      state.selections[product.id] = {
        colorId: product.colors[0].id,
        size: product.sizes.includes('L') ? 'L' : product.sizes[0]
      };
    }
    return state.selections[product.id];
  }

  function calculateLocalTotals(stateCode, shippingMethod) {
    const byId = new Map(state.catalog.products.map(p => [p.id, p]));
    const items = state.cart.map(entry => {
      const p = byId.get(entry.productId);
      if (!p) return null;
      const color = p.colors.find(c => c.id === entry.colorId) || p.colors[0];
      const qty = Math.max(1, Math.min(25, Math.floor(Number(entry.quantity) || 1)));
      const unitPrice = roundMoney(p.price);
      return {
        productId: p.id,
        name: p.name,
        colorLabel: color.label,
        size: entry.size,
        quantity: qty,
        unitPrice,
        lineTotal: roundMoney(unitPrice * qty)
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
            ${renderTeeSvg(product, color)}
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
    const byId = new Map(state.catalog.products.map(p => [p.id, p]));
    return state.cart.reduce((sum, item) => {
      const p = byId.get(item.productId);
      return sum + (p ? p.price * item.quantity : 0);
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

    const byId = new Map(state.catalog.products.map(p => [p.id, p]));
    list.innerHTML = state.cart.map((item, idx) => {
      const p = byId.get(item.productId);
      if (!p) return '';
      const color = p.colors.find(c => c.id === item.colorId) || p.colors[0];
      return `
        <div class="wap-cart-item">
          <div>
            <div class="wap-cart-item-title">${esc(p.name)}</div>
            <div class="wap-cart-item-meta">${esc(color.label)} · Size ${esc(item.size)}</div>
            <div class="wap-cart-item-controls">
              <button type="button" class="wap-qty-btn" data-cart-action="dec" data-idx="${idx}" aria-label="Decrease quantity">−</button>
              <span>${item.quantity}</span>
              <button type="button" class="wap-qty-btn" data-cart-action="inc" data-idx="${idx}" aria-label="Increase quantity">+</button>
              <button type="button" class="wap-remove-btn" data-cart-action="remove" data-idx="${idx}">Remove</button>
            </div>
          </div>
          <div class="wap-cart-item-price">${money(p.price * item.quantity)}</div>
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
          <div class="wap-mini-meta">${esc(it.colorLabel)} · ${esc(it.size)}</div>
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
    document.getElementById('btnTopCbt').addEventListener('click', () => {
      if (typeof window.onTopCbtClick === 'function') window.onTopCbtClick();
      else if (typeof window.openCbtCoachModal === 'function') window.openCbtCoachModal('recorder');
    });
  }

  async function init() {
    const res = await fetch('./data/products.json');
    if (!res.ok) throw new Error(`Catalog load failed (${res.status}).`);
    state.catalog = await res.json();
    const banner = document.getElementById('previewBanner');
    if (banner && state.catalog.orderingNotice) {
      banner.innerHTML = `<strong>Preview Mode:</strong> ${esc(state.catalog.orderingNotice.replace(/^Preview Mode\s*—\s*/i, ''))}`;
    }
    renderProducts();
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
