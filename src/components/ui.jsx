import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { initials, cx } from '../lib/utils';
import useCRMStore from '../store/useCRMStore';
import { useEscape } from '../lib/hooks';

export function Avatar({ member, name, size = 26, title }) {
  const n = member?.name || name || '?';
  const color = member?.color || '#6366f1';
  return (
    <span className="avatar" title={title || n} style={{ width: size, height: size, background: color, fontSize: size * 0.38 }}>
      {initials(n)}
    </span>
  );
}

export function MemberAvatar({ id, size }) {
  const m = useCRMStore((s) => s.team.find((x) => x.id === id));
  return <Avatar member={m} name={m ? undefined : 'Unassigned'} size={size} />;
}

export function Badge({ color = '#6366f1', children, solid, style }) {
  return (
    <span className="badge" style={{ background: solid ? color : `${color}1f`, color: solid ? '#fff' : color, ...style }}>
      {children}
    </span>
  );
}

export function Dot({ color, size = 8 }) {
  return <span className="stage-dot" style={{ background: color, width: size, height: size }} />;
}

export function Modal({ title, onClose, children, footer, width = 560 }) {
  useEscape(onClose);
  return (
    <div className="modal-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <motion.div className="modal-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={onClose} />
      <motion.div
        className="modal"
        style={{ maxWidth: width }}
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18 }}
      >
        <div className="modal-head">
          <h3 style={{ fontSize: 16, fontWeight: 600 }}>{title}</h3>
          <button className="icon-btn sm" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        {children}
        {footer && <div className="modal-foot">{footer}</div>}
      </motion.div>
    </div>
  );
}

export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="empty">
      {Icon && <Icon size={28} style={{ opacity: 0.5, marginBottom: 4 }} />}
      {title && <div className="bold text-2">{title}</div>}
      {children && <div className="small">{children}</div>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}

export function Checkbox({ checked, onChange, label }) {
  return (
    <button
      type="button"
      className={cx('checkbox', checked && 'on')}
      onClick={(e) => { e.stopPropagation(); onChange(); }}
      aria-pressed={checked}
      aria-label={label}
    >
      {checked && <svg width="11" height="11" viewBox="0 0 12 12"><path d="M2 6.5l2.5 2.5L10 3.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}
    </button>
  );
}

export function Segmented({ value, onChange, options }) {
  return (
    <div className="segmented" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.icon && <o.icon size={14} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Kpi({ label, value, foot, icon: Icon, color = 'var(--accent-2)' }) {
  return (
    <div className="card kpi">
      <div className="kpi-label">{Icon && <Icon size={14} style={{ color }} />}{label}</div>
      <div className="kpi-value">{value}</div>
      {foot && <div className="kpi-foot">{foot}</div>}
    </div>
  );
}
