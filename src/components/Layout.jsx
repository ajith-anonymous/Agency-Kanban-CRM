import React, { useState } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, KanbanSquare, List, Calendar, BarChart3,
  Bell, Search, Moon, Sun, Menu, X, Plus, ChevronDown, Zap, Settings,
  LogOut, User
} from 'lucide-react';
import useCRMStore from '../store/useCRMStore';
import AddDealModal from './AddDealModal';
import NotificationsPanel from './NotificationsPanel';

const NAV = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/pipeline',  icon: KanbanSquare,    label: 'Pipeline' },
  { to: '/deals',     icon: List,            label: 'All Deals' },
  { to: '/calendar',  icon: Calendar,        label: 'Calendar' },
  { to: '/analytics', icon: BarChart3,       label: 'Analytics' },
];

function Avatar({ name, size = 32 }) {
  const initials = name?.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase() || '??';
  const colors = ['#6366f1','#8b5cf6','#06b6d4','#10b981','#f59e0b'];
  const color = colors[(name?.charCodeAt(0)||0) % colors.length];
  return (
    <div style={{ width: size, height: size, background: color, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize: size*0.38, fontWeight:700, color:'white', flexShrink:0 }}>
      {initials}
    </div>
  );
}

export default function Layout() {
  const { sidebarOpen, toggleSidebar, theme, toggleTheme, user, notifications } = useCRMStore();
  const [addOpen, setAddOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchVal, setSearchVal] = useState('');
  const { setFilter } = useCRMStore();
  const unread = notifications.filter(n => !n.read).length;

  const handleSearch = (e) => {
    setSearchVal(e.target.value);
    setFilter('search', e.target.value);
  };

  return (
    <div style={{ display:'flex', height:'100vh', background:'#0a0a0f', overflow:'hidden' }}>
      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -260, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -260, opacity: 0 }}
            transition={{ type:'spring', stiffness:300, damping:30 }}
            style={{
              width: 240, flexShrink: 0, background:'#0d0d14', borderRight:'1px solid rgba(255,255,255,0.06)',
              display:'flex', flexDirection:'column', height:'100vh', zIndex:50, position:'relative'
            }}
          >
            {/* Logo */}
            <div style={{ padding:'20px 16px 12px', display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ width:34, height:34, borderRadius:10, background:'linear-gradient(135deg,#6366f1,#8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>
                ⚡
              </div>
              <div>
                <div style={{ fontSize:15, fontWeight:700, color:'#f1f1f5', letterSpacing:'-0.3px' }}>AgencyCRM</div>
                <div style={{ fontSize:10, color:'#5a5a70', fontWeight:500 }}>CLIENT PIPELINE</div>
              </div>
            </div>

            {/* Add Deal Button */}
            <div style={{ padding:'8px 12px 12px' }}>
              <button className="btn btn-primary" style={{ width:'100%', justifyContent:'center', fontSize:13 }} onClick={() => setAddOpen(true)}>
                <Plus size={15} /> New Deal
              </button>
            </div>

            {/* Nav */}
            <nav style={{ flex:1, padding:'0 8px', display:'flex', flexDirection:'column', gap:2 }}>
              <div style={{ fontSize:10, fontWeight:600, color:'#3d3d55', padding:'8px 8px 4px', letterSpacing:'0.08em' }}>NAVIGATION</div>
              {NAV.map(({ to, icon: Icon, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}
                >
                  <Icon size={17} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            {/* User */}
            <div style={{ padding:'12px', borderTop:'1px solid rgba(255,255,255,0.06)', display:'flex', alignItems:'center', gap:10 }}>
              <Avatar name={user?.name} size={34} />
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:13, fontWeight:600, color:'#f1f1f5', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user?.name}</div>
                <div style={{ fontSize:11, color:'#5a5a70' }}>{user?.role}</div>
              </div>
              <Settings size={15} style={{ color:'#5a5a70', cursor:'pointer' }} />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', minWidth:0 }}>
        {/* Topbar */}
        <header style={{
          height: 58, background:'rgba(10,10,15,0.95)', backdropFilter:'blur(20px)',
          borderBottom:'1px solid rgba(255,255,255,0.06)',
          display:'flex', alignItems:'center', padding:'0 20px', gap:14, flexShrink:0, zIndex:40
        }}>
          <button className="btn btn-ghost" style={{ padding:'6px 8px' }} onClick={toggleSidebar}>
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          {/* Search */}
          <div style={{ flex:1, maxWidth:380, position:'relative' }}>
            <Search size={15} style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'#5a5a70' }} />
            <input
              className="input"
              style={{ paddingLeft:36, fontSize:13, height:36 }}
              placeholder="Search deals, clients..."
              value={searchVal}
              onChange={handleSearch}
            />
          </div>

          <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:8 }}>
            <button className="btn btn-ghost" style={{ padding:'6px 8px', position:'relative' }} onClick={() => setNotifOpen(o => !o)}>
              <Bell size={17} />
              {unread > 0 && (
                <span style={{ position:'absolute', top:4, right:4, background:'#ef4444', color:'white', fontSize:9, fontWeight:700, borderRadius:'50%', width:14, height:14, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  {unread}
                </span>
              )}
            </button>
            <button className="btn btn-ghost" style={{ padding:'6px 8px' }} onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <Avatar name={user?.name} size={30} />
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex:1, overflow:'auto' }}>
          <Outlet />
        </main>
      </div>

      {/* Modals */}
      {addOpen && <AddDealModal onClose={() => setAddOpen(false)} />}
      {notifOpen && <NotificationsPanel onClose={() => setNotifOpen(false)} />}
    </div>
  );
}
