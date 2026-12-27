const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

test('isolated RiskNexus API', { timeout: 60000 }, async t => {
  const dir = await fs.mkdtemp(path.join(process.env.RISKNEXUS_TEST_TEMP || os.tmpdir(), 'risknexus-test-'));
  const socket = net.createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const db = spawn(process.env.MONGOD_BINARY || 'mongod', ['--dbpath', dir, '--port', String(port), '--bind_ip', '127.0.0.1'], { stdio: 'ignore' });
  const closed = once(db, 'close').catch(() => {});
  await once(db, 'spawn');
  t.after(async () => {
    await mongoose.disconnect();
    db.kill();
    await closed;
    await fs.rm(dir, { recursive: true, force: true, maxRetries: 5 });
  });
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
  process.env.MONGO_URI = 'mongodb://127.0.0.1:' + port + '/risknexus_test';
  process.env.GEMINI_API_KEY = '';
  delete process.env.TRUSTED_PROXY_CIDRS;
  const app = require('../server');
  const connect = require('../config/db');
  const User = require('../models/User');
  const Risk = require('../models/Risk');
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  async function api(method, route, token, body, headers = {}) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api' + route,
      { method, headers: { ...headers, 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: JSON.stringify(body) });
    return { status: response.status, body: await response.json(), retry: response.headers.get('retry-after') };
  }
  await t.test('configuration and readiness', async () => {
    assert.equal((await api('GET','/health')).status,200);
    assert.equal((await api('GET','/health/ready')).status,503);
    const secret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = '';
    await assert.rejects(connect(), /required/);
    const priorEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'short';
    await assert.rejects(connect(), /32 bytes/);
    if (priorEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = priorEnv;
    process.env.JWT_SECRET = secret;
    await connect();
    assert.equal((await api('GET','/health/ready')).status,200);
  });
  await t.test('invalid JSON returns a safe API error', async () => {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{'
    });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { message: 'Invalid request.' });
  });
  const credentials = name => ({ name, email: name + '@example.test', password: 'test-password', role: 'manager' });
  const owner = credentials('owner'), employee = credentials('employee'), manager = credentials('manager');
  await t.test('duplicate registrations and server-owned roles', async () => {
    const [first, second] = await Promise.all([1,2].map(() => api('POST','/auth/register',null,owner)));
    assert.equal(first.status,201);
    assert.deepEqual(first,second);
    assert.equal(await User.countDocuments({email:owner.email}),1);
    for (const user of [employee,manager]) assert.equal((await api('POST','/auth/register',null,user)).status,201);
    assert.equal(await User.countDocuments({role:'manager'}),0);
    await User.updateOne({ email: manager.email },{ role:'manager' });
    for (const user of [owner,employee,manager]) {
      const response = await api('POST','/auth/login',null,user);
      assert.equal(response.status,200);
      Object.assign(user,response.body);
      assert.equal(user.user.password,undefined);
    }
    const missing = await api('POST','/auth/login',null,credentials('absent'));
    const wrong = await api('POST','/auth/login',null,{...owner,password:'incorrect'});
    assert.equal(wrong.status,400);
    assert.deepEqual(wrong.body,missing.body);
  });
  const seed = { title:'Synthetic risk', description:'Local fixture', category:'Operational', likelihood:3, impact:4,
    affectedUsers:1, financialImpact:0, regulatoryImpact:0, detectionDifficulty:1, previousIncidents:0 };
  await t.test('release gate limits mutations to operator-authorized synthetic data', async () => {
    const { attempts } = require('../middleware/authThrottle');
    const bcrypt = require('bcryptjs');
    const password = 'local-release-test';
    const hash = await bcrypt.hash(password, 10);
    const [syntheticEmployee, syntheticManager] = await User.create([
      { name: 'Release employee', email: 'release-employee@example.invalid', password: hash },
      { name: 'Release manager', email: 'release-manager@example.invalid', password: hash, role: 'manager' },
    ]);
    const unrelated = await Risk.create({ ...seed, score: 12, level: 'High', createdBy: owner.user.id });
    const secret = crypto.randomBytes(32).toString('hex');
    const header = { 'X-Release-Write-Token': secret };
    const syntheticIds = [syntheticEmployee.id, syntheticManager.id];
    process.env.RELEASE_WRITE_GATE = 'true';
    process.env.RELEASE_TEST_USER_IDS = syntheticIds.join(',');
    try {
      await assert.rejects(connect(), /release write gate/);
      assert.equal((await api('POST','/risks',owner.token,seed,header)).status,503);
      process.env.RELEASE_WRITE_TOKEN = secret;
      assert.equal((await api('GET','/health/ready')).status,200);
      const windows = await attempts.countDocuments();
      for (const headers of [{}, header]) {
        assert.equal((await api('POST','/auth/login',null,owner,headers)).status,503);
        assert.equal((await api('POST','/auth/register',null,credentials('blocked'),headers)).status,503);
      }
      assert.equal(await attempts.countDocuments(),windows);
      const login = user => api('POST','/auth/login',null,{ email:user.email, password },header);
      const e = await login(syntheticEmployee);
      const m = await login(syntheticManager);
      assert.equal(e.status,200);
      assert.equal(m.status,200);
      assert.equal(await attempts.countDocuments(),windows + 2);
      assert.equal((await api('POST','/risks',e.body.token,seed)).status,503);
      assert.equal((await api('POST','/risks',owner.token,seed,header)).status,503);
      const created = await api('POST','/risks',e.body.token,seed,header);
      assert.equal(created.status,201);
      const risk = '/risks/' + created.body._id;
      const target = '/risks/' + unrelated.id;
      assert.equal((await api('PUT',risk,e.body.token,seed,header)).status,200);
      assert.equal((await api('PUT',target + '/status',m.body.token,{ status:'Resolved' },header)).status,503);
      assert.equal((await api('DELETE',target,m.body.token,undefined,header)).status,503);
      assert.equal((await api('PUT',risk + '/assign',m.body.token,{ assignedTo:owner.user.id },header)).status,503);
      assert.equal((await api('PUT',risk + '/assign',m.body.token,{ assignedTo:syntheticEmployee.id },header)).status,200);
      assert.equal((await api('PUT',risk + '/status',e.body.token,{ status:'Resolved' },header)).status,403);
      assert.equal((await api('PUT',risk + '/status',m.body.token,{ status:'Resolved' },header)).status,200);
      assert.equal((await api('DELETE',risk,m.body.token,undefined,header)).status,200);
      assert.equal((await Risk.findById(unrelated.id)).status,'Open');
    } finally {
      delete process.env.RELEASE_WRITE_GATE;
      delete process.env.RELEASE_WRITE_TOKEN;
      delete process.env.RELEASE_TEST_USER_IDS;
      await Risk.deleteMany({ createdBy: { $in: syntheticIds } });
      await Risk.deleteOne({ _id: unrelated.id });
      await User.deleteMany({ _id: { $in: syntheticIds } });
    }
    const normal = await api('POST','/risks',owner.token,seed);
    assert.equal(normal.status,201);
    await Risk.deleteOne({ _id: normal.body._id });
  });
  let route;
  await t.test('manager register bounds and orders the complete filtered result', async () => {
    const endpoint = '/risks/register';
    const page = (query = '') => api('GET', endpoint + query, manager.token);
    assert.equal((await api('GET', endpoint)).status, 401);
    assert.equal((await api('GET', endpoint, employee.token)).status, 403);
    assert.deepEqual((await page()).body, { risks: [], page: 1, pageSize: 25, total: 0, totalPages: 0 });
    for (const query of ['page=0', 'page=-1', 'page=1.5', 'page=1&page=2', 'pageSize=101',
      'pageSize=0', 'page=9007199254740991', 'sort=title', 'status=unknown', 'category[]=Other']) {
      assert.equal((await page('?' + query)).status, 400, query);
    }
    const fixtures = Array.from({ length: 102 }, (_, i) => ({
      ...seed, title: 'Page [fixture] ' + i, createdBy: new mongoose.Types.ObjectId(owner.user.id),
      createdAt: new Date('2026-01-01'), category: i === 0 ? 'Other' : 'Operational',
      score: i % 2 ? 25 : 12, level: i % 2 ? 'Critical' : 'High',
      status: i === 101 ? undefined : 'Open',
    }));
    const inserted = await Risk.collection.insertMany(fixtures);
    try {
      const { body: first } = await page();
      assert.equal(first.risks.length, 25);
      assert.equal(first.totalPages, 5);
      assert.equal((await page('?pageSize=100')).body.risks.length, 100);
      const expected = Object.values(inserted.insertedIds).map(String).reverse();
      assert.deepEqual(first.risks.map(row => row._id), expected.slice(0, 25));
      assert.deepEqual((await page('?page=3')).body.risks.map(row => row._id), expected.slice(50, 75));
      assert.deepEqual((await page('?page=3&pageSize=20&sort=score')).body.risks.map(row => row._id),
        [...expected.filter((_, i) => i % 2 === 0), ...expected.filter((_, i) => i % 2 === 1)].slice(40, 60));
      const endpointQuery = '?pageSize=10&sort=score&search=%5BFiXtUrE%5D&category=Operational&status=Open&level=Critical';
      const filtered = expected.filter((_, i) => i % 2 === 0);
      for (const index of [1, 3, 6]) {
        const response = await page(endpointQuery + '&page=' + index);
        assert.equal(response.status, 200);
        assert.equal(response.body.total, 51);
        assert.deepEqual(response.body.risks.map(row => row._id), filtered.slice((index - 1) * 10, index * 10));
      }
      const { body: last } = await page(endpointQuery + '&page=6');
      assert.equal(last.totalPages, 6);
      assert.equal((await api('PUT', '/risks/' + last.risks[0]._id + '/status', manager.token,
        { status: 'Resolved' })).status, 200);
      const { body: boundary } = await page(endpointQuery + '&page=6');
      assert.equal(boundary.totalPages, 5);
      assert.deepEqual(boundary.risks, []);
      assert.equal((await page('?search=%5Bmissing%5D')).body.total, 0);
      assert.equal(first.risks[0].status, 'Open');
      assert.equal(first.risks[0].createdBy.email, undefined);
      assert.equal(first.risks[0].description, undefined);
      assert.equal((await api('GET', '/risks?view=register', employee.token)).body.risks.length, 0);
    } finally {
      await Risk.deleteMany({ _id: { $in: Object.values(inserted.insertedIds) } });
    }
  });

  await t.test('scoring, input validation and ownership', async () => {
    for (const [a,b,level] of [[1,5,'Low'],[2,3,'Medium'],[3,4,'High'],[4,5,'Critical']]) {
      const r = await api('POST','/risks',owner.token,{...seed,likelihood:a,impact:b,score:0,level:'Low'});
      assert.equal(r.status,201); assert.equal(r.body.level,level); assert.equal(r.body.score,a*b); route='/risks/'+r.body._id;
    }
    for (const bad of [{category:'Unknown'},{title:' '},{impact:2.5},{previousIncidents:-1},{likelihood:null}]) {
      assert.equal((await api('PUT',route,owner.token,bad)).status,400);
      assert.equal((await api('POST','/risks',owner.token,{...seed,...bad})).status,400);
    }
    assert.equal((await api('GET',route,owner.token)).body.score,20);
    assert.equal((await api('GET',route,employee.token)).status,404);
    assert.equal((await api('DELETE',route,employee.token)).status,403);
    assert.equal((await api('PUT',route+'/assign',manager.token,{assignedTo:manager.user.id})).status,404);
    const assign = () => api('PUT',route+'/assign',manager.token,{assignedTo:employee.user.id});
    assert.equal((await assign()).body.status,'Under Review');
    assert.equal((await api('GET',route,employee.token)).status,200);
    assert.equal((await api('PUT',route,employee.token,{title:'Change'})).status,403);
    assert.equal((await api('PUT',route+'/status',manager.token,{status:'Invalid'})).status,400);
    assert.equal((await api('PUT',route+'/status',manager.token,{status:'In Progress'})).status,200);
    assert.equal((await assign()).body.status,'In Progress');
    const sameAssignee = await api('PUT',route+'/assign',manager.token,{
      assignedTo: employee.user.id.toUpperCase(),
    });
    assert.equal(sameAssignee.body.status, 'In Progress');
    const [first, stale] = await Promise.all([1,2].map(()=>Risk.findById(route.split('/').pop())));
    first.title='New title'; await first.save(); stale.title='Old title'; await assert.rejects(stale.save(),{name:'VersionError'});
    assert.equal((await api('DELETE',route,owner.token)).status,200);
    assert.equal((await api('GET',route,owner.token)).status,404);
  });
  await t.test('submission retry, stale edit and lifecycle summary', async () => {
    const key = { 'Idempotency-Key': 'local-risk-retry' };
    const submit = (token, overrides = {}, headers = key) =>
      api('POST', '/risks', token, { ...seed, ...overrides }, headers);
    const initial = await Promise.all([1, 2].map(() => submit(owner.token)));
    assert.deepEqual(initial.map(result => result.status).sort(), [200, 201]);
    const first = initial[0].body;
    assert.equal(first._id, initial[1].body._id);
    assert.equal(first.submissionKey, undefined);
    assert.equal(first.submissionHash, undefined);
    assert.equal((await submit(owner.token, { title: 'Different risk' })).status, 409);
    assert.equal((await submit(owner.token, {}, { 'Idempotency-Key': 'bad key' })).status, 400);
    assert.equal((await submit(employee.token)).status, 201);
    const endpoint = '/risks/' + first._id;
    assert.equal((await api('PUT', endpoint, owner.token, { version: '0' })).status, 400);

    const changed = await api('PUT', endpoint, owner.token, {
      version: first.__v, description: 'Zero inputs retained', financialImpact: 0,
      regulatoryImpact: 0, previousIncidents: 0,
    });
    assert.equal(changed.status, 200);
    assert.equal(changed.body.financialImpact, 0);
    assert.equal(changed.body.regulatoryImpact, 0);
    assert.equal(changed.body.previousIncidents, 0);
    assert.equal((await api('PUT', endpoint, owner.token, { version: first.__v, impact: 1 })).status, 409);
    assert.equal((await api('GET', endpoint, owner.token)).body.score, first.score);

    for (const status of ['Under Review', 'In Progress', 'Resolved', 'Open']) {
      assert.equal((await api('PUT', endpoint + '/status', manager.token, { status })).body.status, status);
      assert.equal((await api('GET', endpoint, owner.token)).body.status, status);
      const summary = (await api('GET', '/risks/summary', manager.token)).body;
      const list = (await api('GET', '/risks', manager.token)).body;
      assert.equal(summary.total, list.length);
      for (const [key, label] of Object.entries({
        open: 'Open', underReview: 'Under Review', inProgress: 'In Progress', resolved: 'Resolved',
      })) {
        assert.equal(summary.status[key], list.filter(risk => risk.status === label).length);
      }
      for (const [key, count] of Object.entries(summary.level)) {
        assert.equal(count, list.filter(risk => risk.level.toLowerCase() === key).length);
      }
    }
  });

  await t.test('bounded dashboard and compact register preserve visibility and ordering', async () => {
    assert.equal((await api('GET', '/risks/dashboard', employee.token)).status, 403);
    const input = { ...seed, likelihood: 5, impact: 5 };
    const older = new Date('2025-01-01T00:00:00Z');
    await Risk.insertMany(Array.from({ length: 7 }, (_, i) => ({
      ...input, title: 'Dashboard fixture ' + i, status: i === 6 ? 'Resolved' : 'Open',
      createdBy: owner.user.id, assignedTo: i === 5 ? employee.user.id : null,
      level: 'Critical', score: 25, createdAt: new Date(older.getTime() + i * 1000),
    })));
    const summary = (await api('GET', '/risks/summary', manager.token)).body;
    const list = (await api('GET', '/risks', manager.token)).body;
    const dashboard = await api('GET', '/risks/dashboard', manager.token);
    assert.equal(dashboard.status, 200);
    assert.deepEqual(dashboard.body.summary, summary);
    const recent = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b._id.localeCompare(a._id));
    assert.deepEqual(dashboard.body.recentRisks.map(risk => risk._id), recent.slice(0, 5).map(risk => risk._id));
    assert.deepEqual(dashboard.body.highPriorityRisks.map(risk => risk.title),
      [5, 4, 3, 2, 1].map(i => 'Dashboard fixture ' + i));
    for (const row of [...dashboard.body.highPriorityRisks, ...dashboard.body.recentRisks]) {
      assert.deepEqual(Object.keys(row).sort(), ['_id', 'category', 'createdAt', 'level', 'score', 'status', 'title']);
    }
    for (const { category, count } of dashboard.body.categoryDistribution) {
      assert.equal(count, list.filter(risk => risk.category === category).length);
    }

    for (const user of [employee, owner, manager]) {
      const original = (await api('GET', '/risks', user.token)).body;
      const compact = await api('GET', '/risks?view=register', user.token);
      assert.equal(compact.status, 200);
      assert.equal(compact.body.viewerId, user.user.id);
      assert.deepEqual(compact.body.risks.map(risk => risk._id).sort(), original.map(risk => risk._id).sort());
      assert.equal(compact.body.risks.some(risk => risk.description || risk.createdBy?.email), false);
    }
  });

  await t.test('overlapping manager writes preserve the successful update', async sub => {
    const created = await api('POST', '/risks', owner.token, seed);
    const endpoint = '/risks/' + created.body._id;
    const save = Risk.prototype.save;
    let release;
    const bothLoaded = new Promise(resolve => { release = resolve; });
    let arrivals = 0;
    sub.mock.method(Risk.prototype, 'save', async function (...args) {
      if (++arrivals === 2) release();
      await bothLoaded;
      return save.apply(this, args);
    });
    const results = await Promise.all(['Resolved', 'In Progress'].map(status =>
      api('PUT', endpoint + '/status', manager.token, { status })));
    assert.deepEqual(results.map(result => result.status).sort(), [200, 409]);
    const persisted = await api('GET', endpoint, owner.token);
    assert.equal(persisted.body.status, results.find(result => result.status === 200).body.status);
  });

  await t.test('legacy status agrees across registers, summaries and recent rows', async () => {
    const { insertedId } = await Risk.collection.insertOne({
      ...seed, createdBy: new mongoose.Types.ObjectId(owner.user.id), score: 12, level: 'High',
      createdAt: new Date(), title: 'Legacy open report',
    });
    try {
      const list = (await api('GET', '/risks?view=register', manager.token)).body.risks;
      assert.equal(list.find(row => row._id === String(insertedId)).status, 'Open');
      const open = list.filter(row => row.status === 'Open').length;
      const summary = (await api('GET', '/risks/summary', manager.token)).body;
      const dashboard = (await api('GET', '/risks/dashboard', manager.token)).body;
      assert.equal(summary.status.open, open);
      assert.deepEqual(dashboard.summary, summary);
      assert.equal(dashboard.recentRisks.find(row => row._id === String(insertedId)).status, 'Open');
    } finally {
      await Risk.collection.deleteOne({ _id: insertedId });
    }
  });

  await t.test('ML feature mapping, output checks and offline behavior', async sub => {
    const created = await api('POST', '/risks', owner.token, seed);
    const endpoint = '/risks/' + created.body._id + '/ml-prediction';
    let requestBody;
    let authorization;
    let upstreamStatus = 200;
    let upstreamRequests = 0;
    let markUpstreamClosed;
    let markUpstreamStarted;
    let reply = { prediction: 0, priority: 'Normal Priority', escalationProbability: 0, extra: 'ignored' };
    const stub = require('node:http').createServer(async (req, res) => {
      upstreamRequests++;
      authorization = req.headers.authorization;
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      requestBody = JSON.parse(Buffer.concat(chunks));
      if (markUpstreamStarted) {
        res.once('close', markUpstreamClosed);
        markUpstreamStarted();
        return;
      }
      res.setHeader('Content-Type', 'application/json');
      res.statusCode = upstreamStatus;
      if (upstreamStatus === 307) res.setHeader('Location', '/redirected');
      res.end(JSON.stringify(reply));
    });
    stub.listen(0, '127.0.0.1');
    await once(stub, 'listening');
    const previousUrl = process.env.ML_SERVICE_URL;
    const previousToken = process.env.ML_SHARED_TOKEN;
    process.env.ML_SERVICE_URL = 'http://127.0.0.1:' + stub.address().port;
    sub.after(async () => {
      if (stub.listening) await new Promise(resolve => stub.close(resolve));
      if (previousUrl === undefined) delete process.env.ML_SERVICE_URL;
      else process.env.ML_SERVICE_URL = previousUrl;
      if (previousToken === undefined) delete process.env.ML_SHARED_TOKEN;
      else process.env.ML_SHARED_TOKEN = previousToken;
    });
    assert.equal((await api('GET', endpoint, employee.token)).status, 403);
    process.env.ML_SHARED_TOKEN = '';
    assert.equal((await api('GET', endpoint, manager.token)).status, 503);
    assert.equal(upstreamRequests, 0);
    process.env.ML_SHARED_TOKEN = 'ab'.repeat(32);
    const success = await api('GET', endpoint, manager.token);
    assert.equal(success.status, 200);
    assert.deepEqual(success.body, { prediction: 0, priority: 'Normal Priority', escalationProbability: 0 });
    const { title, description, ...features } = seed;
    assert.deepEqual(requestBody, features);
    assert.equal(authorization, 'Bearer ' + process.env.ML_SHARED_TOKEN);
    upstreamStatus = 429;
    assert.equal((await api('GET', endpoint, manager.token)).status, 429);
    upstreamStatus = 307;
    const requestsBeforeRedirect = upstreamRequests;
    assert.equal((await api('GET', endpoint, manager.token)).status, 503);
    assert.equal(upstreamRequests, requestsBeforeRedirect + 1);
    upstreamStatus = 200;
    for (const invalid of [{}, { ...reply, escalationProbability: 101 }, { ...reply, priority: 'High Priority' }]) {
      const valid = reply;
      reply = invalid;
      assert.equal((await api('GET', endpoint, manager.token)).status, 503);
      reply = valid;
    }
    const started = new Promise(resolve => { markUpstreamStarted = resolve; });
    const closed = new Promise(resolve => { markUpstreamClosed = resolve; });
    const client = new AbortController();
    const request = fetch('http://127.0.0.1:' + server.address().port + '/api' + endpoint, {
      headers: { Authorization: 'Bearer ' + manager.token },
      signal: client.signal,
    });
    const cancelled = assert.rejects(request, { name: 'AbortError' });
    await started;
    client.abort();
    await cancelled;
    await closed;
    await new Promise(resolve => stub.close(resolve));
    assert.equal((await api('GET', endpoint, manager.token)).status, 503);
    assert.equal((await api('GET', '/risks/' + created.body._id, owner.token)).status, 200);
  });

  await t.test('AI assessment response and timeout contract', async sub => {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const valid = { summary:'Summary', potentialImpact:'Impact', mitigation:['One','Two','Three'] };
    let output = JSON.stringify({...valid, unexpected:'private'});
    let configuredTimeout;
    let requestSignal;
    let providerCalls = 0;
    sub.mock.method(GoogleGenerativeAI.prototype,'getGenerativeModel',(params, options) => {
      providerCalls++;
      assert.equal(params.model, 'gemini-test-model');
      configuredTimeout = options.timeout;
      return { async generateContent(_prompt, requestOptions) {
        requestSignal = requestOptions.signal;
        if (output instanceof Error) throw output;
        return {response:{text:()=>output}};
      }};
    });
    process.env.GEMINI_API_KEY = 'isolated-test-double';
    process.env.GEMINI_MODEL = 'gemini-test-model';
    process.env.GEMINI_FREE_TIER_ENABLED = 'false';
    sub.after(() => {
      process.env.GEMINI_API_KEY = '';
      delete process.env.GEMINI_MODEL;
      delete process.env.GEMINI_FREE_TIER_ENABLED;
    });
    const {body:risk} = await api('POST','/risks',owner.token,seed);
    const endpoint='/risks/'+risk._id+'/ai-assessment';
    assert.equal((await api('POST',endpoint,owner.token,{})).status,403);
    assert.equal((await api('POST',endpoint,manager.token,{})).status,503);
    assert.equal(providerCalls,0);
    process.env.GEMINI_FREE_TIER_ENABLED = 'true';
    assert.deepEqual((await api('POST',endpoint,manager.token,{})).body,valid);
    assert.equal(configuredTimeout,30000);
    assert.ok(requestSignal instanceof AbortSignal);
    for (output of ['broken',JSON.stringify({...valid,mitigation:[1,2,3]}),new Error('provider timeout')]) {
      assert.equal((await api('POST',endpoint,manager.token,{})).status,503);
    }
    output = Object.assign(new Error('provider quota'), { status: 429 });
    assert.equal((await api('POST',endpoint,manager.token,{})).status,429);
    assert.equal((await api('GET','/risks/'+risk._id,owner.token)).status,200);
  });
  await t.test('JWT expiry, demotion and removed users', async () => {
    const users='/users/employees';
    assert.equal((await api('GET',users,manager.token)).status,200);
    const expired=jwt.sign({id:manager.user.id},process.env.JWT_SECRET,{expiresIn:-1});
    assert.equal((await api('GET',users,expired)).status,401);
    await User.updateOne({_id:manager.user.id},{role:'employee'});
    assert.equal((await api('GET',users,manager.token)).status,403);
    await User.deleteOne({_id:manager.user.id});
    assert.equal((await api('GET',users,manager.token)).status,401);
  });
  await t.test('shared quota, retry hint and recovery', async () => {
    const { attempts }=require('../middleware/authThrottle');
    await attempts.deleteMany({});
    const issue=()=>api('POST','/auth/login',null,{});
    const batch=await Promise.all(Array.from({length:42},issue));
    assert.equal(batch.filter(r=>r.status===400).length,40);
    assert.equal(batch.filter(r=>r.status===429 && Number(r.retry)>0).length,2);
    assert.equal((await api('POST','/auth/register',null,{})).status,400);
    const nextWindow = Date.now() + 15 * 60 * 1000;
    t.mock.method(Date, 'now', () => nextWindow);
    assert.equal((await issue()).status,400);
  });
  await mongoose.disconnect();
  await t.test('gated startup leaves database schema creation to the operator', async () => {
    process.env.RELEASE_WRITE_GATE = 'true';
    process.env.RELEASE_WRITE_TOKEN = crypto.randomBytes(32).toString('hex');
    process.env.RELEASE_TEST_USER_IDS = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()].join(',');
    try {
      await assert.rejects(connect(), /Database URI/);
      process.env.RELEASE_MONGO_URI = 'mongodb://127.0.0.1:' + port + '/risknexus_gated_start';
      await connect();
      assert.equal(mongoose.connection.name, 'risknexus_gated_start');
      assert.deepEqual(await mongoose.connection.db.listCollections().toArray(), []);
    } finally {
      await mongoose.disconnect();
      delete process.env.RELEASE_WRITE_GATE;
      delete process.env.RELEASE_WRITE_TOKEN;
      delete process.env.RELEASE_TEST_USER_IDS;
      delete process.env.RELEASE_MONGO_URI;
    }
  });
  assert.equal((await api('GET','/health/ready')).status,503);
  assert.equal((await api('GET','/health')).status,200);
});
