import type { FormEvent } from 'react'
import { Sparkles, Tag, Hash, Users } from 'lucide-react'

type AiMissionFormState = {
  theme: string
  audience: string
  topic: 'HEALTH' | 'WELLNESS' | 'CYBER'
  modelId: string
  roundCount: string
}

type GeminiModelOption = {
  value: string
  label: string
}

type Props = {
  open: boolean
  form: AiMissionFormState
  isGenerating: boolean
  geminiModelOptions: GeminiModelOption[]
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onFormChange: (updates: Partial<AiMissionFormState>) => void
}

export default function AIMissionModal(props: Props) {
  const { open, form, isGenerating, geminiModelOptions, onClose, onSubmit, onFormChange } = props

  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div className="modal-card control-modal" role="dialog" aria-modal="true" aria-labelledby="ai-mission-modal-title" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-block">
            <div className="modal-icon quiz-modal-icon">
              <Sparkles size={22} />
            </div>
            <div>
              <p className="eyebrow">Cipher Missions</p>
              <h3 id="ai-mission-modal-title">Generate AI Mission</h3>
            </div>
          </div>
          <button type="button" className="ghost" onClick={onClose}>
            Close
          </button>
        </div>

        <form className="modal-form" onSubmit={onSubmit}>
          <label className="modal-field">
            <span><Tag size={14} /> Theme or focus area</span>
            <input
              value={form.theme}
              onChange={(event) => onFormChange({ theme: event.target.value })}
              placeholder="e.g. Smart phone safety for students"
            />
          </label>

          <label className="modal-field">
            <span><Sparkles size={14} /> Gemini model</span>
            <select
              value={form.modelId}
              onChange={(event) => onFormChange({ modelId: event.target.value })}
            >
              {geminiModelOptions.map((model) => (
                <option key={model.value} value={model.value}>
                  {model.label}
                </option>
              ))}
            </select>
          </label>

          <div className="modal-grid-two">
            <label className="modal-field">
              <span><Tag size={14} /> Topic zone</span>
              <select
                value={form.topic}
                onChange={(event) =>
                  onFormChange({ topic: event.target.value as 'HEALTH' | 'WELLNESS' | 'CYBER' })
                }
              >
                <option value="HEALTH">HEALTH</option>
                <option value="WELLNESS">WELLNESS</option>
                <option value="CYBER">CYBER</option>
              </select>
            </label>

            <label className="modal-field">
              <span><Users size={14} /> Audience</span>
              <input
                value={form.audience}
                onChange={(event) => onFormChange({ audience: event.target.value })}
                placeholder="e.g. Teen learners"
              />
            </label>

            <label className="modal-field">
              <span><Hash size={14} /> Round count</span>
              <input
                type="number"
                min="3"
                max="10"
                value={form.roundCount}
                onChange={(event) => onFormChange({ roundCount: event.target.value })}
                placeholder="4"
              />
            </label>
          </div>

          <p className="hint-text">
            Generated content is always reviewed in the mission editor before publishing. If the selected model fails,
            the system automatically tries the remaining configured models before showing an error.
          </p>

          <div className="actions modal-actions">
            <button type="button" className="ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={isGenerating}>
              {isGenerating ? 'Generating...' : 'Generate Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
