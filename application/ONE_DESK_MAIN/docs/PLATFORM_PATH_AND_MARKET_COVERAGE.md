# Venue compatibility and path from research toward a future autonomous desk

**Recommendation today:** investigate **Hyperliquid testnet first** for a controlled crypto perpetual *execution-API engineering* exercise, but do not treat it as the best venue for all five tracked assets. For actual US equities or regulated index/commodity exposures, an eligible conventional broker API with product permissions may be more appropriate. This is an engineering recommendation, not a completed live agent vote, available-asset guarantee, trade recommendation or approval to link real funds.

The two new analyst identities, Meridian and Circuit, are available for **Owner-initiated independent research responses** in the Trading Desk. Their actual recommendation requires the user to click **Ask both agents for venue reviews**, Hermes to admit two real GPT sessions, and the reports to complete. This application does not fabricate their findings.

## Important distinctions

- **S&P 500**: a benchmark index, not something an exchange can deliver directly into a wallet. Products include SPY ETFs, ES futures or synthetic index perpetuals — not identical.
- **Bitcoin**: Coinbase BTC-USD spot is the Trading Desk reference. Hyperliquid BTC is a perpetual derivative with funding, liquidation and exchange-specific marks; custody differs from spot.
- **Gold**: COMEX GC futures vs allocated physical bullion, spot XAU/USD, ETF or gold-linked perp differ in carry, settlement and risk.
- **Oil**: NYMEX WTI CL futures and front-month continuous charts have roll costs; Brent, spot oil and perps differ.
- **NVIDIA**: NASDAQ NVDA equity vs a synthetic NVIDIA-linked perp do not have the same legal rights, dividend entitlements, margin or venue rules.

## Hyperliquid technical reality (check current docs before use)

| Interface | Typical purpose | v1.8 implementation |
|---|---|---|
| `POST https://api.hyperliquid.xyz/info` | Public market metadata / price context, some account queries | **Public-only**, native and dynamic HIP-3 metadata enumeration; does not query a user's account |
| `wss://api.hyperliquid.xyz/ws` | Streaming public market and account events where permitted | **Design reference only**, not connected |
| `POST https://api.hyperliquid.xyz/exchange` | Signed authenticated trading and account actions | **NOT IMPLEMENTED, NOT ENABLED** |
| `https://api.hyperliquid-testnet.xyz/info` | Testnet info endpoint | Public-only testnet introspection when selected; **NO TESTNET ORDER API** |
| API/agent wallets | Delegated signing credentials with associated permissions | **NO KEYS OR SIGNER IN LUNA DESK**; future isolated-vault design only |
| HIP-3 builder perps | Third-party-listed derivative markets subject to metadata/oracle requirements | Public metadata enumerated across reported DEXes (up to 60 for bounded UI); no guarantee a specific market is offered |

Official docs to independently verify:
- https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/info-endpoint
- https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/exchange-endpoint
- https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/nonces-and-api-wallets
- https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/websocket
- https://hyperliquid.gitbook.io/hyperliquid-docs/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals

## MetaMask is not itself an exchange

A MetaMask wallet provides an identity and transaction signing path. To trade you still need a specific protocol on a supported chain, with its own liquidity pool/order book, smart contracts, oracle, API, product markets, approvals, allowance revocations and compliance restrictions. A wallet extension is usually interactive; 'autonomy' would require a **separately isolated, policy-limited signing service**, not handing an LLM a recovery phrase. v1.8 has no wallet UI or signature API.

## Future architecture: separate trust planes

`GPT trading researcher` → **read-only observed market / venue data** → `versioned strategy lab` → `pre-registered paper experiment` → `deterministic independent risk validator` → `Owner-signed deployment request` → `separately audited testnet adapter with isolated signer` → `independent fills/balance reconciler` → `incident alert + kill switch` → **separate future Owner authorization for real accounts**.

A model is never allowed to approve its own risk settings, keys or trade authority. Backtest strength does not justify skipping the testnet and prospective evaluation gates.

## TradingView chart entitlement

The Trading Desk embeds the official public TradingView Advanced Chart **widget** (external script, no bundled licensed charting library) for each reference symbol. It depends on network access, third-party availability and the TradingView feed's own entitlements; it does **not** supply executable broker quotes, order routing or proprietary TradingView API access. A separately selected **DATA** mode plots independently sourced local historical closes when retrieval succeeds; source and timestamps are shown.

- https://www.tradingview.com/widget-docs/widgets/charts/advanced-chart/

## Deployment gate checklist — none is auto-accepted

1. Establish verified provider/asset/market ID mapping and product eligibility for all five targets. Preserve actual instrument semantics.
2. Independently verify trading API semantics, access scopes, signing protection, nonce/replay behavior, cancel semantics and real-time balance/open order reconciliation.
3. Fix Owner authentication and H2 signed authority boundary before any external account calls.
4. Implement circuit breakers, maximum loss, exposure caps, staleness gates, blackout/session-aware hours, limit order controls, funding/margin and liquidation logic outside any LLM.
5. Demonstrate historical out-of-sample and prospective paper evaluation; record fees, spread, slippage and negative results.
6. Separate and explicitly approve any testnet deployment with no route to mainnet; then audit all resets/kill switches before considering a future live proposal.

## Official read-only HIP-3 market discovery refinement

The current build queries `perpDexs` and `allPerpMetas` over `POST /info`. Ticker matches for BTC, SPX/SP500/US500, NVDA, GOLD/XAU and WTI/CL/USOIL are **candidates** only, not claims that the synthetic contract tracks the named target accurately. The discovered DEX name, open interest, mark, oracle and funding may be displayed if returned. A status of `observed` with zero matches is not a statement that alternative products do not exist. The source reference is the official [perpetuals info API](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/info-endpoint/perpetuals).

MetaMask's currently documented connector is MetaMask Connect, not a general order-routing layer. TradingView's widget is an external embedded chart, not a licensed server-side market feed or broker execution API.
