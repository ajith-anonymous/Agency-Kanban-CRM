import { useMemo, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Briefcase, Building2, CalendarPlus, Plus, LayoutDashboard, KanbanSquare, List, Calendar, CheckSquare, BarChart3, Users, Settings, Sun, CheckCircle2 } from 'lucide-react';
import useCRMStore from '../store/useCRMStore';
import { fmtMoney } from '../lib/utils';
import { stageById } from '../lib/constants';

export default function CommandPalette() {
  const open = useCRMStore((s) => s.paletteOpen);
  if (!open) return null;
  return <PaletteInner />;
}

function PaletteInner() {
  const nav = useNavigate();
  const { deals, clients, tasks, settings, setPalette, openDeal, openDealForm, openEventForm, theme, setTheme } = useCRMStore();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const listRef = useRef(null);
  const close = () => setPalette(false);

  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const match = (...xs) => !needle || xs.some((x) => (x || '').toLowerCase().includes(needle));
    const clientName = (id) => clients.find((c) => c.id === id)?.name || '';
    const out = [];
    const actions = [
      { label: 'Create new deal', icon: Plus, run: () => openDealForm() },
      { label: 'Schedule event', icon: CalendarPlus, run: () => openEventForm() },
      { label: 'Go to Dashboard', icon: LayoutDashboard, run: () => nav('/dashboard') },
      { label: 'Go to Pipeline', icon: KanbanSquare, run: () => nav('/pipeline') },
      { label: 'Go to Delivery board', icon: KanbanSquare, run: () => nav('/pipeline?board=delivery') },
      { label: 'Go to Deals list', icon: List, run: () => nav('/deals') },
      { label: 'Go to Calendar', icon: Calendar, run: () => nav('/calendar') },
      { label: 'Go to Tasks', icon: CheckSquare, run: () => nav('/tasks') },
      { label: 'Go to Clients', icon: Users, run: () => nav('/clients') },
      { label: 'Go to Reports', icon: BarChart3, run: () => nav('/analytics') },
      { label: 'Go to Settings', icon: Settings, run: () => nav('/settings') },
      { label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`, icon: Sun, run: () => setTheme(theme === 'dark' ? 'light' : 'dark') },
    ];
    actions.filter((a) => match(a.label)).forEach((a) => out.push({ ...a, group: 'Actions' }));
    deals.filter((d) => match(d.title, clientName(d.clientId), ...(d.tags || []))).slice(0, 8).forEach((d) => out.push({
      group: 'Deals', icon: Briefcase, label: d.title,
      hint: `${clientName(d.clientId)} · ${fmtMoney(d.value, { currency: settings.currency, compact: true })} · ${d.status === 'won' ? 'Won' : stageById(d.stage)?.title}`,
      run: () => openDeal(d.id),
    }));
    clients.filter((c) => match(c.name, c.contact?.name, c.contact?.email)).slice(0, 5).forEach((c) => out.push({
      group: 'Clients', icon: Building2, label: c.name, hint: c.contact?.name, run: () => nav(`/clients?c=${c.id}`),
    }));
    if (needle) tasks.filter((t) => !t.done && match(t.title)).slice(0, 5).forEach((t) => out.push({
      group: 'Tasks', icon: CheckCircle2, label: t.title, hint: t.due || '', run: () => (t.dealId ? openDeal(t.dealId) : nav('/tasks')),
    }));
    return out;
  }, [q, deals, clients, tasks, settings.currency, theme, nav, openDeal, openDealForm, openEventForm, setTheme]);

  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector('.palette-item.on')?.scrollIntoView({ block: 'nearest' });
  }, [sel]);

  const run = (it) => { close(); it?.run(); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); run(items[sel]); }
    else if (e.key === 'Escape') close();
  };

  let lastGroup = null;
  return (
    <>
      <div className="backdrop" style={{ zIndex: 290 }} onClick={close} />
      <div className="palette" role="dialog" aria-label="Command palette">
        <div style={{ position: 'relative' }}>
          <Search size={17} className="muted" style={{ position: 'absolute', left: 16, top: 17 }} />
          <input autoFocus placeholder="Search deals, clients, tasks or type a command…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} />
        </div>
        <div className="palette-list" ref={listRef}>
          {items.map((it, i) => {
            const header = it.group !== lastGroup ? <div className="palette-group">{it.group}</div> : null;
            lastGroup = it.group;
            const I = it.icon;
            return (
              <div key={it.group + it.label + i}>
                {header}
                <div className={`palette-item ${i === sel ? 'on' : ''}`} onMouseEnter={() => setSel(i)} onClick={() => run(it)}>
                  <I size={15} className="muted" />
                  <span className="grow ellipsis">{it.label}</span>
                  {it.hint && <span className="tiny muted ellipsis" style={{ maxWidth: '50%' }}>{it.hint}</span>}
                </div>
              </div>
            );
          })}
          {!items.length && <div className="empty">No results for “{q}”</div>}
        </div>
      </div>
    </>
  );
}
