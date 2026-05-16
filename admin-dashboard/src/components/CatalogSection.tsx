
import type { RewardItem, RankItem, CatalogTab } from '../admin/types'
import { Gift, Crown } from 'lucide-react'

type GroupedReward = {
  category: string
  description: string
  rewards: RewardItem[]
}

type Props = {
  activeCatalogTab: CatalogTab
  setActiveCatalogTab: (t: CatalogTab) => void
  rewards: RewardItem[]
  groupedRewards: GroupedReward[]
  ranks: RankItem[]
  sortedRanks: RankItem[]
  isSavingRewardById: Record<string, boolean>
  isSavingRankById: Record<string, boolean>
  openCreateRewardModal: () => void
  openEditRewardModal: (reward: RewardItem) => void
  requestDeleteReward: (reward: RewardItem) => void
  openCreateRankModal: () => void
  openEditRankModal: (rank: RankItem) => void
  requestDeleteRank: (rank: RankItem) => void
}

export default function CatalogSection(props: Props) {
  const {
    activeCatalogTab,
    setActiveCatalogTab,
    rewards,
    groupedRewards,
    sortedRanks,
    isSavingRewardById,
    isSavingRankById,
    openCreateRewardModal,
    openEditRewardModal,
    requestDeleteReward,
    openCreateRankModal,
    openEditRankModal,
    requestDeleteRank,
  } = props

  return (
    <section className="catalog-shell section-active">
      <div className="catalog-navbar">
        <button
          className={activeCatalogTab === 'rewards' ? 'catalog-tab active' : 'catalog-tab'}
          onClick={() => setActiveCatalogTab('rewards')}
        >
          Rewards Management
        </button>
        <button
          className={activeCatalogTab === 'ranks' ? 'catalog-tab active' : 'catalog-tab'}
          onClick={() => setActiveCatalogTab('ranks')}
        >
          Rank Thresholds
        </button>
      </div>

      {activeCatalogTab === 'rewards' ? (
        <article className="sub-panel catalog-panel" id="rewards-management">
          <div className="catalog-panel-header">
            <div className="sub-panel-header">
              <h3>Rewards Management</h3>
            </div>
            <button className="primary" onClick={openCreateRewardModal}>
              Add Reward
            </button>
          </div>

          <div className="catalog-list">
            {rewards.length === 0 ? (
              <p className="empty-state">No rewards found.</p>
            ) : (
              groupedRewards.map((group) => (
                <section key={group.category} className="reward-category-group">
                  <div className="reward-category-header">
                    <div>
                      <p className="eyebrow">{group.category}</p>
                      <h4>{group.category} Rewards</h4>
                      <p className="hint-text" style={{ marginTop: '0.35rem' }}>{group.description}</p>
                    </div>
                    <span className="catalog-pill">{group.rewards.length} rewards</span>
                  </div>

                  <div className="reward-category-list">
                    {group.rewards.map((reward) => {
                      const isSavingReward = isSavingRewardById[reward.id] === true
                      return (
                        <div className="catalog-row" key={reward.id}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                            <div className="catalog-icon reward-icon" style={{ flexShrink: 0 }}>
                              <Gift size={18} />
                            </div>
                            <p className="user-title" style={{ margin: 0 }}>{reward.title}</p>
                          </div>
                          <div className="catalog-row-content" style={{ flex: 1 }}>
                            <div className="catalog-meta-row">
                              <span className="catalog-pill">Category: {reward.category}</span>
                              <span className="catalog-pill">Points: {reward.pointsToUnlock}</span>
                            </div>
                            <p className="hint-text" style={{ fontSize: '0.7rem', marginTop: '0.5rem' }}>Reward ID: {reward.rewardId}</p>
                          </div>
                          <div className="actions catalog-actions" style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--line)', justifyContent: 'flex-end' }}>
                            <button className="ghost btn-edit" onClick={() => openEditRewardModal(reward)} disabled={isSavingReward}>
                              Edit
                            </button>
                            <button className="ghost btn-danger-outline" onClick={() => requestDeleteReward(reward)} disabled={isSavingReward}>
                              Delete
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              ))
            )}
          </div>
        </article>
      ) : (
        <article className="sub-panel catalog-panel" id="rank-thresholds">
          <div className="catalog-panel-header">
            <div className="sub-panel-header">
              <h3>Rank Thresholds</h3>
            </div>
            <button className="primary" onClick={openCreateRankModal}>
              Add Rank
            </button>
          </div>

          <div className="catalog-list">
            {sortedRanks.length === 0 ? (
              <p className="empty-state">No ranks found.</p>
            ) : (
              sortedRanks.map((rank) => {
                const isSavingRank = isSavingRankById[rank.id] === true
                return (
                  <div className="catalog-row" key={rank.id}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                      <div className="catalog-icon rank-icon" style={{ flexShrink: 0 }}>
                        <Crown size={18} />
                      </div>
                      <p className="user-title" style={{ margin: 0 }}>{rank.name}</p>
                    </div>
                    <div className="catalog-row-content" style={{ flex: 1 }}>
                      <div className="catalog-meta-row">
                        <span className="catalog-pill">Threshold: {rank.minPoints} Points</span>
                      </div>
                    </div>
                    <div className="actions catalog-actions" style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--line)', justifyContent: 'flex-end' }}>
                      <button className="ghost btn-edit" onClick={() => openEditRankModal(rank)} disabled={isSavingRank}>
                        Edit
                      </button>
                      <button className="ghost btn-danger-outline" onClick={() => requestDeleteRank(rank)} disabled={isSavingRank}>
                        Delete
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </article>
      )}
    </section>
  )
}
