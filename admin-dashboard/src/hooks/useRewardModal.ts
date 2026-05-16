import { useState } from 'react'
import type { RewardFormState } from '../admin/types'
import { EMPTY_REWARD_FORM } from '../admin/constants'

export function useRewardModal() {
  const [rewardModalOpen, setRewardModalOpen] = useState(false)
  const [rewardModalMode, setRewardModalMode] = useState<'create' | 'edit'>('create')
  const [rewardModalDocId, setRewardModalDocId] = useState<string | null>(null)
  const [rewardModalForm, setRewardModalForm] = useState<RewardFormState>(EMPTY_REWARD_FORM)
  const [isLoadingRewardId, setIsLoadingRewardId] = useState(false)
  const [isSavingRewardModal, setIsSavingRewardModal] = useState(false)

  return {
    rewardModalOpen,
    setRewardModalOpen,
    rewardModalMode,
    setRewardModalMode,
    rewardModalDocId,
    setRewardModalDocId,
    rewardModalForm,
    setRewardModalForm,
    isLoadingRewardId,
    setIsLoadingRewardId,
    isSavingRewardModal,
    setIsSavingRewardModal,
  }
}
