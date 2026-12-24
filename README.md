# OECM examples

Example models of the
[Open Enterprise Context Model](https://github.com/oecm-org/open-enterprise-context-model) (OECM),
from a town library to a marketplace with more than two hundred components. Use them to try a
tool, to see how something is written in OECM, or as test data. Every name and value in them is
made up.

| Model                                       | What it is                                                                                                                  | Components |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------: |
| [library](models/library/oecm.yaml)         | A town library that lends books: a website, an API and a database. The one to read first.                                   |          3 |
| [grocery](models/grocery/oecm.yaml)         | A grocery shop on the web and in an app, with three services, an event bus and tables in two kinds of databases.            |         12 |
| [wallet](models/wallet/oecm.yaml)           | A wallet with several currencies, half in a cloud and half in a data center, with two environments and flows that can fail. |         16 |
| [marketplace](models/marketplace/oecm.yaml) | Many sellers, many customers: twelve domains with their services, databases, events and back offices.                       |        219 |

The specification has
[two more examples](https://github.com/oecm-org/open-enterprise-context-model/tree/main/examples).

## What each tool gets

[oecm-tools](https://github.com/oecm-org/oecm-tools) exports a model for other tools. The models are
complete enough to have something for each of them. The library is too small for events or GraphQL,
so it also shows what a tool does with a model that has nothing for it.

<!-- coverage -->

| Tool                | Shows                  | grocery | library | marketplace | wallet |
| ------------------- | ---------------------- | ------: | ------: | ----------: | -----: |
| Structurizr, LikeC4 | relationships          |      34 |      10 |         664 |     73 |
| Archi               | elements               |      72 |      19 |         754 |     96 |
| Backstage           | entities               |      36 |       8 |         287 |     47 |
| Swagger UI          | APIs                   |       2 |       1 |          71 |      7 |
| AsyncAPI            | documents              |       1 |       – |          12 |      2 |
| GraphQL Voyager     | schemas                |       1 |       – |           1 |      1 |
| bpmn.io             | flows                  |       2 |       1 |           4 |      5 |
| dbdiagram.io        | databases with columns |       3 |       1 |          45 |      3 |
| Marquez             | lineage events         |      11 |       5 |         184 |     13 |

<!-- /coverage -->

A tool for the same format shows the same: Redoc the APIs, Archi or another ArchiMate tool the
elements.

To look at the models without exporting them:

- [DomainMap](https://github.com/oecm-org/domain-map) has them as its demos, also
  [on the web](https://oecm-org.github.io/domain-map-demo/).
- [OECM Prism](https://github.com/oecm-org/oecm-prism) runs DomainMap and the tools of the table in
  Docker, and shows any of the models in all of them.

## Working on the models

Library, grocery and wallet are written by hand. The marketplace is generated from the facts in
[generator](generator), such as [its tables](generator/tables.ts), so change it there and run
`npm run generate`.

The checks need oecm-tools, which is not on npm. They look for it in this directory and beside it:

```sh
git clone https://github.com/oecm-org/oecm-tools ../oecm-tools
npm ci --prefix ../oecm-tools
npm ci
npm test
```

| Command             | What it does                                                                 |
| ------------------- | ---------------------------------------------------------------------------- |
| `npm test`          | Checks the models, the contracts in them and that every tool gets something. |
| `npm run generate`  | Writes the marketplace.                                                      |
| `npm run coverage`  | Writes the table of what each tool gets into this file.                      |
| `npm run typecheck` | Checks the types of the generator and the tests.                             |
| `npm run format`    | Formats the files.                                                           |

A new model goes into a directory of its own in `models`, as `oecm.yaml`. The tests find it there.
What it leaves out on purpose is listed in [test/models.test.ts](test/models.test.ts).

Keep the data made up: hosts under `example.com`, account ids from the documentation of the
provider (`123456789012`), and people and companies that do not exist.

## License

[Apache License 2.0](LICENSE)
