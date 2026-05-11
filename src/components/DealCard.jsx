import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Edit2, Trash2, ExternalLink, Calendar, User, Tag } from 'lucide-react';
import useCRMStore from '../store/useCRMStore';
import DealDetailModal from './DealDetailModal';
import toast from 'react-hot-toast';

const PRIORITY_CFG = {
  urgent: { label:'Urgent', cls:'badge-urgent' },
  high:   { label:'High',   cls:'badge-high'   },
  medium: { label:'Medium', cls:'badge-medium'  },
  low:    { label:'Low',    cls:'badge-low'     },
};

function Avatar({ name, size = 24 }) {
  const initials = name?.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()||'??';
  const colors = ['#6366f1','#8b5cf6','#06b6d4','#10b981','#f59e0b'];
  const color = colors[(name?.charCodeAt(0)||0) % colors.length];
  return (
    <div style={{ width:size, height:size, background:color, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:size*0.38, fontWeight:700, color:'white', flexShrink:0 }}>
      {initials}
    </div>
  );
}

export default function DealCard({ deal, index }) {
  const { deleteDeal } = useCRMStore();
  const [detailOpen, setDetailOpen] = useState(false);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 999 : 'auto',
  };

  const priorityCfg = PRIORITY_CFG[deal.priority] || PRIORITY_CFG.medium;
  const isOverdue = deal.followUpDate && new Date(deal.followUpDate) < new Date();
  const completedTasks = (deal.tasks||[]).filter(t=>t.done).length;
  const totalTasks = (deal.tasks||[]).length;

  const handleDelete = (e) => {
    e.stopPropagation();
    if (confirm(`Delete "${deal.title}"?`)) {
      deleteDeal(deal.id);
      toast.success('Deal deleted');
    }
  };

  return (
    <>
      <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
        <motion.div
          layout
          initial={{ opacity:0, y:12 }}
          animate={{ opacity:1, y:0 }}
          transition={{ delay: index*0.04 }}
          onClick={() => setDetailOpen(true)}
          style={{
            background:'#16161f', border:'1px solid rgba(255,255,255,0.07)', borderRadius:14,
            padding:'14px 14px 12px', cursor:'pointer', userSelect:'none',
            transition:'all 0.18s ease',
          }}
          whileHover={{ y:-3, boxShadow:'0 16px 40px rgba(0,0,0,0.5)', borderColor:'rgba(255,255,255,0.13)' }}
        >
          {/* Header */}
          <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:10 }}>
            <div style={{ flex:1, minWidth:0 }}>
              <p style={{ fontSize:13, fontWeight:600, color:'#f1f1f5', lineHeight:1.4, marginBottom:2, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{deal.title}</p>
              <p style={{ fontSize:11, color:'#5a5a70', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{deal.client}</p>
            </div>
            <span className={priorityCfg.cls} style={{ fontSize:10, padding:'2px 8px', borderRadius:99, fontWeight:600, marginLeft:8, flexShrink:0 }}>
              {priorityCfg.label}
            </span>
          </div>

          {/* Value */}
          <div style={{ fontSize:18, fontWeight:700, color:'#818cf8', marginBottom:10, letterSpacing:'-0.5px' }}>
            ₹{(deal.value||0).toLocaleString('en-IN')}
          </div>

          {/* Service & Due */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
            <span style={{ fontSize:11, background:'rgba(99,102,241,0.1)', color:'#818cf8', padding:'3px 9px', borderRadius:99, fontWeight:500 }}>
              {deal.serviceType}
            </span>
            {deal.dueDate && (
              <div style={{ display:'flex', alignItems:'center', gap:4, fontSize:11, color: isOverdue ? '#f87171':'#5a5a70' }}>
                <Calendar size={11} />
                {new Date(deal.dueDate).toLocaleDateString('en-IN',{month:'short',day:'numeric'})}
              </div>
            )}
          </div>

          {/* Tags */}
          {(deal.tags||[]).length > 0 && (
            <div style={{ display:'flex', gap:4, flexWrap:'wrap', marginBottom:10 }}>
              {deal.tags.slice(0,3).map(tag => (
                <span key={tag} style={{ fontSize:10, background:'rgba(255,255,255,0.05)', color:'#5a5a70', padding:'2px 7px', borderRadius:99 }}>
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Footer */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', borderTop:'1px solid rgba(255,255,255,0.05)', paddingTop:10 }}>
            <div style={{ display:'flex', alignItems:'center', gap:7 }}>
              <Avatar name={deal.owner} size={22} />
              <span style={{ fontSize:11, color:'#8b8ba0' }}>{deal.owner?.split(' ')[0]}</span>
            </div>

            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              {totalTasks > 0 && (
                <span style={{ fontSize:10, color:'#5a5a70' }}>{completedTasks}/{totalTasks} tasks</span>
              )}
              {isOverdue && (
                <span style={{ fontSize:10, background:'rgba(239,68,68,0.15)', color:'#f87171', padding:'2px 7px', borderRadius:99 }}>
                  Overdue
                </span>
              )}
              <button
                onPointerDown={(e) => e.stopPropagation()}
                onClick={handleDelete}
                style={{ background:'none', border:'none', cursor:'pointer', color:'#3d3d55', padding:'2px', borderRadius:6, display:'flex', transition:'color 0.15s' }}
                onMouseEnter={e => e.currentTarget.style.color='#f87171'}
                onMouseLeave={e => e.currentTarget.style.color='#3d3d55'}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          {/* Task progress bar */}
          {totalTasks > 0 && (
            <div className="pipeline-bar" style={{ marginTop:8 }}>
              <div className="pipeline-bar-fill" style={{ width:`${(completedTasks/totalTasks)*100}%`, background:'linear-gradient(90deg,#6366f1,#8b5cf6)' }} />
            </div>
          )}
        </motion.div>
      </div>

      {detailOpen && <DealDetailModal deal={deal} onClose={() => setDetailOpen(false)} />}
    </>
  );
}
