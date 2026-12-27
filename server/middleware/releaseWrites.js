const { timingSafeEqual } = require('node:crypto');
const User = require('../models/User');
const Risk = require('../models/Risk');

const objectId = /^[a-f0-9]{24}$/;
const releaseEmail = /^release-[a-z0-9-]+@example\.invalid$/;
const readMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

function releaseWriteConfig() {
  const { RELEASE_WRITE_GATE, RELEASE_WRITE_TOKEN, RELEASE_TEST_USER_IDS } = process.env;
  if (RELEASE_WRITE_GATE === undefined || RELEASE_WRITE_GATE === 'false') return null;
  const userIds = RELEASE_TEST_USER_IDS?.split(',') ?? [];
  if (RELEASE_WRITE_GATE !== 'true' || !/^[a-f0-9]{64}$/.test(RELEASE_WRITE_TOKEN ?? '') ||
      userIds.length !== 2 || !userIds.every(id => objectId.test(id)) || new Set(userIds).size !== 2) {
    throw new Error('Invalid release write gate configuration');
  }
  return { token: Buffer.from(RELEASE_WRITE_TOKEN, 'hex'), userIds };
}

const paused = res => res.status(503).json({ message: 'Writes are paused for release verification.' });

async function gateReleaseWrites(req, res, next) {
  if (readMethods.has(req.method)) return next();
  try {
    const config = releaseWriteConfig();
    if (!config) return next();
    const supplied = req.get('X-Release-Write-Token') ?? '';
    if (!/^[a-f0-9]{64}$/.test(supplied) ||
        !timingSafeEqual(config.token, Buffer.from(supplied, 'hex'))) return paused(res);

    if (req.method === 'POST' && req.path === '/auth/login') {
      const email = req.body?.email;
      if (typeof email !== 'string' || !releaseEmail.test(email)) return paused(res);
      const user = await User.findOne({ email, _id: { $in: config.userIds } }).select('_id').lean();
      if (!user) return paused(res);
      req.releaseLoginId = String(user._id);
      return next();
    }

    const target = /^\/risks\/([a-f0-9]{24})(?:\/(assign|status))?$/.exec(req.path);
    if ((req.method === 'POST' && req.path === '/risks') ||
        (target && (req.method === 'PUT' || (req.method === 'DELETE' && !target[2])))) {
      req.releaseRiskWrite = { userIds: config.userIds, targetId: target?.[1], action: target?.[2] };
      return next();
    }
    return paused(res);
  } catch {
    return paused(res);
  }
}

async function scopeReleaseRiskWrite(req, res, next) {
  const scope = req.releaseRiskWrite;
  if (!scope) return next();
  try {
    const { userIds, targetId, action } = scope;
    if (!userIds.includes(req.user.id)) return paused(res);
    const actor = await User.findById(req.user.id).select('email').lean();
    if (!actor || !releaseEmail.test(actor.email)) return paused(res);
    if (targetId) {
      const risk = await Risk.findOne({ _id: targetId, createdBy: { $in: userIds } }).select('createdBy').lean();
      if (!risk || !await User.exists({ _id: risk.createdBy, email: releaseEmail })) return paused(res);
    }
    if (action === 'assign') {
      const assignee = req.body?.assignedTo;
      if (!userIds.includes(assignee)) return paused(res);
      const user = await User.findById(assignee).select('email').lean();
      if (!user || !releaseEmail.test(user.email)) return paused(res);
    }
    return next();
  } catch {
    return paused(res);
  }
}

module.exports = { releaseWriteConfig, gateReleaseWrites, scopeReleaseRiskWrite };
