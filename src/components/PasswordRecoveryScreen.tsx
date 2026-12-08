import { router } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AppButton, commonStyles, InlineMessage, ScreenTitle, TextField } from '@/components/ui'
import { useApp } from '@/lib/app-context'
import { getErrorMessage } from '@/lib/errors'
import { colors, spacing } from '@/lib/theme'
import { requireSupabase } from '@/lib/supabase'

export default function PasswordRecoveryScreen() {
  const { clearRecoveryRequest } = useApp()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (password.length < 8) {
      setError('Use a password with at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Those passwords do not match.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { error: updateError } = await requireSupabase().auth.updateUser({ password })
      if (updateError) throw updateError
      clearRecoveryRequest()
      router.replace('/(tabs)')
    } catch (caught) {
      setError(getErrorMessage(caught, 'Could not update your password.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={commonStyles.safe}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text onPress={() => router.back()} style={styles.back}>‹  Back</Text>
        <ScreenTitle eyebrow="ACCOUNT RECOVERY" title="Choose a new password." subtitle="Use at least eight characters." />
        <TextField autoComplete="new-password" label="New password" onChangeText={setPassword} secureTextEntry value={password} />
        <TextField autoComplete="new-password" label="Confirm password" onChangeText={setConfirmPassword} secureTextEntry value={confirmPassword} />
        <InlineMessage message={error} />
        <AppButton loading={busy} onPress={() => void submit()} title="Save password" />
      </ScrollView>
    </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md, backgroundColor: colors.canvas },
  back: { color: colors.forest, fontSize: 15, fontWeight: '700' },
})
