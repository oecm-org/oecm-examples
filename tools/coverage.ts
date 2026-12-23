// Writes what each tool gets from the models into the README: npm run coverage
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { coverageTable } from './views.ts';

const root = join(import.meta.dirname, '..');
const file = join(root, 'README.md');
const table = await coverageTable();
writeFileSync(
  file,
  readFileSync(file, 'utf8').replace(
    /(<!-- coverage -->\n)[^]*?(\n<!-- \/coverage -->)/,
    (_, start: string, end: string) => `${start}\n${table}\n${end}`,
  ),
);
execFileSync(join(root, 'node_modules/.bin/prettier'), ['--write', file]);
console.log(table);
