import { router } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AppButton, commonStyles, InlineMessage, ScreenTitle, TextField } from '@/components/ui'
import { createSession } from '@/lib/data'
import { getErrorMessage } from '@/lib/errors'
import { colors, spacing } from '@/lib/theme'

export default function CreateSessionScreen() {
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [chapterText, setChapterText] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    const chapters = chapterText.split(/\r?\n/).map((chapter) => chapter.trim()).filter(Boolean)
    if (!title.trim() || title.trim().length > 120) {
      setError('Book title must be between 1 and 120 characters.')
      return
    }
    if (!author.trim() || author.trim().length > 120) {
      setError('Author must be between 1 and 120 characters.')
      return
    }
    if (chapters.length < 1 || chapters.length > 100) {
      setError('Add between 1 and 100 chapters, one on each line.')
      return
    }
    if (chapters.some((chapter) => chapter.length < 1 || chapter.length > 120)) {
      setError('Each chapter label must be between 1 and 120 characters.')
      return
    }
    if (description.length > 500) {
      setError('Description must be 500 characters or fewer.')
      return
    }

    setBusy(true)
    setError('')
    try {
      const sessionId = await createSession({ title, author, description, chapters })
      if (!sessionId) throw new Error('The session was created, but its ID was not returned.')
      router.replace({ pathname: '/session/[id]', params: { id: sessionId } })
    } catch (caught) {
      const message = getErrorMessage(caught, 'Could not create the reading session.')
      setError(message.includes('create_reading_session') && message.toLowerCase().includes('schema cache')
        ? 'Supabase cannot find the session-creation function. Apply the database migrations, then reload the schema cache in Supabase.'
        : message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={commonStyles.safe}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text onPress={() => router.back()} style={styles.back}>‹  Back</Text>
        <ScreenTitle eyebrow="START A READING CIRCLE" title="A book is better together." subtitle="One book, one shared list of chapters, and plenty to talk about." />
        <TextField label="Book title" maxLength={120} onChangeText={setTitle} placeholder="The book you can’t stop thinking about" value={title} />
        <TextField label="Author" maxLength={120} onChangeText={setAuthor} placeholder="Who wrote it?" value={author} />
        <TextField label="Chapters — one per line, in reading order" maxLength={13000} multiline onChangeText={setChapterText} placeholder={'Chapter 1\nChapter 2\nChapter 3'} value={chapterText} />
        <TextField label="Note for your readers (optional)" maxLength={500} multiline onChangeText={setDescription} placeholder="What made you choose this book?" value={description} />
        <Text style={styles.footnote}>Your session will be public. The creator automatically joins as a participant.</Text>
        <InlineMessage message={error} />
        <AppButton loading={busy} onPress={() => void submit()} title="Create session" />
      </ScrollView>
    </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md, backgroundColor: colors.canvas },
  back: { color: colors.forest, fontSize: 15, fontWeight: '700' },
  footnote: { color: colors.muted, fontSize: 12, lineHeight: 18 },
})
