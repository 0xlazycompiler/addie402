// Addie402's money path, against a stand-in facilitator that counts what it is asked to settle.
// Offline: nothing leaves this machine, nothing is signed.
import test from "node:test";
import assert from "node:assert/strict";
import { Keypair } from "@stellar/stellar-sdk";
import { decodePaymentRequiredHeader, encodePaymentSignatureHeader } from "@x402/core/http";
import express from "express";
import { LIFETIME_SECONDS, ROUTE, createRoutes } from "../src/routes.mjs";
import { STORES, chooseCheapestStore, quoteCart } from "../src/shop.mjs";

const USDC = {
  "stellar:testnet": "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA",
  "stellar:pubnet": "CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75",
};

// Dorm Depot: notebook $0.02 + pen $0.01 + instant noodles $0.03 + bottled water $0.01 = $0.07.
const CART = {
  storeId: "dorm-depot",
  items: [
    { sku: "notebook", qty: 1 },
    { sku: "pen", qty: 1 },
    { sku: "instant-noodles", qty: 1 },
    { sku: "bottled-water", qty: 1 },
  ],
  agentId: "test-buyer",
};

function standInFacilitator(network) {
  const calls = { verify: 0, settle: 0 };
  const payer = Keypair.random().publicKey();
  return {
    calls,
    async getSupported() {
      return { kinds: [{ x402Version: 2, scheme: "exact", network, extra: { areFeesSponsored: true } }], extensions: [], signers: {} };
    },
    async verify() {
      calls.verify += 1;
      return { isValid: true, payer };
    },
    async settle() {
      calls.settle += 1;
      return { success: true, transaction: "stand-in-transaction", network, payer };
    },
  };
}

async function withSeller(network, run) {
  const payTo = Keypair.random().publicKey();
  const facilitator = standInFacilitator(network);
  const app = express().use(createRoutes({ facilitatorClient: facilitator, network, payTo })); // as server.mjs does
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await run({ base, url: `${base}${ROUTE}`, payTo, facilitator });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function challenge(url, body = CART) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  assert.equal(response.status, 402);
  return decodePaymentRequiredHeader(response.headers.get("payment-required"));
}

async function pay(url, required, body, contentType = "application/json") {
  const payload = { x402Version: 2, accepted: required.accepts[0], resource: required.resource, payload: { transaction: "AAAA" } };
  return fetch(url, {
    method: "POST",
    headers: { "content-type": contentType, "payment-signature": encodePaymentSignatureHeader(payload) },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

for (const network of ["stellar:testnet", "stellar:pubnet"]) {
  test(`${network}: the 402 asks for the cart total, configured payTo, network, USDC and lifetime`, async () => {
    await withSeller(network, async ({ url, payTo, facilitator }) => {
      const required = await challenge(url);
      assert.equal(required.accepts.length, 1);
      const [offer] = required.accepts;
      assert.equal(offer.scheme, "exact");
      assert.equal(offer.network, network);
      assert.equal(offer.payTo, payTo);
      assert.equal(offer.asset, USDC[network]);
      assert.equal(offer.amount, "700000", "$0.07 cart total in 7-decimal USDC atomic units");
      assert.equal(offer.maxTimeoutSeconds, LIFETIME_SECONDS);
      assert.deepEqual(facilitator.calls, { verify: 0, settle: 0 });
    });
  });
}

test("the 402 amount follows the cart, and an invalid cart still gets a valid fallback challenge", async () => {
  await withSeller("stellar:testnet", async ({ url }) => {
    const twoNotebooks = { storeId: "campus-corner", items: [{ sku: "notebook", qty: 2 }] }; // 2 x $0.03
    assert.equal((await challenge(url, twoNotebooks)).accepts[0].amount, "600000");
    const invalid = { storeId: "dorm-depot", items: [{ sku: "no-such-sku", qty: 1 }] };
    assert.equal((await challenge(url, invalid)).accepts[0].amount, "100000", "PRICE fallback of $0.01");
  });
});

test("health, stores, catalog, dashboard and orders are free", async () => {
  await withSeller("stellar:testnet", async ({ base }) => {
    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true, network: "stellar:testnet" });

    const stores = await (await fetch(`${base}/stores`)).json();
    assert.deepEqual(stores.stores.map((s) => s.storeId), ["campus-corner", "dorm-depot", "study-supply"]);

    const catalog = await (await fetch(`${base}/stores/dorm-depot/catalog`)).json();
    assert.equal(catalog.name, "Dorm Depot");
    assert.equal(catalog.products.find((p) => p.sku === "notebook").priceCents, 2);
    assert.equal((await fetch(`${base}/stores/nope/catalog`)).status, 404);

    const dashboard = await fetch(`${base}/`);
    assert.equal(dashboard.status, 200);
    assert.match(await dashboard.text(), /Addie402/);

    assert.deepEqual(await (await fetch(`${base}/orders`)).json(), { orders: [] });
    assert.equal((await fetch(`${base}/orders/ord-9999`)).status, 404);
  });
});

test("quote prices a cart for free, reports availability, and refuses invalid carts with 400", async () => {
  await withSeller("stellar:testnet", async ({ base }) => {
    const quote = await fetch(`${base}/quote`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(CART),
    });
    assert.equal(quote.status, 200);
    const body = await quote.json();
    assert.equal(body.totalCents, 7);
    assert.equal(body.totalUsd, "$0.07");
    assert.equal(body.available, true);
    assert.equal(body.items.find((i) => i.sku === "instant-noodles").lineTotalCents, 3);

    const overStock = await fetch(`${base}/quote`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ storeId: "study-supply", items: [{ sku: "charger-cable", qty: 5 }] }),
    });
    assert.equal(overStock.status, 200);
    assert.equal((await overStock.json()).available, false, "stock is 4, cart wants 5");

    for (const bad of [
      { storeId: "nope", items: [{ sku: "pen", qty: 1 }] },
      { storeId: "dorm-depot", items: [{ sku: "nope", qty: 1 }] },
      { storeId: "dorm-depot", items: [] },
      { storeId: "dorm-depot", items: [{ sku: "pen", qty: 0 }] },
      { storeId: "dorm-depot", items: [{ sku: "charger-cable", qty: 99 }] }, // over the $1.00 demo cap
    ]) {
      const response = await fetch(`${base}/quote`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(bad),
      });
      assert.equal(response.status, 400, JSON.stringify(bad));
    }
  });
});

test("a valid paid checkout settles once, creates the order and decrements stock", async () => {
  await withSeller("stellar:testnet", async ({ base, url, facilitator }) => {
    const response = await pay(url, await challenge(url), CART);
    assert.equal(response.status, 200);
    const receipt = await response.json();
    assert.equal(receipt.orderId, "ord-0001");
    assert.equal(receipt.storeId, "dorm-depot");
    assert.equal(receipt.totalCents, 7);
    assert.equal(receipt.totalUsd, "$0.07");
    assert.equal(receipt.status, "paid");
    assert.equal(receipt.network, "stellar:testnet");
    assert.equal(receipt.receipt.orderId, "ord-0001");
    assert.deepEqual(facilitator.calls, { verify: 1, settle: 1 });

    const orders = await (await fetch(`${base}/orders`)).json();
    assert.equal(orders.orders.length, 1);
    assert.equal(orders.orders[0].orderId, "ord-0001");
    const order = await (await fetch(`${base}/orders/ord-0001`)).json();
    assert.equal(order.agentId, "test-buyer");

    const catalog = await (await fetch(`${base}/stores/dorm-depot/catalog`)).json();
    assert.equal(catalog.products.find((p) => p.sku === "notebook").stock, 14, "15 - 1");
    assert.equal(catalog.products.find((p) => p.sku === "pen").stock, 39, "40 - 1");
  });
});

const refused = [
  ["the reject case (unknown sku)", { storeId: "dorm-depot", items: [{ sku: "no-such-sku", qty: 1 }] }, "application/json", 400],
  ["an empty cart", { storeId: "dorm-depot", items: [] }, "application/json", 400],
  ["an unknown store", { storeId: "nope", items: [{ sku: "pen", qty: 1 }] }, "application/json", 400],
  ["more than the stock", { storeId: "study-supply", items: [{ sku: "charger-cable", qty: 5 }] }, "application/json", 400],
  ["a body that is not JSON", "{not json", "application/json", 400],
  ["a body over 16 KB", JSON.stringify({ storeId: "dorm-depot", items: [{ sku: "pen", qty: 1 }], note: "x".repeat(17 * 1024) }), "application/json", 413],
  ["a body that is not sent as JSON", "storeId=dorm-depot", "application/x-www-form-urlencoded", 400],
];
for (const [what, body, contentType, status] of refused) {
  test(`${what}: refused with ${status} after the payment is verified, and not settled`, async () => {
    await withSeller("stellar:testnet", async ({ base, url, facilitator }) => {
      const response = await pay(url, await challenge(url, body), body, contentType);
      assert.equal(response.status, status);
      assert.equal(facilitator.calls.verify, 1, "the payment was verified, so X402-11 has something to watch");
      assert.equal(facilitator.calls.settle, 0, "a refused checkout is not settled");
      assert.deepEqual(await (await fetch(`${base}/orders`)).json(), { orders: [] }, "no order was created");
    });
  });
}

test("an idempotency key returns the same order without decrementing stock twice", async () => {
  await withSeller("stellar:testnet", async ({ base, url, facilitator }) => {
    const body = { ...CART, idempotencyKey: "test-key-1" };
    const first = await (await pay(url, await challenge(url, body), body)).json();
    const secondResponse = await pay(url, await challenge(url, body), body);
    assert.equal(secondResponse.status, 200);
    const second = await secondResponse.json();
    assert.equal(second.orderId, first.orderId);
    assert.equal(second.duplicate, true);
    // Honest caveat, also in the README: a retry carrying a fresh payment is settled again by the
    // middleware (it settles every answer below 400), even though no second order is created.
    assert.equal(facilitator.calls.settle, 2);

    const orders = await (await fetch(`${base}/orders`)).json();
    assert.equal(orders.orders.length, 1);
    const catalog = await (await fetch(`${base}/stores/dorm-depot/catalog`)).json();
    assert.equal(catalog.products.find((p) => p.sku === "notebook").stock, 14, "decremented once");

    const clash = { storeId: "campus-corner", items: [{ sku: "pen", qty: 1 }], idempotencyKey: "test-key-1" };
    const clashResponse = await pay(url, await challenge(url, clash), clash);
    assert.equal(clashResponse.status, 409, "same key, different cart");
  });
});

test("without a payment, checkout answers 402 and the facilitator is not asked to settle", async () => {
  await withSeller("stellar:testnet", async ({ url, facilitator }) => {
    for (const path of ["", "/", "?x=1"]) {
      const response = await fetch(url + path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(CART),
      });
      assert.equal(response.status, 402, `POST ${ROUTE}${path}`);
    }
    assert.equal(facilitator.calls.settle, 0);
  });
});

test("quoteCart and chooseCheapestStore: the buyer agent picks the cheapest store within budget", () => {
  const items = CART.items;
  const quotes = STORES.map((store) => quoteCart(STORES, store.storeId, items));
  assert.deepEqual(
    quotes.map((q) => [q.storeId, q.totalCents]),
    [
      ["campus-corner", 8],
      ["dorm-depot", 7],
      ["study-supply", 9],
    ],
  );
  assert.equal(chooseCheapestStore(quotes, 8).storeId, "dorm-depot", "cheapest, and Study Supply is over budget");
  assert.equal(chooseCheapestStore(quotes, 6), null, "nothing fits a $0.06 budget");
  const outOfStock = quotes.map((q) => (q.storeId === "dorm-depot" ? { ...q, available: false } : q));
  assert.equal(chooseCheapestStore(outOfStock, 8).storeId, "campus-corner", "skips unavailable stores");
});
