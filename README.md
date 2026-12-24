# Addie402

**Addie adds it, pays for it, done.** An AI-only checkout lane for ordinary stores — named for *add to cart*, the one button agents could never press.

Ordinary online stores are built for humans: pictures, carts, checkout buttons. An AI agent cannot use any of
that. Addie402 gives a store a machine-readable lane instead: the agent reads the catalog, quotes a cart for
free, then pays the cart total over [x402](https://www.x402.org) on Stellar to check out. The order appears
in the store's order book like any other order.

Built for the Wasit Labs "Build a Mini Agent" workshop (x402 on Stellar), from the
[wasit-starter](https://github.com/wasit-labs/wasit-starter) template.

## Inspiration, credited honestly

The pattern adapts **x402 Shopify Commerce**, a winning project of the Solana x402 Hackathon: connect an
existing Shopify store in about two minutes, choose which products AI customers may buy, and watch AI-placed
orders arrive in the store backend, paid in USDC over x402. Addie402 keeps that pattern — catalog, quote,
paid checkout, order dashboard — and moves it to Stellar, with a budgeted buyer agent that comparison-shops
across stores. It does **not** integrate with Shopify or any real store: the catalog is demo data (below).

## How it works

Three demo campus stores sell overlapping products at different prices, so an agent has something to compare:

| Store | Notebook | Pen | Instant noodles | Bottled water | Default cart total |
| --- | --- | --- | --- | --- | --- |
| Campus Corner | $0.03 | $0.02 | $0.02 | $0.01 | $0.08 |
| Dorm Depot | $0.02 | $0.01 | $0.03 | $0.01 | **$0.07** |
| Study Supply Co. | $0.04 | $0.01 | $0.02 | $0.02 | $0.09 |

Prices are USD cents, deliberately tiny: a demo cart is $0.05–$0.10 and any cart is capped at $1.00, so a
testnet or mainnet run never moves real money.

The buyer agent (`client/agent.mjs`) is given a shopping list and a budget. It quotes every store, prints the
comparison, refuses stores that are over budget or out of stock, and checks out at the cheapest store that
fits — paying the exact cart total, because `POST /checkout` is priced dynamically from the cart in the
request body.

## Endpoints

Free (no payment):

| Route | What it does |
| --- | --- |
| `GET /` | HTML dashboard: stores, catalog with live stock, and orders |
| `GET /health` | `{ ok: true, network }` — Wasit waits for this before a run |
| `GET /stores` | The three stores |
| `GET /stores/:storeId/catalog` | One store's products, prices and stock |
| `POST /quote` | Price a cart: line items, `totalCents`, `totalUsd`, availability. Invalid cart → 400 |
| `GET /orders`, `GET /orders/:orderId` | The order book (demo, in memory) |

Paid (x402, exact scheme, USDC on Stellar):

| Route | What it does |
| --- | --- |
| `POST /checkout` | Pay the cart total to place the order. Creates the order, decrements stock, returns a receipt |

A cart body looks like:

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

Refusals are honest and uncharged: an unknown store/SKU, an empty cart, more than the stock, or a malformed
body still receives a valid 402 challenge first (priced at a $0.01 fallback, since the real total cannot be
computed), and after the payment is verified the handler answers 4xx — so the payment is never settled. That
is the `reject` case declared in `wasit.config.json`, which Wasit's check X402-11 uses to prove a refused
request is not charged.

`idempotencyKey` makes retries safe on the shop side: the same key with the same cart returns the original
order without decrementing stock twice (the same key with a different cart is a 409). One caveat: the x402
middleware settles every response below 400, so a retry that carries a *fresh* payment is settled again even
though no second order is created. Reuse the original payment response instead of paying twice.

## Run it

Requires Node 22 or later.

```sh
npm ci --ignore-scripts
npm test          # offline: stand-in facilitator, nothing is signed or settled
```

The server refuses to start until `wasit.config.json` holds a real receiving address (see "Wasit steps"
below) — that is the starter template's safety check, kept on purpose. Once `pinned.payTo` is set:

```sh
npm start                                   # testnet, http://127.0.0.1:4413
curl http://127.0.0.1:4413/stores
curl http://127.0.0.1:4413/stores/dorm-depot/catalog
curl -X POST http://127.0.0.1:4413/quote -H 'content-type: application/json' \
  -d '{"storeId":"dorm-depot","items":[{"sku":"notebook","qty":1},{"sku":"pen","qty":1}]}'
curl -i -X POST http://127.0.0.1:4413/checkout -H 'content-type: application/json' \
  -d '{"storeId":"dorm-depot","items":[{"sku":"notebook","qty":1},{"sku":"pen","qty":1}]}'
# -> 402 Payment Required, priced at the $0.03 cart total
```

Open `http://127.0.0.1:4413/` for the dashboard.

## Send the buyer agent shopping

```sh
npm run agent                                            # default list, $0.08 budget
npm run agent -- --budget 0.06                           # too small: the agent refuses, pays nothing
npm run agent -- --budget 0.10 --items notebook:1,pen:2,charger-cable:1
```

Without `STELLAR_PRIVATE_KEY` the agent stops at the 402 challenge and prints what would be paid (amount,
payTo, network) — a safe dry run:

```text
Addie402 buyer agent: budget $0.08, list notebook x1, pen x1, instant-noodles x1, bottled-water x1
  Campus Corner: $0.08 (within budget)
  Dorm Depot: $0.07 (within budget)
  Study Supply Co.: $0.09 (over budget by $0.01)
Cheapest within budget: Dorm Depot at $0.07. Checking out...
402 challenge: pay 700000 atomic units of CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA to G... on stellar:testnet (cart total $0.07).
Dry run: STELLAR_PRIVATE_KEY is not set, so nothing was paid. ...
```

With a funded **testnet** secret key in the environment (USDC trustline + testnet USDC), it signs, pays, and
prints the receipt and settlement transaction:

```sh
printf 'Testnet payer secret: '; read -rs STELLAR_PRIVATE_KEY; echo; export STELLAR_PRIVATE_KEY
npm run agent
unset STELLAR_PRIVATE_KEY
```

The secret is read from the environment only, is never printed, and is deleted from the agent process's
environment after the signer is created. Use a test-only key: a Stellar secret key controls the same address
on mainnet, so never put a key that holds mainnet funds into a testnet run.

## Architecture

```text
client/agent.mjs   budgeted buyer agent: compare stores, refuse over budget, pay x402
server.mjs         entrypoint: settings, facilitator check, mounts the router
src/routes.mjs     free shop front + paid POST /checkout (dynamic price = cart total)
src/shop.mjs       demo catalog, pure quoteCart / chooseCheapestStore, in-memory order book
src/settings.mjs   network, facilitator and payTo settings (from the starter, unchanged)
test/              offline tests against a stand-in facilitator, plus the starter's safety tests
```

The network is `X402_NETWORK` (`stellar:testnet` by default, or `stellar:pubnet`). The receiving address is
read from `wasit.config.json` (`pinned.payTo`), so the seller and Wasit always agree. The facilitator is
OpenZeppelin's Built on Stellar facilitator when `OZ_API_KEY` is set (it pays the network fee, so this server
holds no Stellar secret key); on testnet without a key, the public x402.org facilitator is used.

One implementation detail worth knowing: the cart body is parsed *before* the payment middleware runs,
because the dynamic price reads the cart through the adapter's `getBody()`. Parsing never rejects the request
early — a malformed body is remembered and answered with a 4xx by the checkout handler, after payment
verification, so it is never settled.

## Wasit steps (summary)

Full detail lives in the [wasit-starter](https://github.com/wasit-labs/wasit-starter) README; the short
version:

1. Create two Stellar **testnet** accounts (payer and receiver), each funded with test XLM and holding a
   trustline to testnet USDC (`USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`). Get test USDC
   for the payer at [faucet.circle.com](https://faucet.circle.com) (Stellar testnet).
2. Put the receiver's address in `wasit.config.json` (`environments.testnet.pinned.payTo`), replacing the
   placeholder. The server refuses to start until you do.
3. Free checks: `npx -y @wasit-dev/cli@0.8.0 run --read-only --start` — expect PASS for X402-01 to X402-05.
4. Paid testnet checks: give Wasit the payer's testnet secret in your shell
   (`STELLAR_PRIVATE_KEY`, test-only key), run `npx -y @wasit-dev/cli@0.8.0 run --start` — expect PASS for
   X402-01 to X402-11. The settled payment is the config cart: notebook + pen at Dorm Depot, $0.03. The
   reject case is a cart with an unknown SKU.
5. Push to a public GitHub repo: `.github/workflows/wasit.yml` runs the free checks on pull requests, and
   the paid testnet checks on pushes to `main` when the `WASIT_TESTNET_PAYER` repository secret is set.
6. Mainnet is optional and by hand only (read-only job, then the paid job in the `wasit-mainnet` GitHub
   environment). `maxRunUsd` stays capped at 1; the config cart settles $0.03.

Never commit, paste or share a key, and never show one on screen in a demo video. `.gitignore` keeps `.env`
out of git.

## Limitations

- **Demo catalog.** Three invented campus stores, hardcoded in `src/shop.mjs`. No Shopify or real-store
  integration, no shipping, no taxes, no refunds.
- **In-memory orders and stock.** Restarting the server resets the shop. A real store would persist both.
- **Prices are demo prices.** Cents, capped at $1.00 per cart, chosen so workshop runs are safe — not a
  pricing model.
- **Idempotent retry caveat.** A retry with a fresh payment settles again (see Endpoints); the shop side
  still creates only one order.
- **One currency, one scheme.** USDC via the x402 exact scheme on Stellar testnet/mainnet, as Wasit checks.

## License

MIT. See [LICENSE](LICENSE). Built from the wasit-starter template (MIT, Wasit Labs).

## Wasit submission

Testnet payment checks (X402-01 to X402-11) pass against the OpenZeppelin Built on Stellar facilitator; see the Wasit report issue for transaction references.
