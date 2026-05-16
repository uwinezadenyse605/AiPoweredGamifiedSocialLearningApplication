import { useState } from 'react'
import type { CipherMissionRound, CipherMissionItem } from '../admin/types'

type MissionEditorMode = 'create' | 'edit'

export function useMissionEditor() {
  const [missionEditorMode, setMissionEditorMode] = useState<MissionEditorMode>('edit')
  const [missionEditorOpen, setMissionEditorOpen] = useState(false)
  const [missionEditorDocId, setMissionEditorDocId] = useState('')
  const [missionEditorMissionId, setMissionEditorMissionId] = useState('')
  const [missionEditorTopic, setMissionEditorTopic] = useState('')
  const [missionEditorTitle, setMissionEditorTitle] = useState('')
  const [missionEditorSummary, setMissionEditorSummary] = useState('')
  const [missionEditorEstimatedMinutes, setMissionEditorEstimatedMinutes] = useState('4')
  const [missionEditorIsActive, setMissionEditorIsActive] = useState(true)
  const [missionEditorRounds, setMissionEditorRounds] = useState<CipherMissionRound[]>([])
  const [isSavingMissionEditor, setIsSavingMissionEditor] = useState(false)
  const [regeneratingRoundIndex, setRegeneratingRoundIndex] = useState<number | null>(null)

  const openMissionEditor = (mission?: CipherMissionItem) => {
    if (mission) {
      setMissionEditorMode('edit')
      setMissionEditorDocId(mission.id)
      setMissionEditorMissionId(mission.missionId)
      setMissionEditorTopic(mission.topic)
      setMissionEditorTitle(mission.title)
      setMissionEditorSummary(mission.summary)
      setMissionEditorEstimatedMinutes(String(mission.estimatedMinutes))
      setMissionEditorIsActive(mission.isActive)
      setMissionEditorRounds(mission.rounds)
    } else {
      setMissionEditorMode('create')
      setMissionEditorDocId('')
      setMissionEditorMissionId('')
      setMissionEditorTopic('')
      setMissionEditorTitle('')
      setMissionEditorSummary('')
      setMissionEditorEstimatedMinutes('4')
      setMissionEditorIsActive(true)
      setMissionEditorRounds([])
    }
    setMissionEditorOpen(true)
  }

  const closeMissionEditor = () => {
    setMissionEditorOpen(false)
    setRegeneratingRoundIndex(null)
  }

  return {
    missionEditorMode,
    setMissionEditorMode,
    missionEditorOpen,
    setMissionEditorOpen,
    missionEditorDocId,
    setMissionEditorDocId,
    missionEditorMissionId,
    setMissionEditorMissionId,
    missionEditorTopic,
    setMissionEditorTopic,
    missionEditorTitle,
    setMissionEditorTitle,
    missionEditorSummary,
    setMissionEditorSummary,
    missionEditorEstimatedMinutes,
    setMissionEditorEstimatedMinutes,
    missionEditorIsActive,
    setMissionEditorIsActive,
    missionEditorRounds,
    setMissionEditorRounds,
    isSavingMissionEditor,
    setIsSavingMissionEditor,
    regeneratingRoundIndex,
    setRegeneratingRoundIndex,
    openMissionEditor,
    closeMissionEditor,
  }
}
