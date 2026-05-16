import type { AdminSettings, RewardCategory, RewardFormState, RankFormState } from './types'

export const ADMIN_EMAIL = 'admin@aiquizapp.com'
export const ADMIN_UID = 'KwOP14okJmgPlj7tWAsAG5dBRIJ3'

export const DEFAULT_SETTINGS: AdminSettings = {
  quizAllowAiGeneration: true,
  quizIncludePriorityQuestions: true,
  quizQuestionCountMin: 5,
  quizQuestionCountMax: 10,
  missionModeEnabled: true,
  missionAllowFirestoreCatalog: true,
  missionRoundCountMin: 3,
  missionRoundCountMax: 5,
  newsMode: 'hybrid',
  newsMaxArticles: 20,
  notificationsEnabled: true,
  notificationTitle: 'Daily Challenge!',
  notificationBody: 'Your custom cipher mission is ready. Come and earn some points!',
  appExpiryEnabled: false,
  appExpiryAt: 0,
}

export const EMPTY_REWARD_FORM: RewardFormState = {
  rewardId: '',
  title: '',
  description: '',
  pointsToUnlock: '0',
  category: 'General',
}

export const EMPTY_RANK_FORM: RankFormState = {
  name: '',
  minPoints: '0',
}

export const REWARD_CATEGORIES: RewardCategory[] = ['General', 'Milestone', 'Mastery']
