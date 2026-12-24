// What the tools that show a model get from it: whatever oecm-tools exports for each of them.

import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = join(import.meta.dirname, '..');

/** The models, by the name of their directory. */
export const MODELS: string[] = readdirSync(join(ROOT, 'models')).sort();
export const fileOf = (model: string): string => join(ROOT, 'models', model, 'oecm.yaml');

interface Model {
  valid: boolean;
  diagnostics: { severity: string; code: string; message: string; path?: string }[];
}
interface File {
  path: string;
  content: string;
}
interface OecmTools {
  loadModel(file: string): Promise<Model>;
  EXPORTERS: Record<
    string,
    { export(model: Model): { files: File[]; diagnostics: Model['diagnostics'] } }
  >;
}

/** oecm-tools, which is not on npm: a checkout in this directory or beside it. */
async function oecmTools(): Promise<OecmTools> {
  const { OECM_TOOLS_DIR: given } = process.env;
  const places = given ? [resolve(given)] : [join(ROOT, 'oecm-tools'), join(ROOT, '../oecm-tools')];
  const directory = places.find((place) => existsSync(join(place, 'packages/export/src/index.ts')));
  if (!directory)
    throw new Error(
      `No oecm-tools in ${places.join(' or ')}. Clone https://github.com/oecm-org/oecm-tools there and run npm ci in it, or give its directory in OECM_TOOLS_DIR.`,
    );
  const load = (path: string): Promise<unknown> =>
    import(pathToFileURL(join(directory, path)).href);
  const [core, exporters] = await Promise.all([
    load('packages/core/src/index.ts'),
    load('packages/export/src/index.ts'),
  ]);
  return { ...(core as object), ...(exporters as object) } as OecmTools;
}

const tools = await oecmTools();
export const load = (model: string): Promise<Model> => tools.loadModel(fileOf(model));

/** What a tool shows of a model: the export formats it reads, and how much there is to see. */
interface View {
  tool: string;
  of: string;
  formats: string[];
  count(files: File[]): number;
}
const matches = (pattern: RegExp) => (files: File[]) =>
  files.reduce((sum, { content }) => sum + (content.match(pattern)?.length ?? 0), 0);
const filesNamed = (pattern: RegExp) => (files: File[]) =>
  files.filter(({ path }) => pattern.test(path)).length;

export const VIEWS: View[] = [
  {
    tool: 'Structurizr, LikeC4',
    of: 'relationships',
    formats: ['structurizr'],
    count: matches(/ -> /g),
  },
  { tool: 'Archi', of: 'elements', formats: ['archimate'], count: matches(/<element /g) },
  { tool: 'Backstage', of: 'entities', formats: ['backstage'], count: matches(/^apiVersion:/gm) },
  {
    tool: 'Swagger UI',
    of: 'APIs',
    formats: ['documents', 'openapi'],
    count: filesNamed(/\.openapi\.(ya?ml|json)$/),
  },
  {
    tool: 'AsyncAPI',
    of: 'documents',
    formats: ['documents', 'asyncapi'],
    count: filesNamed(/\.asyncapi\.(ya?ml|json)$/),
  },
  {
    tool: 'GraphQL Voyager',
    of: 'schemas',
    formats: ['documents', 'graphql'],
    count: filesNamed(/\.graphqls?$/),
  },
  { tool: 'bpmn.io', of: 'flows', formats: ['bpmn'], count: filesNamed(/\.bpmn$/) },
  {
    tool: 'dbdiagram.io',
    of: 'databases with columns',
    formats: ['dbml'],
    count: (files) => files.filter(({ content }) => /^Table /m.test(content)).length,
  },
  {
    tool: 'Marquez',
    of: 'lineage events',
    formats: ['openlineage'],
    count: (files) =>
      files.flatMap(({ content }) => JSON.parse(content) as unknown[] | object).flat().length,
  },
];

function exportAs(
  format: string,
  model: Model,
): { files: File[]; diagnostics: Model['diagnostics'] } {
  const exporter = tools.EXPORTERS[format];
  if (!exporter) throw new Error(`oecm-tools has no exporter ${format}`);
  return exporter.export(model);
}

/** How much each view gets from a model. */
export async function coverage(model: string): Promise<Map<View, number>> {
  const loaded = await load(model);
  return new Map(
    VIEWS.map((view) => [
      view,
      view.count(view.formats.flatMap((format) => exportAs(format, loaded).files)),
    ]),
  );
}

/** What a view would refuse or show wrongly, since the model leaves out what its format requires. */
export async function exportErrors(model: string): Promise<string[]> {
  const loaded = await load(model);
  const formats = new Set(VIEWS.flatMap((view) => view.formats));
  return [...formats].flatMap((format) =>
    exportAs(format, loaded)
      .diagnostics.filter(({ severity }) => severity === 'error')
      .map(({ message, path }) => `${format} ${path ?? ''}: ${message}`),
  );
}

/** The table of the README: a row for each view, a column for each model. */
export async function coverageTable(): Promise<string> {
  const columns = await Promise.all(MODELS.map(coverage));
  const rows = [
    ['Tool', 'Shows', ...MODELS],
    ['---', '---', ...MODELS.map(() => '---:')],
    ...VIEWS.map((view) => [
      view.tool,
      view.of,
      ...columns.map((column) => String(column.get(view) || '–')),
    ]),
  ];
  return rows.map((row) => `| ${row.join(' | ')} |`).join('\n');
}
