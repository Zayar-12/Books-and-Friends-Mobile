import type { ReactNode } from 'react'
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors, spacing } from '@/lib/theme'

export function ScreenTitle({ eyebrow, title, subtitle }: {
  eyebrow?: string
  title: string
  subtitle?: string
}) {
  return (
    <View style={styles.titleBlock}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.screenTitle}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  )
}

export function AppButton({ title, onPress, variant = 'primary', loading, disabled }: {
  title: string
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger'
  loading?: boolean
  disabled?: boolean
}) {
  const textStyle = variant === 'primary' ? styles.buttonTextPrimary
    : variant === 'danger' ? styles.buttonTextDanger : styles.buttonTextSecondary
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'quiet' && styles.buttonQuiet,
        variant === 'danger' && styles.buttonDanger,
        (disabled || loading) && styles.buttonDisabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? <ActivityIndicator color={variant === 'primary' ? colors.paper : colors.forest} /> : <Text style={textStyle}>{title}</Text>}
    </Pressable>
  )
}

export function TextField({ label, error, style, ...props }: TextInputProps & {
  label: string
  error?: string
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor="#a1a99e"
        style={[styles.input, props.multiline && styles.multiline, style]}
        {...props}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>
}

export function Avatar({ name, uri, size = 40 }: { name: string; uri: string | null; size?: number }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || 'R'
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {uri
        ? <Image accessibilityLabel={`${name}'s avatar`} source={{ uri }} style={styles.avatarImage} />
        : <Text style={[styles.avatarInitials, { fontSize: Math.max(10, size * 0.32) }]}>{initials}</Text>}
    </View>
  )
}

export function ProgressBar({ value, total }: { value: number; total: number }) {
  const percent = total > 0 ? Math.max(0, Math.min(100, Math.round((value / total) * 100))) : 0
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${percent}%` }]} />
    </View>
  )
}

export function InlineMessage({ message, kind = 'error' }: { message: string; kind?: 'error' | 'success' }) {
  if (!message) return null
  return (
    <View style={[styles.message, kind === 'success' && styles.messageSuccess]}>
      <Text style={[styles.messageText, kind === 'success' && styles.messageTextSuccess]}>{message}</Text>
    </View>
  )
}

export function LoadingScreen({ message = 'Opening your reading corner…' }: { message?: string }) {
  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.loading}>
        <ActivityIndicator color={colors.forest} size="large" />
        <Text style={styles.subtitle}>{message}</Text>
      </View>
    </SafeAreaView>
  )
}

export const commonStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  page: { flexGrow: 1, padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  sectionHeading: { color: colors.ink, fontSize: 19, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  label: { color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
})

const styles = StyleSheet.create({
  titleBlock: { gap: 7, marginBottom: 4 },
  eyebrow: { color: colors.forest, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  screenTitle: { color: colors.ink, fontSize: 27, fontWeight: '700', letterSpacing: -0.5 },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  button: {
    minHeight: 45,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  buttonPrimary: { backgroundColor: colors.forest },
  buttonSecondary: { backgroundColor: colors.sage, borderWidth: 1, borderColor: '#dce6d6' },
  buttonQuiet: { backgroundColor: 'transparent' },
  buttonDanger: { backgroundColor: colors.errorSurface },
  buttonDisabled: { opacity: 0.55 },
  buttonTextPrimary: { color: colors.paper, fontSize: 14, fontWeight: '700' },
  buttonTextSecondary: { color: colors.forestDark, fontSize: 14, fontWeight: '700' },
  buttonTextDanger: { color: colors.error, fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.78 },
  field: { gap: 7 },
  fieldLabel: { color: '#5c695e', fontSize: 12, fontWeight: '700' },
  input: {
    minHeight: 46,
    paddingHorizontal: 13,
    paddingVertical: 11,
    color: colors.ink,
    backgroundColor: colors.paper,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 11,
    fontSize: 14,
  },
  multiline: { minHeight: 92, textAlignVertical: 'top' },
  fieldError: { color: colors.error, fontSize: 12 },
  card: {
    padding: 15,
    backgroundColor: colors.paper,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 16,
    gap: 12,
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#eee9d9',
    borderWidth: 1,
    borderColor: '#e6dfce',
  },
  avatarImage: { width: '100%', height: '100%' },
  avatarInitials: { color: '#5b654d', fontWeight: '800' },
  progressTrack: { height: 7, overflow: 'hidden', backgroundColor: '#e8ede4', borderRadius: 8 },
  progressFill: { height: '100%', backgroundColor: colors.forest, borderRadius: 8 },
  message: { padding: 12, backgroundColor: colors.errorSurface, borderRadius: 10 },
  messageSuccess: { backgroundColor: '#edf5e9' },
  messageText: { color: colors.error, fontSize: 12, lineHeight: 18 },
  messageTextSuccess: { color: colors.success },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: spacing.xl },
  safeArea: { flex: 1, backgroundColor: colors.canvas },
})
