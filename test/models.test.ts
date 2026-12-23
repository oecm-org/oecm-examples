import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { Parser } from '@asyncapi/parser';
import { Validator } from '@seriousme/openapi-schema-validator';
import { buildSchema } from 'graphql';
import { parse } from 'yaml';
import { coverage, coverageTable, exportErrors, fileOf, load, MODELS } from '../tools/views.ts';

/**
 * The views that a model has nothing for, on purpose: the library is a small system without events,
 * whose clients need no more than its one API.
 */
const EMPTY: Record<string, string[]> = { library: ['AsyncAPI', 'GraphQL Voyager'] };

interface Document {
  format: string;
  content?: string;
}
interface Contents {
  oecm: string;
  documents?: Record<string, Document>;
  interactions?: Record<string, { documentation?: Array<{ document: string; label?: string }> }>;
}
const contentsOf = (model: string) => parse(readFileSync(fileOf(model), 'utf8')) as Contents;

for (const model of MODELS)
  describe(model, () => {
    it('is a valid model', async () => {
      const { valid, diagnostics } = await load(model);
      const problems = diagnostics.filter(({ severity }) => severity !== 'info');
      assert.deepEqual(problems, []);
      assert.ok(valid);
    });

    it('has something for every view, but for what it leaves out on purpose', async () => {
      const empty = [...(await coverage(model))].filter(([, count]) => count === 0);
      assert.deepEqual(
        empty.map(([{ tool }]) => tool),
        EMPTY[model] ?? [],
      );
    });

    // Backstage, for example, refuses what has no owner, although it is in the file.
    it('lacks nothing that a tool requires', async () => {
      assert.deepEqual(await exportErrors(model), []);
    });

    it('describes its interfaces in valid documents', async () => {
      const problems: Record<string, unknown> = {};
      for (const [id, document] of Object.entries(contentsOf(model).documents ?? {})) {
        const problem = await problemOf(document);
        if (problem) problems[id] = problem;
      }
      assert.deepEqual(problems, {});
    });

    // OECM has no member for a field of a GraphQL schema, so that the label names it.
    it('says which field of a GraphQL schema each call asks for', () => {
      const { documents = {}, interactions = {} } = contentsOf(model);
      const unknown = Object.entries(interactions).flatMap(([id, { documentation = [] }]) =>
        documentation.flatMap(({ document, label = '' }) => {
          const { format, content = '' } = documents[document]!;
          if (format !== 'graphql') return [];
          const schema = buildSchema(content);
          const fields = {
            ...schema.getQueryType()?.getFields(),
            ...schema.getMutationType()?.getFields(),
          };
          return label in fields ? [] : [`${id}: ${label || 'no label'}`];
        }),
      );
      assert.deepEqual(unknown, []);
    });

    it('names nobody and no place that exists', () => {
      const text = readFileSync(fileOf(model), 'utf8');
      const hosts = [...text.matchAll(/\bhttps?:\/\/([^\s/'"\\)>]+)/g)].map(([, host]) => host!);
      const real = hosts.filter(
        (host) => !/(^|\.)(example\.(com|org|net)|example|invalid|test)(:\d+)?$/.test(host),
      );
      assert.deepEqual([...new Set(real)], []);
    });
  });

it('the README says what every view gets', async () => {
  const cells = (table: string) => table.replace(/ +/g, ' ').replace(/-{3,}/g, '---');
  const readme = readFileSync(join(import.meta.dirname, '../README.md'), 'utf8');
  assert.ok(
    cells(readme).includes(cells(await coverageTable())),
    'The table is out of date: run "npm run coverage".',
  );
});

async function problemOf({ format, content = '' }: Document): Promise<unknown> {
  switch (format) {
    case 'openapi': {
      const { valid, errors } = await new Validator().validate(
        parse(content) as Record<string, unknown>,
      );
      return valid ? undefined : errors;
    }
    case 'asyncapi': {
      const { diagnostics } = await new Parser().parse(content);
      // Errors and warnings; the rest is advice, such as to give a license.
      const problems = diagnostics.filter(({ severity }) => severity <= 1);
      return problems.length > 0 ? problems.map(({ message, path }) => [message, path]) : undefined;
    }
    case 'graphql':
      try {
        buildSchema(content);
        return undefined;
      } catch (error) {
        return String(error);
      }
    default:
      return undefined;
  }
}
