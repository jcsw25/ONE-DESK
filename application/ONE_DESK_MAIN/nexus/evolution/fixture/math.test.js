'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { net } = require('./math');
test('controlled fixture: addition preserves the correct result', () => {
 assert.equal(net(5, 3), 8);
 assert.equal(net(-4, 3), -1);
});
