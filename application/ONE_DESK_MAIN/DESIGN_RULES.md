# Luna Desk v2.4 — Interface design contract

A dark, restrained interface is the default. Every future page must use `nexus/public/luna-design-v24.css` or its versioned successor.

## Non-negotiables

1. **Function before decoration.** Prioritise actual model activity, sources, failures, owners and next actions. No decorative status dots or false activity.
2. **A single dark palette:** background `#0a0e13`, sidebar `#0e131a`, surface `#141b24`, borders `#28333f`, primary text `#f0f2f4`, secondary text `#adbac9`, muted text `#8493a4`, copper/gold interactive accent `#d9b783`. Green = verified success; amber = warning; red = failure/off. Avoid purple as a competing accent.
3. **Rhythm:** 8 px base grid; 12–16 px gaps for peer cards, 24–36 px space between sections, 13 px card radius, 9 px control radius. Clusters align and never overflow at desktop/tablet/mobile sizes.
4. **Typography:** system UI sans-serif for interface; restrained editorial type for asset research only. Body text readable at 12–14 px on desktop. Distinguish labels from data; do not use long all-caps paragraphs.
5. **Information hierarchy:** one prominent page heading, two or fewer primary actions, no duplicate toolkits or floating ornament in the main workflow. Keep all lesser-used features available behind an obvious 'More tools' affordance.
6. **Messenger:** contact list on left and WhatsApp-like thread on right. Most recently active conversations first. Real receipts only, distinct threads, no fake agent bubbles. Keep backup/export and opt-in check-ins discoverable.
7. **Trading Desk:** exactly five initial research markets. Each market keeps clear source, timestamp, TradingView embed disclosure, real agent reports or explicit missing status, thesis/risk review and disabled live execution. Do not make trading controls look live when blocked.
8. **Responsiveness/accessibility:** verify 1440/900, 1024/768, 390/844; no horizontal scroll; visible focus, keyboard navigation, adequate contrast, reduced-motion support.
9. **No silent behavior changes:** design work never changes routes, permissions, signed ledgers, private files, broker keys or Hermes state.
10. **Acceptance before claim:** static visual QA is not proof of a Windows-hosted live system. Report offline checks and remaining field validation separately.

## Source of truth

`LD-MASTER-001 v1.2` remains authoritative for research runtime and security. UI design does not override it.

## v4.1 Intelligence Quality UI
Retain premium dark graphite panels, consistent 12–18px spacing, source-oriented status labels, and no invented activity/ranking charts. The new quality page uses responsive two-column layout and folds into one column on mobile. New features should be added as durable workflow controls, not decorative KPI spam.
