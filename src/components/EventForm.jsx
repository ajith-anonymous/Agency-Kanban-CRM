import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Modal, Avatar } from './ui';
import useCRMStore from '../store/useCRMStore';
import { EVENT_TYPES } from '../lib/constants';
import { toDate, todayStr } from '../lib/utils';

const hhmm = (iso, fallback) => (iso ? format(toDate(iso), 'HH:mm') : fallback);

export default function EventForm() {
  const form = useCRMStore((s) => s.eventForm);
  const close = useCRMStore((s) => s.closeEventForm);
  const { deals, team, events, settings, addEvent, updateEvent, deleteEvent, clients } = useCRMStore();
  const init = form?.initial || {};
  const editing = Boolean(init.id);

  const [f, setF] = useState(() => ({
    title: init.title || '',
    type: init.type || 'meeting',
    date: init.start ? init.start.slice(0, 10) : init.date || todayStr(),
    startTime: hhmm(init.start, init.time || '10:00'),
    endTime: hhmm(init.end, init.time ? `${String(Math.min(23, +init.time.slice(0, 2) + 1)).padStart(2, '0')}:${init.time.slice(3)}` : '11:00'),
    allDay: Boolean(init.allDay),
    dealId: init.dealId || '',
    attendees: init.attendees || [settings.userId],
    location: init.location || '',
    notes: init.notes || '',
  }));
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.type === 'change' && e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const start = f.allDay ? `${f.date}T00:00:00` : `${f.date}T${f.startTime}:00`;
  const end = f.allDay ? `${f.date}T23:59:00` : `${f.date}T${f.endTime}:00`;

  // Scheduling-conflict check for shared attendees (Calendly / Google Calendar style warning)
  const conflicts = useMemo(() => {
    if (f.allDay) return [];
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    return events.filter((ev) => ev.id !== init.id && !ev.allDay
      && ev.attendees?.some((a) => f.attendees.includes(a))
      && new Date(ev.start).getTime() < e && new Date(ev.end || ev.start).getTime() > s);
  }, [events, f.allDay, f.attendees, start, end, init.id]);

  const submit = (e) => {
    e.preventDefault();
    if (!f.title.trim()) return setErr('Title is required');
    if (!f.allDay && f.endTime <= f.startTime) return setErr('End time must be after start time');
    const data = {
      title: f.title.trim(), type: f.type, allDay: f.allDay,
      start: new Date(start).toISOString(), end: new Date(end).toISOString(),
      dealId: f.dealId || null, attendees: f.attendees, location: f.location, notes: f.notes,
    };
    if (editing) { updateEvent(init.id, data); toast.success('Event updated'); }
    else { addEvent(data); toast.success('Event scheduled', { icon: '📅' }); }
    close();
  };

  const toggleAtt = (id) => setF((p) => ({ ...p, attendees: p.attendees.includes(id) ? p.attendees.filter((x) => x !== id) : [...p.attendees, id] }));
  const openDeals = deals.filter((d) => d.status !== 'lost');

  return (
    <Modal
      title={editing ? 'Edit event' : 'New event'}
      onClose={close}
      footer={<>
        {editing && (
          <button type="button" className="btn btn-danger" style={{ marginRight: 'auto' }} onClick={() => { deleteEvent(init.id); toast('Event deleted'); close(); }}>
            <Trash2 size={14} /> Delete
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
        <button type="submit" form="event-form" className="btn btn-primary">{editing ? 'Save' : 'Schedule'}</button>
      </>}
    >
      <form id="event-form" className="modal-body" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="ev-title">Title *</label>
          <input id="ev-title" className="input" autoFocus value={f.title} onChange={set('title')} placeholder="e.g. Proposal walkthrough" />
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          {EVENT_TYPES.map((t) => (
            <button type="button" key={t.id} className="btn btn-sm" onClick={() => setF((p) => ({ ...p, type: t.id }))}
              style={{ border: `1px solid ${f.type === t.id ? t.color : 'var(--border)'}`, background: f.type === t.id ? `${t.color}22` : 'var(--surface)', color: f.type === t.id ? t.color : 'var(--text-2)' }}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="grid-3">
          <div className="field"><label>Date</label><input type="date" className="input" value={f.date} onChange={set('date')} /></div>
          <div className="field"><label>Start</label><input type="time" className="input" disabled={f.allDay} value={f.startTime} onChange={set('startTime')} /></div>
          <div className="field"><label>End</label><input type="time" className="input" disabled={f.allDay} value={f.endTime} onChange={set('endTime')} /></div>
        </div>
        <label className="row small text-2" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={f.allDay} onChange={set('allDay')} /> All-day
        </label>

        {conflicts.length > 0 && (
          <div className="row small" style={{ color: 'var(--warning)', background: 'rgba(245,158,11,.1)', padding: '8px 10px', borderRadius: 8 }}>
            <AlertTriangle size={14} />
            <span>Overlaps with {conflicts.map((c) => `“${c.title}”`).join(', ')}</span>
          </div>
        )}

        <div className="field">
          <label>Linked deal</label>
          <select className="select" value={f.dealId} onChange={set('dealId')}>
            <option value="">— None —</option>
            {openDeals.map((d) => <option key={d.id} value={d.id}>{d.title} · {clients.find((c) => c.id === d.clientId)?.name || ''}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Attendees</label>
          <div className="row wrap">
            {team.map((m) => {
              const on = f.attendees.includes(m.id);
              return (
                <button type="button" key={m.id} onClick={() => toggleAtt(m.id)} className="btn btn-sm"
                  style={{ border: `1px solid ${on ? m.color : 'var(--border)'}`, background: on ? `${m.color}22` : 'var(--surface)', paddingLeft: 4 }}>
                  <Avatar member={m} size={20} /> {m.name.split(' ')[0]}
                </button>
              );
            })}
          </div>
        </div>
        <div className="field"><label>Location / link</label><input className="input" value={f.location} onChange={set('location')} placeholder="Zoom, Google Meet, office…" /></div>
        <div className="field"><label>Agenda / notes</label><textarea className="textarea" value={f.notes} onChange={set('notes')} /></div>
        {err && <span className="small down">{err}</span>}
      </form>
    </Modal>
  );
}
