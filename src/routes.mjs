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
import { createReadStream, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { paymentMiddlewareFromConfig } from "@x402/express";
import { ExactStellarScheme } from "@x402/stellar/exact/server";
import { renderLandingPage } from "./landing.mjs";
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

function dashboard(state, network) {
  return renderLandingPage({
    storeViews: state.stores.map((store) => storeView(store)),
    orders: [...state.orders.values()].reverse(),
    network,
  });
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

  router.get("/demo-poster.png", (_req, res) => {
    try {
      res
        .type("png")
        .send(readFileSync(new URL("../docs/demo-poster.png", import.meta.url)));
    } catch {
      res.status(404).json({ error: "demo poster not found" });
    }
  });

  router.get("/demo.mp4", (req, res) => {
    const videoPath = fileURLToPath(
      new URL("../docs/demo.mp4", import.meta.url),
    );
    let stat;
    try {
      stat = statSync(videoPath);
    } catch {
      return res.status(404).json({ error: "demo video not found" });
    }
    const fileSize = stat.size;
    const range = req.headers.range;
    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      if (
        Number.isNaN(start) ||
        Number.isNaN(end) ||
        start >= fileSize ||
        end >= fileSize ||
        start > end
      ) {
        return res
          .status(416)
          .set("Content-Range", `bytes */${fileSize}`)
          .end();
      }
      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${fileSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
        "Content-Type": "video/mp4",
      });
      return createReadStream(videoPath, { start, end }).pipe(res);
    }
    res.writeHead(200, {
      "Content-Length": fileSize,
      "Accept-Ranges": "bytes",
      "Content-Type": "video/mp4",
    });
    return createReadStream(videoPath).pipe(res);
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
