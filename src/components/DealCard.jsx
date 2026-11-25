import { memo } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CalendarClock, AlertTriangle, CheckSquare, Hourglass, Flag, Clock } from 'lucide-react';
import { fmtMoney, relDay, cx } from '../lib/utils';
import { priorityById, PAYMENT_STATUS } from '../lib/constants';
import { daysInStage, isStale, nextStep } from '../lib/insights';
import { Avatar } from './ui';

export const CardBody = memo(function CardBody({ deal, client, owner, tasks, events, settings, board, overlay }) {
  const prio = priorityById(deal.priority);
  const step = deal.status === 'open' ? nextStep(deal, tasks, events) : null;
  const stale = isStale(deal, settings.rottingDays);
  const dTasks = tasks.filter((t) => t.dealId === deal.id);
  const done = dTasks.filter((t) => t.done).length;
  const pay = PAYMENT_STATUS.find((p) => p.id === deal.paymentStatus);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className={cx('deal-card', overlay && 'overlay')}>
      <span className="prio" style={{ background: prio.color }} title={`${prio.label} priority`} />
      <div className="row-between" style={{ alignItems: 'flex-start' }}>
        <div className="grow">
          <div className="bold ellipsis" style={{ fontSize: 13 }}>{deal.title}</div>
          <div className="tiny muted ellipsis">{client?.name || 'No client'}</div>
        </div>
        <Avatar member={owner} size={22} />
      </div>
      <div className="row-between" style={{ marginTop: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 15 }}>{fmtMoney(deal.value, { currency: settings.currency })}</span>
        {stale && (
          <span className="badge" style={{ background: 'rgba(239,68,68,.12)', color: 'var(--danger)' }} title={`No stage change for ${daysInStage(deal)} days`}>
            <Hourglass size={10} /> {daysInStage(deal)}d idle
          </span>
        )}
        {deal.status === 'lost' && deal.lostReason && <span className="tiny down ellipsis" style={{ maxWidth: 140 }}>{deal.lostReason}</span>}
      </div>

      {board === 'sales' && deal.status === 'open' && (
        <div style={{ marginTop: 8 }}>
          {step ? (
            <div className={cx('step', step.overdue && 'bad')}>
              {step.kind === 'event' ? <CalendarClock size={11} /> : step.kind === 'task' ? <CheckSquare size={11} /> : <Flag size={11} />}
              <span className="ellipsis grow">{step.label}</span>
              <span style={{ flexShrink: 0 }}>{relDay(step.date)}</span>
            </div>
          ) : (
            <div className="step warn"><AlertTriangle size={11} /> No next step scheduled</div>
          )}
        </div>
      )}

      {board === 'delivery' && (
        <div className="row-between" style={{ marginTop: 8 }}>
          {deal.dueDate ? (
            <span className={cx('tiny row', deal.dueDate < today && deal.projectStage !== 'delivered' ? 'down' : 'muted')} style={{ gap: 4 }}>
              <Clock size={11} /> {relDay(deal.dueDate)}
            </span>
          ) : <span className="tiny muted">No deadline</span>}
          {pay && <span className="badge" style={{ background: `${pay.color}1f`, color: pay.color }}>{pay.label}</span>}
        </div>
      )}

      {(dTasks.length > 0 || deal.tags?.length > 0) && (
        <div className="row-between" style={{ marginTop: 8, gap: 6 }}>
          <div className="row" style={{ gap: 4, overflow: 'hidden' }}>
            {(deal.tags || []).slice(0, 2).map((t) => <span key={t} className="chip">#{t}</span>)}
          </div>
          {dTasks.length > 0 && <span className="tiny muted row" style={{ gap: 3, flexShrink: 0 }}><CheckSquare size={11} /> {done}/{dTasks.length}</span>}
        </div>
      )}
    </div>
  );
});

export default function DealCard({ deal, onOpen, ...rest }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id, data: { type: 'deal' },
  });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition, opacity: isDragging ? 0.35 : 1 }}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(deal.id)}
      onKeyDown={(e) => {
        listeners?.onKeyDown?.(e);
        if (e.key === 'Enter' && !e.defaultPrevented) onOpen(deal.id);
      }}
      aria-label={`${deal.title}. Press space to pick up and move, enter to open.`}
    >
      <CardBody deal={deal} {...rest} />
    </div>
  );
}
