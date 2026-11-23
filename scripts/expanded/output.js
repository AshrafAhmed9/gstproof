'use strict';
const fs = require('node:fs');
const path = require('node:path');
// Never overwrite the committed evidence or a previous local replay.
function writeReplay(target, name, value) {
  const dir = path.resolve(__dirname, '../../.local/expanded', target);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${name}.json`);
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
  return file;
}
module.exports = { writeReplay };
