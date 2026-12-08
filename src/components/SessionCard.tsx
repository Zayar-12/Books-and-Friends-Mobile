import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { SessionSummary } from '@/lib/data'
import { colors, spacing } from '@/lib/theme'
import { Avatar, Card } from './ui'

export default function SessionCard({ session }: { session: SessionSummary }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/session/[id]', params: { id: session.id } })}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Card>
        <View style={styles.header}>
          <View style={styles.cover}><Text style={styles.coverBrand}>BOOKS & FRIENDS</Text><Text numberOfLines={3} style={styles.coverTitle}>{session.title}</Text><Text numberOfLines={1} style={styles.coverAuthor}>{session.author}</Text></View>
          <View style={styles.copy}>
            {session.is_member ? <Text style={styles.memberPill}>JOINED</Text> : null}
            <Text numberOfLines={2} style={styles.title}>{session.title}</Text>
            <Text numberOfLines={1} style={styles.author}>by {session.author}</Text>
            <Text style={styles.meta}>{session.participant_count} {session.participant_count === 1 ? 'reader' : 'readers'}  ·  {session.chapter_count} chapters</Text>
            <Text style={styles.date}>Started {new Date(session.created_at).toLocaleDateString()}</Text>
          </View>
        </View>
        <View style={styles.footer}>
          <Avatar name={session.creator_name} uri={session.creator_avatar_url} size={29} />
          <Text numberOfLines={1} style={styles.creator}>Started by {session.creator_name}</Text>
        </View>
      </Card>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.82 },
  header: { flexDirection: 'row', gap: 14 },
  cover: { width: 94, minHeight: 122, justifyContent: 'space-between', padding: 10, backgroundColor: colors.clay, borderRadius: 11 },
  coverBrand: { color: '#fff5e8', fontSize: 7, fontWeight: '800', letterSpacing: 0.6 },
  coverTitle: { color: '#fffefa', fontSize: 15, fontWeight: '700', lineHeight: 18 },
  coverAuthor: { color: '#f1ded1', fontSize: 9 },
  copy: { flex: 1, justifyContent: 'center', gap: 7 },
  memberPill: { alignSelf: 'flex-start', overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 4, color: colors.forest, backgroundColor: colors.sage, borderRadius: 8, fontSize: 9, fontWeight: '800' },
  title: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  author: { color: colors.muted, fontSize: 12 },
  meta: { color: colors.forest, fontSize: 11, fontWeight: '600' },
  date: { color: colors.muted, fontSize: 10 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: 2 },
  creator: { flex: 1, color: colors.muted, fontSize: 12 },
})
