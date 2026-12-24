// Addie402 buyer agent: a small budgeted shopper.
//
// It fetches every store, quotes the same shopping list everywhere (free), prints the comparison, refuses
// anything over budget, and checks out at the cheapest store that fits. Checkout is an x402 payment of the
// cart total on Stellar.
//
// Without STELLAR_PRIVATE_KEY it stops at the 402 challenge and prints what would be paid (amount, payTo,
// network) — a safe dry run. With a testnet key in the environment it signs and pays, then prints the
// receipt and settlement info. The secret is read from the environment only and is never printed or stored.
//
// Usage:
//   npm run agent
//   npm run agent -- --budget 0.08 --items notebook:1,pen:2,instant-noodles:1
//   ADDIE402_BASE_URL=http://127.0.0.1:4413 STELLAR_PRIVATE_KEY=... npm run agent
import { x402Client, x402HTTPClient } from "@x402/core/client";
import { decodePaymentRequiredHeader } from "@x402/core/http";
import { createEd25519Signer } from "@x402/stellar";
import { ExactStellarScheme } from "@x402/stellar/exact/client";
import { centsToUsd, chooseCheapestStore } from "../src/shop.mjs";
import { createInterface } from "node:readline/promises";

function parseArgs(argv) {
  const args = {
    baseUrl: process.env.ADDIE402_BASE_URL ?? "http://127.0.0.1:4413",
    budgetCents: 8,
    items: [
      { sku: "notebook", qty: 1 },
      { sku: "pen", qty: 1 },
      { sku: "instant-noodles", qty: 1 },
      { sku: "bottled-water", qty: 1 },
    ],
    agentId: "addie402-buyer",
  };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (flag === "--base-url" && value) args.baseUrl = value;
    else if (flag === "--budget" && value) args.budgetCents = Math.round(Number(value) * 100);
    else if (flag === "--agent-id" && value) args.agentId = value;
    else if (flag === "--items" && value) {
      args.items = value.split(",").map((part) => {
        const [sku, qty] = part.split(":");
        return { sku: sku.trim(), qty: qty === undefined ? 1 : Number(qty) };
      });
    } else if (flag === "--help") {
      console.log("Usage: npm run agent -- [--base-url URL] [--budget 0.08] [--items sku:qty,sku:qty] [--agent-id NAME]");
      process.exit(0);
    } else {
      console.error(`unknown or incomplete argument: ${flag}`);
      process.exit(2);
    }
    i += 1;
  }
  if (!Number.isInteger(args.budgetCents) || args.budgetCents < 1) {
    console.error("--budget must be a positive USD amount, e.g. --budget 0.08");
    process.exit(2);
  }
  args.baseUrl = args.baseUrl.replace(/\/$/, "");
  return args;
}

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
  return response.json();
}

async function postJson(url, body, headers = {}) {
  return fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

const parsed = parseArgs(process.argv.slice(2));
let { baseUrl, budgetCents, items, agentId } = parsed;

// Interactive input: running in a terminal without flags asks for the budget and list,
// so a person (or a demo recording) sees where the numbers come from. Enter keeps the default.
if (process.stdin.isTTY && process.argv.length <= 2) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const budgetAnswer = (await rl.question("Budget in USD [0.08]: ")).trim();
  if (budgetAnswer) budgetCents = Math.round(Number(budgetAnswer) * 100);
  const itemsAnswer = (await rl.question(
    "Shopping list sku:qty, comma separated [notebook:1,pen:1,instant-noodles:1,bottled-water:1]: ",
  )).trim();
  if (itemsAnswer) {
    items = itemsAnswer.split(",").map((part) => {
      const [sku, qty] = part.split(":");
      return { sku: sku.trim(), qty: qty === undefined ? 1 : Number(qty) };
    });
  }
  rl.close();
  if (!Number.isInteger(budgetCents) || budgetCents < 1) {
    console.error("Budget must be a positive USD amount, e.g. 0.08");
    process.exit(2);
  }
}

console.log(`Addie402 buyer agent: budget ${centsToUsd(budgetCents)}, list ${items.map((i) => `${i.sku} x${i.qty}`).join(", ")}`);
const { stores } = await getJson(`${baseUrl}/stores`);

const quotes = [];
for (const store of stores) {
  const response = await postJson(`${baseUrl}/quote`, { storeId: store.storeId, items });
  const quote = await response.json();
  if (!response.ok) {
    console.log(`  ${store.name}: cannot quote (${quote.error ?? response.status})`);
    continue;
  }
  quotes.push(quote);
  const verdict = !quote.available
    ? "out of stock"
    : quote.totalCents > budgetCents
      ? `over budget by ${centsToUsd(quote.totalCents - budgetCents)}`
      : "within budget";
  console.log(`  ${quote.storeName}: ${quote.totalUsd} (${verdict})`);
}

const choice = chooseCheapestStore(quotes, budgetCents);
if (!choice) {
  console.log("No store fits the budget. Refusing to check out.");
  process.exit(2);
}
console.log(`Cheapest within budget: ${choice.storeName} at ${choice.totalUsd}. Checking out...`);

const checkoutBody = {
  storeId: choice.storeId,
  items,
  agentId,
  idempotencyKey: `${agentId}-${Date.now()}`,
};
const challenge = await postJson(`${baseUrl}/checkout`, checkoutBody);
if (challenge.status !== 402) {
  console.error(`Expected a 402 challenge, got ${challenge.status}: ${await challenge.text()}`);
  process.exit(1);
}
const required = decodePaymentRequiredHeader(challenge.headers.get("payment-required"));
const offer = required.accepts[0];
console.log(
  `402 challenge: pay ${offer.amount} atomic units of ${offer.asset} to ${offer.payTo} on ${offer.network} ` +
    `(cart total ${choice.totalUsd}).`,
);

const secret = process.env.STELLAR_PRIVATE_KEY;
if (!secret) {
  console.log(
    "Dry run: STELLAR_PRIVATE_KEY is not set, so nothing was paid. " +
      "Set it to a funded testnet secret key (USDC trustline + testnet USDC) and run again to pay for real on testnet.",
  );
  process.exit(0);
}

// Pay for real. The secret stays in this process's memory and is never printed.
const signer = createEd25519Signer(secret, offer.network);
delete process.env.STELLAR_PRIVATE_KEY;
const client = new x402Client().register(offer.network, new ExactStellarScheme(signer));
const httpClient = new x402HTTPClient(client);
const paymentPayload = await httpClient.createPaymentPayload(required);
const paid = await postJson(`${baseUrl}/checkout`, checkoutBody, httpClient.encodePaymentSignatureHeader(paymentPayload));
const result = await paid.json().catch(() => ({}));
if (!paid.ok) {
  console.error(`Checkout refused with ${paid.status}: ${result.error ?? "unknown error"} (a refused checkout is not settled)`);
  process.exit(1);
}
console.log(`Order ${result.orderId} at ${result.storeName}: ${result.totalUsd}, status ${result.status}.`);
try {
  const settlement = httpClient.getPaymentSettleResponse((name) => paid.headers.get(name));
  if (settlement) {
    console.log(
      `Settlement: success=${settlement.success} network=${settlement.network} ` +
        `transaction=${settlement.transaction ?? "-"} payer=${settlement.payer ?? "-"}`,
    );
  }
} catch {
  console.log("Settlement header could not be decoded; check the order on the dashboard.");
}
console.log(`Receipt: ${JSON.stringify(result.receipt)}`);
