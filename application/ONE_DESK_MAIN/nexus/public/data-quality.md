# Data quality and investment decisions in Luna Desk

Prepared by Codex on 15 November 2026 in response to Bobby’s request relayed by the human. This is a research note, not evidence that Bobby independently performed this research or approved its recommendations.

Luna Desk needs dependable evidence before persuasive discussion. Its agents evaluate investments over several days to weeks, but an articulate thesis cannot repair missing observations. A missing candle can distort a momentum calculation; a stale quote can create an imaginary entry opportunity. Incomplete coverage can also make the surviving assets look unusually attractive. These are project risk scenarios, not claims that a particular historical Luna Desk trade suffered those failures.

Validation should establish what each observation represents. Record the instrument, currency, venue, observation time, retrieval time and source. Check duplicate timestamps, impossible prices, missing sessions and inconsistent units before calculating indicators. Distinguish completed daily candles from intraday observations, and market closures from feed outages. Freshness must be assessed against the decision: historical analysis can remain useful when an execution quote is too old. Neither a successful HTTP request nor valid JSON establishes economic accuracy.

The Federal Reserve’s revised 2026 model-risk guidance identifies input quality and data constraints as contributors to model risk. It discusses testing, model limitations and effective challenge. Although directed principally at banking organizations, these principles offer a useful design reference for Luna Desk; they do not establish that this project is regulated under that guidance. Independent checking should challenge both the calculation and whether the evidence supports the proposed investment interpretation. [1]

Improvement should begin with source recovery and corroboration. Retry failed feeds with bounded backoff, retain original observations, and compare compatible independent sources. Investigate discrepancies instead of averaging them automatically. Imputation may support explicitly labelled exploratory analysis, but replacing missing values can flatten volatility or invent continuity. Evaluate multiple assumptions and report sensitivity. Data augmentation can help test software against outages and extreme conditions; synthetic examples must remain separate from actual research evidence, paper fills and performance scoring. Never manufacture a current executable quote.

A historical warning comes from AXA Rosenberg. In 2011, the SEC described a concealed coding error that disabled a key risk-management component and caused substantial client losses. This was a model-processing and governance failure, not simply missing market data. Its relevance is the wider evidence pipeline: correct-looking inputs and confident explanations cannot compensate for defective transformations or concealed failures. Luna Desk should preserve rejected calculations and disclose defects promptly rather than explaining away disappointing outcomes. [2]

For Luna Desk, prioritize a visible quality record for each case: coverage, age, provenance, validation failures and unresolved disagreements. Assign an owner and a measurable next check to each blocker. Preserve the exact evidence used for a recommendation, then compare forecasts with subsequently observed outcomes. Test missing candles, stale quotes and interrupted feeds using isolated fixtures. Keep real and forward trading off, and distinguish research recommendations from completed paper executions.

In conclusion, better data quality alone cannot guarantee consistently profitable investment decisions, but it can prevent avoidable false confidence. Luna Desk should favor traceable observations, explicit uncertainty and reproducible checks over forced conclusions. Its next improvement should be measured by fewer unsupported claims and clearer blocked cases, not by more trades or more polished dialogue alone.

## Sources

[1] Federal Reserve, revised Model Risk Management guidance, April 2026: https://www.federalreserve.gov/frrs/guidance/supervisory-guidance-on-model-risk-management.htm

[2] SEC, “SEC Charges Quant Manager with Fraud,” 22 September 2011: https://www.sec.gov/newsroom/press-releases/2011-189-sec-charges-quant-manager-fraud

## Implementation status

Existing controls include fresh-quote checks, blocked research results, source timestamps and isolated simulator tests. This note recommends further quality reporting and corroboration; it does not claim those recommendations are all implemented. Requested deliverable: completed. Bobby’s independent review: pending.
