import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import useCRMStore, { STAGES } from '../store/useCRMStore';

/* Simple animated bar chart */
function BarChartSimple({ data, height = 200, horizontal = false }) {
  const maxVal = Math.max(...data.map(d => d.value), 1);

  if (horizontal) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {data.map((d, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 11, color: '#8b8ba0', width: 100, textAlign: 'right', flexShrink: 0 }}>{d.name}</span>
            <div style={{ flex: 1, height: 24, background: 'rgba(255,255,255,0.04)', borderRadius: 6, overflow: 'hidden' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(d.value / maxVal) * 100}%` }}
                transition={{ delay: i * 0.08, duration: 0.6, ease: 'easeOut' }}
                style={{ height: '100%', borderRadius: 6, background: d.color || '#8b5cf6', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 8 }}
              >
                <span style={{ fontSize: 10, fontWeight: 700, color: 'white' }}>₹{(d.value / 1000).toFixed(0)}K</span>
              </motion.div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 8, height, padding: '0 8px' }}>
      {data.map((d, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1, maxWidth: 50 }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: d.color || '#818cf8' }}>{d.value}</span>
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: `${(d.value / maxVal) * (height - 50)}px` }}
            transition={{ delay: i * 0.06, duration: 0.6, ease: 'easeOut' }}
            style={{ width: '100%', minHeight: 4, borderRadius: '6px 6px 2px 2px', background: d.color || '#6366f1' }}
          />
          <span style={{ fontSize: 9, color: '#5a5a70', textAlign: 'center', lineHeight: 1.2 }}>{d.name}</span>
        </div>
      ))}
    </div>
  );
}

/* Simple donut chart */
function DonutChart({ data, size = 150 }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const cx = size / 2, cy = size / 2, r = size * 0.35, strokeW = size * 0.13;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth={strokeW} />
      {data.map((d, i) => {
        const pct = d.value / total;
        const dash = circumference * pct;
        const gap = circumference - dash;
        const el = (
          <motion.circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={d.color || '#6366f1'} strokeWidth={strokeW}
            strokeDasharray={`${dash} ${gap}`} strokeDashoffset={-offset} strokeLinecap="round"
            transform={`rotate(-90 ${cx} ${cy})`}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.1, duration: 0.5 }}
          />
        );
        offset += dash;
        return el;
      })}
      <text x={cx} y={cy - 4} textAnchor="middle" fill="#f1f1f5" fontSize={18} fontWeight={800}>{total}</text>
      <text x={cx} y={cy + 14} textAnchor="middle" fill="#5a5a70" fontSize={10}>deals</text>
    </svg>
  );
}

/* Area sparkline */
function Sparkline({ data, color = '#6366f1', height = 80, width = 300 }) {
  const maxVal = Math.max(...data.map(d => d.value), 1);
  const points = data.map((d, i) => ({
    x: (i / (data.length - 1 || 1)) * width,
    y: height - (d.value / maxVal) * (height - 10) - 5,
  }));
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={`grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.25} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <motion.path d={areaPath} fill={`url(#grad-${color.replace('#', '')})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} />
      <motion.path d={linePath} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 1.2, ease: 'easeOut' }} />
      {points.map((p, i) => (
        <motion.circle key={i} cx={p.x} cy={p.y} r={3} fill={color}
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6 + i * 0.1 }} />
      ))}
    </svg>
  );
}

export default function Analytics() {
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
    value: deals.filter(d => d.stage === s.id).length,
    color: s.color,
  })).filter(s => s.value > 0);

  const serviceData = ['Branding', 'Web Development', 'UI/UX Design', 'Marketing', 'SaaS Development', 'SEO', 'Consulting'].map(svc => ({
    name: svc,
    value: deals.filter(d => d.serviceType === svc).reduce((s, d) => s + (d.value || 0), 0),
    color: ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#f97316', '#ec4899'][['Branding', 'Web Development', 'UI/UX Design', 'Marketing', 'SaaS Development', 'SEO', 'Consulting'].indexOf(svc)],
  })).filter(s => s.value > 0);

  const ownerData = ['Meera Sharma', 'Arjun Patel', 'Ravi Kumar', 'Ananya Iyer'].map(o => ({
    name: o.split(' ')[0],
    deals: deals.filter(d => d.owner === o).length,
    value: deals.filter(d => d.owner === o).reduce((s, d) => s + (d.value || 0), 0),
    won: deals.filter(d => d.owner === o && d.stage === 'won').length,
  })).filter(o => o.deals > 0);

  const monthlyData = useMemo(() => Array.from({ length: 6 }).map((_, i) => {
    const d = new Date(); d.setMonth(d.getMonth() - 5 + i);
    // Use a deterministic value based on deals count + index
    return { name: d.toLocaleString('en-IN', { month: 'short' }), value: Math.max(1, Math.floor(deals.length * (i + 1) / 4)) };
  }), [deals.length]);

  const priorityData = [
    { name: 'Urgent', value: deals.filter(d => d.priority === 'urgent').length, color: '#ef4444' },
    { name: 'High', value: deals.filter(d => d.priority === 'high').length, color: '#f97316' },
    { name: 'Medium', value: deals.filter(d => d.priority === 'medium').length, color: '#f59e0b' },
    { name: 'Low', value: deals.filter(d => d.priority === 'low').length, color: '#22c55e' },
  ].filter(d => d.value > 0);

  const cardStyle = { background: '#111118', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: '20px' };

  return (
    <div style={{ padding: '24px', height: '100%', overflow: 'auto' }}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: '#f1f1f5', marginBottom: 6, letterSpacing: '-0.4px' }}>Analytics</h1>
        <p style={{ fontSize: 13, color: '#5a5a70', marginBottom: 24 }}>Performance insights for your agency pipeline</p>
      </motion.div>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Total Deals', value: stats.total, color: '#6366f1' },
          { label: 'Active Pipeline', value: `₹${(stats.pipelineValue / 100000).toFixed(1)}L`, color: '#8b5cf6' },
          { label: 'Won Revenue', value: `₹${(stats.wonValue / 100000).toFixed(1)}L`, color: '#22c55e' },
          { label: 'Win Rate', value: `${stats.conversionRate}%`, color: '#f59e0b' },
        ].map((k, i) => (
          <motion.div key={k.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            style={{ ...cardStyle, borderColor: `${k.color}33` }}>
            <p style={{ fontSize: 11, color: '#5a5a70', fontWeight: 500, marginBottom: 8, letterSpacing: '0.04em' }}>{k.label}</p>
            <p style={{ fontSize: 28, fontWeight: 800, color: k.color, letterSpacing: '-1px' }}>{k.value}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        {/* Monthly trend (sparkline) */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} style={cardStyle}>
          <p style={{ fontSize: 14, fontWeight: 600, color: '#f1f1f5', marginBottom: 4 }}>Monthly Deal Trend</p>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            {monthlyData.map((d, i) => <span key={i} style={{ fontSize: 10, color: '#5a5a70' }}>{d.name}</span>)}
          </div>
          <Sparkline data={monthlyData} color="#6366f1" height={100} />
        </motion.div>

        {/* Pipeline by stage */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} style={cardStyle}>
          <p style={{ fontSize: 14, fontWeight: 600, color: '#f1f1f5', marginBottom: 16 }}>Pipeline by Stage</p>
          <BarChartSimple data={stageData} height={200} />
        </motion.div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Service revenue */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} style={cardStyle}>
          <p style={{ fontSize: 14, fontWeight: 600, color: '#f1f1f5', marginBottom: 16 }}>Revenue by Service</p>
          <BarChartSimple data={serviceData} horizontal height={200} />
        </motion.div>

        {/* Team performance */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} style={cardStyle}>
          <p style={{ fontSize: 14, fontWeight: 600, color: '#f1f1f5', marginBottom: 16 }}>Team Performance</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {ownerData.map(o => (
              <div key={o.name} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', background: 'rgba(255,255,255,0.02)', borderRadius: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(99,102,241,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, color: '#818cf8', flexShrink: 0 }}>
                  {o.name[0]}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 13, fontWeight: 600, color: '#f1f1f5', marginBottom: 4 }}>{o.name}</p>
                  <div className="pipeline-bar">
                    <motion.div className="pipeline-bar-fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${(o.deals / (deals.length || 1)) * 100}%` }}
                      transition={{ duration: 0.8 }}
                      style={{ background: 'linear-gradient(90deg,#6366f1,#8b5cf6)' }}
                    />
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <p style={{ fontSize: 12, fontWeight: 700, color: '#818cf8' }}>{o.deals} deals</p>
                  <p style={{ fontSize: 11, color: '#22c55e' }}>{o.won} won</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Priority breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16 }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} style={cardStyle}>
          <p style={{ fontSize: 14, fontWeight: 600, color: '#f1f1f5', marginBottom: 16 }}>Priority Distribution</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <DonutChart data={priorityData} size={130} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {priorityData.map((p, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 3, background: p.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: '#8b8ba0', flex: 1 }}>{p.name}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#f1f1f5' }}>{p.value}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Quick metrics */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} style={cardStyle}>
          <p style={{ fontSize: 14, fontWeight: 600, color: '#f1f1f5', marginBottom: 16 }}>Quick Metrics</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              { label: 'Avg Deal Value', value: `₹${deals.length ? ((deals.reduce((s, d) => s + (d.value || 0), 0) / deals.length) / 1000).toFixed(0) : 0}K`, color: '#6366f1' },
              { label: 'Largest Deal', value: `₹${(Math.max(...deals.map(d => d.value || 0)) / 1000).toFixed(0)}K`, color: '#8b5cf6' },
              { label: 'Active Tasks', value: deals.reduce((s, d) => s + (d.tasks || []).filter(t => !t.done).length, 0), color: '#f59e0b' },
              { label: 'Completed Tasks', value: deals.reduce((s, d) => s + (d.tasks || []).filter(t => t.done).length, 0), color: '#22c55e' },
            ].map((m, i) => (
              <div key={i} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 12, padding: '14px 16px' }}>
                <p style={{ fontSize: 11, color: '#5a5a70', marginBottom: 6 }}>{m.label}</p>
                <p style={{ fontSize: 20, fontWeight: 800, color: m.color }}>{m.value}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
