import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, User, DollarSign, Tag, Calendar, AlertCircle } from 'lucide-react';
import useCRMStore, { STAGES } from '../store/useCRMStore';
import toast from 'react-hot-toast';

const SERVICE_TYPES = ['Branding','Web Development','UI/UX Design','Marketing','SaaS Development','SEO','Consulting','Content','Other'];
const PRIORITIES = ['low','medium','high','urgent'];
const OWNERS = ['Meera Sharma','Arjun Patel','Ravi Kumar','Ananya Iyer'];

export default function AddDealModal({ onClose, initialStage }) {
  const { addDeal } = useCRMStore();
  const [form, setForm] = useState({
    title: '', client: '', value: '', owner: OWNERS[0],
    priority: 'medium', stage: initialStage || 'new_lead',
    serviceType: SERVICE_TYPES[0], dueDate: '', followUpDate: '',
    notes: '', tags: '',
    contact: { name: '', email: '', phone: '' },
    paymentStatus: 'pending',
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const setContact = (k, v) => setForm(p => ({ ...p, contact: { ...p.contact, [k]: v } }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.client.trim()) return toast.error('Title and client are required');
    addDeal({
      ...form,
      value: parseFloat(form.value) || 0,
      tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
    });
    toast.success(`Deal "${form.title}" added! 🎉`);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        style={{
          background: '#111118', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 20,
          width: '100%', maxWidth: 560, maxHeight: '90vh', overflow: 'auto',
          padding: 28, position: 'relative',
        }}
      >
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:24 }}>
          <div>
            <h2 style={{ fontSize:18, fontWeight:700, color:'#f1f1f5' }}>New Deal</h2>
            <p style={{ fontSize:13, color:'#5a5a70', marginTop:2 }}>Add a new client deal to the pipeline</p>
          </div>
          <button onClick={onClose} className="btn btn-ghost" style={{ padding:'6px 8px' }}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <div>
              <label style={{ fontSize:12, color:'#8b8ba0', marginBottom:6, display:'block', fontWeight:500 }}>Deal Title *</label>
              <input className="input" placeholder="e.g. Brand Identity Package" value={form.title} onChange={e=>set('title',e.target.value)} required />
            </div>
            <div>
              <label style={{ fontSize:12, color:'#8b8ba0', marginBottom:6, display:'block', fontWeight:500 }}>Client / Company *</label>
              <input className="input" placeholder="e.g. TechNova Inc." value={form.client} onChange={e=>set('client',e.target.value)} required />
            </div>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <div>
              <label style={{ fontSize:12, color:'#8b8ba0', marginBottom:6, display:'block', fontWeight:500 }}>Budget (₹)</label>
              <input className="input" type="number" placeholder="85000" value={form.value} onChange={e=>set('value',e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize:12, color:'#8b8ba0', marginBottom:6, display:'block', fontWeight:500 }}>Assigned Owner</label>
              <select className="input" value={form.owner} onChange={e=>set('owner',e.target.value)}>
                {OWNERS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12 }}>
            <div>
              <label style={{ fontSize:12, color:'#8b8ba0', marginBottom:6, display:'block', fontWeight:500 }}>Stage</label>
              <select className="input" value={form.stage} onChange={e=>set('stage',e.target.value)}>
                {STAGES.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize:12, color:'#8b8ba0', marginBottom:6, display:'block', fontWeight:500 }}>Priority</label>
              <select className="input" value={form.priority} onChange={e=>set('priority',e.target.value)}>
                {PRIORITIES.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize:12, color:'#8b8ba0', marginBottom:6, display:'block', fontWeight:500 }}>Service Type</label>
              <select className="input" value={form.serviceType} onChange={e=>set('serviceType',e.target.value)}>
                {SERVICE_TYPES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <div>
              <label style={{ fontSize:12, color:'#8b8ba0', marginBottom:6, display:'block', fontWeight:500 }}>Due Date</label>
              <input className="input" type="date" value={form.dueDate} onChange={e=>set('dueDate',e.target.value)} />
            </div>
            <div>
              <label style={{ fontSize:12, color:'#8b8ba0', marginBottom:6, display:'block', fontWeight:500 }}>Follow-Up Date</label>
              <input className="input" type="date" value={form.followUpDate} onChange={e=>set('followUpDate',e.target.value)} />
            </div>
          </div>

          <div style={{ borderTop:'1px solid rgba(255,255,255,0.06)', paddingTop:14, marginTop:2 }}>
            <p style={{ fontSize:12, fontWeight:600, color:'#5a5a70', marginBottom:12, letterSpacing:'0.06em' }}>CONTACT INFO</p>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12 }}>
              <input className="input" placeholder="Contact name" value={form.contact.name} onChange={e=>setContact('name',e.target.value)} />
              <input className="input" placeholder="Email address" value={form.contact.email} onChange={e=>setContact('email',e.target.value)} />
              <input className="input" placeholder="Phone number" value={form.contact.phone} onChange={e=>setContact('phone',e.target.value)} />
            </div>
          </div>

          <div>
            <label style={{ fontSize:12, color:'#8b8ba0', marginBottom:6, display:'block', fontWeight:500 }}>Tags (comma-separated)</label>
            <input className="input" placeholder="e.g. urgent, startup, react" value={form.tags} onChange={e=>set('tags',e.target.value)} />
          </div>

          <div>
            <label style={{ fontSize:12, color:'#8b8ba0', marginBottom:6, display:'block', fontWeight:500 }}>Notes</label>
            <textarea className="input" rows={3} style={{ resize:'vertical', fontFamily:'inherit' }} placeholder="Project brief, key requirements..." value={form.notes} onChange={e=>set('notes',e.target.value)} />
          </div>

          <div style={{ display:'flex', gap:10, justifyContent:'flex-end', paddingTop:4 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Add Deal</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
