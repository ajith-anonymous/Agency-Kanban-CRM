import { useEffect, useMemo, useRef, useState } from 'react';
import {
  addDays, addMonths, addWeeks, endOfMonth, endOfWeek, format, isSameDay, isSameMonth,
  startOfMonth, startOfWeek, startOfDay, differenceInMinutes, isToday,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Plus, Download, CalendarDays, CalendarRange, ListTodo, Columns3, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import useCRMStore from '../store/useCRMStore';
import { EVENT_TYPES, eventTypeById } from '../lib/constants';
import { toDate, ymd, download, toICS, cx } from '../lib/utils';
import { Segmented, Avatar, Empty } from '../components/ui';

const HOUR_PX = 48;
const LAYERS = [
  { id: 'events', label: 'Meetings & calls', color: '#6366f1' },
  { id: 'followups', label: 'Deal follow-ups', color: '#f59e0b' },
  { id: 'closes', label: 'Expected closes', color: '#22c55e' },
  { id: 'deadlines', label: 'Delivery deadlines', color: '#ef4444' },
  { id: 'tasks', label: 'Task due dates', color: '#06b6d4' },
];
const WEEK_OPTS = { weekStartsOn: 1 };

/** Normalise events + deal dates + tasks into one list of calendar items. */
function useCalendarItems(layers, member) {
  const { events, deals, tasks, clients } = useCRMStore();
  return useMemo(() => {
    const cName = (id) => clients.find((c) => c.id === id)?.name;
    const items = [];
    if (layers.events) for (const e of events) {
      if (member && !e.attendees?.includes(member)) continue;
      const t = eventTypeById(e.type);
      items.push({ id: e.id, kind: 'event', title: e.title, start: toDate(e.start), end: toDate(e.end) || toDate(e.start), allDay: !!e.allDay, color: t.color, src: e });
    }
    for (const d of deals) {
      if (member && d.owner !== member) continue;
      if (layers.followups && d.status === 'open' && d.followUpDate)
        items.push({ id: `fu-${d.id}`, kind: 'followup', title: `Follow up · ${cName(d.clientId) || d.title}`, start: toDate(d.followUpDate), allDay: true, color: '#f59e0b', dealId: d.id });
      if (layers.closes && d.status === 'open' && d.expectedClose)
        items.push({ id: `cl-${d.id}`, kind: 'close', title: `Close · ${d.title}`, start: toDate(d.expectedClose), allDay: true, color: '#22c55e', dealId: d.id });
      if (layers.deadlines && d.status === 'won' && d.dueDate && d.projectStage !== 'delivered')
        items.push({ id: `dl-${d.id}`, kind: 'deadline', title: `Deadline · ${d.title}`, start: toDate(d.dueDate), allDay: true, color: '#ef4444', dealId: d.id });
    }
    if (layers.tasks) for (const t of tasks) {
      if (t.done || !t.due) continue;
      if (member && t.assignee !== member) continue;
      items.push({ id: `tk-${t.id}`, kind: 'task', title: `☐ ${t.title}`, start: toDate(t.due), allDay: true, color: '#06b6d4', dealId: t.dealId, taskId: t.id });
    }
    return items.sort((a, b) => a.start - b.start);
  }, [events, deals, tasks, clients, layers, member]);
}

/** Drag-to-reschedule for every item type, not just events. */
function reschedule(item, day, hour = null) {
  const s = useCRMStore.getState();
  const date = ymd(day);
  if (item.kind === 'event') {
    const dur = differenceInMinutes(item.end, item.start) || 60;
    const start = new Date(day);
    if (hour != null) start.setHours(hour, 0, 0, 0);
    else start.setHours(item.start.getHours(), item.start.getMinutes(), 0, 0);
    const end = new Date(start.getTime() + dur * 60000);
    s.updateEvent(item.src.id, { start: start.toISOString(), end: end.toISOString(), allDay: hour != null ? false : item.allDay });
  } else if (item.kind === 'followup') s.updateDeal(item.dealId, { followUpDate: date });
  else if (item.kind === 'close') s.updateDeal(item.dealId, { expectedClose: date });
  else if (item.kind === 'deadline') s.updateDeal(item.dealId, { dueDate: date });
  else if (item.kind === 'task') s.updateTask(item.taskId, { due: date });
  toast.success(`Rescheduled to ${format(day, 'EEE d MMM')}${hour != null ? ` ${format(new Date(2000, 0, 1, hour), 'h a')}` : ''}`);
}

function openItem(item) {
  const s = useCRMStore.getState();
  if (item.kind === 'event') s.openEventForm(item.src);
  else if (item.dealId) s.openDeal(item.dealId);
}

function Chip({ item, dragRef }) {
  return (
    <div
      className={cx('ev', item.kind !== 'event' && 'derived')}
      style={{ background: `${item.color}22`, color: item.color, borderLeftColor: item.color }}
      draggable
      onDragStart={(e) => { dragRef.current = item; e.dataTransfer.effectAllowed = 'move'; e.stopPropagation(); }}
      onClick={(e) => { e.stopPropagation(); openItem(item); }}
      title={item.title}
    >
      {!item.allDay && <b>{format(item.start, 'H:mm')} </b>}{item.title}
    </div>
  );
}

function MonthView({ cursor, items, dragRef, onMore }) {
  const [dropDay, setDropDay] = useState(null);
  const days = [];
  for (let d = startOfWeek(startOfMonth(cursor), WEEK_OPTS); d <= endOfWeek(endOfMonth(cursor), WEEK_OPTS); d = addDays(d, 1)) days.push(d);
  const byDay = (d) => items.filter((i) => isSameDay(i.start, d));
  const MAX = 3;
  return (
    <div className="card cal" style={{ flex: 1, minHeight: 560 }}>
      <div className="cal-dow">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d}>{d}</div>)}</div>
      <div className="cal-grid">
        {days.map((d) => {
          const list = byDay(d);
          const key = ymd(d);
          return (
            <div key={key}
              className={cx('cal-cell', !isSameMonth(d, cursor) && 'out', dropDay === key && 'drop')}
              onClick={() => useCRMStore.getState().openEventForm({ date: key })}
              onDragOver={(e) => { e.preventDefault(); setDropDay(key); }}
              onDragLeave={() => setDropDay((x) => (x === key ? null : x))}
              onDrop={(e) => { e.preventDefault(); setDropDay(null); if (dragRef.current) reschedule(dragRef.current, d); dragRef.current = null; }}
              title="Click to add an event"
            >
              <div className="row-between">
                <span className={cx('cal-num', isToday(d) && 'today')}>{format(d, 'd')}</span>
                {list.length > MAX && <button className="link tiny hide-mobile" style={{ fontSize: 11 }} onClick={(e) => { e.stopPropagation(); onMore(d); }}>+{list.length - MAX} more</button>}
              </div>
              {list.slice(0, MAX).map((i) => <Chip key={i.id} item={i} dragRef={dragRef} />)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Assign overlapping timed events to side-by-side lanes. */
function layoutDay(evts) {
  const sorted = [...evts].sort((a, b) => a.start - b.start);
  const lanes = [];
  const out = sorted.map((e) => {
    let lane = lanes.findIndex((end) => end <= e.start);
    if (lane === -1) { lane = lanes.length; lanes.push(e.end); } else lanes[lane] = e.end;
    return { e, lane };
  });
  return out.map((o) => ({ ...o, lanes: lanes.length }));
}

function TimeGrid({ days, items, dragRef }) {
  const scroller = useRef(null);
  const [now, setNow] = useState(new Date());
  useEffect(() => { if (scroller.current) scroller.current.scrollTop = HOUR_PX * 7.5; }, []);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);
  const hours = Array.from({ length: 24 }, (_, h) => h);
  const cols = `56px repeat(${days.length}, minmax(${days.length > 1 ? 110 : 200}px, 1fr))`;

  return (
    <div className="card" style={{ height: 'max(480px, calc(100dvh - 250px))', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ overflow: 'auto', flex: 1 }} ref={scroller}>
        <div className="week" style={{ gridTemplateColumns: cols }}>
          <div className="week-head" />
          {days.map((d) => (
            <div key={ymd(d)} className="week-head">
              <div className="tiny muted bold">{format(d, 'EEE').toUpperCase()}</div>
              <div className={cx('cal-num', isToday(d) && 'today')} style={{ margin: '2px auto 0', width: 28, height: 28, fontSize: 14 }}>{format(d, 'd')}</div>
            </div>
          ))}
          <div className="week-allday tiny muted" style={{ justifyContent: 'center', alignItems: 'flex-end', paddingRight: 8, position: 'sticky', top: 62, background: 'var(--surface)', zIndex: 3 }}>all-day</div>
          {days.map((d) => (
            <div key={ymd(d)} className="week-allday" style={{ position: 'sticky', top: 62, background: 'var(--surface)', zIndex: 3 }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); if (dragRef.current) reschedule(dragRef.current, d); dragRef.current = null; }}>
              {items.filter((i) => i.allDay && isSameDay(i.start, d)).map((i) => <Chip key={i.id} item={i} dragRef={dragRef} />)}
            </div>
          ))}

          <div>{hours.map((h) => <div key={h} style={{ height: HOUR_PX }} className="hour-label">{h === 0 ? '' : format(new Date(2000, 0, 1, h), 'h a')}</div>)}</div>
          {days.map((d) => {
            const timed = layoutDay(items.filter((i) => !i.allDay && isSameDay(i.start, d)));
            return (
              <div key={ymd(d)} className="day-col">
                {hours.map((h) => (
                  <div key={h} className="hour-slot"
                    onClick={() => useCRMStore.getState().openEventForm({ date: ymd(d), time: `${String(h).padStart(2, '0')}:00` })}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); if (dragRef.current) reschedule(dragRef.current, d, h); dragRef.current = null; }} />
                ))}
                {timed.map(({ e, lane, lanes }) => {
                  const top = (e.start.getHours() + e.start.getMinutes() / 60) * HOUR_PX;
                  const h = Math.max(22, (differenceInMinutes(e.end, e.start) / 60) * HOUR_PX - 2);
                  return (
                    <div key={e.id} className="week-ev" draggable
                      onDragStart={(ev) => { dragRef.current = e; ev.dataTransfer.effectAllowed = 'move'; }}
                      onClick={() => openItem(e)}
                      style={{ top, height: h, left: `calc(${(lane / lanes) * 100}% + 3px)`, width: `calc(${100 / lanes}% - 6px)`, right: 'auto', background: `${e.color}26`, borderLeftColor: e.color, color: 'var(--text)' }}>
                      <div className="bold ellipsis">{e.title}</div>
                      <div className="tiny muted">{format(e.start, 'h:mm')}–{format(e.end, 'h:mm a')}</div>
                    </div>
                  );
                })}
                {isSameDay(d, now) && <div className="now-line" style={{ top: (now.getHours() + now.getMinutes() / 60) * HOUR_PX }} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function AgendaView({ items, from }) {
  const { team } = useCRMStore();
  const groups = [];
  const start = startOfDay(from);
  for (let i = 0; i < 30; i++) {
    const d = addDays(start, i);
    const list = items.filter((x) => isSameDay(x.start, d));
    if (list.length) groups.push({ d, list });
  }
  if (!groups.length) return <div className="card"><Empty icon={CalendarDays} title="Nothing in the next 30 days">Click “New event” to schedule something.</Empty></div>;
  return (
    <div className="card">
      {groups.map(({ d, list }) => (
        <div key={ymd(d)} style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
          <div style={{ width: 92, padding: '12px 14px', flexShrink: 0 }}>
            <div className={cx('bold', isToday(d) && 'up')} style={{ fontSize: 20 }}>{format(d, 'd')}</div>
            <div className="tiny muted">{isToday(d) ? 'Today' : format(d, 'EEE, MMM')}</div>
          </div>
          <div className="grow" style={{ padding: '6px 0' }}>
            {list.map((i) => (
              <div key={i.id} className="list-item" style={{ padding: '8px 14px', borderBottom: 'none' }} onClick={() => openItem(i)}>
                <span style={{ width: 4, alignSelf: 'stretch', borderRadius: 4, background: i.color, borderStyle: i.kind !== 'event' ? 'dashed' : undefined }} />
                <span className="small muted" style={{ width: 74, flexShrink: 0 }}>{i.allDay ? 'All day' : format(i.start, 'h:mm a')}</span>
                <div className="grow">
                  <div className="ellipsis" style={{ fontWeight: 500 }}>{i.title}</div>
                  {i.src?.location && <div className="tiny muted row" style={{ gap: 3 }}><MapPin size={10} /> {i.src.location}</div>}
                </div>
                {i.src?.attendees && <div className="avatar-stack hide-mobile">{i.src.attendees.map((a) => <Avatar key={a} member={team.find((m) => m.id === a)} size={22} />)}</div>}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Calendar() {
  const { team, events, openEventForm } = useCRMStore();
  const [view, setView] = useState(() => (window.innerWidth < 700 ? 'agenda' : 'month'));
  const [cursor, setCursor] = useState(new Date());
  const [layers, setLayers] = useState(() => Object.fromEntries(LAYERS.map((l) => [l.id, true])));
  const [member, setMember] = useState('');
  const dragRef = useRef(null);
  const items = useCalendarItems(layers, member);

  const step = (dir) => setCursor((c) => (view === 'month' ? addMonths(c, dir) : view === 'week' ? addWeeks(c, dir) : addDays(c, dir * (view === 'agenda' ? 7 : 1))));
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(cursor, WEEK_OPTS), i));
  const label = view === 'month' ? format(cursor, 'MMMM yyyy')
    : view === 'week' ? `${format(weekDays[0], 'd MMM')} – ${format(weekDays[6], 'd MMM yyyy')}`
      : view === 'day' ? format(cursor, 'EEEE, d MMMM') : `From ${format(cursor, 'd MMM')}`;

  const exportIcs = () => {
    download('agency-calendar.ics', toICS(events), 'text/calendar');
    toast.success('Exported — import it into Google, Outlook or Apple Calendar');
  };

  return (
    <div className="page" style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <div className="page-head">
        <div>
          <h1 className="page-title">Calendar</h1>
          <p className="page-sub">Meetings, follow-ups, closes, deadlines and tasks. Drag anything to reschedule.</p>
        </div>
        <div className="row wrap">
          <button className="btn btn-ghost" onClick={exportIcs} title="Download .ics"><Download size={14} /> <span className="hide-mobile">Export .ics</span></button>
          <button className="btn btn-primary" onClick={() => openEventForm({ date: ymd(cursor) })}><Plus size={15} /> New event</button>
        </div>
      </div>

      <div className="row-between wrap" style={{ marginBottom: 12 }}>
        <div className="row">
          <button className="btn btn-ghost" onClick={() => setCursor(new Date())}>Today</button>
          <button className="icon-btn" onClick={() => step(-1)} aria-label="Previous"><ChevronLeft size={18} /></button>
          <button className="icon-btn" onClick={() => step(1)} aria-label="Next"><ChevronRight size={18} /></button>
          <span className="bold" style={{ fontSize: 16, minWidth: 150 }}>{label}</span>
        </div>
        <div className="row wrap">
          <select className="select" style={{ width: 160 }} value={member} onChange={(e) => setMember(e.target.value)} aria-label="Filter by team member">
            <option value="">Everyone</option>
            {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <Segmented value={view} onChange={setView} options={[
            { value: 'month', label: 'Month', icon: CalendarDays },
            { value: 'week', label: 'Week', icon: Columns3 },
            { value: 'day', label: 'Day', icon: CalendarRange },
            { value: 'agenda', label: 'Agenda', icon: ListTodo },
          ]} />
        </div>
      </div>

      <div className="row wrap" style={{ marginBottom: 12, gap: 6 }}>
        {LAYERS.map((l) => (
          <button key={l.id} className="btn btn-sm" onClick={() => setLayers((p) => ({ ...p, [l.id]: !p[l.id] }))}
            style={{ border: `1px solid ${layers[l.id] ? l.color : 'var(--border)'}`, background: layers[l.id] ? `${l.color}18` : 'transparent', color: layers[l.id] ? 'var(--text)' : 'var(--text-3)' }}
            aria-pressed={layers[l.id]}>
            <span className="stage-dot" style={{ background: layers[l.id] ? l.color : 'var(--text-3)' }} /> {l.label}
          </button>
        ))}
        <span className="tiny muted hide-mobile" style={{ marginLeft: 6 }}>{EVENT_TYPES.map((t) => t.label).join(' · ')} share the meetings layer</span>
      </div>

      {view === 'month' && <MonthView cursor={cursor} items={items} dragRef={dragRef} onMore={(d) => { setCursor(d); setView('day'); }} />}
      {view === 'week' && <TimeGrid days={weekDays} items={items} dragRef={dragRef} />}
      {view === 'day' && <TimeGrid days={[startOfDay(cursor)]} items={items} dragRef={dragRef} />}
      {view === 'agenda' && <AgendaView items={items} from={cursor} />}
    </div>
  );
}
