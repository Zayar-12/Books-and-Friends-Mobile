import { useLocalSearchParams, router } from 'expo-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AppButton, Avatar, Card, commonStyles, InlineMessage, LoadingScreen, ProgressBar, ScreenTitle, TextField } from '@/components/ui'
import { useApp } from '@/lib/app-context'
import {
  createComment,
  deleteComment,
  getSessionDetail,
  joinSession,
  leaveSession,
  reportContent,
  toggleReaction,
  updateComment,
  updateProgress,
  type SessionComment,
  type SessionDetail,
} from '@/lib/data'
import { getErrorMessage } from '@/lib/errors'
import { colors, spacing } from '@/lib/theme'
import { supabase } from '@/lib/supabase'

const REACTION_EMOJI = ['❤️', '👏', '😂', '📚', '✨', '🔥', '👍', '🥹']
const REPORT_REASONS = [
  { value: 'spoiler', label: 'Unmarked spoiler' },
  { value: 'harassment', label: 'Harassment or harmful language' },
  { value: 'spam', label: 'Spam or promotion' },
  { value: 'other', label: 'Something else' },
]

export default function SessionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user, profile } = useApp()
  const [detail, setDetail] = useState<SessionDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [commentBody, setCommentBody] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editBody, setEditBody] = useState('')
  const [progressOpen, setProgressOpen] = useState(false)
  const [reportTarget, setReportTarget] = useState<{ type: 'session' | 'comment'; id: string } | null>(null)
  const [reportReason, setReportReason] = useState('spoiler')
  const [reportDetails, setReportDetails] = useState('')

  const refresh = useCallback(async () => {
    if (!user || !id) return
    const next = await getSessionDetail(String(id), user)
    setDetail(next)
  }, [id, user])

  useEffect(() => {
    let active = true
    setLoading(true)
    void refresh()
      .catch((caught: unknown) => setError(getErrorMessage(caught, 'Could not load this reading session.')))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [refresh])

  useEffect(() => {
    if (!supabase || !id || !detail?.session.is_member) return
    const client = supabase
    const channel = client
      .channel(`mobile-session-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments', filter: `session_id=eq.${id}` }, () => {
        void refresh().catch((caught: unknown) => setError(getErrorMessage(caught)))
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comment_reactions' }, () => {
        void refresh().catch((caught: unknown) => setError(getErrorMessage(caught)))
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'member_progress', filter: `session_id=eq.${id}` }, () => {
        void refresh().catch((caught: unknown) => setError(getErrorMessage(caught)))
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'session_members', filter: `session_id=eq.${id}` }, () => {
        void refresh().catch((caught: unknown) => setError(getErrorMessage(caught)))
      })
      .subscribe()
    return () => { void client.removeChannel(channel) }
  }, [detail?.session.is_member, id, refresh])

  const progressPercent = useMemo(() => {
    if (!detail?.session.chapter_count) return 0
    return Math.round((detail.my_progress / detail.session.chapter_count) * 100)
  }, [detail?.my_progress, detail?.session.chapter_count])

  async function mutate(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await action()
      await refresh()
      return true
    } catch (caught) {
      setError(getErrorMessage(caught))
      return false
    } finally {
      setBusy(false)
    }
  }

  function confirmLeave() {
    Alert.alert('Leave this session?', 'Your progress will be saved if you rejoin.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave session',
        style: 'destructive',
        onPress: () => { void leaveReading() },
      },
    ])
  }

  async function leaveReading() {
    if (await mutate(() => leaveSession(String(id)))) router.back()
  }

  function confirmDelete(comment: SessionComment) {
    Alert.alert('Delete your comment?', 'The comment will be replaced with a removal note.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void mutate(() => deleteComment(comment.id)) },
    ])
  }

  async function submitComment() {
    if (!user || !detail || !commentBody.trim()) return
    const success = await mutate(() => createComment(detail.session.id, user.id, commentBody.trim()))
    if (success) setCommentBody('')
  }

  async function saveEdit(commentId: string) {
    if (!editBody.trim()) return
    if (await mutate(() => updateComment(commentId, editBody.trim()))) setEditing(null)
  }

  async function submitReport() {
    if (!user || !reportTarget) return
    const success = await mutate(() => reportContent({
      reporterId: user.id,
      targetType: reportTarget.type,
      targetId: reportTarget.id,
      reason: reportReason,
      details: reportDetails,
    }))
    if (success) {
      setReportTarget(null)
      setReportDetails('')
      Alert.alert('Report sent', 'Thank you for helping keep this community kind.')
    }
  }

  if (loading && !detail) return <LoadingScreen message="Opening this reading circle…" />
  if (!detail) {
    return (
      <SafeAreaView edges={['top']} style={commonStyles.safe}>
      <View style={styles.center}>
        <InlineMessage message={error || 'This reading session could not be found.'} />
        <AppButton onPress={() => router.back()} title="Go back" variant="secondary" />
      </View>
      </SafeAreaView>
    )
  }

  const { session, chapters, participants, comments } = detail
  const progressOptions = [
    { value: 0, label: 'Not started' },
    ...chapters.map((chapter, index) => ({ value: index + 1, label: `Through ${chapter.label}` })),
  ]

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={commonStyles.safe}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text onPress={() => router.back()} style={styles.back}>‹  Back to sessions</Text>
        <View style={styles.hero}>
          <View style={styles.bookCover}>
            <Text style={styles.coverEyebrow}>BOOKS & FRIENDS</Text>
            <Text numberOfLines={4} style={styles.coverTitle}>{session.title}</Text>
            <Text numberOfLines={2} style={styles.coverAuthor}>{session.author}</Text>
          </View>
          <View style={styles.heroCopy}>
            <Text style={commonStyles.label}>PUBLIC READING SESSION</Text>
            <Text style={styles.title}>{session.title}</Text>
            <Text style={styles.author}>by {session.author}</Text>
            {session.description ? <Text style={styles.description}>{session.description}</Text> : null}
            <View style={styles.creator}>
              <Avatar name={session.creator_name} uri={session.creator_avatar_url} size={27} />
              <Text style={styles.creatorText}>Started by {session.creator_name}</Text>
            </View>
          </View>
        </View>

        <InlineMessage message={error} />

        <View style={commonStyles.row}>
          {session.is_member
            ? <AppButton disabled={busy} onPress={confirmLeave} title="Leave session" variant="secondary" />
            : <AppButton disabled={busy} loading={busy} onPress={() => void mutate(() => joinSession(session.id))} title="Join this session" />}
          <AppButton onPress={() => setReportTarget({ type: 'session', id: session.id })} title="Report" variant="quiet" />
        </View>

        <Card>
          <View style={commonStyles.spread}>
            <View>
              <Text style={commonStyles.label}>READING TOGETHER</Text>
              <Text style={commonStyles.sectionHeading}>Chapter check-in</Text>
            </View>
            <Text style={styles.meta}>{session.participant_count} readers</Text>
          </View>
          {session.is_member ? (
            <>
              <Pressable onPress={() => setProgressOpen(true)} style={styles.progressPicker}>
                <View style={commonStyles.row}>
                  <Avatar name={profile.displayName} uri={profile.avatarUrl} size={38} />
                  <View>
                    <Text style={styles.strong}>Your progress</Text>
                    <Text style={styles.meta}>{detail.my_progress} of {chapters.length} chapters · {progressPercent}%</Text>
                  </View>
                </View>
                <Text style={styles.changeText}>Change ›</Text>
              </Pressable>
              <ProgressBar value={detail.my_progress} total={chapters.length} />
              <View style={styles.spread}>
                <Text style={styles.meta}>{progressPercent}% complete</Text>
                <Text style={styles.meta}>{chapters.length} chapters total</Text>
              </View>
              <Text style={styles.subheading}>Everyone’s progress ({participants.length})</Text>
              {participants.map((participant) => (
                <View key={participant.user_id} style={styles.participant}>
                  <Avatar name={participant.display_name} uri={participant.avatar_url} size={31} />
                  <Text numberOfLines={1} style={styles.participantName}>{participant.is_current_user ? 'You' : participant.display_name}</Text>
                  <View style={styles.participantBar}>
                    <ProgressBar value={participant.completed_chapter_count} total={chapters.length} />
                  </View>
                  <Text style={styles.progressCount}>{participant.completed_chapter_count}/{chapters.length}</Text>
                </View>
              ))}
            </>
          ) : (
            <Text style={commonStyles.muted}>Join the circle to share your progress and see everyone’s check-ins.</Text>
          )}
        </Card>

        <Card>
          <View style={commonStyles.spread}>
            <View>
              <Text style={commonStyles.label}>THE READING PLAN</Text>
              <Text style={commonStyles.sectionHeading}>Chapters</Text>
            </View>
            <Text style={styles.meta}>{chapters.length} total</Text>
          </View>
          {chapters.map((chapter) => (
            <View key={chapter.id} style={styles.chapter}>
              <Text style={styles.chapterNumber}>{String(chapter.position).padStart(2, '0')}</Text>
              <Text style={styles.chapterText}>{chapter.label}</Text>
              {session.is_member && chapter.position <= detail.my_progress ? <Text style={styles.chapterDone}>✓</Text> : null}
            </View>
          ))}
        </Card>

        <Card>
          <View style={commonStyles.spread}>
            <View>
              <Text style={commonStyles.label}>SAY HELLO, SHARE A THOUGHT</Text>
              <Text style={commonStyles.sectionHeading}>Discussion</Text>
            </View>
            <Text style={styles.meta}>{comments.length}</Text>
          </View>
          {!session.is_member ? (
            <Text style={commonStyles.muted}>Join this session to read and share thoughts about the book.</Text>
          ) : (
            <>
              <TextField
                label="Your comment"
                maxLength={2000}
                multiline
                onChangeText={setCommentBody}
                placeholder="What are you thinking about this book?"
                value={commentBody}
              />
              <AppButton disabled={!commentBody.trim() || busy} loading={busy} onPress={() => void submitComment()} title="Post comment" />
              {comments.length === 0 ? <Text style={commonStyles.muted}>A fresh page. Be the first to share a thought.</Text> : null}
              {comments.map((comment) => (
                <CommentCard
                  comment={comment}
                  editing={editing === comment.id}
                  editBody={editBody}
                  key={comment.id}
                  onChangeEdit={setEditBody}
                  onDelete={() => confirmDelete(comment)}
                  onEdit={() => { setEditing(comment.id); setEditBody(comment.body) }}
                  onReact={(emoji) => void mutate(() => toggleReaction(comment.id, user!.id, emoji))}
                  onReport={() => setReportTarget({ type: 'comment', id: comment.id })}
                  onSaveEdit={() => void saveEdit(comment.id)}
                  onStopEdit={() => setEditing(null)}
                  userId={user?.id ?? ''}
                />
              ))}
            </>
          )}
        </Card>
      </ScrollView>

      <Modal animationType="slide" transparent visible={progressOpen} onRequestClose={() => setProgressOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={commonStyles.sectionHeading}>Update your progress</Text>
            <FlatList
              data={progressOptions}
              keyExtractor={(option) => String(option.value)}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    setProgressOpen(false)
                    void mutate(() => updateProgress(session.id, user!.id, item.value))
                  }}
                  style={styles.option}
                >
                  <Text style={styles.optionText}>{item.label}</Text>
                  {detail.my_progress === item.value ? <Text style={styles.chapterDone}>✓</Text> : null}
                </Pressable>
              )}
              style={styles.optionList}
            />
            <AppButton onPress={() => setProgressOpen(false)} title="Cancel" variant="secondary" />
          </View>
        </View>
      </Modal>

      <Modal animationType="slide" transparent visible={reportTarget !== null} onRequestClose={() => setReportTarget(null)}>
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.reportWrap} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <Text style={commonStyles.sectionHeading}>Report this content</Text>
              <Text style={commonStyles.muted}>Reports are visible only to you and authorized moderators.</Text>
              <InlineMessage message={error} />
              {REPORT_REASONS.map((reason) => (
                <Pressable key={reason.value} onPress={() => setReportReason(reason.value)} style={styles.reasonOption}>
                  <Text style={[styles.optionText, reportReason === reason.value && styles.selectedReason]}>{reportReason === reason.value ? '●  ' : '○  '}{reason.label}</Text>
                </Pressable>
              ))}
              <TextField label="Details (optional)" maxLength={1000} multiline onChangeText={setReportDetails} value={reportDetails} />
              <AppButton loading={busy} onPress={() => void submitReport()} title="Send report" />
              <AppButton disabled={busy} onPress={() => setReportTarget(null)} title="Cancel" variant="quiet" />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function CommentCard({ comment, editing, editBody, onChangeEdit, onEdit, onSaveEdit, onStopEdit, onDelete, onReact, onReport, userId }: {
  comment: SessionComment
  editing: boolean
  editBody: string
  onChangeEdit: (body: string) => void
  onEdit: () => void
  onSaveEdit: () => void
  onStopEdit: () => void
  onDelete: () => void
  onReact: (emoji: string) => void
  onReport: () => void
  userId: string
}) {
  const ownComment = comment.author_id === userId
  const grouped = new Map<string, { count: number; selected: boolean }>()
  for (const reaction of comment.reactions) {
    const value = grouped.get(reaction.emoji) ?? { count: 0, selected: false }
    value.count += 1
    value.selected ||= reaction.user_id === userId
    grouped.set(reaction.emoji, value)
  }

  return (
    <View style={styles.comment}>
      <View style={commonStyles.row}>
        <Avatar name={comment.author_name} uri={comment.author_avatar_url} size={32} />
        <View style={styles.commentAuthor}>
          <Text style={styles.strong}>{comment.author_name}</Text>
          <Text style={styles.meta}>{new Date(comment.created_at).toLocaleDateString()}</Text>
        </View>
        {!comment.deleted_at ? (
          <Text onPress={ownComment ? onEdit : onReport} style={styles.commentAction}>{ownComment ? 'Edit' : 'Report'}</Text>
        ) : null}
        {ownComment && !comment.deleted_at ? <Text onPress={onDelete} style={styles.commentAction}>Delete</Text> : null}
      </View>
      {editing ? (
        <View style={styles.editArea}>
          <TextField label="Edit comment" maxLength={2000} multiline onChangeText={onChangeEdit} value={editBody} />
          <View style={commonStyles.row}>
            <AppButton onPress={onStopEdit} title="Cancel" variant="secondary" />
            <AppButton disabled={!editBody.trim()} onPress={onSaveEdit} title="Save edit" />
          </View>
        </View>
      ) : (
        <Text style={[styles.commentBody, comment.deleted_at && styles.deleted]}>{comment.deleted_at ? 'This comment was removed.' : comment.body}</Text>
      )}
      {!comment.deleted_at ? (
        <>
          <View style={styles.reactions}>
            {[...grouped].map(([emoji, value]) => (
              <Text
                key={emoji}
                onPress={ownComment ? undefined : () => onReact(emoji)}
                style={[styles.reaction, value.selected && styles.reactionSelected]}
              >
                {emoji} {value.count}
              </Text>
            ))}
            {!ownComment ? (
              <View style={styles.emojiList}>
                {REACTION_EMOJI.filter((emoji) => !grouped.has(emoji)).map((emoji) => (
                  <Text key={emoji} onPress={() => onReact(emoji)} style={styles.emojiButton}>{emoji}</Text>
                ))}
              </View>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md, backgroundColor: colors.canvas },
  center: { flex: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.md, backgroundColor: colors.canvas },
  back: { color: colors.forest, fontSize: 15, fontWeight: '700' },
  hero: { flexDirection: 'row', gap: 14, padding: spacing.md, backgroundColor: colors.paper, borderRadius: 16 },
  bookCover: { width: 94, minHeight: 128, justifyContent: 'space-between', padding: 10, backgroundColor: colors.clay, borderRadius: 11 },
  coverEyebrow: { color: '#fff5e8', fontSize: 7, fontWeight: '800', letterSpacing: 0.6 },
  coverTitle: { color: colors.paper, fontSize: 15, fontWeight: '700', lineHeight: 18 },
  coverAuthor: { color: '#f1ded1', fontSize: 9 },
  heroCopy: { flex: 1, justifyContent: 'center', gap: 7 },
  title: { color: colors.ink, fontSize: 19, fontWeight: '700' },
  author: { color: colors.muted, fontSize: 12 },
  description: { color: colors.ink, fontSize: 12, lineHeight: 18 },
  creator: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 2 },
  creatorText: { flex: 1, color: colors.muted, fontSize: 11 },
  meta: { color: colors.muted, fontSize: 11 },
  progressPicker: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  strong: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  changeText: { color: colors.forest, fontSize: 12, fontWeight: '700' },
  subheading: { marginTop: 4, color: colors.ink, fontSize: 14, fontWeight: '700' },
  participant: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  participantName: { width: 76, color: colors.ink, fontSize: 11 },
  participantBar: { flex: 1 },
  progressCount: { width: 35, color: colors.muted, fontSize: 10, textAlign: 'right' },
  chapter: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.line },
  chapterNumber: { color: colors.clay, fontSize: 11, fontWeight: '800' },
  chapterText: { flex: 1, color: colors.ink, fontSize: 13 },
  chapterDone: { color: colors.forest, fontSize: 14, fontWeight: '800' },
  comment: { gap: 9, paddingTop: 13, borderTopWidth: 1, borderTopColor: colors.line },
  commentAuthor: { flex: 1, gap: 2 },
  commentAction: { color: colors.forest, fontSize: 11, fontWeight: '700' },
  commentBody: { color: colors.ink, fontSize: 13, lineHeight: 19 },
  deleted: { color: colors.muted, fontStyle: 'italic' },
  editArea: { gap: 8 },
  reactions: { gap: 7 },
  reaction: { alignSelf: 'flex-start', overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 5, color: colors.ink, backgroundColor: colors.canvas, borderRadius: 12, fontSize: 12 },
  reactionSelected: { color: colors.forestDark, backgroundColor: '#e5eee0' },
  emojiList: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  emojiButton: { padding: 5, color: colors.ink, backgroundColor: colors.canvas, borderRadius: 9, fontSize: 16 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(24,36,28,0.42)' },
  modalCard: { maxHeight: '85%', padding: spacing.lg, gap: spacing.md, backgroundColor: colors.paper, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  optionList: { flexGrow: 0, maxHeight: 380 },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  optionText: { color: colors.ink, fontSize: 14 },
  reportWrap: { flexGrow: 1, justifyContent: 'flex-end' },
  reasonOption: { paddingVertical: 7 },
  selectedReason: { color: colors.forest, fontWeight: '700' },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
})
