<p align="center"><img src="docs/logo.png" alt="Addie402 logo" width="160"></p>

<h1 align="center">Addie402</h1>

<p align="center">
  <a href="https://github.com/0xlazycompiler/addie402/actions/workflows/wasit.yml"><img src="https://github.com/0xlazycompiler/addie402/actions/workflows/wasit.yml/badge.svg?branch=main" alt="Wasit"></a>
</p>

<p align="center"><strong>Addie adds it, pays for it, done.</strong></p>

Online stores are built for humans: pictures, carts, checkout buttons. An AI agent cannot press any of
that. Addie402 gives a store a checkout lane for agents instead. The agent reads the catalog, asks for a
quote, and pays over [x402](https://www.x402.org) on Stellar — exactly the cart total, because the price
comes from the cart itself. The order lands in the store's order book like any other order.

Addie is named for _add to cart_, the one button agents could never press. It is for people who run
agents that need to buy things, and for shops that want those agents as customers.

Built for the Wasit Labs "Build a Mini Agent" workshop (x402 on Stellar), from the
[wasit-starter](https://github.com/wasit-labs/wasit-starter) template. Report issue:
[wasit-labs/wasit#118](https://github.com/wasit-labs/wasit/issues/118).

**Try it live: https://addie402.conoisseur.xyz** — no account, no key, everything runs on Stellar testnet.

[Watch the demo](https://youtu.be/C6CYoTFuyrU) (42 seconds).

## The shopping trip

Three demo campus stores sell the same things at different prices, so the agent has something to compare:

| Store            | Notebook | Pen   | Instant noodles | Bottled water | Cart total |
| ---------------- | -------- | ----- | --------------- | ------------- | ---------- |
| Campus Corner    | $0.03    | $0.02 | $0.02           | $0.01         | $0.08      |
| Dorm Depot       | $0.02    | $0.01 | $0.03           | $0.01         | **$0.07**  |
| Study Supply Co. | $0.04    | $0.01 | $0.02           | $0.02         | $0.09      |

You give Addie a shopping list and a budget. The budget is a hard limit, not a suggestion:

```text
Addie402 buyer agent: budget $0.08, list notebook x1, pen x1, instant-noodles x1, bottled-water x1
  Campus Corner: $0.08 (within budget)
  Dorm Depot: $0.07 (within budget)
  Study Supply Co.: $0.09 (over budget by $0.01)
Cheapest within budget: Dorm Depot at $0.07. Checking out...
Order ord-0001 at Dorm Depot: $0.07, status paid.
```

That purchase really happened on Stellar testnet:
[settlement transaction](https://stellar.expert/explorer/testnet/tx/53f8417f1e817b2b56df3d7aef5c0e9501e8dc63593250b37b68f25a04ef2a5a).
Prices are demo cents, and any cart is capped at $1.00, so a run never moves real money.

## How to run

You need Node 22 or newer.

```sh
npm ci --ignore-scripts
npm test          # offline: stand-in facilitator, nothing is signed or settled
npm start         # testnet seller + dashboard on http://127.0.0.1:4413
```

Open http://127.0.0.1:4413 for the dashboard: stores, catalog with live stock, and orders. In a second
terminal, send the agent shopping:

```sh
npm run agent                                            # default list, $0.08 budget
npm run agent -- --budget 0.06                           # too small: the agent refuses, pays nothing
npm run agent -- --budget 0.10 --items notebook:1,pen:2,charger-cable:1
```

Without `STELLAR_PRIVATE_KEY` the agent stops at the 402 challenge and prints what would be paid — a safe
dry run. With a funded **testnet** secret key in the environment (USDC trustline + testnet USDC), it
signs, pays, and prints the receipt and settlement transaction. The secret is read from the environment
only and never printed. Use a test-only key: a Stellar secret controls the same address on mainnet.

The receiving address is pinned in `wasit.config.json` (`pinned.payTo`), so the seller and Wasit always
agree. The facilitator is OpenZeppelin's Built on Stellar facilitator when `OZ_API_KEY` is set (free
testnet key at https://channels.openzeppelin.com/testnet/gen); on testnet without a key, the public
x402.org facilitator is used.

### On a server

`render.yaml` is a Render blueprint: New → Blueprint → this repo, set `OZ_API_KEY` to a testnet key, and
the dashboard is public. `HOST=0.0.0.0` and Render's `PORT` are already wired.

## What stops a purchase

- **The price is over budget.** Quotes are free, and any store over budget is refused before payment.
- **The cart is invalid.** An unknown SKU, an empty cart, or more than the stock still receives a valid
  402 challenge, then is refused with a 4xx after verification — so the payment is never settled. That is
  the `reject` case in `wasit.config.json`, which Wasit's X402-11 proves.
- **The payment is wrong.** A corrupted signature, a replay, an underpayment, or an expired authorization
  is refused by the facilitator check, and nothing settles.

Retries are safe on the shop side: the same `idempotencyKey` with the same cart returns the original order
without decrementing stock twice; the same key with a different cart is a 409. One caveat: a retry that
carries a _fresh_ payment is settled again by the x402 middleware, even though no second order is created.

## Endpoints

Free (no payment):

| Route                                 | What it does                                                                         |
| ------------------------------------- | ------------------------------------------------------------------------------------ |
| `GET /`                               | HTML dashboard: stores, catalog with live stock, and orders                          |
| `GET /health`                         | `{ ok: true, network }` — Wasit waits for this before a run                          |
| `GET /stores`                         | The three stores                                                                     |
| `GET /stores/:storeId/catalog`        | One store's products, prices and stock                                               |
| `POST /quote`                         | Price a cart: line items, `totalCents`, `totalUsd`, availability. Invalid cart → 400 |
| `GET /orders`, `GET /orders/:orderId` | The order book (demo, in memory)                                                     |

Paid (x402, exact scheme, USDC on Stellar):

| Route            | What it does                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------- |
| `POST /checkout` | Pay the cart total to place the order. Creates the order, decrements stock, returns a receipt |

```json
{
  "storeId": "dorm-depot",
  "items": [
    { "sku": "notebook", "qty": 1 },
    { "sku": "pen", "qty": 1 },
    { "sku": "instant-noodles", "qty": 1 },
    { "sku": "bottled-water", "qty": 1 }
  ],
  "agentId": "addie402-buyer",
  "idempotencyKey": "optional-retry-key"
}
```

## Checked by Wasit

| Run                           | Result                                                                                                                                                                                                                                                                              |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Offline tests                 | 35/35 pass                                                                                                                                                                                                                                                                          |
| Wasit read-only, testnet      | X402-01 to X402-05 PASS                                                                                                                                                                                                                                                             |
| Wasit payment tier, testnet   | **X402-01 to X402-11 PASS, conformant** — $0.03 settled exactly ([tx](https://stellar.expert/explorer/testnet/tx/bf0c748a4f919d39635f819343c0adc0290816345eecf58d7c6e179526364826)); broken, replayed, underpaid and expired payments refused; invalid cart refused and not charged |
| Wasit read-only, mainnet (CI) | X402-01 to X402-05 PASS                                                                                                                                                                                                                                                             |
| CI                            | [Pull request](https://github.com/0xlazycompiler/addie402/pull/1) read-only check, payment checks on push to `main`, mainnet read-only by hand                                                                                                                                      |

One rough edge worth knowing: the public x402.org facilitator timed out during verify twice, which first
looked like a bug in this server. Switching the testnet facilitator to OpenZeppelin Built on Stellar made
the same code pass 11/11.

Run the checks yourself:

```sh
npx -y @wasit-dev/cli@0.8.0 run --read-only --start   # free, X402-01 to X402-05
npx -y @wasit-dev/cli@0.8.0 run --start               # payment tier, needs a testnet payer key
```

## Inspiration, credited honestly

The pattern adapts **x402 Shopify Commerce**, a winning project of the Solana x402 Hackathon: connect an
existing Shopify store in about two minutes, choose which products AI customers may buy, and watch
AI-placed orders arrive in the store backend, paid in USDC over x402. Addie402 keeps that pattern —
catalog, quote, paid checkout, order dashboard — and moves it to Stellar, with a budgeted buyer agent
that comparison-shops across stores. It does **not** integrate with Shopify or any real store: the catalog
is demo data.

## Architecture

```text
client/agent.mjs   budgeted buyer agent: compare stores, refuse over budget, pay x402
server.mjs         entrypoint: settings, facilitator check, mounts the router
src/routes.mjs     free shop front + paid POST /checkout (dynamic price = cart total)
src/shop.mjs       demo catalog, pure quoteCart / chooseCheapestStore, in-memory order book
src/settings.mjs   network, facilitator and payTo settings (from the starter, unchanged)
test/              offline tests against a stand-in facilitator, plus the starter's safety tests
```

One implementation detail: the cart body is parsed _before_ the payment middleware runs, because the
dynamic price reads the cart through the adapter's `getBody()`. Parsing never rejects early — a malformed
body is answered with a 4xx by the checkout handler, after payment verification, so it is never settled.

## Limitations

- **Demo catalog.** Three invented campus stores, hardcoded in `src/shop.mjs`. No Shopify or real-store
  integration, no shipping, no taxes, no refunds.
- **In-memory orders and stock.** Restarting the server resets the shop.
- **Demo prices.** Cents, capped at $1.00 per cart, chosen so workshop runs are safe.
- **One currency, one scheme.** USDC via the x402 exact scheme on Stellar, as Wasit checks.

## License

MIT. See [LICENSE](LICENSE). Built from the wasit-starter template (MIT, Wasit Labs).
