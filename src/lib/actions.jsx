import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import useCRMStore from '../store/useCRMStore';
import { stageById } from './constants';

export function celebrate() {
  const colors = ['#6366f1', '#8b5cf6', '#22c55e', '#f59e0b', '#06b6d4'];
  confetti({ particleCount: 90, spread: 70, origin: { x: 0.3, y: 0.7 }, colors });
  confetti({ particleCount: 90, spread: 70, origin: { x: 0.7, y: 0.7 }, colors });
}

/** Single entry point for moving deals, so win/loss side-effects happen the same way everywhere. */
export function moveDealWithEffects(id, board, toStage, overId = null) {
  const s = useCRMStore.getState();
  const deal = s.deals.find((d) => d.id === id);
  if (!deal) return;
  const field = board === 'sales' ? 'stage' : 'projectStage';
  const changed = deal[field] !== toStage;

  if (board === 'sales' && toStage === 'lost' && changed) {
    useCRMStore.setState({ lostPrompt: { dealId: id, overId } });
    return;
  }
  s.moveDeal(id, board, toStage, overId);
  if (!changed) return;

  if (board === 'sales' && toStage === 'won') {
    celebrate();
    toast.success(`${deal.title} won! Added to the Delivery board.`, { duration: 4000, icon: '🏆' });
  } else if (board === 'delivery' && toStage === 'delivered') {
    toast.success('Project delivered 🚀 — remember to send the final invoice');
  } else {
    toast.success(`Moved to ${stageById(toStage)?.title}`);
  }
}

export function deleteDealWithUndo(id) {
  const s = useCRMStore.getState();
  const snap = s.deleteDeal(id);
  if (!snap.deal) return;
  toast((t) => (
    <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      Deleted “{snap.deal.title}”
      <button
        className="btn btn-sm btn-ghost"
        onClick={() => { useCRMStore.getState().restoreDeal(snap); toast.dismiss(t.id); toast.success('Restored'); }}
      >Undo</button>
    </span>
  ), { duration: 6000 });
}
