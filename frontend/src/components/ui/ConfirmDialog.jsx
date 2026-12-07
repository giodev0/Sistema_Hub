import Modal from './Modal';
import Button from './Button';

export default function ConfirmDialog({ title, message, confirmLabel = 'Confirmar', danger, pending = false, onConfirm, onClose }) {
  return (
    <Modal
      title={title}
      onClose={pending ? undefined : onClose}
      size="sm"
      footer={(
        <>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={pending}>{confirmLabel}</Button>
          <Button variant="secondary" onClick={onClose} disabled={pending}>Cancelar</Button>
        </>
      )}
    >
      <p className="confirm-text">{message}</p>
    </Modal>
  );
}
