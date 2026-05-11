import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Filter, X, Trash2, Edit2, ExternalLink } from 'lucide-react';
import useCRMStore, { STAGES } from '../store/useCRMStore';
import DealDetailModal from '../components/DealDetailModal';
import toast from 'react-hot-toast';

const PRIORITY_CFG = {
  urgent: { label:'Urgent', color:'#f87171', bg:'rgba(239,68,68,0.1)' },
  high:   { label:'High',   color:'#fb923c', bg:'rgba(249,115,22,0.1)' },
  medium: { label:'Medium', color:'#fbbf24', bg:'rgba(245,158,11,0.1)' },
  low:    { label:'Low',    color:'#4ade80', bg:'rgba(34,197,94,0.1)'  },
};

const OWNERS = ['Meera Sharma','Arjun Patel','Ravi Kumar','Ananya Iyer'];
const SERVICES = ['Branding','Web Development','UI/UX Design','Marketing','SaaS Development','SEO','Consulting','Content'];

export default function Deals() {
  const { deals, deleteDeal, filters, setFilter, clearFilters, stages } = useCRMStore();
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [localSearch, setLocalSearch] = useState(filters.search||'');

  const handleSearch = (v) => { setLocalSearch(v); setFilter('search', v); };

  const filtered = deals.filter(d => {
    if (filters.owner && d.owner !== filters.owner) return false;
    if (filters.priority && d.priority !== filters.priority) return false;
    if (filters.serviceType && d.serviceType !== filters.serviceType) return false;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      if (!d.title.toLowerCase().includes(q) && !(d.client||'').toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const activeFilters = Object.values(filters).filter(Boolean).length;

  return (
    <div style={{ padding:'24px', height:'100%', display:'flex', flexDirection:'column' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20, flexShrink:0 }}>
        <div>
          <h1 style={{ fontSize:22, fontWeight:700, color:'#f1f1f5', letterSpacing:'-0.4px' }}>All Deals</h1>
          <p style={{ fontSize:13, color:'#5a5a70', marginTop:2 }}>{filtered.length} deals</p>
        </div>
        <div style={{ display:'flex', gap:10, alignItems:'center' }}>
          <div style={{ position:'relative' }}>
            <Search size={14} style={{ position:'absolute', left:11, top:'50%', transform:'translateY(-50%)', color:'#5a5a70' }} />
            <input
              className="input"
              style={{ paddingLeft:34, width:220, height:36, fontSize:13 }}
              placeholder="Search deals..."
              value={localSearch}
              onChange={e => handleSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Filter row */}
      <div style={{ display:'flex', gap:10, marginBottom:16, flexShrink:0, flexWrap:'wrap', alignItems:'center' }}>
        <select className="input" style={{ width:160, height:36, fontSize:13 }} value={filters.owner} onChange={e=>setFilter('owner',e.target.value)}>
          <option value="">All Owners</option>
          {OWNERS.map(o=><option key={o}>{o}</option>)}
        </select>
        <select className="input" style={{ width:140, height:36, fontSize:13 }} value={filters.priority} onChange={e=>setFilter('priority',e.target.value)}>
          <option value="">All Priorities</option>
          {['urgent','high','medium','low'].map(p=><option key={p} style={{textTransform:'capitalize'}}>{p}</option>)}
        </select>
        <select className="input" style={{ width:180, height:36, fontSize:13 }} value={filters.serviceType} onChange={e=>setFilter('serviceType',e.target.value)}>
          <option value="">All Services</option>
          {SERVICES.map(s=><option key={s}>{s}</option>)}
        </select>
        <select className="input" style={{ width:180, height:36, fontSize:13 }} value={filters.stage||''} onChange={e=>setFilter('stage',e.target.value)}>
          <option value="">All Stages</option>
          {stages.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        {activeFilters>0 && <button className="btn btn-ghost" style={{ height:36, fontSize:13, color:'#f87171' }} onClick={clearFilters}><X size={14}/> Clear</button>}
      </div>

      {/* Table */}
      <div style={{ flex:1, overflow:'auto', background:'#111118', border:'1px solid rgba(255,255,255,0.07)', borderRadius:16 }}>
        <table style={{ width:'100%', borderCollapse:'collapse', minWidth:900 }}>
          <thead>
            <tr style={{ borderBottom:'1px solid rgba(255,255,255,0.06)' }}>
              {['Deal','Client','Value','Stage','Owner','Priority','Service','Due Date',''].map(h => (
                <th key={h} style={{ padding:'13px 16px', textAlign:'left', fontSize:11, fontWeight:600, color:'#5a5a70', letterSpacing:'0.05em', whiteSpace:'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((deal, i) => {
              const stage = stages.find(s=>s.id===deal.stage);
              const pCfg = PRIORITY_CFG[deal.priority]||PRIORITY_CFG.medium;
              return (
                <motion.tr
                  key={deal.id}
                  initial={{ opacity:0, x:-10 }}
                  animate={{ opacity:1, x:0 }}
                  transition={{ delay: i*0.03 }}
                  onClick={() => setSelectedDeal(deal)}
                  style={{ borderBottom:'1px solid rgba(255,255,255,0.04)', cursor:'pointer', transition:'background 0.15s' }}
                  onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,0.025)'}
                  onMouseLeave={e=>e.currentTarget.style.background='transparent'}
                >
                  <td style={{ padding:'13px 16px', fontSize:13, fontWeight:600, color:'#f1f1f5', maxWidth:180 }}>
                    <p style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{deal.title}</p>
                  </td>
                  <td style={{ padding:'13px 16px', fontSize:13, color:'#8b8ba0' }}>{deal.client}</td>
                  <td style={{ padding:'13px 16px', fontSize:13, fontWeight:700, color:'#818cf8', whiteSpace:'nowrap' }}>₹{(deal.value||0).toLocaleString('en-IN')}</td>
                  <td style={{ padding:'13px 16px' }}>
                    <span style={{ fontSize:11, padding:'3px 10px', borderRadius:99, background:`${stage?.color||'#6366f1'}22`, color:stage?.color||'#818cf8', fontWeight:600, whiteSpace:'nowrap' }}>
                      {stage?.emoji} {stage?.title?.replace(' 🎉','') || deal.stage}
                    </span>
                  </td>
                  <td style={{ padding:'13px 16px', fontSize:13, color:'#8b8ba0', whiteSpace:'nowrap' }}>{deal.owner?.split(' ')[0]}</td>
                  <td style={{ padding:'13px 16px' }}>
                    <span style={{ fontSize:11, padding:'3px 10px', borderRadius:99, background:pCfg.bg, color:pCfg.color, fontWeight:600, textTransform:'capitalize' }}>{deal.priority}</span>
                  </td>
                  <td style={{ padding:'13px 16px', fontSize:12, color:'#5a5a70' }}>{deal.serviceType}</td>
                  <td style={{ padding:'13px 16px', fontSize:12, color:'#5a5a70', whiteSpace:'nowrap' }}>
                    {deal.dueDate ? new Date(deal.dueDate).toLocaleDateString('en-IN',{month:'short',day:'numeric'}) : '—'}
                  </td>
                  <td style={{ padding:'13px 16px' }}>
                    <button
                      onClick={e => { e.stopPropagation(); if(confirm(`Delete "${deal.title}"?`)) { deleteDeal(deal.id); toast.success('Deleted'); } }}
                      style={{ background:'none', border:'none', cursor:'pointer', color:'#3d3d55', padding:'4px 6px', borderRadius:6, display:'flex', transition:'color 0.15s' }}
                      onMouseEnter={e=>e.currentTarget.style.color='#f87171'}
                      onMouseLeave={e=>e.currentTarget.style.color='#3d3d55'}
                    ><Trash2 size={14}/></button>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div style={{ padding:'60px 0', textAlign:'center', color:'#3d3d55' }}>
            <p style={{ fontSize:32, marginBottom:12 }}>🔍</p>
            <p style={{ fontSize:15, fontWeight:600, color:'#5a5a70' }}>No deals found</p>
            <p style={{ fontSize:13, marginTop:6 }}>Try adjusting your filters</p>
          </div>
        )}
      </div>

      {selectedDeal && <DealDetailModal deal={selectedDeal} onClose={() => setSelectedDeal(null)} />}
    </div>
  );
}
