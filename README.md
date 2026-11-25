# AgencyCRM — Pipeline, Delivery & Calendar

An internal CRM for agencies. Track deals from first lead to signed contract, run won work on a delivery board, and keep meetings, follow-ups, deadlines and tasks on one calendar.

Built with React 19, Vite, Zustand, dnd-kit, Framer Motion, date-fns and Recharts. All data is stored in the browser (localStorage), with JSON backup and restore.

Preview: https://agency-kanban-crms-d06b7c.netlify.app/

## Features

### Sales pipeline
- Kanban board: New Lead → Discovery → Proposal Sent → Negotiation → Won / Lost.
- Drag and drop between stages, reorder within a column, and move cards with the keyboard (Space, arrow keys, Space). Touch drag works on phones.
- **Won / Lost drop bar** appears at the bottom while you drag, so the closed columns never need scrolling to.
- **Weighted forecast.** Each stage has a win probability, overridable per deal. Column headers show the total and weighted value.
- **Next-step indicator.** Every card shows its next meeting, task or follow-up, and warns "No next step scheduled" when there isn't one.
- **Idle-deal flag.** Deals with no stage change for N days are flagged; N is configurable.
- **Lost reasons** are captured when a deal is marked lost and feed the "Why we lose" report.
- Confetti and a toast when a deal is won 🎉. Won deals move onto the delivery board automatically.
- Closed deals are hidden after 30 days to keep the board clean, with a toggle to show all.

### Delivery board
- Kickoff → In Progress → Client Review → Delivered, for won work.
- Delivery deadlines (overdue ones highlighted) and payment status (Pending / Invoiced / Partially paid / Paid) on each card.

### Calendar
- Month, Week, Day and Agenda views. The week and day views have an hour grid, a current-time line and side-by-side lanes for overlapping events.
- One calendar shows five layers, each of which can be toggled: meetings and calls, deal follow-ups, expected close dates, delivery deadlines and task due dates.
- **Drag anything to reschedule.** This works for events, follow-ups, close dates, deadlines and tasks, either to another day or to a time slot.
- Click a day or time slot to create an event. Events have a type, linked deal, attendees, location and agenda.
- **Conflict warning** when attendees are double-booked.
- Filter by team member.
- **Export .ics** for Google Calendar, Outlook or Apple Calendar.

### Deal workspace (side panel)
- A clickable stage path, plus Won, Lost and Reopen buttons.
- Overview: owner, service, dates, payment status, lead source, client contact (email, phone and website links), tags and notes.
- Activity timeline with notes, calls and emails, plus automatic stage-change history.
- Tasks with due dates, assignees and progress.
- Linked meetings, with a "Schedule" shortcut.

### Also included
- **Dashboard:** KPIs (open and weighted pipeline, won this month vs last month, win rate, money awaiting payment), monthly revenue target, a "Needs attention" list, today's agenda and recent activity.
- **Deals list:** sortable table, Open / Won / Lost tabs, search, owner filter, bulk reassign and delete, CSV export.
- **Tasks:** My / Team views, grouped into Overdue / Today / Next 7 days / Later. Tasks can be linked to deals.
- **Clients:** company records with contacts, lifetime value, open pipeline, deal history and last activity.
- **Reports:** revenue per month, weighted forecast, stage conversion, lost reasons, revenue by service, team leaderboard, win rate, average deal size and sales cycle.
- **Notifications** generated from live data: overdue tasks, follow-ups due, idle deals, meetings in the next 24 hours.
- **Command palette** (Ctrl/⌘ + K) to search deals, clients and tasks, or jump anywhere. Shortcuts: `N` new deal, `E` new event, `/` search, `Esc` close.
- **Real light and dark themes.** The theme follows your system setting by default.
- **Settings:** team members (name, role, colour), currency, monthly target, idle threshold, JSON backup and restore, load demo data, start empty.
- Responsive layout: off-canvas sidebar, swipeable board columns and an agenda-first calendar on phones.
- Undo after deleting a deal.

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run lint
```

`npm run build:preview` builds a single self-contained `dist-preview/index.html`, which uses in-memory routing for embedding.

### Deploying to Netlify
Build command `npm run build`, publish directory `dist`. `public/_redirects` handles client-side routes.

## Project structure

```
src/
  store/useCRMStore.js   Zustand store (persisted): deals, clients, tasks, events, team, settings
  lib/                   constants, demo seed, insights (forecast, next step, notifications), utils (money, dates, CSV, ICS)
  components/            Layout, DealCard, DealDrawer, DealForm, EventForm, LostReasonModal, CommandPalette, ConfirmDialog, ui
  pages/                 Dashboard, Pipeline, Deals, Calendar, Tasks, Clients, Analytics, Settings
```

Demo data is generated relative to today's date, so the app never opens with everything overdue.
