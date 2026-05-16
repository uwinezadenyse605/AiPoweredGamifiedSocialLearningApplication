
import type { UserItem } from '../admin/types'
import { TrendingUp, Zap, Users, Clock, UserCheck } from 'lucide-react'
import { formatDate } from '../admin/utils'

type AnalyticsStats = {
  totalPoints: number
  avgPoints: number
  activeUsers: number
  suspendedUsers: number
  avgResponseHours: string
  topUsers: UserItem[]
}

type Props = {
  analytics: AnalyticsStats
  filteredUsers: UserItem[]
  userSearch: string
  setUserSearch: (s: string) => void
  isSavingUserById: Record<string, boolean>
  handleToggleSuspended: (user: UserItem) => Promise<void> | void
}

export default function OperationsSection(props: Props) {
  const {
    analytics,
    filteredUsers,
    userSearch,
    setUserSearch,
    isSavingUserById,
    handleToggleSuspended,
  } = props

  return (
    <section className="operations-section section-active">
      <div className="analytics-topbar">
        <div className="analytics-card">
          <div className="analytics-icon trendingup"><TrendingUp size={20} /></div>
          <div className="analytics-content">
            <span className="label">Total Points</span>
            <strong className="value">{analytics.totalPoints}</strong>
          </div>
        </div>
        <div className="analytics-card">
          <div className="analytics-icon avgpoints"><Zap size={20} /></div>
          <div className="analytics-content">
            <span className="label">Avg Points/User</span>
            <strong className="value">{analytics.avgPoints}</strong>
          </div>
        </div>
        <div className="analytics-card">
          <div className="analytics-icon active"><Users size={20} /></div>
          <div className="analytics-content">
            <span className="label">Active Users</span>
            <strong className="value">{analytics.activeUsers}</strong>
          </div>
        </div>
        <div className="analytics-card">
          <div className="analytics-icon response"><Clock size={20} /></div>
          <div className="analytics-content">
            <span className="label">Avg FAQ Response (hrs)</span>
            <strong className="value">{analytics.avgResponseHours}</strong>
          </div>
        </div>
        <div className="analytics-card">
          <div className="analytics-icon suspended"><UserCheck size={20} /></div>
          <div className="analytics-content">
            <span className="label">Suspended Users</span>
            <strong className="value">{analytics.suspendedUsers}</strong>
          </div>
        </div>
      </div>

      <article className="sub-panel" id="leaderboard-panel">
        <div className="sub-panel-header">
          <p className="eyebrow">Top Performers</p>
          <h3>Top 5 Users by Points</h3>
        </div>
        <div className="leaderboard-lite">
          {analytics.topUsers.length === 0 ? (
            <p className="empty-state">No user data yet.</p>
          ) : (
            analytics.topUsers.map((user, index) => (
              <div className="leader-row" key={user.userId}>
                <span>#{index + 1}</span>
                <span>{user.username || user.phoneNumber || user.userId}</span>
                <strong>{user.totalPoints}</strong>
              </div>
            ))
          )}
        </div>
      </article>

      <article className="sub-panel" id="user-moderation">
        <div className="sub-panel-header">
          <p className="eyebrow">Moderation</p>
          <h3>User Moderation</h3>
        </div>

        <input
          value={userSearch}
          onChange={(event) => setUserSearch(event.target.value)}
          placeholder="Search by phone number, username, or user ID..."
        />

        <div className="moderation-list">
          {filteredUsers.length === 0 ? (
            <p className="empty-state">No users found.</p>
          ) : (
            filteredUsers.slice(0, 30).map((user) => {
              const isSavingUser = isSavingUserById[user.userId] === true
              return (
                <div className="moderation-row" key={user.userId}>
                  <div>
                    <p className="user-title">{user.username || 'Unnamed User'}</p>
                    <p className="user-phone">{user.phoneNumber}</p>
                    <p className="asker">ID: {user.userId}</p>
                    <p className="asker">Points: {user.totalPoints} | Last active: {formatDate(user.lastActiveAt)}</p>
                  </div>
                  <button
                    className={user.isSuspended ? 'ghost' : 'primary'}
                    onClick={() => handleToggleSuspended(user)}
                    disabled={isSavingUser}
                  >
                    {isSavingUser
                      ? 'Saving...'
                      : user.isSuspended
                        ? 'Unsuspend'
                        : 'Suspend'}
                  </button>
                </div>
              )
            })
          )}
        </div>
      </article>
    </section>
  )
}
