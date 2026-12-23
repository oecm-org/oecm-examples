// The contracts of the services: an OpenAPI document for each API, an AsyncAPI document for the
// events of each domain, and the GraphQL schema of the storefront.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DomainSpec } from './domains.ts';
import { EVENTS } from './events.ts';
import { fieldSchema, objectSchema, schemasOf, type JsonSchema } from './fields.ts';
import type { Document } from './oecm.ts';
import { SCHEMAS } from './operations.ts';
import { camel, slug } from './text.ts';

const JSON_TEXT = { mediaType: 'application/json', version: '1.0.0' };

/** An OpenAPI document with the operations, each written as in operations.ts. */
export function openApi(
  serviceName: string,
  about: string,
  operations: Readonly<Record<string, string>>,
): Document {
  const paths: Record<string, Record<string, unknown>> = {};
  const used = new Set<string>();
  const content = (type: string) => {
    used.add(type.replace('[]', ''));
    return { 'application/json': { schema: fieldSchema(type) } };
  };
  for (const [name, text] of Object.entries(operations)) {
    const [, method, path, query, body, result] =
      /^([A-Z]+) ([^\s?]+)(?:\?(\S+))?(?: (?!->)(\S+))?(?: -> (\S+))?$/.exec(text) ?? [];
    if (!method || !path) throw new Error(`Cannot read the operation "${name}": ${text}`);
    const parameters = [
      ...[...path.matchAll(/\{(\w+)\}/g)].map(([, parameter]) => ({
        name: parameter!,
        in: 'path',
        required: true,
        schema: { type: 'string' },
      })),
      ...(query?.split('&') ?? []).map((parameter) => ({
        name: parameter,
        in: 'query',
        schema: { type: /^(page|width|weightGrams|year)$/.test(parameter) ? 'integer' : 'string' },
      })),
    ];
    const created =
      method === 'POST' && /^(Create|Add|Start|Register|Upload|Book|Announce)\b/.test(name);
    (paths[path] ??= {})[method.toLowerCase()] = {
      operationId: camel(name),
      summary: name,
      ...(parameters.length > 0 ? { parameters } : {}),
      ...(body ? { requestBody: { required: true, content: content(body) } } : {}),
      responses: {
        ...(result
          ? { [created ? '201' : '200']: { description: 'Done.', content: content(result) } }
          : { '204': { description: 'Done.' } }),
        ...(path.includes('{') ? { '404': { $ref: '#/components/responses/NotFound' } } : {}),
        ...(body ? { '400': { $ref: '#/components/responses/Invalid' } } : {}),
      },
    };
  }
  const problem = (description: string) => ({
    description,
    content: { 'application/problem+json': { schema: { $ref: '#/components/schemas/Problem' } } },
  });
  // "Storefront API" is the name of its own API already.
  const title = /\bAPI$/.test(serviceName) ? serviceName : `${serviceName} API`;
  return {
    name: title,
    format: 'openapi',
    formatVersion: '3.1.0',
    ...JSON_TEXT,
    content: JSON.stringify({
      openapi: '3.1.0',
      info: { title, version: '1.0.0', description: about },
      paths,
      components: {
        responses: {
          NotFound: problem('There is nothing with this id.'),
          Invalid: problem('The request breaks a rule, which the answer names.'),
        },
        schemas: {
          ...schemasOf([...used], SCHEMAS),
          Problem: objectSchema({ title: 'string', status: 'integer', 'detail?': 'string' }),
        },
      },
    }),
  };
}

/** What a topic is called in the AsyncAPI document of its domain. */
export const channelOf = (topic: string): string => camel(topic);
/** What an event is called there: "Order placed" is the message OrderPlaced. */
export const messageOf = (event: string): string => {
  const name = camel(event);
  return name.charAt(0).toUpperCase() + name.slice(1);
};

/** An AsyncAPI document with the topics of a domain, the event of each and who sends it. */
export function asyncApi(domain: DomainSpec): Document {
  const channels: Record<string, unknown> = {};
  const operations: Record<string, unknown> = {};
  const messages: Record<string, unknown> = {};
  const schemas: Record<string, JsonSchema> = {};
  for (const [topic, name, , event] of domain.topics) {
    const channel = channelOf(topic);
    const message = messageOf(event);
    const fields = EVENTS[topic];
    if (!fields) throw new Error(`The events of ${topic} have no fields`);
    channels[channel] = {
      address: `marketplace.${domain.id}.${slug(topic)}.v1`,
      title: name,
      messages: { [message]: { $ref: `#/components/messages/${message}` } },
    };
    for (const [action, prefix] of [
      ['send', 'publish'],
      ['receive', 'receive'],
    ] as const)
      operations[`${prefix}${message}`] = {
        action,
        channel: { $ref: `#/channels/${channel}` },
        messages: [{ $ref: `#/channels/${channel}/messages/${message}` }],
      };
    messages[message] = {
      name: message,
      title: event,
      contentType: 'application/json',
      headers: { $ref: '#/components/schemas/EventHeaders' },
      payload: { $ref: `#/components/schemas/${message}` },
    };
    schemas[message] = objectSchema(fields);
  }
  const title = `${domain.name} events`;
  return {
    name: title,
    format: 'asyncapi',
    formatVersion: '3.0.0',
    ...JSON_TEXT,
    content: JSON.stringify({
      asyncapi: '3.0.0',
      info: {
        title,
        version: '1.0.0',
        description:
          'What happened in the domain, for whoever wants to know. An event can come more than once; its eventId tells.',
      },
      defaultContentType: 'application/json',
      channels,
      operations,
      components: {
        messages,
        schemas: {
          EventHeaders: objectSchema({ eventId: 'uuid', occurredAt: 'date-time' }),
          ...schemas,
        },
      },
    }),
  };
}

/** The GraphQL schema of the storefront, which the shop and the apps talk to. */
export function storefrontGraphql(): Document {
  return {
    name: 'Storefront GraphQL API',
    format: 'graphql',
    version: '1.0.0',
    mediaType: 'application/graphql',
    content: readFileSync(join(import.meta.dirname, 'storefront.graphql'), 'utf8'),
  };
}

/** The fields of the query that answer the operations of the storefront. */
export const STOREFRONT_FIELDS: Readonly<Record<string, string>> = {
  'Get home page': 'homePage',
  'Get product page': 'productPage',
  'Get basket page': 'basketPage',
  'Get order page': 'orderPage',
  'Get suggestions': 'suggestions',
};
