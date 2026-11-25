import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Download, Upload, RotateCcw, Trash2, UserPlus, X } from 'lucide-react';
import useCRMStore from '../store/useCRMStore';
import { download, todayStr } from '../lib/utils';
import { ask } from '../lib/confirm';
import { Avatar, Segmented } from '../components/ui';

function Section({ title, sub, children }) {
  return (
    <div className="card">
      <div className="card-head"><div><div className="card-title">{title}</div>{sub && <div className="tiny muted">{sub}</div>}</div></div>
      <div className="card-pad stack">{children}</div>
    </div>
  );
}

export default function Settings() {
  const s = useCRMStore();
  const { team, settings, theme, updateSettings, setTheme, addMember, removeMember, updateMember } = s;
  const [nm, setNm] = useState({ name: '', role: '' });
  const fileRef = useRef(null);

  const exportBackup = () => {
    download(`agencycrm-backup-${todayStr()}.json`, JSON.stringify(s.exportData(), null, 2), 'application/json');
    toast.success('Backup downloaded');
  };
  const importBackup = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      s.importData(JSON.parse(await file.text()));
      toast.success('Backup restored');
    } catch (err) {
      toast.error(err.message || 'Could not read that file');
    }
    e.target.value = '';
  };

  return (
    <div className="page stack" style={{ maxWidth: 860, gap: 16 }}>
      <div className="page-head" style={{ marginBottom: 4 }}>
        <div><h1 className="page-title">Settings</h1><p className="page-sub">Workspace preferences, team and data</p></div>
      </div>

      <Section title="Workspace">
        <div className="grid-3">
          <div className="field">
            <label>Signed in as</label>
            <select className="select" value={settings.userId} onChange={(e) => updateSettings({ userId: e.target.value })}>
              {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Currency</label>
            <select className="select" value={settings.currency} onChange={(e) => updateSettings({ currency: e.target.value })}>
              {['₹', '$', '€', '£', 'AED '].map((c) => <option key={c} value={c}>{c.trim()}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Monthly revenue target</label>
            <input className="input" inputMode="numeric" value={settings.monthlyTarget} onChange={(e) => updateSettings({ monthlyTarget: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
          </div>
        </div>
        <div className="grid-3">
          <div className="field">
            <label title="Open deals with no stage change for this many days are flagged">Flag idle deals after (days)</label>
            <input className="input" type="number" min={1} max={90} value={settings.rottingDays} onChange={(e) => updateSettings({ rottingDays: Math.max(1, Number(e.target.value) || 7) })} />
          </div>
          <div className="field">
            <label>Theme</label>
            <Segmented value={theme} onChange={setTheme} options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]} />
          </div>
        </div>
      </Section>

      <Section title="Team" sub="Owners for deals, assignees for tasks and attendees for events">
        {team.map((m) => (
          <div key={m.id} className="row">
            <Avatar member={m} size={30} />
            <input className="input" style={{ flex: 2 }} value={m.name} onChange={(e) => updateMember(m.id, { name: e.target.value })} aria-label="Name" />
            <input className="input" style={{ flex: 2 }} value={m.role || ''} onChange={(e) => updateMember(m.id, { role: e.target.value })} aria-label="Role" />
            <input type="color" value={m.color} onChange={(e) => updateMember(m.id, { color: e.target.value })} style={{ width: 34, height: 34, border: 'none', background: 'none', cursor: 'pointer' }} aria-label="Colour" />
            <button className="icon-btn sm" disabled={m.id === settings.userId} title={m.id === settings.userId ? "You can't remove yourself" : 'Remove'}
              onClick={() => ask(`Remove ${m.name}? Their deals stay but become unassigned.`, () => removeMember(m.id), { label: 'Remove' })}><X size={15} /></button>
          </div>
        ))}
        <form className="row" onSubmit={(e) => { e.preventDefault(); if (!nm.name.trim()) return; addMember(nm.name.trim(), nm.role.trim()); setNm({ name: '', role: '' }); toast.success('Member added'); }}>
          <input className="input" style={{ flex: 2 }} placeholder="Name" value={nm.name} onChange={(e) => setNm({ ...nm, name: e.target.value })} />
          <input className="input" style={{ flex: 2 }} placeholder="Role" value={nm.role} onChange={(e) => setNm({ ...nm, role: e.target.value })} />
          <button className="btn btn-ghost"><UserPlus size={14} /> Add</button>
        </form>
      </Section>

      <Section title="Data" sub="Everything is stored in this browser. Export regularly to keep a backup or move to another device.">
        <div className="row wrap">
          <button className="btn btn-ghost" onClick={exportBackup}><Download size={14} /> Export backup (.json)</button>
          <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}><Upload size={14} /> Restore backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importBackup} />
        </div>
        <div className="row wrap">
          <button className="btn btn-ghost" onClick={() => ask('Replace all current data with fresh demo data?', () => { s.resetDemo(); toast.success('Demo data loaded'); }, { label: 'Load demo data' })}><RotateCcw size={14} /> Load demo data</button>
          <button className="btn btn-danger" onClick={() => ask('Delete ALL deals, clients, tasks and events? Export a backup first if unsure.', () => { s.clearAll(); toast('Workspace cleared'); }, { label: 'Delete everything' })}><Trash2 size={14} /> Start empty</button>
        </div>
      </Section>

      <Section title="Keyboard shortcuts">
        <div className="grid-2 small">
          {[['Ctrl / ⌘ + K', 'Command palette & search'], ['/', 'Search'], ['N', 'New deal'], ['E', 'New event'], ['Esc', 'Close panel / dialog'], ['Space (on card)', 'Pick up & move a card with arrow keys']].map(([k, v]) => (
            <div key={k} className="row-between"><span className="text-2">{v}</span><span className="kbd">{k}</span></div>
          ))}
        </div>
      </Section>
    </div>
  );
}
