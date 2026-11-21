'use strict';
/** Asset-specific institutional research frameworks, not current market conclusions.
 * They are labelled reference checklists until real sourced data / real analyst reports arrive. */
const DOSSIERS=Object.freeze({
 sp500:{
  thesis:'A diversified benchmark can conceal concentrated factor and liquidity risk. Analyse the index, earnings breadth, yields and volatility jointly rather than extrapolating the latest print.',
  scenarios:[
   {name:'Constructive',trigger:'Broadening earnings upgrades, resilient margins and stable real yields.',test:'Compare equal-weight performance, sector breadth, earnings revisions and credit spreads.',disproof:'Narrow participation and deteriorating revisions despite headline index strength.'},
   {name:'Neutral',trigger:'Conflicting inflation, labour and earnings releases; range-bound multiple.',test:'Track term-premium changes, dispersion, 20/50-day trend and forward PE against history.',disproof:'Persistent breadth expansion or a credit/liquidity shock.'},
   {name:'Adverse',trigger:'Real-rate shock, weaker earnings breadth or credit deterioration.',test:'Separate earnings-driven repricing from discount-rate repricing and review volatility term structure.',disproof:'Earnings upgrades and improved liquidity invalidate an adverse recession assumption.'}
  ],
  datasets:[
   {label:'Index breadth & concentration',method:'Compare SPX with equal-weight S&P 500 (RSP), advance/decline breadth and top-ten concentration.',caution:'RSP is an ETF proxy with expenses; not the index itself.'},
   {label:'Fundamental expectations',method:'Quarterly EPS estimates, revisions, buybacks and forward valuation by sector.',caution:'Consensus revisions may lag and vary by vendor.'},
   {label:'Rates and credit',method:'10-year nominal and real Treasury yields, curve, HY spreads and Fed communications.',caution:'Correlation is time-varying; require explicit event windows.'},
   {label:'Options and volatility',method:'VIX term structure, realised vs implied variance and skew from licensed sources.',caution:'VIX is a separate options-derived index, not a price chart of SPX.'}
  ],
  catalystChecklist:['US CPI, core PCE and payroll releases (check official calendar)','Federal Reserve FOMC decisions and minutes','Major technology and financial-sector earnings revisions','Treasury auctions, credit spreads and volatility term structure'],
  riskChecklist:['Index cannot be bought directly: distinguish SPY/ES/SPX options/other derivatives.','Market close gaps and liquidity during economic releases.','Factor concentration may overwhelm traditional diversification.','Options and futures require separate margin, fees, expiry and risk models.'],
  executionPath:'Use the official SPX index as research reference. For simulated implementation compare SPY ETF and CME E-mini S&P 500 (ES) futures with their own prices, sessions, fees and contract specs. HIP-3 SPX-like perpetuals, if available, are synthetic and not interchangeable with SPX.',
  recommendedSources:[['S&P DJI Index Factsheet','https://www.spglobal.com/spdji/en/indices/equity/sp-500/'],['Federal Reserve FRED','https://fred.stlouisfed.org/'],['CBOE VIX','https://www.cboe.com/tradable_products/vix/'],['CME E-mini S&P','https://www.cmegroup.com/markets/equities/sp/e-mini-sandp500.html']]
 },
 btc:{
  thesis:'Bitcoin combines a 24/7 spot market with leveraged derivatives and global macro liquidity. Separate durable spot demand from leverage-driven price changes.',
  scenarios:[
   {name:'Constructive',trigger:'Sustained spot flows alongside controlled funding and broad liquidity.',test:'Check liquid spot turnover, futures basis, open interest and ETF disclosures together.',disproof:'Price rise depends primarily on rapidly increasing leverage and funding.'},
   {name:'Neutral',trigger:'Mixed spot flows and range-bound volatility with no structural catalyst.',test:'Monitor exchange spot volumes, realised variance and short/long-term holder supply.',disproof:'Material liquidity expansion or deleveraging changes the regime.'},
   {name:'Adverse',trigger:'USD tightening, risk-off drawdown, forced liquidations or exchange impairment.',test:'Cross-check forced-liquidation cascades, funding, liquidity depth and wallet concentration.',disproof:'Durable spot absorption despite negative perpetual positioning.'}
  ],
  datasets:[
   {label:'Spot price & volume',method:'Coinbase/BTC-USD daily/hourly candles with independently timestamped observations.',caution:'Spot Coinbase prices differ from Hyperliquid marks.'},
   {label:'Derivatives positioning',method:'Public funding, open interest, mark/index premium and liquidation volumes from actual perps.',caution:'OI expressed in contracts or base units; convert units explicitly.'},
   {label:'Macro & flows',method:'Dollar index, real yields, ETF issuer/SEC fund flows and stablecoin supply.',caution:'Aggregated ETF flow estimates can be revised.'},
   {label:'Market integrity',method:'Venue uptime, best bid/ask spread, API latency, oracle differences and wallet permissions.',caution:'No principal keys or trading wallet signers in the model runtime.'}
  ],
  catalystChecklist:['Spot Bitcoin ETF flows and primary issuer filings','Crypto market leverage/funding and major liquidations','US macro liquidity and dollar real-yield changes','Protocol, custody, regulatory and exchange-security developments'],
  riskChecklist:['Perpetual funding, liquidations and exchange outages add risk absent in spot.','24/7 gaps, weekend liquidity and potential oracle dislocations.','Model backtests must account for funding and taker/maker fees.','Exchange API wallet permissions must be limited and independently reviewed.'],
  executionPath:'Hyperliquid BTC perpetuals offer a clear documented future API route for derivatives testing, but first use public /info + WebSocket market data, isolated paper ledger, then sandbox/testnet. A signed exchange API and any live delegation require a separate risk and Owner approval process.',
  recommendedSources:[['Coinbase Exchange API','https://docs.cdp.coinbase.com/exchange/reference/exchangerestapi_getproductcandles'],['Hyperliquid Info API','https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/info-endpoint'],['Hyperliquid API wallets','https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/nonces-and-api-wallets']]
 },
 gold:{
  thesis:'Gold should be studied as an interaction between real interest rates, currency, central-bank reserve behaviour, physical demand and futures carry.',
  scenarios:[
   {name:'Constructive',trigger:'Falling real yields, reserve diversification and supported physical demand.',test:'Compare gold against TIPS real yields, USD index, ETF holdings and official-sector purchases.',disproof:'Demand reverses and stronger real yields fail to generate expected flows.'},
   {name:'Neutral',trigger:'Balanced real-yield moves and physical demand with stable carry.',test:'Examine CME curve and inventory, WGC demand by segment and volatility.',disproof:'Strong central-bank demand or large real-yield regime change.'},
   {name:'Adverse',trigger:'Rising real yields, stronger dollar, reduced ETF/official demand.',test:'Disentangle dollar strength from rate repricing and basis changes.',disproof:'Persistent physical demand offsets higher opportunity cost.'}
  ],
  datasets:[
   {label:'Futures & term structure',method:'COMEX GC front/next contracts, calendar spread, margin and expiry.',caution:'A continuous front-month chart rolls and may misstate actual returns.'},
   {label:'Rates and FX',method:'US real yields, DXY and correlations over multiple regimes.',caution:'Correlations do not imply stable structural causality.'},
   {label:'Official & physical demand',method:'World Gold Council demand, LBMA vault/auction references and official holdings.',caution:'Official flow data may be monthly or lagged.'},
   {label:'ETF and positioning',method:'Physical bullion ETF holdings and CFTC trader positioning.',caution:'ETF shares are different claims from physical metal or COMEX futures.'}
  ],
  catalystChecklist:['Federal Reserve decisions and US real-rate changes','World Gold Council demand publications','Central bank reserve updates and geopolitical risk','CFTC commitments and COMEX contract rollover dates'],
  riskChecklist:['Distinguish spot gold, GC futures and gold ETF price exposure.','Futures carry, contract roll, expiry and margin calls.','Thin liquidity around international holiday/overnight sessions.','The gold quote on this page is a futures reference, not a physical spot fill.'],
  executionPath:'For exchange-traded research, compare GLD/IAU ETF and COMEX GC or micro-gold futures using their own permissioned brokerage APIs. Hyperliquid gold-like HIP-3 perps, where listed, require independent oracle and market-quality due diligence.',
  recommendedSources:[['CME Gold Futures','https://www.cmegroup.com/markets/metals/precious/gold.html'],['World Gold Council','https://www.gold.org/goldhub/data'],['LBMA','https://www.lbma.org.uk/'],['CFTC COT','https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm']]
 },
 oil:{
  thesis:'Oil is an inventory, flow and term-structure market. Do not confuse a front-month WTI quote with a stable spot asset or a perpetual synthetic.',
  scenarios:[
   {name:'Constructive',trigger:'Inventory draws, tighter OPEC+ supply and resilient product demand.',test:'Confirm through EIA weekly balances, refinery runs, calendar spreads and tanker flows.',disproof:'Builds continue and demand proxies weaken despite bullish headlines.'},
   {name:'Neutral',trigger:'Balanced inventories and demand expectations with curve near fair carry.',test:'Measure realised inventories against seasonal baselines and OPEC supply guidance.',disproof:'A sustained curve shift accompanied by inventory surprise.'},
   {name:'Adverse',trigger:'Unexpected supply increases, demand slowdown or storage pressure.',test:'Compare EIA commercial stocks, Cushing levels, product cracks and term structure.',disproof:'Rapid stock draws and widening backwardation contradict weak demand thesis.'}
  ],
  datasets:[
   {label:'Physical balances',method:'EIA weekly petroleum report, Cushing inventory, refinery utilisation and imports.',caution:'Release dates differ from observation dates; revisions occur.'},
   {label:'Forward curve',method:'NYMEX CL front and deferred futures, spread/roll yield and settlement.',caution:'Continuous futures often embed roll conventions.'},
   {label:'Products & demand',method:'RBOB gasoline, ULSD diesel cracks and refinery runs.',caution:'Crack spreads are proxy margins, not realised refiner profits.'},
   {label:'Geopolitics & output',method:'OPEC+ quotas, actual exports, shipping disruptions and sanctions.',caution:'Not all announced cuts materialise in actual exported barrels.'}
  ],
  catalystChecklist:['EIA weekly petroleum status and monthly STEO','OPEC+ production decisions and compliance data','US refinery seasonal maintenance and hurricane risk','Shipping routes and regional supply disruption reports'],
  riskChecklist:['Oil futures can be highly sensitive to contract roll and expiry.','Reference CL=F prices can be stale during market closures.','Price dislocations can differ dramatically by grade/location.','Perpetual synthetic oil products have additional oracle/funding risk.'],
  executionPath:'For market-accurate simulated oil execution, use CME WTI futures references and a broker with futures API and market-data entitlement. HIP-3 oil proxies, if listed, need separate protocol and oracle checks.',
  recommendedSources:[['EIA Weekly Petroleum Report','https://www.eia.gov/petroleum/supply/weekly/'],['EIA STEO','https://www.eia.gov/outlooks/steo/'],['CME WTI','https://www.cmegroup.com/markets/energy/crude-oil/light-sweet-crude.html'],['OPEC Publications','https://www.opec.org/']]
 },
 nvda:{
  thesis:'NVIDIA requires a fundamental-versus-expectations analysis, not just an AI narrative. Evaluate data-center growth, product transition, gross margin, customer concentration and export controls against valuation.',
  scenarios:[
   {name:'Constructive',trigger:'Durable accelerator demand, successful product ramp and stable incremental margins.',test:'Compare reported data-center revenue, management guidance, margin progression and hyperscaler capex.',disproof:'Growth decelerates while cost or deployment constraints accelerate.'},
   {name:'Neutral',trigger:'Strong results already discounted in valuation; margin and capex mixed.',test:'Review valuation sensitivity to revenue growth and earnings margins without assuming fair value.',disproof:'Large guidance surprise or structural competitive change.'},
   {name:'Adverse',trigger:'Export restrictions, competitive substitution, delayed AI infrastructure spending or pricing erosion.',test:'Use SEC risk factors, segment margins, inventory and customer demand disclosures.',disproof:'Verified backlog conversion and improving free cash flow despite competition.'}
  ],
  datasets:[
   {label:'SEC filings',method:'10-K/10-Q primary financial statements; reconcile YoY and quarterly growth with fiscal-year dates.',caution:'NVIDIA fiscal year does not align with calendar year.'},
   {label:'Segment performance',method:'Data-center sales, networking contribution, gross margin, operating cash flow.',caution:'Product segmentation may change; normalise reporting definitions.'},
   {label:'Market expectations',method:'Forward EPS/revenue estimates, valuation multiples and implied growth assumptions.',caution:'Consensus data needs a timestamped licensed vendor.'},
   {label:'Industry demand',method:'Hyperscaler capex guidance, power/cooling constraints, custom accelerators, export rules.',caution:'Competitor announcements are not equivalent to realised displacement.'}
  ],
  catalystChecklist:['Quarterly results, 10-Q/10-K and guidance','Hyperscaler earnings/capex schedules and datacenter buildouts','US export restrictions and semiconductor policy','GPU product announcements, supply chain and competing accelerators'],
  riskChecklist:['Single-name equity earnings gap and concentration risks.','Company cash flows differ from synthetic NVDA perpetual returns.','P/E and revenue multiple need forecast-vintage attribution.','Premature extrapolation of datacenter demand from headlines.'],
  executionPath:'A regulated broker API for actual NASDAQ:NVDA shares is the clearest instrument-aligned route, subject to local account permissions and market-data subscriptions. Any HIP-3 NVDA perpetual is synthetic with distinct hours, funding and oracle exposure.',
  recommendedSources:[['NVIDIA IR','https://investor.nvidia.com/'],['SEC NVIDIA 10-K filings','https://www.sec.gov/edgar/browse/?CIK=1045810'],['US BIS Export Controls','https://www.bis.gov/'],['IBKR API','https://www.interactivebrokers.com/en/trading/ib-api.php']]
 }
});
function get(id){return DOSSIERS[id]||null;}
module.exports={DOSSIERS,get};
