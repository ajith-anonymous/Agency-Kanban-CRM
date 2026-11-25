import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, Mail, Phone, Globe, Pencil, Trash2, Users, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import useCRMStore from '../store/useCRMStore';
import { stageById } from '../lib/constants';
import { fmtMoney, timeAgo } from '../lib/utils';
import { ask } from '../lib/confirm';
import { Modal, Badge, Empty, Avatar } from '../components/ui';

function ClientForm({ initial, onClose }) {
  const { addClient, updateClient } = useCRMStore();
  const [f, setF] = useState({ name: '', industry: '', website: '', ...initial, contact: { name: '', email: '', phone: '', ...initial?.contact } });
  const [err, setErr] = useState('');
  const save = (e) => {
    e.preventDefault();
    if (!f.name.trim()) return setErr('Company name is required');
    if (initial?.id) updateClient(initial.id, f); else addClient(f);
    toast.success(initial?.id ? 'Client updated' : 'Client added');
    onClose();
  };
  const c = (k) => (e) => setF({ ...f, contact: { ...f.contact, [k]: e.target.value } });
  return (
    <Modal title={initial?.id ? 'Edit client' : 'New client'} onClose={onClose}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="client-form">Save</button></>}>
      <form id="client-form" className="modal-body" onSubmit={save}>
        <div className="field"><label>Company *</label><input className="input" autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div className="grid-2">
          <div className="field"><label>Industry</label><input className="input" value={f.industry} onChange={(e) => setF({ ...f, industry: e.target.value })} /></div>
          <div className="field"><label>Website</label><input className="input" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} placeholder="example.com" /></div>
          <div className="field"><label>Contact person</label><input className="input" value={f.contact.name} onChange={c('name')} /></div>
          <div className="field"><label>Email</label><input className="input" type="email" value={f.contact.email} onChange={c('email')} /></div>
          <div className="field"><label>Phone</label><input className="input" value={f.contact.phone} onChange={c('phone')} /></div>
        </div>
        {err && <span className="small down">{err}</span>}
      </form>
    </Modal>
  );
}

export default function Clients() {
  const { clients, deals, settings, openDeal, openDealForm, deleteClient } = useCRMStore();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const selId = params.get('c');
  const cur = settings.currency;

  const rows = useMemo(() => clients.map((c) => {
    const ds = deals.filter((d) => d.clientId === c.id);
    const lastAct = ds.flatMap((d) => d.activities || []).map((a) => a.timestamp).sort().pop();
    return {
      ...c, deals: ds,
      lifetime: ds.filter((d) => d.status === 'won').reduce((s, d) => s + d.value, 0),
      open: ds.filter((d) => d.status === 'open').reduce((s, d) => s + d.value, 0),
      lastAct,
    };
  }).filter((c) => !q || `${c.name} ${c.contact?.name} ${c.industry}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.lifetime + b.open - (a.lifetime + a.open)), [clients, deals, q]);

  const sel = rows.find((r) => r.id === selId) || null;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Clients</h1>
          <p className="page-sub">{clients.length} companies · lifetime revenue {fmtMoney(rows.reduce((s, r) => s + r.lifetime, 0), { currency: cur, compact: true })}</p>
        </div>
        <div className="row">
          <div style={{ position: 'relative' }}>
            <Search size={14} className="muted" style={{ position: 'absolute', left: 10, top: 11 }} />
            <input className="input" style={{ width: 220, paddingLeft: 30 }} placeholder="Search clients…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={() => setForm({})}><Plus size={15} /> Client</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: sel ? 'minmax(0,1fr) minmax(300px, 400px)' : '1fr', gap: 16, alignItems: 'start' }} className="clients-grid">
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Company</th><th className="hide-mobile">Contact</th><th>Lifetime value</th><th className="hide-mobile">Open pipeline</th><th className="hide-mobile">Deals</th><th className="hide-mobile">Last activity</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className={c.id === selId ? 'sel' : ''} onClick={() => setParams(c.id === selId ? {} : { c: c.id })}>
                  <td><div className="row"><Avatar name={c.name} size={28} member={{ name: c.name, color: '#334155' }} /><div><div className="bold">{c.name}</div><div className="tiny muted">{c.industry}</div></div></div></td>
                  <td className="hide-mobile">{c.contact?.name}<div className="tiny muted">{c.contact?.email}</div></td>
                  <td className="bold">{fmtMoney(c.lifetime, { currency: cur, compact: true })}</td>
                  <td className="hide-mobile">{c.open ? fmtMoney(c.open, { currency: cur, compact: true }) : '—'}</td>
                  <td className="hide-mobile">{c.deals.length}</td>
                  <td className="hide-mobile muted small">{c.lastAct ? timeAgo(c.lastAct) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <Empty icon={Users} title="No clients yet">Clients are created automatically when you add a deal, or add one here.</Empty>}
        </div>

        {sel && (
          <div className="card" style={{ position: 'sticky', top: 0 }}>
            <div className="card-pad" style={{ borderBottom: '1px solid var(--border)' }}>
              <div className="row-between">
                <div className="row"><Building2 size={18} className="muted" /><span className="bold" style={{ fontSize: 16 }}>{sel.name}</span></div>
                <div className="row" style={{ gap: 2 }}>
                  <button className="icon-btn sm" onClick={() => setForm(sel)} aria-label="Edit client"><Pencil size={14} /></button>
                  <button className="icon-btn sm" aria-label="Delete client" onClick={() => {
                    ask(`Delete ${sel.name}? Its deals are kept but unlinked.`, () => { deleteClient(sel.id); setParams({}); toast('Client deleted'); });
                  }}><Trash2 size={14} /></button>
                </div>
              </div>
              <div className="stack small text-2" style={{ gap: 5, marginTop: 10 }}>
                {sel.contact?.name && <div className="bold" style={{ color: 'var(--text)' }}>{sel.contact.name}</div>}
                {sel.contact?.email && <a className="row" href={`mailto:${sel.contact.email}`}><Mail size={13} /> {sel.contact.email}</a>}
                {sel.contact?.phone && <a className="row" href={`tel:${sel.contact.phone.replace(/\s/g, '')}`}><Phone size={13} /> {sel.contact.phone}</a>}
                {sel.website && <a className="row" href={`https://${sel.website.replace(/^https?:\/\//, '')}`} target="_blank" rel="noreferrer"><Globe size={13} /> {sel.website}</a>}
              </div>
              <div className="grid-2" style={{ marginTop: 14 }}>
                <div><div className="tiny muted">Lifetime value</div><div className="bold" style={{ fontSize: 18 }}>{fmtMoney(sel.lifetime, { currency: cur, compact: true })}</div></div>
                <div><div className="tiny muted">Open pipeline</div><div className="bold" style={{ fontSize: 18 }}>{fmtMoney(sel.open, { currency: cur, compact: true })}</div></div>
              </div>
            </div>
            <div className="card-head"><span className="card-title">Deals ({sel.deals.length})</span><button className="link" onClick={() => openDealForm({ clientId: sel.id })}><Plus size={13} /> New deal</button></div>
            {sel.deals.map((d) => {
              const st = stageById(d.status === 'open' ? d.stage : d.status);
              return (
                <div key={d.id} className="list-item" onClick={() => openDeal(d.id)}>
                  <div className="grow"><div className="bold ellipsis">{d.title}</div><div className="tiny muted">{d.serviceType}</div></div>
                  <Badge color={st.color}>{st.title}</Badge>
                  <span className="small bold">{fmtMoney(d.value, { currency: cur, compact: true })}</span>
                </div>
              );
            })}
            {!sel.deals.length && <Empty>No deals with this client yet.</Empty>}
          </div>
        )}
      </div>
      {form && <ClientForm initial={form} onClose={() => setForm(null)} />}
    </div>
  );
}
