// Addie402's routes, as an Express router. Kept apart from server.mjs so the tests can run them against a
// stand-in facilitator, without a network. server.mjs creates the Express app and mounts this router.
// Not named app.mjs or index.mjs: hosts such as Vercel take app.*, index.* and server.* (also under src/)
// as the entrypoint, and the entrypoint must import express.
//
// Free, machine-readable shop front: GET /health, GET /stores, GET /stores/:storeId/catalog, POST /quote,
// GET /orders, GET /orders/:orderId, and a small HTML dashboard at GET /.
// Paid: POST /checkout, priced dynamically at the cart total (x402 exact scheme on Stellar).
//
// Body parsing order matters. The payment middleware reads the cart through the adapter's getBody(), which
// returns req.body, so the JSON body is parsed BEFORE the payment middleware runs. Parsing never rejects the
// request here: a malformed, oversized or non-JSON body is remembered and answered by the checkout handler
// with a 4xx. By then the payment middleware has verified the payment, and it does not settle a 4xx answer:
// that is the request wasit.config.json declares invalid (its `reject` case), which Wasit's check X402-11
// sends to prove that a refused request is not charged. An invalid cart still gets a valid 402 challenge
// first, priced at the PRICE fallback below, because its real total cannot be computed.
// Note: @x402/express settles every answer below 400, redirects included. Refuse with 4xx or 5xx only.
import express from "express";
import { readFileSync } from "node:fs";
import { paymentMiddlewareFromConfig } from "@x402/express";
import { ExactStellarScheme } from "@x402/stellar/exact/server";
import {
  ShopError,
  createShopState,
  placeOrder,
  quoteCart,
  storeView,
} from "./shop.mjs";

// Fallback challenge price for a cart whose total cannot be computed (invalid body). A valid cart is always
// priced at its own total; demo carts run $0.05-$0.10 and quoteCart caps any cart at $1.00.
export const PRICE = "$0.01";
export const LIFETIME_SECONDS = 60; // how long a signed payment stays valid (maxTimeoutSeconds); X402-11 needs 30 to 300
export const ROUTE = "/checkout";

const BODY_LIMIT_BYTES = 16 * 1024;

/**
 * Read and JSON-parse the body of POST /quote and POST /checkout into req.body, before payment runs.
 * Parse problems land in req.addie402BodyError ({ status, error }) instead of answering here, so a checkout
 * still gets its 402 challenge and its refusal happens after payment verification (never settled).
 */
function parseCartBody(req, _res, next) {
  const isCartPost =
    req.method === "POST" &&
    ["/quote", "/quote/", ROUTE, `${ROUTE}/`].includes(req.path);
  if (!isCartPost) return next();
  const chunks = [];
  let size = 0;
  let tooLarge = false;
  req.on("data", (chunk) => {
    size += chunk.length;
    if (size > BODY_LIMIT_BYTES) tooLarge = true;
    else chunks.push(chunk);
  });
  req.on("end", () => {
    const contentType = String(req.headers["content-type"] ?? "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    if (tooLarge) {
      req.addie402BodyError = { status: 413, error: "body is over 16 KB" };
    } else if (contentType !== "application/json") {
      req.addie402BodyError = {
        status: 400,
        error: "send the cart as application/json",
      };
    } else {
      try {
        req.body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
      } catch {
        req.addie402BodyError = {
          status: 400,
          error: "body is not valid JSON",
        };
      }
    }
    if (req.body === undefined) req.body = {};
    next();
  });
  req.on("error", () => {
    req.addie402BodyError = { status: 400, error: "body could not be read" };
    if (req.body === undefined) req.body = {};
    next();
  });
}

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

function dashboard(state, network) {
  const cartSkus = ["notebook", "pen", "instant-noodles", "bottled-water"];
  const totals = state.stores.map((store) => {
    const products = storeView(store).products;
    const cents = cartSkus.reduce((sum, sku) => {
      const p = products.find((item) => item.sku === sku);
      return sum + Math.round(parseFloat(p.priceUsd.replace("$", "")) * 100);
    }, 0);
    return { store, cents };
  });
  const cheapest = Math.min(...totals.map((t) => t.cents));
  const stores = totals
    .map(({ store, cents }) => {
      const rows = storeView(store)
        .products.map(
          (p) =>
            `<tr><td>${escapeHtml(p.name)}</td><td><code>${escapeHtml(p.sku)}</code></td>` +
            `<td class="num">${escapeHtml(p.priceUsd)}</td><td class="num">${p.stock}</td></tr>`,
        )
        .join("");
      const badge =
        cents === cheapest
          ? `<span class="badge">cheapest for the demo cart</span>`
          : "";
      return (
        `<section class="card"><div class="card-head"><div><h3>${escapeHtml(store.name)}</h3>` +
        `<p class="muted">${escapeHtml(store.tagline)} · <code>${escapeHtml(store.storeId)}</code></p></div>` +
        `<div class="total"><span>demo cart</span><strong>$${(cents / 100).toFixed(2)}</strong>${badge}</div></div>` +
        `<table><tr><th>Product</th><th>SKU</th><th class="num">Price</th><th class="num">Stock</th></tr>${rows}</table></section>`
      );
    })
    .join("");
  const orders = [...state.orders.values()].reverse();
  const orderRows = orders.length
    ? orders
        .map(
          (o) =>
            `<tr><td><code>${escapeHtml(o.orderId)}</code></td><td>${escapeHtml(o.storeName)}</td>` +
            `<td>${o.items.map((i) => `${escapeHtml(i.sku)} x${i.qty}`).join(", ")}</td>` +
            `<td class="num">${escapeHtml(o.totalUsd)}</td><td><span class="badge">${escapeHtml(o.status)}</span></td>` +
            `<td>${escapeHtml(o.agentId ?? "-")}</td></tr>`,
        )
        .join("")
    : `<tr><td colspan="6" class="muted">No orders yet. Run <code>npm run agent</code> to send a buyer agent shopping.</td></tr>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Addie402 — add, pay, done</title><link rel="icon" href="/logo.png">
<style>
:root{--ink:#17131f;--muted:#6b6478;--violet:#7c3aed;--lilac:#9d7aff;--base:#f5f3ff;--card:#fff;--line:#e6e0f5}
*{box-sizing:border-box}body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;margin:0;color:var(--ink);background:linear-gradient(180deg,var(--base),#fff 420px);line-height:1.55}
main{max-width:62rem;margin:0 auto;padding:1rem 1.25rem 4rem}
nav{position:sticky;top:0;z-index:10;display:flex;gap:1.2rem;align-items:center;flex-wrap:wrap;padding:.9rem 1.25rem;background:rgba(245,243,255,.92);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
nav .brand{display:flex;align-items:center;gap:.55rem;font-weight:800;font-size:1.2rem;color:var(--ink);text-decoration:none}nav .brand span{color:var(--violet)}
nav .brand img{width:2.1rem;height:2.1rem;border-radius:.6rem}nav a{color:var(--muted);text-decoration:none;font-weight:600}nav a:hover{color:var(--violet)}
section{scroll-margin-top:5rem}.road{display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:1rem}
.cta{display:inline-block;background:var(--violet);color:#fff!important;padding:.7rem 1.3rem;border-radius:999px;font-weight:700;text-decoration:none;margin:.6rem .5rem 0 0}
.cta.ghost{background:#fff;color:var(--violet)!important;border:1px solid var(--line)}
.hero{padding:2rem 0 1rem}.eyebrow{color:var(--violet);font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:.8rem}
h1{font-size:clamp(2.6rem,7vw,4.5rem);line-height:1;margin:.4rem 0}h1 span{color:var(--violet)}
.lede{font-size:1.15rem;max-width:42rem}.muted{color:var(--muted)}
.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr));gap:1rem;margin:2rem 0}
.step,.card{background:var(--card);border:1px solid var(--line);border-radius:1rem;padding:1.1rem 1.25rem;box-shadow:0 8px 30px rgba(124,58,237,.07)}
.step b{color:var(--violet)}h2{margin:2.2rem 0 .8rem;font-size:1.6rem}h3{margin:0;font-size:1.25rem}
.card{margin:1rem 0}.card-head{display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;align-items:start}
.total{text-align:right}.total span{display:block;color:var(--muted);font-size:.8rem;text-transform:uppercase;letter-spacing:.06em}
.total strong{font-size:1.6rem;color:var(--violet)}
.badge{display:inline-block;background:var(--base);color:var(--violet);border:1px solid var(--line);border-radius:999px;padding:.1rem .6rem;font-size:.78rem;font-weight:650;margin-left:.4rem}
table{border-collapse:collapse;width:100%;margin-top:.8rem}th,td{border-bottom:1px solid var(--line);padding:.45rem .5rem;text-align:left}
th{color:var(--muted);font-size:.8rem;text-transform:uppercase;letter-spacing:.05em}.num{text-align:right}
code{background:var(--base);padding:.1rem .35rem;border-radius:.3rem;font-size:.9em}
pre{background:var(--ink);color:#f5f3ff;border-radius:1rem;padding:1rem 1.25rem;overflow-x:auto}
a{color:var(--violet)}footer{margin-top:3rem;color:var(--muted);font-size:.95rem}
</style></head>
<body>
<nav><a class="brand" href="#top"><img src="/logo.png" alt="Addie402 logo">Addie<span>402</span></a>
<a href="#shop">Shop</a><a href="#how">How it works</a><a href="#roadmap">Roadmap</a><a href="#tutorial">Tutorial</a>
<a href="https://youtu.be/C6CYoTFuyrU">Demo</a><a href="https://github.com/0xlazycompiler/addie402">GitHub</a></nav>
<main id="top">
<header class="hero">
<p class="eyebrow">x402 on Stellar · ${escapeHtml(network)}</p>
<h1>Addie<span>402</span></h1>
<p class="lede"><strong>Addie adds it, pays for it, done.</strong> Online stores are built for humans — pictures,
carts, checkout buttons. An AI agent cannot press any of that. Addie402 gives a store a checkout lane for
agents: read the catalog, quote for free, then pay exactly the cart total over x402.</p>
<p><a class="cta" href="#shop">See the shop</a><a class="cta ghost" href="https://youtu.be/C6CYoTFuyrU">Watch the demo (42s)</a></p>
</header>
<section id="how"><h2>How it works</h2><div class="steps">
<div class="step"><b>1. Compare</b><p>The agent quotes every store. Quotes are free.</p></div>
<div class="step"><b>2. Refuse</b><p>Anything over budget is refused. The budget is a hard limit.</p></div>
<div class="step"><b>3. Pay</b><p>Checkout is priced from the cart itself — exactly the total, no more, no less.</p></div>
</div></section>
<section id="shop"><h2>Shop — three stores, one shopping list</h2>, one shopping list</h2>
<p class="muted">Demo cart: notebook, pen, instant noodles, bottled water. With an $0.08 budget, Study Supply Co.
at $0.09 is refused and Dorm Depot wins at $0.07.</p>
${stores}</section>
<h2>Orders</h2>
<section class="card"><table><tr><th>Order</th><th>Store</th><th>Items</th><th class="num">Total</th><th>Status</th><th>Agent</th></tr>
${orderRows}</table></section>
<section id="roadmap"><h2>Roadmap</h2>
<div class="road">
<div class="step"><b>Now — workshop</b><p>Three demo campus stores on Stellar testnet. Catalog, free quotes, budget refusal, x402 checkout priced from the cart. Checked by Wasit: 11/11 payment checks pass, mainnet read-only pass.</p></div>
<div class="step"><b>Next — real stores</b><p>Connect a real shop catalog (the x402 Shopify Commerce pattern this adapts): a store picks which products agents may buy, orders arrive in its backend, paid in USDC.</p></div>
<div class="step"><b>Later — marketplaces</b><p>The same lane for big marketplaces like eBay and Amazon, where an agent compares sellers, respects your budget, and checks out without a human clicking through pages built for people.</p></div>
</div></section>
<section id="tutorial"><h2>Tutorial — send the agent shopping</h2>
<pre>npm run agent                 # default list, $0.08 budget
npm run agent -- --budget 0.06  # too small: refuses, pays nothing</pre>
<p class="muted">Without a payer key the agent stops at the 402 challenge and prints what would be paid.
Demo catalog, in-memory orders: restarting the server resets the shop.</p>
<pre>npm ci --ignore-scripts
npm test     # 35/35 offline
npm start    # dashboard on http://127.0.0.1:4413
npx -y @wasit-dev/cli@0.8.0 run --read-only --start</pre></section>
<footer>Built for the Wasit Labs “Build a Mini Agent” workshop ·
<a href="https://github.com/0xlazycompiler/addie402">GitHub</a> ·
<a href="https://github.com/wasit-labs/wasit/issues/118">Wasit report</a></footer>
</main></body></html>`;
}

export function createRoutes({
  facilitatorClient,
  network,
  payTo,
  shopState = createShopState(),
}) {
  const router = express.Router();

  // Free: Wasit waits for this address before a run (service.ready in wasit.config.json).
  router.get("/health", (_req, res) => res.json({ ok: true, network }));

  router.get("/", (_req, res) =>
    res.type("html").send(dashboard(shopState, network)),
  );

  router.get("/logo.png", (_req, res) => {
    try {
      res
        .type("png")
        .send(readFileSync(new URL("../docs/logo.png", import.meta.url)));
    } catch {
      res.status(404).json({ error: "logo not found" });
    }
  });

  router.get("/stores", (_req, res) =>
    res.json({
      stores: shopState.stores.map(({ storeId, name, tagline }) => ({
        storeId,
        name,
        tagline,
      })),
    }),
  );

  router.get("/stores/:storeId/catalog", (req, res) => {
    const store = shopState.stores.find(
      (s) => s.storeId === req.params.storeId,
    );
    if (!store)
      return res
        .status(404)
        .json({ error: `unknown store: ${req.params.storeId.slice(0, 60)}` });
    return res.json(storeView(store));
  });

  router.get("/orders", (_req, res) =>
    res.json({ orders: [...shopState.orders.values()].reverse() }),
  );

  router.get("/orders/:orderId", (req, res) => {
    const order = shopState.orders.get(req.params.orderId);
    if (!order)
      return res
        .status(404)
        .json({ error: `unknown order: ${req.params.orderId.slice(0, 60)}` });
    return res.json(order);
  });

  // Parse cart bodies before the payment middleware, so the dynamic price can read the cart (see header).
  router.use(parseCartBody);

  // Free quote: price a cart without paying. An invalid cart is a plain 400 here.
  router.post("/quote", (req, res) => {
    if (req.addie402BodyError) {
      return res
        .status(req.addie402BodyError.status)
        .json({ error: req.addie402BodyError.error });
    }
    try {
      return res.json(
        quoteCart(shopState.stores, req.body?.storeId, req.body?.items),
      );
    } catch (error) {
      if (error instanceof ShopError)
        return res.status(error.status).json({ error: error.message });
      throw error;
    }
  });

  router.use(
    paymentMiddlewareFromConfig(
      {
        [`POST ${ROUTE}`]: {
          accepts: {
            scheme: "exact",
            // Dynamic price: the cart total. An invalid cart falls back to PRICE so it still gets a valid
            // 402 challenge; the handler then refuses it with a 4xx and the payment is not settled.
            price: (context) => {
              try {
                const body = context.adapter.getBody();
                return quoteCart(shopState.stores, body?.storeId, body?.items)
                  .totalUsd;
              } catch {
                return PRICE;
              }
            },
            network,
            payTo,
            maxTimeoutSeconds: LIFETIME_SECONDS,
          },
          description:
            "Addie402 checkout: pay the cart total to place the order",
        },
      },
      facilitatorClient,
      [{ network, server: new ExactStellarScheme() }],
    ),
  );

  // Paid checkout. Refusals are 4xx, after payment verification, so they are never settled.
  router.post(ROUTE, (req, res) => {
    if (req.addie402BodyError) {
      return res
        .status(req.addie402BodyError.status)
        .json({ error: req.addie402BodyError.error });
    }
    try {
      const { order, duplicate } = placeOrder(shopState, {
        ...req.body,
        network,
      });
      return res.json({
        ...order,
        duplicate,
        receipt: {
          orderId: order.orderId,
          storeId: order.storeId,
          totalCents: order.totalCents,
          totalUsd: order.totalUsd,
          status: order.status,
          network,
          note: "Demo order book is in memory; restarting the server resets orders and stock.",
        },
      });
    } catch (error) {
      if (error instanceof ShopError)
        return res.status(error.status).json({ error: error.message });
      throw error;
    }
  });

  router.use((_req, res) => res.status(404).json({ error: "not found" }));

  // An unexpected error gets a short JSON error (no stack trace). An error answer is never settled.
  router.use((error, _req, res, _next) => {
    const status =
      Number.isInteger(error?.status) &&
      error.status >= 400 &&
      error.status < 500
        ? error.status
        : 500;
    res
      .status(status)
      .json({ error: status === 500 ? "internal error" : "bad request" });
  });

  return router;
}
