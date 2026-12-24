// Addie402's demo shop: three small campus stores, pure quote/choice logic, and the in-memory order book.
//
// Prices are in USD cents and deliberately tiny (a demo cart is $0.05-$0.10), so a testnet or mainnet run
// never moves real money. Orders and stock live in memory only: restarting the server resets the shop.
// That is a demo limitation, stated in the README; a real store would persist orders and stock.

export class ShopError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/** Hard cap on one cart, so a mistaken quantity can never turn into a large payment. */
export const MAX_CART_CENTS = 100; // $1.00

const product = (sku, name, priceCents, stock) => ({ sku, name, priceCents, stock });

/** The demo catalog. The same SKUs appear in several stores at different prices, so an agent can compare. */
export const STORES = [
  {
    storeId: "campus-corner",
    name: "Campus Corner",
    tagline: "The shop by the library gate",
    products: [
      product("notebook", "Notebook A5", 3, 20),
      product("pen", "Ballpoint pen", 2, 50),
      product("sticky-notes", "Sticky notes", 2, 30),
      product("instant-noodles", "Instant noodles", 2, 40),
      product("bottled-water", "Bottled water 600ml", 1, 60),
      product("charger-cable", "Phone charger cable", 9, 8),
      product("highlighter", "Highlighter", 3, 25),
      product("snack-bar", "Snack bar", 2, 35),
    ],
  },
  {
    storeId: "dorm-depot",
    name: "Dorm Depot",
    tagline: "Dorm supplies, student prices",
    products: [
      product("notebook", "Notebook A5", 2, 15),
      product("pen", "Ballpoint pen", 1, 40),
      product("sticky-notes", "Sticky notes", 3, 12),
      product("instant-noodles", "Instant noodles", 3, 50),
      product("bottled-water", "Bottled water 600ml", 1, 45),
      product("charger-cable", "Phone charger cable", 7, 5),
      product("highlighter", "Highlighter", 2, 20),
      product("snack-bar", "Snack bar", 1, 28),
    ],
  },
  {
    storeId: "study-supply",
    name: "Study Supply Co.",
    tagline: "Premium stationery, premium prices",
    products: [
      product("notebook", "Notebook A5", 4, 10),
      product("pen", "Ballpoint pen", 1, 30),
      product("sticky-notes", "Sticky notes", 2, 18),
      product("instant-noodles", "Instant noodles", 2, 25),
      product("bottled-water", "Bottled water 600ml", 2, 30),
      product("charger-cable", "Phone charger cable", 12, 4),
      product("highlighter", "Highlighter", 4, 15),
      product("snack-bar", "Snack bar", 3, 20),
    ],
  },
];

export const centsToUsd = (cents) => `$${(cents / 100).toFixed(2)}`;

/** A fresh, mutable copy of the catalog plus empty order/idempotency books. One per server process. */
export function createShopState() {
  return {
    stores: structuredClone(STORES),
    orders: new Map(), // orderId -> order
    byIdempotencyKey: new Map(), // idempotencyKey -> { fingerprint, orderId }
    nextOrderNumber: 1,
  };
}

function findStore(stores, storeId) {
  if (typeof storeId !== "string" || storeId.trim() === "") {
    throw new ShopError("storeId is required");
  }
  const store = stores.find((s) => s.storeId === storeId);
  if (!store) throw new ShopError(`unknown store: ${storeId.slice(0, 60)}`);
  return store;
}

/** Validate and normalize a cart body into merged [{ sku, qty }] lines. Throws ShopError on anything invalid. */
export function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ShopError("items must be a non-empty array of { sku, qty }");
  }
  if (items.length > 20) throw new ShopError("items may hold at most 20 lines");
  const merged = new Map();
  for (const line of items) {
    const sku = line?.sku;
    const qty = line?.qty;
    if (typeof sku !== "string" || sku.trim() === "" || sku.length > 60) {
      throw new ShopError("each item needs a sku string");
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
      throw new ShopError(`qty for ${sku.slice(0, 60)} must be a whole number from 1 to 99`);
    }
    merged.set(sku, (merged.get(sku) ?? 0) + qty);
  }
  return [...merged.entries()].map(([sku, qty]) => ({ sku, qty }));
}

/**
 * Price a cart at one store. Pure: reads the catalog, changes nothing.
 * Over-stock lines are reported (available: false), not an error here; checkout refuses them.
 * Unknown store/SKU, bad quantities and carts over the cap throw ShopError (400).
 */
export function quoteCart(stores, storeId, items) {
  const store = findStore(stores, storeId);
  const lines = normalizeItems(items).map(({ sku, qty }) => {
    const item = store.products.find((p) => p.sku === sku);
    if (!item) throw new ShopError(`unknown sku at ${store.storeId}: ${sku.slice(0, 60)}`);
    return {
      sku,
      name: item.name,
      qty,
      unitPriceCents: item.priceCents,
      lineTotalCents: item.priceCents * qty,
      stock: item.stock,
      available: item.stock >= qty,
    };
  });
  const totalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  if (totalCents > MAX_CART_CENTS) {
    throw new ShopError(`cart total ${centsToUsd(totalCents)} is over the demo cap of ${centsToUsd(MAX_CART_CENTS)}`);
  }
  return {
    storeId: store.storeId,
    storeName: store.name,
    items: lines,
    totalCents,
    totalUsd: centsToUsd(totalCents),
    available: lines.every((line) => line.available),
  };
}

/**
 * The buyer agent's choice: the cheapest available quote within budget, or null when nothing fits.
 * Quotes are quoteCart results (or { storeId, totalCents, available } shapes).
 */
export function chooseCheapestStore(quotes, budgetCents) {
  const fitting = quotes
    .filter((quote) => quote && quote.available && Number.isInteger(quote.totalCents) && quote.totalCents <= budgetCents)
    .sort((a, b) => a.totalCents - b.totalCents);
  return fitting[0] ?? null;
}

function optionalText(value, field, maxLength) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string" || value.length > maxLength) {
    throw new ShopError(`${field} must be a string of at most ${maxLength} characters`);
  }
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

/**
 * Place an order against the state: validates the cart, refuses over-stock, decrements stock, records the order.
 * A repeated idempotencyKey with the same cart returns the original order (duplicate: true) without touching
 * stock again; the same key with a different cart is a 409. Note the payment caveat in routes.mjs/README:
 * the x402 middleware settles any response below 400, so a retry that carries a fresh payment is settled again
 * even though no second order is created. Reuse the original payment response instead of paying twice.
 */
export function placeOrder(state, { storeId, items, agentId, buyerNote, idempotencyKey, network } = {}) {
  const key = optionalText(idempotencyKey, "idempotencyKey", 128);
  const quote = quoteCart(state.stores, storeId, items);
  const fingerprint = JSON.stringify({
    storeId: quote.storeId,
    items: quote.items.map(({ sku, qty }) => ({ sku, qty })),
  });
  if (key !== undefined) {
    const seen = state.byIdempotencyKey.get(key);
    if (seen) {
      if (seen.fingerprint !== fingerprint) {
        throw new ShopError("idempotencyKey was already used for a different cart", 409);
      }
      return { order: state.orders.get(seen.orderId), duplicate: true };
    }
  }
  if (!quote.available) {
    const short = quote.items.filter((line) => !line.available).map((line) => line.sku).join(", ");
    throw new ShopError(`not enough stock for: ${short}`);
  }
  const store = state.stores.find((s) => s.storeId === quote.storeId);
  for (const line of quote.items) {
    store.products.find((p) => p.sku === line.sku).stock -= line.qty;
  }
  const order = {
    orderId: `ord-${String(state.nextOrderNumber++).padStart(4, "0")}`,
    storeId: quote.storeId,
    storeName: quote.storeName,
    items: quote.items.map(({ sku, name, qty, unitPriceCents, lineTotalCents }) => ({
      sku,
      name,
      qty,
      unitPriceCents,
      lineTotalCents,
    })),
    totalCents: quote.totalCents,
    totalUsd: quote.totalUsd,
    status: "paid",
    network,
    agentId: optionalText(agentId, "agentId", 80),
    buyerNote: optionalText(buyerNote, "buyerNote", 200),
    createdAt: new Date().toISOString(),
  };
  state.orders.set(order.orderId, order);
  if (key !== undefined) state.byIdempotencyKey.set(key, { fingerprint, orderId: order.orderId });
  return { order, duplicate: false };
}

/** Public catalog view of one store (live stock included). */
export function storeView(store) {
  return {
    storeId: store.storeId,
    name: store.name,
    tagline: store.tagline,
    products: store.products.map((p) => ({
      sku: p.sku,
      name: p.name,
      priceCents: p.priceCents,
      priceUsd: centsToUsd(p.priceCents),
      stock: p.stock,
    })),
  };
}
