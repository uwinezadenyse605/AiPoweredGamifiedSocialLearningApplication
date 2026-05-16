import type { FormEvent } from 'react'
import { Sparkles, Hash, Gift, Tag, PenLine } from 'lucide-react'
import type { RewardCategory, RewardFormState } from '../../admin/types'

type RewardModalProps = {
  open: boolean
  mode: 'create' | 'edit'
  form: RewardFormState
  isSaving: boolean
  isLoadingRewardId: boolean
  categories: RewardCategory[]
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onChange: (patch: Partial<RewardFormState>) => void
}

function RewardModal({
  open,
  mode,
  form,
  isSaving,
  isLoadingRewardId,
  categories,
  onClose,
  onSubmit,
  onChange,
}: RewardModalProps) {
  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="reward-modal-title" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-block">
            <div className="modal-icon reward-modal-icon">
              <Sparkles size={22} />
            </div>
            <div>
              <p className="eyebrow">Rewards</p>
              <h3 id="reward-modal-title">{mode === 'edit' ? 'Edit Reward' : 'Add Reward'}</h3>
            </div>
          </div>
          <button type="button" className="ghost" onClick={onClose}>
            Close
          </button>
        </div>

        <form className="modal-form" onSubmit={onSubmit}>
          <div className="modal-grid-two">
            <label className="modal-field">
              <span><Hash size={14} /> Reward ID</span>
              <input
                value={form.rewardId}
                readOnly
                placeholder="Reward ID"
              />
              {mode === 'create' && (
                <small className="hint-text">{isLoadingRewardId ? 'Checking database for next ID...' : 'Reward ID is auto-generated.'}</small>
              )}
            </label>
            <label className="modal-field">
              <span><Gift size={14} /> Reward name</span>
              <input
                value={form.title}
                onChange={(event) => onChange({ title: event.target.value })}
                placeholder="Reward name"
              />
            </label>
          </div>
          <div className="modal-grid-two">
            <label className="modal-field">
              <span><Tag size={14} /> Category</span>
              <select
                value={form.category}
                onChange={(event) => onChange({ category: event.target.value as RewardCategory })}
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
            <label className="modal-field">
              <span><Sparkles size={14} /> Points to unlock</span>
              <input
                type="number"
                min="0"
                value={form.pointsToUnlock}
                onChange={(event) => onChange({ pointsToUnlock: event.target.value })}
                placeholder="Points to unlock"
              />
            </label>
          </div>
          <label className="modal-field">
            <span><PenLine size={14} /> Description</span>
            <textarea
              value={form.description}
              onChange={(event) => onChange({ description: event.target.value })}
              placeholder="Description"
              rows={4}
            />
          </label>
          <div className="actions modal-actions">
            <button type="button" className="ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : mode === 'edit' ? 'Save Reward' : 'Create Reward'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default RewardModal
