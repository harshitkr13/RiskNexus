const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { mkdtemp, realpath, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { basename, dirname, join } = require('node:path');
const { randomBytes } = require('node:crypto');
const net = require('node:net');
const { setTimeout: pause } = require('node:timers/promises');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

async function benchmark() {
  const probe = net.createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const scratch = await realpath(process.env.RISKNEXUS_TEST_TEMP || tmpdir());
  const folder = await mkdtemp(join(scratch, 'risknexus-bench-'));
  const db = spawn(process.env.MONGOD_BINARY || 'mongod',
    ['--dbpath', folder, '--port', String(port), '--bind_ip', '127.0.0.1', '--logpath', join(folder, 'mongo.log')], { stdio: 'inherit' });
  const closed = new Promise(resolve => db.once('close', resolve));
  let server;
  let completed = false;
  try {
    await once(db, 'spawn');
    process.env.MONGO_URI = 'mongodb://127.0.0.1:' + port + '/benchmark';
    process.env.JWT_SECRET = randomBytes(32).toString('hex');
    process.env.GEMINI_API_KEY = '';
    delete process.env.TRUSTED_PROXY_CIDRS;
    for (let attempt = 0; ; attempt++) {
      try {
        await mongoose.connect(process.env.MONGO_URI, { monitorCommands: true, serverSelectionTimeoutMS: 500 });
        break;
      } catch (error) {
        if (attempt === 19 || db.exitCode !== null) throw error;
        await pause(200);
      }
    }
    const app = require('../server');
    const User = require('../models/User');
    const Risk = require('../models/Risk');
    await Promise.all([User.init(), Risk.init()]);
    const users = await User.insertMany(Array.from({ length: 100 }, (_, i) => ({
      name: 'Benchmark ' + i, email: 'bench-' + i + '@example.test',
      role: i === 0 ? 'manager' : 'employee', password: 'unused',
    })));
    const statuses = ['Open', 'Under Review', 'In Progress', 'Resolved'];
    const scores = [[1, 4, 'Low'], [3, 3, 'Medium'], [3, 4, 'High'], [5, 5, 'Critical']];
    const categories = Risk.schema.path('category').enumValues;
    const count = 6000;
    await Risk.collection.insertMany(Array.from({ length: count }, (_, i) => {
      const [likelihood, impact, level] = scores[Math.floor(i / 11) % scores.length];
      return { title: 'Synthetic risk ' + i, description: 'Synthetic benchmark data. '.repeat(8),
        createdBy: users[1 + i % 99]._id, assignedTo: i % 3 ? null : users[1 + (i + 4) % 99]._id,
        likelihood, impact, level, score: likelihood * impact, status: statuses[i % statuses.length],
        category: categories[i % categories.length], affectedUsers: 2, financialImpact: 0,
        regulatoryImpact: 0, detectionDifficulty: 2, previousIncidents: 0,
        createdAt: new Date(1700000000000 + i * 1000), updatedAt: new Date(1700000000000 + i * 1000), __v: 0 };
    }));
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    let commands;
    mongoose.connection.getClient().on('commandStarted', event => {
      if (commands && ['find', 'aggregate', 'getMore'].includes(event.commandName)) {
        const collection = event.commandName === 'getMore' ? event.command.collection : event.command[event.commandName];
        const key = event.commandName + ':' + collection;
        commands[key] = (commands[key] || 0) + 1;
      }
    });
    const optimized = process.argv.includes('--dashboard');
    const dashboard = optimized ? ['/risks/dashboard'] : ['/risks/summary', '/risks'];
    const register = optimized ? '/risks?view=register' : '/risks';
    const cases = [
      ['managerDashboard', users[0], dashboard],
      ['employeeRegister', users[5], optimized ? [register] : ['/auth/me', register]],
      ['managerRegister', users[0], [register, '/users/employees']],
    ];
    const results = {};
    for (const [name, user, routes] of cases) {
      const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET);
      const load = () => Promise.all(routes.map(async route => {
        const res = await fetch('http://127.0.0.1:' + server.address().port + '/api' + route,
          { headers: { Authorization: 'Bearer ' + token } });
        if (!res.ok) throw Error(route + ': ' + res.status);
        const body = await res.text();
        JSON.parse(body);
        return Buffer.byteLength(body);
      }));
      for (let i = 0; i < 5; i++) await load();
      commands = {};
      const samples = [];
      let bytes;
      for (let i = 0; i < 30; i++) {
        const start = performance.now();
        bytes = (await load()).reduce((total, size) => total + size, 0);
        samples.push(performance.now() - start);
      }
      samples.sort((a, b) => a - b);
      results[name] = { bytes, http: routes.length, p50ms: samples[14], p95ms: samples[28],
        mongo: Object.fromEntries(Object.entries(commands).map(([key, value]) => [key, value / 30])) };
      commands = undefined;
    }
    const explain = await Risk.collection.find({
      $or: [{ createdBy: users[5]._id }, { assignedTo: users[5]._id }],
    }).sort({ createdAt: -1 }).explain('executionStats');
    const { nReturned, totalDocsExamined, totalKeysExamined } = explain.executionStats;
    function stages(node) {
      return [node.stage, ...[node.inputStage, ...(node.inputStages || [])].filter(Boolean).flatMap(stages)];
    }
    console.log(JSON.stringify({ node: process.version, count, results,
      plan: { stages: stages(explain.queryPlanner.winningPlan.queryPlan || explain.queryPlanner.winningPlan),
        nReturned, totalDocsExamined, totalKeysExamined },
    }, null, 2));
    completed = true;
  } catch (error) {
    console.error('Benchmark database logs are in ' + folder);
    throw error;
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    await mongoose.disconnect();
    db.kill();
    await closed;
    if (completed) {
      const target = await realpath(folder);
      if (dirname(target) === scratch && basename(target).startsWith('risknexus-bench-')) {
        await rm(target, { recursive: true, maxRetries: 5 });
      }
    }
  }
}

benchmark().catch(error => { console.error(error.message); process.exitCode = 1; });
