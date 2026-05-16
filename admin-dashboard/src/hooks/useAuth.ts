import { useState } from 'react'
import type { User } from 'firebase/auth'
import { ADMIN_EMAIL } from '../admin/constants'

export function useAuth() {
  const [authReady, setAuthReady] = useState(false)
  const [authUser, setAuthUser] = useState<User | null>(null)
  const [authError, setAuthError] = useState('')
  const [email, setEmail] = useState(ADMIN_EMAIL)
  const [password, setPassword] = useState('')
  const [isSigningIn, setIsSigningIn] = useState(false)

  return {
    authReady,
    setAuthReady,
    authUser,
    setAuthUser,
    authError,
    setAuthError,
    email,
    setEmail,
    password,
    setPassword,
    isSigningIn,
    setIsSigningIn,
  }
}
