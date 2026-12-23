import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { it } from 'node:test';
import { DOMAINS } from '../generator/domains.ts';
import { EVENTS } from '../generator/events.ts';
import { schemasOf } from '../generator/fields.ts';
import { backOfficeOperations, OPERATIONS, SCHEMAS } from '../generator/operations.ts';
import { TABLES } from '../generator/tables.ts';
import { marketplaceText } from '../generator/write.ts';
import { fileOf } from '../tools/views.ts';

it('the marketplace is what its generator writes', () => {
  assert.ok(
    readFileSync(fileOf('marketplace'), 'utf8') === marketplaceText(),
    'The model is out of date: run "npm run generate".',
  );
});

// What is missing stops the generator; these find what is described but no longer there.
const sorted = (names: Iterable<string>) => [...new Set(names)].sort();

it('only the tables of the stores are described', () => {
  const tables = DOMAINS.flatMap(({ stores }) => stores.flatMap(([, , , , names]) => names));
  assert.deepEqual(sorted(Object.keys(TABLES)), sorted([...tables, 'audit_entries']));
});

it('only the events of the topics are described', () => {
  const topics = DOMAINS.flatMap((domain) => domain.topics.map(([id]) => id));
  assert.deepEqual(sorted(Object.keys(EVENTS)), sorted(topics));
});

it('every operation of a service that was read is described', () => {
  for (const [id, , , offered] of DOMAINS.flatMap(({ services }) => services)) {
    const described = OPERATIONS[id];
    if (described)
      assert.deepEqual(
        offered.filter((name) => !described[name]),
        [],
        id,
      );
  }
});

it('every data structure is used by an operation', () => {
  const texts = [...Object.values(OPERATIONS), backOfficeOperations('any')].flatMap(Object.values);
  const used = texts.flatMap((text) => text.match(/(?<= )[A-Z][a-zA-Z]*[a-z][a-zA-Z]*/g) ?? []);
  assert.deepEqual(sorted(Object.keys(SCHEMAS)), sorted(Object.keys(schemasOf(used, SCHEMAS))));
});
