import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const STAGES = [
  { id: 'new_lead',     title: 'New Lead',       emoji: '🌱', color: '#6366f1' },
  { id: 'discovery',   title: 'Discovery Call',  emoji: '📞', color: '#8b5cf6' },
  { id: 'proposal',    title: 'Proposal Sent',   emoji: '📄', color: '#3b82f6' },
  { id: 'followup',    title: 'Follow-Up',       emoji: '🔔', color: '#f59e0b' },
  { id: 'negotiation', title: 'Negotiation',     emoji: '🤝', color: '#f97316' },
  { id: 'finalized',   title: 'Finalized',       emoji: '✅', color: '#10b981' },
  { id: 'in_progress', title: 'In Progress',     emoji: '⚡', color: '#06b6d4' },
  { id: 'delivered',   title: 'Delivered',       emoji: '🚀', color: '#84cc16' },
  { id: 'won',         title: 'Won 🎉',          emoji: '🏆', color: '#22c55e' },
  { id: 'lost',        title: 'Lost',            emoji: '❌', color: '#ef4444' },
];

const SAMPLE_DEALS = [
  {
    id: 'd1', title: 'Brand Identity Package', client: 'TechNova Inc.', value: 85000,
    owner: 'Meera Sharma', priority: 'high', stage: 'new_lead', serviceType: 'Branding',
    dueDate: '2026-05-20', followUpDate: '2026-05-13', tags: ['urgent', 'startup'],
    notes: 'Client wants full rebrand including logo, brand guidelines, and social media assets.',
    status: 'active', createdAt: new Date(Date.now() - 86400000).toISOString(),
    activities: [
      { id: 'a1', type: 'note', text: 'Initial contact via LinkedIn', timestamp: new Date(Date.now()-86400000).toISOString(), user: 'Meera Sharma' },
    ],
    tasks: [
      { id: 't1', text: 'Send intro email', done: true },
      { id: 't2', text: 'Schedule discovery call', done: false },
    ],
    contact: { name: 'Arav Kapoor', email: 'arav@technova.io', phone: '+91 98765 43210' },
    paymentStatus: 'pending',
  },
  {
    id: 'd2', title: 'E-Commerce Platform', client: 'BlueWave Retail', value: 280000,
    owner: 'Arjun Patel', priority: 'high', stage: 'proposal', serviceType: 'Web Development',
    dueDate: '2026-06-10', followUpDate: '2026-05-14', tags: ['ecommerce', 'react'],
    notes: 'Full-stack e-commerce with inventory management.',
    status: 'active', createdAt: new Date(Date.now() - 172800000).toISOString(),
    activities: [{ id: 'a2', type: 'proposal', text: 'Proposal sent via email', timestamp: new Date().toISOString(), user: 'Arjun Patel' }],
    tasks: [{ id: 't3', text: 'Send proposal document', done: true }, { id: 't4', text: 'Follow up after 3 days', done: false }],
    contact: { name: 'Sara Chen', email: 'sara@bluewave.com', phone: '+91 91234 56789' },
    paymentStatus: 'pending',
  },
  {
    id: 'd3', title: 'Social Media Campaign', client: 'GreenField Foods', value: 42000,
    owner: 'Ravi Kumar', priority: 'medium', stage: 'negotiation', serviceType: 'Marketing',
    dueDate: '2026-05-25', followUpDate: '2026-05-12', tags: ['social', 'organic'],
    notes: 'Seasonal campaign for summer product launch.',
    status: 'active', createdAt: new Date(Date.now() - 259200000).toISOString(),
    activities: [], tasks: [{ id: 't5', text: 'Revise pricing', done: false }],
    contact: { name: 'Priya Menon', email: 'priya@greenfields.in', phone: '+91 70123 45678' },
    paymentStatus: 'partial',
  },
  {
    id: 'd4', title: 'SaaS MVP Development', client: 'StartupX', value: 450000,
    owner: 'Meera Sharma', priority: 'urgent', stage: 'in_progress', serviceType: 'SaaS Development',
    dueDate: '2026-07-15', followUpDate: '2026-05-15', tags: ['mvp', 'saas'],
    notes: 'Building MVP for Series A funding pitch.',
    status: 'active', createdAt: new Date(Date.now() - 604800000).toISOString(),
    activities: [],
    tasks: [{ id: 't6', text: 'Auth module', done: true }, { id: 't7', text: 'Dashboard UI', done: true }, { id: 't8', text: 'API integration', done: false }],
    contact: { name: 'Rahul Joshi', email: 'rahul@startupx.co', phone: '+91 88765 43210' },
    paymentStatus: 'partial',
  },
  {
    id: 'd5', title: 'Corporate Website Redesign', client: 'Apex Consulting', value: 95000,
    owner: 'Arjun Patel', priority: 'low', stage: 'won', serviceType: 'Web Design',
    dueDate: '2026-04-30', followUpDate: null, tags: ['redesign', 'corporate'],
    notes: 'Project completed and delivered successfully.',
    status: 'won', createdAt: new Date(Date.now() - 1209600000).toISOString(),
    activities: [], tasks: [],
    contact: { name: 'Vikram Desai', email: 'vikram@apexconsult.com', phone: '+91 99876 54321' },
    paymentStatus: 'paid',
  },
  {
    id: 'd6', title: 'Mobile App UI/UX', client: 'HealthTrack', value: 120000,
    owner: 'Ravi Kumar', priority: 'medium', stage: 'discovery', serviceType: 'UI/UX Design',
    dueDate: '2026-06-01', followUpDate: '2026-05-16', tags: ['mobile', 'health'],
    notes: 'Health tracking app design for iOS and Android.',
    status: 'active', createdAt: new Date(Date.now() - 432000000).toISOString(),
    activities: [], tasks: [],
    contact: { name: 'Dr. Anita Roy', email: 'anita@healthtrack.in', phone: '+91 77654 32109' },
    paymentStatus: 'pending',
  },
];

const useCRMStore = create(
  persist(
    (set, get) => ({
      deals: SAMPLE_DEALS,
      stages: STAGES,
      notifications: [
        { id: 'n1', text: 'Follow-up due: GreenField Foods', type: 'warning', time: '10 min ago', read: false },
        { id: 'n2', text: 'New deal added: TechNova Inc.', type: 'info', time: '1 hr ago', read: false },
        { id: 'n3', text: 'Apex Consulting deal WON! 🎉', type: 'success', time: '2 hr ago', read: true },
      ],
      user: { name: 'Meera Sharma', email: 'meera@agency.io', role: 'Admin' },
      filters: { owner: '', priority: '', serviceType: '', search: '' },
      theme: 'dark',
      sidebarOpen: true,
      activeDealId: null,

      setActiveDeal: (id) => set({ activeDealId: id }),

      addDeal: (deal) => set((s) => ({
        deals: [{ ...deal, id: 'd' + Date.now(), createdAt: new Date().toISOString(), activities: [], tasks: [], tags: deal.tags || [] }, ...s.deals]
      })),

      updateDeal: (id, updates) => set((s) => ({
        deals: s.deals.map((d) => d.id === id ? { ...d, ...updates } : d)
      })),

      deleteDeal: (id) => set((s) => ({ deals: s.deals.filter((d) => d.id !== id) })),

      moveDeal: (dealId, newStage) => {
        const { stages } = get();
        const stageName = stages.find(s => s.id === newStage)?.title || newStage;
        set((s) => ({
          deals: s.deals.map((d) => d.id === dealId
            ? { ...d, stage: newStage, activities: [...(d.activities||[]), { id:'a'+Date.now(), type:'stage_change', text:`Moved to ${stageName}`, timestamp: new Date().toISOString(), user: s.user?.name||'System' }] }
            : d
          )
        }));
      },

      addActivity: (dealId, act) => set((s) => ({
        deals: s.deals.map((d) => d.id === dealId
          ? { ...d, activities: [...(d.activities||[]), { ...act, id:'a'+Date.now(), timestamp: new Date().toISOString() }] }
          : d
        )
      })),

      toggleTask: (dealId, taskId) => set((s) => ({
        deals: s.deals.map((d) => d.id === dealId
          ? { ...d, tasks: (d.tasks||[]).map((t) => t.id === taskId ? { ...t, done: !t.done } : t) }
          : d
        )
      })),

      addTask: (dealId, text) => set((s) => ({
        deals: s.deals.map((d) => d.id === dealId
          ? { ...d, tasks: [...(d.tasks||[]), { id:'t'+Date.now(), text, done: false }] }
          : d
        )
      })),

      setFilter: (key, value) => set((s) => ({ filters: { ...s.filters, [key]: value } })),
      clearFilters: () => set({ filters: { owner:'', priority:'', serviceType:'', search:'' } }),

      markNotificationRead: (id) => set((s) => ({ notifications: s.notifications.map((n) => n.id===id ? {...n,read:true} : n) })),
      markAllRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({...n,read:true})) })),
      addNotification: (notif) => set((s) => ({ notifications: [{ ...notif, id:'n'+Date.now(), read:false, time:'Just now' }, ...s.notifications] })),

      toggleTheme: () => set((s) => ({ theme: s.theme==='dark' ? 'light' : 'dark' })),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

      getStageDeals: (stageId) => {
        const { deals, filters } = get();
        return deals.filter((d) => {
          if (d.stage !== stageId) return false;
          if (filters.owner && d.owner !== filters.owner) return false;
          if (filters.priority && d.priority !== filters.priority) return false;
          if (filters.serviceType && d.serviceType !== filters.serviceType) return false;
          if (filters.search) {
            const q = filters.search.toLowerCase();
            if (!d.title.toLowerCase().includes(q) && !(d.client||'').toLowerCase().includes(q)) return false;
          }
          return true;
        });
      },

      getDashboardStats: () => {
        const { deals } = get();
        const won = deals.filter(d => d.stage==='won');
        const lost = deals.filter(d => d.stage==='lost');
        const active = deals.filter(d => !['won','lost'].includes(d.stage));
        return {
          total: deals.length,
          wonDeals: won.length,
          lostDeals: lost.length,
          activeDeals: active.length,
          conversionRate: deals.length ? ((won.length/deals.length)*100).toFixed(1) : 0,
          pipelineValue: active.reduce((s,d)=>s+(d.value||0),0),
          wonValue: won.reduce((s,d)=>s+(d.value||0),0),
          totalValue: deals.reduce((s,d)=>s+(d.value||0),0),
        };
      },
    }),
    { name: 'agency-crm-v2' }
  )
);

export default useCRMStore;
