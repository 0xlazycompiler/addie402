// Addie402 landing page & live dashboard.
// Visual language: clean architectural grid + floating pill navbar + playful flat organic characters
// with crisp line-art props, rendered in the exact palette of the Addie402 demo video (final.mp4).

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

const DEMO_CART_SKUS = ["notebook", "pen", "instant-noodles", "bottled-water"];

const STORE_META = {
  "campus-corner": { accent: "#8db8ff", soft: "#eef4ff", short: "CC" },
  "dorm-depot": { accent: "#7a4cfc", soft: "#efeaff", short: "DD" },
  "study-supply": { accent: "#d99cf6", soft: "#fbf0ff", short: "SS" },
};

function renderStoreCards(storeViews) {
  const totals = storeViews.map((store) => {
    const cents = DEMO_CART_SKUS.reduce((sum, sku) => {
      const item = store.products.find((p) => p.sku === sku);
      return sum + (item ? item.priceCents : 0);
    }, 0);
    return { store, cents };
  });
  const cheapest = Math.min(...totals.map((t) => t.cents));

  return totals
    .map(({ store, cents }) => {
      const meta = STORE_META[store.storeId] ?? {
        accent: "#7a4cfc",
        soft: "#efeaff",
        short: "ST",
      };
      const isCheapest = cents === cheapest;
      const isOverDefault = cents > 8;
      const rows = store.products
        .map((p) => {
          const inCart = DEMO_CART_SKUS.includes(p.sku);
          return `<tr class="${inCart ? "in-cart" : ""}">
            <td>
              <span class="prod-name">${escapeHtml(p.name)}</span>
              ${inCart ? `<span class="cart-dot" title="In default demo cart"></span>` : ""}
            </td>
            <td class="mono sku">${escapeHtml(p.sku)}</td>
            <td class="num mono">${escapeHtml(p.priceUsd)}</td>
            <td class="num mono stock">${p.stock}</td>
          </tr>`;
        })
        .join("");

      return `<article class="store-card${isCheapest ? " is-winner" : ""}${isOverDefault ? " is-over" : ""}"
        data-store-id="${escapeHtml(store.storeId)}"
        data-store-name="${escapeHtml(store.name)}"
        data-total-cents="${cents}"
        style="--store-accent:${meta.accent};--store-soft:${meta.soft}">
        <div class="store-head">
          <div class="store-identity">
            <span class="store-chip">${escapeHtml(meta.short)}</span>
            <div>
              <h3>${escapeHtml(store.name)}</h3>
              <p class="store-tag">${escapeHtml(store.tagline)}</p>
            </div>
          </div>
          <div class="store-price">
            <span class="price-label">demo cart</span>
            <strong class="mono">$${(cents / 100).toFixed(2)}</strong>
          </div>
        </div>
        <div class="store-status-row">
          <span class="store-badge" data-status-badge>
            ${isCheapest ? "Cheapest within $0.08" : isOverDefault ? "Over $0.08 budget" : "Within $0.08 budget"}
          </span>
          <code class="store-id">${escapeHtml(store.storeId)}</code>
        </div>
        <div class="table-wrap">
          <table class="catalog-table">
            <thead>
              <tr><th>Product</th><th>SKU</th><th class="num">Price</th><th class="num">Stock</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </article>`;
    })
    .join("");
}

function renderOrderRows(orders) {
  if (!orders.length) {
    return `<tr class="empty-row"><td colspan="6">
      <div class="empty-state">
        <img src="/logo.png" alt="Addie mascot" class="empty-mascot">
        <div>
          <strong>No orders in the book yet.</strong>
          <p>Run <code>npm run agent</code> in a second terminal to send Addie shopping on Stellar testnet.</p>
        </div>
      </div>
    </td></tr>`;
  }
  return orders
    .map(
      (o) => `<tr>
        <td class="mono">${escapeHtml(o.orderId)}</td>
        <td>${escapeHtml(o.storeName)}</td>
        <td>${o.items.map((i) => `<span class="item-pill">${escapeHtml(i.sku)} ×${i.qty}</span>`).join(" ")}</td>
        <td class="num mono">${escapeHtml(o.totalUsd)}</td>
        <td><span class="status-pill">${escapeHtml(o.status)}</span></td>
        <td class="mono">${escapeHtml(o.agentId ?? "—")}</td>
      </tr>`,
    )
    .join("");
}

export function renderLandingPage({ storeViews, orders, network }) {
  const initialJson = JSON.stringify(
    storeViews.map((s) => ({
      storeId: s.storeId,
      name: s.name,
      totalCents: DEMO_CART_SKUS.reduce((sum, sku) => {
        const item = s.products.find((p) => p.sku === sku);
        return sum + (item ? item.priceCents : 0);
      }, 0),
    })),
  ).replace(/</g, "\\u003c");

  const storeCardsHtml = renderStoreCards(storeViews);
  const orderRowsHtml = renderOrderRows(orders);
  const safeNetwork = escapeHtml(network);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Addie402 — Addie adds it, pays for it, done.</title>
  <meta name="description" content="An AI-only checkout lane for ordinary stores. Compare campus stores, enforce hard budgets, and settle over x402 on Stellar.">
  <link rel="icon" href="/logo.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    :root {
      /* Exact palette extracted from final.mp4 & docs/logo.png */
      --violet: #7a4cfc;
      --violet-hover: #6e48e8;
      --indigo: #562ed3;
      --lilac: #af96fe;
      --lilac-glow: #a98ffe;
      --lavender-bg: #f2eef9;
      --lavender-card: #e9e4fe;
      --cream: #fcfaf0;
      --sky: #8db8ff;
      --orchid: #e6a8f5;
      --white: #ffffff;
      --surface: #f8f7fc;
      --ink: #171329;
      --ink-soft: #2e2647;
      --muted: #635b7a;
      --grid-line: rgba(122, 76, 252, 0.08);
      --border: rgba(23, 19, 41, 0.08);
      --border-strong: rgba(122, 76, 252, 0.22);
      --shadow-pill: 0 8px 32px rgba(86, 46, 211, 0.08), 0 1px 2px rgba(23, 19, 41, 0.05);
      --shadow-card: 0 18px 48px rgba(86, 46, 211, 0.08), 0 2px 6px rgba(23, 19, 41, 0.04);
      --shadow-float: 0 26px 70px rgba(86, 46, 211, 0.16), 0 6px 20px rgba(23, 19, 41, 0.06);
      --font-sans: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      --font-script: "Caveat", cursive;
      --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
      --radius-pill: 999px;
      --radius-lg: 28px;
      --radius-md: 20px;
    }

    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; -webkit-font-smoothing: antialiased; }
    body {
      margin: 0;
      font-family: var(--font-sans);
      color: var(--ink);
      background-color: #fbfaff;
      background-image:
        linear-gradient(to right, var(--grid-line) 1px, transparent 1px),
        linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px);
      background-size: 72px 72px;
      background-position: top center;
      line-height: 1.55;
      overflow-x: hidden;
    }

    a { color: inherit; text-decoration: none; }
    button { font-family: inherit; cursor: pointer; }
    img, svg { display: block; max-width: 100%; }
    code, pre, .mono { font-family: var(--font-mono); }

    .container {
      width: min(1180px, calc(100% - 2rem));
      margin-inline: auto;
    }

    /* ── Floating Pill Navbar (Koora signature) ── */
    .nav-wrap {
      position: fixed;
      top: 16px;
      left: 0;
      right: 0;
      z-index: 60;
      padding: 0 1rem;
      pointer-events: none;
    }
    .navbar {
      pointer-events: auto;
      max-width: 1120px;
      margin: 0 auto;
      height: 62px;
      padding: 0 10px 0 16px;
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 1rem;
      background: rgba(255, 255, 255, 0.9);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid var(--border);
      border-radius: var(--radius-pill);
      box-shadow: var(--shadow-pill);
      transition: box-shadow 0.25s ease, transform 0.25s ease;
    }
    .navbar.scrolled {
      box-shadow: 0 14px 40px rgba(86, 46, 211, 0.12), 0 1px 3px rgba(23, 19, 41, 0.06);
    }
    .nav-links {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1.5rem;
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--ink-soft);
    }
    .nav-links a {
      position: relative;
      padding: 6px 2px;
      transition: color 0.18s ease;
      white-space: nowrap;
    }
    .nav-links a:hover { color: var(--violet); }
    .nav-brand {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 1.3rem;
      font-weight: 800;
      letter-spacing: -0.04em;
      color: var(--ink);
      justify-self: start;
    }
    .nav-brand img {
      width: 30px;
      height: 30px;
      border-radius: 9px;
      box-shadow: 0 4px 12px rgba(122, 76, 252, 0.28);
    }
    .nav-brand .accent-dot { color: var(--violet); }
    .nav-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 0.5rem;
    }
    .mobile-toggle {
      display: none;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 1px solid var(--border);
      background: var(--white);
      color: var(--ink);
      align-items: center;
      justify-content: center;
    }
    .mobile-drawer {
      display: none;
      pointer-events: auto;
      max-width: 1120px;
      margin: 8px auto 0;
      background: rgba(255, 255, 255, 0.96);
      backdrop-filter: blur(14px);
      border: 1px solid var(--border);
      border-radius: 24px;
      padding: 1rem 1.25rem;
      box-shadow: var(--shadow-card);
      flex-direction: column;
      gap: 0.5rem;
    }
    .mobile-drawer.open { display: flex; }
    .mobile-drawer a {
      padding: 0.55rem 0.5rem;
      font-weight: 600;
      border-radius: 12px;
    }
    .mobile-drawer a:hover { background: var(--lavender-bg); color: var(--violet); }

    /* ── Tactile Pill Buttons ── */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      height: 42px;
      padding: 0 18px;
      border-radius: var(--radius-pill);
      font-size: 0.9rem;
      font-weight: 700;
      border: 1px solid transparent;
      white-space: nowrap;
      transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease, color 0.2s ease;
    }
    .btn:active { transform: scale(0.97); }
    .btn-lg { height: 50px; padding: 0 26px; font-size: 0.96rem; }
    .btn-icon { width: 42px; padding: 0; }
    .btn-icon svg { width: 19px; height: 19px; }
    .btn-dark {
      background: var(--ink);
      color: var(--white);
      box-shadow: 0 8px 20px rgba(23, 19, 41, 0.16);
    }
    .btn-dark:hover {
      background: var(--violet);
      transform: translateY(-2px);
      box-shadow: 0 12px 26px rgba(122, 76, 252, 0.3);
    }
    .btn-violet {
      background: var(--violet);
      color: var(--white);
      box-shadow: 0 8px 22px rgba(122, 76, 252, 0.28);
    }
    .btn-violet:hover {
      background: var(--indigo);
      transform: translateY(-2px);
    }
    .btn-light {
      background: var(--white);
      color: var(--ink);
      border-color: var(--border);
      box-shadow: 0 4px 14px rgba(23, 19, 41, 0.04);
    }
    .btn-light:hover {
      border-color: var(--border-strong);
      color: var(--violet);
      transform: translateY(-2px);
    }
    .btn svg { width: 17px; height: 17px; flex-shrink: 0; }

    /* ── Hero Section ── */
    .hero {
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 112px 0 0;
      text-align: center;
      overflow: hidden;
    }
    .hero-glow {
      position: absolute;
      inset: -120px auto auto 50%;
      transform: translateX(-50%);
      width: min(920px, 120vw);
      height: 520px;
      background:
        radial-gradient(circle at 30% 40%, rgba(169, 143, 254, 0.22), transparent 55%),
        radial-gradient(circle at 72% 35%, rgba(141, 184, 255, 0.2), transparent 55%),
        radial-gradient(circle at 52% 65%, rgba(230, 168, 245, 0.16), transparent 60%);
      filter: blur(24px);
      pointer-events: none;
      z-index: 0;
    }
    .hero-inner {
      position: relative;
      z-index: 2;
      max-width: 820px;
      margin: auto;
      padding-bottom: clamp(18px, 3svh, 36px);
    }
    .hero h1 {
      margin: 0;
      font-size: clamp(2.8rem, min(7vw, 10.5svh), 5.2rem);
      font-weight: 800;
      line-height: 1.02;
      letter-spacing: -0.045em;
      color: var(--ink);
    }
    .hero h1 .pill-word {
      display: inline-block;
      background: var(--violet);
      color: var(--white);
      padding: 0.02em 0.34em 0.1em;
      border-radius: 999px;
      box-shadow: 0 14px 34px rgba(122, 76, 252, 0.3);
      transform: rotate(-1deg);
      margin: 0 0.04em;
    }
    .hero-sub {
      max-width: 560px;
      margin: clamp(0.9rem, 2.2svh, 1.5rem) auto clamp(1.2rem, 2.8svh, 2rem);
      font-size: clamp(0.98rem, 1.7vw, 1.13rem);
      color: var(--muted);
      line-height: 1.58;
    }
    .hero-ctas {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 0.85rem;
    }

    /* ── Playful Organic Character Row (Koora-inspired, video palette!) ── */
    .mascot-stage {
      position: relative;
      z-index: 2;
      width: 100%;
      max-width: 1120px;
      margin: 0 auto;
      padding: 0 1rem;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      align-items: end;
      gap: clamp(0.75rem, 2vw, 1.8rem);
    }
    .blob-char {
      display: flex;
      align-items: flex-end;
      justify-content: center;
      transform-origin: bottom center;
      animation: gentle-bob 5.2s ease-in-out infinite;
      transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
      cursor: pointer;
    }
    .blob-char:nth-child(2) { animation-delay: -1.3s; }
    .blob-char:nth-child(3) { animation-delay: -2.6s; }
    .blob-char:nth-child(4) { animation-delay: -3.9s; }
    .blob-char:hover {
      animation-play-state: paused;
      transform: translateY(-10px) scale(1.04);
    }
    .blob-char:hover .prop-wiggle {
      transform: rotate(-8deg);
    }
    .prop-wiggle {
      transform-box: fill-box;
      transform-origin: center;
      transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .blob-char svg {
      width: 100%;
      max-width: 245px;
      height: auto;
      overflow: visible;
    }
    @media (min-width: 821px) {
      .hero {
        min-height: 100svh;
        padding-top: clamp(92px, 11svh, 118px);
      }
      .blob-char svg {
        width: auto;
        height: clamp(135px, 24svh, 215px);
        max-width: 100%;
      }
    }
    @keyframes gentle-bob {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-7px); }
    }

    /* ── Section Shared Chrome ── */
    section { scroll-margin-top: 96px; }
    .band-lavender {
      position: relative;
      background: linear-gradient(180deg, var(--lavender-bg) 0%, #f6f3fc 100%);
      border-top: 1px solid rgba(122, 76, 252, 0.1);
      border-bottom: 1px solid rgba(122, 76, 252, 0.1);
      padding: 84px 0 92px;
    }
    .band-grid {
      padding: 88px 0;
    }
    .section-head {
      text-align: center;
      max-width: 680px;
      margin: 0 auto 44px;
    }
    .eyebrow-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 6px 14px;
      border-radius: var(--radius-pill);
      background: var(--lavender-card);
      color: var(--indigo);
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0.02em;
      margin-bottom: 1rem;
      border: 1px solid rgba(122, 76, 252, 0.14);
    }
    .eyebrow-pill .live-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--violet);
      box-shadow: 0 0 0 4px rgba(122, 76, 252, 0.2);
      animation: pulse 2s ease-in-out infinite;
    }
    @keyframes pulse {
      0%, 100% { box-shadow: 0 0 0 3px rgba(122, 76, 252, 0.2); }
      50% { box-shadow: 0 0 0 7px rgba(122, 76, 252, 0.05); }
    }
    .section-head h2 {
      margin: 0;
      font-size: clamp(2rem, 4.4vw, 3.2rem);
      font-weight: 800;
      line-height: 1.08;
      letter-spacing: -0.04em;
      color: var(--ink);
    }
    .script-accent {
      font-family: var(--font-script);
      font-weight: 700;
      color: var(--violet);
      font-size: 1.24em;
      letter-spacing: 0;
      padding-left: 0.1em;
    }
    .section-head p {
      margin: 0.9rem auto 0;
      font-size: 1.05rem;
      color: var(--muted);
    }

    /* ── Sneak Peek Autoplay Video Showcase ── */
    .video-shell {
      position: relative;
      max-width: 980px;
      margin: 0 auto;
    }
    .video-glow {
      position: absolute;
      inset: 18px -24px -18px;
      background: radial-gradient(ellipse at center, rgba(122, 76, 252, 0.26), rgba(169, 143, 254, 0.14) 45%, transparent 72%);
      filter: blur(28px);
      pointer-events: none;
      z-index: 0;
    }
    .video-frame {
      position: relative;
      z-index: 1;
      background: var(--white);
      border: 1px solid rgba(122, 76, 252, 0.16);
      border-radius: var(--radius-lg);
      padding: 12px;
      box-shadow: var(--shadow-float);
    }
    .video-chrome {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 2px 8px 10px;
      font-size: 0.8rem;
      color: var(--muted);
      font-weight: 600;
    }
    .win-dots { display: flex; gap: 7px; align-items: center; }
    .win-dots span { width: 10px; height: 10px; border-radius: 50%; background: var(--lavender-card); }
    .win-dots span:nth-child(1) { background: var(--orchid); }
    .win-dots span:nth-child(2) { background: var(--lilac); }
    .win-dots span:nth-child(3) { background: var(--sky); }
    .video-url-pill {
      padding: 3px 12px;
      border-radius: var(--radius-pill);
      background: var(--surface);
      border: 1px solid var(--border);
      font-family: var(--font-mono);
      font-size: 0.75rem;
      color: var(--ink-soft);
    }
    .video-stage {
      position: relative;
      aspect-ratio: 16 / 9;
      border-radius: 18px;
      overflow: hidden;
      background: var(--lavender-bg);
    }
    .video-stage video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .sound-cta {
      position: absolute;
      top: 14px;
      right: 14px;
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 8px 14px;
      border-radius: var(--radius-pill);
      border: 1px solid rgba(255, 255, 255, 0.35);
      background: rgba(23, 19, 41, 0.72);
      backdrop-filter: blur(10px);
      color: var(--white);
      font-size: 0.8rem;
      font-weight: 700;
      transition: background 0.18s ease, transform 0.18s ease;
    }
    .sound-cta:hover { background: var(--violet); transform: scale(1.03); }
    .video-controls {
      margin-top: 10px;
      padding: 8px 12px;
      border-radius: 16px;
      background: var(--surface);
      border: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .ctrl-btn {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 1px solid var(--border);
      background: var(--white);
      color: var(--ink);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
    }
    .ctrl-btn:hover { background: var(--violet); color: var(--white); border-color: var(--violet); }
    .ctrl-btn svg { width: 15px; height: 15px; }
    .scrubber {
      flex: 1;
      height: 8px;
      border-radius: 999px;
      background: var(--lavender-card);
      position: relative;
      cursor: pointer;
      overflow: hidden;
    }
    .scrubber-fill {
      height: 100%;
      width: 0%;
      border-radius: 999px;
      background: linear-gradient(90deg, var(--violet), var(--lilac));
      transition: width 0.08s linear;
    }
    .time-readout {
      font-family: var(--font-mono);
      font-size: 0.78rem;
      color: var(--muted);
      min-width: 78px;
      text-align: right;
    }
    .chapters {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.5rem;
      margin-top: 20px;
    }
    .chapter-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 7px 14px;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border);
      background: var(--white);
      color: var(--ink-soft);
      font-size: 0.82rem;
      font-weight: 600;
      box-shadow: 0 4px 12px rgba(86, 46, 211, 0.05);
      transition: all 0.18s ease;
    }
    .chapter-chip .ch-time {
      font-family: var(--font-mono);
      font-size: 0.74rem;
      color: var(--violet);
      background: var(--lavender-card);
      padding: 1px 6px;
      border-radius: 999px;
    }
    .chapter-chip:hover, .chapter-chip.active {
      border-color: var(--violet);
      color: var(--indigo);
      transform: translateY(-1px);
      background: #fdfcff;
      box-shadow: 0 8px 18px rgba(122, 76, 252, 0.14);
    }

    /* ── Polaroid Story Cards (direct nod to video frame 09!) ── */
    .polaroid-stage {
      position: relative;
      max-width: 1020px;
      margin: 18px auto 0;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 2rem;
      align-items: center;
    }
    .polaroid-threads {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 0;
    }
    .polaroid {
      position: relative;
      z-index: 1;
      background: var(--white);
      padding: 18px 18px 22px;
      border-radius: 10px;
      border: 1px solid rgba(23, 19, 41, 0.06);
      box-shadow: 0 20px 50px rgba(86, 46, 211, 0.1), 0 3px 10px rgba(23, 19, 41, 0.04);
      text-align: center;
      transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.3s ease;
    }
    .polaroid:nth-child(2) { transform: rotate(-2.4deg); }
    .polaroid:nth-child(3) { transform: rotate(1.6deg) translateY(10px); }
    .polaroid:nth-child(4) { transform: rotate(-1.5deg) translateY(20px); }
    .polaroid:hover {
      transform: rotate(0deg) translateY(-8px) scale(1.03);
      box-shadow: 0 28px 65px rgba(86, 46, 211, 0.18);
      z-index: 3;
    }
    .pin {
      position: absolute;
      top: -9px;
      left: 50%;
      transform: translateX(-50%);
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: var(--violet);
      box-shadow: 0 4px 10px rgba(86, 46, 211, 0.45), inset -2px -3px 0 rgba(23, 19, 41, 0.16);
    }
    .polaroid-inner {
      background: var(--lavender-card);
      border-radius: 8px;
      padding: 28px 16px;
      min-height: 170px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
    }
    .polaroid-inner .p-kicker {
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--ink-soft);
    }
    .polaroid-inner .p-big {
      font-size: 2.3rem;
      font-weight: 800;
      letter-spacing: -0.04em;
      color: var(--violet);
      line-height: 1.1;
    }
    .polaroid-inner .p-note {
      font-size: 0.86rem;
      color: var(--ink);
      font-weight: 500;
    }
    .polaroid-caption {
      margin: 16px 0 0;
      font-family: var(--font-script);
      font-size: 1.75rem;
      font-weight: 700;
      color: var(--ink);
      line-height: 1;
    }

    /* ── Interactive Prompt Bar Simulator (video frame 07/08!) ── */
    .prompt-sim {
      max-width: 720px;
      margin: 0 auto 38px;
      background: var(--white);
      border: 1px solid rgba(122, 76, 252, 0.18);
      border-radius: var(--radius-lg);
      padding: 16px 18px;
      box-shadow: var(--shadow-card);
    }
    .prompt-bar {
      display: flex;
      align-items: center;
      gap: 0.85rem;
      padding: 8px 8px 8px 12px;
      border-radius: var(--radius-pill);
      background: var(--surface);
      border: 1px solid var(--border);
    }
    .prompt-bar img { width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0; }
    .prompt-text {
      flex: 1;
      font-size: 1rem;
      font-weight: 600;
      color: var(--ink);
    }
    .prompt-text strong { color: var(--violet); }
    .prompt-send {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: none;
      background: var(--violet);
      color: var(--white);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: transform 0.18s ease, background 0.18s ease;
    }
    .prompt-send:hover { background: var(--indigo); transform: scale(1.06); }
    .budget-controls {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-top: 14px;
      padding: 0 6px;
      flex-wrap: wrap;
    }
    .budget-controls label {
      font-size: 0.84rem;
      font-weight: 700;
      color: var(--muted);
    }
    .budget-controls input[type="range"] {
      flex: 1;
      min-width: 160px;
      accent-color: var(--violet);
      cursor: pointer;
    }
    .sim-result {
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--indigo);
      margin-top: 10px;
      padding: 8px 12px;
      border-radius: 12px;
      background: var(--lavender-bg);
      text-align: center;
    }
    .sim-result.refused {
      background: #fff1f2;
      color: #be123c;
    }

    /* ── Stores Grid ── */
    .stores-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.25rem;
    }
    .store-card {
      background: var(--white);
      border: 1px solid var(--border);
      border-radius: 24px;
      padding: 1.35rem;
      box-shadow: var(--shadow-card);
      transition: transform 0.22s ease, border-color 0.22s ease, opacity 0.22s ease, box-shadow 0.22s ease;
    }
    .store-card:hover { transform: translateY(-4px); }
    .store-card.is-winner {
      border-color: var(--violet);
      box-shadow: 0 22px 54px rgba(122, 76, 252, 0.16);
    }
    .store-card.is-over {
      opacity: 0.72;
    }
    .store-card.is-over:hover { opacity: 1; }
    .store-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 0.75rem;
    }
    .store-identity { display: flex; gap: 0.7rem; align-items: center; }
    .store-chip {
      width: 40px;
      height: 40px;
      border-radius: 14px;
      background: var(--store-accent);
      color: var(--white);
      font-weight: 800;
      font-size: 0.85rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .store-card h3 { margin: 0; font-size: 1.08rem; letter-spacing: -0.02em; }
    .store-tag { margin: 2px 0 0; font-size: 0.8rem; color: var(--muted); }
    .store-price { text-align: right; flex-shrink: 0; }
    .price-label { display: block; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); font-weight: 700; }
    .store-price strong { font-size: 1.5rem; color: var(--ink); letter-spacing: -0.03em; }
    .store-card.is-winner .store-price strong { color: var(--violet); }
    .store-status-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      margin: 0.9rem 0 0.75rem;
      padding-bottom: 0.75rem;
      border-bottom: 1px dashed rgba(23, 19, 41, 0.1);
    }
    .store-badge {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: var(--radius-pill);
      font-size: 0.75rem;
      font-weight: 700;
      background: var(--store-soft);
      color: var(--ink-soft);
    }
    .store-card.is-winner .store-badge {
      background: var(--violet);
      color: var(--white);
    }
    .store-card.is-over .store-badge {
      background: #fff1f2;
      color: #be123c;
    }
    .store-id {
      font-size: 0.72rem;
      color: var(--muted);
      background: var(--surface);
      padding: 2px 7px;
      border-radius: 6px;
    }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; }
    th, td {
      padding: 0.45rem 0.35rem;
      border-bottom: 1px solid rgba(23, 19, 41, 0.06);
      text-align: left;
      font-size: 0.84rem;
    }
    th {
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--muted);
      font-weight: 700;
    }
    td.num, th.num { text-align: right; }
    tbody tr:last-child td { border-bottom: none; }
    .catalog-table tr.in-cart .prod-name { font-weight: 700; color: var(--ink); }
    .cart-dot {
      display: inline-block;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--violet);
      margin-left: 5px;
      vertical-align: middle;
    }
    .sku { font-size: 0.73rem; color: var(--muted); }
    .stock { color: var(--muted); }
    .cart-legend {
      margin-top: 1.1rem;
      text-align: center;
      font-size: 0.82rem;
      color: var(--muted);
    }

    /* ── Live Orders Card ── */
    .panel-card {
      background: var(--white);
      border: 1px solid var(--border);
      border-radius: 26px;
      padding: 1.5rem;
      box-shadow: var(--shadow-card);
    }
    .panel-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
      margin-bottom: 1rem;
    }
    .panel-top h3 { margin: 0; font-size: 1.25rem; letter-spacing: -0.02em; }
    .empty-state {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      padding: 1.8rem 1rem;
      text-align: left;
      flex-wrap: wrap;
    }
    .empty-mascot { width: 52px; height: 52px; border-radius: 16px; }
    .empty-state p { margin: 0.2rem 0 0; color: var(--muted); font-size: 0.9rem; }
    .empty-state code {
      background: var(--lavender-card);
      color: var(--indigo);
      padding: 2px 7px;
      border-radius: 6px;
      font-size: 0.84em;
    }
    .status-pill {
      display: inline-block;
      padding: 3px 10px;
      border-radius: var(--radius-pill);
      background: var(--lavender-card);
      color: var(--indigo);
      font-size: 0.76rem;
      font-weight: 700;
    }
    .item-pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 8px;
      background: var(--surface);
      font-size: 0.76rem;
      font-family: var(--font-mono);
      margin: 1px 0;
    }

    /* ── Roadmap & Terminal Tutorial ── */
    .roadmap-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.25rem;
      margin-bottom: 2.5rem;
    }
    .road-card {
      background: var(--white);
      border: 1px solid var(--border);
      border-radius: 24px;
      padding: 1.5rem;
      box-shadow: var(--shadow-card);
    }
    .road-phase {
      display: inline-block;
      padding: 4px 12px;
      border-radius: var(--radius-pill);
      font-size: 0.76rem;
      font-weight: 700;
      margin-bottom: 0.9rem;
    }
    .road-card:nth-child(1) .road-phase { background: var(--violet); color: var(--white); }
    .road-card:nth-child(2) .road-phase { background: var(--lavender-card); color: var(--indigo); }
    .road-card:nth-child(3) .road-phase { background: #eef4ff; color: #2b55a8; }
    .road-card h3 { margin: 0 0 0.5rem; font-size: 1.15rem; }
    .road-card p { margin: 0; font-size: 0.92rem; color: var(--muted); }

    .terminal-card {
      background: var(--ink);
      color: #f4f1ff;
      border-radius: 24px;
      padding: 1.25rem 1.4rem;
      box-shadow: var(--shadow-float);
      border: 1px solid rgba(169, 143, 254, 0.22);
    }
    .terminal-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
      padding-bottom: 0.75rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      font-size: 0.82rem;
      color: var(--lilac);
      font-family: var(--font-mono);
    }
    .copy-btn {
      padding: 5px 12px;
      border-radius: var(--radius-pill);
      border: 1px solid rgba(175, 150, 254, 0.35);
      background: rgba(122, 76, 252, 0.22);
      color: var(--white);
      font-size: 0.75rem;
      font-weight: 600;
      transition: background 0.18s ease;
    }
    .copy-btn:hover { background: var(--violet); }
    .terminal-card pre {
      margin: 0;
      font-size: 0.86rem;
      line-height: 1.75;
      overflow-x: auto;
    }
    .t-prompt { color: var(--lilac); }
    .t-comment { color: #8c82ab; }

    /* ── Interactive Editorial Footer (sticker-trail style × Addie402 video palette) ── */
    .site-footer {
      position: relative;
      overflow: hidden;
      background: var(--white);
      border-top: 1px solid rgba(23, 19, 41, 0.08);
      padding: 40px 0 36px;
      user-select: none;
    }
    .footer-inner {
      position: relative;
      z-index: 2;
    }
    .footer-sticker-layer {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
      z-index: 3;
    }
    .trail-sticker {
      position: absolute;
      width: 68px;
      height: 68px;
      margin-left: -34px;
      margin-top: -34px;
      pointer-events: none;
      will-change: transform, opacity;
      filter: drop-shadow(0 8px 18px rgba(86, 46, 211, 0.16));
      animation: sticker-pop 1.15s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    @keyframes sticker-pop {
      0% {
        opacity: 0;
        transform: translate(0, 8px) rotate(var(--rot, 0deg)) scale(0.35);
      }
      18% {
        opacity: 1;
        transform: translate(0, 0) rotate(var(--rot, 0deg)) scale(1.08);
      }
      32% {
        opacity: 1;
        transform: translate(0, -4px) rotate(var(--rot, 0deg)) scale(1);
      }
      72% {
        opacity: 0.95;
        transform: translate(var(--dx, 0px), -14px) rotate(calc(var(--rot, 0deg) + 6deg)) scale(0.96);
      }
      100% {
        opacity: 0;
        transform: translate(var(--dx, 0px), -28px) rotate(calc(var(--rot, 0deg) + 12deg)) scale(0.75);
      }
    }
    .footer-top-bar {
      display: flex;
      justify-content: center;
      margin-bottom: 52px;
    }
    .footer-mini-nav {
      display: inline-flex;
      align-items: center;
      background: var(--lavender-bg);
      border: 1px solid rgba(122, 76, 252, 0.12);
      border-radius: 14px;
      padding: 4px;
      gap: 2px;
      flex-wrap: wrap;
      justify-content: center;
    }
    .footer-mini-nav a {
      padding: 7px 18px;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--ink-soft);
      border-radius: 10px;
      position: relative;
      transition: background 0.18s ease, color 0.18s ease;
    }
    .footer-mini-nav a + a::before {
      content: "";
      position: absolute;
      left: -2px;
      top: 26%;
      bottom: 26%;
      width: 1px;
      background: rgba(23, 19, 41, 0.1);
    }
    .footer-mini-nav a:hover {
      background: var(--white);
      color: var(--violet);
    }
    .footer-mini-nav a:hover::before,
    .footer-mini-nav a:hover + a::before {
      opacity: 0;
    }
    .footer-newsletter {
      max-width: 600px;
      margin: 0 auto 64px;
      user-select: text;
    }
    .footer-newsletter h3 {
      margin: 0 0 4px;
      font-size: 1.05rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--ink);
    }
    .footer-newsletter p {
      margin: 0 0 18px;
      font-size: 0.86rem;
      color: var(--muted);
    }
    .newsletter-form {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
    }
    .newsletter-input {
      width: 100%;
      height: 58px;
      padding: 0 26px;
      border-radius: var(--radius-pill);
      border: 1.5px solid var(--ink);
      background: var(--white);
      font-family: var(--font-sans);
      font-size: 1.15rem;
      font-weight: 500;
      color: var(--ink);
      outline: none;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .newsletter-input::placeholder { color: #b5adc9; }
    .newsletter-input:focus {
      border-color: var(--violet);
      box-shadow: 0 0 0 4px rgba(122, 76, 252, 0.14);
    }
    .newsletter-status {
      margin: -4px 0 0;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--violet);
      min-height: 1.2em;
      text-align: center;
    }
    .footer-tagline-zone {
      position: relative;
      padding: 20px 0 58px;
      min-height: 150px;
      display: flex;
      align-items: center;
    }
    .footer-big-word {
      margin: 0;
      font-size: clamp(3.4rem, 11vw, 7.6rem);
      font-weight: 800;
      line-height: 0.96;
      letter-spacing: -0.055em;
      color: var(--ink);
      transition: opacity 0.28s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .footer-big-word .word-dot { color: var(--violet); }
    .footer-big-word.is-swapping {
      opacity: 0;
      transform: translateY(10px);
    }
    .footer-hint {
      position: absolute;
      right: 0;
      bottom: 62px;
      font-family: var(--font-script);
      font-size: 1.35rem;
      font-weight: 700;
      color: var(--lilac);
      transform: rotate(-4deg);
      pointer-events: none;
    }
    .footer-bottom {
      display: grid;
      grid-template-columns: 1.2fr 2fr auto;
      gap: 2.5rem;
      align-items: start;
      padding-top: 28px;
      border-top: 1px solid rgba(23, 19, 41, 0.08);
    }
    .footer-socials {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      flex-wrap: wrap;
    }
    .social-circle {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: 1.2px solid rgba(23, 19, 41, 0.22);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--ink);
      background: var(--white);
      transition: border-color 0.18s ease, background 0.18s ease, color 0.18s ease, transform 0.18s ease;
    }
    .social-circle:hover {
      border-color: var(--violet);
      background: var(--violet);
      color: var(--white);
      transform: translateY(-2px);
    }
    .social-circle svg { width: 17px; height: 17px; }
    .footer-cols {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1.5rem;
    }
    .footer-col h4 {
      margin: 0 0 0.7rem;
      font-size: 0.86rem;
      font-weight: 800;
      color: var(--ink);
    }
    .footer-col a {
      display: block;
      padding: 3px 0;
      font-size: 0.84rem;
      color: var(--muted);
      font-weight: 500;
      transition: color 0.16s ease;
    }
    .footer-col a:hover { color: var(--violet); }
    .footer-net-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 7px 14px;
      border-radius: var(--radius-pill);
      background: var(--lavender-bg);
      border: 1px solid rgba(122, 76, 252, 0.16);
      font-family: var(--font-mono);
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--indigo);
      white-space: nowrap;
    }
    .footer-net-pill::before {
      content: "";
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--violet);
    }
    .footer-copy {
      margin: 28px 0 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
      font-size: 0.78rem;
      color: var(--muted);
    }
    .footer-copy strong { color: var(--ink); }
    @media (max-width: 820px) {
      .footer-bottom {
        grid-template-columns: 1fr;
        gap: 1.75rem;
      }
      .footer-hint { display: none; }
      .footer-tagline-zone { padding-bottom: 36px; min-height: 110px; }
    }

    /* ── Reveal animations ── */
    .reveal {
      opacity: 0;
      transform: translateY(20px);
      transition: opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1), transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .reveal.visible {
      opacity: 1;
      transform: translateY(0);
    }

    /* ── Responsive ── */
    @media (max-width: 980px) {
      .stores-grid, .roadmap-grid { grid-template-columns: 1fr; }
      .polaroid-stage { grid-template-columns: 1fr; max-width: 360px; }
      .polaroid-threads { display: none; }
      .polaroid:nth-child(n) { transform: rotate(0deg) translateY(0); }
      .polaroid:hover { transform: translateY(-6px); }
    }
    @media (max-width: 820px) {
      .navbar {
        grid-template-columns: auto auto;
        justify-content: space-between;
        padding: 0 10px 0 16px;
      }
      .nav-links { display: none; }
      .nav-brand { justify-self: start; }
      .nav-actions .hide-sm { display: none; }
      .mobile-toggle { display: inline-flex; }
      .mascot-stage {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 1rem;
        margin-top: 32px;
      }
      .blob-char svg { width: 100%; max-width: 190px; height: auto; }
    }
    @media (prefers-reduced-motion: reduce) {
      .blob-char, .eyebrow-pill .live-dot { animation: none; }
      .reveal { opacity: 1; transform: none; }
      html { scroll-behavior: auto; }
    }
  </style>
</head>
<body>
  <!-- Floating Pill Navigation -->
  <header class="nav-wrap">
    <nav class="navbar" id="navbar" aria-label="Primary navigation">
      <a class="nav-brand" href="#top" aria-label="Addie402 home">
        <img src="/logo.png" alt="Addie402 icon">
        <span>Addie<span class="accent-dot">402</span></span>
      </a>
      <div class="nav-links">
        <a href="#sneak-peek">Sneak peek</a>
        <a href="#how">How it works</a>
        <a href="#stores">Stores</a>
        <a href="#orders">Orders</a>
      </div>
      <div class="nav-actions">
        <a class="btn btn-light btn-icon hide-sm" href="https://github.com/0xlazycompiler/addie402" target="_blank" rel="noopener" aria-label="GitHub repository" title="GitHub">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.15-1.18 3.15-1.18.63 1.58.24 2.75.12 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>
        </a>
        <a class="btn btn-dark" href="#sneak-peek">Watch demo</a>
        <button class="mobile-toggle" id="mobileToggle" aria-label="Toggle menu" aria-expanded="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
        </button>
      </div>
    </nav>
    <div class="mobile-drawer" id="mobileDrawer">
      <a href="#sneak-peek">Sneak peek</a>
      <a href="#how">How it works</a>
      <a href="#stores">Stores &amp; budget simulator</a>
      <a href="#orders">Live orders</a>
      <a href="#tutorial">Quickstart</a>
      <a href="https://github.com/0xlazycompiler/addie402" target="_blank" rel="noopener">GitHub ↗</a>
    </div>
  </header>

  <main id="top">
    <!-- Hero Section -->
    <section class="hero">
      <div class="hero-glow" aria-hidden="true"></div>
      <div class="container hero-inner">
        <h1>
          Addie adds it,<br>
          <span class="pill-word">pays for it,</span> done.
        </h1>
        <p class="hero-sub">
          An AI-only checkout lane where agents compare prices, stick to a budget, and pay over x402 on Stellar.
        </p>
        <div class="hero-ctas">
          <a class="btn btn-dark btn-lg" href="#sneak-peek">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14Z"/></svg>
            <span>Watch sneak peek</span>
          </a>
          <a class="btn btn-light btn-lg" href="#stores">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>
            <span>Explore stores</span>
          </a>
        </div>
      </div>

      <!-- Playful Organic Blob Characters Row (Koora aesthetic × video color palette) -->
      <div class="mascot-stage" aria-label="Playful Addie402 shopping characters">
        <!-- Blob 1: Soft Lilac (#af96fe) holding a shopping basket -->
        <div class="blob-char" title="Compare carts across stores">
          <svg viewBox="0 0 240 200" fill="none">
            <path d="M40 198 C20 174 28 142 64 134 C44 114 48 76 92 66 C122 59 156 68 168 96 C182 128 158 142 150 144 C180 152 198 176 196 198 Z" fill="#af96fe"/>
            <path d="M84 106 C88 94 102 94 106 106" stroke="#171329" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M124 106 C128 94 142 94 146 106" stroke="#171329" stroke-width="3.2" stroke-linecap="round"/>
            <g class="prop-wiggle">
              <path d="M148 134 L164 108 M204 134 L188 108" stroke="#171329" stroke-width="3.2" stroke-linecap="round"/>
              <path d="M140 134 H212 L202 182 H150 Z" fill="#fcfaf0" stroke="#171329" stroke-width="3.2" stroke-linejoin="round"/>
              <path d="M158 146 V170 M176 146 V170 M194 146 V170" stroke="#171329" stroke-width="2.8" stroke-linecap="round"/>
            </g>
          </svg>
        </div>

        <!-- Blob 2: Hero Electric Violet (#7a4cfc) cloud buddy holding x402 key -->
        <div class="blob-char" title="Sign &amp; pay over x402">
          <svg viewBox="0 0 240 200" fill="none">
            <path d="M120 18 C134 18 142 36 138 56 C168 58 194 82 194 122 C194 166 160 194 114 194 C66 194 34 166 34 124 C34 86 58 60 88 56 C86 38 72 28 74 16 C76 4 98 8 102 36 C106 24 112 18 120 18 Z" fill="#7a4cfc"/>
            <circle cx="164" cy="40" r="14" fill="#7a4cfc"/>
            <path d="M138 66 L157 47" stroke="#7a4cfc" stroke-width="14" stroke-linecap="round"/>
            <circle cx="62" cy="44" r="11" fill="#7a4cfc"/>
            <path d="M78 66 L67 50" stroke="#7a4cfc" stroke-width="12" stroke-linecap="round"/>
            <path d="M84 112 C88 100 100 100 104 112" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round"/>
            <path d="M118 112 C122 100 134 100 138 112" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round"/>
            <g class="prop-wiggle">
              <circle cx="186" cy="148" r="19" fill="#fcfaf0" stroke="#171329" stroke-width="3.2"/>
              <circle cx="186" cy="148" r="7" fill="#7a4cfc" stroke="#171329" stroke-width="2.6"/>
              <path d="M167 148 H122 L120 166 H132 L134 156 H144 L146 166 H154" fill="#fcfaf0" stroke="#171329" stroke-width="3.2" stroke-linejoin="round"/>
            </g>
          </svg>
        </div>

        <!-- Blob 3: Sky Periwinkle (#8db8ff) holding receipt -->
        <div class="blob-char" title="Exact receipt on Stellar">
          <svg viewBox="0 0 240 200" fill="none">
            <path d="M24 198 C22 162 56 146 82 146 C62 138 50 118 54 96 C58 72 86 68 96 66 C98 40 120 26 142 36 C164 46 168 68 168 82 C192 84 210 104 206 128 C202 150 176 154 158 154 C188 158 206 178 202 198 Z" fill="#8db8ff"/>
            <path d="M104 94 C108 82 120 82 124 94" stroke="#171329" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M138 94 C142 82 154 82 158 94" stroke="#171329" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M124 114 C128 119 135 119 139 114" stroke="#171329" stroke-width="2.8" stroke-linecap="round"/>
            <g class="prop-wiggle">
              <path d="M148 114 H204 V182 L196 175 L188 182 L180 175 L172 182 L164 175 L156 182 L148 175 Z" fill="#fcfaf0" stroke="#171329" stroke-width="3.2" stroke-linejoin="round"/>
              <path d="M160 132 H192 M160 146 H184 M160 160 H190" stroke="#171329" stroke-width="2.8" stroke-linecap="round"/>
              <circle cx="192" cy="146" r="3" fill="#7a4cfc"/>
            </g>
          </svg>
        </div>

        <!-- Blob 4: Orchid Pink (#e6a8f5) holding price tag & coin -->
        <div class="blob-char" title="Hard budget protection">
          <svg viewBox="0 0 240 200" fill="none">
            <path d="M36 198 C16 168 24 116 74 96 C66 64 80 42 98 46 C112 50 112 72 114 82 C122 52 142 36 156 44 C172 54 166 78 158 94 C202 108 214 158 196 198 H152 C154 176 142 158 122 158 C100 158 84 176 82 198 Z" fill="#e6a8f5"/>
            <path d="M84 124 C88 112 100 112 104 124" stroke="#171329" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M118 124 C122 112 134 112 138 124" stroke="#171329" stroke-width="3.2" stroke-linecap="round"/>
            <g class="prop-wiggle">
              <path d="M148 154 L182 116 L210 120 L214 148 L180 186 Z" fill="#fcfaf0" stroke="#171329" stroke-width="3.2" stroke-linejoin="round"/>
              <circle cx="196" cy="134" r="5" fill="#171329"/>
              <circle cx="52" cy="74" r="21" fill="#fcfaf0" stroke="#171329" stroke-width="3.2"/>
              <text x="52" y="82" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="22" fill="#171329">$</text>
            </g>
          </svg>
        </div>
      </div>
    </section>

    <!-- Sneak Peek Autoplay Demo Video Section -->
    <section class="band-lavender" id="sneak-peek">
      <div class="container">
        <div class="section-head reveal">
          <span class="eyebrow-pill"><span class="live-dot"></span> Sneak peek · autoplaying demo</span>
          <h2>Meet Addie <span class="script-accent">in 42 seconds</span></h2>
          <p>See how an AI buyer agent reads catalogs, compares three campus stores, refuses anything over budget, and settles $0.07 in testnet USDC over x402.</p>
        </div>

        <div class="video-shell reveal">
          <div class="video-glow" aria-hidden="true"></div>
          <div class="video-frame">
            <div class="video-chrome">
              <div class="win-dots" aria-hidden="true"><span></span><span></span><span></span></div>
              <span class="video-url-pill">addie402 / final-demo.mp4</span>
              <span>1080p · 60fps</span>
            </div>
            <div class="video-stage">
              <video
                id="demoVideo"
                src="/demo.mp4"
                poster="/demo-poster.png"
                autoplay
                muted
                loop
                playsinline
                preload="auto"
                aria-label="Addie402 sneak peek demo video"
              ></video>
              <button class="sound-cta" id="soundCta" type="button" aria-label="Unmute demo video">
                <svg id="soundCtaIcon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="m22 9-6 6M16 9l6 6"/></svg>
                <span id="soundCtaLabel">Unmute</span>
              </button>
            </div>
            <div class="video-controls" aria-label="Video controls">
              <button class="ctrl-btn" id="playBtn" type="button" aria-label="Pause video">
                <svg id="playIcon" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>
              </button>
              <div class="scrubber" id="scrubber" role="slider" aria-label="Seek video" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
                <div class="scrubber-fill" id="scrubberFill"></div>
              </div>
              <span class="time-readout" id="timeReadout">0:00 / 0:41</span>
              <button class="ctrl-btn" id="muteBtn" type="button" aria-label="Unmute video">
                <svg id="muteIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="m22 9-6 6M16 9l6 6"/></svg>
              </button>
              <button class="ctrl-btn" id="fsBtn" type="button" aria-label="Fullscreen video">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
              </button>
            </div>
          </div>

          <div class="chapters" role="group" aria-label="Demo chapters">
            <button class="chapter-chip active" data-time="0" type="button"><span class="ch-time">0:00</span>The problem</button>
            <button class="chapter-chip" data-time="5" type="button"><span class="ch-time">0:05</span>Reads &amp; compares</button>
            <button class="chapter-chip" data-time="15" type="button"><span class="ch-time">0:15</span>Picks Dorm Depot</button>
            <button class="chapter-chip" data-time="20" type="button"><span class="ch-time">0:20</span>Pays $0.07 via x402</button>
            <button class="chapter-chip" data-time="25" type="button"><span class="ch-time">0:25</span>Budget prompt</button>
            <button class="chapter-chip" data-time="30" type="button"><span class="ch-time">0:30</span>Receipt &amp; order</button>
            <button class="chapter-chip" data-time="35" type="button"><span class="ch-time">0:35</span>Hard refusal</button>
          </div>
        </div>
      </div>
    </section>

    <!-- How It Works — Pinned Polaroid Trio (matching video frame 09!) -->
    <section class="band-grid" id="how">
      <div class="container">
        <div class="section-head reveal">
          <span class="eyebrow-pill">How it works</span>
          <h2>Three stores, <span class="script-accent">one budget.</span></h2>
          <p>Online stores were built for human clicks. Addie402 gives them a clean, machine-readable checkout lane instead.</p>
        </div>

        <div class="polaroid-stage reveal">
          <svg class="polaroid-threads" viewBox="0 0 1000 320" preserveAspectRatio="none" aria-hidden="true">
            <path d="M160 220 C280 290, 390 120, 500 220 C610 310, 740 160, 840 215" stroke="#7a4cfc" stroke-width="2" stroke-opacity="0.35" fill="none"/>
            <path d="M165 230 L500 320 L835 230" stroke="#7a4cfc" stroke-width="1.5" stroke-opacity="0.22" fill="none"/>
          </svg>
          <article class="polaroid">
            <span class="pin" aria-hidden="true"></span>
            <div class="polaroid-inner">
              <span class="p-kicker">x402 · free quote</span>
              <strong class="p-big">3 stores</strong>
              <span class="p-note">POST /quote compares live prices</span>
            </div>
            <p class="polaroid-caption">compare</p>
          </article>
          <article class="polaroid">
            <span class="pin" aria-hidden="true"></span>
            <div class="polaroid-inner">
              <span class="p-kicker">hard budget cap</span>
              <strong class="p-big">$0.08 max</strong>
              <span class="p-note">anything higher is refused</span>
            </div>
            <p class="polaroid-caption">protect</p>
          </article>
          <article class="polaroid">
            <span class="pin" aria-hidden="true"></span>
            <div class="polaroid-inner">
              <span class="p-kicker">Dorm Depot · settled</span>
              <strong class="p-big">$0.07 ✓</strong>
              <span class="p-note">exact cart total in USDC</span>
            </div>
            <p class="polaroid-caption">receipt</p>
          </article>
        </div>
      </div>
    </section>

    <!-- Live Stores & Interactive Budget Simulator -->
    <section class="band-lavender" id="stores">
      <div class="container">
        <div class="section-head reveal">
          <span class="eyebrow-pill">Live catalog</span>
          <h2>Try the <span class="script-accent">budget limit</span> yourself</h2>
          <p>Slide the budget below to see which campus store Addie picks — or refuses — using the live server catalog.</p>
        </div>

        <div class="prompt-sim reveal">
          <div class="prompt-bar">
            <img src="/logo.png" alt="Addie mascot">
            <span class="prompt-text">get me a notebook, pen, noodles &amp; water under <strong id="budgetLabel">$0.08</strong></span>
            <button class="prompt-send" id="quoteBtn" type="button" title="Request live POST /quote from server" aria-label="Request live quote">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
            </button>
          </div>
          <div class="budget-controls">
            <label for="budgetSlider">Hard budget cap:</label>
            <input id="budgetSlider" type="range" min="5" max="12" step="1" value="8">
            <span class="mono" id="budgetValue" style="font-weight:700;color:var(--violet)">$0.08</span>
          </div>
          <div class="sim-result" id="simResult">Cheapest within $0.08: <strong>Dorm Depot at $0.07</strong> · Study Supply Co. ($0.09) refused</div>
        </div>

        <div class="stores-grid reveal" id="storesGrid">
          ${storeCardsHtml}
        </div>
        <p class="cart-legend">Purple dot indicates an item in the default demo cart (<code>notebook</code>, <code>pen</code>, <code>instant-noodles</code>, <code>bottled-water</code>). All demo carts are capped at $1.00.</p>
      </div>
    </section>

    <!-- Live Order Book -->
    <section class="band-grid" id="orders">
      <div class="container">
        <div class="panel-card reveal">
          <div class="panel-top">
            <div>
              <h3>Live Order Book</h3>
              <p style="margin:2px 0 0;color:var(--muted);font-size:0.88rem">In-memory orders placed through paid <code>POST /checkout</code> on ${safeNetwork}</p>
            </div>
            <button class="btn btn-light" id="refreshOrders" type="button">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>
              <span>Refresh</span>
            </button>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Order</th><th>Store</th><th>Items</th><th class="num">Total</th><th>Status</th><th>Agent</th></tr>
              </thead>
              <tbody id="ordersBody">${orderRowsHtml}</tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <!-- Roadmap & CLI Quickstart -->
    <section class="band-lavender" id="tutorial">
      <div class="container">
        <div class="section-head reveal">
          <span class="eyebrow-pill">Roadmap &amp; quickstart</span>
          <h2>Shop smarter <span class="script-accent">with Addie</span></h2>
          <p>Run the budgeted buyer agent against this server in seconds — dry-run safely without a key, or sign on Stellar testnet.</p>
        </div>

        <div class="roadmap-grid reveal">
          <article class="road-card">
            <span class="road-phase">Now · Workshop</span>
            <h3>Three campus stores</h3>
            <p>Catalog, free quotes, budget refusal, and dynamic x402 checkout on Stellar testnet. Checked by Wasit: 11/11 payment checks pass.</p>
          </article>
          <article class="road-card">
            <span class="road-phase">Next · Real stores</span>
            <h3>Plug in live catalogs</h3>
            <p>Connect real shop inventory (adapting the x402 Shopify Commerce pattern): pick AI-buyable SKUs and receive USDC-settled orders.</p>
          </article>
          <article class="road-card">
            <span class="road-phase">Later · Marketplaces</span>
            <h3>Cross-seller agents</h3>
            <p>The same checkout lane for big marketplaces where agents compare sellers, enforce spending limits, and never touch human UIs.</p>
          </article>
        </div>

        <div class="terminal-card reveal">
          <div class="terminal-head">
            <span>addie402 — quickstart</span>
            <button class="copy-btn" id="copyCli" type="button">Copy commands</button>
          </div>
          <pre id="cliCode"><span class="t-prompt">$</span> npm run agent                  <span class="t-comment"># default list, $0.08 budget → buys at Dorm Depot ($0.07)</span>
<span class="t-prompt">$</span> npm run agent -- --budget 0.06 <span class="t-comment"># too small → refuses every store, pays $0.00</span>
<span class="t-prompt">$</span> npm test                       <span class="t-comment"># 35/35 offline tests against stand-in facilitator</span>
<span class="t-prompt">$</span> npx -y @wasit-dev/cli@0.8.0 run --read-only --start</pre>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer" id="siteFooter">
    <div class="footer-sticker-layer" id="stickerLayer" aria-hidden="true"></div>
    <div class="container footer-inner">
      <div class="footer-top-bar">
        <nav class="footer-mini-nav" aria-label="Footer quick links">
          <a href="#sneak-peek">Sneak peek</a>
          <a href="#how">How it works</a>
          <a href="#stores">Stores</a>
          <a href="#tutorial">Quickstart</a>
        </nav>
      </div>

      <div class="footer-newsletter">
        <h3>Newsletter</h3>
        <p>Get notified when Addie402 connects to real stores and marketplaces.</p>
        <form class="newsletter-form" id="newsletterForm">
          <input class="newsletter-input" id="newsletterInput" type="email" placeholder="Your email address" aria-label="Your email address" required>
          <button class="btn btn-dark" type="submit">Subscribe</button>
          <p class="newsletter-status" id="newsletterStatus" role="status" aria-live="polite"></p>
        </form>
      </div>

      <div class="footer-tagline-zone">
        <h2 class="footer-big-word" id="footerBigWord">Add it<span class="word-dot">.</span></h2>
        <span class="footer-hint">move your cursor around ↓</span>
      </div>

      <div class="footer-bottom">
        <div class="footer-socials" aria-label="Project links">
          <a class="social-circle" href="https://github.com/0xlazycompiler/addie402" target="_blank" rel="noopener" aria-label="GitHub" title="GitHub">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.15-1.18 3.15-1.18.63 1.58.24 2.75.12 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>
          </a>
          <a class="social-circle" href="https://youtu.be/C6CYoTFuyrU" target="_blank" rel="noopener" aria-label="YouTube demo" title="YouTube demo">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.27 5 12 5 12 5s-6.27 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2C2 8.77 2 12 2 12s0 3.23.4 4.8a2.5 2.5 0 0 0 1.76 1.77C5.73 19 12 19 12 19s6.27 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77c.4-1.57.4-4.8.4-4.8s0-3.23-.4-4.8ZM10 15.2V8.8l5.2 3.2-5.2 3.2Z"/></svg>
          </a>
          <a class="social-circle" href="https://stellar.expert/explorer/testnet/tx/53f8417f1e817b2b56df3d7aef5c0e9501e8dc63593250b37b68f25a04ef2a5a" target="_blank" rel="noopener" aria-label="Stellar Explorer transaction" title="Stellar Explorer">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>
          </a>
          <a class="social-circle" href="https://github.com/wasit-labs/wasit/issues/118" target="_blank" rel="noopener" aria-label="Wasit report" title="Wasit report #118">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/></svg>
          </a>
        </div>

        <div class="footer-cols">
          <div class="footer-col">
            <h4>Product</h4>
            <a href="#sneak-peek">Sneak peek</a>
            <a href="#how">How it works</a>
            <a href="#stores">Campus stores</a>
            <a href="#orders">Order book</a>
          </div>
          <div class="footer-col">
            <h4>Resources</h4>
            <a href="#tutorial">Quickstart</a>
            <a href="https://github.com/0xlazycompiler/addie402" target="_blank" rel="noopener">GitHub repo</a>
            <a href="https://github.com/wasit-labs/wasit/issues/118" target="_blank" rel="noopener">Wasit report #118</a>
            <a href="https://youtu.be/C6CYoTFuyrU" target="_blank" rel="noopener">YouTube demo</a>
          </div>
          <div class="footer-col">
            <h4>Built on</h4>
            <a href="https://www.x402.org" target="_blank" rel="noopener">x402 protocol</a>
            <a href="https://stellar.org" target="_blank" rel="noopener">Stellar testnet</a>
            <a href="https://github.com/wasit-labs/wasit-starter" target="_blank" rel="noopener">wasit-starter</a>
          </div>
        </div>

        <div>
          <span class="footer-net-pill">${safeNetwork}</span>
        </div>
      </div>

      <div class="footer-copy">
        <span><strong>Addie402</strong> — Addie adds it, pays for it, done.</span>
        <span>Built for Wasit Labs “Build a Mini Agent” workshop · MIT License</span>
      </div>
    </div>
  </footer>

  <script>
    const INITIAL_STORES = ${initialJson};
    const DEMO_ITEMS = [
      { sku: "notebook", qty: 1 },
      { sku: "pen", qty: 1 },
      { sku: "instant-noodles", qty: 1 },
      { sku: "bottled-water", qty: 1 },
    ];

    // Sticky nav elevation + mobile menu
    const navbar = document.getElementById("navbar");
    window.addEventListener("scroll", () => {
      navbar.classList.toggle("scrolled", window.scrollY > 18);
    }, { passive: true });

    const mobileToggle = document.getElementById("mobileToggle");
    const mobileDrawer = document.getElementById("mobileDrawer");
    mobileToggle.addEventListener("click", () => {
      const open = mobileDrawer.classList.toggle("open");
      mobileToggle.setAttribute("aria-expanded", String(open));
    });
    mobileDrawer.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        mobileDrawer.classList.remove("open");
        mobileToggle.setAttribute("aria-expanded", "false");
      }),
    );

    // Scroll reveal
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

    // ── Autoplay Sneak Peek Video Controls ──
    const video = document.getElementById("demoVideo");
    const playBtn = document.getElementById("playBtn");
    const playIcon = document.getElementById("playIcon");
    const muteBtn = document.getElementById("muteBtn");
    const muteIcon = document.getElementById("muteIcon");
    const soundCta = document.getElementById("soundCta");
    const soundCtaIcon = document.getElementById("soundCtaIcon");
    const soundCtaLabel = document.getElementById("soundCtaLabel");
    const fsBtn = document.getElementById("fsBtn");
    const scrubber = document.getElementById("scrubber");
    const scrubberFill = document.getElementById("scrubberFill");
    const timeReadout = document.getElementById("timeReadout");
    const chapters = [...document.querySelectorAll(".chapter-chip")];

    const fmt = (sec) => {
      if (!Number.isFinite(sec)) return "0:00";
      const s = Math.floor(sec);
      return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    };
    const SVG_PLAY = '<path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14Z"/>';
    const SVG_PAUSE = '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>';
    const SVG_MUTED = '<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="m22 9-6 6M16 9l6 6"/>';
    const SVG_SOUND = '<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>';

    function syncPlayUI() {
      const paused = video.paused;
      playIcon.innerHTML = paused ? SVG_PLAY : SVG_PAUSE;
      playBtn.setAttribute("aria-label", paused ? "Play video" : "Pause video");
    }
    function syncMuteUI() {
      const muted = video.muted;
      muteIcon.innerHTML = muted ? SVG_MUTED : SVG_SOUND;
      soundCtaIcon.innerHTML = muted ? SVG_MUTED : SVG_SOUND;
      soundCtaLabel.textContent = muted ? "Unmute" : "Sound on";
      muteBtn.setAttribute("aria-label", muted ? "Unmute video" : "Mute video");
    }
    function toggleMute() {
      video.muted = !video.muted;
      if (!video.muted && video.paused) video.play().catch(() => {});
      syncMuteUI();
    }

    // Ensure autoplay kicks in on browsers that need an explicit call
    video.play().catch(() => {});
    syncPlayUI();
    syncMuteUI();

    playBtn.addEventListener("click", () => {
      if (video.paused) video.play().catch(() => {});
      else video.pause();
    });
    video.addEventListener("click", () => {
      if (video.paused) video.play().catch(() => {});
      else video.pause();
    });
    video.addEventListener("play", syncPlayUI);
    video.addEventListener("pause", syncPlayUI);
    muteBtn.addEventListener("click", toggleMute);
    soundCta.addEventListener("click", toggleMute);
    fsBtn.addEventListener("click", () => {
      if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
    });

    video.addEventListener("timeupdate", () => {
      const dur = video.duration || 41.5;
      const pct = Math.min(100, (video.currentTime / dur) * 100);
      scrubberFill.style.width = pct + "%";
      scrubber.setAttribute("aria-valuenow", String(Math.round(pct)));
      timeReadout.textContent = fmt(video.currentTime) + " / " + fmt(dur);

      let active = chapters[0];
      for (const ch of chapters) {
        if (video.currentTime >= Number(ch.dataset.time)) active = ch;
      }
      chapters.forEach((ch) => ch.classList.toggle("active", ch === active));
    });

    scrubber.addEventListener("click", (e) => {
      const rect = scrubber.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      video.currentTime = ratio * (video.duration || 41.5);
    });

    chapters.forEach((ch) => {
      ch.addEventListener("click", () => {
        video.currentTime = Number(ch.dataset.time);
        video.play().catch(() => {});
      });
    });

    // ── Interactive Budget Simulator ──
    const slider = document.getElementById("budgetSlider");
    const budgetValue = document.getElementById("budgetValue");
    const budgetLabel = document.getElementById("budgetLabel");
    const simResult = document.getElementById("simResult");
    const quoteBtn = document.getElementById("quoteBtn");
    const storeCards = [...document.querySelectorAll(".store-card")];

    function updateBudgetUI(budgetCents) {
      const usd = "$" + (budgetCents / 100).toFixed(2);
      budgetValue.textContent = usd;
      budgetLabel.textContent = usd;

      const sorted = [...storeCards].sort(
        (a, b) => Number(a.dataset.totalCents) - Number(b.dataset.totalCents),
      );
      const fitting = sorted.filter((c) => Number(c.dataset.totalCents) <= budgetCents);
      const winner = fitting[0] ?? null;
      const refused = sorted.filter((c) => Number(c.dataset.totalCents) > budgetCents);

      storeCards.forEach((card) => {
        const cents = Number(card.dataset.totalCents);
        const badge = card.querySelector("[data-status-badge]");
        card.classList.remove("is-winner", "is-over");
        if (card === winner) {
          card.classList.add("is-winner");
          badge.textContent = "Cheapest within " + usd;
        } else if (cents > budgetCents) {
          card.classList.add("is-over");
          badge.textContent = "Over " + usd + " budget";
        } else {
          badge.textContent = "Within " + usd + " budget";
        }
      });

      if (!winner) {
        simResult.classList.add("refused");
        simResult.innerHTML =
          "Every store is over <strong>" + usd + "</strong> — Addie refuses all checkouts and pays <strong>$0.00</strong>.";
      } else {
        simResult.classList.remove("refused");
        const wPrice = "$" + (Number(winner.dataset.totalCents) / 100).toFixed(2);
        const refusedText = refused.length
          ? " · " + refused.map((r) => r.dataset.storeName).join(", ") + " refused"
          : " · all stores fit";
        simResult.innerHTML =
          "Cheapest within " + usd + ": <strong>" + winner.dataset.storeName + " at " + wPrice + "</strong>" + refusedText;
      }
    }

    slider.addEventListener("input", () => updateBudgetUI(Number(slider.value)));

    // Hit the real POST /quote endpoint across all 3 stores
    quoteBtn.addEventListener("click", async () => {
      const budgetCents = Number(slider.value);
      const usd = "$" + (budgetCents / 100).toFixed(2);
      simResult.textContent = "Quoting all 3 stores via live POST /quote...";
      try {
        const quotes = await Promise.all(
          INITIAL_STORES.map(async (s) => {
            const res = await fetch("/quote", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ storeId: s.storeId, items: DEMO_ITEMS }),
            });
            return res.json();
          }),
        );
        const fitting = quotes
          .filter((q) => q && q.available && q.totalCents <= budgetCents)
          .sort((a, b) => a.totalCents - b.totalCents);
        if (!fitting.length) {
          simResult.classList.add("refused");
          simResult.innerHTML = "Live <code>POST /quote</code>: no store fits under <strong>" + usd + "</strong>. Agent pays <strong>$0.00</strong>.";
        } else {
          simResult.classList.remove("refused");
          const best = fitting[0];
          simResult.innerHTML =
            "Live <code>POST /quote</code> verified: <strong>" + best.storeName + " wins at " + best.totalUsd + "</strong> (under " + usd + ").";
        }
      } catch {
        updateBudgetUI(budgetCents);
      }
    });

    // Live order book refresh
    const refreshBtn = document.getElementById("refreshOrders");
    const ordersBody = document.getElementById("ordersBody");
    refreshBtn.addEventListener("click", async () => {
      try {
        const { orders } = await (await fetch("/orders")).json();
        if (!orders.length) return;
        ordersBody.innerHTML = orders
          .map(
            (o) =>
              "<tr>" +
              '<td class="mono">' + escapeHtmlClient(o.orderId) + "</td>" +
              "<td>" + escapeHtmlClient(o.storeName) + "</td>" +
              "<td>" + o.items.map((i) => '<span class="item-pill">' + escapeHtmlClient(i.sku) + " ×" + i.qty + "</span>").join(" ") + "</td>" +
              '<td class="num mono">' + escapeHtmlClient(o.totalUsd) + "</td>" +
              '<td><span class="status-pill">' + escapeHtmlClient(o.status) + "</span></td>" +
              '<td class="mono">' + escapeHtmlClient(o.agentId ?? "—") + "</td>" +
              "</tr>",
          )
          .join("");
      } catch {}
    });
    function escapeHtmlClient(v) {
      return String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    }

    // Copy CLI commands
    const copyCli = document.getElementById("copyCli");
    copyCli.addEventListener("click", async () => {
      const cmd = "npm run agent\\nnpm run agent -- --budget 0.06\\nnpm test\\nnpx -y @wasit-dev/cli@0.8.0 run --read-only --start";
      try {
        await navigator.clipboard.writeText(cmd);
        copyCli.textContent = "Copied!";
        setTimeout(() => (copyCli.textContent = "Copy commands"), 1800);
      } catch {
        copyCli.textContent = "Select & copy";
      }
    });

    // ── Interactive Footer: Rotating Big Tagline + Cursor Sticker Trail ──
    const footer = document.getElementById("siteFooter");
    const stickerLayer = document.getElementById("stickerLayer");
    const footerBigWord = document.getElementById("footerBigWord");
    const newsletterForm = document.getElementById("newsletterForm");
    const newsletterInput = document.getElementById("newsletterInput");
    const newsletterStatus = document.getElementById("newsletterStatus");

    newsletterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = newsletterInput.value.trim();
      if (!email) return;
      newsletterStatus.textContent = "Thanks! (Demo only — follow the GitHub repo for live updates.)";
      newsletterInput.value = "";
    });

    const footerPhrases = ["Add it", "Pay it", "Shop smarter", "Done"];
    let phraseIdx = 0;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduceMotion) {
      setInterval(() => {
        footerBigWord.classList.add("is-swapping");
        setTimeout(() => {
          phraseIdx = (phraseIdx + 1) % footerPhrases.length;
          footerBigWord.innerHTML = footerPhrases[phraseIdx] + '<span class="word-dot">.</span>';
          footerBigWord.classList.remove("is-swapping");
        }, 280);
      }, 2800);
    }

    const STICKERS = [
      // Electric violet lightning coin
      '<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="27" fill="#7a4cfc" stroke="#171329" stroke-width="3"/><path d="M35 14L20 35h11l-2 15 15-21H33l2-15Z" fill="#fcfaf0" stroke="#171329" stroke-width="2.6" stroke-linejoin="round"/></svg>',
      // Soft lilac price tag ($0.07)
      '<svg viewBox="0 0 64 64" fill="none"><path d="M10 34L32 12h20v20L30 54 10 34Z" fill="#af96fe" stroke="#171329" stroke-width="3" stroke-linejoin="round"/><circle cx="43" cy="21" r="4" fill="#fcfaf0" stroke="#171329" stroke-width="2.4"/><text x="29" y="39" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="13" fill="#171329" transform="rotate(-45 29 36)">7¢</text></svg>',
      // Sky periwinkle shopping basket
      '<svg viewBox="0 0 64 64" fill="none"><path d="M18 26l8-13M46 26l-8-13" stroke="#171329" stroke-width="3" stroke-linecap="round"/><path d="M10 26h44l-6 26H16L10 26Z" fill="#8db8ff" stroke="#171329" stroke-width="3" stroke-linejoin="round"/><path d="M23 34v11M32 34v11M41 34v11" stroke="#171329" stroke-width="2.8" stroke-linecap="round"/></svg>',
      // Cream receipt slip
      '<svg viewBox="0 0 64 64" fill="none"><path d="M16 10h32v44l-6-4-5 4-5-4-5 4-5-4-6 4V10Z" fill="#fcfaf0" stroke="#171329" stroke-width="3" stroke-linejoin="round"/><path d="M24 22h16M24 31h12M24 40h15" stroke="#7a4cfc" stroke-width="3" stroke-linecap="round"/></svg>',
      // Orchid checkmark badge
      '<svg viewBox="0 0 64 64" fill="none"><rect x="9" y="9" width="46" height="46" rx="14" fill="#e6a8f5" stroke="#171329" stroke-width="3"/><path d="M21 33l8 8 15-16" stroke="#171329" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      // Cute mini Addie cloud face
      '<svg viewBox="0 0 64 64" fill="none"><path d="M14 44c-6 0-10-4-10-10 0-5 4-9 9-10 2-8 9-14 19-14 9 0 16 6 19 14 5 1 9 5 9 10 0 6-4 10-10 10H14Z" fill="#a98ffe" stroke="#171329" stroke-width="3" stroke-linejoin="round"/><rect x="19" y="25" width="26" height="14" rx="7" fill="#171329"/><ellipse cx="27" cy="32" rx="3" ry="4" fill="#ffffff"/><ellipse cx="37" cy="32" rx="3" ry="4" fill="#ffffff"/></svg>',
      // Sparkle star
      '<svg viewBox="0 0 64 64" fill="none"><path d="M32 6l7 19 19 7-19 7-7 19-7-19-19-7 19-7 7-19Z" fill="#fcfaf0" stroke="#171329" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="32" r="5" fill="#7a4cfc"/></svg>',
    ];

    let lastX = -999;
    let lastY = -999;
    let stickerIdx = 0;

    function spawnSticker(clientX, clientY) {
      if (reduceMotion) return;
      const rect = footer.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const dist = Math.hypot(x - lastX, y - lastY);
      if (dist < 62) return;
      lastX = x;
      lastY = y;

      const el = document.createElement("div");
      el.className = "trail-sticker";
      el.style.left = x + "px";
      el.style.top = y + "px";
      const rot = (Math.random() * 28 - 14).toFixed(1) + "deg";
      const dx = (Math.random() * 24 - 12).toFixed(1) + "px";
      el.style.setProperty("--rot", rot);
      el.style.setProperty("--dx", dx);
      el.innerHTML = STICKERS[stickerIdx % STICKERS.length];
      stickerIdx += 1;
      stickerLayer.appendChild(el);

      if (stickerLayer.childElementCount > 18) {
        stickerLayer.removeChild(stickerLayer.firstElementChild);
      }
      setTimeout(() => el.remove(), 1200);
    }

    footer.addEventListener("pointermove", (e) => {
      if (e.target.closest("input, button, a")) return;
      spawnSticker(e.clientX, e.clientY);
    });
    footer.addEventListener("pointerleave", () => {
      lastX = -999;
      lastY = -999;
    });
  </script>
</body>
</html>`;
}
