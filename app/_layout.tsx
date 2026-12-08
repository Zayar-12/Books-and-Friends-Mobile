import { Stack, router, useSegments } from 'expo-router'
import { useEffect } from 'react'
import { StatusBar } from 'expo-status-bar'
import { AppProvider, useApp } from '@/lib/app-context'
import { LoadingScreen } from '@/components/ui'
import { colors } from '@/lib/theme'

function Navigation() {
  const { user, loading, recoveryRequested } = useApp()
  const segments = useSegments()
  const rootSegment = segments[0]

  useEffect(() => {
    if (loading) return
    if (recoveryRequested) {
      if (rootSegment !== 'password-recovery') router.replace('/password-recovery')
      return
    }
    if (user && rootSegment === 'auth') {
      router.replace('/(tabs)')
    } else if (!user && rootSegment !== 'auth' && rootSegment !== 'password-recovery') {
      router.replace('/auth')
    }
  }, [loading, recoveryRequested, rootSegment, user])

  if (loading && rootSegment === undefined) return <LoadingScreen />

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.canvas }, headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="password-recovery" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="create" options={{ presentation: 'modal' }} />
        <Stack.Screen name="session/[id]" />
      </Stack>
    </>
  )
}

export default function RootLayout() {
  return (
    <AppProvider>
      <Navigation />
    </AppProvider>
  )
}
