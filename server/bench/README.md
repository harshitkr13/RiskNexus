# Local read benchmark

From the repository root, run `node server/bench/read-paths.cjs --dashboard` with MongoDB on PATH or set MONGOD_BINARY to its executable. RISKNEXUS_TEST_TEMP can point to an existing scratch directory on a drive with space for MongoDB journal files.

The script starts an isolated loopback database, creates 6,000 synthetic risks and 100 synthetic users, warms each read path five times, and measures 30 sequential workflow samples. It stops the database process on exit, clears its own database folder after a successful run and preserves failure logs. It reports response bytes, latency percentiles, MongoDB command counts, and employee query explain stats.

Omit `--dashboard` against a Phase 04 server source tree to use the previous endpoint combinations. Run both variants with the same tooling and fixtures, preferably without concurrent builds or test suites.
