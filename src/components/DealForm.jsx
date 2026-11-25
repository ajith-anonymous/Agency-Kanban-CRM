import { useState } from 'react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { Modal } from './ui';
import useCRMStore from '../store/useCRMStore';
import { SALES_STAGES, SERVICE_TYPES, PRIORITIES, SOURCES, PAYMENT_STATUS } from '../lib/constants';

const NEW = '__new__';

export default function DealForm() {
  const form = useCRMStore((s) => s.dealForm);
  const close = useCRMStore((s) => s.closeDealForm);
  const { clients, team, settings, addDeal, updateDeal, addClient, openDeal } = useCRMStore();
  const init = form?.initial || {};
  const editing = Boolean(init.id);

  const [f, setF] = useState(() => ({
    title: '', value: '', stage: 'lead', owner: settings.userId,
    priority: 'medium', serviceType: SERVICE_TYPES[0], source: SOURCES[0], expectedClose: '',
    followUpDate: '', dueDate: '', notes: '', paymentStatus: 'pending', probability: '',
    ...init,
    tags: (init.tags || []).join(', '),
    clientId: init.clientId ?? (clients[0]?.id || NEW),
  }));
  const [nc, setNc] = useState({ name: '', contactName: '', email: '', phone: '' });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.title.trim()) errs.title = 'Give the deal a name';
    if (f.clientId === NEW && !nc.name.trim()) errs.client = 'Client name is required';
    if (f.value !== '' && (isNaN(+f.value) || +f.value < 0)) errs.value = 'Enter a valid amount';
    if (f.probability !== '' && f.probability != null && (+f.probability < 0 || +f.probability > 100)) errs.probability = '0–100';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    let clientId = f.clientId;
    if (clientId === NEW) {
      clientId = addClient({ name: nc.name.trim(), contact: { name: nc.contactName, email: nc.email, phone: nc.phone } });
    }
    const data = {
      ...f,
      clientId,
      title: f.title.trim(),
      value: Number(f.value) || 0,
      probability: f.probability === '' || f.probability == null ? undefined : Number(f.probability),
      tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean),
      followUpDate: f.followUpDate || null,
      expectedClose: f.expectedClose || null,
      dueDate: f.dueDate || null,
    };
    if (editing) {
      // stage changes go through the board so the activity log stays correct
      const { stage: _s, ...rest } = data;
      updateDeal(init.id, rest);
      toast.success('Deal updated');
    } else {
      const id = addDeal(data);
      if (data.stage === 'won') confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
      toast.success('Deal created', { icon: '✨' });
      openDeal(id);
    }
    close();
  };

  return (
    <Modal
      title={editing ? 'Edit deal' : 'New deal'}
      onClose={close}
      width={620}
      footer={<>
        <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
        <button type="submit" form="deal-form" className="btn btn-primary">{editing ? 'Save changes' : 'Create deal'}</button>
      </>}
    >
      <form id="deal-form" className="modal-body" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="df-title">Deal name *</label>
          <input id="df-title" className="input" autoFocus value={f.title} onChange={set('title')} placeholder="e.g. Website redesign" />
          {errors.title && <span className="tiny down">{errors.title}</span>}
        </div>

        <div className="field">
          <label htmlFor="df-client">Client</label>
          <select id="df-client" className="select" value={f.clientId || ''} onChange={set('clientId')}>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            <option value={NEW}>+ New client…</option>
          </select>
          {errors.client && <span className="tiny down">{errors.client}</span>}
        </div>
        {f.clientId === NEW && (
          <div className="card card-pad stack" style={{ background: 'var(--surface-2)' }}>
            <div className="grid-2">
              <div className="field"><label>Company *</label><input className="input" value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} /></div>
              <div className="field"><label>Contact person</label><input className="input" value={nc.contactName} onChange={(e) => setNc({ ...nc, contactName: e.target.value })} /></div>
              <div className="field"><label>Email</label><input className="input" type="email" value={nc.email} onChange={(e) => setNc({ ...nc, email: e.target.value })} /></div>
              <div className="field"><label>Phone</label><input className="input" value={nc.phone} onChange={(e) => setNc({ ...nc, phone: e.target.value })} /></div>
            </div>
          </div>
        )}

        <div className="grid-3">
          <div className="field">
            <label htmlFor="df-value">Value ({settings.currency})</label>
            <input id="df-value" className="input" inputMode="numeric" value={f.value} onChange={set('value')} placeholder="0" />
            {errors.value && <span className="tiny down">{errors.value}</span>}
          </div>
          {!editing ? (
            <div className="field">
              <label>Stage</label>
              <select className="select" value={f.stage} onChange={set('stage')}>
                {SALES_STAGES.filter((s) => s.id !== 'lost').map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </div>
          ) : (
            <div className="field">
              <label>Payment</label>
              <select className="select" value={f.paymentStatus} onChange={set('paymentStatus')}>
                {PAYMENT_STATUS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </div>
          )}
          <div className="field">
            <label title="Leave blank to use the stage default">Win probability %</label>
            <input className="input" inputMode="numeric" value={f.probability ?? ''} onChange={set('probability')} placeholder="Stage default" />
            {errors.probability && <span className="tiny down">{errors.probability}</span>}
          </div>
        </div>

        <div className="grid-3">
          <div className="field">
            <label>Owner</label>
            <select className="select" value={f.owner} onChange={set('owner')}>
              {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Priority</label>
            <select className="select" value={f.priority} onChange={set('priority')}>
              {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Service</label>
            <select className="select" value={f.serviceType} onChange={set('serviceType')}>
              {SERVICE_TYPES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div className="grid-3">
          <div className="field"><label>Expected close</label><input type="date" className="input" value={f.expectedClose || ''} onChange={set('expectedClose')} /></div>
          <div className="field"><label>Next follow-up</label><input type="date" className="input" value={f.followUpDate || ''} onChange={set('followUpDate')} /></div>
          <div className="field"><label>Delivery deadline</label><input type="date" className="input" value={f.dueDate || ''} onChange={set('dueDate')} /></div>
        </div>

        <div className="grid-2">
          <div className="field">
            <label>Lead source</label>
            <select className="select" value={f.source} onChange={set('source')}>
              {SOURCES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="field"><label>Tags</label><input className="input" value={f.tags} onChange={set('tags')} placeholder="startup, retainer" /></div>
        </div>

        <div className="field"><label>Notes</label><textarea className="textarea" value={f.notes} onChange={set('notes')} placeholder="Scope, budget signals, decision makers…" /></div>
      </form>
    </Modal>
  );
}
