# RiskNexus Phase 05 performance report

The largest gain came from serving only the data each risk view uses. On the local 6,000-risk fixture, the manager dashboard fell from 4.35 MB of JSON and two requests to 2,273 bytes and one request. The employee visibility query examined 122 records to return the same 122 rows, down from 6,000 examined.

## Method

Backend runs used the Phase 04 source at `be207aa` and the Phase 05 source on the same Windows host with Node 22.22.2, MongoDB 7.0.24, loopback HTTP and isolated databases on the same scratch drive. Each database held 6,000 deterministic synthetic risks and 100 synthetic users. Each timed request sequence was warmed five times and then sampled 30 times, with response body read and JSON parsing included. Payload bytes are uncompressed HTTP response bodies. The regression suite used a separate fixture. An initial scratch drive filled up and MongoDB failed to start, so the completed measurements used the available second local drive.

Chromium loaded each production build against its corresponding isolated backend. There were nine fresh browser contexts per page at 1440 px. The browser measured time to the selected visible heading or register row, cumulative CDP script duration at that point, and API calls. A temporary static test server used an alternate local port so the existing preview could stay available. It served each build's emitted assets with only the local test API port substituted. The small browser fixture and the 6,000-risk API benchmark answer different questions. Timing results describe these runs only.

## Backend measurements

| Workflow | API calls | JSON bytes | Median ms | p95 ms | MongoDB read commands |
|---|---:|---:|---:|---:|---:|
| Manager dashboard | 2 → 1 | 4,349,699 → 2,273 | 415.5 → 44.1 | 475.1 → 54.0 | 7 → 2 |
| Employee register | 2 → 1 | 89,991 → 35,010 | 23.8 → 12.7 | 29.3 → 16.6 | 7 → 5 |
| Manager register | 2 → 2 | 4,358,340 → 1,685,119 | 396.4 → 189.6 | 476.5 → 217.4 | 7 → 7 |

MongoDB commands include authorization reads, related-user lookups, aggregates and cursor fetches. Both employee visibility indexes participate in the optimized plan, with two index scans and a merge in newest-first order. The baseline plan scanned and sorted the collection. The same predicate returned 122 unique risks. The dashboard runs a single aggregation with bounded recent and unresolved priority lists. It still reads the collection for category and overall counts. The compact register still transfers one projected row per visible risk to preserve the existing search, filtering and sorting behavior.

## Frontend measurements

| Cold page | API requests | Visible-ready median ms | Script duration median ms |
|---|---:|---:|---:|
| Public landing | 0 → 0 | 226.8 → 138.4 | 30.8 → 22.8 |
| Employee register | 2 → 1 | 159.9 → 139.1 | 42.5 → 36.8 |
| Manager dashboard | 2 → 1 | 176.4 → 162.6 | 40.0 → 42.2 |

Initial gzip resources went from 73.04 to 72.42 kB JS and from 4.28 to 3.67 kB CSS. The manager routes now fetch their own assets. The deferred routes add about 4.71 kB of gzip JS in total, so visiting both manager routes downloads more total JS than the Phase 04 entry alone. A separate run with other builds and tests in progress was slower on the newer build. Browser timing is sensitive to host load, and the final paired samples do not establish a universal page-speed gain.

## Provider efficiency and code quality

- A mounted advisory panel suppresses duplicate clicks while loading. Browser coverage simulated two immediate Gemini clicks and observed one request.
- The ML panel keeps one retry for a temporary failure. Browser coverage navigated away after the failure and observed no second request. Express aborts local outbound transports on disconnect, with separate integration coverage for the ML upstream connection. Gemini's SDK cancellation cannot guarantee that a request already accepted by Google stops processing or incurs no cost.
- Session decoding, form category and scale options, and advisory request state are shared. The API continues to authorize each protected request. The overview stores just its returned view model and avoids client-side sorting and counting of the full register.

## Dependency review

The client audit moved from 38 to 35 entries after scoping an Underscore 1.13.9 override to JSONPath's dependency. The client build with this patch emitted byte-identical JS and CSS. The full client tree still has 9 low, 10 moderate and 16 high entries. npm flags react-scripts as the only direct package in the report due to its transitive dependencies. The audit includes the compiler, dev server and test runner because the package manifest lists CRA as a regular dependency.

Remaining entries include the older PostCSS inside resolve-url-loader, the SVG optimization and selector chain, Webpack dev server and middleware, and serializer dependencies in the Workbox build path. These paths matter when processing build inputs or running tooling in the relevant configuration. This project serves static assets in its production blueprint, and its client source has no Workbox service-worker registration. The audit did not establish whether individual paths are exploitable in the deployed application. A compatible non-forced audit fix did not resolve the remaining findings. npm proposed a breaking react-scripts replacement for several entries. Updating those chains needs a separately validated toolchain upgrade with explicit compatibility testing of the nested packages. The server scan returned zero production entries and reported nodemon and its minimatch dependency in the two moderate development entries.

## Verification and limits

Backend tests passed on Node 20.19.0 and 22.22.2, and all four Flask tests passed. Chromium retained the Phase 04 workflows and responsive checks. See the [test report](TEST_REPORT.md) for coverage. Live Gemini, Render behavior, production traffic, and large-register pagination were outside these measurements. Index installation and write overhead need staging verification.

Raw evidence is available for the [baseline API](phase05/backend-before.json), [optimized API](phase05/backend-after.json), [baseline browser](phase05/browser-before.json), and [optimized browser](phase05/browser-after.json). The [repeatable local benchmark](../../server/bench/README.md) covers the API and database measurements.

## Phase 06B manager register pagination

The compact register previously transferred every visible risk. React then filtered, sorted and mounted every matching risk, including assignment and status controls. The manager now uses `GET /api/risks/register` with a default page size of 25 and a maximum of 100. The original API remains available. The manager dashboard and employee visibility rules are unchanged.

The endpoint validates positive integer page parameters and accepts `search`, `category`, `status`, `level`, and `sort` (recent or score). Search is a trimmed, case-insensitive literal substring of up to 200 characters. MongoDB applies filters before a facet derives the exact count and sorted page from the same input. Newest-first uses descending creation time and ID. Score-first prepends descending score. User names are populated only for returned rows. Empty and out-of-range pages return zero rows with metadata. The UI retries the last valid page if a mutation removes the current page, preserves filter and sort selections, and keeps saves independent by row.

Local measurements used Node 22, MongoDB 7.0 and Chromium, 6,000 synthetic risks and three employee accounts. Both builds used the same API process and database. The prior build used the legacy compact route and the new build used the paged route. API comparisons used five warm-ups followed by 15 sequential samples, timing both parallel requests through body read and JSON parse. Browser medians use three fresh 1440 px contexts per build. Rows-ready is navigation to the expected DOM row count. Search is input to one rendered match and includes the new 200 ms debounce.

| Metric | Before | After |
|---|---:|---:|
| First register data load, median | 175.1 ms | 26.4 ms |
| Risk response, uncompressed | 1,583,888 B | 6,711 B |
| Initial responses including employees | 1,584,147 B | 6,970 B |
| Initial requests | 2 | 2 |
| Risk records transferred and rows mounted | 6,000 | 25 |
| Initial DOM elements | 216,083 | 988 |
| Navigation to rows ready, median | 4,519 ms | 354 ms |
| Search to one displayed result, median | 748 ms | 324 ms |
| Requests for measured search interaction | 0 | 1 |

The first-page explain and a title/status filter with score ordering each examined 6,000 documents. Both used a collection scan under the observed query shapes. Exact unfiltered totals still read the full input. An ordinary B-tree index would leave the unanchored, case-insensitive substring scan in place. The measured workload did not justify an additional write-maintained index. Revisit with representative filter selectivity and deep-page usage. Offset navigation can shift between requests when other users change matching rows.

Employee pagination is deferred. The prior distributed fixture returned 122 employee-visible rows and about 35 KB using the existing ownership indexes. That workflow has two distinct lists. An employee with concentrated ownership or assignment can still accumulate a large register. This phase targeted the demonstrated organization-wide manager workload. The employee directory is still fetched once and its size affects assignment controls. The local fixture uses a small directory and does not represent high-concurrency traffic, production latency or browser behavior on slower hardware.

[Raw benchmark and explain output](phase06b/pagination.json) · [Desktop](phase06b/register-1440.png) · [Mobile](phase06b/register-390.png)
