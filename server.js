/**
 * PRC Nurse Review — Backend: Stripe payments + Admin dashboard (content & payment config)
 */

require('dotenv').config();
const path = require('path');
const express = require('express');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

const SUBSCRIPTIONS_FILE = path.join(__dirname, 'subscriptions.json');
const CONTENT_FILE = path.join(__dirname, 'data', 'content.json');
const CONFIG_FILE = path.join(__dirname, 'data', 'config.json');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const adminTokens = new Map(); // token -> { createdAt }
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function ensureDataDir() {
  const dir = path.join(__dirname, 'data');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

// Stripe: use config.json first, then env
function getPaymentConfig() {
  try {
    const raw = fs.readFileSync(CONFIG_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return {};
  }
}

function getStripe() {
  const config = getPaymentConfig();
  const key = config.stripeSecretKey || process.env.STRIPE_SECRET_KEY || '';
  if (!key) return null;
  return require('stripe')(key);
}

// Plans (admin could extend later via config)
const DEFAULT_PLANS = [
  { id: 'monthly', name: 'Monthly', pricePhp: 299, priceUnit: 29900, durationDays: 30 },
  { id: 'quarterly', name: 'Quarterly', pricePhp: 799, priceUnit: 79900, durationDays: 90 },
  { id: 'annual', name: 'Annual', pricePhp: 2499, priceUnit: 249900, durationDays: 365 },
];

function getPlans() {
  const config = getPaymentConfig();
  return config.plans && config.plans.length ? config.plans : DEFAULT_PLANS;
}

// ——— Subscriptions ———
function readSubscriptions() {
  try {
    return JSON.parse(fs.readFileSync(SUBSCRIPTIONS_FILE, 'utf8'));
  } catch (e) {
    return [];
  }
}

function writeSubscriptions(subs) {
  fs.writeFileSync(SUBSCRIPTIONS_FILE, JSON.stringify(subs, null, 2), 'utf8');
}

function addSubscription(email, planId, planName, durationDays) {
  const plans = getPlans();
  const plan = plans.find(p => p.id === planId);
  const days = durationDays || (plan && plan.durationDays) || 30;
  const start = new Date();
  const end = new Date(start);
  end.setDate(end.getDate() + days);
  const subs = readSubscriptions();
  subs.push({
    email: (email || '').toLowerCase(),
    planId,
    planName: planName || (plan && plan.name) || planId,
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  });
  writeSubscriptions(subs);
}

function getActiveSubscription(email) {
  const subs = readSubscriptions();
  const now = new Date().toISOString().slice(0, 10);
  const normalized = (email || '').toLowerCase();
  return subs.find(s => s.email === normalized && s.endDate >= now) || null;
}

// ——— Content (review modules) ———
function readContent() {
  try {
    const raw = fs.readFileSync(CONTENT_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function writeContent(data) {
  ensureDataDir();
  fs.writeFileSync(CONTENT_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// ——— Admin auth ———
function requireAdmin(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token) return res.status(401).json({ error: 'Login required' });
  const entry = adminTokens.get(token);
  if (!entry || Date.now() - entry.createdAt > TOKEN_TTL_MS) {
    adminTokens.delete(token);
    return res.status(401).json({ error: 'Session expired' });
  }
  next();
}

// ——— Middleware ———
app.use(express.static(__dirname));
app.use('/api/webhook/stripe', express.raw({ type: 'application/json' }));
app.use(express.json());

// ——— Public: content for app ———
app.get('/api/content', (req, res) => {
  const content = readContent();
  if (!content) return res.status(404).json({ error: 'No content' });
  res.json(content);
});

// ——— Public: checkout & subscription ———
app.post('/api/create-checkout-session', async (req, res) => {
  const stripe = getStripe();
  if (!stripe) {
    return res.status(503).json({ error: 'Payment is not configured. Admin: add Stripe keys in Dashboard.' });
  }
  const plans = getPlans();
  const { planId, customerEmail, successUrl, cancelUrl } = req.body || {};
  const plan = plans.find(p => p.id === planId);
  if (!plan) return res.status(400).json({ error: 'Invalid plan' });
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'php',
          unit_amount: plan.priceUnit,
          product_data: {
            name: `PRC Nurse Review — ${plan.name}`,
            description: `${plan.name} subscription`,
          },
        },
        quantity: 1,
      }],
      mode: 'payment',
      customer_email: customerEmail || undefined,
      success_url: successUrl || `${req.protocol}://${req.get('host')}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl || `${req.protocol}://${req.get('host')}/#subscription`,
      metadata: { planId, planName: plan.name, durationDays: String(plan.durationDays), customerEmail: customerEmail || '' },
    });
    res.json({ sessionId: session.id, url: session.url });
  } catch (err) {
    console.error('Stripe error:', err.message);
    res.status(500).json({ error: err.message || 'Failed to create checkout session' });
  }
});

app.post('/api/verify-session', async (req, res) => {
  const stripe = getStripe();
  if (!stripe) return res.status(503).json({ error: 'Payment not configured' });
  const { sessionId } = req.body || {};
  if (!sessionId) return res.status(400).json({ error: 'Missing session_id' });
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== 'paid') {
      return res.status(400).json({ error: 'Payment not completed', active: false });
    }
    const { planId, planName, durationDays, customerEmail } = session.metadata || {};
    const email = session.customer_email || customerEmail;
    if (!email || !planId) return res.status(400).json({ error: 'Missing customer or plan' });
    addSubscription(email, planId, planName, parseInt(durationDays, 10) || 30);
    const sub = getActiveSubscription(email);
    res.json({ active: true, planName, email, endDate: sub ? sub.endDate : null });
  } catch (err) {
    console.error('Verify session error:', err.message);
    res.status(500).json({ error: err.message || 'Verification failed', active: false });
  }
});

app.get('/api/subscription-status', (req, res) => {
  const email = (req.query.email || '').trim();
  if (!email) return res.json({ active: false });
  const sub = getActiveSubscription(email);
  res.json({
    active: !!sub,
    planName: sub ? sub.planName : null,
    endDate: sub ? sub.endDate : null,
  });
});

app.post('/api/webhook/stripe', (req, res) => {
  const config = getPaymentConfig();
  const endpointSecret = config.stripeWebhookSecret || process.env.STRIPE_WEBHOOK_SECRET;
  if (!endpointSecret) return res.status(200).send();
  const stripe = getStripe();
  if (!stripe) return res.status(200).send();
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    if (session.payment_status === 'paid') {
      const { planId, planName, durationDays, customerEmail } = session.metadata || {};
      const email = session.customer_email || customerEmail;
      if (email && planId) {
        addSubscription(email, planId, planName, parseInt(durationDays, 10) || 30);
      }
    }
  }
  res.status(200).send();
});

// ——— Admin: login ———
app.post('/api/admin/login', (req, res) => {
  const password = (req.body && req.body.password) || '';
  if (!ADMIN_PASSWORD) {
    return res.status(503).json({ error: 'Admin not configured. Set ADMIN_PASSWORD in .env' });
  }
  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Invalid password' });
  }
  const token = crypto.randomBytes(32).toString('hex');
  adminTokens.set(token, { createdAt: Date.now() });
  res.json({ token });
});

app.post('/api/admin/logout', requireAdmin, (req, res) => {
  const auth = req.headers.authorization || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  adminTokens.delete(token);
  res.json({ ok: true });
});

// ——— Admin: content ———
app.get('/api/admin/content', requireAdmin, (req, res) => {
  const content = readContent();
  res.json(content || { reviewContent: [], contentModules: {} });
});

app.get('/api/admin/content-default', requireAdmin, (req, res) => {
  try {
    const raw = fs.readFileSync(path.join(__dirname, 'data', 'default-content.json'), 'utf8');
    res.json(JSON.parse(raw));
  } catch (e) {
    res.json({ reviewContent: [], contentModules: {} });
  }
});

app.put('/api/admin/content', requireAdmin, (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ error: 'Invalid body' });
  }
  try {
    writeContent(body);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ——— Admin: payment config (never return secret key) ———
app.get('/api/admin/payment-config', requireAdmin, (req, res) => {
  const config = getPaymentConfig();
  res.json({
    stripeConfigured: !!(config.stripeSecretKey || process.env.STRIPE_SECRET_KEY),
    stripePublishableKey: config.stripePublishableKey || process.env.STRIPE_PUBLISHABLE_KEY || '',
    hasStripeSecretKey: !!(config.stripeSecretKey || process.env.STRIPE_SECRET_KEY),
    hasWebhookSecret: !!(config.stripeWebhookSecret || process.env.STRIPE_WEBHOOK_SECRET),
  });
});

app.put('/api/admin/payment-config', requireAdmin, (req, res) => {
  const { stripeSecretKey, stripePublishableKey, stripeWebhookSecret } = req.body || {};
  ensureDataDir();
  let config = getPaymentConfig();
  if (stripeSecretKey !== undefined) config.stripeSecretKey = stripeSecretKey ? String(stripeSecretKey).trim() : '';
  if (stripePublishableKey !== undefined) config.stripePublishableKey = stripePublishableKey ? String(stripePublishableKey).trim() : '';
  if (stripeWebhookSecret !== undefined) config.stripeWebhookSecret = stripeWebhookSecret ? String(stripeWebhookSecret).trim() : '';
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(PORT, () => {
  ensureDataDir();
  console.log(`PRC Nurse Review server: http://localhost:${PORT}`);
  console.log(`Admin dashboard: http://localhost:${PORT}/admin.html`);
  if (!ADMIN_PASSWORD) console.log('Warning: Set ADMIN_PASSWORD in .env to use the admin dashboard.');
  if (!getStripe()) console.log('Warning: Add Stripe keys in Admin Dashboard or set STRIPE_SECRET_KEY.');
});
