import type { ReactNode } from 'react'

export type AdminFilter = 'all' | 'pending' | 'answered' | 'flagged'

export type FaqItem = {
  faqId: string
  userId: string
  userEmail: string
  userName: string
  question: string
  answer: string
  isAnswered: boolean
  isFlagged: boolean
  createdAt: number
  answeredAt: number
}

export type UserItem = {
  userId: string
  phoneNumber: string
  username: string
  totalPoints: number
  isSuspended: boolean
  lastActiveAt: number
  categoryPoints: {
    health: number
    wellness: number
    cyberCrime: number
  }
  recommendedDifficulty: string
}

export type RewardItem = {
  id: string
  rewardId: string
  title: string
  description: string
  pointsToUnlock: number
  category: string
  isUnlocked: boolean
}

export type RankItem = {
  id: string
  name: string
  minPoints: number
}

export type CipherMissionCharacter = {
  characterId: string
  displayName: string
  roleLabel: string
  moodLabel: string
  portraitSeed: string
}

export type CipherMissionRound = {
  roundId: string
  title: string
  encodedPhrase: string
  answerPhrase: string
  clue: string
  lessonTip: string
  pointsValue: number
  character: CipherMissionCharacter
}

export type CipherMissionItem = {
  id: string
  missionId: string
  topic: string
  title: string
  summary: string
  estimatedMinutes: number
  isActive: boolean
  rounds: CipherMissionRound[]
  roundCount: number
  updatedAt: number
}

export type AdminSettings = {
  quizAllowAiGeneration: boolean
  quizIncludePriorityQuestions: boolean
  quizQuestionCountMin: number
  quizQuestionCountMax: number
  missionModeEnabled: boolean
  missionAllowFirestoreCatalog: boolean
  missionRoundCountMin: number
  missionRoundCountMax: number
  newsMode: 'hybrid' | 'local' | 'global'
  newsMaxArticles: number
  notificationsEnabled: boolean
  notificationTitle: string
  notificationBody: string
  appExpiryEnabled: boolean
  appExpiryAt: number
}

export type NavGroupItem = {
  label: string
  targetId: string
  icon: ReactNode
}

export type NavGroup = {
  title: string
  items: NavGroupItem[]
}

export type AdminSection =
  | 'system-analytics'
  | 'faq-command-center'
  | 'operations'
  | 'catalog'
  | 'controls'

export type CatalogTab = 'rewards' | 'ranks'

export type AnalyticsWindow = '7d' | '30d' | 'all'

export type AnalyticsTab = 'faqs' | 'users' | 'missions' | 'rewards' | 'ranks'

export type RewardCategory = 'General' | 'Milestone' | 'Mastery'

export type RewardFormState = {
  rewardId: string
  title: string
  description: string
  pointsToUnlock: string
  category: RewardCategory
}

export type RankFormState = {
  name: string
  minPoints: string
}

export type DeleteTarget = {
  kind: 'reward' | 'rank'
  id: string
  label: string
}

export type ControlTab = 'content' | 'expiry'

export type ControlModalMode = 'mission' | 'news' | 'notification' | 'expiry'

export type MissionCatalogErrorState = {
  code?: string
  message: string
  url?: string
}
