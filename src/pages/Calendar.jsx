import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Calendar as CalIcon } from 'lucide-react';
import useCRMStore from '../store/useCRMStore';
import DealDetailModal from '../components/DealDetailModal';

const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}

export default function Calendar() {
  const { deals, stages } = useCRMStore();
  const today = new Date();
  const [current, setCurrent] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [selectedDeal, setSelectedDeal] = useState(null);

  const { year, month } = current;
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const getEventsForDay = (day) => {
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const events = [];
    deals.forEach(deal => {
      if (deal.followUpDate === dateStr) events.push({ deal, type: 'followup', color: '#f59e0b', label: '🔔 Follow-up' });
      if (deal.dueDate === dateStr) events.push({ deal, type: 'due', color: '#ef4444', label: '📅 Due' });
    });
    return events;
  };

  const prevMonth = () => setCurrent(c => {
    const d = new Date(c.year, c.month - 1);
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const nextMonth = () => setCurrent(c => {
    const d = new Date(c.year, c.month + 1);
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const isToday = (d) => d && d === today.getDate() && month === today.getMonth() && year === today.getFullYear();

  return (
    <div style={{ padding:'24px', height:'100%', display:'flex', flexDirection:'column' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20, flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:16 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:'rgba(99,102,241,0.15)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <CalIcon size={20} style={{ color:'#818cf8' }} />
          </div>
          <div>
            <h1 style={{ fontSize:22, fontWeight:700, color:'#f1f1f5', letterSpacing:'-0.4px' }}>Calendar</h1>
            <p style={{ fontSize:13, color:'#5a5a70' }}>Follow-ups, deadlines & meetings</p>
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <button className="btn btn-ghost" style={{ padding:'8px 12px' }} onClick={prevMonth}><ChevronLeft size={17} /></button>
          <span style={{ fontSize:16, fontWeight:700, color:'#f1f1f5', minWidth:160, textAlign:'center' }}>{MONTHS[month]} {year}</span>
          <button className="btn btn-ghost" style={{ padding:'8px 12px' }} onClick={nextMonth}><ChevronRight size={17} /></button>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display:'flex', gap:16, marginBottom:16, flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:6 }}><div style={{ width:10, height:10, borderRadius:3, background:'#f59e0b' }}/><span style={{ fontSize:12, color:'#8b8ba0' }}>Follow-up</span></div>
        <div style={{ display:'flex', alignItems:'center', gap:6 }}><div style={{ width:10, height:10, borderRadius:3, background:'#ef4444' }}/><span style={{ fontSize:12, color:'#8b8ba0' }}>Due date</span></div>
      </div>

      {/* Calendar grid */}
      <div style={{ flex:1, background:'#111118', border:'1px solid rgba(255,255,255,0.07)', borderRadius:16, overflow:'hidden', display:'flex', flexDirection:'column' }}>
        {/* Day headers */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', borderBottom:'1px solid rgba(255,255,255,0.07)' }}>
          {DAYS.map(d => (
            <div key={d} style={{ padding:'12px 0', textAlign:'center', fontSize:12, fontWeight:600, color:'#5a5a70', letterSpacing:'0.04em' }}>{d}</div>
          ))}
        </div>

        {/* Weeks */}
        <div style={{ flex:1, overflow:'auto' }}>
          {Array.from({ length: cells.length / 7 }).map((_, wi) => (
            <div key={wi} style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
              {cells.slice(wi*7, wi*7+7).map((day, di) => {
                const events = day ? getEventsForDay(day) : [];
                const today_ = isToday(day);
                return (
                  <div key={di} style={{
                    minHeight:100, padding:'10px 10px 8px',
                    borderRight: di<6 ? '1px solid rgba(255,255,255,0.04)':'none',
                    background: day ? 'transparent' : 'rgba(0,0,0,0.15)',
                    transition:'background 0.15s',
                  }}
                  onMouseEnter={e=>day && (e.currentTarget.style.background='rgba(255,255,255,0.02)')}
                  onMouseLeave={e=>e.currentTarget.style.background='transparent'}
                  >
                    {day && (
                      <>
                        <div style={{
                          width:28, height:28, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
                          background: today_ ? '#6366f1' : 'transparent',
                          color: today_ ? '#fff' : '#8b8ba0',
                          fontSize:13, fontWeight: today_ ? 700 : 500, marginBottom:6,
                        }}>{day}</div>
                        <div style={{ display:'flex', flexDirection:'column', gap:3 }}>
                          {events.map((ev, ei) => (
                            <motion.div
                              key={ei}
                              whileHover={{ scale:1.02 }}
                              onClick={() => setSelectedDeal(ev.deal)}
                              style={{
                                fontSize:10, padding:'3px 7px', borderRadius:6,
                                background:`${ev.color}22`, color:ev.color, fontWeight:600,
                                cursor:'pointer', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
                                border:`1px solid ${ev.color}33`,
                              }}
                            >
                              {ev.label}: {ev.deal.title}
                            </motion.div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {selectedDeal && <DealDetailModal deal={selectedDeal} onClose={() => setSelectedDeal(null)} />}
    </div>
  );
}
