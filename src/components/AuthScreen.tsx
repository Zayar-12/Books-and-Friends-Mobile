import { Link, router } from 'expo-router'
import * as Linking from 'expo-linking'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AppButton, InlineMessage, ScreenTitle, TextField, commonStyles } from '@/components/ui'
import { getErrorMessage } from '@/lib/errors'
import { colors, spacing } from '@/lib/theme'
import { requireSupabase, isSupabaseConfigured } from '@/lib/supabase'

export default function AuthScreen() {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    setError('')
    setMessage('')
    if (!isSupabaseConfigured) {
      setError('Set the Supabase URL and publishable key in mobile/.env before signing in.')
      return
    }
    if (mode === 'sign-up' && !displayName.trim()) {
      setError('Add a display name to continue.')
      return
    }
    if (!email.trim()) {
      setError('Enter your email address.')
      return
    }
    if (password.length < 8) {
      setError('Use a password with at least 8 characters.')
      return
    }

    setBusy(true)
    try {
      const client = requireSupabase()
      if (mode === 'sign-up') {
        const { data, error: signUpError } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() } },
        })
        if (signUpError) throw signUpError
        if (!data.session) {
          setMessage('Check your email to confirm your account, then return here to sign in.')
        } else {
          router.replace('/(tabs)')
        }
      } else {
        const { error: signInError } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (signInError) throw signInError
        router.replace('/(tabs)')
      }
    } catch (caught) {
      setError(getErrorMessage(caught, 'Could not authenticate. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  async function sendPasswordReset() {
    if (!email.trim()) {
      setError('Enter your email address first.')
      return
    }
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const { error: resetError } = await requireSupabase().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: Linking.createURL('password-recovery'),
      })
      if (resetError) throw resetError
      setMessage('If an account exists for that email, a password reset link is on its way.')
    } catch (caught) {
      setError(getErrorMessage(caught, 'Could not send the reset email.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={commonStyles.safe}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.brand}>◉  books<Text style={styles.ampersand}>&</Text>friends</Text>
          <Text style={styles.heroEyebrow}>A LITTLE MORE TOGETHER</Text>
          <Text style={styles.heroTitle}>Good books make great company.</Text>
          <Text style={styles.heroCopy}>Find your people, turn the page together, and make room for a really good conversation.</Text>
        </View>
        <View style={styles.form}>
          <ScreenTitle
            eyebrow={mode === 'sign-in' ? 'WELCOME BACK' : 'YOUR READING CIRCLE'}
            title={mode === 'sign-in' ? 'Pick up where you left off.' : 'Let’s get you started.'}
            subtitle={mode === 'sign-in' ? 'Sign in to find your next reading session.' : 'Create an account and find your people.'}
          />
          {mode === 'sign-up' ? (
            <TextField
              autoCapitalize="words"
              label="Your name"
              maxLength={60}
              onChangeText={setDisplayName}
              placeholder="What should we call you?"
              value={displayName}
            />
          ) : null}
          <TextField
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            label="Email address"
            onChangeText={setEmail}
            placeholder="you@example.com"
            value={email}
          />
          <TextField
            autoCapitalize="none"
            autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
            label="Password"
            onChangeText={setPassword}
            placeholder="At least 8 characters"
            secureTextEntry
            value={password}
          />
          {mode === 'sign-in' ? (
            <Text onPress={() => void sendPasswordReset()} style={styles.link}>Forgot password?</Text>
          ) : null}
          <InlineMessage message={error} />
          <InlineMessage kind="success" message={message} />
          <AppButton loading={busy} onPress={() => void submit()} title={mode === 'sign-in' ? 'Sign in' : 'Create my account'} />
          <View style={styles.switchRow}>
            <Text style={styles.switchText}>{mode === 'sign-in' ? 'New around here?' : 'Already part of the club?'}</Text>
            <Text
              onPress={() => {
                setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')
                setError('')
                setMessage('')
              }}
              style={styles.link}
            >
              {mode === 'sign-in' ? 'Create an account' : 'Sign in'}
            </Text>
          </View>
          <Text style={styles.terms}>By continuing, you agree to keep this a kind and thoughtful place for readers.</Text>
          <Link href="/password-recovery" style={styles.recoveryLink}>Already have a recovery link?</Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: colors.paper },
  hero: { minHeight: 235, justifyContent: 'flex-end', padding: spacing.lg, backgroundColor: colors.forestDark, gap: 12 },
  brand: { marginBottom: 16, color: colors.paper, fontSize: 20, fontWeight: '800' },
  ampersand: { color: '#dfa88b' },
  heroEyebrow: { color: '#d8e3d3', fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  heroTitle: { maxWidth: 350, color: colors.paper, fontSize: 32, fontWeight: '700', lineHeight: 38 },
  heroCopy: { maxWidth: 380, marginBottom: 5, color: '#d0dace', fontSize: 14, lineHeight: 21 },
  form: { gap: 17, padding: spacing.lg },
  link: { color: colors.forest, fontSize: 13, fontWeight: '700' },
  switchRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7, marginTop: 5 },
  switchText: { color: colors.muted, fontSize: 13 },
  terms: { color: colors.muted, fontSize: 11, lineHeight: 16, textAlign: 'center' },
  recoveryLink: { alignSelf: 'center', color: colors.muted, fontSize: 12, textDecorationLine: 'underline' },
})
