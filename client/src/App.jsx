import { useEffect, useState, useCallback } from 'react';
import logo from '../asset/graftsignal.jpeg';
import bkashImg from '../asset/bkash.svg';
import nagadImg from '../asset/nagad.svg';
import aamarpayImg from '../asset/aamarpay.png';
import sslcommerzImg from '../asset/sslcommerz.png';
import epsImg from '../asset/eps.png';
import surokkhapayImg from '../asset/surokkhapay.png';
import design1 from '../asset/design-1.png';
import design2 from '../asset/design-2.png';
import design3 from '../asset/design-3.png';
import design4 from '../asset/design-4.png';
// hero image from the asset folder (hero.png / hero.jpg / hero.webp ... any extension)
const heroImg = Object.values(import.meta.glob('../asset/hero.*', { eager: true, import: 'default' }))[0] || '';
import { BrowserRouter, Routes, Route, NavLink, Navigate, useNavigate, useParams, useLocation } from 'react-router-dom';

const toast = (msg, type = 'ok') => window.dispatchEvent(new CustomEvent('toast', { detail: { id: Date.now() + Math.random(), msg, type } }));
function Toasts() {
  const [list, setList] = useState([]);
  useEffect(() => {
    const h = e => { const t = e.detail; setList(l => [...l, t]); setTimeout(() => setList(l => l.filter(x => x.id !== t.id)), 4000); };
    window.addEventListener('toast', h); return () => window.removeEventListener('toast', h);
  }, []);
  const last = list[list.length - 1];
  return <>{last && <div className={'banner ' + last.type} aria-hidden="true">{last.msg}</div>}
    <div className="toasts" role="status">{list.map(t => <div key={t.id} className={'toast ' + t.type}><span className="ti">{t.type === 'err' ? '!' : '✓'}</span><span>{t.msg}</span>
      <button type="button" aria-label="Close" onClick={() => setList(l => l.filter(x => x.id !== t.id))}>×</button></div>)}</div></>;
}
const LogoutIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>;
const SunIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></svg>;
const MoonIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>;
function ThemeBtn() {
  const [t, setT] = useState(document.documentElement.dataset.theme || 'dark');
  return <button className="ic" title={t === 'light' ? 'Switch to dark' : 'Switch to light'} onClick={() => { toggleTheme(); setT(document.documentElement.dataset.theme); }}>{t === 'light' ? <MoonIcon /> : <SunIcon />}</button>;
}
const LOGOS = { bkash: bkashImg, nagad: nagadImg, aamarpay: aamarpayImg, sslcommerz: sslcommerzImg, eps: epsImg, surokkhapay: surokkhapayImg };
const money = n => '৳' + Number(n || 0).toLocaleString('en-US');
const day = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const cap = s => s[0].toUpperCase() + s.slice(1);
const logout = () => { ['token', 'user'].forEach(k => localStorage.removeItem(k)); location.href = '/login'; };
const toggleTheme = () => { const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = t; localStorage.setItem('theme', t); };

async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('token') }, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== '/login') { logout(); }
  if (!r.ok) throw new Error(d.message || 'Request failed');
  return d;
}
const useLoad = path => {
  const [data, setData] = useState(null);
  const load = useCallback(() => api(path).then(setData).catch(() => { }), [path]);
  useEffect(() => { load(); }, [load]);
  return [data, load];
};
const Badge = ({ s }) => <span className={'badge ' + s}>{cap(s)}</span>;
const Table = ({ head, rows = [] }) => (
  <div className="card tbl"><table><thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
);

const LockIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>;
const EyeIcon = ({ off }) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />{off && <path d="M4 4l16 16" />}</svg>;

function Login() {
  const nav = useNavigate(); const [f, setF] = useState({ email: '', password: '' }); const [show, setShow] = useState(false);
  const submit = async e => {
    e.preventDefault();
    try { const d = await api('/login', { method: 'POST', body: f }); localStorage.setItem('token', d.token); localStorage.setItem('user', JSON.stringify(d.user)); nav('/'); }
    catch (x) { toast(x.message, 'err'); }
  };
  return <div className="login"><div className="theme"><ThemeBtn /></div>
    <form className="lg-card" onSubmit={submit}>
      <h1>Sign in</h1>
      <p className="lg-sub">Admin, super admin, teachers and staff</p>
      <label className="lg-lbl">Email or user ID
        <input className="lg-in" autoFocus value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
      </label>
      <label className="lg-lbl">Password
        <div className="lg-pw"><span className="lg-lock"><LockIcon /></span>
          <input type={show ? 'text' : 'password'} placeholder="••••••••" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
          <button type="button" className="lg-eye" onClick={() => setShow(!show)} aria-label="Show or hide password"><EyeIcon off={show} /></button>
        </div>
      </label>
      <div className="lg-row"><label className="chk"><input type="checkbox" defaultChecked /> Remember me</label><a>Forgot password?</a></div>
      <button className="lg-btn">Sign in</button>
      <p className="lg-alt">Staff app (QR login)? <a>Open app login</a></p>
      <p className="lg-alt">Student or parent? <a>Portal login</a></p>
    </form>
    <small className="muted">© 2026 Platform Admin. All rights reserved.</small></div>;
}

const Ico = ({ children }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>{children}</svg>;
const NAV_ICONS = {
  '/': <Ico><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></Ico>,
  '/schools': <Ico><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" /><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" /><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" /><path d="M10 6h4M10 10h4M10 14h4M10 18h4" /></Ico>,
  '/packages': <Ico><path d="m7.5 4.27 9 5.15" /><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5M12 22V12" /></Ico>,
  '/orders': <Ico><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" /><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" /><path d="M12 17.5v-11" /></Ico>,
  '/billing': <Ico><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></Ico>,
  '/saas': <Ico><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" /></Ico>,
  '/demos': <Ico><path d="M2 3h20" /><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3" /><path d="m7 21 5-5 5 5" /></Ico>,
};
const links = [['/', 'Dashboard'], ['/schools', 'Schools'], ['/packages', 'Packages'], ['/orders', 'Orders'], ['/billing', 'পেমেন্ট ও এসএমএস'], ['/saas', 'SaaS site'], ['/demos', 'Demos']];
const TITLES = { '/': 'Dashboard', '/schools': 'Schools', '/packages': 'Packages', '/orders': 'Orders', '/billing': 'Payment & SMS', '/saas': 'SaaS frontend', '/demos': 'Frontend Demos', '/login': 'Sign in' };
function PageTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const name = TITLES[pathname] || (pathname.startsWith('/demo/') ? 'Design ' + pathname.split('/')[2] : '');
    document.title = name ? name + ' — Platform Super Admin' : 'Platform Super Admin';
  }, [pathname]);
  return null;
}
function Layout({ children }) {
  const [open, setOpen] = useState(false);
  if (!localStorage.getItem('token')) return <Navigate to="/login" />;
  const u = JSON.parse(localStorage.getItem('user') || '{}');
  return <div className="shell">
    <button type="button" className="menubtn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Ico><path d="M4 6h16M4 12h16M4 18h16" /></Ico></button>
    {open && <div className="scrim" onClick={() => setOpen(false)} />}
    <aside className={open ? 'open' : ''} onClick={e => { if (e.target.closest('a')) setOpen(false); }}><div className="brand"><div className="brandrow"><span className="logo" style={{ display: "inline-block",
    width: "60px",
    height: "44px",
    backgroundImage: `url(${logo})`,
    backgroundSize: "contain",
    backgroundPosition: "left center",
    backgroundRepeat: "no-repeat",
    backgroundColor: "#ffffff", // keep if your PNG has a white background, or set "transparent" if it's transparent
    borderRadius: "10px",
    padding: "6px 10px",
    boxSizing: "border-box", }} /><span className="bname">GraftSignal</span></div><small>SUPER ADMIN</small></div>
    <nav>{links.map(([to, l]) => <NavLink key={to} to={to} end={to === '/'} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>{NAV_ICONS[to]}<span>{l}</span></NavLink>)}</nav>
    <div className="me"><b>{u.name}</b><small>{u.email}</small><div className="mebar"><button className="lo" onClick={logout}><LogoutIcon />Logout</button><ThemeBtn /></div></div></aside>
    <main>{children}</main></div>;
}

const List = ({ title, to, rows }) => (
  <div className="card"><div className="lh"><b>{title}</b><NavLink to={to}>View all</NavLink></div>
    {rows.map(r => <div className="row" key={r.id}><div><b>{r.a}</b><small className="muted">{r.b}</small></div><div className="rt">{r.r}<small className="muted">{r.c}</small></div></div>)}</div>
);

function Dashboard() {
  const [d] = useLoad('/dashboard'); if (!d) return null; const s = d.stats;
  const cards = [['Schools', s.schools, `${s.trial_schools} on trial`, NAV_ICONS['/schools'], 'violet'], ['Active', s.active_schools, `${s.packages} packages`, NAV_ICONS['/packages'], 'green'],
  ['Pending orders', s.pending_orders, 'Waiting for review', <Ico><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Ico>, 'amber'],
  ['Collected', money(s.revenue), 'Paid and approved', <Ico><path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5" /><path d="M16 14h.01" /></Ico>, 'blue']];
  return <>
    <div className="head"><div><small className="date">{new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</small><h1>Platform Super Admin</h1><p className="muted">স্কুল, প্যাকেজ এবং অর্ডার এক নজরে।</p></div>
      <div className="headbtns"><NavLink className="btn" to="/orders">Review orders</NavLink><a className="btn out" href="https://school.surokkhait.com/" target="_blank" rel="noreferrer">View site</a></div></div>
    <div className="stats">{cards.map(([t, v, n, icon, tone]) => <div className="card stat" key={t}><div className="sh"><span className="muted">{t}</span><span className={'si ' + tone}>{icon}</span></div><b>{v}</b><small className="muted">{n}</small></div>)}</div>
    <div className="two">
      <List title="Recent schools" to="/schools" rows={d.recent_schools.map(x => ({ id: x._id, a: x.name, b: `${x.slug} · ${x.package?.name}`, r: <Badge s={x.status} />, c: day(x.createdAt) }))} />
      <List title="Recent orders" to="/orders" rows={d.recent_orders.map(x => ({ id: x._id, a: x.schoolName, b: `${x.orderNumber} · ${x.package?.name}`, r: <Badge s={x.status} />, c: money(x.amount) }))} />
    </div></>;
}

function Schools() {
  const [d, load] = useLoad('/schools');
  const set = async (id, status) => { try { await api(`/schools/${id}/status`, { method: 'PATCH', body: { status } }); toast('School ' + status); load(); } catch (x) { toast(x.message, 'err'); } };
  return <div className="schools"><h1>Schools</h1>
    <Table head={['Name', 'Slug', 'Package', 'Domain', 'Status', '']} rows={d?.schools.data.map(s => [<b>{s.name}</b>, s.slug, s.package?.name, s.customDomain || '—', cap(s.status),
    <span className="acts"><a className="g" onClick={() => set(s._id, 'active')}>Activate</a><a className="o" onClick={() => set(s._id, 'suspended')}>Suspend</a></span>])} /></div>;
}

const blank = { name: '', slug: '', description: '', price: 0, billingPeriod: 'yearly', isActive: true };
function Packages() {
  const [d, load] = useLoad('/packages'); const [f, setF] = useState(blank);
  const save = async e => {
    e.preventDefault();
    try { await api(f._id ? '/packages/' + f._id : '/packages', { method: f._id ? 'PUT' : 'POST', body: f }); toast(f._id ? 'Package updated' : 'Package created'); setF(blank); load(); }
    catch (x) { toast(x.message, 'err'); }
  };
  const del = async id => { if (!confirm('Delete this package?')) return; try { await api('/packages/' + id, { method: 'DELETE' }); toast('Package deleted'); load(); } catch (x) { toast(x.message, 'err'); } };
  const on = k => e => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return <><h1>Packages</h1>
    <Table head={['Name', 'Price', 'Period', 'Active', '']} rows={d?.packages.map(p => [<b>{p.name}</b>, money(p.price), p.billingPeriod, p.isActive ? 'Yes' : 'No',
    <span className="acts"><a className="g" onClick={() => setF(p)}>Edit</a><a className="r" onClick={() => del(p._id)}>Delete</a></span>])} />
    <form className="card form narrow" onSubmit={save}><b>{f._id ? 'Edit package' : 'New package'}</b>
      <input placeholder="Name" value={f.name} onChange={on('name')} required /><input placeholder="Slug" value={f.slug} onChange={on('slug')} required />
      <textarea placeholder="Description" value={f.description || ''} onChange={on('description')} />
      <input type="number" value={f.price} onChange={on('price')} />
      <select value={f.billingPeriod} onChange={on('billingPeriod')}><option>yearly</option><option>monthly</option><option>lifetime</option></select>
      <label className="chk"><input type="checkbox" checked={f.isActive} onChange={on('isActive')} /> Active</label>
      <button className="btn green">{f._id ? 'Save changes' : 'Create package'}</button>
      {f._id && <button type="button" className="btn ghost" onClick={() => setF(blank)}>Cancel</button>}</form></>;
}

function Orders() {
  const [d, load] = useLoad('/orders'); const [note, setNote] = useState('');
  const act = async (id, a) => {
    try { const r = await api(`/orders/${id}/${a}`, { method: 'PATCH' }); if (r.credentials) setNote(`School created. Login: ${r.credentials.username} / ${r.credentials.tempPassword} (shown once, copy it now)`); toast(a === 'approve' ? 'Order approved' : 'Order rejected'); load(); }
    catch (x) { toast(x.message, 'err'); }
  };
  return <><h1>Package orders</h1>{note && <div className="card note">{note}</div>}
    <Table head={['Order', 'School', 'Buyer', 'Amount', 'Method', 'Status', '']} rows={d?.orders.data.map(o => [<code>{o.orderNumber}</code>, o.schoolName,
    <><div>{o.buyerName}</div><small className="muted">{o.buyerEmail}</small></>, money(o.amount), o.paymentMethod, <Badge s={o.status} />,
    o.status === 'pending' ? <span className="acts"><a className="g" onClick={() => act(o._id, 'approve')}>Approve</a><a className="r" onClick={() => act(o._id, 'reject')}>Reject</a></span> : <small className="muted">{o.school?.slug}</small>])} /></>;
}

const Toggle = ({ on, set }) => <button type="button" className={'tg ' + (on ? 'on' : '')} onClick={() => set(!on)} />;

function Gateway({ g, reload }) {
  const [f, setF] = useState({ enabled: g.enabled, sandbox: g.sandbox, values: {} });
  const save = async () => { try { await api('/billing/gateways/' + g.key, { method: 'PUT', body: f }); toast(g.label + ' আপডেট হয়েছে।'); reload(); } catch (x) { toast(x.message, 'err'); } };
  const setLive = async live => {
    setF(p => ({ ...p, sandbox: !live }));
    try { await api('/billing/gateways/' + g.key, { method: 'PUT', body: { enabled: f.enabled, sandbox: !live, values: {} } }); toast(g.label + ' আপডেট হয়েছে।'); }
    catch (x) { setF(p => ({ ...p, sandbox: live })); toast(x.message, 'err'); }
  };
  return <div className="card form"><div className="gh">{LOGOS[g.key] ? <span className="gl"><img src={LOGOS[g.key]} alt={g.label} /></span> : <b>{g.label}</b>}<span className="gs"><span className="chip">{f.enabled ? 'চালু' : 'বন্ধ'}</span><Toggle on={f.enabled} set={v => setF({ ...f, enabled: v })} /></span></div>
    <small className="muted">{g.desc}</small>
    <div className="row2"><span>{f.sandbox ? 'টেস্ট মোড' : 'লাইভ মোড'}</span><Toggle on={!f.sandbox} set={setLive} /></div>
    {g.fields.map(x => {
      const p = { placeholder: x.secret && x.saved ? 'Saved. Leave blank to keep it.' : '', defaultValue: x.value, onChange: e => setF({ ...f, values: { ...f.values, [x.name]: e.target.value } }) };
      return <label key={x.name}>{x.label}{x.multiline ? <textarea {...p} /> : <input type={x.secret ? 'password' : 'text'} {...p} />}</label>;
    })}
    <div><button className="btn" onClick={save}>সেভ</button></div></div>;
}

function Billing() {
  const [d, load] = useLoad('/billing'); const [sms, setSms] = useState(null); const [phone, setPhone] = useState('');
  useEffect(() => { if (d && !sms) setSms({ enabled: d.sms.enabled, apiKey: '' }); }, [d]);
  if (!d || !sms) return null;
  const saveSms = async () => { try { await api('/billing/sms', { method: 'PUT', body: sms }); toast('SMS gateway saved'); load(); } catch (x) { toast(x.message, 'err'); } };
  const test = async () => { try { toast((await api('/billing/sms/test', { method: 'POST', body: { phone } })).message || 'Test sent'); } catch (x) { toast(x.message, 'err'); } };
  return <><h1>পেমেন্ট ও এসএমএস</h1><p className="muted">স্কুল কেনার চেকআউটে যে গেটওয়ে চালু ও পূরণ করা থাকবে, শুধু সেগুলো দেখাবে। স্কুল অ্যাডমিনের নিজের গেটওয়ে আলাদা।</p>
    <div className="gws">{d.gateways.map(g => <Gateway key={g.key} g={g} reload={load} />)}</div>
    <div className="card form narrow"><div className="gh"><b>SMS gateway</b><Toggle on={sms.enabled} set={v => setSms({ ...sms, enabled: v })} /></div>
      <small className="muted">{d.sms.saved ? 'API key saved.' : 'No API key yet.'}</small>
      <input type="password" placeholder="SMS API key" value={sms.apiKey} onChange={e => setSms({ ...sms, apiKey: e.target.value })} />
      <div><button className="btn" onClick={saveSms}>সেভ</button></div>
      <div className="lr"><input placeholder="01XXXXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} /><button className="btn ghost" onClick={test}>Test</button></div>
    </div></>;
}

/* ───────────── SaaS site (only this section was redesigned) ───────────── */
const T = ({ v, on, rows, ph, ...r }) => rows
  ? <textarea rows={rows} placeholder={ph} value={v ?? ''} onChange={e => on(e.target.value)} {...r} />
  : <input placeholder={ph} value={v ?? ''} onChange={e => on(e.target.value)} {...r} />;

const SxCard = ({ title, sub, action, children }) => (
  <section className="sx-card">
    <div className="sx-h"><h2>{title}</h2>{action}</div>
    {sub && <p className="sx-sub">{sub}</p>}
    {children}
  </section>
);
const SxAdd = ({ on, children }) => <a className="sx-add" onClick={on}>{children}</a>;
const SxDel = ({ on, x }) => <a className={x ? 'sx-x' : 'sx-del'} onClick={on}>{x ? '×' : 'মুছুন'}</a>;
const SxPair = ({ children }) => <div className="sx-g2">{children}</div>;

function ImgPick({ label, value, onChange, max, hint, remove, onRemove, removeLabel, wide, removedText }) {
  const pick = e => {
    const file = e.target.files[0]; if (!file) return;
    if (file.size > max) { toast('ফাইল সর্বোচ্চ ' + (max / 1048576 >= 1 ? max / 1048576 + ' MB' : max / 1024 + ' KB') + ' হতে পারবে', 'err'); e.target.value = ''; return; }
    const r = new FileReader(); r.onload = () => onChange(r.result); r.readAsDataURL(file);
  };
  return <div className="sx-up"><label className="sx-lbl">{label}</label>
    <div className="sx-uprow">
      <div className={'sx-thumb' + (wide ? ' wide' : '')}>{remove && removedText ? <span style={{ fontSize: 11, lineHeight: 1.3, textAlign: 'center', padding: 4 }}>{removedText}</span> : value ? <img src={value} alt="" /> : <span>—</span>}</div>
      <input type="file" accept="image/png,image/jpeg,image/webp,image/x-icon,image/svg+xml" onChange={pick} />
    </div>
    <small className="sx-hint">{hint}</small>
    <label className="sx-rm"><input type="checkbox" checked={!!remove} onChange={e => onRemove(e.target.checked)} /> {removeLabel}</label>
  </div>;
}

const SX_DEFAULTS = {
  brand_name: 'স্কুল সফটওয়্যার', brand_tagline: 'School Management',
  login_label: 'লগইন', login_href: '/platform/login', register_label: 'রেজিস্ট্রেশন', register_href: '/checkout',
  nav: [['হোম', '/'], ['ফিচার', '/features'], ['মডিউল', '/#modules'], ['প্রাইসিং', '/pricing'], ['FAQ', '/#faq'], ['যোগাযোগ', '/saas/contact']].map(([label, href]) => ({ label, href })),
  hero_badge: 'সম্পূর্ণ স্কুল ম্যানেজমেন্ট সলিউশন', hero_title: 'এক সফটওয়্যারে স্কুলের সব কাজ',
  hero_text: 'ভর্তি, ক্লাস রুটিন, পরীক্ষা, ফি, হাজিরা, এসএমএস ও স্কুল ওয়েবসাইট — সব একসাথে।',
  hero_primary_label: 'ফ্রি ট্রায়াল শুরু করুন', hero_primary_href: '/checkout', hero_secondary_label: 'ডেমো দেখুন', hero_secondary_href: '/s/school1',
  features_eyebrow: 'কেন আমাদের সফটওয়্যার', features_title: 'স্কুল চালাতে যা লাগে, সব আছে',
  features: [['ভর্তি ব্যবস্থাপনা', 'অনলাইন আবেদন, ভর্তি ফি ও শিক্ষার্থী প্রোফাইল'], ['ফি কালেকশন', 'ইনভয়েস, বকেয়া, রসিদ ও অনলাইন পেমেন্ট'], ['হাজিরা', 'শিক্ষার্থী ও স্টাফ হাজিরা এক ড্যাশবোর্ডে'],
    ['পরীক্ষা ও ফল', 'রুটিন, নম্বর, মার্কশিট ও রেজাল্ট শিট'], ['এসএমএস নোটিশ', 'অভিভাবককে তাৎক্ষণিক বার্তা'], ['রিপোর্ট', 'দৈনিক, মাসিক আয়-ব্যয় ও একাডেমিক রিপোর্ট']].map(([title, text]) => ({ title, text })),
  modules_eyebrow: 'মডিউল', modules_title: 'প্রয়োজনীয় সব মডিউল এক জায়গায়',
  modules: ['শিক্ষার্থী', 'শিক্ষক', 'ক্লাস', 'সেকশন', 'বিষয়', 'রুটিন', 'পরীক্ষা', 'ফলাফল', 'ফি', 'লাইব্রেরি', 'হাজিরা', 'ওয়েবসাইট', 'এসএমএস', 'হোমওয়ার্ক', 'অ্যাডমিট কার্ড', 'সার্টিফিকেট'],
  steps_eyebrow: 'কীভাবে শুরু করবেন', steps_title: 'তিন ধাপে স্কুল অনলাইন',
  steps: [['০১', 'প্যাকেজ বেছে নিন', 'আপনার স্কুলের আকার অনুযায়ী প্ল্যান সিলেক্ট করুন।'], ['০২', 'রেজিস্ট্রেশন', 'স্কুলের নাম, ইমেইল ও পেমেন্ট দিয়ে অ্যাকাউন্ট খুলুন।'], ['০৩', 'প্যানেল চালু', 'অ্যাডমিন, ওয়েবসাইট ও শিক্ষার্থী পোর্টাল সাথে সাথে পাবেন।']].map(([num, title, text]) => ({ num, title, text })),
  demos_eyebrow: 'ওয়েবসাইট ডেমো', demos_title: 'চারটি ডিজাইন লাইভ দেখুন', demos_button_label: 'প্রিভিউ',
  demos: [['১', 'ক্যাম্পাস স্টাইল ফ্রন্টএন্ড।'], ['২', 'আলাদা হেডার, হিরো ও কার্ড লেআউট।'], ['৩', 'শিক্ষালয় ডিজাইন।'], ['৪', 'Elite Design — আলাদা মেনু ও স্লাইডার।']].map(([n, text], i) => ({ theme: String(i + 1), title: 'ডিজাইন ' + n, text, image: '', href: '/demo/' + (i + 1) })),
  pricing_eyebrow: 'প্রাইসিং', pricing_title: 'আপনার স্কুলের জন্য প্যাকেজ', pricing_page_title: 'প্যাকেজ ও মূল্য', buy_label: 'কিনুন',
  pricing_page_text: 'অনলাইন পেমেন্ট বা ম্যানুয়াল পেমেন্ট — নিশ্চিত হলে আপনার স্কুল তৈরি হবে।', pricing_empty_text: 'প্যাকেজ শীঘ্রই যোগ হবে।', pricing_all_label: 'সব প্যাকেজ দেখুন →',
  faq_eyebrow: 'FAQ', faq_title: 'সাধারণ প্রশ্ন',
  faqs: [['কত দ্রুত স্কুল চালু হয়?', 'পেমেন্ট নিশ্চিত হলে স্কুল অ্যাডমিন ও ওয়েবসাইট তৈরি হয়ে যায়।'], ['নিজের ডোমেইন ব্যবহার করা যাবে?', 'হ্যাঁ, Settings থেকে কাস্টম ডোমেইন যুক্ত ও ভেরিফাই করা যায়।'], ['ডেমো দেখা যাবে?', 'ডেমো স্কুল লিংক থেকে ওয়েবসাইট ও প্যানেল দেখে নিতে পারবেন।']].map(([q, a]) => ({ q, a })),
  cta_title: 'আজই আপনার স্কুল ডিজিটাল করুন', cta_text: 'রেজিস্ট্রেশন করলে অ্যাডমিন প্যানেল ও স্কুল ওয়েবসাইট পেয়ে যাবেন।', cta_label: 'রেজিস্ট্রেশন', cta_href: '/checkout',
  footer_about: 'ভর্তি, ফি, হাজিরা, পরীক্ষা, রুটিন ও ওয়েবসাইট — এক প্ল্যাটফর্মে।', footer_email: 'support@surokkhait.com', footer_phone: '০১৭০০-০০০২০০',
  footer_copyright: '© {year} স্কুল সফটওয়্যার · সর্বস্বত্ব সংরক্ষিত',
  footer_links: [['ফিচার', '/features'], ['মডিউল', '/#modules'], ['প্রাইসিং', '/pricing'], ['যোগাযোগ', '/saas/contact']].map(([label, href]) => ({ label, href })),
  footer_account: [['লগইন', '/platform/login'], ['রেজিস্ট্রেশন', '/checkout'], ['ডেমো স্কুল', '/s/school1']].map(([label, href]) => ({ label, href })),
  features_page_title: 'ফিচার',
  feature_page_items: [['আলাদা স্কুল', 'প্রতিটি ক্রয়ে আলাদা অ্যাডমিন, শিক্ষার্থী ও ওয়েবসাইট তৈরি হয়।'], ['ওয়েবসাইট থিম', 'স্কুল অ্যাডমিন Website মেনু থেকে থিম বদলাতে পারে।'], ['কাস্টম ডোমেইন', 'নিজের ডোমেইন CNAME দিয়ে যুক্ত ও ভেরিফাই করা যায়।'],
    ['শিক্ষার্থী পোর্টাল', 'অভিভাবক ও শিক্ষার্থী স্কুলের লিংকে লগইন করতে পারে।'], ['ফি ও পরীক্ষা', 'একাডেমিক, ফি, হাজিরা ও পরীক্ষা মডিউল প্রতিটি স্কুলে থাকে।']].map(([title, text]) => ({ title, text })),
  contact_title: 'যোগাযোগ', contact_body: 'ইমেইল পাঠান অথবা রেজিস্ট্রেশন করে স্কুল চালু করুন।',
};
// English fallbacks the old server sent (and may have been saved); show Bangla instead.
const OLD = { brand_name: 'School Software', login_label: 'Login', login_href: '/login', register_label: 'Register', hero_title: 'Everything your school needs in one place' };
const isOldEnglish = (k, v) => (k in OLD && v === OLD[k])
  || (k === 'nav' && v?.length === 2 && v[0].label === 'Home' && v[1].label === 'Pricing')
  || (k === 'demos' && v?.every((x, i) => x.title === 'Design ' + (i + 1) && x.text === 'School website theme ' + (i + 1)));
// Fill any field the server left empty with the Bengali default, so the page never shows blank inputs.
const withDefaults = c => Object.fromEntries(Object.entries(SX_DEFAULTS).map(([k, dv]) => {
  const v = isOldEnglish(k, c?.[k]) ? '' : c?.[k];
  return [k, v == null || v === '' || (Array.isArray(dv) && (!Array.isArray(v) || !v.length)) ? dv : v];
}).concat(Object.entries(c || {}).filter(([k]) => !(k in SX_DEFAULTS))));

const PH = { label: 'লেবেল', href: 'লিংক', title: 'শিরোনাম', text: 'বর্ণনা', num: 'নম্বর', theme: 'থিম', image: 'ছবি URL' };
function SaasSite() {
  const [d] = useLoad('/frontend'); const [c, setC] = useState(null);
  useEffect(() => { if (d) setC(withDefaults(d.content)); }, [d]);
  if (!c) return null;
  const set = (k, v) => setC(p => ({ ...p, [k]: v }));
  const f = k => ({ v: c[k], on: v => set(k, v), ph: typeof SX_DEFAULTS[k] === 'string' ? SX_DEFAULTS[k] : undefined });
  const rowSet = (k, i, field, v) => set(k, c[k].map((r, j) => j !== i ? r : field ? { ...r, [field]: v } : v));
  const rowDel = (k, i) => set(k, c[k].filter((_, j) => j !== i));
  const rowAdd = (k, fields) => set(k, [...(c[k] || []), fields ? Object.fromEntries(fields.map(x => [x, ''])) : '']);
  const save = async () => { try { await api('/frontend', { method: 'PUT', body: c }); toast('SaaS frontend saved.'); } catch (x) { toast(x.message, 'err'); } };

  // A plain function, not a component, so inputs keep focus while typing
  const rep = (k, fields, cols, stack = true) => (c[k] || []).map((r, i) =>
    <div className={'sx-rep' + (stack ? ' stack' : '')} style={{ gridTemplateColumns: cols + ' auto' }} key={k + i}>
      {fields.map(x => <T key={x} ph={PH[x]} v={r[x]} on={v => rowSet(k, i, x, v)} />)}
      <SxDel on={() => rowDel(k, i)} />
    </div>);
  const add = (k, fields, label) => <SxAdd on={() => rowAdd(k, fields)}>{label}</SxAdd>;

  return <div className="sx sx2">
    <div className="sx-top">
      <div><h1>SaaS frontend</h1><p className="sx-sub">হোম, মেনু, ফিচার, মডিউল, FAQ, ফুটার – সব এখান থেকে। প্যাকেজের দাম Packages থেকে।</p></div>
      <div className="sx-btns"><a className="sx-btn out" href="https://school.surokkhait.com/" target="_blank" rel="noreferrer">সাইট দেখুন</a><button className="sx-btn" onClick={save}>সেভ</button></div>
    </div>

    <SxCard title="ব্র্যান্ড">
      <SxPair>
        <label>নাম<T {...f('brand_name')} /></label>
        <label>ট্যাগলাইন<T {...f('brand_tagline')} /></label>
      </SxPair>
      <ImgPick label="লোগো" value={c.brand_logo || logo} onChange={v => setC(p => ({ ...p, brand_logo: v, remove_logo: false }))} max={2 * 1048576}
        hint="PNG, JPG বা WebP — সর্বোচ্চ ২ MB। সাইডবার, হেডার ও ফুটারে বসবে।" remove={c.remove_logo} onRemove={v => set('remove_logo', v)} removeLabel="লোগো সরিয়ে ডিফল্ট আইকন রাখুন" removedText="লোগো নেই" />
      <ImgPick label="ফ্যাভআইকন" value={c.brand_favicon || logo} onChange={v => setC(p => ({ ...p, brand_favicon: v, remove_favicon: false }))} max={512 * 1024}
        hint="ব্রাউজার ট্যাবের ছোট আইকন। PNG, JPG, WebP বা ICO — সর্বোচ্চ ৫১২ KB।" remove={c.remove_favicon} onRemove={v => set('remove_favicon', v)} removeLabel="ফ্যাভআইকন সরিয়ে দিন" removedText="ফ্যাভআইকন নেই" />
      <SxPair>
        <label>লগইন লেবেল<T {...f('login_label')} /></label>
        <label>লগইন লিংক<T {...f('login_href')} /></label>
        <label>রেজিস্ট্রেশন লেবেল<T {...f('register_label')} /></label>
        <label>রেজিস্ট্রেশন লিংক<T {...f('register_href')} /></label>
      </SxPair>
    </SxCard>

    <SxCard title="মেনু" action={add('nav', ['label', 'href'], '+ যোগ')}>
      {rep('nav', ['label', 'href'], '1fr 1fr', false)}
    </SxCard>

    <SxCard title="হিরো">
      <T {...f('hero_badge')} />
      <T {...f('hero_title')} />
      <T rows={3} {...f('hero_text')} />
      <SxPair>
        <T {...f('hero_primary_label')} /><T {...f('hero_primary_href')} />
        <T {...f('hero_secondary_label')} /><T {...f('hero_secondary_href')} />
      </SxPair>
      <ImgPick wide label="হিরো ছবি" value={c.hero_image || heroImg} onChange={v => setC(p => ({ ...p, hero_image: v, reset_hero_image: false }))} max={4 * 1048576}
        hint="হোমপেজের ডান পাশের ছবি। PNG, JPG বা WebP — সর্বোচ্চ ৪ MB।" remove={c.reset_hero_image} onRemove={v => set('reset_hero_image', v)} removeLabel="ডিফল্ট স্কুল ছবিতে ফিরে যান" removedText="ডিফল্ট ছবি" />
    </SxCard>

    <SxCard title="ফিচার (হোম)">
      <SxPair><T {...f('features_eyebrow')} /><T {...f('features_title')} /></SxPair>
      {add('features', ['title', 'text'], '+ ফিচার')}
      {rep('features', ['title', 'text'], '1fr 2fr')}
    </SxCard>

    <SxCard title="মডিউল">
      <SxPair><T {...f('modules_eyebrow')} /><T {...f('modules_title')} /></SxPair>
      {add('modules', null, '+ মডিউল')}
      <div className="sx-chips">{(c.modules || []).map((m, i) =>
        <div className="sx-chip" key={i}><T ph="মডিউলের নাম" v={m} on={v => rowSet('modules', i, null, v)} /><SxDel x on={() => rowDel('modules', i)} /></div>)}</div>
    </SxCard>

    <SxCard title="ধাপ">
      <SxPair><T {...f('steps_eyebrow')} /><T {...f('steps_title')} /></SxPair>
      {add('steps', ['num', 'title', 'text'], '+ ধাপ')}
      {rep('steps', ['num', 'title', 'text'], '80px 1fr 2fr')}
    </SxCard>

    <SxCard title="ওয়েবসাইট ডেমো" sub="হোমপেজে চারটি ডিজাইনের লাইভ প্রিভিউ। লিংক সাধারণত /demo/1 … /demo/4।">
      <SxPair><T {...f('demos_eyebrow')} /><T {...f('demos_title')} /><T {...f('demos_button_label')} /></SxPair>
      {add('demos', ['theme', 'title', 'text', 'image', 'href'], '+ ডেমো')}
      {rep('demos', ['theme', 'title', 'text', 'image', 'href'], '70px repeat(4, minmax(0, 1fr))')}
    </SxCard>

    <SxCard title="প্রাইসিং টেক্সট" sub="দাম ও প্ল্যান Packages মেনু থেকে।">
      <SxPair><T {...f('pricing_eyebrow')} /><T {...f('pricing_title')} /><T {...f('pricing_page_title')} /><T {...f('buy_label')} /></SxPair>
      <T {...f('pricing_page_text')} />
      <SxPair><T {...f('pricing_empty_text')} /><T {...f('pricing_all_label')} /></SxPair>
    </SxCard>

    <SxCard title="FAQ">
      <SxPair><T {...f('faq_eyebrow')} /><T {...f('faq_title')} /></SxPair>
      {add('faqs', ['q', 'a'], '+ প্রশ্ন')}
      {(c.faqs || []).map((r, i) => <div className="sx-qa" key={i}>
        <div className="sx-rep" style={{ gridTemplateColumns: '1fr auto' }}><T ph="প্রশ্ন" v={r.q} on={v => rowSet('faqs', i, 'q', v)} /><SxDel on={() => rowDel('faqs', i)} /></div>
        <T rows={2} ph="উত্তর" v={r.a} on={v => rowSet('faqs', i, 'a', v)} />
      </div>)}
    </SxCard>

    <SxCard title="কল টু অ্যাকশন">
      <T {...f('cta_title')} />
      <T rows={2} {...f('cta_text')} />
      <SxPair><T {...f('cta_label')} /><T {...f('cta_href')} /></SxPair>
    </SxCard>

    <SxCard title="ফুটার">
      <T rows={2} {...f('footer_about')} />
      <SxPair><T {...f('footer_email')} /><T {...f('footer_phone')} /></SxPair>
      <T {...f('footer_copyright')} />
      <div className="sx-sub2"><b>ফুটার লিংক</b>{add('footer_links', ['label', 'href'], '+ যোগ')}</div>
      {rep('footer_links', ['label', 'href'], '1fr 1fr', false)}
      <div className="sx-sub2"><b>অ্যাকাউন্ট লিংক</b>{add('footer_account', ['label', 'href'], '+ যোগ')}</div>
      {rep('footer_account', ['label', 'href'], '1fr 1fr', false)}
    </SxCard>

    <SxCard title="ফিচার পেজ">
      <T {...f('features_page_title')} />
      {add('feature_page_items', ['title', 'text'], '+ আইটেম')}
      {rep('feature_page_items', ['title', 'text'], '1fr 2fr')}
    </SxCard>

    <SxCard title="যোগাযোগ পেজ">
      <T {...f('contact_title')} />
      <T rows={3} {...f('contact_body')} />
    </SxCard>

    <button className="sx-btn" onClick={save}>সেভ করুন</button>
  </div>;
}

// ==== DEMO CARDS: change the 4 preview links here ====
const DEMO_CARDS = [
  { theme: '1', title: 'Design 1', text: 'School website theme 1', image: design1, href: 'https://school.surokkhait.com/s/school1?preview=1' },
  { theme: '2', title: 'Design 2', text: 'School website theme 2', image: design2, href: 'https://school.surokkhait.com/s/school1?preview=2' },
  { theme: '3', title: 'Design 3', text: 'School website theme 3', image: design3, href: 'https://school.surokkhait.com/s/school1?preview=3' },
  { theme: '4', title: 'Design 4', text: 'School website theme 4', image: design4, href: 'https://school.surokkhait.com/s/school1?preview=4' },
];

const DEMO_TEXT = [['ডিজাইন ১', 'বর্তমান ক্যাম্পাস ফ্রন্টএন্ড।'], ['ডিজাইন ২', 'আলাদা হেডার, হিরো ও কার্ড লেআউট।'], ['ডিজাইন ৩', 'শিক্ষালয় ডিজাইন।'], ['ডিজাইন ৪', 'Elite Design — আলাদা মেনু ও স্লাইডার।']];
function Demos() {
  const [d] = useLoad('/frontend'); const server = d?.content.demos || [];
  // saved text wins, except the old English placeholders; image and link always come from DEMO_CARDS
  const list = DEMO_CARDS.map((c, i) => {
    const x = server[i] || {};
    return { ...c, title: x.title && x.title !== 'Design ' + (i + 1) ? x.title : DEMO_TEXT[i][0], text: x.text && x.text !== 'School website theme ' + (i + 1) ? x.text : DEMO_TEXT[i][1] };
  });
  return <><h1>ফ্রন্টএন্ড ডেমো</h1><p className="muted">স্থায়ী পাবলিক লিংক — যে কেউ খুলতে পারবে। লাইভ থিম সেভ হয় না। ডেমো স্কুল: Main School (school1)</p>
    <div className="demos">{list.map(x => <div className="card demo" key={x.theme}>
      <img src={x.image} alt={x.title} />
      <div className="demo-info"><div><b>{x.title}</b><span>{x.text}</span><code>/demo/{x.theme}</code></div>
        <a className="btn" href={x.href} target="_blank" rel="noreferrer">প্রিভিউ</a></div></div>)}</div></>;
}

function DemoSite() {
  const { n } = useParams();
  return <div className={'site t' + n}><header><b>Main School</b><span>Home · About · Notice · Contact</span></header><section><h1>Welcome to Main School</h1><p>Demo school website, design {n}.</p></section></div>;
}

export default function App() {
  return <BrowserRouter><PageTitle /><Toasts /><Routes><Route path="/login" element={<Login />} /><Route path="/demo/:n" element={<DemoSite />} />
    {[['/', Dashboard], ['/schools', Schools], ['/packages', Packages], ['/orders', Orders], ['/billing', Billing], ['/saas', SaasSite], ['/demos', Demos]].map(([p, C]) => <Route key={p} path={p} element={<Layout><C /></Layout>} />)}
  </Routes></BrowserRouter>;
}