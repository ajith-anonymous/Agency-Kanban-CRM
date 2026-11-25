import { useMemo, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Link2 } from 'lucide-react';
import useCRMStore from '../store/useCRMStore';
import { PRIORITIES, priorityById } from '../lib/constants';
import { relDay, todayStr, cx } from '../lib/utils';
import { Checkbox, Empty, MemberAvatar, Segmented, Badge } from '../components/ui';

export default function Tasks() {
  const { tasks, deals, team, settings, addTask, toggleTask, deleteTask, updateTask, openDeal } = useCRMStore();
  const [scope, setScope] = useState('mine');
  const [showDone, setShowDone] = useState(false);
  const [f, setF] = useState({ title: '', due: todayStr(), dealId: '', assignee: settings.userId, priority: 'medium' });
  const today = todayStr();
  const dealTitle = (id) => deals.find((d) => d.id === id)?.title;

  const groups = useMemo(() => {
    const list = tasks.filter((t) => scope === 'all' || t.assignee === settings.userId);
    const open = list.filter((t) => !t.done);
    const weekAhead = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const byDue = (a, b) => (a.due || '9').localeCompare(b.due || '9') || PRIORITIES.findIndex((p) => p.id === a.priority) - PRIORITIES.findIndex((p) => p.id === b.priority);
    return [
      { id: 'overdue', title: 'Overdue', tone: 'var(--danger)', items: open.filter((t) => t.due && t.due < today).sort(byDue) },
      { id: 'today', title: 'Today', tone: 'var(--warning)', items: open.filter((t) => t.due === today).sort(byDue) },
      { id: 'week', title: 'Next 7 days', tone: 'var(--accent-2)', items: open.filter((t) => t.due > today && t.due <= weekAhead).sort(byDue) },
      { id: 'later', title: 'Later', tone: 'var(--text-2)', items: open.filter((t) => t.due > weekAhead).sort(byDue) },
      { id: 'none', title: 'No due date', tone: 'var(--text-3)', items: open.filter((t) => !t.due) },
      ...(showDone ? [{ id: 'done', title: 'Completed', tone: 'var(--success)', items: list.filter((t) => t.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '')) }] : []),
    ];
  }, [tasks, scope, settings.userId, today, showDone]);

  const submit = (e) => {
    e.preventDefault();
    if (!f.title.trim()) return;
    addTask({ ...f, title: f.title.trim(), dealId: f.dealId || null, due: f.due || null });
    setF((p) => ({ ...p, title: '' }));
  };

  const openCount = groups.filter((g) => g.id !== 'done').reduce((s, g) => s + g.items.length, 0);

  return (
    <div className="page" style={{ maxWidth: 980 }}>
      <div className="page-head">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-sub">{openCount} open · {groups[0].items.length} overdue</p>
        </div>
        <div className="row">
          <Segmented value={scope} onChange={setScope} options={[{ value: 'mine', label: 'My tasks' }, { value: 'all', label: 'Team' }]} />
          <label className="row small text-2" style={{ cursor: 'pointer' }}><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Show completed</label>
        </div>
      </div>

      <form className="card row wrap" style={{ padding: 10, marginBottom: 16 }} onSubmit={submit}>
        <input className="input grow" style={{ minWidth: 200 }} placeholder="What needs to be done?" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <input type="date" className="input" style={{ width: 150 }} value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} aria-label="Due date" />
        <select className="select" style={{ width: 170 }} value={f.dealId} onChange={(e) => setF({ ...f, dealId: e.target.value })} aria-label="Linked deal">
          <option value="">No deal</option>
          {deals.filter((d) => d.status !== 'lost').map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
        </select>
        <select className="select" style={{ width: 140 }} value={f.assignee} onChange={(e) => setF({ ...f, assignee: e.target.value })} aria-label="Assignee">
          {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="select" style={{ width: 110 }} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })} aria-label="Priority">
          {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
        <button className="btn btn-primary"><Plus size={15} /> Add</button>
      </form>

      <div className="stack" style={{ gap: 16 }}>
        {groups.filter((g) => g.items.length).map((g) => (
          <div key={g.id} className="card">
            <div className="card-head"><span className="card-title" style={{ color: g.tone }}>{g.title}</span><span className="tiny muted">{g.items.length}</span></div>
            {g.items.map((t) => {
              const pr = priorityById(t.priority);
              return (
                <div key={t.id} className="list-item" style={{ cursor: 'default' }}>
                  <Checkbox checked={t.done} onChange={() => toggleTask(t.id)} label={t.title} />
                  <div className="grow">
                    <input className="input" value={t.title} onChange={(e) => updateTask(t.id, { title: e.target.value })}
                      style={{ background: 'none', border: 'none', height: 24, padding: 0, textDecoration: t.done ? 'line-through' : 'none', color: t.done ? 'var(--text-3)' : 'var(--text)', boxShadow: 'none' }} aria-label="Task title" />
                    <div className="row tiny muted" style={{ gap: 8 }}>
                      {t.dealId && dealTitle(t.dealId) && <button className="link tiny" style={{ fontSize: 11 }} onClick={() => openDeal(t.dealId)}><Link2 size={11} /> {dealTitle(t.dealId)}</button>}
                    </div>
                  </div>
                  <Badge color={pr.color}>{pr.label}</Badge>
                  <input type="date" className={cx('input hide-mobile', !t.done && t.due && t.due < today && 'down')} style={{ width: 140, height: 30 }} value={t.due || ''} onChange={(e) => updateTask(t.id, { due: e.target.value || null })} title={t.due ? relDay(t.due) : 'No due date'} aria-label="Due date" />
                  <MemberAvatar id={t.assignee} size={22} />
                  <button className="icon-btn sm" onClick={() => deleteTask(t.id)} aria-label="Delete task"><Trash2 size={14} /></button>
                </div>
              );
            })}
          </div>
        ))}
        {!openCount && !showDone && <div className="card"><Empty icon={CheckCircle2} title="Inbox zero 🎉">No open tasks{scope === 'mine' ? ' assigned to you' : ''}.</Empty></div>}
      </div>
    </div>
  );
}
