const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const dbConnect = require('../../../lib/db');
const User = require('../../../lib/models/User');
const LoginAttempt = require('../../../lib/models/LoginAttempt');
const { signSession, sessionCookie, isSameOrigin } = require('../../../lib/auth');

const MAX_ATTEMPTS_PER_IP = 10;
const MAX_ATTEMPTS_PER_USERNAME = 30;

// Compared against when the username does not exist, so a wrong username takes
// as long as a wrong password (no username discovery by timing). Same cost as real hashes.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', User.BCRYPT_COST);

// A browser that has signed in before gets a long-lived "trusted device" cookie. It grants nothing by
// itself, but a login carrying it skips the per-username limit, so a stranger who hammers the admin
// username from many addresses cannot lock the owner out (the per-address limit still applies).
// It is tied to the current password: changing the password (create-admin) voids every one of them.
const DEVICE_COOKIE = 'ngjb_device';
const DEVICE_MAX_AGE = 180 * 24 * 60 * 60; // 180 days

function getClientIp(req) {
  // On Vercel these headers are set by the platform, not by the client.
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp) return realIp;
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded) return forwarded.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

const passwordTag = (user) => crypto.createHash('sha256').update(String(user.password)).digest('hex').slice(0, 16);

function isTrustedDevice(req, user) {
  const token = req.cookies?.[DEVICE_COOKIE];
  if (!token || !user) return false;
  try {
    const p = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    return p?.typ === 'device' && p.u === String(user.username).toLowerCase() && p.pw === passwordTag(user);
  } catch {
    return false;
  }
}

function deviceCookie(user) {
  const token = jwt.sign({ typ: 'device', u: String(user.username).toLowerCase(), pw: passwordTag(user) }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: DEVICE_MAX_AGE,
  });
  const parts = [`${DEVICE_COOKIE}=${token}`, 'Path=/api/auth', 'HttpOnly', 'SameSite=Strict', `Max-Age=${DEVICE_MAX_AGE}`];
  if (process.env.NODE_ENV === 'production') parts.push('Secure');
  return parts.join('; ');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: 'Method not allowed' });
  }
  if (!isSameOrigin(req)) {
    return res.status(403).json({ message: 'Cross-site request blocked' });
  }

  const { username, password } = req.body || {};
  if (
    typeof username !== 'string' || typeof password !== 'string' ||
    !username || !password || username.length > 100 || password.length > 200
  ) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  try {
    await dbConnect();

    // Reserve the attempt BEFORE checking the password, then count: a burst of parallel
    // requests cannot all slip under the limit, because each one is counted before it is judged.
    const since = new Date(Date.now() - LoginAttempt.WINDOW_SECONDS * 1000);
    const ipKey = `ip:${getClientIp(req)}`;
    const userKey = `user:${username.toLowerCase()}`;
    const user = await User.findOne({ username: { $eq: username } });
    const trusted = isTrustedDevice(req, user);
    const reserved = await LoginAttempt.insertMany(trusted ? [{ key: ipKey }] : [{ key: ipKey }, { key: userKey }]);
    const [ipAttempts, userAttempts] = await Promise.all([
      LoginAttempt.countDocuments({ key: ipKey, createdAt: { $gte: since } }),
      trusted ? 0 : LoginAttempt.countDocuments({ key: userKey, createdAt: { $gte: since } }),
    ]);
    if (ipAttempts > MAX_ATTEMPTS_PER_IP || userAttempts > MAX_ATTEMPTS_PER_USERNAME) {
      // A refused request was never judged: it does not count, so flooding cannot extend the lock.
      await LoginAttempt.deleteMany({ _id: { $in: reserved.map((d) => d._id) } });
      res.setHeader('Retry-After', String(LoginAttempt.WINDOW_SECONDS));
      return res.status(429).json({ message: 'Too many failed attempts. Try again in 15 minutes.' });
    }

    const isMatch = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
    if (!user || !isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Success: this attempt does not count, and the address starts afresh.
    await LoginAttempt.deleteMany({ $or: [{ _id: { $in: reserved.map((d) => d._id) } }, { key: ipKey }] });
    // Upgrade an older, cheaper hash to the current cost (the hook re-hashes on save).
    if (bcrypt.getRounds(user.password) < User.BCRYPT_COST) {
      user.password = password;
      await user.save();
    }
    res.setHeader('Set-Cookie', [sessionCookie(signSession(user)), deviceCookie(user)]);
    return res.status(200).json({ username: user.username });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
}
