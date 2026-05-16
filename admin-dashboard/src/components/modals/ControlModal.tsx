import type { FormEvent } from 'react'
import type { AdminSettings, ControlModalMode } from '../../admin/types'
import { Sparkles, TrendingUp, AlertCircle, Clock, Hash, Tag, PenLine, Settings } from 'lucide-react'

type Props = {
  open: boolean
  mode: ControlModalMode
  draft: AdminSettings
  expiryInput: string
  isSaving: boolean
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onDraftChange: (updates: Partial<AdminSettings>) => void
  onExpiryInputChange: (value: string) => void
}

export default function ControlModal(props: Props) {
  const { open, mode, draft, expiryInput, isSaving, onClose, onSubmit, onDraftChange, onExpiryInputChange } = props

  if (!open) return null

  const getIcon = () => {
    switch (mode) {
      case 'mission':
        return <Sparkles size={22} />
      case 'news':
        return <TrendingUp size={22} />
      case 'notification':
        return <AlertCircle size={22} />
      case 'expiry':
        return <Clock size={22} />
    }
  }

  const getIconClass = () => {
    switch (mode) {
      case 'mission':
        return 'quiz-modal-icon'
      case 'news':
        return 'news-modal-icon'
      case 'notification':
        return 'notify-modal-icon'
      case 'expiry':
        return 'expiry-modal-icon'
    }
  }

  const getTitle = () => {
    switch (mode) {
      case 'mission':
        return 'Cipher Missions'
      case 'news':
        return 'News'
      case 'notification':
        return 'Notifications'
      case 'expiry':
        return 'App Access'
    }
  }

  const getFormTitle = () => {
    switch (mode) {
      case 'mission':
        return 'Edit Cipher Mission Controls'
      case 'news':
        return 'Edit News Controls'
      case 'notification':
        return 'Edit Notification Controls'
      case 'expiry':
        return 'Edit Expiry Controls'
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div className="modal-card control-modal" role="dialog" aria-modal="true" aria-labelledby="control-modal-title" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-block">
            <div className={`modal-icon ${getIconClass()}`}>{getIcon()}</div>
            <div>
              <p className="eyebrow">{getTitle()}</p>
              <h3 id="control-modal-title">{getFormTitle()}</h3>
            </div>
          </div>
          <button type="button" className="ghost" onClick={onClose}>
            Close
          </button>
        </div>

        <form className="modal-form" onSubmit={onSubmit}>
          {mode === 'news' && (
            <>
              <div className="modal-grid-two">
                <label className="modal-field">
                  <span><TrendingUp size={14} /> News mode</span>
                  <select
                    value={draft.newsMode}
                    onChange={(event) =>
                      onDraftChange({ newsMode: event.target.value as AdminSettings['newsMode'] })
                    }
                  >
                    <option value="hybrid">Hybrid</option>
                    <option value="local">Local Rwanda only</option>
                    <option value="global">Global cybersecurity</option>
                  </select>
                </label>
                <label className="modal-field">
                  <span><Hash size={14} /> Maximum articles</span>
                  <input
                    type="number"
                    min="5"
                    value={draft.newsMaxArticles}
                    onChange={(event) =>
                      onDraftChange({ newsMaxArticles: Number(event.target.value) || 5 })
                    }
                    placeholder="Maximum articles"
                  />
                </label>
              </div>
            </>
          )}

          {mode === 'mission' && (
            <>
              <div className="modal-grid-two">
                <div className="modal-field">
                  <span><Sparkles size={14} /> Mission mode</span>
                  <label className="toggle-row modal-toggle-row">
                    <input
                      type="checkbox"
                      checked={draft.missionModeEnabled}
                      onChange={(event) =>
                        onDraftChange({ missionModeEnabled: event.target.checked })
                      }
                    />
                    Enable cipher mission gameplay mode
                  </label>
                </div>
                <div className="modal-field">
                  <span><Settings size={14} /> Firestore catalog</span>
                  <label className="toggle-row modal-toggle-row">
                    <input
                      type="checkbox"
                      checked={draft.missionAllowFirestoreCatalog}
                      onChange={(event) =>
                        onDraftChange({ missionAllowFirestoreCatalog: event.target.checked })
                      }
                    />
                    Read mission content from cipher_missions first
                  </label>
                </div>
              </div>
              <div className="modal-grid-two">
                <label className="modal-field">
                  <span><Hash size={14} /> Minimum rounds</span>
                  <input
                    type="number"
                    min="1"
                    value={draft.missionRoundCountMin}
                    onChange={(event) =>
                      onDraftChange({ missionRoundCountMin: Number(event.target.value) || 1 })
                    }
                    placeholder="Minimum rounds"
                  />
                </label>
                <label className="modal-field">
                  <span><Hash size={14} /> Maximum rounds</span>
                  <input
                    type="number"
                    min="1"
                    value={draft.missionRoundCountMax}
                    onChange={(event) =>
                      onDraftChange({ missionRoundCountMax: Number(event.target.value) || 1 })
                    }
                    placeholder="Maximum rounds"
                  />
                </label>
              </div>
            </>
          )}

          {mode === 'notification' && (
            <>
              <div className="modal-field">
                <span><AlertCircle size={14} /> Notifications</span>
                <label className="toggle-row modal-toggle-row">
                  <input
                    type="checkbox"
                    checked={draft.notificationsEnabled}
                    onChange={(event) =>
                      onDraftChange({ notificationsEnabled: event.target.checked })
                    }
                  />
                  Enable daily reminder notifications
                </label>
              </div>
              <div className="modal-grid-two">
                <div className="modal-field">
                  <span><Tag size={14} /> Notification title</span>
                  <input
                    value={draft.notificationTitle}
                    onChange={(event) =>
                      onDraftChange({ notificationTitle: event.target.value })
                    }
                    placeholder="Notification title"
                  />
                </div>
                <div className="modal-field">
                  <span><PenLine size={14} /> Notification body</span>
                  <textarea
                    value={draft.notificationBody}
                    onChange={(event) =>
                      onDraftChange({ notificationBody: event.target.value })
                    }
                    placeholder="Notification body"
                    rows={4}
                  />
                </div>
              </div>
            </>
          )}

          {mode === 'expiry' && (
            <>
              <div className="modal-field">
                <span><Clock size={14} /> App expiry</span>
                <label className="toggle-row modal-toggle-row">
                  <input
                    type="checkbox"
                    checked={draft.appExpiryEnabled}
                    onChange={(event) =>
                      onDraftChange({ appExpiryEnabled: event.target.checked })
                    }
                  />
                  Enable app expiry screen
                </label>
              </div>
              <div className="modal-field">
                <span><Clock size={14} /> Expiry date and time</span>
                <input
                  type="datetime-local"
                  value={expiryInput}
                  onChange={(event) => onExpiryInputChange(event.target.value)}
                  disabled={!draft.appExpiryEnabled}
                />
              </div>
              <p className="hint-text">
                When enabled, the app shows the expired screen after this date and time.
              </p>
            </>
          )}

          <div className="actions modal-actions">
            <button type="button" className="ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
