import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { format, startOfMonth, isSameDay, subMonths, isAfter } from 'date-fns';
import { TrendingUp, Target, Trophy, Wallet, CalendarClock, AlertTriangle, Hourglass, ArrowRight, CheckCircle2, CalendarPlus, Plus, Sparkles } from 'lucide-react';
import useCRMStore from '../store/useCRMStore';
import { SALES_STAGES, eventTypeById, stageById } from '../lib/constants';
import { fmtMoney, toDate, relDay, todayStr, timeAgo } from '../lib/utils';
import { isOpen, isStale, nextStep, weighted, daysInStage } from '../lib/insights';
import { Kpi, Checkbox, Empty, MemberAvatar, Dot } from '../components/ui';

export default function Dashboard() {
  const { deals, tasks, events, team, clients, settings, openDeal, toggleTask, openDealForm, openEventForm } = useCRMStore();
  const me = team.find((m) => m.id === settings.userId);
  const cur = settings.currency;
  const money = (v, compact = true) => fmtMoney(v, { currency: cur, compact });
  const cName = (id) => clients.find((c) => c.id === id)?.name || '';
  const today = todayStr();

  const stats = useMemo(() => {
    const open = deals.filter(isOpen);
    const monthStart = startOfMonth(new Date());
    const lastMonthStart = subMonths(monthStart, 1);
    const wonIn = (from, to) => deals.filter((d) => d.status === 'won' && d.wonAt && isAfter(toDate(d.wonAt), from) && (!to || !isAfter(toDate(d.wonAt), to)));
    const wonThisMonth = wonIn(monthStart).reduce((s, d) => s + d.value, 0);
    const wonLastMonth = wonIn(lastMonthStart, monthStart).reduce((s, d) => s + d.value, 0);
    const closed = deals.filter((d) => d.status !== 'open');
    const winRate = closed.length ? Math.round((closed.filter((d) => d.status === 'won').length / closed.length) * 100) : 0;
    return {
      open, pipeline: open.reduce((s, d) => s + d.value, 0), weighted: open.reduce((s, d) => s + weighted(d), 0),
      wonThisMonth, wonLastMonth, winRate, closedCount: closed.length,
      receivable: deals.filter((d) => d.status === 'won' && d.paymentStatus !== 'paid').reduce((s, d) => s + d.value, 0),
    };
  }, [deals]);

  const agenda = useMemo(() => {
    const ev = events.filter((e) => isSameDay(toDate(e.start), new Date())).sort((a, b) => a.start.localeCompare(b.start));
    const tk = tasks.filter((t) => !t.done && t.due && t.due <= today).sort((a, b) => a.due.localeCompare(b.due));
    return { ev, tk };
  }, [events, tasks, today]);

  const attention = useMemo(() => {
    const out = [];
    for (const d of stats.open) {
      const step = nextStep(d, tasks, events);
      if (d.followUpDate && d.followUpDate < today) out.push({ d, icon: AlertTriangle, tone: 'var(--danger)', why: `Follow-up overdue since ${relDay(d.followUpDate)}` });
      else if (!step) out.push({ d, icon: CalendarClock, tone: 'var(--warning)', why: 'No next step scheduled' });
      else if (isStale(d, settings.rottingDays)) out.push({ d, icon: Hourglass, tone: 'var(--info)', why: `Idle for ${daysInStage(d)} days in ${stageById(d.stage).title}` });
    }
    return out.sort((a, b) => b.d.value - a.d.value).slice(0, 6);
  }, [stats.open, tasks, events, settings.rottingDays, today]);

  const recent = useMemo(() => deals
    .flatMap((d) => (d.activities || []).map((a) => ({ ...a, deal: d })))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 7), [deals]);

  const target = settings.monthlyTarget || 1;
  const targetPct = Math.min(100, Math.round((stats.wonThisMonth / target) * 100));
  const delta = stats.wonLastMonth ? Math.round(((stats.wonThisMonth - stats.wonLastMonth) / stats.wonLastMonth) * 100) : null;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const funnel = SALES_STAGES.slice(0, 4).map((s) => {
    const list = stats.open.filter((d) => d.stage === s.id);
    return { ...s, count: list.length, value: list.reduce((a, d) => a + d.value, 0) };
  });
  const maxFunnel = Math.max(1, ...funnel.map((f) => f.value));

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">{greet}, {me?.name?.split(' ')[0] || 'there'}</h1>
          <p className="page-sub">{format(new Date(), 'EEEE, d MMMM')} · {agenda.ev.length} meetings and {agenda.tk.length} tasks due today</p>
        </div>
        <div className="row">
          <button className="btn btn-ghost" onClick={() => openEventForm()}><CalendarPlus size={15} /> Event</button>
          <button className="btn btn-primary" onClick={() => openDealForm()}><Plus size={15} /> New deal</button>
        </div>
      </div>

      <div className="kpis">
        <Kpi icon={TrendingUp} label="Open pipeline" value={money(stats.pipeline)} foot={<>{stats.open.length} deals · <b className="text-2">{money(stats.weighted)}</b> weighted</>} />
        <Kpi icon={Trophy} color="var(--success)" label="Won this month" value={money(stats.wonThisMonth)}
          foot={delta == null ? 'No revenue last month' : <span className={delta >= 0 ? 'up' : 'down'}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}% vs last month</span>} />
        <Kpi icon={Target} color="var(--warning)" label="Win rate" value={`${stats.winRate}%`} foot={`of ${stats.closedCount} closed deals`} />
        <Kpi icon={Wallet} color="var(--info)" label="Awaiting payment" value={money(stats.receivable)} foot="Won deals not fully paid" />
      </div>

      <div className="card card-pad" style={{ marginTop: 16 }}>
        <div className="row-between wrap">
          <div>
            <div className="card-title">Monthly revenue target</div>
            <div className="small muted">{money(stats.wonThisMonth, false)} of {money(target, false)} · {money(stats.weighted)} weighted pipeline could close the gap</div>
          </div>
          <div style={{ fontSize: 22, fontWeight: 700 }} className={targetPct >= 100 ? 'up' : ''}>{targetPct}%</div>
        </div>
        <div className="progress" style={{ marginTop: 10, height: 8 }}>
          <div style={{ width: `${targetPct}%`, background: 'linear-gradient(90deg, var(--accent), var(--success))' }} />
        </div>
      </div>

      <div className="dash-grid">
        <div className="stack" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head">
              <span className="card-title">Needs attention</span>
              <Link to="/pipeline" className="link">Open pipeline <ArrowRight size={13} /></Link>
            </div>
            {attention.map(({ d, icon: I, tone, why }) => (
              <div key={d.id} className="list-item" onClick={() => openDeal(d.id)}>
                <span className="tl-icon" style={{ color: tone }}><I size={14} /></span>
                <div className="grow">
                  <div className="bold ellipsis">{d.title} <span className="muted" style={{ fontWeight: 400 }}>· {cName(d.clientId)}</span></div>
                  <div className="tiny" style={{ color: tone }}>{why}</div>
                </div>
                <span className="bold small">{money(d.value)}</span>
                <MemberAvatar id={d.owner} size={22} />
              </div>
            ))}
            {!attention.length && <Empty icon={Sparkles} title="Pipeline is healthy">Every open deal has a next step.</Empty>}
          </div>

          <div className="card">
            <div className="card-head"><span className="card-title">Open pipeline by stage</span></div>
            <div className="card-pad stack" style={{ gap: 12 }}>
              {funnel.map((f) => (
                <div key={f.id}>
                  <div className="row-between small"><span className="row"><Dot color={f.color} /> {f.title} <span className="muted">· {f.count}</span></span><span className="bold">{money(f.value)}</span></div>
                  <div className="progress" style={{ marginTop: 6 }}><div style={{ width: `${(f.value / maxFunnel) * 100}%`, background: f.color }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="stack" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head">
              <span className="card-title">Today</span>
              <Link to="/calendar" className="link">Calendar <ArrowRight size={13} /></Link>
            </div>
            {agenda.ev.map((e) => {
              const t = eventTypeById(e.type);
              const past = toDate(e.end) < new Date();
              return (
                <div key={e.id} className="list-item" style={{ opacity: past ? 0.5 : 1 }} onClick={() => openEventForm(e)}>
                  <span style={{ width: 4, height: 32, borderRadius: 4, background: t.color }} />
                  <div className="grow">
                    <div className="ellipsis" style={{ fontWeight: 500 }}>{e.title}</div>
                    <div className="tiny muted">{format(toDate(e.start), 'h:mm a')} – {format(toDate(e.end), 'h:mm a')}{e.location && ` · ${e.location}`}</div>
                  </div>
                </div>
              );
            })}
            {agenda.tk.map((t) => (
              <div key={t.id} className="list-item" onClick={() => t.dealId && openDeal(t.dealId)}>
                <Checkbox checked={t.done} onChange={() => toggleTask(t.id)} label={t.title} />
                <div className="grow">
                  <div className="ellipsis">{t.title}</div>
                  <div className={`tiny ${t.due < today ? 'down' : 'muted'}`}>{t.due < today ? `Overdue · ${relDay(t.due)}` : 'Due today'}</div>
                </div>
                <MemberAvatar id={t.assignee} size={20} />
              </div>
            ))}
            {!agenda.ev.length && !agenda.tk.length && <Empty icon={CheckCircle2} title="Clear day">No meetings or due tasks.</Empty>}
          </div>

          <div className="card">
            <div className="card-head"><span className="card-title">Recent activity</span></div>
            <div className="card-pad timeline" style={{ paddingTop: 8, paddingBottom: 8 }}>
              {recent.map((a) => (
                <div key={a.id} className="tl-item" style={{ cursor: 'pointer' }} onClick={() => openDeal(a.deal.id)}>
                  <span className="tl-icon"><Dot color={a.type === 'won' ? 'var(--success)' : a.type === 'lost' ? 'var(--danger)' : 'var(--accent)'} /></span>
                  <div className="grow">
                    <div className="small"><b>{a.deal.title}</b> — {a.text}</div>
                    <div className="tiny muted">{a.user} · {timeAgo(a.timestamp)}</div>
                  </div>
                </div>
              ))}
              {!recent.length && <Empty>No activity yet.</Empty>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
