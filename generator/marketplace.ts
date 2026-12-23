// Builds the marketplace from its facts: the calls inside and between the domains, what every
// domain has besides its own parts, contracts, data, deployments and flows. The same every time.

import { keyOf, structureOf } from './columns.ts';
import {
  asyncApi,
  channelOf,
  messageOf,
  openApi,
  STOREFRONT_FIELDS,
  storefrontGraphql,
} from './contracts.ts';
import { DOMAINS, MARKS, OUTSIDE, type DomainSpec, type StoreSpec } from './domains.ts';
import { marketplaceFlows } from './flows.ts';
import type {
  Component,
  Deployment,
  Document,
  Interaction,
  Model,
  Resource,
  Table,
} from './oecm.ts';
import { backOfficeOperations, OPERATIONS } from './operations.ts';
import { TABLES } from './tables.ts';
import { TERMS } from './terms.ts';
import { camel, seeded, slug, words } from './text.ts';

export function marketplace(): Model {
  const { components, systems, operationsOf } = parts();
  const { interactions, flows } = communication(operationsOf);
  const documents = contracts(components, interactions);
  const { resources, deployments } = placement(components);
  const topics = [...new Set(TERMS.flatMap((term) => term.topics))];
  return {
    oecm: '1.0',
    id: 'marketplace-demo',
    name: 'Online marketplace (demo)',
    description:
      'A fictional online marketplace where many sellers sell to customers on the web and in mobile apps. Twelve domains, from the storefront and the catalog to payments, fulfilment and shipping, talk over APIs and an event bus; most of it runs in one cloud account, the warehouses on premises. Large enough to show how a tool copes with a couple of hundred components.',
    revision: '2026-10-20',
    generator: { name: 'oecm-examples marketplace generator' },
    // Whom Backstage names for what no team has claimed, such as the clusters.
    formats: { backstage: { owner: 'group:default/platform-team' } },
    topics: Object.fromEntries(topics.map((name) => [topicId(name), { name }])),
    terms: Object.fromEntries(
      TERMS.map(({ id, topics, ...term }) => [
        `term-${id}`,
        {
          name: term.name,
          definition: term.definition,
          about: term.about,
          topics: topics.map(topicId),
          scope: term.scope,
          level: term.level,
        },
      ]),
    ),
    groups: Object.fromEntries([
      ...DOMAINS.map(({ id, name }) => [
        teamOf(id),
        {
          name: `${name} team`,
          summary: `Builds and runs the ${name.toLowerCase()} domain.`,
          kind: 'team',
        },
      ]),
      [
        'platform-team',
        {
          name: 'Platform team',
          summary: 'Runs the cloud account, the clusters and the event bus for the others.',
          kind: 'team',
        },
      ],
    ]),
    domains: Object.fromEntries(
      DOMAINS.map(({ id, name, description }) => [id, { name, owner: teamOf(id), description }]),
    ),
    environments: {
      production: { name: 'Production', kind: 'production' },
      staging: { name: 'Staging', kind: 'staging' },
    },
    repositories: Object.fromEntries(
      DOMAINS.map(({ id }) => [
        repositoryOf(id),
        {
          name: `${id}-platform`,
          url: `https://git.example.com/marketplace/${id}-platform`,
        },
      ]),
    ),
    systems,
    components,
    resources,
    deployments,
    interactions,
    flows,
    documents,
    ...data(),
    sources: Object.fromEntries(
      DOMAINS.map(({ id }, index) => [
        sourceOf(id),
        {
          kind: 'repository',
          repository: repositoryOf(id),
          revision: (0x2a00000 + index * 104729).toString(16).slice(-7),
          capturedAt: '2026-10-20',
        },
      ]),
    ),
    views: views(components, interactions, flows),
  };
}

const topicId = (name: string): string => `topic-${slug(name)}`;
const repositoryOf = (domain: string): string => `${domain}-repository`;
const teamOf = (domain: string): string => `${domain}-team`;
const sourceOf = (domain: string): string => `${domain}-repository-source`;

/** The ids of what every domain has besides its own parts. */
function extrasOf(domain: DomainSpec) {
  return {
    backOffice: `${domain.id}-back-office`,
    console: `${domain.id}-admin`,
    api: `${domain.id}-back-office-api`,
    audit: `${domain.id}-audit-log`,
    deadLetters: `${domain.id}-dead-letters`,
    metrics: `${domain.id}-metrics-job`,
  };
}

/** The components, the systems and the operations of each service. */
function parts() {
  const components: Record<string, Component> = {};
  const operationsOf = new Map<string, string[]>();
  type Given = Pick<Component, 'name' | 'kind' | 'summary'> & Partial<Component>;
  const add = (id: string, given: Given): void => {
    const all = { ...given, ...MARKS[id] };
    // The order of the members in the file.
    components[id] = {
      name: all.name,
      summary: all.summary,
      owner: all.domain && teamOf(all.domain),
      domain: all.domain,
      repositories: all.repositories,
      coverage: all.coverage ?? { level: 'partial' },
      lifecycle: all.lifecycle,
      exceptEnvironments: all.exceptEnvironments,
      citations: all.citations,
      documentation: undefined,
      kind: all.kind,
      system: all.system,
      parent: all.parent,
      technologies: all.technologies,
      peripheral: all.peripheral,
    };
  };

  for (const domain of DOMAINS) {
    /** What the repository of the domain has, and what is known only from its use. */
    const read = {
      domain: domain.id,
      coverage: { level: 'covered' as const },
      citations: [{ source: sourceOf(domain.id) }],
      repositories: [repositoryOf(domain.id)],
    };
    const known = { domain: domain.id };
    for (const [id, name, kind, summary, tech] of domain.clients ?? [])
      add(id, { ...read, name, kind, summary, technologies: technologies(tech) });
    for (const [id, name, summary, operations, tech] of domain.services) {
      add(id, { ...read, name, kind: 'service', summary, technologies: technologies(tech) });
      operationsOf.set(id, operations);
    }
    for (const [id, name, engine, , , kind] of domain.stores)
      add(id, {
        ...known,
        name,
        kind: kind ?? 'data-store',
        summary: `Keeps the data of the ${domain.name.toLowerCase()} domain.`,
        technologies: product(engine),
      });
    for (const [id, name, , event] of domain.topics)
      add(id, {
        ...known,
        name,
        kind: 'channel',
        summary: `Carries "${event}" to whoever listens.`,
        technologies: product('Apache Kafka'),
        parent: 'event-bus',
      });
    for (const [id, name, summary, tech, , kind] of domain.workers)
      add(id, {
        ...read,
        name,
        kind,
        summary,
        technologies: technologies(tech, kind === 'function' ? 'AWS Lambda' : undefined),
      });
    // What every domain has besides: a console for its staff with the API behind it and an audit
    // log, built and released together as its back office; a topic for messages that could not
    // be handled, and a job that counts what happened.
    const lower = domain.name.toLowerCase();
    const extras = extrasOf(domain);
    add(extras.console, {
      ...read,
      name: `${domain.name} admin`,
      kind: 'web-client',
      summary: `Lets staff look after the ${lower} domain.`,
      system: extras.backOffice,
      technologies: technologies('TypeScript/React'),
    });
    add(extras.api, {
      ...read,
      name: `${domain.name} back-office API`,
      kind: 'service',
      summary: `Serves the ${lower} admin.`,
      system: extras.backOffice,
      technologies: technologies('Kotlin/Spring Boot'),
    });
    operationsOf.set(extras.api, [`Search ${lower} records`, `Update ${lower} record`]);
    add(extras.audit, {
      ...known,
      name: `${domain.name} audit log`,
      kind: 'data-store',
      summary: `Keeps who changed what in the ${lower} domain.`,
      system: extras.backOffice,
      technologies: product('PostgreSQL'),
    });
    // A domain that hears no events has no messages to park.
    if (domain.listens.length > 0)
      add(extras.deadLetters, {
        ...known,
        name: `${domain.name} dead letters`,
        kind: 'channel',
        summary: `Holds the messages the ${lower} domain could not handle.`,
        technologies: product('Apache Kafka'),
        parent: 'event-bus',
      });
    add(extras.metrics, {
      ...read,
      name: `${domain.name} metrics job`,
      kind: 'job',
      summary: `Counts what happened in the ${lower} domain every hour.`,
      // It watches the domain rather than taking part in it.
      peripheral: true,
      technologies: technologies('Python'),
    });
  }
  // The storefront's gateway, in front of the shop and the apps.
  add('storefront-gateway', {
    name: 'Storefront gateway',
    kind: 'gateway',
    summary: 'Routes the calls of the shop and the apps to the services.',
    domain: 'storefront',
    technologies: product('Amazon API Gateway'),
  });
  add('event-bus', {
    name: 'Event bus',
    kind: 'broker',
    summary: 'Carries the events every domain publishes.',
    technologies: product('Apache Kafka'),
  });
  // A system of others is an OECM system, unless it is peripheral, which only components are.
  const others = OUTSIDE.filter(([id]) => !MARKS[id]?.peripheral);
  for (const [id, name, summary] of OUTSIDE)
    if (MARKS[id]?.peripheral) add(id, { name, kind: 'external-system', summary });
  add('legacy-erp', {
    name: 'Legacy ERP',
    kind: 'unknown',
    summary: 'Takes a nightly export of invoices; who runs it is not known.',
    coverage: {
      level: 'uncovered',
      note: 'Seen only as a file drop in the invoice archive job; nobody has identified it yet.',
    },
  });
  // The shop of the first years, shut down when the storefront moved to services of its own.
  add('classic-shop', {
    name: 'Classic shop',
    kind: 'service',
    summary: 'Sold the products of the first sellers before the storefront took over.',
    domain: 'storefront',
    technologies: technologies('PHP'),
    lifecycle: 'retired',
    coverage: { level: 'covered', note: 'Mapped from its repository after it was shut down.' },
  });

  const systems = Object.fromEntries([
    ...DOMAINS.map((domain) => [
      extrasOf(domain).backOffice,
      {
        name: `${domain.name} back office`,
        summary: `Lets staff look after the ${domain.name.toLowerCase()} domain and records what they change.`,
        owner: teamOf(domain.id),
        domain: domain.id,
        repositories: [repositoryOf(domain.id)],
      },
    ]),
    ...others.map(([id, name, summary]) => [
      id,
      { name, summary, coverage: { level: 'partial' }, external: true },
    ]),
  ]) as Model['systems'];
  return { components, systems, operationsOf };
}

/** Who talks to whom, each once by its source, target and name, and the flows along them. */
function communication(operationsOf: Map<string, string[]>) {
  const random = seeded(20261020);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T;
  const interactions: Record<string, Interaction> = {};
  const interact = (
    source: string,
    target: string,
    name: string,
    protocol: string,
    pattern: string,
    { exceptEnvironments, dataAccess }: Partial<Interaction> = {},
  ): string => {
    const id = `${source}-${slug(name)}-${target}`.slice(0, 100).replace(/-+$/, '');
    interactions[id] ??= {
      source,
      target,
      name,
      protocol,
      pattern,
      documentation: undefined,
      exceptEnvironments,
      dataAccess,
    };
    return id;
  };
  const call = (source: string, target: string, operation?: string): string =>
    interact(
      source,
      target,
      operation ?? pick(operationsOf.get(target) ?? ['Call']),
      'http',
      'request-response',
    );
  const access = (
    source: string,
    store: string,
    table: string,
    protocol: string,
    mode: 'read' | 'write',
  ): string =>
    interact(
      source,
      store,
      `${mode === 'read' ? 'Read' : 'Write'} ${words(table)}`,
      protocol,
      'request-response',
      { dataAccess: [{ table: `${store}-${slug(table)}`, mode }] },
    );

  for (const domain of DOMAINS) {
    const services = domain.services.map(([id]) => id);
    // Inside a domain: services call one or two others, own their stores and publish events.
    for (const id of services) {
      const others = services.filter((other) => other !== id);
      const count = 1 + Math.floor(random() * 2);
      for (let index = 0; index < count; index++) call(id, pick(others));
    }
    for (const [id, , engine, owner, tables, kind] of domain.stores)
      for (const table of tables) {
        access(owner, id, table, protocolOf(engine, kind), 'read');
        access(owner, id, table, protocolOf(engine, kind), 'write');
      }
    for (const [id, , producer, event] of domain.topics)
      interact(producer, id, `Publish ${event.toLowerCase()}`, 'kafka', 'publish-subscribe');
    for (const [id, , , , uses] of domain.workers) for (const used of uses) call(id, used);
    const extras = extrasOf(domain);
    for (const operation of operationsOf.get(extras.api) ?? [])
      call(extras.console, extras.api, operation);
    for (const service of services.slice(0, 2)) call(extras.api, service);
    interact(extras.api, extras.audit, 'Write audit entries', 'sql', 'request-response', {
      dataAccess: [{ table: `${extras.audit}-audit-entries`, mode: 'write' }],
    });
    const [mainStore] = domain.stores;
    if (mainStore)
      for (const table of mainStore[4]) access(extras.metrics, mainStore[0], table, 'sql', 'read');
    // The clients of the storefront call its gateway, which passes their calls on.
    for (const [id] of domain.clients ?? [])
      if (domain.id === 'storefront')
        for (const operation of operationsOf.get('storefront-api') ?? []) {
          interact(id, 'storefront-gateway', operation, 'http', 'request-response');
          call('storefront-gateway', 'storefront-api', operation);
        }
      else for (const service of services.slice(0, 4)) call(id, service);
  }
  // Between domains: public APIs called from the domains that depend on them, and events heard.
  for (const domain of DOMAINS) {
    const services = domain.services.map(([id]) => id);
    const sources = [...services, ...domain.workers.map(([id]) => id)];
    for (const target of domain.calls) {
      const apis = (DOMAINS.find((item) => item.id === target)?.services ?? [])
        .slice(0, 3)
        .map(([id]) => id);
      const count = 3 + Math.floor(random() * 4);
      for (let index = 0; index < count; index++) call(pick(sources), pick(apis));
    }
    for (const topic of domain.listens) {
      const event = eventOf(topic);
      const listeners = 1 + Math.floor(random() * 2);
      for (let index = 0; index < listeners; index++) {
        const listener = pick(services);
        interact(topic, listener, `Receive ${event.toLowerCase()}`, 'kafka', 'publish-subscribe');
        interact(
          listener,
          extrasOf(domain).deadLetters,
          'Park failed message',
          'kafka',
          'publish-subscribe',
        );
      }
    }
  }
  for (const [id, , , callers] of OUTSIDE)
    for (const [caller, name] of callers)
      interact(caller, id, name, 'http', 'request-response', {
        exceptEnvironments: MARKS[id]?.exceptEnvironments,
      });
  interact('invoice-archive-job', 'legacy-erp', 'Drop invoice export', 'sftp', 'one-way');
  interact('classic-shop', 'product-service', 'Read products', 'http', 'request-response');

  const flows = Object.fromEntries(
    marketplaceFlows(interact, call).map(({ id, name, trigger, steps, phases }) => [
      id,
      { name, trigger, steps, phases },
    ]),
  ) as Model['flows'];
  return { interactions, flows };
}

const eventOf = (topic: string): string =>
  DOMAINS.flatMap((domain) => domain.topics).find(([id]) => id === topic)![3];

function protocolOf(engine: string, kind: string | undefined): string {
  if (kind === 'cache') return 'redis';
  if (engine === 'S3') return 'file';
  if (engine === 'PostgreSQL' || engine === 'Oracle') return 'sql';
  return engine.toLowerCase();
}

/**
 * Contracts: an OpenAPI document for most services and every back office, the GraphQL schema of the
 * storefront, and the events of each domain. A few services stay without one: their repositories
 * were not read, and they are known from the calls made to them.
 */
function contracts(
  components: Record<string, Component>,
  interactions: Record<string, Interaction>,
): Record<string, Document> {
  const documents: Record<string, Document> = {};
  const talks = Object.values(interactions);
  const calls = talks.filter(({ pattern }) => pattern === 'request-response');

  const graphql = 'storefront-graphql';
  documents[graphql] = storefrontGraphql();
  for (const id of ['storefront-gateway', 'storefront-api']) {
    components[id]!.documentation = [{ document: graphql }];
    for (const item of calls.filter(({ target }) => target === id)) {
      item.protocol = 'graphql';
      const field = STOREFRONT_FIELDS[item.name];
      if (!field) throw new Error(`The storefront does not answer "${item.name}"`);
      item.documentation = [{ document: graphql, label: field }];
    }
  }

  const describe = (service: string, operations: Readonly<Record<string, string>>): void => {
    const component = components[service]!;
    const document = `${service}-api`;
    for (const item of calls.filter(({ target }) => target === service)) {
      if (!operations[item.name]) throw new Error(`${service} does not offer "${item.name}"`);
      item.documentation = [{ document, operationId: camel(item.name) }];
    }
    component.documentation = [{ document }];
    documents[document] = openApi(component.name, component.summary, operations);
  };
  for (const domain of DOMAINS) {
    for (const [service] of domain.services) {
      const operations = OPERATIONS[service];
      if (operations) describe(service, operations);
      else if (service !== 'storefront-api')
        components[service]!.coverage = {
          level: 'partial',
          note: 'Known from the calls made to it; its repository was not read.',
        };
    }
    describe(extrasOf(domain).api, backOfficeOperations(domain.name.toLowerCase()));

    if (domain.topics.length === 0) continue;
    const document = `${domain.id}-events-contract`;
    documents[document] = asyncApi(domain);
    for (const [topic, , , event] of domain.topics) {
      const channel = channelOf(topic);
      components[topic]!.documentation = [{ document, channel }];
      for (const item of talks.filter(({ source, target }) => source === topic || target === topic))
        item.documentation = [{ document, channel, message: messageOf(event) }];
    }
  }
  return documents;
}

/** The structure of each store: its tables, with their columns, keys and relations. */
function data(): Pick<Model, 'dataStores' | 'tables'> {
  const stores = DOMAINS.flatMap((domain): StoreSpec[] => [
    ...domain.stores,
    [extrasOf(domain).audit, '', 'PostgreSQL', '', ['audit_entries']],
  ]);
  const specOf = (table: string) => {
    const spec = TABLES[table];
    if (!spec) throw new Error(`The table ${table} is not described`);
    return spec;
  };
  const storeIdOf = (store: string): string => `${store}-structure`;
  return {
    dataStores: Object.fromEntries(
      stores.map(([id, , engine]) => [
        storeIdOf(id),
        { engine: engine.toLowerCase(), provider: id },
      ]),
    ),
    tables: Object.fromEntries(
      stores.flatMap(([id, , engine, , tables]) => {
        const tableIdOf = (table: string): string => `${id}-${slug(table)}`;
        return tables.map((table): [string, Table] => [
          tableIdOf(table),
          {
            store: storeIdOf(id),
            name: table,
            kind: engine === 'S3' ? 'bucket' : engine === 'Redis' ? 'key-space' : 'table',
            description: specOf(table).about,
            ...structureOf(
              table,
              specOf(table),
              tableIdOf,
              (other) => keyOf(specOf(other)),
              engine === 'PostgreSQL' || engine === 'Oracle',
            ),
          },
        ]);
      }),
    ),
  };
}

/**
 * The views of tools that need to be told what to draw: a couple of hundred components in one
 * picture would be too many, so each domain has its own, and so have the systems of others.
 */
function views(
  components: Record<string, Component>,
  interactions: Record<string, Interaction>,
  flows: Model['flows'],
): Model['views'] {
  const others = OUTSIDE.map(([id]) => id).filter((id) => !MARKS[id]?.peripheral);
  /** A landscape shows whole systems: the event bus for its topics, a back office for its parts. */
  const whole = (ids: string[]): string[] => [
    ...new Set(ids.map((id) => components[id]?.system ?? components[id]?.parent ?? id)),
  ];
  const callers = Object.values(interactions)
    .filter(({ target }) => others.includes(target))
    .map(({ source }) => source);
  return {
    ...Object.fromEntries(
      DOMAINS.map(({ id, name, description }) => [
        `${id}-view`,
        {
          name,
          description,
          kind: 'landscape',
          include: {
            elements: whole(
              Object.keys(components).filter((item) => components[item]!.domain === id),
            ),
          },
        },
      ]),
    ),
    'others-view': {
      name: 'Systems of others',
      description: 'What the marketplace buys or asks from others, and what calls it.',
      kind: 'landscape',
      include: { elements: whole([...callers, ...others]) },
    },
    ...Object.fromEntries(
      Object.entries(flows).map(([id, { name, trigger }]) => [
        `${id}-view`,
        { name, description: trigger, kind: 'dynamic', flow: id },
      ]),
    ),
    'staging-view': {
      name: 'Staging',
      description: 'What runs in the staging cluster.',
      kind: 'deployment',
      environment: 'staging',
    },
  };
}

/** One cloud account with a production and a staging cluster, and the warehouses on premises. */
function placement(components: Record<string, Component>) {
  const resources: Record<string, Resource> = {
    'cloud-account': {
      name: 'Marketplace cloud account',
      kind: 'cloud-account',
      provider: 'aws',
    },
    'cloud-region': {
      name: 'eu-west-1',
      kind: 'region',
      provider: 'aws',
      parent: 'cloud-account',
    },
    'production-cluster': {
      name: 'Production cluster',
      kind: 'cluster',
      provider: 'aws',
      parent: 'cloud-region',
      environment: 'production',
    },
    'staging-cluster': {
      name: 'Staging cluster',
      kind: 'cluster',
      provider: 'aws',
      parent: 'cloud-region',
      environment: 'staging',
    },
    'warehouse-datacenter': {
      name: 'Warehouse data center',
      kind: 'datacenter',
      provider: 'on-premise',
    },
    'warehouse-cluster': {
      name: 'Warehouse cluster',
      kind: 'cluster',
      provider: 'on-premise',
      parent: 'warehouse-datacenter',
      environment: 'production',
    },
  };
  for (const { id } of DOMAINS) {
    const onPremise = id === 'fulfilment';
    resources[`${id}-namespace`] = {
      name: id,
      kind: 'namespace',
      provider: onPremise ? 'on-premise' : 'aws',
      parent: onPremise ? 'warehouse-cluster' : 'production-cluster',
    };
  }
  resources['staging-namespace'] = {
    name: 'staging',
    kind: 'namespace',
    provider: 'aws',
    parent: 'staging-cluster',
  };
  const deployments: Record<string, Deployment> = {};
  Object.entries(components).forEach(([id, { domain, kind }], index) => {
    if (domain === undefined) return;
    deployments[`${id}-production`] = {
      component: id,
      resources: [`${domain}-namespace`],
      environment: 'production',
    };
    if (kind === 'service' && index % 3 === 0)
      deployments[`${id}-staging`] = {
        component: id,
        resources: ['staging-namespace'],
        environment: 'staging',
      };
  });
  return { resources, deployments };
}

/** "Java/Spring Boot" is a language and a framework; functions also have a product. */
function technologies(text: string, ofProduct?: string): Component['technologies'] {
  const [language = text, framework] = text.split('/');
  return [
    { name: language, kind: 'language' },
    ...(framework === undefined ? [] : [{ name: framework, kind: 'framework' }]),
    ...(ofProduct === undefined ? [] : product(ofProduct)),
  ];
}

const product = (name: string) => [{ name, kind: 'product' }];
