import { differenceInCalendarDays } from 'date-fns';
import { SALES_STAGES } from './constants';
import { toDate, todayStr } from './utils';

export const isOpen = (d) => d.status === 'open';

export const daysInStage = (deal) =>
  Math.max(0, differenceInCalendarDays(new Date(), toDate(deal.stageChangedAt || deal.createdAt) || new Date()));

export const isStale = (deal, rottingDays) => isOpen(deal) && daysInStage(deal) >= rottingDays;

export const weighted = (deal) =>
  ((deal.value || 0) * (deal.probability ?? SALES_STAGES.find((s) => s.id === deal.stage)?.probability ?? 0)) / 100;

/**
 * Next scheduled step for a deal: the soonest future event, open task or follow-up date.
 * Pipedrive's "activity-based selling" rule: every open deal should have a next step.
 */
export function nextStep(deal, tasks, events) {
  const today = todayStr();
  const now = Date.now();
  const opts = [];
  for (const e of events) {
    if (e.dealId === deal.id && toDate(e.end || e.start)?.getTime() >= now)
      opts.push({ kind: 'event', date: e.start.slice(0, 10), label: e.title, at: toDate(e.start).getTime() });
  }
  for (const t of tasks) {
    if (t.dealId === deal.id && !t.done && t.due)
      opts.push({ kind: 'task', date: t.due, label: t.title, at: toDate(t.due).getTime(), overdue: t.due < today });
  }
  if (deal.followUpDate)
    opts.push({ kind: 'followup', date: deal.followUpDate, label: 'Follow up', at: toDate(deal.followUpDate).getTime(), overdue: deal.followUpDate < today });
  opts.sort((a, b) => a.at - b.at);
  return opts[0] || null;
}

/** Notifications are derived from live data, so they're always accurate (no fake "10 min ago"). */
export function buildNotifications({ deals, tasks, events, settings, clients }) {
  const today = todayStr();
  const out = [];
  const client = (id) => clients.find((c) => c.id === id)?.name;
  const now = Date.now();

  for (const t of tasks) {
    if (t.done || !t.due) continue;
    if (t.due < today) out.push({ key: `t-over-${t.id}-${t.due}`, tone: 'danger', text: `Overdue task: ${t.title}`, dealId: t.dealId, to: '/tasks', date: t.due });
    else if (t.due === today) out.push({ key: `t-today-${t.id}-${t.due}`, tone: 'warning', text: `Due today: ${t.title}`, dealId: t.dealId, to: '/tasks', date: t.due });
  }
  for (const d of deals) {
    if (!isOpen(d)) continue;
    if (d.followUpDate && d.followUpDate <= today)
      out.push({ key: `f-${d.id}-${d.followUpDate}`, tone: d.followUpDate < today ? 'danger' : 'warning', text: `Follow up with ${client(d.clientId) || d.title}`, dealId: d.id, date: d.followUpDate });
    if (isStale(d, settings.rottingDays))
      out.push({ key: `s-${d.id}-${d.stageChangedAt}`, tone: 'info', text: `"${d.title}" has been idle for ${daysInStage(d)} days`, dealId: d.id, date: today });
  }
  for (const e of events) {
    const s = toDate(e.start)?.getTime();
    if (s && s > now && s - now < 24 * 3600 * 1000)
      out.push({ key: `e-${e.id}-${e.start}`, tone: 'accent', text: `Upcoming: ${e.title}`, dealId: e.dealId, to: '/calendar', date: e.start });
  }
  const rank = { danger: 0, warning: 1, accent: 2, info: 3 };
  return out.sort((a, b) => rank[a.tone] - rank[b.tone]);
}
