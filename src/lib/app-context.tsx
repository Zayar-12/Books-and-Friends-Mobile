import type { Session, User } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import * as Linking from 'expo-linking'
import { getErrorMessage } from './errors'
import { requireSupabase, supabase } from './supabase'

export type MemberProfile = {
  displayName: string
  avatarUrl: string | null
}

type AppContextValue = {
  session: Session | null
  user: User | null
  profile: MemberProfile
  loading: boolean
  error: string
  recoveryRequested: boolean
  setError: (message: string) => void
  clearRecoveryRequest: () => void
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const AppContext = createContext<AppContextValue | null>(null)

function defaultProfile(user: User | null): MemberProfile {
  return {
    displayName: String(user?.user_metadata.display_name ?? user?.email?.split('@')[0] ?? 'Reader'),
    avatarUrl: null,
  }
}

async function consumeAuthLink(url: string) {
  const client = requireSupabase()
  const parsedUrl = new URL(url)
  const query = parsedUrl.searchParams
  const hash = new URLSearchParams(parsedUrl.hash.replace(/^#/, ''))
  const type = query.get('type') ?? hash.get('type')
  const tokenHash = query.get('token_hash')

  if (type === 'recovery' && tokenHash) {
    const { error: verifyError } = await client.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' })
    if (verifyError) throw verifyError
    return
  }

  const accessToken = hash.get('access_token') ?? query.get('access_token')
  const refreshToken = hash.get('refresh_token') ?? query.get('refresh_token')
  if (accessToken && refreshToken) {
    const { error: sessionError } = await client.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    })
    if (sessionError) throw sessionError
    return
  }

  const code = query.get('code')
  if (code) {
    const { error: exchangeError } = await client.auth.exchangeCodeForSession(code)
    if (exchangeError) throw exchangeError
  }
}

export function AppProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<MemberProfile>(defaultProfile(null))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [recoveryRequested, setRecoveryRequested] = useState(false)
  const user = session?.user ?? null

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (event === 'PASSWORD_RECOVERY') setRecoveryRequested(true)
    })
    const linkingSubscription = Linking.addEventListener('url', ({ url }) => {
      void consumeAuthLink(url).catch((caught: unknown) => {
        if (active) setError(getErrorMessage(caught, 'Could not verify the recovery link.'))
      })
    })
    void Linking.getInitialURL().then((url) => {
      if (url) return consumeAuthLink(url)
    }).catch((caught: unknown) => {
      if (active) setError(getErrorMessage(caught, 'Could not verify the recovery link.'))
    })
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return
      if (sessionError) setError(sessionError.message)
      setSession(data.session)
      setLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
      linkingSubscription.remove()
    }
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(defaultProfile(null))
      return
    }
    const { data, error: profileError } = await requireSupabase()
      .from('profiles')
      .select('display_name, avatar_url')
      .eq('id', user.id)
      .maybeSingle()
    if (profileError) throw profileError
    setProfile(data
      ? { displayName: data.display_name, avatarUrl: data.avatar_url }
      : defaultProfile(user))
  }, [user])

  useEffect(() => {
    if (!loading) void refreshProfile().catch((caught: unknown) => setError(
      getErrorMessage(caught, 'Could not load your profile.'),
    ))
  }, [loading, refreshProfile])

  const signOut = useCallback(async () => {
    const { error: signOutError } = await requireSupabase().auth.signOut()
    if (signOutError) throw signOutError
  }, [])
  const clearRecoveryRequest = useCallback(() => setRecoveryRequested(false), [])

  const value = useMemo(() => ({
    session,
    user,
    profile,
    loading,
    error,
    recoveryRequested,
    setError,
    clearRecoveryRequest,
    refreshProfile,
    signOut,
  }), [session, user, profile, loading, error, recoveryRequested, clearRecoveryRequest, refreshProfile, signOut])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const value = useContext(AppContext)
  if (!value) throw new Error('useApp must be used inside AppProvider.')
  return value
}
