# Luna Desk v5.4 — Primary-source intelligence

- Nine **strict, fixed HTTPS origin URLs**, no arbitrary URLs / model-side browsing / browser-originated credential forwarding: SEC EDGAR NVIDIA/Apple/Microsoft filing metadata; World Bank US annual inflation; World Bank US annual GDP growth; Coinbase BTC/ETH/SOL/DOGE USD spot reference tickers.
- Each explicit fetch requires a valid local Governance Owner bearer token and `FETCH ONE PUBLIC SOURCE` confirmation. Maximum 20 attempts/day (persisted), 20s successful-source cooldown, one active fetch, max raw body 8MB, no automatic refresh, no subscriptions, no trading.
- Permanent raw source bytes are SHA-256-addressed; normalized results have their own SHA-256; records and fetch attempts use a local hash-linked journal. **No third-party audit, publisher signature, or Owner cryptographic signature is implied**.
- Source transport is a publisher-domain HTTP(S) response with structural validation, NOT a guarantee of completeness, prices, economics revisions, licensing or market accuracy. World Bank annual indicators are stale compared with live macro data.
- New optional four-agent `worldbank-us-inflation` mission supplies the actual normalized annual source observations. The normal mission engine still owns the explicit paid run and prohibits autonomous tools.
- Read-only structural scoring requires evidence ID citations and named review stages. It does NOT establish factual correctness, reasoning quality, profitable forecasts or tradable strategy readiness.
- Source availability depends on internet, public endpoint stability and anti-bot policy. Read-only offline tests use synthetic HTTP fixtures and do not certify production network access.
