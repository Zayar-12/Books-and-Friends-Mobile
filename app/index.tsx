import { Redirect } from 'expo-router'
import { LoadingScreen } from '@/components/ui'
import { useApp } from '@/lib/app-context'

export default function IndexScreen() {
  const { loading, user } = useApp()
  if (loading) return <LoadingScreen />
  return <Redirect href={user ? '/(tabs)' : '/auth'} />
}
