# v7.0.8 — Windows owner acceptance, preservation and rollback

1. Unzip v7.0.8 to a new folder without overwriting the previous v7.0.7 installation.
2. Run `VERIFY_V708_RELEASE.bat`. Any missing hash or test failure blocks acceptance.
3. Back up the original `LunaDesk_MAIN` (especially both paper-account ledgers, open positions and research archives).
4. Stop both Luna Desk servers. Run `IMPORT_V708_HISTORY.bat`, supply the original path, inspect the dry run and explicitly type `IMPORT HISTORY` only if the listed records are correct. Import never overwrites existing destination records; credentials and private sessions remain excluded.
5. Start `START_LUNADESK_HERMES.bat`, then `RUN_WINDOWS_V708_ACCEPTANCE.bat` for read-only live service checks. Connection configuration is not proof that Hermes produced an authenticated response.
6. In Strategy Laboratory, open Alpha Validation. Import actual public daily candles where available; check their dates/instrument identity. Create one fixed-rule strategy, run one OOS experiment with your Owner token, reproduce it, and confirm the result remains after restart.
7. Record one research lesson. On an older historical dataset, verify memory-eligible bars are **zero** because that lesson was not known at the earlier date. Do not manually backdate it.
8. Register a shadow signal only using fresh closed provider data; **do not** settle early. After the actual horizon, obtain new provider data and review the recorded result. This does not alter either $100K paper account.
9. Ask Meridian, Circuit or Dimon about strategy status in the existing Trading chat if you choose; those model calls require separate paid approval. Verify completed Hermes receipts before treating the message as genuine.
10. Compare both account ledgers after migration. If any mismatch or UI error appears, stop v7.0.8 and launch original untouched v7.0.7. Never overwrite the original application with an incompletely accepted build.

The release is only **offline tested**, not fully LIVE VERIFIED. No external exchange order API exists in the new alpha module.
