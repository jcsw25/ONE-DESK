# ONE DESK v8.5.2 — Dimon-Directed Paper Orders & Direct Trading Desk Chat

**Baseline:** ONE DESK v8.5.1. Complete cumulative application, not a patch.

**Priority corrections:**

- CEO Dimon is now the sole trading-order *model* authority for new committee-originated Mode B paper orders. Meridian and Circuit are operational execution-desk roles, no longer mandatory paid model approval gates. The deterministic risk engine **is still a mandatory blocking control**.
- The board's original authenticated CEO LONG/SHORT decision is preserved. A separately authorised **one-call genuine Dimon order instruction** selects market, direction, notional, leverage (max 5× for institutional orders), and stop/take percentage zones. The backend validates these terms against fresh derivatives evidence and the source meeting. Dimon can issue NO_TRADE.
- No fictional order is created until a separate Owner consent. The existing derivatives paper engine alone records financial activity. Stops/targets are aligned to the CEO's recorded approximate absolute zones; outdated market evidence blocks execution.
- Trading Desk **Ask Dimon** buttons now actually dispatch one paid-capable Hermes chat after a confirmation (previously they only prefilled the input). The portfolio-wide Dimon quick action also dispatches a genuine request rather than merely prefilling text.
- Manual vs institutional trades stay distinguishable. New orders retain CEO order receipts, research linkage, deterministic risk provenance and clear execution-delegation labels.
- New minimal CEO board-order panel is embedded in the existing Trading Desk. ONE DESK navigation, dark teal theme, Community, and the v8.5 Autonomous Evolution Engine remain intact.

**Compatibility:** Old historical Meridian/Circuit review journals and endpoints are deliberately retained for audit and existing work, but are not required by the new primary CEO order path. Mode A original spot-paper bridge is unchanged. New CEO-directed execution currently supports the separate Mode B derivatives-paper account only.

**Verification:** See `V852_IMPLEMENTATION_AND_ACCEPTANCE.md`. Real Hermes, Windows market provider, private history migration and genuine browser/backend order tests remain pending. Never confuse a fictional book-walk fill with an exchange execution.
