import { useMemo, useState } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Download, Plus, Search, Trash2, Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';
import useCRMStore from '../store/useCRMStore';
import { stageById, priorityById, PAYMENT_STATUS } from '../lib/constants';
import { fmtMoney, relDay, toCSV, download, todayStr, cx } from '../lib/utils';
import { ask } from '../lib/confirm';
import { weighted, isStale, daysInStage } from '../lib/insights';
import { Badge, Dot, MemberAvatar, Segmented, Empty, Checkbox } from '../components/ui';

const STATUS = [
  { value: 'open', label: 'Open' }, { value: 'won', label: 'Won' }, { value: 'lost', label: 'Lost' }, { value: 'all', label: 'All' },
];

export default function Deals() {
  const { deals, clients, team, settings, openDeal, openDealForm, deleteDeal, updateDeal } = useCRMStore();
  const [status, setStatus] = useState('open');
  const [q, setQ] = useState('');
  const [owner, setOwner] = useState('');
  const [sort, setSort] = useState({ key: 'value', dir: -1 });
  const [sel, setSel] = useState(new Set());
  const cur = settings.currency;
  const cName = (id) => clients.find((c) => c.id === id)?.name || '';
  const today = todayStr();

  const rows = useMemo(() => {
    const needle = q.toLowerCase();
    const list = deals.filter((d) => (status === 'all' || d.status === status)
      && (!owner || d.owner === owner)
      && (!needle || `${d.title} ${cName(d.clientId)} ${d.serviceType} ${(d.tags || []).join(' ')}`.toLowerCase().includes(needle)));
    const val = (d) => ({
      title: d.title.toLowerCase(), client: cName(d.clientId).toLowerCase(), value: d.value, weighted: weighted(d),
      stage: d.status === 'won' ? 9 : d.status === 'lost' ? 10 : ['lead', 'discovery', 'proposal', 'negotiation'].indexOf(d.stage),
      close: d.expectedClose || '9999', follow: d.followUpDate || '9999', owner: team.find((m) => m.id === d.owner)?.name || '',
    })[sort.key];
    return list.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * sort.dir);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deals, clients, team, status, owner, q, sort]);

  const total = rows.reduce((s, d) => s + d.value, 0);
  const allSel = rows.length > 0 && rows.every((r) => sel.has(r.id));
  const toggle = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const Th = ({ k, children, className }) => (
    <th className={cx('sortable', className)} onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? -s.dir : -1 }))}>
      <span className="row" style={{ gap: 4 }}>{children}{sort.key === k ? (sort.dir > 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : <ArrowUpDown size={12} style={{ opacity: 0.3 }} />}</span>
    </th>
  );

  const exportCsv = () => {
    const data = (sel.size ? rows.filter((r) => sel.has(r.id)) : rows).map((d) => ({
      Deal: d.title, Client: cName(d.clientId), Value: d.value, Status: d.status, Stage: stageById(d.stage)?.title,
      'Project stage': d.status === 'won' ? stageById(d.projectStage)?.title : '', Owner: team.find((m) => m.id === d.owner)?.name,
      Priority: d.priority, Service: d.serviceType, Source: d.source, 'Expected close': d.expectedClose || '',
      'Follow-up': d.followUpDate || '', 'Lost reason': d.lostReason || '', Payment: d.paymentStatus, Tags: (d.tags || []).join('; '),
    }));
    download(`deals-${today}.csv`, toCSV(data), 'text/csv');
    toast.success(`Exported ${data.length} deals`);
  };

  const bulkDelete = () => {
    ask(`Delete ${sel.size} deal(s) and their tasks? This can't be undone.`, () => {
      sel.forEach((id) => deleteDeal(id));
      toast.success(`Deleted ${sel.size} deals`);
      setSel(new Set());
    });
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Deals</h1>
          <p className="page-sub">{rows.length} deals · {fmtMoney(total, { currency: cur })}</p>
        </div>
        <div className="row wrap">
          <button className="btn btn-ghost" onClick={exportCsv}><Download size={14} /> Export CSV</button>
          <button className="btn btn-primary" onClick={() => openDealForm()}><Plus size={15} /> New deal</button>
        </div>
      </div>

      <div className="row-between wrap" style={{ marginBottom: 12 }}>
        <Segmented value={status} onChange={(v) => { setStatus(v); setSel(new Set()); }} options={STATUS} />
        <div className="row wrap">
          <div style={{ position: 'relative' }}>
            <Search size={14} className="muted" style={{ position: 'absolute', left: 10, top: 11 }} />
            <input className="input" style={{ width: 220, paddingLeft: 30 }} placeholder="Search deals…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="select" style={{ width: 160 }} value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="">All owners</option>
            {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
      </div>

      {sel.size > 0 && (
        <div className="card row wrap" style={{ padding: '8px 12px', marginBottom: 10, background: 'var(--accent-soft)', borderColor: 'var(--accent)' }}>
          <b className="small">{sel.size} selected</b>
          <select className="select" style={{ width: 170, height: 30 }} value="" onChange={(e) => { sel.forEach((id) => updateDeal(id, { owner: e.target.value })); toast.success('Owner updated'); }}>
            <option value="" disabled>Reassign to…</option>
            {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <button className="btn btn-sm btn-ghost" onClick={exportCsv}><Download size={13} /> Export</button>
          <button className="btn btn-sm btn-danger" onClick={bulkDelete}><Trash2 size={13} /> Delete</button>
          <button className="link" style={{ marginLeft: 'auto' }} onClick={() => setSel(new Set())}>Clear</button>
        </div>
      )}

      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th style={{ width: 36 }}><Checkbox checked={allSel} onChange={() => setSel(allSel ? new Set() : new Set(rows.map((r) => r.id)))} label="Select all" /></th>
              <Th k="title">Deal</Th>
              <Th k="client" className="hide-mobile">Client</Th>
              <Th k="stage">Stage</Th>
              <Th k="value">Value</Th>
              <Th k="weighted" className="hide-mobile">Weighted</Th>
              <Th k="close" className="hide-mobile">Close date</Th>
              <Th k="follow" className="hide-mobile">Follow-up</Th>
              <Th k="owner">Owner</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => {
              const st = stageById(d.status === 'won' ? 'won' : d.status === 'lost' ? 'lost' : d.stage);
              const pr = priorityById(d.priority);
              const pay = PAYMENT_STATUS.find((p) => p.id === d.paymentStatus);
              return (
                <tr key={d.id} className={sel.has(d.id) ? 'sel' : ''} onClick={() => openDeal(d.id)}>
                  <td onClick={(e) => e.stopPropagation()}><Checkbox checked={sel.has(d.id)} onChange={() => toggle(d.id)} label={`Select ${d.title}`} /></td>
                  <td>
                    <div className="row"><Dot color={pr.color} size={6} /><span className="bold">{d.title}</span>
                      {isStale(d, settings.rottingDays) && <Badge color="#ef4444">{daysInStage(d)}d idle</Badge>}
                    </div>
                    <div className="tiny muted">{d.serviceType}</div>
                  </td>
                  <td className="hide-mobile">{cName(d.clientId)}</td>
                  <td>
                    <Badge color={st.color}>{st.title}</Badge>
                    {d.status === 'won' && pay && <div className="tiny muted" style={{ marginTop: 3 }}>{stageById(d.projectStage)?.title} · {pay.label}</div>}
                    {d.status === 'lost' && <div className="tiny muted" style={{ marginTop: 3 }}>{d.lostReason}</div>}
                  </td>
                  <td className="bold">{fmtMoney(d.value, { currency: cur })}</td>
                  <td className="hide-mobile muted">{d.status === 'open' ? fmtMoney(weighted(d), { currency: cur, compact: true }) : '—'}</td>
                  <td className="hide-mobile">{d.expectedClose ? relDay(d.expectedClose) : '—'}</td>
                  <td className={cx('hide-mobile', d.status === 'open' && d.followUpDate && d.followUpDate < today && 'down')}>{d.status === 'open' && d.followUpDate ? relDay(d.followUpDate) : '—'}</td>
                  <td><MemberAvatar id={d.owner} size={24} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <Empty icon={Briefcase} title="No deals match">Try a different filter or create a new deal.</Empty>}
      </div>
    </div>
  );
}
