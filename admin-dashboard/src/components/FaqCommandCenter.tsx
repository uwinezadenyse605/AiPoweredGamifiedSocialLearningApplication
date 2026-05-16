import React from 'react'
import type { FaqItem, AdminFilter } from '../admin/types'
import { Users, HelpCircle, AlertCircle, CheckCircle, ShieldAlert } from 'lucide-react'
import { formatDate, getSlaInfo } from '../admin/utils'

type Props = {
  totalUsers: number
  stats: { total: number; answered: number; pending: number; flagged: number }
  orderedFaqs: FaqItem[]
  draftAnswers: Record<string, string>
  setDraftAnswers: React.Dispatch<React.SetStateAction<Record<string, string>>>
  isSavingById: Record<string, boolean>
  handleAnswerFaq: (faq: FaqItem) => Promise<void> | void
  handleReopenFaq: (faq: FaqItem) => Promise<void> | void
  handleToggleFlag: (faq: FaqItem) => Promise<void> | void
  filter: AdminFilter
  setFilter: (f: AdminFilter) => void
  flaggedFaqs: FaqItem[]
  allFlaggedSelected: boolean
  toggleSelectAllFlagged: () => void
  selectedFlaggedIds: string[]
  toggleFlaggedSelection: (id: string) => void
  handleBulkClearFlags: () => Promise<void> | void
  isBulkSaving: boolean
  clearFlagForFaq: (faqId: string) => Promise<void> | void
}

export default function FaqCommandCenter(props: Props) {
  const {
    totalUsers,
    stats,
    orderedFaqs,
    draftAnswers,
    setDraftAnswers,
    isSavingById,
    handleAnswerFaq,
    handleReopenFaq,
    handleToggleFlag,
    filter,
    setFilter,
    flaggedFaqs,
    allFlaggedSelected,
    toggleSelectAllFlagged,
    selectedFlaggedIds,
    toggleFlaggedSelection,
    handleBulkClearFlags,
    isBulkSaving,
    clearFlagForFaq,
  } = props

  return (
    <>
      <div className="stats-grid main-stats">
        <article className="stat-card">
          <div className="stat-icon u"><Users size={22} /></div>
          <div className="stat-info">
            <p>Users</p>
            <strong>{totalUsers}</strong>
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-icon t"><HelpCircle size={22} /></div>
          <div className="stat-info">
            <p>Total FAQs</p>
            <strong>{stats.total}</strong>
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-icon p"><AlertCircle size={22} /></div>
          <div className="stat-info">
            <p>Pending</p>
            <strong>{stats.pending}</strong>
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-icon a"><CheckCircle size={22} /></div>
          <div className="stat-info">
            <p>Answered</p>
            <strong>{stats.answered}</strong>
          </div>
        </article>
        <article className="stat-card">
          <div className="stat-icon f"><ShieldAlert size={22} /></div>
          <div className="stat-info">
            <p>Flagged</p>
            <strong>{stats.flagged}</strong>
          </div>
        </article>
      </div>

      <section className="faq-list section-active" id="faq-command-center">
        <div className="section-toolbar">
          <div className="filter-row">
            {(['pending', 'answered', 'flagged', 'all'] as const).map((item) => (
              <button
                key={item}
                className={filter === item ? 'filter-button active' : 'filter-button'}
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {orderedFaqs.length === 0 && <p className="empty-state">No FAQs found for this filter.</p>}

        {orderedFaqs.map((faq) => {
          const answerDraft = draftAnswers[faq.faqId] ?? faq.answer
          const isSaving = isSavingById[faq.faqId] === true

          return (
            <article key={faq.faqId} className={faq.isAnswered ? 'faq-card answered' : 'faq-card pending'}>
              <div className="faq-meta">
                <span className={faq.isAnswered ? 'badge answered' : 'badge pending'}>
                  {faq.isAnswered ? 'Answered' : 'Pending'}
                </span>
                {faq.isFlagged && <span className="badge flagged">Flagged</span>}
                <span>Asked: {formatDate(faq.createdAt)}</span>
                {faq.answeredAt > 0 && <span>Answered: {formatDate(faq.answeredAt)}</span>}
              </div>

              <h3>{faq.question}</h3>
              <p className="asker">By {faq.userName || 'Unknown'} ({faq.userEmail || faq.userId})</p>

              <textarea
                value={answerDraft}
                onChange={(event) => setDraftAnswers((current) => ({ ...current, [faq.faqId]: event.target.value }))}
                placeholder="Type or edit answer"
                rows={4}
              />

              <div className="actions">
                <button className="primary" onClick={() => handleAnswerFaq(faq)} disabled={isSaving}>
                  {isSaving ? 'Saving...' : faq.isAnswered ? 'Update Answer' : 'Publish Answer'}
                </button>

                {faq.isAnswered && (
                  <button className="ghost" onClick={() => handleReopenFaq(faq)} disabled={isSaving}>
                    Reopen
                  </button>
                )}

                <button className="ghost" onClick={() => handleToggleFlag(faq)} disabled={isSaving}>
                  {faq.isFlagged ? 'Unflag' : 'Flag'}
                </button>
              </div>
            </article>
          )
        })}
      </section>

      <section className="moderation-queue section-active" id="flagged-moderation">
        <div className="sub-panel-header">
          <p className="eyebrow">Moderation</p>
          <h3>Flagged FAQ Queue</h3>
        </div>

        <div className="queue-toolbar">
          <label className="queue-checkbox">
            <input type="checkbox" checked={allFlaggedSelected} onChange={toggleSelectAllFlagged} />
            Select all flagged
          </label>

          <button className="primary" onClick={handleBulkClearFlags} disabled={isBulkSaving || selectedFlaggedIds.length === 0}>
            {isBulkSaving ? 'Processing...' : `Clear Selected Flags (${selectedFlaggedIds.length})`}
          </button>
        </div>

        <div className="queue-list">
          {flaggedFaqs.length === 0 ? (
            <p className="empty-state">No flagged FAQs pending moderation.</p>
          ) : (
            flaggedFaqs.map((faq) => {
              const sla = getSlaInfo(faq.createdAt)
              const isSelected = selectedFlaggedIds.includes(faq.faqId)
              return (
                <div key={faq.faqId} className="queue-row">
                  <label className="queue-checkbox">
                    <input type="checkbox" checked={isSelected} onChange={() => toggleFlaggedSelection(faq.faqId)} />
                    <span>Select</span>
                  </label>

                  <div className="queue-content">
                    <div className="queue-head">
                      <span className={`sla-badge ${sla.className}`}>{sla.label}</span>
                      <span className="asker">Asked: {formatDate(faq.createdAt)}</span>
                    </div>
                    <p className="user-title">{faq.question}</p>
                    <p className="asker">By {faq.userName || 'Unknown'} ({faq.userEmail || faq.userId})</p>
                  </div>

                  <div className="queue-actions">
                    <button className="ghost" onClick={() => clearFlagForFaq(faq.faqId)}>
                      Clear Flag
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </section>
    </>
  )
}
