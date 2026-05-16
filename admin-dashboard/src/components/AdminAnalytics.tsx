import React from 'react'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import type { AnalyticsWindow, AnalyticsTab, AdminFilter } from '../admin/types'
// import { Users, ShieldAlert, TrendingUp, CheckCircle, Clock, Gift, Award, Crown } from 'lucide-react'

type AnalyticsHighlightsItem = { label: string; value: string; icon: React.ReactNode; className?: string }

type Props = {
  analyticsHighlights: AnalyticsHighlightsItem[]
  analyticsWindow: AnalyticsWindow
  setAnalyticsWindow: (w: AnalyticsWindow) => void
  activeAnalyticsTab: AnalyticsTab
  setActiveAnalyticsTab: (t: AnalyticsTab) => void
  analyticsFilter: AdminFilter
  setAnalyticsFilter: (f: AdminFilter) => void
  analyticsData: any
  usersAnalyticsData: any
  missionAnalyticsData: any
  rewardsAnalyticsData: any
  ranksAnalyticsData: any
}

export default function AdminAnalytics({
  analyticsHighlights,
  analyticsWindow,
  setAnalyticsWindow,
  activeAnalyticsTab,
  setActiveAnalyticsTab,
  analyticsFilter,
  setAnalyticsFilter,
  analyticsData,
  usersAnalyticsData,
  missionAnalyticsData,
  rewardsAnalyticsData,
  ranksAnalyticsData,
}: Props) {
  return (
    <section className="analytics-shell section-active" id="system-analytics">
      <div className="analytics-topbar analytics-topbar-spaced">
        {analyticsHighlights.map((item) => (
          <article className="analytics-card" key={item.label}>
            <div className={`analytics-icon ${item.className}`}>{item.icon}</div>
            <div className="analytics-content">
              <span className="label">{item.label}</span>
              <strong className="value">{item.value}</strong>
            </div>
          </article>
        ))}
      </div>

      <article className="sub-panel analytics-panel">
        <div className="sub-panel-header analytics-header-row">
          <div>
            <p className="eyebrow">System Analytics</p>
            <h3>Dashboard Insights</h3>
          </div>
          <div className="analytics-controls">
            {(['7d', '30d', 'all'] as const).map((window) => (
              <button
                key={window}
                className={analyticsWindow === window ? 'filter-button active' : 'filter-button'}
                onClick={() => setAnalyticsWindow(window)}
              >
                {window.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="analytics-tabs">
          {(['faqs', 'users', 'missions', 'rewards', 'ranks'] as const).map((tab) => (
            <button
              key={tab}
              className={activeAnalyticsTab === tab ? 'tab-button active' : 'tab-button'}
              onClick={() => setActiveAnalyticsTab(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* The detailed panels are the same as before; to keep the component focused we render based on activeAnalyticsTab */}
        {/* FAQs tab */}
        {activeAnalyticsTab === 'faqs' && (
          <>
            <div className="filter-row analytics-filter-row">
              {(['all', 'pending', 'answered', 'flagged'] as const).map((item) => (
                <button
                  key={item}
                  className={analyticsFilter === item ? 'filter-button active' : 'filter-button'}
                  onClick={() => setAnalyticsFilter(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="analytics-grid">
              <article className="chart-card">
                <div className="chart-card-header">
                  <h4>FAQ Submissions Over Time</h4>
                  <span>{analyticsData.total} total</span>
                </div>
                {analyticsData.counts.length === 0 ? (
                  <p className="empty-state">No data for the selected period.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart
                      data={analyticsData.labels.map((label: string, i: number) => ({ label, submissions: analyticsData.counts[i] }))}
                      margin={{ top: 8, right: 24, left: 0, bottom: 5 }}
                    >
                      <defs>
                        <linearGradient id="faqFreshnessGradient" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#22c55e" stopOpacity={0.95} />
                          <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.85} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                      <XAxis dataKey="label" stroke="var(--ink-soft)" />
                      <YAxis stroke="var(--ink-soft)" allowDecimals={false} />
                      <Tooltip contentStyle={{ backgroundColor: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }} />
                      <Line type="monotone" dataKey="submissions" stroke="url(#faqFreshnessGradient)" strokeWidth={3} dot={{ r: 3, fill: '#14b8a6' }} activeDot={{ r: 5 }} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </article>

              <article className="chart-card">
                <div className="chart-card-header">
                  <h4>FAQ Status Breakdown</h4>
                  <span>{analyticsData.total} FAQs</span>
                </div>
                {analyticsData.total === 0 ? (
                  <p className="empty-state">No FAQ data available.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                      <defs>
                        <linearGradient id="faqAnsweredGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#16a34a" stopOpacity={0.98} /><stop offset="100%" stopColor="#22c55e" stopOpacity={0.92} /></linearGradient>
                        <linearGradient id="faqPendingGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#fb923c" stopOpacity={0.98} /><stop offset="100%" stopColor="#f97316" stopOpacity={0.92} /></linearGradient>
                        <linearGradient id="faqFlaggedGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#ef4444" stopOpacity={0.98} /><stop offset="100%" stopColor="#dc2626" stopOpacity={0.92} /></linearGradient>
                      </defs>
                      <Pie data={[{ name: 'Answered', value: analyticsData.answered }, { name: 'Pending', value: analyticsData.pending }, { name: 'Flagged', value: analyticsData.flagged }]} cx="50%" cy="50%" innerRadius={64} outerRadius={100} paddingAngle={4} cornerRadius={8} dataKey="value" labelLine={false} label={({ name, value }) => `${name}: ${value}`} isAnimationActive={false}>
                        <Cell fill="url(#faqAnsweredGrad)" />
                        <Cell fill="url(#faqPendingGrad)" />
                        <Cell fill="url(#faqFlaggedGrad)" />
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </article>
            </div>
          </>
        )}

        {/* Users tab */}
        {activeAnalyticsTab === 'users' && (
          <div className="analytics-grid">
            <article className="chart-card">
              <div className="chart-card-header">
                <h4>User Points Distribution</h4>
                <span>{usersAnalyticsData.total} users</span>
              </div>
              {usersAnalyticsData.pointBuckets.length === 0 ? (
                <p className="empty-state">No user data available.</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={usersAnalyticsData.pointBuckets} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                    <XAxis dataKey="range" stroke="var(--ink-soft)" />
                    <YAxis stroke="var(--ink-soft)" />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }} />
                    <Bar dataKey="count" fill="var(--nav-active-bg)" isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </article>

            <article className="chart-card">
              <div className="chart-card-header">
                <h4>User Status Summary</h4>
                <span>{usersAnalyticsData.total} total</span>
              </div>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={[{ status: 'Active', count: usersAnalyticsData.active }, { status: 'Suspended', count: usersAnalyticsData.suspended }, { status: 'Inactive', count: usersAnalyticsData.total - usersAnalyticsData.active - usersAnalyticsData.suspended }]} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                  <XAxis dataKey="status" stroke="var(--ink-soft)" />
                  <YAxis stroke="var(--ink-soft)" />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }} />
                  <Bar dataKey="count" fill="#f2893a" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </article>
          </div>
        )}

        {/* Missions tab */}
        {activeAnalyticsTab === 'missions' && (
          <div className="analytics-grid">
            <article className="chart-card">
              <div className="chart-card-header">
                <h4>Mission Status by Topic</h4>
                <span>{missionAnalyticsData.total} missions</span>
              </div>
              {missionAnalyticsData.topicDistribution.length === 0 ? (
                <p className="empty-state">No mission data available.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={missionAnalyticsData.topicDistribution} margin={{ top: 8, right: 24, left: 0, bottom: 5 }}>
                    <defs>
                      <linearGradient id="missionActiveGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.95} /><stop offset="100%" stopColor="#2563eb" stopOpacity={0.8} /></linearGradient>
                      <linearGradient id="missionInactiveGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f97316" stopOpacity={0.95} /><stop offset="100%" stopColor="#ea580c" stopOpacity={0.8} /></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                    <XAxis dataKey="topic" stroke="var(--ink-soft)" />
                    <YAxis stroke="var(--ink-soft)" allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }} />
                    <Bar dataKey="active" stackId="status" fill="url(#missionActiveGradient)" name="Active" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey="inactive" stackId="status" fill="url(#missionInactiveGradient)" name="Inactive" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </article>

            <article className="chart-card">
              <div className="chart-card-header">
                <h4>Catalog Refresh Activity</h4>
                <span>Mission updates over time</span>
              </div>
              {missionAnalyticsData.freshnessValues.length === 0 ? (
                <p className="empty-state">No mission updates captured yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={missionAnalyticsData.freshnessLabels.map((label: string, i: number) => ({ label, updates: missionAnalyticsData.freshnessValues[i] ?? 0 }))} margin={{ top: 8, right: 24, left: 0, bottom: 5 }}>
                    <defs>
                      <linearGradient id="missionFreshnessGradient" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#22c55e" stopOpacity={0.95} /><stop offset="100%" stopColor="#06b6d4" stopOpacity={0.85} /></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                    <XAxis dataKey="label" stroke="var(--ink-soft)" />
                    <YAxis stroke="var(--ink-soft)" allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }} />
                    <Line type="monotone" dataKey="updates" stroke="url(#missionFreshnessGradient)" strokeWidth={3} dot={{ r: 3, fill: '#14b8a6' }} activeDot={{ r: 5 }} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </article>

            <article className="chart-card">
              <div className="chart-card-header">
                <h4>Mission Complexity Mix</h4>
                <span>Rounds per mission</span>
              </div>
              {missionAnalyticsData.total === 0 ? (
                <p className="empty-state">No mission data available.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart margin={{ top: 5, right: 18, left: 0, bottom: 5 }}>
                    <defs>
                      <linearGradient id="complexityA" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#06b6d4" stopOpacity={0.98} /><stop offset="100%" stopColor="#0ea5e9" stopOpacity={0.92} /></linearGradient>
                      <linearGradient id="complexityB" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#fb7185" stopOpacity={0.98} /><stop offset="100%" stopColor="#ef4444" stopOpacity={0.92} /></linearGradient>
                      <linearGradient id="complexityC" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#f59e0b" stopOpacity={0.98} /><stop offset="100%" stopColor="#f97316" stopOpacity={0.92} /></linearGradient>
                    </defs>
                    <Pie data={missionAnalyticsData.complexity} cx="50%" cy="50%" innerRadius={62} outerRadius={102} paddingAngle={4} cornerRadius={6} dataKey="value" labelLine={false} label={({ name, value }) => `${name}: ${value}`} isAnimationActive={false}>
                      {missionAnalyticsData.complexity.map((segment: any, idx: number) => (
                        <Cell key={segment.name} fill={idx === 0 ? 'url(#complexityA)' : idx === 1 ? 'url(#complexityB)' : 'url(#complexityC)'} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </article>

            <article className="chart-card">
              <div className="chart-card-header">
                <h4>Topic Points Earned</h4>
                <span>Aggregated from user progress</span>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={missionAnalyticsData.topicPoints} margin={{ top: 8, right: 24, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                  <XAxis dataKey="topic" stroke="var(--ink-soft)" />
                  <YAxis stroke="var(--ink-soft)" allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }} />
                  <Bar dataKey="points" fill="#0f766e" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </article>
          </div>
        )}

        {/* Rewards tab */}
        {activeAnalyticsTab === 'rewards' && (
          <div className="analytics-grid">
            <article className="chart-card">
              <div className="chart-card-header">
                <h4>Rewards by Category</h4>
                <span>{rewardsAnalyticsData.scopedUsers} users in scope</span>
              </div>
              {rewardsAnalyticsData.categories.length === 0 ? (
                <p className="empty-state">No reward data available.</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={rewardsAnalyticsData.categories} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                    <XAxis dataKey="name" stroke="var(--ink-soft)" />
                    <YAxis stroke="var(--ink-soft)" />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }} />
                    <Bar dataKey="total" fill="var(--nav-active-bg)" name="Total" isAnimationActive={false} />
                    <Bar dataKey="unlocked" fill="#16a34a" name="Unlocked" isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </article>

            <article className="chart-card">
              <div className="chart-card-header">
                <h4>Unlock Rate</h4>
                <span>{rewardsAnalyticsData.total} reward instances</span>
              </div>
              {rewardsAnalyticsData.total === 0 ? (
                <p className="empty-state">No reward data available.</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                    <defs>
                      <linearGradient id="unlockedGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#16a34a" stopOpacity={0.98} /><stop offset="100%" stopColor="#059669" stopOpacity={0.92} /></linearGradient>
                      <linearGradient id="lockedGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#9ca3af" stopOpacity={0.98} /><stop offset="100%" stopColor="#6b7280" stopOpacity={0.9} /></linearGradient>
                    </defs>
                    <Pie data={[{ name: 'Unlocked', value: rewardsAnalyticsData.unlocked }, { name: 'Locked', value: rewardsAnalyticsData.total - rewardsAnalyticsData.unlocked }]} cx="50%" cy="50%" innerRadius={64} outerRadius={100} paddingAngle={4} cornerRadius={8} dataKey="value" labelLine={false} label={({ name, value }) => `${name}: ${value}`} isAnimationActive={false}>
                      <Cell fill="url(#unlockedGrad)" />
                      <Cell fill="url(#lockedGrad)" />
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </article>
          </div>
        )}

        {/* Ranks tab */}
        {activeAnalyticsTab === 'ranks' && (
          <div className="analytics-grid">
            <article className="chart-card chart-card-full">
              <div className="chart-card-header">
                <h4>User Distribution Across Ranks</h4>
                <span>{ranksAnalyticsData.ranks.length} ranks</span>
              </div>
              {ranksAnalyticsData.distribution.length === 0 ? (
                <p className="empty-state">No rank data available.</p>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={ranksAnalyticsData.distribution} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                    <XAxis dataKey="name" stroke="var(--ink-soft)" />
                    <YAxis stroke="var(--ink-soft)" />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--ink)' }} itemStyle={{ color: 'var(--ink)' }} />
                    <Bar dataKey="value" fill="#f2893a" isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </article>
          </div>
        )}
      </article>
    </section>
  )
}
