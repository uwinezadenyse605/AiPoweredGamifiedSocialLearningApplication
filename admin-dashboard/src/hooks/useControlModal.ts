import { useState } from 'react'
import type { AdminSettings, ControlModalMode, ControlTab } from '../admin/types'
import { DEFAULT_SETTINGS } from '../admin/constants'

export function useControlModal() {
  const [activeControlTab, setActiveControlTab] = useState<ControlTab>('content')
  const [controlModalOpen, setControlModalOpen] = useState(false)
  const [controlModalMode, setControlModalMode] = useState<ControlModalMode>('mission')
  const [controlModalDraft, setControlModalDraft] = useState<AdminSettings>(DEFAULT_SETTINGS)
  const [controlModalExpiryInput, setControlModalExpiryInput] = useState('')
  const [isSavingControlModal, setIsSavingControlModal] = useState(false)

  const openControlModal = (mode: ControlModalMode) => {
    setControlModalMode(mode)
    setControlModalOpen(true)
  }

  const closeControlModal = () => {
    setControlModalOpen(false)
  }

  return {
    activeControlTab,
    setActiveControlTab,
    controlModalOpen,
    setControlModalOpen,
    controlModalMode,
    setControlModalMode,
    controlModalDraft,
    setControlModalDraft,
    controlModalExpiryInput,
    setControlModalExpiryInput,
    isSavingControlModal,
    setIsSavingControlModal,
    openControlModal,
    closeControlModal,
  }
}
