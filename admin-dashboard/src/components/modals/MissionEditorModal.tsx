import type { FormEvent } from 'react'
import type { CipherMissionRound } from '../../admin/types'
import { PenLine, Tag, Clock, HelpCircle, Hash, Users, Sparkles } from 'lucide-react'

type MissionEditorMode = 'create' | 'edit'

type Props = {
  open: boolean
  mode: MissionEditorMode
  docId: string
  missionId: string
  topic: string
  title: string
  summary: string
  estimatedMinutes: string
  isActive: boolean
  rounds: CipherMissionRound[]
  regeneratingRoundIndex: number | null
  isSaving: boolean
  isGenerating: boolean
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onDocIdChange: (value: string) => void
  onMissionIdChange: (value: string) => void
  onTopicChange: (value: string) => void
  onTitleChange: (value: string) => void
  onSummaryChange: (value: string) => void
  onEstimatedMinutesChange: (value: string) => void
  onIsActiveChange: (value: boolean) => void
  onRemixMission: () => void
  onAppendRound: () => void
  onRegenerateRound: (index: number) => void
  onRemoveRound: (index: number) => void
  onUpdateRound: (index: number, updates: Partial<CipherMissionRound>) => void
}

export default function MissionEditorModal(props: Props) {
  const {
    open,
    mode,
    docId,
    missionId,
    topic,
    title,
    summary,
    estimatedMinutes,
    isActive,
    rounds,
    regeneratingRoundIndex,
    isSaving,
    isGenerating,
    onClose,
    onSubmit,
    onDocIdChange,
    onMissionIdChange,
    onTopicChange,
    onTitleChange,
    onSummaryChange,
    onEstimatedMinutesChange,
    onIsActiveChange,
    onRemixMission,
    onAppendRound,
    onRegenerateRound,
    onRemoveRound,
    onUpdateRound,
  } = props

  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div className="modal-card control-modal" role="dialog" aria-modal="true" aria-labelledby="mission-editor-title" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-block">
            <div className="modal-icon quiz-modal-icon">
              <PenLine size={22} />
            </div>
            <div>
              <p className="eyebrow">Cipher Missions</p>
              <h3 id="mission-editor-title">Edit Mission Details</h3>
            </div>
          </div>
          <button type="button" className="ghost" onClick={onClose}>
            Close
          </button>
        </div>

        <form className="modal-form" onSubmit={onSubmit}>
          <div className="modal-grid-two">
            <label className="modal-field">
              <span><Tag size={14} /> Mission doc ID</span>
              <input
                value={docId}
                onChange={(event) => onDocIdChange(event.target.value)}
                placeholder="mission_doc_id"
                disabled={mode === 'edit'}
              />
            </label>
            <label className="modal-field">
              <span><Tag size={14} /> Mission ID</span>
              <input
                value={missionId}
                onChange={(event) => onMissionIdChange(event.target.value)}
                placeholder="mission_id"
              />
            </label>
          </div>

          <div className="modal-grid-two">
            <label className="modal-field">
              <span><Tag size={14} /> Topic</span>
              <input
                value={topic}
                onChange={(event) => onTopicChange(event.target.value.toUpperCase())}
                placeholder="CYBER"
              />
            </label>
            <label className="modal-field">
              <span><Clock size={14} /> Estimated minutes</span>
              <input
                type="number"
                min="1"
                value={estimatedMinutes}
                onChange={(event) => onEstimatedMinutesChange(event.target.value)}
                placeholder="4"
              />
            </label>
          </div>

          <label className="modal-field">
            <span><Tag size={14} /> Mission title</span>
            <input
              value={title}
              onChange={(event) => onTitleChange(event.target.value)}
              placeholder="Mission title"
            />
          </label>

          <label className="modal-field">
            <span><PenLine size={14} /> Mission summary</span>
            <textarea
              value={summary}
              onChange={(event) => onSummaryChange(event.target.value)}
              placeholder="Mission summary"
              rows={4}
            />
          </label>

          <div className="modal-field">
            <span><Sparkles size={14} /> Mission availability</span>
            <label className="toggle-row modal-toggle-row">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => onIsActiveChange(event.target.checked)}
              />
              Active mission (visible to users)
            </label>
          </div>

          <div className="editor-grid">
            <div className="actions" style={{ marginTop: 0 }}>
              <strong>Mission Rounds</strong>
              <button type="button" className="ghost" onClick={onRemixMission} disabled={isGenerating}>
                {isGenerating ? 'Remixing...' : 'AI Remix Mission'}
              </button>
              <button type="button" className="ghost" onClick={onAppendRound}>
                Add Round
              </button>
            </div>

            <div className="editor-list">
              {rounds.length === 0 ? (
                <p className="empty-state">No rounds yet. Add at least one round.</p>
              ) : (
                rounds.map((round, index) => (
                  <div className="editor-row" key={`${round.roundId}_${index}`}>
                    <div className="actions" style={{ marginTop: 0 }}>
                      <strong>Round {index + 1}</strong>
                      <button
                        type="button"
                        className="ghost"
                        onClick={() => onRegenerateRound(index)}
                        disabled={regeneratingRoundIndex === index}
                      >
                        {regeneratingRoundIndex === index ? 'Regenerating...' : 'AI Regenerate'}
                      </button>
                      <button
                        type="button"
                        className="ghost"
                        onClick={() => onRemoveRound(index)}
                        disabled={rounds.length <= 1}
                      >
                        Remove
                      </button>
                    </div>

                    <div className="modal-grid-two">
                      <label className="modal-field">
                        <span><Tag size={14} /> Round title</span>
                        <input
                          value={round.title}
                          onChange={(event) => onUpdateRound(index, { title: event.target.value })}
                        />
                      </label>
                      <label className="modal-field">
                        <span><Tag size={14} /> Round ID</span>
                        <input
                          value={round.roundId}
                          onChange={(event) => onUpdateRound(index, { roundId: event.target.value })}
                        />
                      </label>
                    </div>

                    <label className="modal-field">
                      <span><PenLine size={14} /> Answer phrase</span>
                      <input
                        value={round.answerPhrase}
                        onChange={(event) => onUpdateRound(index, { answerPhrase: event.target.value })}
                      />
                    </label>

                    <div className="modal-grid-two">
                      <label className="modal-field">
                        <span><HelpCircle size={14} /> Clue</span>
                        <textarea
                          value={round.clue}
                          onChange={(event) => onUpdateRound(index, { clue: event.target.value })}
                          rows={2}
                        />
                      </label>
                      <label className="modal-field">
                        <span><PenLine size={14} /> Lesson tip</span>
                        <textarea
                          value={round.lessonTip}
                          onChange={(event) => onUpdateRound(index, { lessonTip: event.target.value })}
                          rows={2}
                        />
                      </label>
                    </div>

                    <div className="modal-grid-two">
                      <label className="modal-field">
                        <span><Hash size={14} /> Points value</span>
                        <input
                          type="number"
                          min="1"
                          value={round.pointsValue}
                          onChange={(event) =>
                            onUpdateRound(index, { pointsValue: Number(event.target.value) || 1 })
                          }
                        />
                      </label>
                      <label className="modal-field">
                        <span><Users size={14} /> Character name</span>
                        <input
                          value={round.character.displayName}
                          onChange={(event) =>
                            onUpdateRound(index, {
                              character: { ...round.character, displayName: event.target.value },
                            })
                          }
                        />
                      </label>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="actions modal-actions">
            <button type="button" className="ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : mode === 'create' ? 'Create Mission' : 'Save Mission'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
