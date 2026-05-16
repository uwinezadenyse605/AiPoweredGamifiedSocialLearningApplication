import { useState } from 'react'
import type { AdminSettings } from '../admin/types'
import { DEFAULT_SETTINGS } from '../admin/constants'

export function useSettings() {
  const [settingsDraft, setSettingsDraft] = useState<AdminSettings>(DEFAULT_SETTINGS)
  const [appExpiryAtInput, setAppExpiryAtInput] = useState('')

  return {
    settingsDraft,
    setSettingsDraft,
    appExpiryAtInput,
    setAppExpiryAtInput,
  }
}
