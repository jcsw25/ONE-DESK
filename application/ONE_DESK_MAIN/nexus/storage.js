// New local single-process persistence adapter for the recovered terminal.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, 'data');
const stateFile = path.join(root, process.env.MOCK === '1' ? 'demo.json' : 'state.json');

function load() {
  try {
    const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    if (state.settings) delete state.settings.anthropicKey;
    return state;
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function save({ tracker, events, settings }) {
  const { anthropicKey, ...safeSettings } = settings;
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  const temporary = stateFile + '.tmp';
  fs.writeFileSync(temporary, JSON.stringify({ tracker, events, settings: safeSettings }), { mode: 0o600 });
  fs.renameSync(temporary, stateFile);
}

module.exports = { load, save };
