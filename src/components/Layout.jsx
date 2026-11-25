import { useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, KanbanSquare, List, Calendar, CheckSquare, Users, BarChart3, Settings,
  Bell, Search, Moon, Sun, Menu, Plus, Zap, CalendarPlus, BellOff,
} from 'lucide-react';
import useCRMStore from '../store/useCRMStore';
import { buildNotifications } from '../lib/insights';
import { relDay, todayStr } from '../lib/utils';
import { Avatar } from './ui';
import DealForm from './DealForm';
import EventForm from './EventForm';
import DealDrawer from './DealDrawer';
import LostReasonModal from './LostReasonModal';
import CommandPalette from './CommandPalette';
import ConfirmDialog from './ConfirmDialog';

const TONE = { danger: 'var(--danger)', warning: 'var(--warning)', accent: 'var(--accent-2)', info: 'var(--info)' };

export default function Layout() {
  const s = useCRMStore();
  const { theme, setTheme, mobileNav, setMobileNav, settings, team, tasks, dealForm, eventForm, lostPrompt } = s;
  const me = team.find((m) => m.id === settings.userId);
  const loc = useLocation();
  const nav = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  // apply theme for real (the old toggle only flipped a flag)
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { setMobileNav(false); }, [loc.pathname, setMobileNav]);

  // global shortcuts: Ctrl/⌘+K palette, N new deal, E new event
  useEffect(() => {
    const h = (e) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable;
      const st = useCRMStore.getState();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); st.setPalette(!st.paletteOpen); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (st.dealForm || st.eventForm || st.paletteOpen || st.lostPrompt || st.confirmDialog) return;
      if (e.key === '/') { e.preventDefault(); st.setPalette(true); }
      if (e.key === 'n') { e.preventDefault(); st.openDealForm(); }
      if (e.key === 'e') { e.preventDefault(); st.openEventForm(); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    const h = (e) => notifRef.current && !notifRef.current.contains(e.target) && setNotifOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [notifOpen]);

  const notifications = useMemo(
    () => buildNotifications({ deals: s.deals, tasks: s.tasks, events: s.events, settings: s.settings, clients: s.clients }),
    [s.deals, s.tasks, s.events, s.settings, s.clients],
  );
  const unread = notifications.filter((n) => !s.readNotifs.includes(n.key));
  const today = todayStr();
  const myDue = tasks.filter((t) => !t.done && t.due && t.due <= today).length;

  const NAV = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/pipeline', icon: KanbanSquare, label: 'Pipeline' },
    { to: '/deals', icon: List, label: 'Deals' },
    { to: '/calendar', icon: Calendar, label: 'Calendar' },
    { to: '/tasks', icon: CheckSquare, label: 'Tasks', count: myDue, alert: myDue > 0 },
    { to: '/clients', icon: Users, label: 'Clients' },
    { to: '/analytics', icon: BarChart3, label: 'Reports' },
  ];

  return (
    <div className="app">
      {mobileNav && <div className="backdrop only-mobile" onClick={() => setMobileNav(false)} />}
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-logo"><Zap size={17} fill="#fff" /></div>
          <div>
            <div className="brand-name">AgencyCRM</div>
            <div className="brand-sub">PIPELINE · DELIVERY</div>
          </div>
        </div>
        <div style={{ padding: '6px 12px 4px', display: 'flex', gap: 6 }}>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => s.openDealForm()}><Plus size={15} /> New deal</button>
          <button className="btn btn-ghost" style={{ padding: '0 10px' }} title="New event (E)" onClick={() => s.openEventForm()}><CalendarPlus size={15} /></button>
        </div>
        <nav className="nav">
          <div className="nav-label">WORKSPACE</div>
          {NAV.map(({ to, icon: I, label, count, alert }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
              <I size={17} /> {label}
              {count > 0 && <span className={`count ${alert ? 'alert' : ''}`}>{count}</span>}
            </NavLink>
          ))}
          <div className="nav-label">ACCOUNT</div>
          <NavLink to="/settings" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}><Settings size={17} /> Settings</NavLink>
        </nav>
        <div className="sidebar-foot">
          <Avatar member={me} size={32} />
          <div className="grow">
            <div className="bold ellipsis" style={{ fontSize: 13 }}>{me?.name || 'You'}</div>
            <div className="tiny muted ellipsis">{me?.role}</div>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn only-mobile" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu size={19} /></button>
          <button className="search-trigger" onClick={() => s.setPalette(true)}>
            <Search size={15} />
            <span className="grow ellipsis">Search or jump to…</span>
            <span className="kbd hide-mobile">Ctrl K</span>
          </button>
          <div className="row" style={{ marginLeft: 'auto', gap: 4 }}>
            <div style={{ position: 'relative' }} ref={notifRef}>
              <button className="icon-btn" onClick={() => setNotifOpen((o) => !o)} aria-label="Notifications">
                <Bell size={18} />
                {unread.length > 0 && <span className="dot-badge">{unread.length > 9 ? '9+' : unread.length}</span>}
              </button>
              {notifOpen && (
                <div className="popover" style={{ right: 0, top: 42, width: 'min(380px, calc(100vw - 24px))' }}>
                  <div className="row-between" style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
                    <span className="bold">Notifications</span>
                    {unread.length > 0 && <button className="link" onClick={() => s.markRead(notifications.map((n) => n.key))}>Mark all read</button>}
                  </div>
                  <div style={{ maxHeight: 420, overflowY: 'auto' }}>
                    {notifications.map((n) => {
                      const isUnread = !s.readNotifs.includes(n.key);
                      return (
                        <div key={n.key} className="list-item" style={{ padding: '10px 14px', alignItems: 'flex-start' }}
                          onClick={() => { s.markRead([n.key]); setNotifOpen(false); if (n.dealId) s.openDeal(n.dealId); else if (n.to) nav(n.to); }}>
                          <span style={{ width: 8, height: 8, borderRadius: 99, marginTop: 6, background: TONE[n.tone], flexShrink: 0, opacity: isUnread ? 1 : 0.25 }} />
                          <div className="grow">
                            <div style={{ fontSize: 13, color: isUnread ? 'var(--text)' : 'var(--text-3)' }}>{n.text}</div>
                            <div className="tiny muted">{relDay(n.date)}</div>
                          </div>
                        </div>
                      );
                    })}
                    {!notifications.length && <div className="empty"><BellOff size={22} /> You're all caught up</div>}
                  </div>
                </div>
              )}
            </div>
            <button className="icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme" title="Toggle theme">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>

      <AnimatePresence>{s.activeDealId && <DealDrawer key="drawer" />}</AnimatePresence>
      {dealForm && <DealForm key={dealForm.initial?.id || 'new-deal'} />}
      {eventForm && <EventForm key={eventForm.initial?.id || 'new-event'} />}
      {lostPrompt && <LostReasonModal key={lostPrompt.dealId} />}
      <CommandPalette />
      <ConfirmDialog />
    </div>
  );
}
