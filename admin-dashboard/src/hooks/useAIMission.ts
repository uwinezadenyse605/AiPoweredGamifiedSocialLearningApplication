import { useState } from 'react'

export type AiMissionFormState = {
  theme: string
  audience: string
  topic: 'HEALTH' | 'WELLNESS' | 'CYBER'
  modelId: string
  roundCount: string
}

const INITIAL_AI_MISSION_FORM: AiMissionFormState = {
  theme: '',
  audience: '',
  topic: 'CYBER',
  modelId: '',
  roundCount: '4',
}

export function useAIMission() {
  const [aiMissionModalOpen, setAiMissionModalOpen] = useState(false)
  const [aiMissionForm, setAiMissionForm] = useState<AiMissionFormState>(INITIAL_AI_MISSION_FORM)
  const [isGeneratingAiMission, setIsGeneratingAiMission] = useState(false)
  const [aiMissionStatus, setAiMissionStatus] = useState('')

  const openAiMissionModal = () => {
    setAiMissionForm(INITIAL_AI_MISSION_FORM)
    setAiMissionModalOpen(true)
  }

  const closeAiMissionModal = () => {
    setAiMissionModalOpen(false)
    setAiMissionStatus('')
  }

  return {
    aiMissionModalOpen,
    setAiMissionModalOpen,
    aiMissionForm,
    setAiMissionForm,
    isGeneratingAiMission,
    setIsGeneratingAiMission,
    aiMissionStatus,
    setAiMissionStatus,
    openAiMissionModal,
    closeAiMissionModal,
  }
}
