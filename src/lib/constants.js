// Sales pipeline — probability drives the weighted forecast (HubSpot / Pipedrive style)
export const SALES_STAGES = [
  { id: 'lead',        title: 'New Lead',      color: '#6366f1', probability: 10 },
  { id: 'discovery',   title: 'Discovery',     color: '#8b5cf6', probability: 25 },
  { id: 'proposal',    title: 'Proposal Sent', color: '#3b82f6', probability: 50 },
  { id: 'negotiation', title: 'Negotiation',   color: '#f59e0b', probability: 75 },
  { id: 'won',         title: 'Won',           color: '#22c55e', probability: 100 },
  { id: 'lost',        title: 'Lost',          color: '#ef4444', probability: 0 },
];

// Once a deal is won it becomes a project on the delivery board
export const DELIVERY_STAGES = [
  { id: 'kickoff',     title: 'Kickoff',      color: '#06b6d4' },
  { id: 'in_progress', title: 'In Progress',  color: '#3b82f6' },
  { id: 'review',      title: 'Client Review', color: '#f59e0b' },
  { id: 'delivered',   title: 'Delivered',    color: '#22c55e' },
];

export const stageById = (id) =>
  SALES_STAGES.find((s) => s.id === id) || DELIVERY_STAGES.find((s) => s.id === id);

export const SERVICE_TYPES = [
  'Branding', 'Web Development', 'UI/UX Design', 'Marketing', 'SEO',
  'SaaS Development', 'Content', 'Consulting', 'Retainer',
];

export const PRIORITIES = [
  { id: 'urgent', label: 'Urgent', color: '#ef4444' },
  { id: 'high',   label: 'High',   color: '#f97316' },
  { id: 'medium', label: 'Medium', color: '#eab308' },
  { id: 'low',    label: 'Low',    color: '#22c55e' },
];
export const priorityById = (id) => PRIORITIES.find((p) => p.id === id) || PRIORITIES[2];

export const LOST_REASONS = [
  'Budget too low', 'Chose a competitor', 'No response / went dark',
  'Timing — not now', 'Scope mismatch', 'Handled in-house', 'Other',
];

export const SOURCES = ['Referral', 'Website', 'LinkedIn', 'Cold outreach', 'Repeat client', 'Event', 'Other'];

export const PAYMENT_STATUS = [
  { id: 'pending', label: 'Pending', color: '#94a3b8' },
  { id: 'invoiced', label: 'Invoiced', color: '#3b82f6' },
  { id: 'partial', label: 'Partially paid', color: '#f59e0b' },
  { id: 'paid', label: 'Paid', color: '#22c55e' },
];

export const EVENT_TYPES = [
  { id: 'meeting',  label: 'Meeting',   color: '#6366f1' },
  { id: 'call',     label: 'Call',      color: '#06b6d4' },
  { id: 'deadline', label: 'Deadline',  color: '#ef4444' },
  { id: 'review',   label: 'Review',    color: '#f59e0b' },
  { id: 'internal', label: 'Internal',  color: '#8b5cf6' },
];
export const eventTypeById = (id) => EVENT_TYPES.find((e) => e.id === id) || EVENT_TYPES[0];

export const MEMBER_COLORS = ['#6366f1', '#06b6d4', '#f59e0b', '#ec4899', '#10b981', '#8b5cf6', '#ef4444', '#3b82f6'];
