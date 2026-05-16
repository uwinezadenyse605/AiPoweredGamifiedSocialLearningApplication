import { AlertCircle } from 'lucide-react'
import type { DeleteTarget } from '../../admin/types'

type DeleteConfirmModalProps = {
  target: DeleteTarget | null
  isDeleting: boolean
  onClose: () => void
  onConfirm: () => void
}

function DeleteConfirmModal({ target, isDeleting, onClose, onConfirm }: DeleteConfirmModalProps) {
  if (!target) return null

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div className="modal-card delete-modal" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-block">
            <div className="modal-icon delete-modal-icon">
              <AlertCircle size={22} />
            </div>
            <div>
              <p className="eyebrow">Confirm deletion</p>
              <h3 id="delete-modal-title">Delete {target.kind === 'reward' ? 'reward' : 'rank'}</h3>
            </div>
          </div>
          <button type="button" className="ghost" onClick={onClose}>
            Close
          </button>
        </div>

        <p className="delete-copy">
          Delete <strong>{target.label}</strong>? This action cannot be undone.
        </p>

        <div className="actions modal-actions">
          <button type="button" className="ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="danger" onClick={onConfirm} disabled={isDeleting}>
            {isDeleting ? 'Deleting...' : 'Delete permanently'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteConfirmModal
