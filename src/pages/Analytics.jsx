import { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, startOfMonth, subMonths, addMonths, isSameMonth, differenceInCalendarDays } from 'date-fns';
import { Trophy, Target, Timer, Coins } from 'lucide-react';
import useCRMStore from '../store/useCRMStore';
import { SALES_STAGES } from '../lib/constants';
import { fmtMoney, toDate } from '../lib/utils';
import { weighted } from '../lib/insights';
import { Kpi, Segmented, Avatar, Empty } from '../components/ui';

const ORDER = ['lead', 'discovery', 'proposal', 'negotiation', 'won'];
const BAR = 'var(--accent)';

function ChartCard({ title, sub, children, height = 240 }) {
  return (
    <div className="card">
      <div className="card-head"><div><div className="card-title">{title}</div>{sub && <div className="tiny muted">{sub}</div>}</div></div>
      <div className="card-pad" style={{ height }}>{children}</div>
    </div>
  );
}

const tooltipProps = (fmt) => ({
  cursor: { fill: 'var(--surface-2)' },
  formatter: (v) => [fmt(v), null],
  separator: '',
  contentStyle: { background: 'var(--bg-elev)', border: '1px solid var(--border-strong)', borderRadius: 10, fontSize: 12 },
  labelStyle: { color: 'var(--text)', fontWeight: 600 },
  itemStyle: { color: 'var(--text-2)' },
});

export default function Analytics() {
  const { deals, team, settings } = useCRMStore();
  const [range, setRange] = useState('6');
  const cur = settings.currency;
  const money = (v) => fmtMoney(v, { currency: cur, compact: true });

  const data = useMemo(() => {
    const months = Number(range);
    const from = startOfMonth(subMonths(new Date(), months - 1));
    const inRange = (iso) => iso && toDate(iso) >= from;
    const won = deals.filter((d) => d.status === 'won' && inRange(d.wonAt));
    const lost = deals.filter((d) => d.status === 'lost' && inRange(d.lostAt));
    const closed = won.length + lost.length;

    const revenue = Array.from({ length: months }, (_, i) => {
      const m = addMonths(from, i);
      return { month: format(m, 'MMM'), value: won.filter((d) => isSameMonth(toDate(d.wonAt), m)).reduce((s, d) => s + d.value, 0) };
    });

    const open = deals.filter((d) => d.status === 'open');
    const forecast = Array.from({ length: 3 }, (_, i) => {
      const m = addMonths(startOfMonth(new Date()), i);
      return { month: format(m, 'MMM'), value: Math.round(open.filter((d) => d.expectedClose && isSameMonth(toDate(d.expectedClose), m)).reduce((s, d) => s + weighted(d), 0)) };
    });

    // Stage conversion: share of deals that reached each stage (won deals passed all stages)
    const reached = (stageId) => deals.filter((d) => {
      const idx = d.status === 'won' ? 4 : d.status === 'lost' ? -1 : ORDER.indexOf(d.stage);
      return idx >= ORDER.indexOf(stageId) || (d.status === 'lost' && stageId === 'lead');
    }).length;
    const funnel = ORDER.map((id) => ({ stage: SALES_STAGES.find((s) => s.id === id).title, value: reached(id) }));

    const reasons = {};
    lost.forEach((d) => { const r = d.lostReason || 'Not recorded'; reasons[r] = (reasons[r] || 0) + 1; });
    const lostReasons = Object.entries(reasons).map(([reason, value]) => ({ reason, value })).sort((a, b) => b.value - a.value);

    const svc = {};
    won.forEach((d) => { svc[d.serviceType] = (svc[d.serviceType] || 0) + d.value; });
    const services = Object.entries(svc).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

    const reps = team.map((m) => {
      const w = won.filter((d) => d.owner === m.id);
      const l = lost.filter((d) => d.owner === m.id);
      return { m, revenue: w.reduce((s, d) => s + d.value, 0), won: w.length, rate: w.length + l.length ? Math.round((w.length / (w.length + l.length)) * 100) : null,
        open: open.filter((d) => d.owner === m.id).reduce((s, d) => s + d.value, 0) };
    }).sort((a, b) => b.revenue - a.revenue);

    const cycle = won.length ? Math.round(won.reduce((s, d) => s + differenceInCalendarDays(toDate(d.wonAt), toDate(d.createdAt)), 0) / won.length) : 0;
    return {
      revenue, forecast, funnel, lostReasons, services, reps, cycle,
      totalWon: won.reduce((s, d) => s + d.value, 0), wonCount: won.length,
      winRate: closed ? Math.round((won.length / closed) * 100) : 0,
      avgDeal: won.length ? won.reduce((s, d) => s + d.value, 0) / won.length : 0,
    };
  }, [deals, team, range]);

  const axis = { stroke: 'var(--text-3)', fontSize: 11, tickLine: false, axisLine: false };
  const maxRep = Math.max(1, ...data.reps.map((r) => r.revenue));

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-sub">Revenue, conversion and loss analysis</p>
        </div>
        <Segmented value={range} onChange={setRange} options={[{ value: '3', label: '3 months' }, { value: '6', label: '6 months' }, { value: '12', label: '12 months' }]} />
      </div>

      <div className="kpis">
        <Kpi icon={Trophy} color="var(--success)" label="Revenue won" value={money(data.totalWon)} foot={`${data.wonCount} deals closed`} />
        <Kpi icon={Target} color="var(--warning)" label="Win rate" value={`${data.winRate}%`} foot="won ÷ (won + lost)" />
        <Kpi icon={Coins} label="Average deal size" value={money(data.avgDeal)} foot="won deals" />
        <Kpi icon={Timer} color="var(--info)" label="Average sales cycle" value={`${data.cycle} days`} foot="created → won" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))', gap: 16, marginTop: 16 }}>
        <ChartCard title="Revenue won per month" sub={`Last ${range} months`}>
          <ResponsiveContainer>
            <BarChart data={data.revenue} margin={{ left: -8, right: 8 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="month" {...axis} />
              <YAxis {...axis} tickFormatter={money} width={56} />
              <Tooltip {...tooltipProps(money)} />
              <Bar dataKey="value" fill={BAR} radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Weighted forecast" sub="Open deals by expected close month × win probability">
          <ResponsiveContainer>
            <BarChart data={data.forecast} margin={{ left: -8, right: 8 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="month" {...axis} />
              <YAxis {...axis} tickFormatter={money} width={56} />
              <Tooltip {...tooltipProps(money)} />
              <Bar dataKey="value" fill="var(--info)" radius={[4, 4, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Stage conversion" sub="Deals that reached each stage (all time)">
          <ResponsiveContainer>
            <BarChart data={data.funnel} layout="vertical" margin={{ left: 0, right: 24 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="stage" {...axis} width={100} />
              <Tooltip {...tooltipProps((v) => `${v} deals`)} />
              <Bar dataKey="value" fill={BAR} radius={[0, 4, 4, 0]} maxBarSize={22} label={{ position: 'right', fill: 'var(--text-2)', fontSize: 11 }} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Why we lose" sub={`Lost-deal reasons, last ${range} months`}>
          {data.lostReasons.length ? (
            <ResponsiveContainer>
              <BarChart data={data.lostReasons} layout="vertical" margin={{ left: 0, right: 24 }}>
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis type="category" dataKey="reason" {...axis} width={140} />
                <Tooltip {...tooltipProps((v) => `${v} deals`)} />
                <Bar dataKey="value" fill="var(--danger)" radius={[0, 4, 4, 0]} maxBarSize={22} label={{ position: 'right', fill: 'var(--text-2)', fontSize: 11 }} />
              </BarChart>
            </ResponsiveContainer>
          ) : <Empty title="No lost deals in this period" />}
        </ChartCard>

        <ChartCard title="Revenue by service" sub={`Won value, last ${range} months`}>
          {data.services.length ? (
            <ResponsiveContainer>
              <BarChart data={data.services} layout="vertical" margin={{ left: 0, right: 40 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" {...axis} width={120} />
                <Tooltip {...tooltipProps(money)} />
                <Bar dataKey="value" fill="var(--success)" radius={[0, 4, 4, 0]} maxBarSize={22} label={{ position: 'right', fill: 'var(--text-2)', fontSize: 11, formatter: money }} />
              </BarChart>
            </ResponsiveContainer>
          ) : <Empty title="No won deals in this period" />}
        </ChartCard>

        <div className="card">
          <div className="card-head"><div><div className="card-title">Team leaderboard</div><div className="tiny muted">Won revenue, last {range} months</div></div></div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Member</th><th>Won</th><th>Win rate</th><th className="hide-mobile">Open pipeline</th></tr></thead>
              <tbody>
                {data.reps.map(({ m, revenue, won, rate, open }) => (
                  <tr key={m.id} style={{ cursor: 'default' }}>
                    <td><div className="row"><Avatar member={m} size={24} /><span className="ellipsis">{m.name}</span></div></td>
                    <td style={{ minWidth: 140 }}>
                      <div className="bold small">{money(revenue)} <span className="muted" style={{ fontWeight: 400 }}>· {won}</span></div>
                      <div className="progress" style={{ height: 4, marginTop: 4 }}><div style={{ width: `${(revenue / maxRep) * 100}%`, background: 'var(--accent)' }} /></div>
                    </td>
                    <td>{rate == null ? '—' : `${rate}%`}</td>
                    <td className="hide-mobile">{money(open)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
