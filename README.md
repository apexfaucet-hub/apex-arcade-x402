# APEX Arcade — Open-Source x402 Web App & AI Boss Duel Game

**Play Live Now:** [https://apexfaucet.xyz/arcade/](https://apexfaucet.xyz/arcade/)  
**SDK & OpenAI Drop-In Proxy (`npm`):** [`apex-x402`](https://www.npmjs.com/package/apex-x402) · [apexfaucet-hub/apex-x402](https://github.com/apexfaucet-hub/apex-x402)

An owned, zero-dependency, MIT-licensed consumer web app and turn-based AI game where **every user action triggers real sub-cent x402 micropayments (`$0.001–$0.05`)** directly from the browser — zero backend required when forked!

## What's Inside (4 Live x402 Modes)
1. **⚔️ AI Boss Duel (`$0.001/turn` + `$0.005` FLUX Summon):** Battle 5 escalating crypto bosses refereed live by `gpt-oss-120b` (`/api/x402/chat-completions`), summon custom FLUX.2 HD fighter portraits (`/api/x402/image-generate`), pull live web-search crit buffs (`/api/x402/web-search`), and climb the live Global Arena Leaderboard.
2. **🎯 Alpha & Rug Sniper (`$0.001–$0.01`):** One-click pre-trade honeypot & rug verdicts (`/api/x402/token-rug-gate`), live Solana & Base momentum dip tape (`/api/x402/hot-momentum-tape`), Solana DEX arb radar (`/api/x402/sol-arb-radar`), Chainlink prices, breaking crypto news, Polymarket odds, and 1-click AI Trade Thesis.
3. **🎨 Sub-Cent AI Studio (`$0.001` Chat / `$0.005` Image):** Multi-model 120B chat (`gpt-oss-120b`, `llama-3.3-70b`, `qwen3-30b`) with optional live web-search grounding + FLUX.2 image studio — no `$20/mo` subscription.
4. **🚀 Gas Drop & Omega Gateway:** Instant `$0.05` native gas drops on Base/Solana/X1/Arc (`/api/x402/send-gas`) and live execution of **50,707 external Coinbase Bazaar x402 APIs** with Fondula v2 post-quantum proofs (`/api/x402/omega-pay`).

## 4 Frictionless Browser Payment Rails (Zero Backend Needed)
- **🎁 Instant Free Trial (`$0.05` = 50 turns):** Calls `POST /api/pass/trial` — play in 2 seconds with no wallet or card.
- **🦊 Direct Gasless Base USDC (`EIP-3009`):** MetaMask / Coinbase Wallet / Rabby signs `TransferWithAuthorization` (`PAYMENT-SIGNATURE`) with **$0 user gas**, settling directly through Coinbase CDP / Base mainnet.
- **⚡ 1-Signature Arcade Pass (`$0.10` USDC = 120 popup-free turns):** Signs one gasless x402 payment to `/api/x402/api-pass-starter` to unlock a `$0.12` `apx_...` session key.
- **💳 `$1` Card Pass (1,000 turns):** One-click Stripe / Apple Pay / Google Pay checkout via `/api/pass/checkout`.

## Run Locally or Deploy in 10 Seconds

```bash
git clone https://github.com/apexfaucet-hub/apex-arcade-x402.git
cd apex-arcade-x402
npm start
# Open http://127.0.0.1:4173/
```

Or deploy directly to **Vercel**, **Cloudflare Pages**, **Netlify**, or **GitHub Pages** as a pure static site — `https://apexfaucet.xyz/api/x402/*` serves `Access-Control-Allow-Origin: *` out of the box.

## License
MIT — fork, customize, re-skin, and ship your own x402 app or game freely.
