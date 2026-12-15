import 'dotenv/config'; import fs from 'fs';
import express from 'express'; import cors from 'cors'; import mongoose from 'mongoose';
import bcrypt from 'bcryptjs'; import jwt from 'jsonwebtoken'; import crypto from 'crypto';
const { Schema, model } = mongoose, T = { timestamps: true }, ref = n => ({ type: Schema.Types.ObjectId, ref: n });
const Package = model('Package', new Schema({ name: String, slug: { type: String, unique: true }, description: String, price: Number, billingPeriod: { type: String, enum: ['monthly', 'yearly'], default: 'yearly' }, maxStudents: Number, maxBranches: Number, features: [String], isActive: { type: Boolean, default: true }, sortOrder: { type: Number, default: 0 } }, T));
const School = model('School', new Schema({ name: String, slug: { type: String, unique: true }, customDomain: String, package: ref('Package'), ownerUser: ref('User'), status: { type: String, enum: ['active', 'suspended', 'trial'], default: 'active' } }, T));
const Order = model('Order', new Schema({ orderNumber: { type: String, unique: true }, package: ref('Package'), school: ref('School'), schoolName: String, schoolSlug: String, buyerName: String, buyerEmail: String, buyerPhone: String, amount: Number, paymentMethod: { type: String, default: 'manual' }, adminNote: String, status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' }, paidAt: Date }, T));
const User = model('User', new Schema({ name: String, email: String, username: String, password: String, role: String, school: ref('School') }, T));
const SECRET = process.env.JWT_SECRET || 'dev-secret';
const app = express(); app.use(cors(), express.json());
const auth = (req, res, next) => { try { const p = jwt.verify((req.headers.authorization || '').slice(7), SECRET); if (p.role !== 'super_admin') throw 0; next(); } catch { res.status(401).json({ message: 'Unauthorized' }); } };
const a = fn => (req, res) => fn(req, res).catch(e => res.status(400).json({ message: e.message }));
const page = async (M, f, p = 1, pop = 'package') => { const n = 20; const [data, total] = await Promise.all([M.find(f).sort({ createdAt: -1 }).skip((p - 1) * n).limit(n).populate(pop), M.countDocuments(f)]); return { data, current_page: +p, last_page: Math.ceil(total / n) || 1, total }; };

app.post('/api/login', a(async (req, res) => {
  const u = await User.findOne({ $or: [{ email: req.body.email }, { username: req.body.email }], role: 'super_admin' });
  if (!u || !(await bcrypt.compare(req.body.password || '', u.password))) return res.status(401).json({ message: 'Invalid email or password' });
  res.json({ token: jwt.sign({ id: u._id, role: u.role }, SECRET, { expiresIn: '7d' }), user: { name: u.name, email: u.email } });
}));

app.get('/api/dashboard', auth, a(async (q, s) => {
  const c = f => School.countDocuments(f);
  const [schools, active_schools, trial_schools, packages, pending_orders, rev, recent_orders, recent_schools] = await Promise.all([c({}), c({ status: 'active' }), c({ status: 'trial' }), Package.countDocuments(), Order.countDocuments({ status: 'pending' }), Order.aggregate([{ $match: { status: 'approved' } }, { $group: { _id: null, t: { $sum: '$amount' } } }]), Order.find().sort({ createdAt: -1 }).limit(6).populate('package'), School.find().sort({ createdAt: -1 }).limit(6).populate('package')]);
  s.json({ stats: { schools, active_schools, trial_schools, packages, pending_orders, revenue: rev[0]?.t || 0 }, recent_orders, recent_schools });
}));

app.get('/api/schools', auth, a(async (req, res) => {
  const { q = '', page: p = 1 } = req.query, f = q ? { $or: [{ name: new RegExp(q, 'i') }, { slug: new RegExp(q, 'i') }] } : {};
  res.json({ schools: await page(School, f, p), filters: { q } });
}));
app.patch('/api/schools/:id/status', auth, a(async (req, res) => {
  if (!['active', 'suspended'].includes(req.body.status)) return res.status(422).json({ message: 'Invalid status' });
  res.json({ school: await School.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true }), message: 'School status updated.' });
}));

app.get('/api/packages', auth, a(async (q, s) => s.json({ packages: await Package.find().sort({ sortOrder: 1 }) })));
app.post('/api/packages', auth, a(async (req, res) => { const { _id, ...b } = req.body; res.status(201).json(await Package.create(b)); }));
app.put('/api/packages/:id', auth, a(async (req, res) => { const { _id, ...b } = req.body; res.json(await Package.findByIdAndUpdate(req.params.id, b, { new: true })); }));
app.delete('/api/packages/:id', auth, a(async (req, res) => {
  if (await School.exists({ package: req.params.id })) return res.status(409).json({ message: 'Package is in use by schools.' });
  await Package.findByIdAndDelete(req.params.id); res.json({ ok: true });
}));

app.get('/api/orders', auth, a(async (req, res) => {
  const { status, page: p = 1 } = req.query;
  res.json({ orders: await page(Order, status ? { status } : {}, p, 'package school'), filters: { status: status || null } });
}));
app.patch('/api/orders/:id/approve', auth, a(async (req, res) => {
  const o = await Order.findById(req.params.id);
  if (!o || o.status !== 'pending') return res.status(400).json({ message: 'Order is not pending.' });
  if (await School.exists({ slug: o.schoolSlug })) return res.status(409).json({ message: 'School slug already taken.' });
  const tempPassword = crypto.randomBytes(9).toString('base64url');
  const school = await School.create({ name: o.schoolName, slug: o.schoolSlug, package: o.package, status: 'active' });
  const owner = await User.create({ name: o.buyerName, email: o.buyerEmail, username: school.slug + '_admin', password: await bcrypt.hash(tempPassword, 10), role: 'school_admin', school: school._id });
  school.ownerUser = owner._id; await school.save();
  Object.assign(o, { status: 'approved', school: school._id, paidAt: new Date() }); await o.save();
  res.json({ order: o, credentials: { username: owner.username, tempPassword } });
}));
app.patch('/api/orders/:id/reject', auth, a(async (req, res) => res.json(await Order.findByIdAndUpdate(req.params.id, { status: 'rejected' }, { new: true }))));

const cap = s => s[0].toUpperCase() + s.slice(1);
const Setting = model('Setting', new Schema({ key: { type: String, unique: true }, value: Schema.Types.Mixed }, T));
const getS = async (k, d) => (await Setting.findOne({ key: k }))?.value ?? d;
const setS = (k, v) => Setting.findOneAndUpdate({ key: k }, { value: v }, { upsert: true, new: true });
const GW = [
  ['bkash', 'bKash', 'Tokenized checkout: username, password, app key, app secret.', true, ['username', 'password:s', 'app_key', 'app_secret:s']],
  ['nagad', 'Nagad', 'Merchant ID, merchant number, PG public key and merchant private key.', true, ['merchant_id', 'merchant_number', 'public_key:m', 'private_key:ms']],
  ['aamarpay', 'aamarPay', 'Store ID and signature key.', false, ['store_id', 'signature_key:s']],
  ['sslcommerz', 'SSLCommerz', 'Store ID and store password.', true, ['store_id', 'store_password:s']],
  ['eps', 'EPS', 'Merchant ID, store ID, username, password, hash key.', true, ['merchant_id', 'store_id', 'username', 'password:s', 'hash_key:s']],
  ['surokkhapay', 'Surokkha Pay', 'API key and API secret.', false, ['api_key', 'api_secret:s']]];
const B0 = { gateways: {}, sms: {} };
app.get('/api/billing', auth, a(async (q, s) => {
  const st = await getS('billing', B0);
  s.json({ gateways: GW.map(([key, label, desc, sbx, fields]) => { const g = st.gateways[key] || {}, v = g.values || {}; return { key, label, desc, enabled: !!g.enabled, sandbox: g.sandbox ?? sbx, fields: fields.map(f => { const [n, fl = ''] = f.split(':'), secret = fl.includes('s'); return { name: n, label: cap(n.replace(/_/g, ' ')), secret, multiline: fl.includes('m'), value: secret ? '' : v[n] || '', saved: !!v[n] }; }) }; }), sms: { enabled: !!st.sms.enabled, saved: !!st.sms.apiKey } });
}));
app.put('/api/billing/gateways/:key', auth, a(async (req, res) => {
  const st = await getS('billing', B0), g = st.gateways[req.params.key] || {}, values = { ...(g.values || {}) };
  for (const [k, v] of Object.entries(req.body.values || {})) if (v) values[k] = v; // blank keeps the saved secret
  st.gateways[req.params.key] = { enabled: !!req.body.enabled, sandbox: !!req.body.sandbox, values };
  await setS('billing', st); res.json({ ok: true });
}));
app.put('/api/billing/sms', auth, a(async (req, res) => {
  const st = await getS('billing', B0); st.sms = { enabled: !!req.body.enabled, apiKey: req.body.apiKey || st.sms.apiKey };
  await setS('billing', st); res.json({ ok: true });
}));
app.post('/api/billing/sms/test', auth, a(async (req, res) => {
  if (!/^01\d{9}$/.test(req.body.phone || '')) return res.status(422).json({ message: 'Enter a valid 11-digit number.' });
  res.json({ message: 'Test SMS queued (demo mode, nothing was sent).' });
}));
const DEF = (() => { try { return JSON.parse(fs.readFileSync(new URL('./saasContent.json', import.meta.url))); } catch { return { brand_name: 'School Software', brand_tagline: 'School Management', login_label: 'Login', login_href: '/login', register_label: 'Register', register_href: '/checkout', nav: [{ label: 'Home', href: '/' }, { label: 'Pricing', href: '/pricing' }], hero_title: 'Everything your school needs in one place', demos: [1, 2, 3, 4].map(n => ({ theme: String(n), title: 'Design ' + n, text: 'School website theme ' + n, image: '', href: '/demo/' + n })) }; } })();
app.get('/api/frontend', auth, a(async (q, s) => s.json({ content: { ...DEF, ...(await getS('frontend', {})) } })));
app.put('/api/frontend', auth, a(async (req, s) => { await setS('frontend', req.body); s.json({ ok: true }); }));

const seed = async () => {
  if (await User.countDocuments()) return;
  await User.create({ name: 'Platform Super Admin', email: process.env.ADMIN_EMAIL || 'admin@example.com', password: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10), role: 'super_admin' });
  const F = ['website', 'students', 'fees', 'exams'], X = [...F, 'portal', 'sms', 'custom_domain'];
  const [SC, B, ST, PR] = await Package.insertMany([
    { name: 'Sujons care', slug: 'sujons-care', price: 700, billingPeriod: 'monthly', features: [], sortOrder: 0 },
    { name: 'Basic', slug: 'basic', description: 'Core school management for small campuses.', price: 5999, maxStudents: 500, maxBranches: 1, features: F, sortOrder: 1 },
    { name: 'Standard', slug: 'standard', description: 'Multi-branch schools with portal & SMS.', price: 9999, maxStudents: 2000, maxBranches: 5, features: X, sortOrder: 2 },
    { name: 'Premium', slug: 'premium', description: 'Unlimited scale with all modules.', price: 19999, features: [...X, 'inventory', 'live_class'], sortOrder: 3 }]);
  const mk = (n, slug, pk, d, extra) => Order.create({ orderNumber: 'PKG-' + crypto.randomBytes(4).toString('hex').toUpperCase(), package: pk._id, schoolName: n, schoolSlug: slug, buyerName: n + ' Owner', buyerEmail: slug + '@example.com', amount: pk.price, createdAt: new Date(d), ...extra });
  const rows = [['Main School', 'school1', B, '2026-10-31'], ['test', 'Test', PR, '2026-11-06'], ['gfdfg', 'gfd', PR, '2026-11-07'], ['Raj Collage', 'raj', B, '2026-11-11', 4999], ['AS', 'as', PR, '2026-11-11'], ['cvvvv', 'cvv', B, '2026-11-12'], ['Madrasa', 'madrasa', PR, '2026-11-19'], ['Bangladeshi', 'ban', ST, '2026-11-26'], ['demo', 'dem', SC, '2026-12-14']];
  for (const [i, [n, slug, pk, d, amt]] of rows.entries()) {
    const school = await School.create({ name: n, slug, package: pk._id, status: slug === 'dem' ? 'suspended' : 'active', createdAt: new Date(d) });
    if (i) await mk(n, slug, pk, d, { school: school._id, status: 'approved', paidAt: new Date(d), ...(amt && { amount: amt }) });
  }
  await mk('Ghvb', 'ghvbbj', B, '2026-11-20', { status: 'rejected' });
  await mk('Sunrise Academy', 'sunrise', ST, '2026-12-15', { status: 'pending' });
};
await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/school_saas'); await seed();
app.listen(process.env.PORT || 5000, () => console.log('API ready on port ' + (process.env.PORT || 5000)));
