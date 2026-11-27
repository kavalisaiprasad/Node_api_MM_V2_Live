# Node API Knowledge Transfer (KT)

## 1. Who this guide is for

This document is written for developers, product owners, QA, and anyone who
needs to understand the service without already knowing Node.js. Code words
are explained as they appear.

It covers:

1. What an API does and how to talk to one.
2. How the Node.js/Express service in this folder is organized.
3. The five server-file variants, their endpoints, and the important
   differences between them.
4. How to start, test, and troubleshoot the service.

## 2. Quick overview

This project is a backend for Mobile Masala content. A website or app sends an
HTTP request to the Node.js server. The server reads content from MySQL,
formats it as JSON (or, for one story page, HTML), and sends a response.

```text
Website / mobile app
        |
        | HTTP request (URL + optional JSON data)
        v
Node.js + Express server
        |
        | SQL query
        v
MySQL database
        |
        | result rows
        v
JSON or HTML response -> Website / mobile app
```

The folder contains multiple versions of the server, not a single clearly
selected entry point. The files do not all use the same database tables or
return exactly the same fields. Confirm which version the deployed application
uses before changing an endpoint or comparing its response with the app.

## 3. API basics (plain-language guide)

### What is an API?

An API is a defined way for two programs to exchange information. For example,
the mobile app can ask for the homepage, and the API returns a list of article
cards. The app does not need to know how the database stores those articles.

### Parts of an API request

| Part | Meaning | Example in this project |
|---|---|---|
| Host | Server address | `http://localhost:5000` for local development |
| Path | Which operation to call | `/en/homepage` |
| HTTP method | Kind of request | `POST` or `GET` |
| Path parameter | A value embedded in the path | `en` in `/:lang/homepage` |
| Query parameter | A value after `?` in the URL | `?storyid=123` |
| Request body | Data sent with the request, often JSON | `{"name":"movies","page":1}` |
| Response | Data returned by the server | JSON containing `status` and `data` |

### HTTP methods and status codes

- `GET` is normally used to read information.
- `POST` is normally used to submit data or perform an operation.
- `PUT`/`PATCH` are normally used to replace/update information.
- `DELETE` is normally used to remove information.

This project uses `POST` for most read operations (homepage, article, category,
and search). Follow the existing client contract when calling it; changing an
endpoint to `GET` would be a breaking change.

Common HTTP status codes:

| Code | Meaning |
|---|---|
| `200` | Request was handled. The JSON body may still contain `status: 0`. |
| `400` | The request is missing or has invalid required input. |
| `404` | No matching route/resource was found (not consistently customized here). |
| `500` | The server encountered an unexpected error, often a database/query error. |

In these scripts, the JSON field `status` is separate from the HTTP status
code. Some missing-content cases return HTTP `200` with `{"status":0}`. Clients
should inspect both the HTTP status and the response body.

### JSON response shape

JSON is a text format for structured data. Curly braces represent an object
(`{}`), square brackets represent a list (`[]`), and each value has a name.
For example:

```json
{
  "status": 1,
  "data": {
    "metadata": { "title": "Mobile Masala" },
    "homedata": []
  }
}
```

`status: 1` is used for successful responses; `status: 0` indicates that the
requested content was not available or the operation failed. Exact fields vary
between endpoints and server versions.

## 4. Project layout and technology

| File | Purpose / observed behavior |
|---|---|
| [server.js](./server.js) | Most feature-rich server in this folder. Includes homepage, article, category, search, visual-story navigation, and AMP-style story HTML routes. Uses `post`, `category`, `paparazzi_post`, `v_stories`, and `visual_stories_images`; some homepage content also queries `articles`. It uses a 60-second in-memory homepage cache. |
| [fullfixedserver.js](./fullfixedserver.js) | Another `post`/`category`-based version with homepage, article, category, and search routes. Its article URL is `/article` (not language-prefixed). Also queries `paparazzi_post` for video content. |
| [prefect_english.js](./prefect_english.js) | Larger `post`/`category`-based version with homepage, article, category, and search. Treat its language and response behavior as its own contract; it is not guaranteed to match `server.js`. |
| [testing.js](./testing.js) | Experimental `post`-based version. It contains two declarations of `POST /:lang/article` (one is joined directly after a closing brace); do not assume it is the clean or deployed implementation. |
| [serv_fulldata.js](./serv_fulldata.js) | Older/different homepage implementation using the `articles` table. It exposes only `POST /:lang/homepage` in the inspected file. |
| [src/Auth.js](./src/Auth.js) | React language-context/UI code, not an Express route or backend authentication module. |
| [package.json](./package.json) | Lists dependencies, but has no `start` script and its `test` script deliberately exits with an error. |

The server code uses:

- **Node.js** to run JavaScript on the server.
- **Express** to register URL routes and process requests.
- **mysql2** to connect to MySQL and run SQL queries.
- **cors** to control which browser origins may call the service.
- **node-cache** for the homepage response cache in `server.js` and
  `testing.js`.

Other packages are listed in `package.json`, but a dependency being installed
does not mean it is actively configured in these server files. For example,
`dotenv`, Helmet, and rate-limiting packages are listed, but the inspected
server entry files do not load/configure them.

## 5. Which server file should be used?

There is no `npm start` command, and `package.json` names `index.js` as its
`main` file even though no `index.js` is present in the project listing.
Therefore, start a specific file explicitly. For example:

```bash
node server.js
```

Use the matching filename only after confirming that it is the version expected
by the frontend and deployment. The other versions can be started explicitly
with `node fullfixedserver.js`, `node prefect_english.js`,
`node testing.js`, or `node serv_fulldata.js`.

All of these server files listen on port `5000`; only one can normally use that
port at a time on the same machine. The package's `npm test` command currently
prints “no test specified” and exits unsuccessfully; it is not a working test
suite.

Before a successful local run, the selected script needs:

1. A compatible Node.js version and installed npm dependencies.
2. A reachable MySQL server.
3. The expected database and tables/columns for that particular script.
4. Port `5000` available.

The files currently contain database connection details directly in source
code. Do not copy those values into documentation, chat, logs, or new code.
For a real deployment, move credentials to environment variables and rotate
them if they are real/shared credentials. Although `dotenv` is installed, the
inspected server files do not call `require("dotenv").config()`.

## 6. Main API: `server.js`

### Shared behavior

- Routes use `:lang` for a language code in the URL, such as `/en/...`.
- The top-level mapping in this file includes `en` (English), `tl` (Telugu),
  and `hi` (Hindi). Unrecognized values generally fall back to English.
- The category route also recognizes `ta` (Tamil) in its own mapping; language
  support is therefore not perfectly uniform across routes.
- JSON request bodies are parsed by `express.json()`.
- The route handler reads data through `runQuery()`, which calls the MySQL
  promise API. Most dynamic SQL values are passed as bound parameters.
- Most successful JSON routes use `status: 1`; error handlers usually log an
  error and return HTTP `500` with `status: 0`.
- No authentication/login middleware is visible in these server files. Do not
  interpret the React language context in `src/Auth.js` as API authentication.

### Endpoint reference

| Endpoint | Inputs | Purpose and response |
|---|---|---|
| `POST /:lang/homepage` | Language in path; no required request body | Builds homepage sections from published content, category data, and other content sources. Success response is shaped like `{status:1,data:{metadata,navdata,homedata}}`. `homedata` is a list of sections (for example hero slider, trending, category blocks), each with a type/title and article list. A no-posts case returns `{status:0}`. The response is cached in memory for 60 seconds by language. |
| `POST /:lang/article` | JSON body with `articlename` (slug/title key) and/or `storyid` | Looks for a visual story first, then video content in `paparazzi_post`, then a regular article in `post`. Success includes `data.articledata`, `data.relatedarticledata`, and `data.categoryarticle`. Visual stories return an article object with `type: "visualstory"` and an `images` list. Missing identifier returns HTTP `400`; not-found cases may return `{status:0}` with HTTP `200`. |
| `POST /:lang/categorypage` | `name` and optional `page` in JSON body or query string | Returns a category listing. Normal categories come from `post` joined to `category`; mapped video categories come from `paparazzi_post`; `photo-stories` comes from `v_stories`. Uses 24 items per page and groups the returned cards into arrays of four. Response contains `metadata`, `pagetitle`, `categorydata`, and `pagination`. |
| `POST /:lang/search` | `name` and optional `page` in JSON body or query string | Searches published post titles, title slugs, and hashtags for the selected language. It excludes categories whose URL contains `celeb`. Uses 24 items per page. Response contains `metadata`, `pagetitle`, `categorydata`, and `pagination`. |
| `GET /:lang/next-stories?storyid=...` | Language in path and required `storyid` query value | Returns the next older visual story from `v_stories`, or `{status:0}` if the ID/input/content is missing. |
| `GET /amp-story/:id/:slug` | Story ID and slug in path | Builds and returns an AMP-style HTML visual-story page using story images. This route returns HTML, not the normal JSON API envelope. The slug is present in the URL; the query shown uses the ID to look up the story. |

For category and search routes, page numbers should be positive integers. The
current code parses page values but does not consistently validate malformed,
zero, or negative values; clients should send `page: 1` or greater.

### How the homepage is assembled

1. The route checks the in-memory cache for a key based on the language. A
   cached response is returned immediately when available.
2. It maps the language code to a database language name.
3. It reads published posts and category information from MySQL. The script
   also reads certain homepage blocks from other sources, including
   `paparazzi_post` and `articles`.
4. It filters/maps rows into UI sections such as the hero slider, trending,
   category blocks, stories, and media sections.
5. It reads navigation categories and builds the response object.
6. It caches the response for 60 seconds and sends JSON to the client.

Because this work may run several SQL queries and assemble many lists, a
homepage issue can come from the selected database, the content data, filtering
rules, or the response mapping—not only from Express.

### How an article is looked up

The article route first checks whether the request identifies a visual story.
If not, it tries the video table, then the regular post table. Once a match is
found, it formats article details and queries related articles and a list of
recent articles. The priority matters: the same slug/ID appearing in different
content sources may be interpreted as the visual story or video first.

## 7. Other server versions and schema differences

These are separate implementations, not guaranteed compatibility layers:

| Variant | Primary content tables | Routes / notable differences |
|---|---|---|
| `server.js` | Primarily `post` and `category`; also `paparazzi_post`, `v_stories`, `visual_stories_images`, and some `articles` queries | Broadest visible route set, including next-story and HTML AMP story. Homepage cache is 60 seconds. |
| `fullfixedserver.js` | `post`, `category`, `paparazzi_post` | Homepage, article, category, and search. Article endpoint is `POST /article`, unlike the language-prefixed article route in `server.js`. |
| `prefect_english.js` | `post`, `category`, `paparazzi_post` | Homepage, `POST /article`, category, and search. It has its own language/menu/content implementation and should be tested against the client contract before substitution. |
| `testing.js` | `post`, `category`, story tables, and `paparazzi_post` | Experimental copy with duplicate article route declarations. Avoid choosing it as production entry point without cleanup and verification. |
| `serv_fulldata.js` | `articles`, `category` | Homepage-only route in the inspected file; it is not a drop-in replacement for the `post`-table APIs. |

### Database concepts used by the scripts

- `post`: regular published articles. Common fields include IDs, titles,
  slugs, descriptions, images, publication dates, status, language, category
  ID, and hashtags.
- `category`: category names and URLs/slugs. It is commonly connected to a
  post by `categoryid`.
- `paparazzi_post`: video/special content such as numerology, paparazzi, and
  trailers in the newer variants.
- `v_stories`: visual-story metadata, including title, slug, language, and
  category/type.
- `visual_stories_images`: the individual images/pages belonging to a visual
  story.
- `articles`: an older/different article source used by
  `serv_fulldata.js` and parts of `server.js`.

This is a description inferred from the SQL in the server files; there is no
database schema or migration file in the project listing to confirm all
column types, constraints, or relationships. A deployment database must match
the exact SQL used by its selected server.

## 8. Example requests

Examples assume a local server at `http://localhost:5000`.

### Homepage

```http
POST /en/homepage
Content-Type: application/json
```

The homepage route does not require a JSON body in the inspected implementation.

### Article

```http
POST /en/article
Content-Type: application/json

{"articlename":"sample-article-slug"}
```

The article slug must match the value stored in the applicable content table.

### Category page

```http
POST /en/categorypage
Content-Type: application/json

{"name":"movies","page":1}
```

`name` is generally a category URL/slug, not the display label.

### Search

```http
POST /en/search
Content-Type: application/json

{"name":"film","page":1}
```

### Next visual story

```http
GET /en/next-stories?storyid=123
```

## 9. Development and troubleshooting

### Start locally

From this project folder:

```bash
npm install
node server.js
```

Only run `npm install` when dependencies are not already installed or need to
be restored. Replace `server.js` with the confirmed target variant when needed.
The startup message indicates that the Express listener is on port `5000`; it
does not necessarily prove that every database query will succeed.

### Common symptoms

| Symptom | Things to check |
|---|---|
| Connection refused at port 5000 | Is the intended server process running? Is the client using port `5000`? Is another variant already using that port? |
| MySQL connection/query error | Is MySQL running and reachable at the configured host? Do credentials work? Is the right schema selected? Are expected tables/columns present? |
| Homepage returns `status: 0` | In `server.js`, check whether published posts exist for the mapped language. Remember homepage cache may retain a response for up to 60 seconds. |
| Article returns `status: 0` | Confirm the frontend sent `articlename` or `storyid`, and that its slug/ID exists in the correct table with a published status and compatible language. |
| Empty category or search results | Check the category slug, page number, language values stored in the database, publication status, and whether the category is intentionally excluded from search. |
| Response shape does not match the app | Confirm which server file is running. Variants use different tables, paths, response keys, and language handling. |
| `npm test` fails | This is expected with the current placeholder script; no test suite is configured in `package.json`. |

When diagnosing a problem, record the exact URL/method, request body, HTTP
status, response body, server filename, and relevant server error. Do not log
database passwords or other secrets.

## 10. Operational notes and known handover risks

These are observations about the current files, not a claim that every route is
broken:

1. **Several server variants exist.** Agree on one production entry point and
   document it in deployment configuration before modifying route behavior.
2. **The API contract is not uniform.** For example, article routes differ
   between `/:lang/article` and `/article`, and article cards use different
   field names in different files.
3. **Database settings are in source code.** Move credentials to environment
   configuration and rotate them if they are valid outside local development.
4. **No authentication is apparent.** These APIs should not be assumed to
   enforce user identity or permissions.
5. **CORS is enabled globally with the default broad configuration** in the
   inspected files. Production access should be limited to the intended
   frontend origins.
6. **Security-related packages are not necessarily active.** Confirm middleware
   configuration in the actual running entry point instead of relying on the
   dependency list.
7. **Error responses are inconsistent.** Some failures use HTTP `200` with
   `status: 0`; others use `400` or `500`. Client behavior should account for
   the currently deployed contract.
8. **Automated test coverage is not configured.** The current npm test command
   is a placeholder, so route changes need a real test plan and checks against
   the expected database/client response.
9. **Schema documentation is absent.** Keep a database schema/migration
   reference alongside the service so table and language assumptions can be
   verified.

## 11. Recommended handover checklist

- Identify the exact server file used in development, staging, and production.
- Record the Node.js version and the command/process manager used to start it.
- Store database credentials outside source code.
- Confirm database host, schema, table names, status values, and language values.
- Capture sample successful and not-found responses for every frontend route.
- Agree on one article endpoint path and one stable article-card field format.
- Decide which languages are supported consistently by all routes.
- Add automated tests for required routes and their response formats.
- Configure production CORS, security headers, request limits, and logging in
  the actual entry point.
- Document any cache invalidation/deployment process for homepage content.

## 12. Glossary

| Term | Simple explanation |
|---|---|
| Backend | Server-side program that handles requests and reads/writes data. |
| Route / endpoint | A method and URL that trigger a server operation. |
| Express | Node.js library used here to create HTTP routes. |
| Middleware | Shared request processing that runs before route logic, such as JSON parsing. |
| MySQL | Relational database storing articles, categories, and stories. |
| SQL | Language used to ask the database for records. |
| Bound parameter | A value safely supplied separately from SQL text, such as `?` plus a parameter array. |
| Slug | URL-friendly text identifier, such as `sample-article`. |
| Cache | Temporary saved result used to avoid repeating work; the homepage cache in `server.js` lasts 60 seconds. |
| Pagination | Splitting a long result list into pages, using `page` and a per-page limit. |
| CORS | Browser rule that determines which websites may make cross-origin requests. |
| Environment variable | Configuration supplied outside source code, commonly used for secrets and deployment settings. |
