import type { RewardCategory } from './types'

export function toMillis(value: unknown): number {
  if (!value) return 0
  if (typeof value === 'number') return value
  if (typeof value === 'object' && value !== null && 'toMillis' in value) {
    const timestamp = value as { toMillis: () => number }
    return timestamp.toMillis()
  }
  return 0
}

export function formatDate(ms: number): string {
  if (!ms) return 'N/A'
  return new Date(ms).toLocaleString()
}

export function toDateTimeLocal(ms: number): string {
  if (!ms) return ''
  const date = new Date(ms)
  const pad = (value: number) => String(value).padStart(2, '0')
  const year = date.getFullYear()
  const month = pad(date.getMonth() + 1)
  const day = pad(date.getDate())
  const hours = pad(date.getHours())
  const minutes = pad(date.getMinutes())
  return `${year}-${month}-${day}T${hours}:${minutes}`
}

export function parseDateTimeLocal(value: string): number {
  if (!value) return 0
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime()
}

export function getSlaInfo(createdAt: number): { label: string; className: string } {
  const ageHours = (Date.now() - createdAt) / 3600000
  if (ageHours <= 24) return { label: 'On Track', className: 'sla-good' }
  if (ageHours <= 72) return { label: 'At Risk', className: 'sla-warn' }
  return { label: 'Overdue', className: 'sla-critical' }
}

export function normalizeDateKey(ms: number): string {
  const date = new Date(ms)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function shiftDays(ms: number, days: number): number {
  return ms - days * 86400000
}

export function formatChartLabel(key: string): string {
  const parts = key.split('-')
  if (parts.length !== 3) return key
  return `${parts[1]}/${parts[2]}`
}

export function parseRewardIdNumber(value: string): number | null {
  const trimmed = value.trim()
  if (!trimmed) return null

  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed)
  }

  const suffixMatch = trimmed.match(/(\d+)$/)
  if (!suffixMatch) return null
  return Number(suffixMatch[1])
}

export function getNextRewardId(values: string[]): string {
  const maxId = values.reduce((currentMax, value) => {
    const parsed = parseRewardIdNumber(value)
    if (parsed == null || Number.isNaN(parsed)) return currentMax
    return Math.max(currentMax, parsed)
  }, 0)

  return String(maxId + 1)
}

export function normalizeRewardCategory(value: string): RewardCategory {
  if (value === 'Milestone' || value === 'Mastery') return value
  return 'General'
}
