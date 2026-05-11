import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Edit2, Save, Plus, Check, Trash2, Mail, Phone, Calendar, Tag, DollarSign, Activity, CheckSquare, MessageSquare, ArrowRight } from 'lucide-react';
import useCRMStore, { STAGES } from '../store/useCRMStore';
import toast from 'react-hot-toast';

function Avatar({ name, size = 32 }) {
  const initials = name?.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()||'??';
  const colors = ['#6366f1','#8b5cf6','#06b6d4','#10b981','#f59e0b'];
  const color = colors[(name?.charCodeAt(0)||0) % colors.length];
  return (
    <div style={{ width:size, height:size, background:color, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:size*0.38, fontWeight:700, color:'white', flexShrink:0 }}>
      {initials}
    </div>
  );
}

const PAYMENT_COLORS = { pending:'#f59e0b', partial:'#6366f1', paid:'#22c55e' };
const ACTIVITY_ICONS = { note:'📝', call:'📞', proposal:'📄', stage_change:'🔄', meeting:'🗓️' };

export default function DealDetailModal({ deal, onClose }) {
  const { updateDeal, addActivity, toggleTask, addTask, moveDeal } = useCRMStore();
  const [tab, setTab] = useState('overview');
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: deal.title, client: deal.client, value: deal.value, notes: deal.notes });
  const [newNote, setNewNote] = useState('');
  const [newTask, setNewTask] = useState('');

  const saveEdit = () => {
    updateDeal(deal.id, { ...editForm, value: parseFloat(editForm.value)||0 });
    toast.success('Deal updated');
    setEditing(false);
  };

  const addNote = () => {
    if (!newNote.trim()) return;
    addActivity(deal.id, { type:'note', text: newNote, user: 'Meera Sharma' });
    toast.success('Note added');
    setNewNote('');
  };

  const addTaskItem = () => {
    if (!newTask.trim()) return;
    addTask(deal.id, newTask);
    setNewTask('');
  };

  const completedTasks = (deal.tasks||[]).filter(t=>t.done).length;
  const payColor = PAYMENT_COLORS[deal.paymentStatus] || '#5a5a70';

  const TABS = ['overview','activity','tasks','contact'];

  return (
    <div className="modal-overlay" onClick={(e) => e.target===e.currentTarget && onClose()}>
      <motion.div
        initial={{ x:80, opacity:0 }}
        animate={{ x:0, opacity:1 }}
        exit={{ x:80, opacity:0 }}
        transition={{ type:'spring', stiffness:350, damping:32 }}
        style={{
          position:'fixed', right:0, top:0, bottom:0,
          width: Math.min(560, window.innerWidth),
          background:'#111118', borderLeft:'1px solid rgba(255,255,255,0.08)',
          display:'flex', flexDirection:'column', zIndex:200, overflowY:'auto',
        }}
      >
        {/* Top header */}
        <div style={{ padding:'20px 22px 16px', borderBottom:'1px solid rgba(255,255,255,0.07)', flexShrink:0 }}>
          <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:14 }}>
            <div style={{ flex:1, minWidth:0 }}>
              {editing ? (
                <input className="input" style={{ fontSize:17, fontWeight:700, marginBottom:6 }} value={editForm.title} onChange={e=>setEditForm(p=>({...p,title:e.target.value}))} autoFocus />
              ) : (
                <h2 style={{ fontSize:18, fontWeight:700, color:'#f1f1f5', marginBottom:4 }}>{deal.title}</h2>
              )}
              <p style={{ fontSize:13, color:'#5a5a70' }}>{deal.client}</p>
            </div>
            <div style={{ display:'flex', gap:8, marginLeft:12 }}>
              {editing ? (
                <button className="btn btn-primary" style={{ padding:'7px 14px', fontSize:13 }} onClick={saveEdit}><Save size={14} /> Save</button>
              ) : (
                <button className="btn btn-ghost" style={{ padding:'7px 12px', fontSize:13 }} onClick={()=>setEditing(true)}><Edit2 size={14} /> Edit</button>
              )}
              <button className="btn btn-ghost" style={{ padding:'7px 10px' }} onClick={onClose}><X size={16} /></button>
            </div>
          </div>

          {/* Meta row */}
          <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
            <span style={{ fontSize:20, fontWeight:800, color:'#818cf8', letterSpacing:'-0.5px' }}>
              ₹{(deal.value||0).toLocaleString('en-IN')}
            </span>
            <span style={{ fontSize:12, padding:'4px 10px', borderRadius:99, background:'rgba(255,255,255,0.06)', color:'#8b8ba0', alignSelf:'center' }}>
              {deal.serviceType}
            </span>
            <span style={{ fontSize:12, padding:'4px 10px', borderRadius:99, background:`rgba(${payColor==='#22c55e'?'34,197,94':payColor==='#6366f1'?'99,102,241':'245,158,11'},0.15)`, color:payColor, alignSelf:'center', fontWeight:600 }}>
              {deal.paymentStatus}
            </span>
          </div>
        </div>

        {/* Stage selector */}
        <div style={{ padding:'12px 22px', borderBottom:'1px solid rgba(255,255,255,0.06)', overflowX:'auto', display:'flex', gap:6, flexShrink:0 }}>
          {STAGES.map(s => (
            <button
              key={s.id}
              onClick={() => { moveDeal(deal.id, s.id); toast.success(`Moved to ${s.title}`); }}
              style={{
                flexShrink:0, fontSize:11, padding:'5px 12px', borderRadius:99, cursor:'pointer', fontWeight:600,
                border:`1px solid ${deal.stage===s.id ? s.color : 'rgba(255,255,255,0.07)'}`,
                background: deal.stage===s.id ? `${s.color}22` : 'transparent',
                color: deal.stage===s.id ? s.color : '#5a5a70',
                transition:'all 0.15s',
              }}
            >{s.emoji} {s.title}</button>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', gap:0, borderBottom:'1px solid rgba(255,255,255,0.06)', padding:'0 22px', flexShrink:0 }}>
          {TABS.map(t => (
            <button key={t} onClick={()=>setTab(t)} style={{
              padding:'12px 16px', fontSize:13, fontWeight:500, cursor:'pointer', border:'none', background:'none',
              color: tab===t ? '#818cf8' : '#5a5a70', borderBottom: tab===t ? '2px solid #6366f1' : '2px solid transparent',
              textTransform:'capitalize', transition:'all 0.15s',
            }}>{t}</button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex:1, overflow:'auto', padding:'20px 22px' }}>
          {tab==='overview' && (
            <div style={{ display:'flex', flexDirection:'column', gap:18 }}>
              {editing ? (
                <div>
                  <label style={{ fontSize:12, color:'#5a5a70', marginBottom:6, display:'block' }}>Budget (₹)</label>
                  <input className="input" type="number" value={editForm.value} onChange={e=>setEditForm(p=>({...p,value:e.target.value}))} />
                </div>
              ) : null}

              {/* Key info */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                {[
                  { label:'Owner', value:deal.owner },
                  { label:'Priority', value: deal.priority, upper:true },
                  { label:'Due Date', value: deal.dueDate ? new Date(deal.dueDate).toLocaleDateString('en-IN') : '—' },
                  { label:'Follow-Up', value: deal.followUpDate ? new Date(deal.followUpDate).toLocaleDateString('en-IN') : '—' },
                ].map(item => (
                  <div key={item.label} style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.06)', borderRadius:12, padding:'12px 14px' }}>
                    <p style={{ fontSize:11, color:'#5a5a70', marginBottom:4, fontWeight:500 }}>{item.label}</p>
                    <p style={{ fontSize:13, color:'#f1f1f5', fontWeight:600, textTransform: item.upper?'capitalize':'none' }}>{item.value}</p>
                  </div>
                ))}
              </div>

              {/* Tags */}
              {(deal.tags||[]).length > 0 && (
                <div>
                  <p style={{ fontSize:11, color:'#5a5a70', marginBottom:8, fontWeight:600, letterSpacing:'0.06em' }}>TAGS</p>
                  <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                    {deal.tags.map(tag => (
                      <span key={tag} style={{ fontSize:12, background:'rgba(99,102,241,0.1)', color:'#818cf8', padding:'4px 10px', borderRadius:99 }}>#{tag}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes */}
              <div>
                <p style={{ fontSize:11, color:'#5a5a70', marginBottom:8, fontWeight:600, letterSpacing:'0.06em' }}>NOTES</p>
                {editing ? (
                  <textarea className="input" rows={4} value={editForm.notes} onChange={e=>setEditForm(p=>({...p,notes:e.target.value}))} style={{ resize:'vertical', fontFamily:'inherit' }} />
                ) : (
                  <p style={{ fontSize:13, color:'#8b8ba0', lineHeight:1.7, background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.05)', borderRadius:12, padding:'14px' }}>
                    {deal.notes || 'No notes yet.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {tab==='activity' && (
            <div>
              <div style={{ display:'flex', gap:10, marginBottom:16 }}>
                <input className="input" placeholder="Add a note or activity..." value={newNote} onChange={e=>setNewNote(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addNote()} />
                <button className="btn btn-primary" onClick={addNote} style={{ flexShrink:0 }}>Add</button>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {[...(deal.activities||[])].reverse().map(act => (
                  <div key={act.id} style={{ display:'flex', gap:12, alignItems:'flex-start', padding:'12px 14px', background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.05)', borderRadius:12 }}>
                    <span style={{ fontSize:18 }}>{ACTIVITY_ICONS[act.type]||'📌'}</span>
                    <div>
                      <p style={{ fontSize:13, color:'#f1f1f5', lineHeight:1.5 }}>{act.text}</p>
                      <p style={{ fontSize:11, color:'#3d3d55', marginTop:4 }}>{act.user} · {new Date(act.timestamp).toLocaleString('en-IN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</p>
                    </div>
                  </div>
                ))}
                {!(deal.activities||[]).length && <p style={{ color:'#3d3d55', fontSize:13, textAlign:'center', padding:'40px 0' }}>No activity yet</p>}
              </div>
            </div>
          )}

          {tab==='tasks' && (
            <div>
              <div style={{ display:'flex', gap:10, marginBottom:16 }}>
                <input className="input" placeholder="Add a task..." value={newTask} onChange={e=>setNewTask(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addTaskItem()} />
                <button className="btn btn-primary" onClick={addTaskItem} style={{ flexShrink:0 }}>Add</button>
              </div>
              <p style={{ fontSize:12, color:'#5a5a70', marginBottom:12 }}>{completedTasks}/{(deal.tasks||[]).length} completed</p>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {(deal.tasks||[]).map(task => (
                  <div key={task.id} onClick={() => toggleTask(deal.id, task.id)} style={{
                    display:'flex', alignItems:'center', gap:12, padding:'11px 14px',
                    background: task.done ? 'rgba(34,197,94,0.05)' : 'rgba(255,255,255,0.02)',
                    border:`1px solid ${task.done ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.05)'}`,
                    borderRadius:12, cursor:'pointer', transition:'all 0.15s',
                  }}>
                    <div style={{ width:20, height:20, borderRadius:6, border:`2px solid ${task.done ? '#22c55e':'rgba(255,255,255,0.2)'}`, background: task.done ? '#22c55e':'transparent', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, transition:'all 0.15s' }}>
                      {task.done && <Check size={12} color="white" strokeWidth={3} />}
                    </div>
                    <span style={{ fontSize:13, color: task.done ? '#5a5a70':'#f1f1f5', textDecoration: task.done ? 'line-through':'none', transition:'all 0.15s' }}>{task.text}</span>
                  </div>
                ))}
                {!(deal.tasks||[]).length && <p style={{ color:'#3d3d55', fontSize:13, textAlign:'center', padding:'40px 0' }}>No tasks yet</p>}
              </div>
            </div>
          )}

          {tab==='contact' && (
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {deal.contact?.name && (
                <div style={{ display:'flex', gap:14, alignItems:'center', padding:'16px', background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.06)', borderRadius:14 }}>
                  <Avatar name={deal.contact.name} size={44} />
                  <div>
                    <p style={{ fontSize:15, fontWeight:600, color:'#f1f1f5' }}>{deal.contact.name}</p>
                    <p style={{ fontSize:12, color:'#5a5a70', marginTop:2 }}>Primary Contact</p>
                  </div>
                </div>
              )}
              {deal.contact?.email && (
                <a href={`mailto:${deal.contact.email}`} style={{ display:'flex', gap:12, alignItems:'center', padding:'14px', background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.06)', borderRadius:12, textDecoration:'none', color:'#f1f1f5', transition:'all 0.15s' }}>
                  <Mail size={18} style={{ color:'#6366f1' }} />
                  <span style={{ fontSize:13 }}>{deal.contact.email}</span>
                </a>
              )}
              {deal.contact?.phone && (
                <a href={`tel:${deal.contact.phone}`} style={{ display:'flex', gap:12, alignItems:'center', padding:'14px', background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.06)', borderRadius:12, textDecoration:'none', color:'#f1f1f5', transition:'all 0.15s' }}>
                  <Phone size={18} style={{ color:'#22c55e' }} />
                  <span style={{ fontSize:13 }}>{deal.contact.phone}</span>
                </a>
              )}
              {!deal.contact?.name && <p style={{ color:'#3d3d55', fontSize:13, textAlign:'center', padding:'40px 0' }}>No contact info</p>}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
