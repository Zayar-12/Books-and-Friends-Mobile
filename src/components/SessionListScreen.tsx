import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AppButton, commonStyles, InlineMessage, LoadingScreen, ScreenTitle } from '@/components/ui'
import SessionCard from '@/components/SessionCard'
import { useApp } from '@/lib/app-context'
import { getSessionSummaries, type SessionSummary } from '@/lib/data'
import { getErrorMessage } from '@/lib/errors'
import { colors, spacing } from '@/lib/theme'

export default function SessionListScreen({ myReading = false }: { myReading?: boolean }) {
  const { user, profile, error: profileError, setError } = useApp()
  const [sessions, setSessions] = useState<SessionSummary[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setLocalError] = useState('')
  const offset = useRef(0)

  const loadPage = useCallback(async (reset = false) => {
    if (!user) return
    setLocalError('')
    if (reset) {
      offset.current = 0
      setLoading(true)
    } else {
      setLoadingMore(true)
    }

    try {
      const start = reset ? 0 : offset.current
      const page = await getSessionSummaries(start, myReading)
      setSessions((current) => reset ? page.sessions : [...current, ...page.sessions])
      offset.current = start + page.sessions.length
      setHasMore(page.hasMore)
    } catch (caught) {
      setLocalError(getErrorMessage(caught, 'Could not load reading sessions.'))
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [myReading, user?.id])

  useEffect(() => {
    void loadPage(true)
  }, [loadPage])

  if (loading && sessions.length === 0) return <LoadingScreen message="Gathering the reading circles…" />

  return (
    <SafeAreaView edges={['top']} style={commonStyles.safe}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl onRefresh={() => void loadPage(true)} refreshing={loading} tintColor={colors.forest} />}
      >
      <View style={styles.top}>
        <View>
          <Text style={styles.brand}>books<Text style={styles.brandAmp}>&</Text>friends</Text>
          <Text style={styles.greeting}>Hi, {profile.displayName.split(' ')[0]} ✦</Text>
        </View>
        <AppButton onPress={() => router.push('/create')} title="+  Start a session" />
      </View>

      <View style={styles.welcome}>
        <Text style={styles.eyebrow}>OPEN A BOOK, FIND YOUR PEOPLE</Text>
        <Text style={styles.welcomeTitle}>{myReading ? 'Your reading shelf.' : 'A good book is better together.'}</Text>
        <Text style={styles.welcomeCopy}>
          {myReading ? 'All your reading circles, gathered in one place.' : 'Find a circle that feels like you, or invite readers into a book you love.'}
        </Text>
        {!myReading ? <AppButton onPress={() => router.push('/create')} title="Start a reading session" variant="secondary" /> : null}
      </View>

      <View style={styles.sectionHeading}>
        <View>
          <Text style={commonStyles.label}>{myReading ? 'YOUR CURRENT CIRCLES' : 'PICK UP SOMETHING GOOD'}</Text>
          <Text style={commonStyles.sectionHeading}>{myReading ? 'My reading' : 'Find your next chapter'}</Text>
        </View>
        <Text style={styles.count}>{loading ? 'Loading…' : `${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}`}</Text>
      </View>

      <InlineMessage message={profileError || error} />
      {error ? <AppButton onPress={() => void loadPage(true)} title="Try again" variant="secondary" /> : null}

      {sessions.map((session) => <SessionCard key={session.id} session={session} />)}

      {!loading && sessions.length === 0 && !error ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>▤</Text>
          <Text style={styles.emptyTitle}>{myReading ? 'Your shelf is waiting.' : 'The first page is yours.'}</Text>
          <Text style={styles.emptyCopy}>
            {myReading ? 'Join a reading session and it will find a home here.' : 'Start a session and invite readers into a good book.'}
          </Text>
          {!myReading ? <AppButton onPress={() => router.push('/create')} title="Start a session" /> : null}
        </View>
      ) : null}

      {hasMore ? (
        <AppButton loading={loadingMore} onPress={() => void loadPage()} title="Show more sessions" variant="secondary" />
      ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md, backgroundColor: colors.canvas },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 4 },
  brand: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  brandAmp: { color: colors.clay },
  greeting: { marginTop: 4, color: colors.muted, fontSize: 13 },
  welcome: { padding: spacing.lg, gap: 11, backgroundColor: '#eaf0e5', borderRadius: 18 },
  eyebrow: { color: colors.forest, fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  welcomeTitle: { maxWidth: 330, color: colors.ink, fontSize: 25, fontWeight: '700', lineHeight: 31 },
  welcomeCopy: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, marginTop: 5 },
  count: { color: colors.muted, fontSize: 11 },
  empty: { alignItems: 'center', padding: spacing.xl, gap: 12, backgroundColor: colors.paper, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line, borderRadius: 17 },
  emptyIcon: { color: colors.forest, fontSize: 29 },
  emptyTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  emptyCopy: { maxWidth: 280, color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center' },
})
