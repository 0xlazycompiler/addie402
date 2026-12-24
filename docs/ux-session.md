# Addie402 UX session — demo script (draft)

A 60–90 second recording that shows the whole story: a budgeted buyer agent comparison-shops three stores,
rejects the one over budget, pays the cart total over x402 on Stellar testnet, and the order appears in the
store dashboard.

Status: draft. Placeholders marked `TODO` are filled after the testnet run.

- Repo: TODO (public GitHub URL)
- UX session video: TODO (link)
- Wasit report issue: TODO (link)
- Settlement transaction: TODO (testnet tx hash / explorer link)
- Order id from the recording: TODO

## Before recording

- [ ] `wasit.config.json` holds the real testnet `payTo` (receiver with USDC trustline); server starts clean.
- [ ] Payer testnet account funded: test XLM, USDC trustline, testnet USDC from the faucet.
- [ ] `STELLAR_PRIVATE_KEY` set in the shell **before** recording starts. Never type or show a secret on
      screen; do not run any command that prints a key while recording.
- [ ] Server freshly restarted, so the dashboard shows zero orders and full stock.
- [ ] Two windows ready: terminal (agent) and browser (`http://127.0.0.1:4413/` dashboard).
- [ ] Terminal font large enough to read; notifications off.

## Script

**0:00–0:10 — The problem.** Show the dashboard: three campus stores, same products, different prices.
Say: "Online stores are built for humans. Addie402 gives them a checkout lane for AI agents."

**0:10–0:30 — The agent shops.** In the terminal:

```sh
npm run agent
```

Point at the comparison as it prints: Campus Corner $0.08, Dorm Depot $0.07, Study Supply Co. $0.09 —
over the agent's $0.08 budget, so the agent refuses it and picks Dorm Depot.

**0:30–0:50 — The agent pays.** The agent prints the 402 challenge (cart total $0.07, payTo, network),
signs, pays, and prints the receipt plus settlement transaction. Say: "The price is not fixed — checkout is
priced from the cart itself, and the agent pays exactly the total."

**0:50–1:10 — The order lands.** Refresh the dashboard: order `ord-0001` (TODO: actual id) at Dorm Depot,
$0.07, status paid, stock decremented. Open the settlement transaction on the explorer (TODO: link) to show
the payment on Stellar testnet.

**1:10–1:30 — The refusal.** Optional but strong: run the agent with a budget nothing fits.

```sh
npm run agent -- --budget 0.06
```

Every store is over budget, the agent refuses to check out, and nothing is paid. Say: "The budget is a hard
limit, not a suggestion."

## What to capture

- [ ] The three-store comparison with the over-budget refusal visible.
- [ ] The 402 challenge line and the receipt/settlement output.
- [ ] The dashboard before (no orders) and after (order paid, stock down).
- [ ] The explorer page for the settlement transaction.
- [ ] No secret key, API key, or shell history visible in any frame.

## Notes for the report issue

- Pattern adapted from x402 Shopify Commerce (Solana x402 Hackathon winner), credited in the README; no real
  Shopify integration — demo catalog, in-memory orders.
- Dynamic price: `POST /checkout` is priced from the cart body; an invalid cart still gets a valid 402
  challenge (fallback price) and is refused with a 4xx after verification, so it is never settled
  (Wasit X402-11 reject case: unknown SKU).
- Feedback for Wasit: TODO (fill after the run — what was smooth, what was confusing).
