import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { TrendingUp, DollarSign, Target, AlertCircle, ArrowRight, Clock, Zap } from 'lucide-react';
import useCRMStore, { STAGES } from '../store/useCRMStore';

function StatCard({ label, value, sub, color, icon: Icon, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      style={{
        background: '#111118', border: `1px solid ${color}33`, borderRadius: 16,
        padding: '20px 22px', position: 'relative', overflow: 'hidden',
      }}
    >
      <div style={{ position: 'absolute', top: 16, right: 18, width: 42, height: 42, borderRadius: 12, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={20} style={{ color }} />
      </div>
      <p style={{ fontSize: 12, color: '#5a5a70', fontWeight: 500, marginBottom: 8, letterSpacing: '0.04em' }}>{label}</p>
      <p style={{ fontSize: 26, fontWeight: 800, color: '#f1f1f5', letterSpacing: '-1px', marginBottom: 4 }}>{value}</p>
      {sub && <p style={{ fontSize: 12, color: '#5a5a70' }}>{sub}</p>}
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, ${color}, transparent)` }} />
    </motion.div>
  );
}

/* Simple bar chart component */
function SimpleBarChart({ data, height = 180 }) {
  const maxVal = Math.max(...data.map(d => d.count), 1);
  const barWidth = Math.max(20, Math.min(40, (300 / data.length)));
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 8, height, padding: '0 8px' }}>
      {data.map((d, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1, maxWidth: 50 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: d.color || '#818cf8' }}>{d.count}</span>
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: `${(d.count / maxVal) * (height - 50)}px` }}
            transition={{ delay: i * 0.06, duration: 0.6, ease: 'easeOut' }}
            style={{
              width: '100%', minHeight: 4, borderRadius: '6px 6px 2px 2px',
              background: d.color || '#6366f1',
            }}
          />
          <span style={{ fontSize: 9, color: '#5a5a70', textAlign: 'center', lineHeight: 1.2, maxWidth: 60, wordBreak: 'break-word' }}>{d.name}</span>
        </div>
      ))}
    </div>
  );
}

/* Simple donut chart component */
function SimpleDonut({ data, size = 140 }) {
  const total = data.reduce((s, d) => s + d.count, 0) || 1;
  const cx = size / 2, cy = size / 2, r = size * 0.35, strokeW = size * 0.15;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth={strokeW} />
      {data.map((d, i) => {
        const pct = d.count / total;
        const dash = circumference * pct;
        const gap = circumference - dash;
        const el = (
          <motion.circle
            key={i}
            cx={cx} cy={cy} r={r}
            fill="none" stroke={d.color} strokeWidth={strokeW}
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={-offset}
            strokeLinecap="round"
            transform={`rotate(-90 ${cx} ${cy})`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.1, duration: 0.5 }}
          />
        );
        offset += dash;
        return el;
      })}
      <text x={cx} y={cy - 6} textAnchor="middle" fill="#f1f1f5" fontSize={20} fontWeight={800}>{total}</text>
      <text x={cx} y={cy + 12} textAnchor="middle" fill="#5a5a70" fontSize={10}>deals</text>
    </svg>
  );
}

export default function Dashboard() {
  const deals = useCRMStore(s => s.deals);
  const stages = useCRMStore(s => s.stages);

  const stats = useMemo(() => {
    const won = deals.filter(d => d.stage === 'won');
    const lost = deals.filter(d => d.stage === 'lost');
    const active = deals.filter(d => !['won', 'lost'].includes(d.stage));
    return {
      total: deals.length,
      wonDeals: won.length,
      lostDeals: lost.length,
      activeDeals: active.length,
      conversionRate: deals.length ? ((won.length / deals.length) * 100).toFixed(1) : 0,
      pipelineValue: active.reduce((s, d) => s + (d.value || 0), 0),
      wonValue: won.reduce((s, d) => s + (d.value || 0), 0),
    };
  }, [deals]);

  const stageData = stages.map(s => ({
    name: s.title.replace(' 🎉', '').split(' ')[0],
    count: deals.filter(d => d.stage === s.id).length,
    value: deals.filter(d => d.stage === s.id).reduce((sum, d) => sum + (d.value || 0), 0),
    color: s.color,
  })).filter(s => s.count > 0);

  const overdueDeals = deals.filter(d => d.followUpDate && new Date(d.followUpDate) < new Date() && !['won', 'lost'].includes(d.stage));
  const upcomingDeals = deals.filter(d => d.followUpDate && new Date(d.followUpDate) >= new Date()).slice(0, 5);
  const recentDeals = [...deals].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);

  const formatVal = (v) => v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${(v / 1000).toFixed(0)}K`;

  return (
    <div style={{ padding: '24px', overflow: 'auto', height: '100%' }}>
      {/* Greeting */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#f1f1f5', letterSpacing: '-0.5px' }}>
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'} 👋
        </h1>
        <p style={{ fontSize: 14, color: '#5a5a70', marginTop: 4 }}>Here's what's happening with your pipeline today.</p>
      </motion.div>

      {/* Stats grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 14, marginBottom: 24 }}>
        <StatCard label="Pipeline Value" value={formatVal(stats.pipelineValue)} sub={`${stats.activeDeals} active deals`} color="#6366f1" icon={TrendingUp} delay={0.05} />
        <StatCard label="Won Revenue" value={formatVal(stats.wonValue)} sub={`${stats.wonDeals} deals closed`} color="#22c55e" icon={DollarSign} delay={0.1} />
        <StatCard label="Conversion Rate" value={`${stats.conversionRate}%`} sub={`${stats.total} total deals`} color="#f59e0b" icon={Target} delay={0.15} />
        <StatCard label="Overdue Follow-ups" value={overdueDeals.length} sub="Needs attention" color="#ef4444" icon={AlertCircle} delay={0.2} />
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        {/* Bar chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          style={{ background: '#111118', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '20px' }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: '#f1f1f5', marginBottom: 16 }}>Deals per Stage</p>
          <SimpleBarChart data={stageData} />
        </motion.div>

        {/* Donut chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          style={{ background: '#111118', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '20px' }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: '#f1f1f5', marginBottom: 16 }}>Pipeline Distribution</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <SimpleDonut data={stageData} size={150} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {stageData.slice(0, 6).map((s, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: '#8b8ba0', flex: 1 }}>{s.name}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#f1f1f5' }}>{s.count}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Recent & Upcoming */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Recent deals */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
          style={{ background: '#111118', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <p style={{ fontSize: 14, fontWeight: 600, color: '#f1f1f5' }}>Recent Deals</p>
            <Link to="/deals" style={{ fontSize: 12, color: '#6366f1', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>View all <ArrowRight size={12} /></Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recentDeals.map(deal => {
              const stage = stages.find(s => s.id === deal.stage);
              return (
                <motion.div key={deal.id} whileHover={{ x: 4 }} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: 10, cursor: 'pointer', transition: 'background 0.15s' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: `${stage?.color || '#6366f1'}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>
                    {stage?.emoji || '💼'}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#f1f1f5', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{deal.title}</p>
                    <p style={{ fontSize: 11, color: '#5a5a70' }}>{deal.client}</p>
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#818cf8', flexShrink: 0 }}>₹{(deal.value / 1000).toFixed(0)}K</p>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Upcoming follow-ups */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          style={{ background: '#111118', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <p style={{ fontSize: 14, fontWeight: 600, color: '#f1f1f5' }}>Upcoming Follow-ups</p>
            <Link to="/calendar" style={{ fontSize: 12, color: '#6366f1', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>Calendar <ArrowRight size={12} /></Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {upcomingDeals.length === 0 && <p style={{ color: '#3d3d55', fontSize: 13, textAlign: 'center', padding: '30px 0' }}>No upcoming follow-ups 🎉</p>}
            {upcomingDeals.map(deal => (
              <motion.div key={deal.id} whileHover={{ x: 4 }} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: 10, cursor: 'pointer', transition: 'background 0.15s' }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(245,158,11,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Clock size={16} style={{ color: '#f59e0b' }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13, fontWeight: 600, color: '#f1f1f5', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{deal.title}</p>
                  <p style={{ fontSize: 11, color: '#5a5a70' }}>{deal.client}</p>
                </div>
                <p style={{ fontSize: 11, color: '#f59e0b', flexShrink: 0 }}>{new Date(deal.followUpDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
