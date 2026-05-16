import { useState } from 'react'
import type { AdminFilter } from '../admin/types'

export function useFaqFiltering() {
  const [filter, setFilter] = useState<AdminFilter>('pending')
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({})
  const [isSavingById, setIsSavingById] = useState<Record<string, boolean>>({})
  const [selectedFlaggedIds, setSelectedFlaggedIds] = useState<string[]>([])
  const [isBulkSaving, setIsBulkSaving] = useState(false)
  const [faqError, setFaqError] = useState('')

  return {
    filter,
    setFilter,
    draftAnswers,
    setDraftAnswers,
    isSavingById,
    setIsSavingById,
    selectedFlaggedIds,
    setSelectedFlaggedIds,
    isBulkSaving,
    setIsBulkSaving,
    faqError,
    setFaqError,
  }
}
