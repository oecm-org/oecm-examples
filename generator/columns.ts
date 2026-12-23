// The structure of the tables, read from the notation of tables.ts.

import type { Column, Structure } from './oecm.ts';
import type { ColumnSpec, TableSpec } from './tables.ts';

/**
 * The columns, keys, indexes and relations of a table. `idOf` gives the id of another table of the
 * same store; `enforced` says whether its database has foreign keys.
 */
export function structureOf(
  table: string,
  spec: TableSpec,
  idOf: (table: string) => string,
  primaryKeyOf: (table: string) => string[],
  enforced: boolean,
): Structure {
  if (!spec.columns) return {};
  const parts = spec.columns.map(readColumn);
  const relation = (columns: string[], target: string) => ({
    ...(enforced ? { name: `${table}_${columns.join('_')}_fkey` } : {}),
    columns,
    table: idOf(target),
    targetColumns: primaryKeyOf(target).slice(0, columns.length),
    ...(enforced ? {} : { enforced: false }),
  });
  const relations = [
    ...parts.flatMap(({ column, target }) => (target ? [relation([column.name], target)] : [])),
    ...(spec.refers ?? []).map(({ columns, table: target }) => relation(columns, target)),
  ];
  const list = (text: string) => text.split(', ');
  return {
    columns: parts.map(({ column }) => column),
    primaryKey: { columns: parts.filter(({ key }) => key).map(({ column }) => column.name) },
    uniqueKeys: spec.unique?.map((columns) => ({
      name: `${table}_${list(columns).join('_')}_key`,
      columns: list(columns),
    })),
    indexes: spec.indexes?.map((columns) => ({
      name: `${table}_${columns.replace(/ desc/g, '').split(', ').join('_')}_idx`,
      columns: list(columns).map((part) =>
        part.endsWith(' desc') ? { column: part.slice(0, -5), order: 'desc' as const } : part,
      ),
    })),
    relations: relations.length > 0 ? relations : undefined,
  };
}

/** The columns of the primary key. */
export const keyOf = (spec: TableSpec): string[] =>
  (spec.columns ?? [])
    .map(readColumn)
    .filter(({ key }) => key)
    .map(({ column }) => column.name);

function readColumn(spec: ColumnSpec): { column: Column; key: boolean; target?: string } {
  const text = typeof spec === 'string' ? spec : spec.column;
  // The check comes last, since it can hold any of the signs; the others go on to the next one.
  const [before = '', check] = text.split(/ \? (.*)/);
  const [facts = '', ...signs] = before.split(/ (?=[=>] )/);
  const after = (sign: string) => signs.find((part) => part.startsWith(sign))?.slice(2);
  const [name = '', type = '', ...words] = facts.split(' ');
  const value = after('=');
  const target = after('>');
  const fields =
    typeof spec === 'string' ? undefined : spec.fields.map((f) => readColumn(f).column);
  const items = typeof spec === 'string' ? undefined : spec.items;
  return {
    column: {
      name,
      type,
      description: words.includes('secret') ? 'Never leaves the service.' : undefined,
      nullable: words.includes('null'),
      unique: words.includes('unique') || undefined,
      autoIncrement: words.includes('auto') || undefined,
      ...(value === undefined ? {} : defaultOf(value)),
      checks: check === undefined ? undefined : [{ expression: check }],
      fields: items === undefined ? fields : undefined,
      items: items === undefined ? undefined : { type: items, fields },
    },
    key: words.includes('pk'),
    ...(target === undefined ? {} : { target }),
  };
}

function defaultOf(text: string): Pick<Column, 'default' | 'defaultExpression'> {
  if (/^'.*'$/.test(text)) return { default: text.slice(1, -1) };
  if (text === 'true' || text === 'false') return { default: text === 'true' };
  return /^-?\d+(\.\d+)?$/.test(text) ? { default: Number(text) } : { defaultExpression: text };
}
