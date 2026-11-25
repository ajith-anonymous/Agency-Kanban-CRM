import { useState } from 'react';
import toast from 'react-hot-toast';
import { Modal } from './ui';
import useCRMStore from '../store/useCRMStore';
import { LOST_REASONS } from '../lib/constants';

/** Capturing a lost reason (Pipedrive / HubSpot standard) feeds the "Why we lose" analytics. */
export default function LostReasonModal() {
  const prompt = useCRMStore((s) => s.lostPrompt);
  const deal = useCRMStore((s) => s.deals.find((d) => d.id === prompt?.dealId));
  const [reason, setReason] = useState(LOST_REASONS[0]);
  const [note, setNote] = useState('');
  const close = () => useCRMStore.setState({ lostPrompt: null });

  const confirm = () => {
    const s = useCRMStore.getState();
    s.moveDeal(prompt.dealId, 'sales', 'lost', prompt.overId, { lostReason: reason });
    if (note.trim()) s.addNote(prompt.dealId, note.trim());
    toast('Marked as lost — reason saved for analytics', { icon: '📉' });
    close();
  };

  return (
    <Modal title={`Mark “${deal?.title}” as lost`} onClose={close} width={460}
      footer={<>
        <button className="btn btn-ghost" onClick={close}>Cancel</button>
        <button className="btn btn-danger" onClick={confirm}>Mark as lost</button>
      </>}>
      <div className="modal-body">
        <p className="small text-2">Why was this deal lost? This powers the loss-reason report.</p>
        <div className="stack" style={{ gap: 6 }}>
          {LOST_REASONS.map((r) => (
            <label key={r} className="row" style={{ cursor: 'pointer', padding: '7px 10px', borderRadius: 8, border: `1px solid ${reason === r ? 'var(--danger)' : 'var(--border)'}`, background: reason === r ? 'rgba(239,68,68,.08)' : 'transparent' }}>
              <input type="radio" name="lost" checked={reason === r} onChange={() => setReason(r)} /> {r}
            </label>
          ))}
        </div>
        <textarea className="textarea" placeholder="Optional note (what could we do differently?)" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
    </Modal>
  );
}
