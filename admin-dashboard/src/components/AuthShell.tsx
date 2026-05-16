import type { FormEvent } from 'react'

type Props = {
  email: string
  setEmail: (v: string) => void
  password: string
  setPassword: (v: string) => void
  handleSignIn: (e: FormEvent<HTMLFormElement>) => Promise<void>
  isSigningIn: boolean
  authError: string
  adminUid: string
  adminEmail: string
}

export default function AuthShell({ email, setEmail, password, setPassword, handleSignIn, isSigningIn, authError, adminUid, adminEmail }: Props) {
  return (
    <div className="fullpage auth-shell">
      <div className="orb orb-a" />
      <div className="orb orb-b" />
      <form className="auth-card" onSubmit={handleSignIn}>
        <p className="eyebrow">AIQuizApp</p>
        <h1>Admin Control Room</h1>
        <p className="subtitle">Spark-safe dashboard with realtime FAQ operations.</p>

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@aiquizapp.com"
            required
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter password"
            required
          />
        </label>

        <button type="submit" disabled={isSigningIn}>
          {isSigningIn ? 'Signing in...' : 'Sign in as Admin'}
        </button>

        <p className="security-note">
          Access is limited to UID {adminUid} and {adminEmail}.
        </p>
        {authError && <p className="error-text">{authError}</p>}
      </form>
    </div>
  )
}
