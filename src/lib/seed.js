import { addDays, setHours, setMinutes, startOfDay } from 'date-fns';
import { ymd } from './utils';

/** Demo data is generated relative to "today" so the app never looks stale or all-overdue. */
export function buildSeed() {
  const now = new Date();
  const d = (n) => ymd(addDays(now, n));
  const iso = (n) => addDays(now, n).toISOString();
  const at = (n, h, m = 0) => setMinutes(setHours(startOfDay(addDays(now, n)), h), m).toISOString();

  const team = [
    { id: 'u1', name: 'Meera Sharma', role: 'Founder / Sales', color: '#6366f1' },
    { id: 'u2', name: 'Arjun Patel', role: 'Account Manager', color: '#06b6d4' },
    { id: 'u3', name: 'Ravi Kumar', role: 'Design Lead', color: '#f59e0b' },
    { id: 'u4', name: 'Ananya Iyer', role: 'Project Manager', color: '#ec4899' },
  ];

  const clients = [
    { id: 'c1', name: 'TechNova Inc.', industry: 'SaaS', website: 'technova.io', contact: { name: 'Arav Kapoor', email: 'arav@technova.io', phone: '+91 98765 43210' }, createdAt: iso(-40) },
    { id: 'c2', name: 'BlueWave Retail', industry: 'E-commerce', website: 'bluewave.com', contact: { name: 'Sara Chen', email: 'sara@bluewave.com', phone: '+91 91234 56789' }, createdAt: iso(-60) },
    { id: 'c3', name: 'GreenField Foods', industry: 'FMCG', website: 'greenfields.in', contact: { name: 'Priya Menon', email: 'priya@greenfields.in', phone: '+91 70123 45678' }, createdAt: iso(-25) },
    { id: 'c4', name: 'StartupX', industry: 'Fintech', website: 'startupx.co', contact: { name: 'Rahul Joshi', email: 'rahul@startupx.co', phone: '+91 88765 43210' }, createdAt: iso(-90) },
    { id: 'c5', name: 'Apex Consulting', industry: 'Professional services', website: 'apexconsult.com', contact: { name: 'Vikram Desai', email: 'vikram@apexconsult.com', phone: '+91 99876 54321' }, createdAt: iso(-120) },
    { id: 'c6', name: 'HealthTrack', industry: 'Healthcare', website: 'healthtrack.in', contact: { name: 'Dr. Anita Roy', email: 'anita@healthtrack.in', phone: '+91 77654 32109' }, createdAt: iso(-15) },
    { id: 'c7', name: 'Urban Nest Realty', industry: 'Real estate', website: 'urbannest.in', contact: { name: 'Kabir Malhotra', email: 'kabir@urbannest.in', phone: '+91 90000 11122' }, createdAt: iso(-8) },
    { id: 'c8', name: 'Lumen Education', industry: 'EdTech', website: 'lumen.edu', contact: { name: 'Nisha Verma', email: 'nisha@lumen.edu', phone: '+91 93333 44455' }, createdAt: iso(-150) },
  ];

  const act = (text, daysAgo, user = 'Meera Sharma', type = 'note') => ({
    id: 'a' + Math.random().toString(36).slice(2, 9), type, text, user, timestamp: iso(-daysAgo),
  });

  const base = { tags: [], notes: '', paymentStatus: 'pending', activities: [], source: 'Referral' };
  const deals = [
    { ...base, id: 'd1', title: 'Brand Identity Package', clientId: 'c1', value: 85000, owner: 'u1', priority: 'high', stage: 'lead', serviceType: 'Branding', expectedClose: d(21), followUpDate: d(1), tags: ['startup'], source: 'LinkedIn', notes: 'Full rebrand: logo, guidelines, social kit.', status: 'open', createdAt: iso(-2), stageChangedAt: iso(-2), activities: [act('Inbound via LinkedIn DM', 2)] },
    { ...base, id: 'd7', title: 'Property Listing Website', clientId: 'c7', value: 160000, owner: 'u2', priority: 'medium', stage: 'lead', serviceType: 'Web Development', expectedClose: d(35), followUpDate: null, source: 'Website', status: 'open', createdAt: iso(-1), stageChangedAt: iso(-1) },
    { ...base, id: 'd6', title: 'Mobile App UI/UX', clientId: 'c6', value: 120000, owner: 'u3', priority: 'medium', stage: 'discovery', serviceType: 'UI/UX Design', expectedClose: d(28), followUpDate: d(0), tags: ['mobile'], status: 'open', createdAt: iso(-12), stageChangedAt: iso(-11), activities: [act('Discovery call booked', 11, 'Ravi Kumar', 'call')] },
    { ...base, id: 'd2', title: 'E-Commerce Platform', clientId: 'c2', value: 280000, owner: 'u2', priority: 'high', stage: 'proposal', serviceType: 'Web Development', expectedClose: d(14), followUpDate: d(2), tags: ['ecommerce', 'react'], status: 'open', createdAt: iso(-18), stageChangedAt: iso(-4), activities: [act('Proposal v1 sent', 4, 'Arjun Patel', 'email')] },
    { ...base, id: 'd8', title: 'SEO Retainer (6 months)', clientId: 'c8', value: 180000, owner: 'u1', priority: 'low', stage: 'proposal', serviceType: 'SEO', expectedClose: d(10), followUpDate: d(-2), source: 'Repeat client', status: 'open', createdAt: iso(-20), stageChangedAt: iso(-13) },
    { ...base, id: 'd3', title: 'Summer Social Campaign', clientId: 'c3', value: 42000, owner: 'u3', priority: 'medium', stage: 'negotiation', serviceType: 'Marketing', expectedClose: d(5), followUpDate: d(1), tags: ['social'], status: 'open', createdAt: iso(-22), stageChangedAt: iso(-3), activities: [act('Client asked for 10% discount', 3, 'Ravi Kumar')] },
    { ...base, id: 'd4', title: 'SaaS MVP Development', clientId: 'c4', value: 450000, owner: 'u1', priority: 'urgent', stage: 'won', projectStage: 'in_progress', serviceType: 'SaaS Development', expectedClose: d(-30), dueDate: d(24), tags: ['mvp'], paymentStatus: 'partial', status: 'won', wonAt: iso(-30), createdAt: iso(-70), stageChangedAt: iso(-30), activities: [act('Contract signed 🎉', 30, 'Meera Sharma', 'won')] },
    { ...base, id: 'd5', title: 'Corporate Website Redesign', clientId: 'c5', value: 95000, owner: 'u2', priority: 'low', stage: 'won', projectStage: 'delivered', serviceType: 'Web Development', expectedClose: d(-75), dueDate: d(-10), paymentStatus: 'paid', status: 'won', wonAt: iso(-75), createdAt: iso(-110), stageChangedAt: iso(-75) },
    { ...base, id: 'd9', title: 'Course Platform Branding', clientId: 'c8', value: 70000, owner: 'u3', priority: 'medium', stage: 'won', projectStage: 'review', serviceType: 'Branding', expectedClose: d(-20), dueDate: d(3), paymentStatus: 'invoiced', status: 'won', wonAt: iso(-20), createdAt: iso(-45), stageChangedAt: iso(-20) },
    { ...base, id: 'd10', title: 'Payments Landing Pages', clientId: 'c4', value: 60000, owner: 'u2', priority: 'high', stage: 'won', projectStage: 'kickoff', serviceType: 'UI/UX Design', expectedClose: d(-3), dueDate: d(30), status: 'won', wonAt: iso(-3), createdAt: iso(-16), stageChangedAt: iso(-3) },
    { ...base, id: 'd11', title: 'Packaging Redesign', clientId: 'c3', value: 110000, owner: 'u1', priority: 'medium', stage: 'lost', serviceType: 'Branding', expectedClose: d(-40), status: 'lost', lostReason: 'Budget too low', lostAt: iso(-40), createdAt: iso(-80), stageChangedAt: iso(-40) },
    { ...base, id: 'd12', title: 'Investor Pitch Deck', clientId: 'c1', value: 35000, owner: 'u3', priority: 'low', stage: 'lost', serviceType: 'Content', expectedClose: d(-55), status: 'lost', lostReason: 'Chose a competitor', lostAt: iso(-55), createdAt: iso(-65), stageChangedAt: iso(-55) },
    { ...base, id: 'd13', title: 'Annual Report Design', clientId: 'c5', value: 75000, owner: 'u1', priority: 'medium', stage: 'won', projectStage: 'delivered', serviceType: 'Content', expectedClose: d(-130), paymentStatus: 'paid', status: 'won', wonAt: iso(-130), createdAt: iso(-160), stageChangedAt: iso(-130) },
    { ...base, id: 'd14', title: 'Growth Marketing Retainer', clientId: 'c2', value: 210000, owner: 'u2', priority: 'high', stage: 'won', projectStage: 'delivered', serviceType: 'Retainer', expectedClose: d(-100), paymentStatus: 'paid', status: 'won', wonAt: iso(-100), createdAt: iso(-125), stageChangedAt: iso(-100) },
  ].map((x, i) => ({ ...x, order: i }));

  const tasks = [
    { id: 't1', title: 'Send intro deck to Arav', dealId: 'd1', assignee: 'u1', due: d(0), done: false, priority: 'high', createdAt: iso(-2) },
    { id: 't2', title: 'Prepare discovery questionnaire', dealId: 'd6', assignee: 'u3', due: d(0), done: false, priority: 'medium', createdAt: iso(-3) },
    { id: 't3', title: 'Revise pricing — 3 tiers', dealId: 'd3', assignee: 'u3', due: d(1), done: false, priority: 'high', createdAt: iso(-3) },
    { id: 't4', title: 'Chase SEO proposal feedback', dealId: 'd8', assignee: 'u1', due: d(-2), done: false, priority: 'medium', createdAt: iso(-6) },
    { id: 't5', title: 'API integration sprint', dealId: 'd4', assignee: 'u4', due: d(6), done: false, priority: 'urgent', createdAt: iso(-10) },
    { id: 't6', title: 'Auth module', dealId: 'd4', assignee: 'u4', due: d(-8), done: true, priority: 'high', createdAt: iso(-25) },
    { id: 't7', title: 'Send final logo files for review', dealId: 'd9', assignee: 'u3', due: d(2), done: false, priority: 'high', createdAt: iso(-4) },
    { id: 't8', title: 'Update agency portfolio page', dealId: null, assignee: 'u2', due: d(5), done: false, priority: 'low', createdAt: iso(-1) },
    { id: 't9', title: 'Raise invoice #2 for StartupX', dealId: 'd4', assignee: 'u1', due: d(3), done: false, priority: 'medium', createdAt: iso(-1) },
  ];

  const events = [
    { id: 'e1', title: 'Discovery call — HealthTrack', type: 'call', start: at(0, 11), end: at(0, 11, 45), dealId: 'd6', attendees: ['u3', 'u1'], location: 'Google Meet' },
    { id: 'e2', title: 'Weekly team stand-up', type: 'internal', start: at(0, 9, 30), end: at(0, 10), dealId: null, attendees: ['u1', 'u2', 'u3', 'u4'], location: 'Studio' },
    { id: 'e3', title: 'Pricing negotiation — GreenField', type: 'meeting', start: at(1, 15), end: at(1, 16), dealId: 'd3', attendees: ['u3', 'u1'], location: 'Client office' },
    { id: 'e4', title: 'Proposal walkthrough — BlueWave', type: 'meeting', start: at(2, 12), end: at(2, 13), dealId: 'd2', attendees: ['u2'], location: 'Zoom' },
    { id: 'e5', title: 'Logo review with Lumen', type: 'review', start: at(3, 16), end: at(3, 17), dealId: 'd9', attendees: ['u3', 'u4'], location: 'Google Meet' },
    { id: 'e6', title: 'Sprint demo — StartupX', type: 'review', start: at(6, 14), end: at(6, 15), dealId: 'd4', attendees: ['u4', 'u1'], location: 'Zoom' },
    { id: 'e7', title: 'Kickoff — Payments landing pages', type: 'meeting', start: at(-1, 10), end: at(-1, 11), dealId: 'd10', attendees: ['u2', 'u4'], location: 'Studio' },
    { id: 'e8', title: 'Monthly finance review', type: 'internal', start: at(8, 17), end: at(8, 18), dealId: null, attendees: ['u1'], location: '' },
  ];

  return {
    team, clients, deals, tasks, events,
    settings: { currency: '₹', rottingDays: 7, monthlyTarget: 500000, userId: 'u1' },
  };
}
