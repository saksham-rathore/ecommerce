import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../.env.local', import.meta.url);
let content = readFileSync(file, 'utf8');
for (const name of ['SS_SETUP_KEY', 'SS_SIGNING_KEY']) {
  const empty = new RegExp(`^${name}=$`, 'm');
  if (empty.test(content)) content = content.replace(empty, `${name}=${randomBytes(32).toString('hex')}`);
}
writeFileSync(file, content, { mode: 0o600 });
console.log('Local store keys are ready in ignored .env.local. Values were not printed.');
