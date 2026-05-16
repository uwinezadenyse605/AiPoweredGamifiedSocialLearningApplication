import type { CipherMissionItem, ControlTab, ControlModalMode, AdminSettings, MissionCatalogErrorState } from '../admin/types'
import { Sparkles, TrendingUp, AlertCircle, Clock } from 'lucide-react'
import { formatDate } from '../admin/utils'

type GroupedMissionCatalog = {
  inactive: Array<{ topic: string; label: string; missions: CipherMissionItem[] }>
  active: Array<{ topic: string; label: string; missions: CipherMissionItem[] }>
}

type Props = {
  activeControlTab: ControlTab
  setActiveControlTab: (t: ControlTab) => void
  settingsDraft: AdminSettings
  cipherMissions: CipherMissionItem[]
  missionCatalogError: MissionCatalogErrorState | null
  aiMissionStatus: string
  groupedMissionCatalog: GroupedMissionCatalog
  isSavingMissionById: Record<string, boolean>
  openControlModal: (mode: ControlModalMode) => void
  openAiMissionModal: () => void
  openMissionEditor: (mission: CipherMissionItem) => void
  duplicateMission: (mission: CipherMissionItem) => Promise<void> | void
  handleToggleMissionActive: (mission: CipherMissionItem) => Promise<void> | void
  formatMissionTopicLabel: (topic: string) => string
}

export default function ControlsSection(props: Props) {
  const {
    activeControlTab,
    setActiveControlTab,
    settingsDraft,
    cipherMissions,
    missionCatalogError,
    aiMissionStatus,
    groupedMissionCatalog,
    isSavingMissionById,
    openControlModal,
    openAiMissionModal,
    openMissionEditor,
    duplicateMission,
    handleToggleMissionActive,
    formatMissionTopicLabel,
  } = props

  return (
    <section className="controls-shell section-active" id="content-controls">
      <div className="catalog-navbar">
        <button
          className={activeControlTab === 'content' ? 'catalog-tab active' : 'catalog-tab'}
          onClick={() => setActiveControlTab('content')}
        >
          Content Controls
        </button>
        <button
          className={activeControlTab === 'expiry' ? 'catalog-tab active' : 'catalog-tab'}
          onClick={() => setActiveControlTab('expiry')}
        >
          Expiry Controls
        </button>
      </div>

      {activeControlTab === 'content' ? (
        <div className="controls-grid">
          <article className="control-summary-card">
            <div className="control-summary-head">
              <div className="control-summary-title">
                <div className="control-icon quiz-icon"><Sparkles size={20} /></div>
                <div>
                  <p className="eyebrow">Cipher Missions</p>
                  <h4>Mission Catalog</h4>
                </div>
              </div>
              <div className="actions" style={{ marginTop: 0 }}>
                <button className="ghost btn-edit" onClick={() => openControlModal('mission')}>Edit</button>
              </div>
            </div>
            <div className="control-summary-meta">
              <span className="catalog-pill">Mode: {settingsDraft.missionModeEnabled ? 'On' : 'Off'}</span>
              <span className="catalog-pill">Firestore: {settingsDraft.missionAllowFirestoreCatalog ? 'On' : 'Off'}</span>
              <span className="catalog-pill">Rounds: {settingsDraft.missionRoundCountMin} - {settingsDraft.missionRoundCountMax}</span>
            </div>
            {aiMissionStatus && <p className="hint-text">{aiMissionStatus}</p>}
          </article>

          <article className="control-summary-card">
            <div className="control-summary-head">
              <div className="control-summary-title">
                <div className="control-icon news-icon"><TrendingUp size={20} /></div>
                <div>
                  <p className="eyebrow">News</p>
                  <h4>News Controls</h4>
                </div>
              </div>
              <button className="ghost btn-edit" onClick={() => openControlModal('news')}>Edit</button>
            </div>
            <div className="control-summary-meta">
              <span className="catalog-pill">Mode: {settingsDraft.newsMode}</span>
              <span className="catalog-pill">Max articles: {settingsDraft.newsMaxArticles}</span>
            </div>
          </article>

          <article className="control-summary-card">
            <div className="control-summary-head">
              <div className="control-summary-title">
                <div className="control-icon notify-icon"><AlertCircle size={20} /></div>
                <div>
                  <p className="eyebrow">Notifications</p>
                  <h4>Notification Controls</h4>
                </div>
              </div>
              <button className="ghost btn-edit" onClick={() => openControlModal('notification')}>Edit</button>
            </div>
            <div className="control-summary-meta">
              <span className="catalog-pill">Enabled: {settingsDraft.notificationsEnabled ? 'Yes' : 'No'}</span>
              <span className="catalog-pill">Title: {settingsDraft.notificationTitle}</span>
            </div>
          </article>

          <article className="sub-panel catalog-panel">
            <div className="catalog-panel-header">
              <div className="sub-panel-header">
                <p className="eyebrow">Cipher Missions</p>
                <h3>Mission Catalog Status</h3>
              </div>
              <button className="primary" onClick={openAiMissionModal}>
                Generate AI Mission
              </button>
            </div>

            {missionCatalogError && (
              <div className="mission-error-panel">
                <p className="error-text">Mission catalog error</p>
                <p className="mission-error-message">{missionCatalogError.message}</p>
                {missionCatalogError.code && (
                  <p className="mission-error-code">Code: {missionCatalogError.code}</p>
                )}
                {missionCatalogError.url && (
                  <a className="mission-error-link" href={missionCatalogError.url} target="_blank" rel="noreferrer">
                    Open Firestore index / fix link
                  </a>
                )}
              </div>
            )}

            {cipherMissions.length === 0 ? (
              <p className="empty-state">No mission docs found yet. Use Generate AI Mission to create new interactive content.</p>
            ) : (
              <div className="mission-catalog-stack">
                {(['inactive', 'active'] as const).map((status) => {
                  const sections = groupedMissionCatalog[status]
                  const statusLabel = status === 'inactive' ? 'Inactive Missions' : 'Active Missions'
                  const statusHint = status === 'inactive'
                    ? 'Paused missions are listed first so they can be re-enabled quickly.'
                    : 'Live missions currently available to players.'

                  return (
                    <section className={`mission-status-block ${status}`} key={status}>
                      <div className="mission-status-head">
                        <div>
                          <p className="eyebrow">{status === 'inactive' ? 'Paused' : 'Live'}</p>
                          <h4>{statusLabel}</h4>
                        </div>
                        <p className="hint-text">{statusHint}</p>
                      </div>

                      {sections.length === 0 ? (
                        <p className="empty-state">No {status} mission docs found.</p>
                      ) : (
                        sections.map((section) => (
                          <article className="mission-topic-group" key={`${status}-${section.topic}`}>
                            <div className="mission-topic-head">
                              <div>
                                <p className="eyebrow">Topic</p>
                                <h5>{section.label}</h5>
                              </div>
                              <span className="catalog-pill">{section.missions.length} missions</span>
                            </div>

                            <div className="catalog-list">
                              {section.missions.map((mission) => {
                                const isSavingMission = isSavingMissionById[mission.id] === true
                                return (
                                  <div className="catalog-row" key={mission.id}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                      <div className="catalog-icon rank-icon" style={{ flexShrink: 0 }}>
                                        <Sparkles size={18} />
                                      </div>
                                      <p className="user-title" style={{ margin: 0 }}>{mission.title || mission.topic}</p>
                                    </div>

                                    <div className="catalog-row-content" style={{ flex: 1 }}>
                                      {mission.summary && (
                                        <p className="hint-text" style={{
                                          display: '-webkit-box',
                                          WebkitLineClamp: 2,
                                          WebkitBoxOrient: 'vertical',
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                          marginBottom: '0.5rem'
                                        }}>
                                          {mission.summary}
                                        </p>
                                      )}
                                      <div className="catalog-meta-row">
                                        <span className="catalog-pill">Topic: {formatMissionTopicLabel(mission.topic)}</span>
                                        <span className="catalog-pill">Rounds: {mission.roundCount}</span>
                                        <span className="catalog-pill" style={{
                                          background: mission.isActive ? 'rgba(22, 163, 74, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                          color: mission.isActive ? '#16a34a' : '#ef4444'
                                        }}>
                                          {mission.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                      </div>
                                      <p className="hint-text" style={{ fontSize: '0.7rem', marginTop: '0.5rem' }}>
                                        Updated: {mission.updatedAt ? formatDate(mission.updatedAt) : 'Unknown'}
                                      </p>
                                    </div>
                                    <div className="actions catalog-actions" style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--line)', justifyContent: 'space-between' }}>
                                      <button className="ghost" onClick={() => duplicateMission(mission)} disabled={isSavingMission}>
                                        Duplicate
                                      </button>
                                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button className="ghost btn-edit" onClick={() => openMissionEditor(mission)} disabled={isSavingMission}>
                                          Edit
                                        </button>
                                        <button
                                          className={mission.isActive ? 'ghost btn-danger-outline' : 'ghost primary'}
                                          onClick={() => handleToggleMissionActive(mission)}
                                          disabled={isSavingMission}
                                        >
                                          {isSavingMission ? 'Saving...' : mission.isActive ? 'Deactivate' : 'Activate'}
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          </article>
                        ))
                      )}
                    </section>
                  )
                })}
              </div>
            )}
          </article>
        </div>
      ) : (
        <div className="controls-grid">
          <article className="control-summary-card control-summary-card-wide">
            <div className="control-summary-head">
              <div className="control-summary-title">
                <div className="control-icon expiry-icon"><Clock size={20} /></div>
                <div>
                  <p className="eyebrow">App Access</p>
                  <h4>Expiry Controls</h4>
                </div>
              </div>
              <button className="ghost btn-edit" onClick={() => openControlModal('expiry')}>Edit</button>
            </div>
            <div className="control-summary-meta">
              <span className="catalog-pill">Enabled: {settingsDraft.appExpiryEnabled ? 'Yes' : 'No'}</span>
              <span className="catalog-pill">Expiry: {settingsDraft.appExpiryAt ? formatDate(settingsDraft.appExpiryAt) : 'Not set'}</span>
            </div>
            <p className="hint-text">
              When enabled, the app shows the expired screen after this date and time.
            </p>
          </article>
        </div>
      )}
    </section>
  )
}
