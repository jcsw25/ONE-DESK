// dataSource.js — chooses live Binance data or the built-in demo generator.
// Run with MOCK=1 (or use start-demo.bat) to drive the whole app on synthetic
// data: useful for trying the interface, and for verifying everything works.
module.exports = process.env.MOCK === '1' ? require('./mockData') : require('./marketData');
