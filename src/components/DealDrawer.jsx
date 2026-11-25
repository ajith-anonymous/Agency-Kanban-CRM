import { useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import {
  X, Pencil, Trash2, Trophy, ThumbsDown, RotateCcw, Mail, Phone, Globe, MessageSquare,
  PhoneCall, Send, CalendarPlus, Plus, Clock, Flag, Sparkles, CheckCircle2, Building2,
} from 'lucide-react';
import useCRMStore from '../store/useCRMStore';
import { SALES_STAGES, DELIVERY_STAGES, PAYMENT_STATUS, priorityById, eventTypeById, stageById } from '../lib/constants';
import { fmtMoney, relDay, timeAgo, toDate, todayStr, cx } from '../lib/utils';
import { daysInStage, weighted } from '../lib/insights';
import { moveDealWithEffects, deleteDealWithUndo } from '../lib/actions';
import { Avatar, Badge, Checkbox, Empty, MemberAvatar } from './ui';
import { useEscape } from '../lib/hooks';

const ACT_ICON = { note: MessageSquare, call: PhoneCall, email: Send, won: Trophy, lost: ThumbsDown, created: Sparkles, stage: Flag };

function StagePath({ stages, current, onPick }) {
  const idx = stages.findIndex((s) => s.id === current);
  return (
    <div className="row" style={{ gap: 3 }}>
      {stages.map((s, i) => (
        <button key={s.id} title={s.title} onClick={() => onPick(s.id)}
          style={{
            flex: 1, height: 26, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 600,
            borderRadius: i === 0 ? '6px 2px 2px 6px' : i === stages.length - 1 ? '2px 6px 6px 2px' : 2,
            background: i <= idx ? s.color : 'var(--surface-2)', color: i <= idx ? '#fff' : 'var(--text-3)',
            overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', padding: '0 4px',
          }}>
          {s.title}
        </button>
      ))}
    </div>
  );
}

export default function DealDrawer() {
  const id = useCRMStore((s) => s.activeDealId);
  const deal = useCRMStore((s) => s.deals.find((d) => d.id === id));
  const close = useCRMStore((s) => s.closeDeal);
  // only close the drawer on Esc when no dialog is stacked on top of it
  const onEsc = useCallback(() => {
    const st = useCRMStore.getState();
    if (!st.dealForm && !st.eventForm && !st.lostPrompt && !st.paletteOpen && !st.confirmDialog) st.closeDeal();
  }, []);
  useEscape(onEsc);
  if (!deal) return null;
  return <DrawerInner key={deal.id} deal={deal} close={close} />;
}

function DrawerInner({ deal, close }) {
  const { clients, team, tasks, events, settings, openDealForm, addNote, addTask, toggleTask, deleteTask, openEventForm, updateDeal } = useCRMStore();
  const [tab, setTab] = useState('overview');
  const [note, setNote] = useState('');
  const [noteType, setNoteType] = useState('note');
  const [taskText, setTaskText] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const client = clients.find((c) => c.id === deal.clientId);
  const owner = team.find((m) => m.id === deal.owner);
  const cur = settings.currency;
  const dealTasks = tasks.filter((t) => t.dealId === deal.id).sort((a, b) => a.done - b.done || (a.due || '9').localeCompare(b.due || '9'));
  const dealEvents = events.filter((e) => e.dealId === deal.id).sort((a, b) => a.start.localeCompare(b.start));
  const prio = priorityById(deal.priority);
  const prob = deal.probability ?? stageById(deal.stage)?.probability ?? 0;
  const openTasks = dealTasks.filter((t) => !t.done).length;
  const upcoming = dealEvents.filter((e) => toDate(e.end || e.start) >= new Date()).length;

  const submitNote = (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    addNote(deal.id, note.trim(), noteType);
    setNote('');
  };
  const submitTask = (e) => {
    e.preventDefault();
    if (!taskText.trim()) return;
    addTask({ title: taskText.trim(), dealId: deal.id, due: taskDue || null, assignee: deal.owner });
    setTaskText(''); setTaskDue('');
  };

  return (
    <>
      <motion.div className="backdrop" style={{ zIndex: 140 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={close} />
      <motion.aside className="drawer" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.2 }} aria-label="Deal details">
        {/* Header */}
        <div style={{ padding: '16px 18px 14px', borderBottom: '1px solid var(--border)' }}>
          <div className="row-between" style={{ alignItems: 'flex-start' }}>
            <div className="grow">
              <div className="row small muted"><Building2 size={13} /> {client?.name || 'No client'}</div>
              <h2 style={{ fontSize: 19, fontWeight: 700, letterSpacing: '-0.3px', marginTop: 2 }}>{deal.title}</h2>
            </div>
            <div className="row" style={{ gap: 2 }}>
              <button className="icon-btn sm" title="Edit" onClick={() => openDealForm(deal)}><Pencil size={15} /></button>
              <button className="icon-btn sm" title="Delete" onClick={() => deleteDealWithUndo(deal.id)}><Trash2 size={15} /></button>
              <button className="icon-btn sm" title="Close (Esc)" onClick={close}><X size={17} /></button>
            </div>
          </div>
          <div className="row wrap" style={{ marginTop: 10, gap: 6 }}>
            <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.5px', marginRight: 6 }}>{fmtMoney(deal.value, { currency: cur })}</span>
            <Badge color={prio.color}>{prio.label}</Badge>
            {deal.status === 'won' && <Badge color="#22c55e">Won {deal.wonAt && `· ${format(toDate(deal.wonAt), 'd MMM')}`}</Badge>}
            {deal.status === 'lost' && <Badge color="#ef4444">Lost · {deal.lostReason || 'no reason'}</Badge>}
            {deal.status === 'open' && <span className="tiny muted">{prob}% · weighted {fmtMoney(weighted(deal), { currency: cur, compact: true })} · {daysInStage(deal)}d in stage</span>}
          </div>

          <div style={{ marginTop: 12 }}>
            {deal.status === 'won' ? (
              <StagePath stages={DELIVERY_STAGES} current={deal.projectStage} onPick={(s) => moveDealWithEffects(deal.id, 'delivery', s)} />
            ) : (
              <StagePath stages={SALES_STAGES.slice(0, 4)} current={deal.status === 'lost' ? null : deal.stage} onPick={(s) => moveDealWithEffects(deal.id, 'sales', s)} />
            )}
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            {deal.status === 'open' && <>
              <button className="btn btn-success btn-sm" onClick={() => moveDealWithEffects(deal.id, 'sales', 'won')}><Trophy size={13} /> Won</button>
              <button className="btn btn-danger btn-sm" onClick={() => moveDealWithEffects(deal.id, 'sales', 'lost')}><ThumbsDown size={13} /> Lost</button>
            </>}
            {deal.status !== 'open' && (
              <button className="btn btn-ghost btn-sm" onClick={() => moveDealWithEffects(deal.id, 'sales', 'negotiation')}><RotateCcw size={13} /> Reopen</button>
            )}
            <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }} onClick={() => openEventForm({ dealId: deal.id, title: `${client?.name ? client.name + ' — ' : ''}` })}>
              <CalendarPlus size={13} /> Schedule
            </button>
          </div>
        </div>

        <div className="tabs">
          {[['overview', 'Overview'], ['activity', `Activity (${deal.activities?.length || 0})`], ['tasks', `Tasks (${openTasks})`], ['schedule', `Schedule (${upcoming})`]].map(([k, l]) => (
            <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 18 }}>
          {tab === 'overview' && (
            <div className="stack" style={{ gap: 16 }}>
              <div className="grid-2" style={{ gap: 14 }}>
                <Info label="Owner"><div className="row"><Avatar member={owner} size={22} /> {owner?.name || '—'}</div></Info>
                <Info label="Service">{deal.serviceType}</Info>
                <Info label="Expected close">{deal.expectedClose ? relDay(deal.expectedClose) : '—'}</Info>
                <Info label="Next follow-up">
                  <input type="date" className="input" style={{ height: 30 }} value={deal.followUpDate || ''} onChange={(e) => updateDeal(deal.id, { followUpDate: e.target.value || null })} />
                </Info>
                <Info label="Delivery deadline">{deal.dueDate ? relDay(deal.dueDate) : '—'}</Info>
                <Info label="Payment">
                  <select className="select" style={{ height: 30 }} value={deal.paymentStatus || 'pending'} onChange={(e) => updateDeal(deal.id, { paymentStatus: e.target.value })}>
                    {PAYMENT_STATUS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </Info>
                <Info label="Lead source">{deal.source || '—'}</Info>
                <Info label="Created">{timeAgo(deal.createdAt)}</Info>
              </div>

              {client && (
                <div className="card card-pad" style={{ background: 'var(--surface-2)' }}>
                  <div className="tiny muted bold" style={{ marginBottom: 8, letterSpacing: '.05em' }}>CONTACT</div>
                  <div className="bold">{client.contact?.name || client.name}</div>
                  <div className="stack small text-2" style={{ gap: 4, marginTop: 6 }}>
                    {client.contact?.email && <a className="row" href={`mailto:${client.contact.email}`}><Mail size={13} /> {client.contact.email}</a>}
                    {client.contact?.phone && <a className="row" href={`tel:${client.contact.phone.replace(/\s/g, '')}`}><Phone size={13} /> {client.contact.phone}</a>}
                    {client.website && <a className="row" href={`https://${client.website.replace(/^https?:\/\//, '')}`} target="_blank" rel="noreferrer"><Globe size={13} /> {client.website}</a>}
                  </div>
                </div>
              )}

              {deal.tags?.length > 0 && <div className="row wrap">{deal.tags.map((t) => <span key={t} className="chip">#{t}</span>)}</div>}

              <div className="field">
                <label className="tiny muted bold" style={{ letterSpacing: '.05em' }}>NOTES</label>
                <textarea className="textarea" defaultValue={deal.notes} placeholder="Add context about this deal…" onBlur={(e) => e.target.value !== deal.notes && updateDeal(deal.id, { notes: e.target.value })} />
              </div>
            </div>
          )}

          {tab === 'activity' && (
            <div className="stack">
              <form onSubmit={submitNote} className="card" style={{ padding: 10 }}>
                <div className="segmented" style={{ marginBottom: 8 }}>
                  {[['note', 'Note', MessageSquare], ['call', 'Call', PhoneCall], ['email', 'Email', Send]].map(([k, l, I]) => (
                    <button type="button" key={k} className={noteType === k ? 'on' : ''} onClick={() => setNoteType(k)}><I size={13} />{l}</button>
                  ))}
                </div>
                <textarea className="textarea" style={{ minHeight: 60 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder={noteType === 'call' ? 'Call summary…' : noteType === 'email' ? 'What was sent / received…' : 'Write a note…'}
                  onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submitNote(e); }} />
                <div className="row-between" style={{ marginTop: 8 }}>
                  <span className="tiny muted">Ctrl + Enter to save</span>
                  <button className="btn btn-primary btn-sm" disabled={!note.trim()}>Log {noteType}</button>
                </div>
              </form>
              <div className="timeline">
                {[...(deal.activities || [])].reverse().map((a) => {
                  const I = ACT_ICON[a.type] || Flag;
                  return (
                    <div key={a.id} className="tl-item">
                      <span className="tl-icon" style={a.type === 'won' ? { color: 'var(--success)' } : a.type === 'lost' ? { color: 'var(--danger)' } : undefined}><I size={13} /></span>
                      <div className="grow">
                        <div style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>{a.text}</div>
                        <div className="tiny muted">{a.user} · {timeAgo(a.timestamp)}</div>
                      </div>
                    </div>
                  );
                })}
                {!deal.activities?.length && <Empty title="No activity yet">Log calls, emails and notes to keep the whole team in sync.</Empty>}
              </div>
            </div>
          )}

          {tab === 'tasks' && (
            <div className="stack">
              <form onSubmit={submitTask} className="row">
                <input className="input grow" placeholder="Add a task…" value={taskText} onChange={(e) => setTaskText(e.target.value)} />
                <input type="date" className="input" style={{ width: 150 }} value={taskDue} onChange={(e) => setTaskDue(e.target.value)} aria-label="Due date" />
                <button className="btn btn-primary" aria-label="Add task"><Plus size={15} /></button>
              </form>
              {dealTasks.length > 0 && (
                <div className="progress"><div style={{ width: `${(dealTasks.filter((t) => t.done).length / dealTasks.length) * 100}%`, background: 'var(--success)' }} /></div>
              )}
              {dealTasks.map((t) => (
                <div key={t.id} className="row card" style={{ padding: '9px 12px' }}>
                  <Checkbox checked={t.done} onChange={() => toggleTask(t.id)} label={t.title} />
                  <span className="grow" style={{ textDecoration: t.done ? 'line-through' : 'none', color: t.done ? 'var(--text-3)' : 'inherit' }}>{t.title}</span>
                  {t.due && <span className={cx('tiny', !t.done && t.due < todayStr() ? 'down' : 'muted')}>{relDay(t.due)}</span>}
                  <MemberAvatar id={t.assignee} size={20} />
                  <button className="icon-btn sm" onClick={() => deleteTask(t.id)} aria-label="Delete task"><Trash2 size={13} /></button>
                </div>
              ))}
              {!dealTasks.length && <Empty icon={CheckCircle2} title="No tasks">Break the deal down into next steps.</Empty>}
            </div>
          )}

          {tab === 'schedule' && (
            <div className="stack">
              <button className="btn btn-ghost" onClick={() => openEventForm({ dealId: deal.id })}><CalendarPlus size={14} /> Schedule meeting or call</button>
              {dealEvents.map((e) => {
                const t = eventTypeById(e.type);
                const past = toDate(e.end || e.start) < new Date();
                return (
                  <div key={e.id} className="card row" style={{ padding: '10px 12px', cursor: 'pointer', opacity: past ? 0.55 : 1 }} onClick={() => openEventForm(e)}>
                    <span style={{ width: 4, alignSelf: 'stretch', borderRadius: 4, background: t.color }} />
                    <div className="grow">
                      <div className="bold ellipsis">{e.title}</div>
                      <div className="tiny muted row"><Clock size={11} /> {relDay(e.start)} {!e.allDay && `· ${format(toDate(e.start), 'h:mm a')}`} {e.location && `· ${e.location}`}</div>
                    </div>
                    <Badge color={t.color}>{t.label}</Badge>
                  </div>
                );
              })}
              {!dealEvents.length && <Empty title="Nothing scheduled">Deals with a booked next step close faster.</Empty>}
            </div>
          )}
        </div>
      </motion.aside>
    </>
  );
}

function Info({ label, children }) {
  return (
    <div>
      <div className="tiny muted" style={{ marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 13 }}>{children}</div>
    </div>
  );
}
