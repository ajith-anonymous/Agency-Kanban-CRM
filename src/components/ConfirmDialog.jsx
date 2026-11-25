import useCRMStore from '../store/useCRMStore';
import { Modal } from './ui';

export default function ConfirmDialog() {
  const d = useCRMStore((s) => s.confirmDialog);
  if (!d) return null;
  const close = () => useCRMStore.setState({ confirmDialog: null });
  return (
    <Modal title="Are you sure?" onClose={close} width={420}
      footer={<>
        <button className="btn btn-ghost" onClick={close}>Cancel</button>
        <button autoFocus className={`btn ${d.danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => { close(); d.onYes(); }}>{d.label}</button>
      </>}>
      <div className="modal-body"><p className="text-2">{d.message}</p></div>
    </Modal>
  );
}
