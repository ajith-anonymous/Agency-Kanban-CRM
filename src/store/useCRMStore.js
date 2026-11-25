import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildSeed } from '../lib/seed';
import { uid } from '../lib/utils';
import { stageById, MEMBER_COLORS } from '../lib/constants';

const nowISO = () => new Date().toISOString();

const BOARD = {
  sales: { field: 'stage', order: 'order' },
  delivery: { field: 'projectStage', order: 'pOrder' },
};

const useCRMStore = create(
  persist(
    (set, get) => {
      const me = () => {
        const { team, settings } = get();
        return team.find((m) => m.id === settings.userId)?.name || 'You';
      };
      const log = (deal, text, type = 'stage') => ({
        ...deal,
        activities: [...(deal.activities || []), { id: uid('a'), type, text, user: me(), timestamp: nowISO() }],
      });
      const patchDeal = (id, fn) => set((s) => ({ deals: s.deals.map((d) => (d.id === id ? fn(d) : d)) }));

      return {
        ...buildSeed(),

        // ---------- UI state (not persisted except theme) ----------
        theme: typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark',
        activeDealId: null,
        dealForm: null,      // { initial } when open
        eventForm: null,     // { initial } when open
        lostPrompt: null,
        confirmDialog: null,    // { dealId, onConfirm-free: board/to/over }
        paletteOpen: false,
        mobileNav: false,
        readNotifs: [],

        setTheme: (theme) => set({ theme }),
        openDeal: (id) => set({ activeDealId: id }),
        closeDeal: () => set({ activeDealId: null }),
        openDealForm: (initial = {}) => set({ dealForm: { initial } }),
        closeDealForm: () => set({ dealForm: null }),
        openEventForm: (initial = {}) => set({ eventForm: { initial } }),
        closeEventForm: () => set({ eventForm: null }),
        setPalette: (v) => set({ paletteOpen: v }),
        setMobileNav: (v) => set({ mobileNav: v }),
        markRead: (keys) => set((s) => ({ readNotifs: Array.from(new Set([...s.readNotifs, ...keys])).slice(-300) })),

        // ---------- Deals ----------
        addDeal: (data) => {
          const id = uid('d');
          const minOrder = Math.min(0, ...get().deals.map((d) => d.order ?? 0)) - 1;
          const deal = {
            tags: [], notes: '', paymentStatus: 'pending', priority: 'medium', stage: 'lead',
            ...data,
            id, status: data.stage === 'won' ? 'won' : data.stage === 'lost' ? 'lost' : 'open',
            order: minOrder, createdAt: nowISO(), stageChangedAt: nowISO(),
            activities: [{ id: uid('a'), type: 'created', text: 'Deal created', user: me(), timestamp: nowISO() }],
          };
          if (deal.status === 'won') { deal.wonAt = nowISO(); deal.projectStage = 'kickoff'; }
          set((s) => ({ deals: [deal, ...s.deals] }));
          return id;
        },
        updateDeal: (id, updates) => patchDeal(id, (d) => ({ ...d, ...updates })),
        deleteDeal: (id) => {
          const s = get();
          const snapshot = {
            deal: s.deals.find((d) => d.id === id),
            tasks: s.tasks.filter((t) => t.dealId === id),
            events: s.events.filter((e) => e.dealId === id),
          };
          set({
            deals: s.deals.filter((d) => d.id !== id),
            tasks: s.tasks.filter((t) => t.dealId !== id),
            events: s.events.map((e) => (e.dealId === id ? { ...e, dealId: null } : e)),
            activeDealId: s.activeDealId === id ? null : s.activeDealId,
          });
          return snapshot;
        },
        restoreDeal: ({ deal, tasks, events }) => set((s) => ({
          deals: [deal, ...s.deals],
          tasks: [...tasks, ...s.tasks],
          events: s.events.map((e) => (events.some((x) => x.id === e.id) ? { ...e, dealId: deal.id } : e)),
        })),

        /** Move a deal on a board. overId = deal it was dropped on (to insert before) or null to append. */
        moveDeal: (id, board, toStage, overId = null, extra = {}) => {
          const { field, order } = BOARD[board];
          const all = get().deals;
          const moving = all.find((d) => d.id === id);
          if (!moving) return;
          const col = all
            .filter((d) => d[field] === toStage && d.id !== id && (board === 'sales' || d.status === 'won'))
            .sort((a, b) => (a[order] ?? 0) - (b[order] ?? 0));
          let idx = overId ? col.findIndex((d) => d.id === overId) : -1;
          if (idx < 0) idx = col.length;
          col.splice(idx, 0, moving);
          const ord = new Map(col.map((d, i) => [d.id, i]));
          const changed = moving[field] !== toStage;

          set((s) => ({
            deals: s.deals.map((d) => {
              if (d.id !== id) return ord.has(d.id) ? { ...d, [order]: ord.get(d.id) } : d;
              let next = { ...d, ...extra, [field]: toStage, [order]: ord.get(id) };
              if (!changed) return next;
              const title = stageById(toStage)?.title || toStage;
              if (board === 'sales') {
                next.stageChangedAt = nowISO();
                if (toStage === 'won') {
                  next = { ...next, status: 'won', wonAt: nowISO(), lostReason: undefined, projectStage: next.projectStage || 'kickoff' };
                  next = log(next, 'Deal won 🎉 — added to Delivery board', 'won');
                } else if (toStage === 'lost') {
                  next = { ...next, status: 'lost', lostAt: nowISO() };
                  next = log(next, `Deal lost${extra.lostReason ? ` — ${extra.lostReason}` : ''}`, 'lost');
                } else {
                  next = { ...next, status: 'open', wonAt: undefined, lostAt: undefined, lostReason: undefined };
                  next = log(next, `Moved to ${title}`);
                }
              } else {
                next = log(next, `Project moved to ${title}`);
              }
              return next;
            }),
          }));
        },

        addNote: (dealId, text, type = 'note') =>
          patchDeal(dealId, (d) => log(d, text, type)),

        // ---------- Clients ----------
        addClient: (data) => {
          const id = uid('c');
          set((s) => ({ clients: [{ contact: {}, ...data, id, createdAt: nowISO() }, ...s.clients] }));
          return id;
        },
        updateClient: (id, u) => set((s) => ({ clients: s.clients.map((c) => (c.id === id ? { ...c, ...u } : c)) })),
        deleteClient: (id) => set((s) => ({
          clients: s.clients.filter((c) => c.id !== id),
          deals: s.deals.map((d) => (d.clientId === id ? { ...d, clientId: null } : d)),
        })),

        // ---------- Tasks ----------
        addTask: (data) => set((s) => ({
          tasks: [{ priority: 'medium', done: false, assignee: s.settings.userId, ...data, id: uid('t'), createdAt: nowISO() }, ...s.tasks],
        })),
        updateTask: (id, u) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...u } : t)) })),
        toggleTask: (id) => set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done, doneAt: !t.done ? nowISO() : undefined } : t)),
        })),
        deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

        // ---------- Events ----------
        addEvent: (data) => set((s) => ({ events: [...s.events, { attendees: [], ...data, id: uid('e') }] })),
        updateEvent: (id, u) => set((s) => ({ events: s.events.map((e) => (e.id === id ? { ...e, ...u } : e)) })),
        deleteEvent: (id) => set((s) => ({ events: s.events.filter((e) => e.id !== id) })),

        // ---------- Team & settings ----------
        addMember: (name, role) => set((s) => ({
          team: [...s.team, { id: uid('u'), name, role, color: MEMBER_COLORS[s.team.length % MEMBER_COLORS.length] }],
        })),
        removeMember: (id) => set((s) => ({ team: s.team.filter((m) => m.id !== id) })),
        updateMember: (id, u) => set((s) => ({ team: s.team.map((m) => (m.id === id ? { ...m, ...u } : m)) })),
        updateSettings: (u) => set((s) => ({ settings: { ...s.settings, ...u } })),

        exportData: () => {
          const { team, clients, deals, tasks, events, settings } = get();
          return { version: 3, exportedAt: nowISO(), team, clients, deals, tasks, events, settings };
        },
        importData: (data) => {
          if (!data || !Array.isArray(data.deals)) throw new Error('Invalid backup file');
          const { team = [], clients = [], deals, tasks = [], events = [], settings } = data;
          set((s) => ({ team, clients, deals, tasks, events, settings: { ...s.settings, ...settings }, activeDealId: null }));
        },
        resetDemo: () => set({ ...buildSeed(), activeDealId: null, readNotifs: [] }),
        clearAll: () => set((s) => ({
          clients: [], deals: [], tasks: [], events: [], activeDealId: null, readNotifs: [],
          team: s.team.filter((m) => m.id === s.settings.userId),
        })),
      };
    },
    {
      name: 'agency-crm-v3',
      version: 1,
      partialize: (s) => ({
        team: s.team, clients: s.clients, deals: s.deals, tasks: s.tasks, events: s.events,
        settings: s.settings, theme: s.theme, readNotifs: s.readNotifs,
      }),
    },
  ),
);

export default useCRMStore;

// ---------- Selectors / helpers ----------
export const useMember = (id) => useCRMStore((s) => s.team.find((m) => m.id === id));
export const useClient = (id) => useCRMStore((s) => s.clients.find((c) => c.id === id));
export const useCurrency = () => useCRMStore((s) => s.settings.currency);
