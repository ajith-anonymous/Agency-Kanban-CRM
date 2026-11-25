import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DndContext, DragOverlay, closestCorners, PointerSensor, TouchSensor, KeyboardSensor,
  useSensor, useSensors, useDroppable,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, sortableKeyboardCoordinates, arrayMove } from '@dnd-kit/sortable';
import { Plus, Filter, X, Search, Hourglass, Trophy, Rocket, ChevronsLeftRight, ThumbsDown } from 'lucide-react';
import useCRMStore from '../store/useCRMStore';
import { SALES_STAGES, DELIVERY_STAGES, PRIORITIES, SERVICE_TYPES } from '../lib/constants';
import { fmtMoney, cx } from '../lib/utils';
import { isStale, weighted } from '../lib/insights';
import { moveDealWithEffects } from '../lib/actions';
import DealCard, { CardBody } from '../components/DealCard';
import { Segmented, Dot } from '../components/ui';

const BOARDS = {
  sales: { field: 'stage', order: 'order', stages: SALES_STAGES },
  delivery: { field: 'projectStage', order: 'pOrder', stages: DELIVERY_STAGES },
};
const CLOSED_WINDOW_DAYS = 30;

function Column({ stage, deals, board, highlight, ctx, onAdd, collapsed, onExpand }) {
  const { setNodeRef } = useDroppable({ id: `col:${stage.id}`, data: { type: 'column', stage: stage.id } });
  const total = deals.reduce((s, d) => s + (d.value || 0), 0);
  const wtd = deals.reduce((s, d) => s + weighted(d), 0);
  if (collapsed) {
    return (
      <section ref={setNodeRef} className={cx('column collapsed', highlight && 'over')} aria-label={stage.title} onClick={onExpand} title={`Show ${stage.title.toLowerCase()} deals`}>
        <Dot color={stage.color} />
        <span className="bold" style={{ fontSize: 13 }}>{stage.title}</span>
        <span className="tiny muted bold">{deals.length} deals</span>
        <span className="small bold">{fmtMoney(total, { currency: ctx.settings.currency, compact: true })}</span>
        <span className="tiny muted" style={{ marginTop: 'auto' }}>Expand</span>
      </section>
    );
  }
  return (
    <section className={cx('column', highlight && 'over')} aria-label={stage.title}>
      <div className="column-head">
        <div className="row-between">
          <div className="row">
            <Dot color={stage.color} />
            <span className="bold" style={{ fontSize: 13 }}>{stage.title}</span>
            <span className="tiny muted bold">{deals.length}</span>
          </div>
          {onExpand && <button className="icon-btn sm" onClick={onExpand} aria-label="Collapse" title="Collapse"><ChevronsLeftRight size={14} /></button>}
          {onAdd && <button className="icon-btn sm" onClick={onAdd} aria-label={`Add deal to ${stage.title}`}><Plus size={15} /></button>}
        </div>
        <div className="row tiny muted" style={{ marginTop: 4, gap: 6 }}>
          <span className="bold text-2">{fmtMoney(total, { currency: ctx.settings.currency, compact: true })}</span>
          {board === 'sales' && stage.probability > 0 && stage.probability < 100 && (
            <span title="Weighted by win probability">· {fmtMoney(wtd, { currency: ctx.settings.currency, compact: true })} weighted ({stage.probability}%)</span>
          )}
        </div>
      </div>
      <div ref={setNodeRef} className="column-body">
        <SortableContext items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
          {deals.map((d) => (
            <DealCard key={d.id} deal={d} board={board} onOpen={ctx.openDeal}
              client={ctx.clientMap.get(d.clientId)} owner={ctx.teamMap.get(d.owner)}
              tasks={ctx.tasks} events={ctx.events} settings={ctx.settings} />
          ))}
        </SortableContext>
        {!deals.length && <div className="empty tiny" style={{ flex: 1, border: '1px dashed var(--border)', borderRadius: 10 }}>Drop deals here</div>}
      </div>
    </section>
  );
}

/** Pipedrive-style Won / Lost drop bar that appears at the bottom while dragging. */
function DropZone({ id, label, color, icon: Icon }) {
  const { setNodeRef, isOver } = useDroppable({ id: `zone:${id}`, data: { type: 'column', stage: id } });
  return (
    <div ref={setNodeRef} className="dropzone" style={{ borderColor: color, background: isOver ? color : `${color}1f`, color: isOver ? '#fff' : color }}>
      <Icon size={16} /> {label}
    </div>
  );
}

export default function Pipeline() {
  const [params, setParams] = useSearchParams();
  const board = params.get('board') === 'delivery' ? 'delivery' : 'sales';
  const cfg = BOARDS[board];
  const { deals, clients, team, tasks, events, settings, openDeal, openDealForm } = useCRMStore();
  const [activeId, setActiveId] = useState(null);
  const [overStage, setOverStage] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [expanded, setExpanded] = useState({ won: false, lost: false });
  const [f, setF] = useState({ q: '', owner: '', priority: '', service: '', staleOnly: false, allClosed: false });

  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);
  const teamMap = useMemo(() => new Map(team.map((m) => [m.id, m])), [team]);
  const ctx = { clientMap, teamMap, tasks, events, settings, openDeal };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates, keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] } }),
  );

  const visible = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    const cutoff = Date.now() - CLOSED_WINDOW_DAYS * 86400000;
    return deals.filter((d) => {
      if (board === 'delivery' && d.status !== 'won') return false;
      if (board === 'sales' && !f.allClosed && d.status !== 'open') {
        const closedAt = new Date(d.wonAt || d.lostAt || d.stageChangedAt).getTime();
        if (closedAt < cutoff) return false;
      }
      if (f.owner && d.owner !== f.owner) return false;
      if (f.priority && d.priority !== f.priority) return false;
      if (f.service && d.serviceType !== f.service) return false;
      if (f.staleOnly && !isStale(d, settings.rottingDays)) return false;
      if (q && !`${d.title} ${clientMap.get(d.clientId)?.name || ''} ${(d.tags || []).join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [deals, board, f, settings.rottingDays, clientMap]);

  const columns = useMemo(() => {
    const m = new Map(cfg.stages.map((s) => [s.id, []]));
    for (const d of visible) m.get(d[cfg.field])?.push(d);
    for (const arr of m.values()) arr.sort((a, b) => (a[cfg.order] ?? 0) - (b[cfg.order] ?? 0));
    return m;
  }, [visible, cfg]);

  const stageOf = (id) => {
    if (!id) return null;
    if (String(id).startsWith('col:') || String(id).startsWith('zone:')) return String(id).split(':')[1];
    return deals.find((d) => d.id === id)?.[cfg.field] || null;
  };

  const onDragEnd = ({ active, over }) => {
    setActiveId(null); setOverStage(null);
    if (!over) return;
    const from = stageOf(active.id);
    const to = stageOf(over.id);
    if (!to) return;
    const overIsDeal = !/^(col|zone):/.test(String(over.id));
    if (from === to) {
      if (!overIsDeal || over.id === active.id) return;
      const ids = columns.get(to).map((d) => d.id);
      const next = arrayMove(ids, ids.indexOf(active.id), ids.indexOf(over.id));
      const after = next[next.indexOf(active.id) + 1] || null;
      useCRMStore.getState().moveDeal(active.id, board, to, after);
      return;
    }
    moveDealWithEffects(active.id, board, to, overIsDeal ? over.id : null);
  };

  // Summary strip
  const open = deals.filter((d) => d.status === 'open');
  const pipeVal = open.reduce((s, d) => s + d.value, 0);
  const wtdVal = open.reduce((s, d) => s + weighted(d), 0);
  const staleCount = open.filter((d) => isStale(d, settings.rottingDays)).length;
  const projects = deals.filter((d) => d.status === 'won' && d.projectStage !== 'delivered');
  const activeFilters = [f.owner, f.priority, f.service, f.staleOnly].filter(Boolean).length;
  const activeDeal = activeId && deals.find((d) => d.id === activeId);
  const cur = settings.currency;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="page" style={{ paddingBottom: 12, width: '100%', maxWidth: 'none' }}>
        <div className="page-head" style={{ marginBottom: 12 }}>
          <div>
            <h1 className="page-title">{board === 'sales' ? 'Sales pipeline' : 'Delivery board'}</h1>
            <p className="page-sub">
              {board === 'sales'
                ? <>{open.length} open · {fmtMoney(pipeVal, { currency: cur, compact: true })} pipeline · <b className="text-2">{fmtMoney(wtdVal, { currency: cur, compact: true })}</b> weighted forecast{staleCount > 0 && <> · <span className="down">{staleCount} idle</span></>}</>
                : <>{projects.length} active projects · {fmtMoney(projects.reduce((s, d) => s + d.value, 0), { currency: cur, compact: true })} in delivery</>}
            </p>
          </div>
          <div className="row wrap">
            <Segmented value={board} onChange={(v) => setParams(v === 'sales' ? {} : { board: v })}
              options={[{ value: 'sales', label: 'Sales', icon: Trophy }, { value: 'delivery', label: 'Delivery', icon: Rocket }]} />
            <div style={{ position: 'relative' }}>
              <Search size={14} className="muted" style={{ position: 'absolute', left: 10, top: 10 }} />
              <input className="input" style={{ width: 190, paddingLeft: 30, height: 34 }} placeholder="Filter board…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
            </div>
            <button className={cx('btn btn-ghost', activeFilters && 'on')} onClick={() => setShowFilters((x) => !x)}>
              <Filter size={14} /> Filters {activeFilters > 0 && <span className="badge" style={{ background: 'var(--accent)', color: '#fff', height: 17, padding: '0 6px' }}>{activeFilters}</span>}
            </button>
            {board === 'sales' && <button className="btn btn-primary" onClick={() => openDealForm()}><Plus size={15} /> Deal</button>}
          </div>
        </div>

        {showFilters && (
          <div className="card row wrap" style={{ padding: 10, gap: 8 }}>
            <select className="select" style={{ width: 160 }} value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value })}>
              <option value="">All owners</option>
              {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <select className="select" style={{ width: 140 }} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>
              <option value="">All priorities</option>
              {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <select className="select" style={{ width: 170 }} value={f.service} onChange={(e) => setF({ ...f, service: e.target.value })}>
              <option value="">All services</option>
              {SERVICE_TYPES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <button className="btn btn-ghost" style={f.staleOnly ? { borderColor: 'var(--danger)', color: 'var(--danger)' } : undefined} onClick={() => setF({ ...f, staleOnly: !f.staleOnly })}>
              <Hourglass size={14} /> Idle ≥ {settings.rottingDays}d
            </button>
            {board === 'sales' && (
              <label className="row small text-2" style={{ cursor: 'pointer' }}>
                <input type="checkbox" checked={f.allClosed} onChange={(e) => setF({ ...f, allClosed: e.target.checked })} />
                Show all closed deals (default: last {CLOSED_WINDOW_DAYS} days)
              </label>
            )}
            {(activeFilters > 0 || f.q) && <button className="btn btn-ghost" onClick={() => setF({ q: '', owner: '', priority: '', service: '', staleOnly: false, allClosed: f.allClosed })}><X size={14} /> Clear</button>}
          </div>
        )}
      </div>

      <div style={{ flex: 1, overflowX: 'auto', overflowY: 'hidden', minHeight: 0 }}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={({ active }) => setActiveId(active.id)}
          onDragOver={({ over }) => setOverStage(stageOf(over?.id))}
          onDragEnd={onDragEnd}
          onDragCancel={() => { setActiveId(null); setOverStage(null); }}
        >
          <div className="board">
            {cfg.stages.map((s) => (
              <Column key={s.id} stage={s} deals={columns.get(s.id)} board={board} ctx={ctx}
                collapsed={board === 'sales' && (s.id === 'won' || s.id === 'lost') && !expanded[s.id]}
                onExpand={board === 'sales' && (s.id === 'won' || s.id === 'lost') ? () => setExpanded((e) => ({ ...e, [s.id]: !e[s.id] })) : null}
                highlight={activeId && overStage === s.id && stageOf(activeId) !== s.id}
                onAdd={board === 'sales' && s.id !== 'lost' ? () => openDealForm({ stage: s.id }) : null} />
            ))}
          </div>
          {activeId && board === 'sales' && (
            <div className="dropbar">
              <DropZone id="won" label="Drop to mark Won" color="#22c55e" icon={Trophy} />
              <DropZone id="lost" label="Drop to mark Lost" color="#ef4444" icon={ThumbsDown} />
            </div>
          )}
          <DragOverlay dropAnimation={{ duration: 180 }}>
            {activeDeal && (
              <div style={{ width: 268 }}>
                <CardBody deal={activeDeal} board={board} overlay client={clientMap.get(activeDeal.clientId)} owner={teamMap.get(activeDeal.owner)} tasks={tasks} events={events} settings={settings} />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}
