import type { FormEvent } from 'react'
import { Crown, Hash } from 'lucide-react'
import type { RankFormState } from '../../admin/types'

type RankModalProps = {
  open: boolean
  mode: 'create' | 'edit'
  form: RankFormState
  isSaving: boolean
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onChange: (patch: Partial<RankFormState>) => void
}

function RankModal({ open, mode, form, isSaving, onClose, onSubmit, onChange }: RankModalProps) {
  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="rank-modal-title" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-block">
            <div className="modal-icon rank-modal-icon">
              <Crown size={22} />
            </div>
            <div>
              <p className="eyebrow">Ranks</p>
              <h3 id="rank-modal-title">{mode === 'edit' ? 'Edit Rank' : 'Add Rank'}</h3>
            </div>
          </div>
          <button type="button" className="ghost" onClick={onClose}>
            Close
          </button>
        </div>

        <form className="modal-form" onSubmit={onSubmit}>
          <div className="modal-grid-two">
            <label className="modal-field">
              <span><Crown size={14} /> Rank name</span>
              <input
                value={form.name}
                onChange={(event) => onChange({ name: event.target.value })}
                placeholder="Rank name"
              />
            </label>
            <label className="modal-field">
              <span><Hash size={14} /> Minimum points</span>
              <input
                type="number"
                min="0"
                value={form.minPoints}
                onChange={(event) => onChange({ minPoints: event.target.value })}
                placeholder="Minimum points"
              />
            </label>
          </div>
          <div className="actions modal-actions">
            <button type="button" className="ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : mode === 'edit' ? 'Save Rank' : 'Create Rank'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default RankModal
