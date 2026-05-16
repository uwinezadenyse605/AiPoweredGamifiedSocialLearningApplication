import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import {
  MessageSquare,
  Activity,
  Award,
  Settings,
  Users,
  CheckCircle,
  ShieldAlert,
  TrendingUp,
  Zap,
  Clock,
  Gift,
  Crown,
  Hash,
} from 'lucide-react'
import { auth, db } from './firebase'
import type {
  FaqItem,
  UserItem,
  RewardItem,
  RankItem,
  CipherMissionItem,
  CipherMissionRound,
  AdminSettings,
  NavGroup,
  AdminSection,
  ControlModalMode,
} from './admin/types'
import { ADMIN_EMAIL, ADMIN_UID, DEFAULT_SETTINGS, EMPTY_REWARD_FORM, EMPTY_RANK_FORM, REWARD_CATEGORIES } from './admin/constants'
import {
  toMillis,
  toDateTimeLocal,
  parseDateTimeLocal,
  normalizeDateKey,
  shiftDays,
  formatChartLabel,
  getNextRewardId,
  normalizeRewardCategory,
} from './admin/utils'
import {
  useRewardModal,
  useRankModal,
  useMissionEditor,
  useAIMission,
  useFaqFiltering,
  useControlModal,
  useAnalytics,
  useCatalogView,
  useDeleteConfirm,
  useAuth,
  useTheme,
  useSettings,
} from './hooks'
import RewardModal from './components/modals/RewardModal'
import RankModal from './components/modals/RankModal'
import DeleteConfirmModal from './components/modals/DeleteConfirmModal'
import AIMissionModal from './components/modals/AIMissionModal'
import MissionEditorModal from './components/modals/MissionEditorModal'
import ControlModal from './components/modals/ControlModal'
import TopNavbar from './components/TopNavbar'
import AuthShell from './components/AuthShell'
import AdminAnalytics from './components/AdminAnalytics'
import FaqCommandCenter from './components/FaqCommandCenter'
import OperationsSection from './components/OperationsSection'
import CatalogSection from './components/CatalogSection'
import ControlsSection from './components/ControlsSection'
import './App.css'

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Monitoring',
    items: [
      { label: 'System Analytics', targetId: 'system-analytics', icon: <Activity size={18} /> },
      { label: 'FAQ Queue', targetId: 'faq-command-center', icon: <MessageSquare size={18} /> },
      { label: 'Operations', targetId: 'operations', icon: <Activity size={18} /> },
    ],
  },
  {
    title: 'Catalog',
    items: [
      { label: 'Rewards & Ranks', targetId: 'catalog', icon: <Award size={18} /> },
    ],
  },
  {
    title: 'Controls',
    items: [
      { label: 'Content & Expiry', targetId: 'controls', icon: <Settings size={18} /> },
    ],
  },
]

type AiMissionResponse = {
  missionId?: string
  topic?: string
  title?: string
  summary?: string
  estimatedMinutes?: number
  rounds?: Array<Partial<CipherMissionRound>>
}

type RewardUnlockItem = {
  userId: string
  rewardId: string
  category: string
  unlockedAtEpochMs: number
}

type GeminiModelOption = {
  label: string
  value: string
}

const DEFAULT_GEMINI_MODEL_OPTIONS: GeminiModelOption[] = [
  { label: 'Gemini 2.5 Flash', value: 'gemini-2.5-flash' },
  { label: 'Gemma 3 1B', value: 'gemma-3-1b-it' },
  { label: 'Gemma 3 4B', value: 'gemma-3-4b-it' },
  { label: 'Gemma 3 12B', value: 'gemma-3-12b-it' },
  { label: 'Gemma 3 27B', value: 'gemma-3-27b-it' },
  { label: 'Gemini 3 Flash', value: 'gemini-3-flash' },
  { label: 'Gemini 3.1 Flash Lite', value: 'gemini-3.1-flash-lite' },
  { label: 'Gemini 2.5 Flash Lite', value: 'gemini-2.5-flash-lite' },
]

function prettifyModelId(modelId: string): string {
  return modelId
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim()
}

function parseGeminiModelOptions(rawOptions?: string): GeminiModelOption[] {
  if (!rawOptions) return []

  return rawOptions
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const [labelRaw, valueRaw] = item.split('|').map((part) => part.trim())
      const value = valueRaw || labelRaw
      return {
        label: labelRaw || prettifyModelId(value),
        value,
      }
    })
    .filter((item, index, items) => item.value && items.findIndex((candidate) => candidate.value === item.value) === index)
}

const GEMINI_MODEL_OPTIONS = (() => {
  const parsed = parseGeminiModelOptions(import.meta.env.VITE_GEMINI_MODEL_OPTIONS)
  return parsed.length > 0 ? parsed : DEFAULT_GEMINI_MODEL_OPTIONS
})()


function readCategoryPoints(rawCategoryData: Record<string, unknown> | null | undefined, keys: string[]): number {
  return keys.reduce((sum, key) => {
    const value = rawCategoryData?.[key]
    if (typeof value === 'number') return sum + value
    if (typeof value === 'string') return sum + (Number(value) || 0)
    return sum
  }, 0)
}

function readDottedCategoryPoints(docData: Record<string, unknown> | null | undefined, dottedKeys: string[]): number {
  return dottedKeys.reduce((sum, key) => {
    const value = docData?.[key as string]
    if (typeof value === 'number') return sum + value
    if (typeof value === 'string') return sum + (Number(value) || 0)
    return sum
  }, 0)
}

type MissionCatalogErrorState = {
  code?: string
  message: string
  url?: string
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64)
}

function missionShiftFromId(missionId: string): number {
  const hash = missionId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return (hash % 8) + 2
}

function sanitizeAnswerPhrase(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function createFallbackCharacter(topic: string, index: number): CipherMissionRound['character'] {
  const topicSlug = toSlug(topic || 'mission')
  return {
    characterId: `${topicSlug}_guide_${index + 1}`,
    displayName: `Guide ${index + 1}`,
    roleLabel: `${topic || 'Mission'} mentor`,
    moodLabel: 'Focused',
    portraitSeed: `${topicSlug}_guide`,
  }
}

function caesarCipher(text: string, shift: number): string {
  const safeShift = ((shift % 26) + 26) % 26
  return text
    .split('')
    .map((char) => {
      const code = char.charCodeAt(0)
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(((code - 65 + safeShift) % 26) + 65)
      }
      if (code >= 97 && code <= 122) {
        return String.fromCharCode(((code - 97 + safeShift) % 26) + 97)
      }
      return char
    })
    .join('')
}

function buildRoundFromUnknown(rawRound: unknown, index: number, topic: string, shift: number): CipherMissionRound {
  const value = typeof rawRound === 'object' && rawRound !== null ? (rawRound as Record<string, unknown>) : {}
  const fallbackAnswer = `LEARN ${topic || 'MISSION'} SKILL ${index + 1}`
  const answerPhrase = sanitizeAnswerPhrase(String(value.answerPhrase ?? fallbackAnswer)) || fallbackAnswer
  const title = String(value.title ?? `Round ${index + 1}`)
  const roundIdRaw = String(value.roundId ?? `${toSlug(title)}_${index + 1}`)
  const roundId = toSlug(roundIdRaw) || `round_${index + 1}`
  const clue = String(value.clue ?? 'Decode the phrase to reveal the lesson.')
  const lessonTip = String(value.lessonTip ?? 'Apply this lesson in your daily choices.')
  const pointsValue = Math.max(5, Number(value.pointsValue ?? 10) || 10)
  const characterRaw =
    typeof value.character === 'object' && value.character !== null
      ? (value.character as Record<string, unknown>)
      : {}
  const fallbackCharacter = createFallbackCharacter(topic, index)
  const character = {
    characterId: String(characterRaw.characterId ?? fallbackCharacter.characterId),
    displayName: String(characterRaw.displayName ?? fallbackCharacter.displayName),
    roleLabel: String(characterRaw.roleLabel ?? fallbackCharacter.roleLabel),
    moodLabel: String(characterRaw.moodLabel ?? fallbackCharacter.moodLabel),
    portraitSeed: String(characterRaw.portraitSeed ?? fallbackCharacter.portraitSeed),
  }

  return {
    roundId,
    title,
    answerPhrase,
    encodedPhrase: caesarCipher(answerPhrase, shift),
    clue,
    lessonTip,
    pointsValue,
    character,
  }
}

function extractJsonText(input: string): string {
  const fencedMatch = input.match(/```json\s*([\s\S]*?)```/i) ?? input.match(/```\s*([\s\S]*?)```/i)
  if (fencedMatch?.[1]) return fencedMatch[1].trim()
  const firstBrace = input.indexOf('{')
  const lastBrace = input.lastIndexOf('}')
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return input.slice(firstBrace, lastBrace + 1)
  }
  return input.trim()
}

function buildMissionPrompt(topic: 'HEALTH' | 'WELLNESS' | 'CYBER', theme: string, audience: string, roundCount: number): string {
  return [
    'Generate one fresh cipher mission as strict JSON only.',
    'Output keys: missionId, topic, title, summary, estimatedMinutes, rounds.',
    'rounds must be an array with this schema per item:',
    '{roundId,title,answerPhrase,clue,lessonTip,pointsValue,character:{characterId,displayName,roleLabel,moodLabel,portraitSeed}}',
    'No markdown. No prose. No extra keys.',
    `Topic must be exactly: ${topic}`,
    `Theme: ${theme}`,
    `Audience: ${audience}`,
    `Round count: ${roundCount}`,
    'Constraints: answerPhrase must be educational, uppercase-friendly, and between 3 and 8 words.',
  ].join('\n')
}

function buildRoundPrompt(topic: 'HEALTH' | 'WELLNESS' | 'CYBER', missionTitle: string, audience: string, roundNumber: number): string {
  return [
    'Generate one cipher mission round as strict JSON only.',
    'Output keys: roundId, title, answerPhrase, clue, lessonTip, pointsValue, character.',
    'character keys: characterId, displayName, roleLabel, moodLabel, portraitSeed.',
    `Topic: ${topic}`,
    `Mission title: ${missionTitle}`,
    `Audience: ${audience}`,
    `Round number: ${roundNumber}`,
    'No markdown. No prose. No extra keys.',
  ].join('\n')
}

async function generateGeminiContent(prompt: string, modelId: string): Promise<string> {
  const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!geminiApiKey) {
    throw new Error('Missing VITE_GEMINI_API_KEY. Add it to admin-dashboard env before AI generation.')
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${geminiApiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 1,
        },
      }),
    },
  )

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`AI generation failed with ${modelId} (${response.status}): ${errorBody}`)
  }

  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
  }

  const text = payload.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) {
    throw new Error('AI generation returned no content.')
  }

  return text
}

function buildGeminiModelAttempts(preferredModelId?: string): GeminiModelOption[] {
  const normalizedPreferred = preferredModelId?.trim()
  const preferredOption = GEMINI_MODEL_OPTIONS.find((item) => item.value === normalizedPreferred) ?? GEMINI_MODEL_OPTIONS[0]
  return [preferredOption, ...GEMINI_MODEL_OPTIONS.filter((item) => item.value !== preferredOption.value)]
}

async function generateMissionWithAi(
  topic: 'HEALTH' | 'WELLNESS' | 'CYBER',
  theme: string,
  audience: string,
  roundCount: number,
  preferredModelId?: string,
) {
  const prompt = buildMissionPrompt(topic, theme, audience, roundCount)
  const attempts = buildGeminiModelAttempts(preferredModelId)
  const failures: string[] = []

  for (const model of attempts) {
    try {
      const text = await generateGeminiContent(prompt, model.value)
      const parsed = JSON.parse(extractJsonText(text)) as AiMissionResponse
      const normalizedTopic = topic
      const normalizedMissionId = toSlug(String(parsed.missionId ?? `${normalizedTopic}_mission_${Date.now()}`))
      const missionId = normalizedMissionId || `mission_${Date.now()}`
      const shift = missionShiftFromId(missionId)
      const roundsSource = Array.isArray(parsed.rounds) ? parsed.rounds : []
      const rounds = roundsSource
        .slice(0, roundCount)
        .map((round, index) => buildRoundFromUnknown(round, index, normalizedTopic, shift))

      if (rounds.length === 0) {
        throw new Error('AI generation returned no usable rounds.')
      }

      return {
        mission: {
          missionId,
          topic: normalizedTopic,
          title: String(parsed.title ?? `${theme} Cipher Mission`),
          summary: String(parsed.summary ?? 'Decode each phrase to complete the mission.'),
          estimatedMinutes: Math.max(2, Number(parsed.estimatedMinutes ?? rounds.length + 2) || rounds.length + 2),
          rounds,
        },
        usedModel: model,
        fallbackAttempts: failures,
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown AI generation failure.'
      failures.push(`${model.label}: ${message}`)
    }
  }

  throw new Error(`AI mission generation failed after trying ${attempts.length} models. ${failures.join(' | ')}`)
}

async function generateMissionRoundWithAi(
  topic: 'HEALTH' | 'WELLNESS' | 'CYBER',
  missionTitle: string,
  audience: string,
  roundNumber: number,
  preferredModelId?: string,
): Promise<{ round: Partial<CipherMissionRound>; usedModel: GeminiModelOption; fallbackAttempts: string[] }> {
  const prompt = buildRoundPrompt(topic, missionTitle, audience, roundNumber)
  const attempts = buildGeminiModelAttempts(preferredModelId)
  const failures: string[] = []

  for (const model of attempts) {
    try {
      const text = await generateGeminiContent(prompt, model.value)
      const parsed = JSON.parse(extractJsonText(text)) as Partial<CipherMissionRound>

      return {
        round: {
          ...parsed,
          roundId: String(parsed.roundId ?? `${topic.toLowerCase()}_round_${roundNumber}`),
          title: String(parsed.title ?? `Round ${roundNumber}`),
          answerPhrase: String(parsed.answerPhrase ?? 'LEARN SOMETHING NEW'),
          clue: String(parsed.clue ?? 'Decode the phrase to reveal the lesson.'),
          lessonTip: String(parsed.lessonTip ?? 'Apply this lesson in your daily choices.'),
          pointsValue: Math.max(5, Number(parsed.pointsValue ?? 10) || 10),
          character: {
            characterId: String(parsed.character?.characterId ?? `${topic.toLowerCase()}_guide_${roundNumber}`),
            displayName: String(parsed.character?.displayName ?? `Guide ${roundNumber}`),
            roleLabel: String(parsed.character?.roleLabel ?? `${topic} mentor`),
            moodLabel: String(parsed.character?.moodLabel ?? 'Focused'),
            portraitSeed: String(parsed.character?.portraitSeed ?? `${topic.toLowerCase()}_guide`),
          },
        },
        usedModel: model,
        fallbackAttempts: failures,
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown AI round regeneration failure.'
      failures.push(`${model.label}: ${message}`)
    }
  }

  throw new Error(`AI round regeneration failed after trying ${attempts.length} models. ${failures.join(' | ')}`)
}

const MISSION_TOPIC_ORDER = ['HEALTH', 'WELLNESS', 'CYBER'] as const

function normalizeMissionTopic(topic: string): string {
  const upper = topic.trim().toUpperCase()
  return MISSION_TOPIC_ORDER.includes(upper as typeof MISSION_TOPIC_ORDER[number]) ? upper : upper || 'UNKNOWN'
}

function formatMissionTopicLabel(topic: string): string {
  switch (normalizeMissionTopic(topic)) {
    case 'HEALTH':
      return 'Health'
    case 'WELLNESS':
      return 'Wellness'
    case 'CYBER':
      return 'Cyber'
    default:
      return topic || 'Unknown'
  }
}

function groupMissionsByStatusAndTopic(missions: CipherMissionItem[]) {
  const sections = {
    inactive: new Map<string, CipherMissionItem[]>(),
    active: new Map<string, CipherMissionItem[]>(),
  }

  missions.forEach((mission) => {
    const statusKey = mission.isActive ? 'active' : 'inactive'
    const topicKey = normalizeMissionTopic(mission.topic)
    const map = sections[statusKey]
    const current = map.get(topicKey) ?? []
    current.push(mission)
    map.set(topicKey, current)
  })

  const sortMissionCards = (items: CipherMissionItem[]) =>
    [...items].sort((a, b) => {
      const topicCompare = formatMissionTopicLabel(a.topic).localeCompare(formatMissionTopicLabel(b.topic))
      if (topicCompare !== 0) return topicCompare
      return a.title.localeCompare(b.title)
    })

  const toSectionList = (map: Map<string, CipherMissionItem[]>) => {
    const orderedTopicKeys = [
      ...MISSION_TOPIC_ORDER,
      ...Array.from(map.keys()).filter((topic) => !MISSION_TOPIC_ORDER.includes(topic as typeof MISSION_TOPIC_ORDER[number])),
    ]

    return orderedTopicKeys
      .filter((topic, index, self) => self.indexOf(topic) === index)
      .map((topic) => ({
        topic,
        label: formatMissionTopicLabel(topic),
        missions: sortMissionCards(map.get(topic) ?? []),
      }))
      .filter((section) => section.missions.length > 0)
  }

  return {
    inactive: toSectionList(sections.inactive),
    active: toSectionList(sections.active),
  }
}

function formatMissionCatalogError(error: unknown): MissionCatalogErrorState {
  if (error instanceof Error) {
    const typedError = error as Error & { code?: string; details?: string }
    const urlMatch = typedError.message.match(/https?:\/\/[^\s)]+/i)
    return {
      code: typedError.code,
      message: typedError.message,
      url: urlMatch ? urlMatch[0] : undefined,
    }
  }

  if (typeof error === 'object' && error !== null) {
    const typedError = error as { message?: unknown; code?: unknown; details?: unknown }
    const message = String(typedError.message ?? 'Unknown mission catalog error')
    const urlMatch = message.match(/https?:\/\/[^\s)]+/i)
    return {
      code: typeof typedError.code === 'string' ? typedError.code : undefined,
      message,
      url: urlMatch ? urlMatch[0] : undefined,
    }
  }

  return {
    message: String(error ?? 'Unknown mission catalog error'),
  }
}

function App() {
  const { theme, setTheme } = useTheme()
  const { authReady, setAuthReady, authUser, setAuthUser, authError, setAuthError, email, setEmail, password, setPassword, isSigningIn, setIsSigningIn } = useAuth()

  const [faqs, setFaqs] = useState<FaqItem[]>([])
  const [totalUsers, setTotalUsers] = useState(0)
  const [users, setUsers] = useState<UserItem[]>([])
  const [userSearch, setUserSearch] = useState('')
  const [isSavingUserById, setIsSavingUserById] = useState<Record<string, boolean>>({})
  const [rewards, setRewards] = useState<RewardItem[]>([])
  const [rewardUnlocks, setRewardUnlocks] = useState<RewardUnlockItem[]>([])
  const [ranks, setRanks] = useState<RankItem[]>([])
  const [cipherMissions, setCipherMissions] = useState<CipherMissionItem[]>([])
  const [missionCatalogError, setMissionCatalogError] = useState<MissionCatalogErrorState | null>(null)
  const [isSavingRewardById, setIsSavingRewardById] = useState<Record<string, boolean>>({})
  const [isSavingRankById, setIsSavingRankById] = useState<Record<string, boolean>>({})
  const [isSavingMissionById, setIsSavingMissionById] = useState<Record<string, boolean>>({})
  const [activeSection, setActiveSection] = useState<AdminSection>('system-analytics')
  const { settingsDraft, setSettingsDraft, appExpiryAtInput, setAppExpiryAtInput } = useSettings()

  // Custom hooks for modal and filtering state
  const { rewardModalOpen, setRewardModalOpen, rewardModalMode, setRewardModalMode, rewardModalDocId, setRewardModalDocId, rewardModalForm, setRewardModalForm, isLoadingRewardId, setIsLoadingRewardId, isSavingRewardModal, setIsSavingRewardModal } = useRewardModal()
  const { rankModalOpen, setRankModalOpen, rankModalMode, setRankModalMode, rankModalDocId, setRankModalDocId, rankModalForm, setRankModalForm, isSavingRankModal, setIsSavingRankModal } = useRankModal()
  const { missionEditorMode, setMissionEditorMode, missionEditorOpen, setMissionEditorOpen, missionEditorDocId, setMissionEditorDocId, missionEditorMissionId, setMissionEditorMissionId, missionEditorTopic, setMissionEditorTopic, missionEditorTitle, setMissionEditorTitle, missionEditorSummary, setMissionEditorSummary, missionEditorEstimatedMinutes, setMissionEditorEstimatedMinutes, missionEditorIsActive, setMissionEditorIsActive, missionEditorRounds, setMissionEditorRounds, isSavingMissionEditor, setIsSavingMissionEditor, regeneratingRoundIndex, setRegeneratingRoundIndex } = useMissionEditor()
  const { aiMissionModalOpen, setAiMissionModalOpen, aiMissionForm, setAiMissionForm, isGeneratingAiMission, setIsGeneratingAiMission, aiMissionStatus, setAiMissionStatus } = useAIMission()
  const { filter, setFilter, draftAnswers, setDraftAnswers, isSavingById, setIsSavingById, selectedFlaggedIds, setSelectedFlaggedIds, isBulkSaving, setIsBulkSaving, faqError, setFaqError } = useFaqFiltering()
  const { activeControlTab, setActiveControlTab, controlModalOpen, setControlModalOpen, controlModalMode, setControlModalMode, controlModalDraft, setControlModalDraft, controlModalExpiryInput, setControlModalExpiryInput, isSavingControlModal, setIsSavingControlModal } = useControlModal()
  const { analyticsWindow, setAnalyticsWindow, analyticsFilter, setAnalyticsFilter, activeAnalyticsTab, setActiveAnalyticsTab } = useAnalytics()
  const { activeCatalogTab, setActiveCatalogTab } = useCatalogView()
  const { deleteTarget, setDeleteTarget, isDeletingTarget, setIsDeletingTarget } = useDeleteConfirm()

  const rewardCategoryMeta = useMemo(() => {
    return {
      General: {
        description: 'Participation and starter rewards that celebrate first steps and steady engagement.',
      },
      Milestone: {
        description: 'Progress-based rewards for reaching major point and completion milestones.',
      },
      Mastery: {
        description: 'Skill-focused rewards for category dominance and deeper topic mastery.',
      },
    } as const
  }, [])

  const groupedRewards = useMemo(() => {
    const preferredOrder = ['General', 'Milestone', 'Mastery']
    const buckets = new Map<string, RewardItem[]>()

    rewards.forEach((reward) => {
      const category = rewardCategoryMeta[reward.category as keyof typeof rewardCategoryMeta] ? reward.category : 'General'
      const items = buckets.get(category) ?? []
      items.push(reward)
      buckets.set(category, items)
    })

    return preferredOrder
      .map((category) => ({
        category,
        description: rewardCategoryMeta[category as keyof typeof rewardCategoryMeta].description,
        rewards: (buckets.get(category) ?? []).sort((left, right) => {
          if (left.pointsToUnlock !== right.pointsToUnlock) {
            return left.pointsToUnlock - right.pointsToUnlock
          }
          return left.title.localeCompare(right.title)
        }),
      }))
      .filter((group) => group.rewards.length > 0)
  }, [rewards, rewardCategoryMeta])

  const saveSettingsPatch = async (patch: Partial<AdminSettings>) => {
    try {
      await setDoc(
        doc(db, 'admin', 'settings'),
        {
          ...patch,
          updatedAt: serverTimestamp(),
          updatedByUid: ADMIN_UID,
          updatedByEmail: ADMIN_EMAIL,
        },
        { merge: true },
      )
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save settings.'
      setFaqError(message)
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAuthUser(null)
        setAuthReady(true)
        return
      }

      const isAdmin = user.uid === ADMIN_UID && user.email?.toLowerCase() === ADMIN_EMAIL
      if (!isAdmin) {
        setAuthError('Access denied. This dashboard is restricted to the configured admin account.')
        await signOut(auth)
        setAuthUser(null)
        setAuthReady(true)
        return
      }

      setAuthError('')
      setAuthUser(user)
      setAuthReady(true)
    })

    return () => unsubscribe()
  }, [])

  useEffect(() => {
    if (!authUser) {
      setFaqs([])
      setTotalUsers(0)
      return
    }

    const faqQuery = query(collection(db, 'faqs'), orderBy('createdAt', 'desc'))

    const unsubscribeFaqs = onSnapshot(
      faqQuery,
      (snapshot) => {
        const items = snapshot.docs.map((item) => {
          const data = item.data()
          return {
            faqId: item.id,
            userId: String(data.userId ?? ''),
            userEmail: String(data.userEmail ?? ''),
            userName: String(data.userName ?? ''),
            question: String(data.question ?? ''),
            answer: String(data.answer ?? ''),
            isAnswered: Boolean(data.isAnswered),
            isFlagged: Boolean(data.isFlagged),
            createdAt: toMillis(data.createdAt),
            answeredAt: toMillis(data.answeredAt),
          } satisfies FaqItem
        })

        setFaqError('')
        setFaqs(items)
      },
      (error) => {
        setFaqError(error.message)
      },
    )

    const unsubscribeUsers = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        setTotalUsers(snapshot.size)
        const userItems = snapshot.docs.map((userDoc) => {
          const data = userDoc.data()
          const categoryPointsRaw =
            typeof data.categoryPoints === 'object' && data.categoryPoints !== null
              ? (data.categoryPoints as Record<string, unknown>)
              : {}

          // also read dotted fields like 'categoryPoints.Wellness' that may be present on some user docs
          const dottedSource = data as Record<string, unknown>

          const healthFromMap = readCategoryPoints(categoryPointsRaw, ['Health', 'health'])
          const healthFromDotted = readDottedCategoryPoints(dottedSource, ['categoryPoints.Health', 'categoryPoints.health'])

          const wellnessFromMap = readCategoryPoints(categoryPointsRaw, ['Wellness', 'wellness'])
          const wellnessFromDotted = readDottedCategoryPoints(dottedSource, ['categoryPoints.Wellness', 'categoryPoints.wellness'])

          const cyberFromMap = readCategoryPoints(categoryPointsRaw, ['Cyber-crime', 'Cyber', 'cyber', 'cyberCrime', 'cybercrime'])
          const cyberFromDotted = readDottedCategoryPoints(dottedSource, [
            'categoryPoints.Cyber-crime',
            'categoryPoints.Cyber',
            'categoryPoints.cyber',
            'categoryPoints.cyberCrime',
            'categoryPoints.cybercrime',
          ])

          return {
            userId: userDoc.id,
            phoneNumber: String(data.phoneNumber ?? ''),
            username: String(data.username ?? data.fullName ?? ''),
            totalPoints: Number(data.totalPoints ?? 0),
            isSuspended: Boolean(data.isSuspended),
            lastActiveAt: toMillis(data.lastActiveAt),
            categoryPoints: {
              health: healthFromMap + healthFromDotted,
              wellness: wellnessFromMap + wellnessFromDotted,
              cyberCrime: cyberFromMap + cyberFromDotted,
            },
            recommendedDifficulty: String(data.recommendedDifficulty ?? 'UNKNOWN'),
          } satisfies UserItem
        })
        setUsers(userItems)
      },
      () => {
        setTotalUsers(0)
        setUsers([])
      },
    )

    const unsubscribeRewards = onSnapshot(
      query(collection(db, 'rewards'), orderBy('pointsToUnlock', 'asc')),
      (snapshot) => {
        const rewardItems = snapshot.docs.map((rewardDoc) => {
          const data = rewardDoc.data()
          return {
            id: rewardDoc.id,
            rewardId: String(data.rewardId ?? rewardDoc.id),
            title: String(data.title ?? ''),
            description: String(data.description ?? ''),
            pointsToUnlock: Number(data.pointsToUnlock ?? 0),
            category: String(data.category ?? 'General'),
            isUnlocked: Boolean(data.isUnlocked),
          } satisfies RewardItem
        })

        setRewards(rewardItems)
      },
      () => {
        setRewards([])
      },
    )

    const unsubscribeRewardUnlocks = onSnapshot(
      query(collectionGroup(db, 'reward_unlocks')),
      (snapshot) => {
        const unlockItems = snapshot.docs.map((unlockDoc) => {
          const data = unlockDoc.data()
          return {
            userId: unlockDoc.ref.parent.parent?.id ?? String(data.userId ?? ''),
            rewardId: String(data.rewardId ?? unlockDoc.id),
            category: String(data.category ?? 'General'),
            unlockedAtEpochMs: toMillis(data.unlockedAtEpochMs),
          } satisfies RewardUnlockItem
        })

        setRewardUnlocks(unlockItems)
      },
      () => {
        setRewardUnlocks([])
      },
    )

    const unsubscribeRanks = onSnapshot(
      query(collection(db, 'ranks'), orderBy('minPoints', 'desc')),
      (snapshot) => {
        const rankItems = snapshot.docs.map((rankDoc) => {
          const data = rankDoc.data()
          return {
            id: rankDoc.id,
            name: String(data.name ?? ''),
            minPoints: Number(data.minPoints ?? 0),
          } satisfies RankItem
        })

        setRanks(rankItems)
      },
      () => {
        setRanks([])
      },
    )

    const unsubscribeMissions = onSnapshot(
      query(collection(db, 'cipher_missions')),
      (snapshot) => {
        const missionItems = snapshot.docs
          .map((missionDoc) => {
            const data = missionDoc.data()
            const rounds = Array.isArray(data.rounds) ? data.rounds : []
            return {
              id: missionDoc.id,
              missionId: String(data.missionId ?? missionDoc.id),
              topic: String(data.topic ?? ''),
              title: String(data.title ?? ''),
              summary: String(data.summary ?? ''),
              estimatedMinutes: Math.max(1, Number(data.estimatedMinutes ?? 4) || 4),
              isActive: Boolean(data.isActive ?? true),
              rounds: rounds.map((round, index) => buildRoundFromUnknown(round, index, String(data.topic ?? ''), missionShiftFromId(String(data.missionId ?? missionDoc.id)))),
              roundCount: rounds.length,
              updatedAt: toMillis(data.updatedAt),
            } satisfies CipherMissionItem
          })
          .sort((a, b) => {
            if (a.isActive !== b.isActive) {
              return Number(a.isActive) - Number(b.isActive)
            }
            const topicCompare = a.topic.localeCompare(b.topic)
            if (topicCompare !== 0) return topicCompare
            return a.title.localeCompare(b.title)
          })

        setMissionCatalogError(null)
        setCipherMissions(missionItems)
      },
      (error) => {
        console.error('Mission catalog snapshot failed', error)
        setCipherMissions([])
        setMissionCatalogError(formatMissionCatalogError(error))
      },
    )

    const unsubscribeSettings = onSnapshot(
      doc(db, 'admin', 'settings'),
      (snapshot) => {
        const data = snapshot.data()
        if (data == null) {
          setSettingsDraft(DEFAULT_SETTINGS)
          return
        }

        setSettingsDraft({
          quizAllowAiGeneration: Boolean(data.quizAllowAiGeneration ?? DEFAULT_SETTINGS.quizAllowAiGeneration),
          quizIncludePriorityQuestions: Boolean(
            data.quizIncludePriorityQuestions ?? DEFAULT_SETTINGS.quizIncludePriorityQuestions,
          ),
          quizQuestionCountMin: Number(data.quizQuestionCountMin ?? DEFAULT_SETTINGS.quizQuestionCountMin),
          quizQuestionCountMax: Number(data.quizQuestionCountMax ?? DEFAULT_SETTINGS.quizQuestionCountMax),
          missionModeEnabled: Boolean(data.missionModeEnabled ?? DEFAULT_SETTINGS.missionModeEnabled),
          missionAllowFirestoreCatalog: Boolean(
            data.missionAllowFirestoreCatalog ?? DEFAULT_SETTINGS.missionAllowFirestoreCatalog,
          ),
          missionRoundCountMin: Number(data.missionRoundCountMin ?? DEFAULT_SETTINGS.missionRoundCountMin),
          missionRoundCountMax: Number(data.missionRoundCountMax ?? DEFAULT_SETTINGS.missionRoundCountMax),
          newsMode: (data.newsMode as AdminSettings['newsMode']) ?? DEFAULT_SETTINGS.newsMode,
          newsMaxArticles: Number(data.newsMaxArticles ?? DEFAULT_SETTINGS.newsMaxArticles),
          notificationsEnabled: Boolean(data.notificationsEnabled ?? DEFAULT_SETTINGS.notificationsEnabled),
          notificationTitle: String(data.notificationTitle ?? DEFAULT_SETTINGS.notificationTitle),
          notificationBody: String(data.notificationBody ?? DEFAULT_SETTINGS.notificationBody),
          appExpiryEnabled: Boolean(data.appExpiryEnabled ?? DEFAULT_SETTINGS.appExpiryEnabled),
          appExpiryAt: Number(data.appExpiryAt ?? DEFAULT_SETTINGS.appExpiryAt),
        })
        setAppExpiryAtInput(toDateTimeLocal(Number(data.appExpiryAt ?? DEFAULT_SETTINGS.appExpiryAt)))
      },
      () => {
        setSettingsDraft(DEFAULT_SETTINGS)
        setAppExpiryAtInput('')
      },
    )

    return () => {
      unsubscribeFaqs()
      unsubscribeUsers()
      unsubscribeRewards()
      unsubscribeRewardUnlocks()
      unsubscribeRanks()
      unsubscribeMissions()
      unsubscribeSettings()
    }
  }, [authUser])

  const analytics = useMemo(() => {
    const totalPoints = users.reduce((sum, user) => sum + user.totalPoints, 0)
    const avgPoints = users.length > 0 ? Math.round(totalPoints / users.length) : 0
    const activeUsers = users.filter((user) => user.totalPoints > 0).length
    const suspendedUsers = users.filter((user) => user.isSuspended).length
    const answeredFaqs = faqs.filter((faq) => faq.isAnswered && faq.answeredAt > 0)
    const avgResponseHours = answeredFaqs.length
      ? (
        answeredFaqs.reduce((sum, faq) => sum + Math.max(0, faq.answeredAt - faq.createdAt), 0) /
        answeredFaqs.length /
        3600000
      ).toFixed(1)
      : '0.0'

    const topUsers = [...users]
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .slice(0, 5)

    return {
      totalPoints,
      avgPoints,
      activeUsers,
      suspendedUsers,
      avgResponseHours,
      topUsers,
    }
  }, [faqs, users])

  const filteredUsers = useMemo(() => {
    const term = userSearch.trim().toLowerCase()
    if (!term) return users
    return users.filter((user) => {
      return (
        user.phoneNumber.toLowerCase().includes(term) ||
        user.username.toLowerCase().includes(term) ||
        user.userId.toLowerCase().includes(term)
      )
    })
  }, [userSearch, users])

  const sortedRanks = useMemo(() => {
    return [...ranks].sort((a, b) => a.minPoints - b.minPoints)
  }, [ranks])

  const orderedFaqs = useMemo(() => {
    const sorted = [...faqs].sort((a, b) => {
      if (a.isAnswered !== b.isAnswered) {
        return Number(a.isAnswered) - Number(b.isAnswered)
      }
      return b.createdAt - a.createdAt
    })

    switch (filter) {
      case 'pending':
        return sorted.filter((item) => !item.isAnswered)
      case 'answered':
        return sorted.filter((item) => item.isAnswered)
      case 'flagged':
        return sorted.filter((item) => item.isFlagged)
      default:
        return sorted
    }
  }, [faqs, filter])

  const stats = useMemo(() => {
    const total = faqs.length
    const answered = faqs.filter((item) => item.isAnswered).length
    const pending = total - answered
    const flagged = faqs.filter((item) => item.isFlagged).length
    return { total, answered, pending, flagged }
  }, [faqs])

  const analyticsData = useMemo(() => {
    const now = Date.now()
    const lowerBound = analyticsWindow === '7d' ? shiftDays(now, 6) : analyticsWindow === '30d' ? shiftDays(now, 29) : 0

    const filteredFaqs = faqs.filter((faq) => {
      const withinWindow = analyticsWindow === 'all' || faq.createdAt >= lowerBound
      if (!withinWindow) return false

      switch (analyticsFilter) {
        case 'pending':
          return !faq.isAnswered
        case 'answered':
          return faq.isAnswered
        case 'flagged':
          return faq.isFlagged
        default:
          return true
      }
    })

    const buckets = new Map<string, number>()
    filteredFaqs.forEach((faq) => {
      const key = normalizeDateKey(faq.createdAt)
      buckets.set(key, (buckets.get(key) ?? 0) + 1)
    })

    const labels: string[] = []
    const counts: number[] = []

    if (analyticsWindow === 'all') {
      [...buckets.keys()]
        .sort()
        .forEach((key) => {
          labels.push(formatChartLabel(key))
          counts.push(buckets.get(key) ?? 0)
        })
    } else {
      const bucketCount = analyticsWindow === '7d' ? 7 : 6
      const stepDays = analyticsWindow === '7d' ? 1 : 5

      for (let index = bucketCount - 1; index >= 0; index -= 1) {
        const bucketStart = shiftDays(now, index * stepDays)
        const bucketEnd = index === 0 ? now + 1 : shiftDays(now, (index - 1) * stepDays)
        labels.push(formatChartLabel(normalizeDateKey(bucketStart)))
        counts.push(filteredFaqs.filter((faq) => faq.createdAt >= bucketStart && faq.createdAt < bucketEnd).length)
      }
    }

    const total = filteredFaqs.length
    const answered = filteredFaqs.filter((faq) => faq.isAnswered).length
    const pending = total - answered
    const flagged = filteredFaqs.filter((faq) => faq.isFlagged).length
    const completed = total > 0 ? Math.round((answered / total) * 100) : 0
    const answeredFaqs = filteredFaqs.filter((faq) => faq.isAnswered && faq.answeredAt > 0)
    const avgResponseHours = answeredFaqs.length
      ? (
        answeredFaqs.reduce((sum, faq) => sum + Math.max(0, faq.answeredAt - faq.createdAt), 0) /
        answeredFaqs.length /
        3600000
      ).toFixed(1)
      : '0.0'

    return {
      total,
      answered,
      pending,
      flagged,
      completed,
      avgResponseHours,
      labels,
      counts,
      maxCount: Math.max(...counts, 0),
    }
  }, [analyticsFilter, analyticsWindow, faqs])

  const usersAnalyticsData = useMemo(() => {
    const now = Date.now()
    const lowerBound = analyticsWindow === '7d' ? shiftDays(now, 6) : analyticsWindow === '30d' ? shiftDays(now, 29) : 0

    const filteredUsers = users.filter((user) => analyticsWindow === 'all' || user.lastActiveAt >= lowerBound)

    const activeCount = filteredUsers.filter((user) => user.totalPoints > 0).length
    const suspendedCount = filteredUsers.filter((user) => user.isSuspended).length
    const totalPoints = filteredUsers.reduce((sum, user) => sum + user.totalPoints, 0)
    const avgPoints = filteredUsers.length > 0 ? Math.round(totalPoints / filteredUsers.length) : 0

    // Group users by points (for distribution chart)
    const pointBuckets: { range: string; count: number }[] = [
      { range: '0-100', count: filteredUsers.filter((u) => u.totalPoints >= 0 && u.totalPoints < 100).length },
      { range: '100-500', count: filteredUsers.filter((u) => u.totalPoints >= 100 && u.totalPoints < 500).length },
      { range: '500-1000', count: filteredUsers.filter((u) => u.totalPoints >= 500 && u.totalPoints < 1000).length },
      { range: '1000+', count: filteredUsers.filter((u) => u.totalPoints >= 1000).length },
    ]

    return {
      total: filteredUsers.length,
      active: activeCount,
      suspended: suspendedCount,
      avgPoints,
      totalPoints,
      pointBuckets,
    }
  }, [analyticsWindow, users])

  const rewardsAnalyticsData = useMemo(() => {
    const now = Date.now()
    const lowerBound = analyticsWindow === '7d' ? shiftDays(now, 6) : analyticsWindow === '30d' ? shiftDays(now, 29) : 0
    const scopedUsers = users.filter((user) => analyticsWindow === 'all' || user.lastActiveAt >= lowerBound)
    const scopedUserIds = new Set(scopedUsers.map((user) => user.userId))
    const scopedUnlocks = rewardUnlocks.filter((unlock) => scopedUserIds.has(unlock.userId) && (analyticsWindow === 'all' || unlock.unlockedAtEpochMs >= lowerBound))
    const unlockedPairKeys = new Set(scopedUnlocks.map((unlock) => `${unlock.userId}:${unlock.rewardId}`))

    const categoryBuckets = new Map<string, { count: number; unlocked: number }>()
    let totalUnlocked = 0

    rewards.forEach((reward) => {
      const current = categoryBuckets.get(reward.category) ?? { count: 0, unlocked: 0 }
      current.count += scopedUsers.length

      scopedUsers.forEach((user) => {
        if (unlockedPairKeys.has(`${user.userId}:${reward.rewardId}`)) {
          current.unlocked += 1
          totalUnlocked += 1
        }
      })

      categoryBuckets.set(reward.category, current)
    })

    const categorySummary = Array.from(categoryBuckets.entries()).map(([category, data]) => ({
      name: category,
      total: data.count,
      unlocked: data.unlocked,
      unlockedRatio: data.count > 0 ? Math.round((data.unlocked / data.count) * 100) : 0,
    }))

    const totalRewards = rewards.length * scopedUsers.length
  const totalLocked = Math.max(0, totalRewards - totalUnlocked)
    const unlockedPercentage = totalRewards > 0 ? Math.round((totalUnlocked / totalRewards) * 100) : 0

    return {
      total: totalRewards,
      unlocked: totalUnlocked,
      locked: totalLocked,
      unlockedPercentage,
      categories: categorySummary,
      scopedUsers: scopedUsers.length,
    }
  }, [analyticsWindow, rewardUnlocks, rewards, users])

  const ranksAnalyticsData = useMemo(() => {
    const ranksWithCounts = ranks.map((rank) => {
      const usersInRank = users.filter((user) => {
        const userRank = ranks.find((r) => user.totalPoints >= r.minPoints)
        return userRank?.id === rank.id
      })
      return {
        name: rank.name,
        minPoints: rank.minPoints,
        count: usersInRank.length,
      }
    })

    return {
      ranks: ranksWithCounts,
      distribution: ranksWithCounts.map((r) => ({ name: r.name, value: r.count })),
    }
  }, [ranks, users])

  const missionAnalyticsData = useMemo(() => {
    const now = Date.now()
    const lowerBound = analyticsWindow === '7d' ? shiftDays(now, 6) : analyticsWindow === '30d' ? shiftDays(now, 29) : 0

    const inWindow = cipherMissions.filter((mission) => analyticsWindow === 'all' || mission.updatedAt >= lowerBound)
    const sourceMissions = inWindow.length > 0 ? inWindow : cipherMissions

    const topicBucket = new Map<string, { active: number; inactive: number; rounds: number; minutes: number }>()

    sourceMissions.forEach((mission) => {
      const topicKey = mission.topic || 'UNASSIGNED'
      const bucket = topicBucket.get(topicKey) ?? { active: 0, inactive: 0, rounds: 0, minutes: 0 }
      if (mission.isActive) {
        bucket.active += 1
      } else {
        bucket.inactive += 1
      }
      bucket.rounds += mission.roundCount
      bucket.minutes += mission.estimatedMinutes
      topicBucket.set(topicKey, bucket)
    })

    const topicDistribution = Array.from(topicBucket.entries())
      .map(([topic, bucket]) => ({
        topic,
        active: bucket.active,
        inactive: bucket.inactive,
        total: bucket.active + bucket.inactive,
        avgRounds: bucket.active + bucket.inactive > 0 ? Number((bucket.rounds / (bucket.active + bucket.inactive)).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.total - a.total)

    const total = sourceMissions.length
    const active = sourceMissions.filter((mission) => mission.isActive).length
    const inactive = Math.max(0, total - active)
    const avgRounds = total > 0 ? Number((sourceMissions.reduce((sum, mission) => sum + mission.roundCount, 0) / total).toFixed(1)) : 0
    const avgMinutes = total > 0 ? Number((sourceMissions.reduce((sum, mission) => sum + mission.estimatedMinutes, 0) / total).toFixed(1)) : 0

    const complexity = [
      { name: '1-2 rounds', value: sourceMissions.filter((mission) => mission.roundCount <= 2).length, fill: '#0ea5e9' },
      { name: '3-4 rounds', value: sourceMissions.filter((mission) => mission.roundCount >= 3 && mission.roundCount <= 4).length, fill: '#16a34a' },
      { name: '5+ rounds', value: sourceMissions.filter((mission) => mission.roundCount >= 5).length, fill: '#f97316' },
    ]

    const updateBuckets = new Map<string, number>()
    sourceMissions
      .filter((mission) => mission.updatedAt > 0)
      .forEach((mission) => {
        const dateKey = normalizeDateKey(mission.updatedAt)
        updateBuckets.set(dateKey, (updateBuckets.get(dateKey) ?? 0) + 1)
      })

    const freshnessLabels: string[] = []
    const freshnessValues: number[] = []

    if (analyticsWindow === 'all') {
      [...updateBuckets.keys()].sort().forEach((key) => {
        freshnessLabels.push(formatChartLabel(key))
        freshnessValues.push(updateBuckets.get(key) ?? 0)
      })
    } else {
      const bucketCount = analyticsWindow === '7d' ? 7 : 6
      const stepDays = analyticsWindow === '7d' ? 1 : 5

      for (let index = bucketCount - 1; index >= 0; index -= 1) {
        const bucketStart = shiftDays(now, index * stepDays)
        const bucketEnd = index === 0 ? now + 1 : shiftDays(now, (index - 1) * stepDays)
        freshnessLabels.push(formatChartLabel(normalizeDateKey(bucketStart)))
        freshnessValues.push(
          sourceMissions.filter((mission) => mission.updatedAt >= bucketStart && mission.updatedAt < bucketEnd).length,
        )
      }
    }

    const topicPoints = [
      {
        topic: 'Health',
        points: users.reduce((sum, user) => sum + user.categoryPoints.health, 0),
      },
      {
        topic: 'Wellness',
        points: users.reduce((sum, user) => sum + user.categoryPoints.wellness, 0),
      },
      {
        topic: 'Cyber',
        points: users.reduce((sum, user) => sum + user.categoryPoints.cyberCrime, 0),
      },
    ]

    const difficultyPreference = [
      { name: 'Easy', value: users.filter((user) => user.recommendedDifficulty === 'EASY').length },
      { name: 'Medium', value: users.filter((user) => user.recommendedDifficulty === 'MEDIUM').length },
      { name: 'Hard', value: users.filter((user) => user.recommendedDifficulty === 'HARD').length },
      { name: 'Extreme', value: users.filter((user) => user.recommendedDifficulty === 'EXTREME').length },
    ]

    return {
      total,
      active,
      inactive,
      avgRounds,
      avgMinutes,
      topicDistribution,
      complexity,
      freshnessLabels,
      freshnessValues,
      topicPoints,
      difficultyPreference,
    }
  }, [analyticsWindow, cipherMissions, users])

  const analyticsHighlights = useMemo(() => {
    if (activeAnalyticsTab === 'users') {
      return [
        { label: 'Users in Scope', value: String(usersAnalyticsData.total), icon: <Users size={20} />, className: 'active' },
        { label: 'Suspended', value: String(usersAnalyticsData.suspended), icon: <ShieldAlert size={20} />, className: 'suspended' },
        { label: 'Total Points', value: String(usersAnalyticsData.totalPoints), icon: <TrendingUp size={20} />, className: 'trendingup' },
        { label: 'Avg Points', value: String(usersAnalyticsData.avgPoints), icon: <Zap size={20} />, className: 'response' },
      ]
    }

    if (activeAnalyticsTab === 'missions') {
      return [
        { label: 'Missions in Scope', value: String(missionAnalyticsData.total), icon: <Activity size={20} />, className: 'trendingup' },
        { label: 'Active Missions', value: String(missionAnalyticsData.active), icon: <CheckCircle size={20} />, className: 'active' },
        { label: 'Avg Rounds', value: String(missionAnalyticsData.avgRounds), icon: <Hash size={20} />, className: 'response' },
        { label: 'Avg Minutes', value: String(missionAnalyticsData.avgMinutes), icon: <Clock size={20} />, className: 'suspended' },
      ]
    }

    if (activeAnalyticsTab === 'rewards') {
      return [
        { label: 'Reward Instances', value: String(rewardsAnalyticsData.total), icon: <Gift size={20} />, className: 'trendingup' },
        { label: 'Unlocked Instances', value: String(rewardsAnalyticsData.unlocked), icon: <CheckCircle size={20} />, className: 'active' },
        { label: 'Unlock Rate', value: `${rewardsAnalyticsData.unlockedPercentage}%`, icon: <TrendingUp size={20} />, className: 'response' },
        { label: 'Users in Scope', value: String(rewardsAnalyticsData.scopedUsers), icon: <Users size={20} />, className: 'suspended' },
      ]
    }

    if (activeAnalyticsTab === 'ranks') {
      return [
        { label: 'Rank Bands', value: String(ranksAnalyticsData.ranks.length), icon: <Crown size={20} />, className: 'trendingup' },
        { label: 'Users Tracked', value: String(users.length), icon: <Users size={20} />, className: 'active' },
        { label: 'Top Threshold', value: String(ranksAnalyticsData.ranks[0]?.minPoints ?? 0), icon: <TrendingUp size={20} />, className: 'response' },
        {
          label: 'Most Populated Rank',
          value: ranksAnalyticsData.distribution
            .slice()
            .sort((a, b) => b.value - a.value)[0]?.name ?? 'N/A',
          icon: <Award size={20} />,
          className: 'suspended',
        },
      ]
    }

    return [
      { label: 'FAQ Volume', value: String(analyticsData.total), icon: <TrendingUp size={20} />, className: 'trendingup' },
      { label: 'Completion', value: `${analyticsData.completed}%`, icon: <CheckCircle size={20} />, className: 'active' },
      { label: 'Avg Response', value: `${analyticsData.avgResponseHours}h`, icon: <Clock size={20} />, className: 'response' },
      { label: 'Flagged', value: String(analyticsData.flagged), icon: <ShieldAlert size={20} />, className: 'suspended' },
    ]
  }, [
    activeAnalyticsTab,
    analyticsData,
    missionAnalyticsData,
    ranksAnalyticsData,
    rewardsAnalyticsData,
    users,
    usersAnalyticsData,
  ])

  const flaggedFaqs = useMemo(() => {
    return faqs
      .filter((item) => item.isFlagged)
      .sort((a, b) => a.createdAt - b.createdAt)
  }, [faqs])

  const groupedMissionCatalog = useMemo(() => groupMissionsByStatusAndTopic(cipherMissions), [cipherMissions])

  const allFlaggedSelected = flaggedFaqs.length > 0 && flaggedFaqs.every((faq) => selectedFlaggedIds.includes(faq.faqId))

  const toggleSelectAllFlagged = () => {
    if (allFlaggedSelected) {
      setSelectedFlaggedIds([])
      return
    }
    setSelectedFlaggedIds(flaggedFaqs.map((faq) => faq.faqId))
  }

  const toggleFlaggedSelection = (faqId: string) => {
    setSelectedFlaggedIds((current) => {
      if (current.includes(faqId)) {
        return current.filter((id) => id !== faqId)
      }
      return [...current, faqId]
    })
  }

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSigningIn(true)
    setAuthError('')

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
      setPassword('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to sign in.'
      setAuthError(message)
    } finally {
      setIsSigningIn(false)
    }
  }

  const handleSignOut = async () => {
    await signOut(auth)
  }

  const setSaving = (faqId: string, saving: boolean) => {
    setIsSavingById((current) => ({ ...current, [faqId]: saving }))
  }

  const handleAnswerFaq = async (faq: FaqItem) => {
    const text = (draftAnswers[faq.faqId] ?? faq.answer).trim()
    if (!text) {
      setFaqError('Answer cannot be empty.')
      return
    }

    try {
      setSaving(faq.faqId, true)
      await updateDoc(doc(db, 'faqs', faq.faqId), {
        answer: text,
        isAnswered: true,
        answeredAt: serverTimestamp(),
        answeredByUid: ADMIN_UID,
        answeredByEmail: ADMIN_EMAIL,
        updatedAt: serverTimestamp(),
      })
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update FAQ.'
      setFaqError(message)
    } finally {
      setSaving(faq.faqId, false)
    }
  }

  const handleReopenFaq = async (faq: FaqItem) => {
    try {
      setSaving(faq.faqId, true)
      await updateDoc(doc(db, 'faqs', faq.faqId), {
        isAnswered: false,
        answeredAt: null,
        updatedAt: serverTimestamp(),
      })
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to reopen FAQ.'
      setFaqError(message)
    } finally {
      setSaving(faq.faqId, false)
    }
  }

  const handleToggleFlag = async (faq: FaqItem) => {
    try {
      setSaving(faq.faqId, true)
      await updateDoc(doc(db, 'faqs', faq.faqId), {
        isFlagged: !faq.isFlagged,
        flaggedByUid: !faq.isFlagged ? ADMIN_UID : null,
        flaggedByEmail: !faq.isFlagged ? ADMIN_EMAIL : null,
        updatedAt: serverTimestamp(),
      })
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update flag state.'
      setFaqError(message)
    } finally {
      setSaving(faq.faqId, false)
    }
  }

  const clearFlagForFaq = async (faqId: string) => {
    await updateDoc(doc(db, 'faqs', faqId), {
      isFlagged: false,
      moderationResolvedAt: serverTimestamp(),
      moderationResolvedByUid: ADMIN_UID,
      moderationResolvedByEmail: ADMIN_EMAIL,
      updatedAt: serverTimestamp(),
    })
  }

  const handleBulkClearFlags = async () => {
    if (selectedFlaggedIds.length === 0) {
      setFaqError('Select at least one flagged FAQ first.')
      return
    }

    try {
      setIsBulkSaving(true)
      await Promise.all(selectedFlaggedIds.map((faqId) => clearFlagForFaq(faqId)))
      setSelectedFlaggedIds([])
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Bulk clear failed.'
      setFaqError(message)
    } finally {
      setIsBulkSaving(false)
    }
  }

  const setSavingUser = (userId: string, saving: boolean) => {
    setIsSavingUserById((current) => ({ ...current, [userId]: saving }))
  }

  const setSavingReward = (id: string, saving: boolean) => {
    setIsSavingRewardById((current) => ({ ...current, [id]: saving }))
  }

  const setSavingRank = (id: string, saving: boolean) => {
    setIsSavingRankById((current) => ({ ...current, [id]: saving }))
  }

  const setSavingMission = (id: string, saving: boolean) => {
    setIsSavingMissionById((current) => ({ ...current, [id]: saving }))
  }

  const fetchNextRewardIdFromDatabase = async () => {
    const rewardSnapshot = await getDocs(collection(db, 'rewards'))
    const rewardIdValues = rewardSnapshot.docs.flatMap((rewardDoc) => {
      const data = rewardDoc.data()
      return [rewardDoc.id, String(data.rewardId ?? '')]
    })
    return getNextRewardId(rewardIdValues)
  }

  const openCreateRewardModal = () => {
    setRewardModalMode('create')
    setRewardModalDocId(null)
    const localNextRewardId = getNextRewardId(rewards.flatMap((reward) => [reward.id, reward.rewardId]))
    setRewardModalForm({
      ...EMPTY_REWARD_FORM,
      rewardId: localNextRewardId,
      category: 'General',
    })
    setRewardModalOpen(true)

    const syncNextRewardIdFromDatabase = async () => {
      try {
        setIsLoadingRewardId(true)
        const nextRewardId = await fetchNextRewardIdFromDatabase()
        setRewardModalForm((current) => ({ ...current, rewardId: nextRewardId }))
      } catch {
        setFaqError('Unable to fetch the latest reward ID from database. Using the current local value.')
      } finally {
        setIsLoadingRewardId(false)
      }
    }

    void syncNextRewardIdFromDatabase()
  }

  const openEditRewardModal = (reward: RewardItem) => {
    setRewardModalMode('edit')
    setRewardModalDocId(reward.id)
    setRewardModalForm({
      rewardId: reward.rewardId,
      title: reward.title,
      description: reward.description,
      pointsToUnlock: String(reward.pointsToUnlock),
      category: normalizeRewardCategory(reward.category),
    })
    setRewardModalOpen(true)
  }

  const closeRewardModal = () => {
    setRewardModalOpen(false)
    setRewardModalMode('create')
    setRewardModalDocId(null)
    setRewardModalForm(EMPTY_REWARD_FORM)
    setIsLoadingRewardId(false)
  }

  const openCreateRankModal = () => {
    setRankModalMode('create')
    setRankModalDocId(null)
    setRankModalForm(EMPTY_RANK_FORM)
    setRankModalOpen(true)
  }

  const openEditRankModal = (rank: RankItem) => {
    setRankModalMode('edit')
    setRankModalDocId(rank.id)
    setRankModalForm({
      name: rank.name,
      minPoints: String(rank.minPoints),
    })
    setRankModalOpen(true)
  }

  const closeRankModal = () => {
    setRankModalOpen(false)
    setRankModalMode('create')
    setRankModalDocId(null)
    setRankModalForm(EMPTY_RANK_FORM)
  }

  const requestDeleteReward = (reward: RewardItem) => {
    setDeleteTarget({ kind: 'reward', id: reward.id, label: reward.title || reward.rewardId })
  }

  const requestDeleteRank = (rank: RankItem) => {
    setDeleteTarget({ kind: 'rank', id: rank.id, label: rank.name })
  }

  const closeDeleteTarget = () => {
    setDeleteTarget(null)
    setIsDeletingTarget(false)
  }

  const openControlModal = (mode: ControlModalMode) => {
    setControlModalMode(mode)
    setControlModalDraft(settingsDraft)
    setControlModalExpiryInput(appExpiryAtInput)
    setControlModalOpen(true)
  }

  const closeControlModal = () => {
    setControlModalOpen(false)
    setIsSavingControlModal(false)
    setControlModalMode('mission')
    setControlModalDraft(settingsDraft)
    setControlModalExpiryInput(appExpiryAtInput)
  }

  const handleSubmitControlModal = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    try {
      setIsSavingControlModal(true)

      if (controlModalMode === 'news') {
        const maxArticles = Math.max(5, Number(controlModalDraft.newsMaxArticles) || 20)
        await saveSettingsPatch({
          newsMode: controlModalDraft.newsMode,
          newsMaxArticles: maxArticles,
        })
      }

      if (controlModalMode === 'mission') {
        const minRounds = Math.max(1, Number(controlModalDraft.missionRoundCountMin) || 3)
        const maxRounds = Math.max(minRounds, Number(controlModalDraft.missionRoundCountMax) || 5)
        await saveSettingsPatch({
          missionModeEnabled: controlModalDraft.missionModeEnabled,
          missionAllowFirestoreCatalog: controlModalDraft.missionAllowFirestoreCatalog,
          missionRoundCountMin: minRounds,
          missionRoundCountMax: maxRounds,
        })
      }

      if (controlModalMode === 'notification') {
        await saveSettingsPatch({
          notificationsEnabled: controlModalDraft.notificationsEnabled,
          notificationTitle: controlModalDraft.notificationTitle.trim() || DEFAULT_SETTINGS.notificationTitle,
          notificationBody: controlModalDraft.notificationBody.trim() || DEFAULT_SETTINGS.notificationBody,
        })
      }

      if (controlModalMode === 'expiry') {
        const appExpiryAt = controlModalDraft.appExpiryEnabled ? parseDateTimeLocal(controlModalExpiryInput) : 0
        if (controlModalDraft.appExpiryEnabled && appExpiryAt <= 0) {
          setFaqError('Set an app expiry date/time or disable expiry entirely.')
          return
        }

        await saveSettingsPatch({
          appExpiryEnabled: controlModalDraft.appExpiryEnabled,
          appExpiryAt,
        })
      }

      closeControlModal()
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save controls.'
      setFaqError(message)
    } finally {
      setIsSavingControlModal(false)
    }
  }

  const openAiMissionModal = () => {
    setAiMissionModalOpen(true)
    setMissionCatalogError(null)
  }

  const closeAiMissionModal = () => {
    setAiMissionModalOpen(false)
    setIsGeneratingAiMission(false)
  }

  const openMissionEditorForCreate = (generated: {
    missionId: string
    topic: string
    title: string
    summary: string
    estimatedMinutes: number
    rounds: CipherMissionRound[]
  }) => {
    const uniqueDocId = `${toSlug(generated.missionId)}_${Date.now()}`
    setMissionEditorMode('create')
    setMissionEditorDocId(uniqueDocId)
    setMissionEditorMissionId(toSlug(generated.missionId) || uniqueDocId)
    setMissionEditorTopic(generated.topic)
    setMissionEditorTitle(generated.title)
    setMissionEditorSummary(generated.summary)
    setMissionEditorEstimatedMinutes(String(generated.estimatedMinutes))
    setMissionEditorIsActive(true)
    setMissionEditorRounds(generated.rounds)
    setMissionEditorOpen(true)
  }

  const handleGenerateAiMission = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try {
      setIsGeneratingAiMission(true)
      setMissionCatalogError(null)
      setAiMissionStatus('')
      const roundCount = Math.max(3, Math.min(10, Number(aiMissionForm.roundCount) || 4))
      const generatedResult = await generateMissionWithAi(
        aiMissionForm.topic,
        aiMissionForm.theme.trim() || 'Digital safety',
        aiMissionForm.audience.trim() || 'General learners',
        roundCount,
        aiMissionForm.modelId,
      )
      openMissionEditorForCreate(generatedResult.mission)
      setAiMissionStatus(
        generatedResult.fallbackAttempts.length > 0
          ? `AI generated mission draft with ${generatedResult.usedModel.label} after fallback from ${generatedResult.fallbackAttempts.join(' | ')}. Review and save.`
          : `AI generated mission draft with ${generatedResult.usedModel.label}. Review and save.`,
      )
      closeAiMissionModal()
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate mission with AI.'
      setMissionCatalogError({ message })
    } finally {
      setIsGeneratingAiMission(false)
    }
  }

  const handleToggleMissionActive = async (mission: CipherMissionItem) => {
    try {
      setSavingMission(mission.id, true)
      await updateDoc(doc(db, 'cipher_missions', mission.id), {
        isActive: !mission.isActive,
        updatedAt: serverTimestamp(),
        updatedByUid: ADMIN_UID,
        updatedByEmail: ADMIN_EMAIL,
      })
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update mission status.'
      setFaqError(message)
    } finally {
      setSavingMission(mission.id, false)
    }
  }

  const openMissionEditor = (mission: CipherMissionItem) => {
    setMissionEditorMode('edit')
    setMissionEditorDocId(mission.id)
    setMissionEditorMissionId(mission.missionId)
    setMissionEditorTopic(mission.topic)
    setMissionEditorTitle(mission.title)
    setMissionEditorSummary(mission.summary)
    setMissionEditorEstimatedMinutes(String(mission.estimatedMinutes))
    setMissionEditorIsActive(mission.isActive)
    setMissionEditorRounds(mission.rounds)
    setMissionEditorOpen(true)
  }

  const duplicateMission = (mission: CipherMissionItem) => {
    openMissionEditorForCreate({
      missionId: `${mission.missionId}_copy`,
      topic: mission.topic,
      title: `${mission.title} Copy`,
      summary: mission.summary,
      estimatedMinutes: mission.estimatedMinutes,
      rounds: mission.rounds,
    })
    setAiMissionStatus(`Duplicated mission draft: ${mission.title}. Edit and save as a new mission.`)
  }

  const closeMissionEditor = () => {
    setMissionEditorOpen(false)
    setMissionEditorMode('edit')
    setMissionEditorDocId('')
    setMissionEditorMissionId('')
    setMissionEditorTopic('')
    setMissionEditorTitle('')
    setMissionEditorSummary('')
    setMissionEditorEstimatedMinutes('4')
    setMissionEditorIsActive(true)
    setMissionEditorRounds([])
    setIsSavingMissionEditor(false)
  }

  const appendMissionRound = () => {
    const topic = missionEditorTopic.trim().toUpperCase() || 'MISSION'
    const shift = missionShiftFromId(missionEditorMissionId || missionEditorDocId || 'mission')
    setMissionEditorRounds((current) => [...current, buildRoundFromUnknown({}, current.length, topic, shift)])
  }

  const removeMissionRound = (index: number) => {
    setMissionEditorRounds((current) => current.filter((_, itemIndex) => itemIndex !== index))
  }

  const updateMissionRound = (index: number, patch: Partial<CipherMissionRound>) => {
    setMissionEditorRounds((current) =>
      current.map((round, itemIndex) => {
        if (itemIndex !== index) return round
        return {
          ...round,
          ...patch,
          character: patch.character ? { ...round.character, ...patch.character } : round.character,
        }
      }),
    )
  }

  const regenerateMissionRound = async (index: number) => {
    try {
      setRegeneratingRoundIndex(index)
      if (!['HEALTH', 'WELLNESS', 'CYBER'].includes(missionEditorTopic)) {
        setFaqError('Topic must be HEALTH, WELLNESS, or CYBER for mobile sync.')
        return
      }
      const topic = missionEditorTopic as 'HEALTH' | 'WELLNESS' | 'CYBER'
      const generated = await generateMissionRoundWithAi(
        topic,
        missionEditorTitle || 'Cipher Mission',
        aiMissionForm.audience || 'General learners',
        index + 1,
        aiMissionForm.modelId,
      )
      const shift = missionShiftFromId(missionEditorMissionId || missionEditorDocId)
      updateMissionRound(index, buildRoundFromUnknown(generated.round, index, topic, shift))
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to regenerate round.'
      setFaqError(message)
    } finally {
      setRegeneratingRoundIndex(null)
    }
  }

  const remixMissionDraft = async () => {
    try {
      setIsGeneratingAiMission(true)
      setMissionCatalogError(null)
      setAiMissionStatus('')

      if (!['HEALTH', 'WELLNESS', 'CYBER'].includes(missionEditorTopic)) {
        setFaqError('Topic must be HEALTH, WELLNESS, or CYBER to remix a mobile-ready mission.')
        return
      }

      const roundCount = Math.max(3, missionEditorRounds.length || 3)
      const generatedMission = await generateMissionWithAi(
        missionEditorTopic as 'HEALTH' | 'WELLNESS' | 'CYBER',
        missionEditorTitle || 'Cipher Mission',
        aiMissionForm.audience || 'General learners',
        roundCount,
        aiMissionForm.modelId,
      )

      setMissionEditorMode('create')
      setMissionEditorDocId(`${toSlug(generatedMission.mission.missionId)}_${Date.now()}`)
      setMissionEditorMissionId(generatedMission.mission.missionId)
      setMissionEditorTopic(generatedMission.mission.topic)
      setMissionEditorTitle(generatedMission.mission.title)
      setMissionEditorSummary(generatedMission.mission.summary)
      setMissionEditorEstimatedMinutes(String(generatedMission.mission.estimatedMinutes))
      setMissionEditorIsActive(true)
      setMissionEditorRounds(generatedMission.mission.rounds)
      setMissionEditorOpen(true)
      setAiMissionStatus(
        generatedMission.fallbackAttempts.length > 0
          ? `AI remixed mission draft with ${generatedMission.usedModel.label} after fallback from ${generatedMission.fallbackAttempts.join(' | ')}. Review and save.`
          : `AI remixed mission draft with ${generatedMission.usedModel.label}. Review and save.`,
      )
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to remix mission draft.'
      setMissionCatalogError({ message })
    } finally {
      setIsGeneratingAiMission(false)
    }
  }

  const handleSubmitMissionEditor = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!missionEditorDocId) {
      setFaqError('Mission editor is missing a document reference.')
      return
    }

    const normalizedTopic = missionEditorTopic.trim().toUpperCase()
    const normalizedMissionId = toSlug(missionEditorMissionId)
    const trimmedTitle = missionEditorTitle.trim()
    const trimmedSummary = missionEditorSummary.trim()
    const estimatedMinutes = Math.max(1, Number(missionEditorEstimatedMinutes) || 4)
    const normalizedDocId = toSlug(missionEditorDocId)

    if (!trimmedTitle) {
      setFaqError('Mission title is required.')
      return
    }

    if (!normalizedTopic) {
      setFaqError('Mission topic is required.')
      return
    }

    if (!['HEALTH', 'WELLNESS', 'CYBER'].includes(normalizedTopic)) {
      setFaqError('Topic must be HEALTH, WELLNESS, or CYBER to stay synced with mobile zones.')
      return
    }

    if (!normalizedMissionId) {
      setFaqError('Mission ID is required.')
      return
    }

    if (missionEditorRounds.length === 0) {
      setFaqError('Add at least one mission round.')
      return
    }

    const normalizedAnswers = missionEditorRounds.map((round) => sanitizeAnswerPhrase(round.answerPhrase))
    if (normalizedAnswers.some((value) => value.length === 0)) {
      setFaqError('Each round must include a valid answer phrase.')
      return
    }
    if (new Set(normalizedAnswers).size !== normalizedAnswers.length) {
      setFaqError('Duplicate answer phrases found. Make each round answer unique.')
      return
    }
    if (missionEditorRounds.some((round) => round.clue.trim().length < 12)) {
      setFaqError('Each clue must be at least 12 characters for quality.')
      return
    }
    if (missionEditorRounds.some((round) => round.lessonTip.trim().length < 16)) {
      setFaqError('Each lesson tip must be at least 16 characters for quality.')
      return
    }

    try {
      setIsSavingMissionEditor(true)
      const shift = missionShiftFromId(normalizedMissionId)
      const rounds = missionEditorRounds.map((round, index) =>
        buildRoundFromUnknown(round, index, normalizedTopic, shift),
      )

      const missionPayload = {
        missionId: normalizedMissionId,
        topic: normalizedTopic,
        title: trimmedTitle,
        summary: trimmedSummary,
        estimatedMinutes,
        isActive: missionEditorIsActive,
        rounds,
        updatedAt: serverTimestamp(),
        updatedByUid: ADMIN_UID,
        updatedByEmail: ADMIN_EMAIL,
      }

      if (missionEditorMode === 'create') {
        await setDoc(doc(db, 'cipher_missions', normalizedDocId || `${normalizedMissionId}_${Date.now()}`), {
          ...missionPayload,
          createdAt: serverTimestamp(),
          createdByUid: ADMIN_UID,
          createdByEmail: ADMIN_EMAIL,
        })
      } else {
        await updateDoc(doc(db, 'cipher_missions', normalizedDocId), missionPayload)
      }

      setAiMissionStatus(
        missionEditorMode === 'create'
          ? `Mission created: ${trimmedTitle}`
          : `Mission updated: ${trimmedTitle}`,
      )
      setFaqError('')
      closeMissionEditor()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save mission details.'
      setFaqError(message)
    } finally {
      setIsSavingMissionEditor(false)
    }
  }

  const confirmDeleteTarget = async () => {
    if (!deleteTarget) return

    try {
      setIsDeletingTarget(true)
      if (deleteTarget.kind === 'reward') {
        await handleDeleteReward(deleteTarget.id)
      } else {
        await handleDeleteRank(deleteTarget.id)
      }
      closeDeleteTarget()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Delete failed.'
      setFaqError(message)
      setIsDeletingTarget(false)
    }
  }

  const handleToggleSuspended = async (user: UserItem) => {
    try {
      setSavingUser(user.userId, true)
      await updateDoc(doc(db, 'users', user.userId), {
        isSuspended: !user.isSuspended,
        moderatedByUid: ADMIN_UID,
        moderatedByEmail: ADMIN_EMAIL,
        updatedAt: serverTimestamp(),
      })
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update user status.'
      setFaqError(message)
    } finally {
      setSavingUser(user.userId, false)
    }
  }

  const handleDeleteReward = async (rewardId: string) => {
    try {
      setSavingReward(rewardId, true)
      await deleteDoc(doc(db, 'rewards', rewardId))
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete reward.'
      setFaqError(message)
    } finally {
      setSavingReward(rewardId, false)
    }
  }

  const handleSubmitRewardModal = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const title = rewardModalForm.title.trim()
    if (!title) {
      setFaqError('Reward title is required.')
      return
    }

    try {
      setIsSavingRewardModal(true)
      const rewardIdValue =
        rewardModalMode === 'create'
          ? await fetchNextRewardIdFromDatabase()
          : rewardModalForm.rewardId.trim()

      if (rewardModalMode === 'edit' && rewardModalDocId) {
        await updateDoc(doc(db, 'rewards', rewardModalDocId), {
          rewardId: rewardIdValue,
          title,
          description: rewardModalForm.description.trim(),
          pointsToUnlock: Number(rewardModalForm.pointsToUnlock) || 0,
          category: normalizeRewardCategory(rewardModalForm.category),
          updatedAt: serverTimestamp(),
        })
      } else {
        await setDoc(doc(db, 'rewards', rewardIdValue), {
          rewardId: rewardIdValue,
          title,
          description: rewardModalForm.description.trim(),
          pointsToUnlock: Number(rewardModalForm.pointsToUnlock) || 0,
          category: normalizeRewardCategory(rewardModalForm.category),
          isUnlocked: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      }
      closeRewardModal()
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create reward.'
      setFaqError(message)
    } finally {
      setIsSavingRewardModal(false)
    }
  }

  const handleDeleteRank = async (rankId: string) => {
    try {
      setSavingRank(rankId, true)
      await deleteDoc(doc(db, 'ranks', rankId))
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete rank.'
      setFaqError(message)
    } finally {
      setSavingRank(rankId, false)
    }
  }

  const handleSubmitRankModal = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = rankModalForm.name.trim()
    if (!name) {
      setFaqError('Rank name is required.')
      return
    }

    try {
      setIsSavingRankModal(true)
      if (rankModalMode === 'edit' && rankModalDocId) {
        await updateDoc(doc(db, 'ranks', rankModalDocId), {
          name,
          minPoints: Number(rankModalForm.minPoints) || 0,
          updatedAt: serverTimestamp(),
        })
      } else {
        await addDoc(collection(db, 'ranks'), {
          name,
          minPoints: Number(rankModalForm.minPoints) || 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      }
      closeRankModal()
      setFaqError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create rank.'
      setFaqError(message)
    } finally {
      setIsSavingRankModal(false)
    }
  }

  if (!authReady) {
    return <div className="fullpage center">Loading admin console...</div>
  }

  if (!authUser) {
    return (
      <AuthShell
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        handleSignIn={handleSignIn}
        isSigningIn={isSigningIn}
        authError={authError}
        adminUid={ADMIN_UID}
        adminEmail={ADMIN_EMAIL}
      />
    )
  }

  return (
    <div className="dashboard-shell">
      <TopNavbar
        navGroups={NAV_GROUPS}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        theme={theme}
        setTheme={setTheme}
        onSignOut={handleSignOut}
      />

      <main className="panel main-panel">
        <header className="topbar">
          <div className="topbar-content">
            <h1>{NAV_GROUPS.flatMap((group) => group.items).find((item) => item.targetId === activeSection)?.label ?? 'Dashboard'}</h1>
          </div>
        </header>

        {activeSection === 'system-analytics' && (
          <AdminAnalytics
            analyticsHighlights={analyticsHighlights}
            analyticsWindow={analyticsWindow}
            setAnalyticsWindow={setAnalyticsWindow}
            activeAnalyticsTab={activeAnalyticsTab}
            setActiveAnalyticsTab={setActiveAnalyticsTab}
            analyticsFilter={analyticsFilter}
            setAnalyticsFilter={(f) => setAnalyticsFilter(f)}
            analyticsData={analyticsData}
            usersAnalyticsData={usersAnalyticsData}
            missionAnalyticsData={missionAnalyticsData}
            rewardsAnalyticsData={rewardsAnalyticsData}
            ranksAnalyticsData={ranksAnalyticsData}
          />
        )}

        {activeSection === 'faq-command-center' && (
          <>
            {faqError && <p className="error-text banner">{faqError}</p>}
            <FaqCommandCenter
            totalUsers={totalUsers}
            stats={stats}
            orderedFaqs={orderedFaqs}
            draftAnswers={draftAnswers}
            setDraftAnswers={setDraftAnswers}
            isSavingById={isSavingById}
            handleAnswerFaq={handleAnswerFaq}
            handleReopenFaq={handleReopenFaq}
            handleToggleFlag={handleToggleFlag}
            filter={filter}
            setFilter={setFilter}
            flaggedFaqs={flaggedFaqs}
            allFlaggedSelected={allFlaggedSelected}
            toggleSelectAllFlagged={toggleSelectAllFlagged}
            selectedFlaggedIds={selectedFlaggedIds}
            toggleFlaggedSelection={toggleFlaggedSelection}
            handleBulkClearFlags={handleBulkClearFlags}
            isBulkSaving={isBulkSaving}
            clearFlagForFaq={clearFlagForFaq}
          />
          </>
        )}

        {activeSection === 'operations' && (
          <OperationsSection
            analytics={analytics}
            filteredUsers={filteredUsers}
            userSearch={userSearch}
            setUserSearch={setUserSearch}
            isSavingUserById={isSavingUserById}
            handleToggleSuspended={handleToggleSuspended}
          />
        )}



        {activeSection === 'catalog' && (
          <CatalogSection
            activeCatalogTab={activeCatalogTab}
            setActiveCatalogTab={setActiveCatalogTab}
            rewards={rewards}
            groupedRewards={groupedRewards}
            ranks={ranks}
            sortedRanks={sortedRanks}
            isSavingRewardById={isSavingRewardById}
            isSavingRankById={isSavingRankById}
            openCreateRewardModal={openCreateRewardModal}
            openEditRewardModal={openEditRewardModal}
            requestDeleteReward={requestDeleteReward}
            openCreateRankModal={openCreateRankModal}
            openEditRankModal={openEditRankModal}
            requestDeleteRank={requestDeleteRank}
          />
        )}

        {activeSection === 'controls' && (
          <ControlsSection
            activeControlTab={activeControlTab}
            setActiveControlTab={setActiveControlTab}
            settingsDraft={settingsDraft}
            cipherMissions={cipherMissions}
            missionCatalogError={missionCatalogError}
            aiMissionStatus={aiMissionStatus}
            groupedMissionCatalog={groupedMissionCatalog}
            isSavingMissionById={isSavingMissionById}
            openControlModal={openControlModal}
            openAiMissionModal={openAiMissionModal}
            openMissionEditor={openMissionEditor}
            duplicateMission={duplicateMission}
            handleToggleMissionActive={handleToggleMissionActive}
            formatMissionTopicLabel={formatMissionTopicLabel}
          />
        )}

      </main>

      <RewardModal
        open={rewardModalOpen}
        mode={rewardModalMode}
        form={rewardModalForm}
        isSaving={isSavingRewardModal}
        isLoadingRewardId={isLoadingRewardId}
        categories={REWARD_CATEGORIES}
        onClose={closeRewardModal}
        onSubmit={handleSubmitRewardModal}
        onChange={(patch) =>
          setRewardModalForm((current) => ({
            ...current,
            ...patch,
            category: patch.category ? normalizeRewardCategory(patch.category) : current.category,
          }))
        }
      />

      <RankModal
        open={rankModalOpen}
        mode={rankModalMode}
        form={rankModalForm}
        isSaving={isSavingRankModal}
        onClose={closeRankModal}
        onSubmit={handleSubmitRankModal}
        onChange={(patch) => setRankModalForm((current) => ({ ...current, ...patch }))}
      />

      <DeleteConfirmModal
        target={deleteTarget}
        isDeleting={isDeletingTarget}
        onClose={closeDeleteTarget}
        onConfirm={confirmDeleteTarget}
      />

      <AIMissionModal
        open={aiMissionModalOpen}
        form={aiMissionForm}
        isGenerating={isGeneratingAiMission}
        geminiModelOptions={GEMINI_MODEL_OPTIONS}
        onClose={closeAiMissionModal}
        onSubmit={handleGenerateAiMission}
        onFormChange={(updates) => setAiMissionForm((current) => ({ ...current, ...updates }))}
      />

      <MissionEditorModal
        open={missionEditorOpen}
        mode={missionEditorMode}
        docId={missionEditorDocId}
        missionId={missionEditorMissionId}
        topic={missionEditorTopic}
        title={missionEditorTitle}
        summary={missionEditorSummary}
        estimatedMinutes={missionEditorEstimatedMinutes}
        isActive={missionEditorIsActive}
        rounds={missionEditorRounds}
        regeneratingRoundIndex={regeneratingRoundIndex}
        isSaving={isSavingMissionEditor}
        isGenerating={isGeneratingAiMission}
        onClose={closeMissionEditor}
        onSubmit={handleSubmitMissionEditor}
        onDocIdChange={setMissionEditorDocId}
        onMissionIdChange={setMissionEditorMissionId}
        onTopicChange={setMissionEditorTopic}
        onTitleChange={setMissionEditorTitle}
        onSummaryChange={setMissionEditorSummary}
        onEstimatedMinutesChange={setMissionEditorEstimatedMinutes}
        onIsActiveChange={setMissionEditorIsActive}
        onRemixMission={remixMissionDraft}
        onAppendRound={appendMissionRound}
        onRegenerateRound={regenerateMissionRound}
        onRemoveRound={removeMissionRound}
        onUpdateRound={updateMissionRound}
      />

      <ControlModal
        open={controlModalOpen}
        mode={controlModalMode}
        draft={controlModalDraft}
        expiryInput={controlModalExpiryInput}
        isSaving={isSavingControlModal}
        onClose={closeControlModal}
        onSubmit={handleSubmitControlModal}
        onDraftChange={(updates) => setControlModalDraft((current) => ({ ...current, ...updates }))}
        onExpiryInputChange={setControlModalExpiryInput}
      />
    </div>
  )
}

export default App
