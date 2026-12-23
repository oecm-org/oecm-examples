// The parts of an OECM model that the generator writes. Members that are undefined are left out.

export interface Model {
  oecm: string;
  id: string;
  name: string;
  description: string;
  revision: string;
  generator: { name: string };
  /** What only some of the tools need. */
  formats: { backstage: { owner: string } };
  topics: Record<string, { name: string }>;
  terms: Record<string, unknown>;
  groups: Record<string, { name: string; summary: string; kind: string }>;
  domains: Record<string, { name: string; owner: string; description: string }>;
  environments: Record<string, { name: string; kind: string }>;
  repositories: Record<string, { name: string; url: string }>;
  systems: Record<string, unknown>;
  components: Record<string, Component>;
  resources: Record<string, Resource>;
  deployments: Record<string, Deployment>;
  interactions: Record<string, Interaction>;
  flows: Record<string, Omit<Flow, 'id'>>;
  documents: Record<string, Document>;
  dataStores: Record<string, { engine: string; provider: string }>;
  tables: Record<string, Table>;
  sources: Record<string, unknown>;
  views: Record<string, View>;
}

/** A diagram for tools that need to be told what to draw. */
export type View = { name: string; description: string } & (
  | { kind: 'landscape'; include: { elements: string[] } }
  | { kind: 'dynamic'; flow: string }
  | { kind: 'deployment'; environment: string }
);

export interface Component {
  name: string;
  summary: string;
  owner?: string | undefined;
  domain?: string | undefined;
  repositories?: string[] | undefined;
  coverage: { level: 'covered' | 'partial' | 'uncovered'; note?: string };
  lifecycle?: string | undefined;
  exceptEnvironments?: string[] | undefined;
  citations?: { source: string }[] | undefined;
  documentation?: Locator[] | undefined;
  kind: string;
  system?: string | undefined;
  parent?: string | undefined;
  technologies?: { name: string; kind: string }[] | undefined;
  peripheral?: boolean | undefined;
}

/** A document, or a place in it. */
export interface Locator {
  document: string;
  operationId?: string;
  channel?: string;
  message?: string;
  label?: string;
}

export interface Resource {
  name: string;
  kind: string;
  provider: string;
  parent?: string;
  environment?: string;
}

export interface Deployment {
  component: string;
  resources: string[];
  environment: string;
}

export interface Interaction {
  source: string;
  target: string;
  name: string;
  protocol: string;
  pattern: string;
  documentation?: Locator[] | undefined;
  exceptEnvironments?: string[] | undefined;
  dataAccess?: { table: string; mode: 'read' | 'write' }[] | undefined;
}

export interface Flow {
  id: string;
  name: string;
  trigger: string;
  phases?: { id: string; name: string; description: string; start: string }[];
  steps: Step[];
}

export type Step =
  | { kind: 'interaction'; id: string; interaction: string; description: string }
  | { kind: 'action'; id: string; performer: string; description: string }
  | { kind: 'choice'; id: string; branches: { condition: string; steps: Step[] }[] }
  | { kind: 'parallel'; id: string; branches: { name: string; steps: Step[] }[] }
  | { kind: 'end'; id: string; outcome: string };

export interface Document {
  name: string;
  format: string;
  formatVersion?: string;
  version: string;
  mediaType: string;
  content: string;
}

export interface Table extends Structure {
  store: string;
  name: string;
  kind: string;
  description: string;
}

export interface Structure {
  columns?: Column[] | undefined;
  primaryKey?: { columns: string[] } | undefined;
  uniqueKeys?: { name: string; columns: string[] }[] | undefined;
  indexes?: { name: string; columns: (string | { column: string; order: 'desc' })[] }[] | undefined;
  relations?:
    | {
        name?: string;
        columns: string[];
        table: string;
        targetColumns: string[];
        enforced?: boolean;
      }[]
    | undefined;
}

export interface Column {
  name: string;
  type: string;
  description?: string | undefined;
  nullable: boolean;
  unique?: boolean | undefined;
  autoIncrement?: boolean | undefined;
  default?: string | number | boolean | undefined;
  defaultExpression?: string | undefined;
  checks?: { expression: string }[] | undefined;
  fields?: Column[] | undefined;
  items?: { type: string; fields: Column[] | undefined } | undefined;
}
