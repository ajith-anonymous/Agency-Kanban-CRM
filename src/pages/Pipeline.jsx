import React, { useState, useCallback } from 'react';
import { DndContext, DragOverlay, closestCorners, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Filter, X, ChevronDown } from 'lucide-react';
import useCRMStore, { STAGES } from '../store/useCRMStore';
import DealCard from '../components/DealCard';
import AddDealModal from '../components/AddDealModal';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';

function StageColumn({ stage, deals }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id });
  const stageValue = deals.reduce((s, d) => s + (d.value || 0), 0);
  const [addOpen, setAddOpen] = useState(false);

  return (
    <div style={{ width: 280, flexShrink: 0, display:'flex', flexDirection:'column', maxHeight:'calc(100vh - 140px)' }}>
      {/* Column header */}
      <div style={{
        padding:'12px 14px', borderRadius:'14px 14px 0 0', marginBottom:0,
        background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.07)',
        borderBottom:'none', display:'flex', alignItems:'center', justifyContent:'space-between',
      }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <span style={{ fontSize:16 }}>{stage.emoji}</span>
          <span style={{ fontSize:13, fontWeight:600, color:'#f1f1f5' }}>{stage.title.replace(' 🎉','')}</span>
          <span style={{ fontSize:11, background:`${stage.color}22`, color:stage.color, padding:'2px 8px', borderRadius:99, fontWeight:700 }}>
            {deals.length}
          </span>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          style={{ background:'none', border:'none', cursor:'pointer', color:'#3d3d55', padding:4, borderRadius:6, display:'flex', transition:'color 0.15s' }}
          onMouseEnter={e=>e.currentTarget.style.color='#818cf8'}
          onMouseLeave={e=>e.currentTarget.style.color='#3d3d55'}
        >
          <Plus size={15} />
        </button>
      </div>

      {/* Value bar */}
      <div style={{ padding:'6px 14px 8px', background:'rgba(255,255,255,0.015)', borderLeft:'1px solid rgba(255,255,255,0.07)', borderRight:'1px solid rgba(255,255,255,0.07)' }}>
        <p style={{ fontSize:11, color:'#5a5a70', fontWeight:500 }}>₹{stageValue.toLocaleString('en-IN')}</p>
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        style={{
          flex:1, overflowY:'auto', padding:'8px', display:'flex', flexDirection:'column', gap:8,
          background: isOver ? 'rgba(99,102,241,0.05)' : 'rgba(255,255,255,0.01)',
          border:'1px solid rgba(255,255,255,0.07)',
          borderTop:'none', borderRadius:'0 0 14px 14px',
          transition:'background 0.2s',
          minHeight: 120,
        }}
      >
        <SortableContext items={deals.map(d=>d.id)} strategy={verticalListSortingStrategy}>
          {deals.map((deal, index) => (
            <DealCard key={deal.id} deal={deal} index={index} />
          ))}
        </SortableContext>
        {deals.length === 0 && (
          <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'24px 12px', color:'#3d3d55' }}>
            <span style={{ fontSize:28, marginBottom:8, opacity:0.4 }}>{stage.emoji}</span>
            <p style={{ fontSize:12, textAlign:'center' }}>Drop deals here</p>
          </div>
        )}
      </div>

      {addOpen && <AddDealModal onClose={() => setAddOpen(false)} initialStage={stage.id} />}
    </div>
  );
}

const OWNERS = ['', 'Meera Sharma', 'Arjun Patel', 'Ravi Kumar', 'Ananya Iyer'];
const PRIORITIES = ['', 'urgent', 'high', 'medium', 'low'];
const SERVICES = ['', 'Branding', 'Web Development', 'UI/UX Design', 'Marketing', 'SaaS Development', 'SEO', 'Consulting', 'Content'];

export default function Pipeline() {
  const { stages, getStageDeals, moveDeal, filters, setFilter, clearFilters } = useCRMStore();
  const deals = useCRMStore(s => s.deals);
  const [activeId, setActiveId] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  // Given any ID (stage OR deal), find the stage ID it belongs to
  const resolveStageId = useCallback((id) => {
    const stageIds = stages.map(s => s.id);
    if (stageIds.includes(id)) return id; // it's already a stage ID
    // it's a deal ID — find which stage owns it
    const deal = deals.find(d => d.id === id);
    return deal?.stage || null;
  }, [stages, deals]);

  const handleDragStart = ({ active }) => setActiveId(active.id);

  const handleDragEnd = ({ active, over }) => {
    setActiveId(null);
    if (!over) return;

    const fromStage = resolveStageId(active.id);
    const toStage = resolveStageId(over.id);

    if (!fromStage || !toStage || fromStage === toStage) return;

    moveDeal(active.id, toStage);

    if (toStage === 'won') {
      confetti({ particleCount:150, spread:80, origin:{y:0.6}, colors:['#6366f1','#8b5cf6','#22c55e','#f59e0b','#06b6d4'] });
      toast.success("🏆 Deal Won! Congratulations!", { duration: 4000 });
    } else if (toStage === 'lost') {
      toast.error("Deal marked as Lost");
    } else {
      toast.success(`Moved to ${stages.find(s=>s.id===toStage)?.title || toStage}`);
    }
  };

  const activeFiltersCount = Object.values(filters).filter(Boolean).length;
  const activeDeal = activeId ? deals.find(d => d.id === activeId) : null;

  return (
    <div style={{ padding:'20px', height:'100%', display:'flex', flexDirection:'column' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16, flexShrink:0 }}>
        <div>
          <h1 style={{ fontSize:22, fontWeight:700, color:'#f1f1f5', letterSpacing:'-0.4px' }}>Pipeline</h1>
          <p style={{ fontSize:13, color:'#5a5a70', marginTop:2 }}>Drag & drop deals between stages</p>
        </div>
        <div style={{ display:'flex', gap:10 }}>
          <button className="btn btn-ghost" onClick={() => setShowFilters(p=>!p)} style={{ position:'relative' }}>
            <Filter size={15} /> Filters
            {activeFiltersCount > 0 && (
              <span style={{ background:'#6366f1', color:'white', fontSize:10, fontWeight:700, borderRadius:'50%', width:17, height:17, display:'inline-flex', alignItems:'center', justifyContent:'center' }}>{activeFiltersCount}</span>
            )}
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height:0, opacity:0 }}
            animate={{ height:'auto', opacity:1 }}
            exit={{ height:0, opacity:0 }}
            style={{ overflow:'hidden', marginBottom:14, flexShrink:0 }}
          >
            <div style={{ display:'flex', gap:10, padding:'14px', background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:14, flexWrap:'wrap', alignItems:'center' }}>
              <select className="input" style={{ width:160, height:36, fontSize:13 }} value={filters.owner} onChange={e=>setFilter('owner',e.target.value)}>
                <option value="">All Owners</option>
                {OWNERS.filter(Boolean).map(o=><option key={o}>{o}</option>)}
              </select>
              <select className="input" style={{ width:140, height:36, fontSize:13 }} value={filters.priority} onChange={e=>setFilter('priority',e.target.value)}>
                <option value="">All Priorities</option>
                {PRIORITIES.filter(Boolean).map(p=><option key={p} style={{textTransform:'capitalize'}}>{p}</option>)}
              </select>
              <select className="input" style={{ width:180, height:36, fontSize:13 }} value={filters.serviceType} onChange={e=>setFilter('serviceType',e.target.value)}>
                <option value="">All Services</option>
                {SERVICES.filter(Boolean).map(s=><option key={s}>{s}</option>)}
              </select>
              {activeFiltersCount > 0 && (
                <button className="btn btn-ghost" style={{ fontSize:13, color:'#f87171' }} onClick={clearFilters}><X size={14} /> Clear</button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Board */}
      <div style={{ flex:1, overflowX:'auto', overflowY:'hidden' }}>
        <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <div style={{ display:'flex', gap:14, alignItems:'flex-start', padding:'4px 2px 20px', minWidth:'max-content', height:'100%' }}>
            {stages.map(stage => (
              <StageColumn key={stage.id} stage={stage} deals={getStageDeals(stage.id)} />
            ))}
          </div>

          <DragOverlay>
            {activeDeal && (
              <div style={{ opacity:0.95, transform:'rotate(2deg)', boxShadow:'0 24px 60px rgba(0,0,0,0.6)' }}>
                <div style={{ background:'#1c1c28', border:'1px solid rgba(99,102,241,0.4)', borderRadius:14, padding:'14px', minWidth:260, pointerEvents:'none' }}>
                  <p style={{ fontSize:13, fontWeight:700, color:'#f1f1f5', marginBottom:4 }}>{activeDeal.title}</p>
                  <p style={{ fontSize:11, color:'#5a5a70', marginBottom:8 }}>{activeDeal.client}</p>
                  <p style={{ fontSize:17, fontWeight:800, color:'#818cf8' }}>₹{(activeDeal.value||0).toLocaleString('en-IN')}</p>
                </div>
              </div>
            )}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}
