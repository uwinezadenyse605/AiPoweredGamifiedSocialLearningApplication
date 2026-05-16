import { useState } from 'react'
import type { RankFormState } from '../admin/types'
import { EMPTY_RANK_FORM } from '../admin/constants'

export function useRankModal() {
  const [rankModalOpen, setRankModalOpen] = useState(false)
  const [rankModalMode, setRankModalMode] = useState<'create' | 'edit'>('create')
  const [rankModalDocId, setRankModalDocId] = useState<string | null>(null)
  const [rankModalForm, setRankModalForm] = useState<RankFormState>(EMPTY_RANK_FORM)
  const [isSavingRankModal, setIsSavingRankModal] = useState(false)

  return {
    rankModalOpen,
    setRankModalOpen,
    rankModalMode,
    setRankModalMode,
    rankModalDocId,
    setRankModalDocId,
    rankModalForm,
    setRankModalForm,
    isSavingRankModal,
    setIsSavingRankModal,
  }
}
