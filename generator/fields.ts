// Fields as the facts write them, and the JSON Schemas they stand for.

/**
 * A field is written with its type: a type or a format of JSON Schema, "money", "currency" or
 * "country", the values that it can have, such as "placed|cancelled", or the name of another
 * schema; "[]" after the type makes it a list. "?" after the name of the field says that it can be
 * missing. A list of objects that have no name of their own holds their fields as its only entry.
 */
export interface Fields {
  [name: string]: string | [Fields];
}

export type JsonSchema = Record<string, unknown>;

export function objectSchema(fields: Fields): JsonSchema {
  const entries = Object.entries(fields);
  return {
    type: 'object',
    required: entries.map(([name]) => name).filter((name) => !name.endsWith('?')),
    properties: Object.fromEntries(
      entries.map(([name, type]) => [name.replace('?', ''), fieldSchema(type)]),
    ),
  };
}

export function fieldSchema(type: string | [Fields]): JsonSchema {
  if (typeof type !== 'string') return { type: 'array', items: objectSchema(type[0]) };
  if (type.endsWith('[]')) return { type: 'array', items: fieldSchema(type.slice(0, -2)) };
  if (/^[A-Z]/.test(type)) return { $ref: `#/components/schemas/${type}` };
  if (type.includes('|')) return { type: 'string', enum: type.split('|') };
  switch (type) {
    case 'string':
    case 'integer':
    case 'number':
    case 'boolean':
      return { type };
    case 'money':
      return { type: 'string', pattern: '^-?\\d+\\.\\d{2}$', examples: ['19.90'] };
    case 'currency':
      return { type: 'string', pattern: '^[A-Z]{3}$', examples: ['EUR'] };
    case 'country':
      return { type: 'string', pattern: '^[A-Z]{2}$', examples: ['NL'] };
    case 'uuid':
    case 'date':
    case 'date-time':
    case 'uri':
    case 'email':
      return { type: 'string', format: type };
    default:
      throw new Error(`Unknown type of a field: ${type}`);
  }
}

/** The names of the other schemas that the fields refer to, directly or through others. */
export function schemasOf(
  names: readonly string[],
  schemas: Readonly<Record<string, Fields>>,
): Record<string, JsonSchema> {
  const found: Record<string, JsonSchema> = {};
  const visit = (name: string): void => {
    if (name in found) return;
    const fields = schemas[name];
    if (!fields) throw new Error(`Unknown schema: ${name}`);
    found[name] = objectSchema(fields);
    const types = (given: Fields): string[] =>
      Object.values(given).flatMap((type) => (typeof type === 'string' ? [type] : types(type[0])));
    for (const type of types(fields)) if (/^[A-Z]/.test(type)) visit(type.replace('[]', ''));
  };
  names.forEach(visit);
  return found;
}
