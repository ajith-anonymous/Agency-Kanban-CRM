import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Bell, CheckCheck, AlertTriangle, Info, CheckCircle } from 'lucide-react';
import useCRMStore from '../store/useCRMStore';

const typeConfig = {
  warning: { icon: AlertTriangle, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  info:    { icon: Info,          color: '#6366f1', bg: 'rgba(99,102,241,0.1)' },
  success: { icon: CheckCircle,   color: '#22c55e', bg: 'rgba(34,197,94,0.1)' },
};

export default function NotificationsPanel({ onClose }) {
  const { notifications, markNotificationRead, markAllRead } = useCRMStore();

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        initial={{ x: 60, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 60, opacity: 0 }}
        transition={{ type:'spring', stiffness:350, damping:30 }}
        style={{
          position:'fixed', right:0, top:0, bottom:0, width:360,
          background:'#111118', borderLeft:'1px solid rgba(255,255,255,0.08)',
          display:'flex', flexDirection:'column', zIndex:200,
        }}
      >
        <div style={{ padding:'20px 20px 16px', borderBottom:'1px solid rgba(255,255,255,0.06)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <Bell size={18} style={{ color:'#6366f1' }} />
            <span style={{ fontWeight:700, fontSize:16, color:'#f1f1f5' }}>Notifications</span>
            <span style={{ fontSize:12, background:'rgba(99,102,241,0.15)', color:'#818cf8', padding:'2px 8px', borderRadius:99, fontWeight:600 }}>
              {notifications.filter(n=>!n.read).length}
            </span>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button className="btn btn-ghost" style={{ padding:'5px 8px', fontSize:12 }} onClick={markAllRead}>
              <CheckCheck size={14} /> All read
            </button>
            <button className="btn btn-ghost" style={{ padding:'5px 8px' }} onClick={onClose}><X size={16} /></button>
          </div>
        </div>

        <div style={{ flex:1, overflow:'auto', padding:'8px 12px' }}>
          <AnimatePresence>
            {notifications.map((n) => {
              const cfg = typeConfig[n.type] || typeConfig.info;
              const Icon = cfg.icon;
              return (
                <motion.div
                  key={n.id}
                  layout
                  initial={{ opacity:0, y:8 }}
                  animate={{ opacity:1, y:0 }}
                  onClick={() => markNotificationRead(n.id)}
                  style={{
                    display:'flex', gap:12, alignItems:'flex-start',
                    padding:'12px 14px', borderRadius:12, marginBottom:6,
                    background: n.read ? 'transparent' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${n.read ? 'transparent' : 'rgba(255,255,255,0.06)'}`,
                    cursor:'pointer', transition:'all 0.15s ease',
                  }}
                >
                  <div style={{ width:34, height:34, borderRadius:10, background:cfg.bg, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                    <Icon size={16} style={{ color:cfg.color }} />
                  </div>
                  <div style={{ flex:1 }}>
                    <p style={{ fontSize:13, color: n.read ? '#5a5a70' : '#f1f1f5', fontWeight: n.read ? 400 : 500, lineHeight:1.5 }}>{n.text}</p>
                    <p style={{ fontSize:11, color:'#3d3d55', marginTop:4 }}>{n.time}</p>
                  </div>
                  {!n.read && <div style={{ width:7, height:7, borderRadius:'50%', background:'#6366f1', marginTop:4, flexShrink:0 }} />}
                </motion.div>
              );
            })}
          </AnimatePresence>
          {notifications.length === 0 && (
            <div style={{ textAlign:'center', padding:'60px 20px', color:'#3d3d55' }}>
              <Bell size={40} style={{ marginBottom:12, opacity:0.4 }} />
              <p style={{ fontSize:14 }}>All caught up! 🎉</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
