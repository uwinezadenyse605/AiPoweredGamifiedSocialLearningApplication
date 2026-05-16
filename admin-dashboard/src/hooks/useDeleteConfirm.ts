import { useState } from 'react'
import type { DeleteTarget } from '../admin/types'

export function useDeleteConfirm() {
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)
  const [isDeletingTarget, setIsDeletingTarget] = useState(false)

  const requestDeleteReward = (reward: any) => {
    setDeleteTarget({
      kind: 'reward',
      id: reward.id,
      label: reward.title,
    })
  }

  const requestDeleteRank = (rank: any) => {
    setDeleteTarget({
      kind: 'rank',
      id: rank.id,
      label: rank.name,
    })
  }

  const closeDeleteTarget = () => {
    setDeleteTarget(null)
  }

  return {
    deleteTarget,
    setDeleteTarget,
    isDeletingTarget,
    setIsDeletingTarget,
    requestDeleteReward,
    requestDeleteRank,
    closeDeleteTarget,
  }
}
