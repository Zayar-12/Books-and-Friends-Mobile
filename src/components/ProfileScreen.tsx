import * as ImagePicker from 'expo-image-picker'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Alert, Image, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AppButton, Avatar, Card, commonStyles, InlineMessage, ScreenTitle, TextField } from '@/components/ui'
import { useApp } from '@/lib/app-context'
import { updateProfile, type AvatarAsset } from '@/lib/data'
import { getErrorMessage } from '@/lib/errors'
import { colors, spacing } from '@/lib/theme'

function inferMimeType(asset: ImagePicker.ImagePickerAsset) {
  if (asset.mimeType) return asset.mimeType
  const name = `${asset.fileName ?? ''} ${asset.uri}`.toLowerCase()
  if (name.includes('.png')) return 'image/png'
  if (name.includes('.webp')) return 'image/webp'
  if (name.includes('.jpg') || name.includes('.jpeg')) return 'image/jpeg'
  return null
}

export default function ProfileScreen() {
  const { user, profile, refreshProfile, signOut } = useApp()
  const [displayName, setDisplayName] = useState(profile.displayName)
  const [avatar, setAvatar] = useState<AvatarAsset | null>(null)
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const avatarUri = avatar?.uri ?? (removeAvatar ? null : profile.avatarUrl)

  useEffect(() => {
    setDisplayName(profile.displayName)
  }, [profile.displayName])

  async function chooseAvatar() {
    setError('')
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!permission.granted) {
        setError('Allow photo library access to choose an avatar.')
        return
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      })
      if (result.canceled) return
      const image = result.assets[0]
      if (!image) return
      if (image.fileSize !== undefined && image.fileSize > 2 * 1024 * 1024) {
        setError('Choose an image smaller than 2 MB.')
        return
      }
      setAvatar({ uri: image.uri, mimeType: inferMimeType(image), fileName: image.fileName ?? null })
      setRemoveAvatar(false)
    } catch (caught) {
      setError(getErrorMessage(caught, 'Could not open your photo library.'))
    }
  }

  async function save() {
    if (!user) return
    if (!displayName.trim() || displayName.trim().length > 60) {
      setError('Display name must be between 1 and 60 characters.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await updateProfile({
        userId: user.id,
        displayName,
        avatar,
        currentAvatarUrl: profile.avatarUrl,
        removeAvatar,
      })
      await refreshProfile()
      setAvatar(null)
      setRemoveAvatar(false)
      if (result.warning) Alert.alert('Profile saved', result.warning)
      else Alert.alert('Profile saved', 'Your reader profile has been updated.')
    } catch (caught) {
      const message = getErrorMessage(caught, 'Could not update your profile.')
      setError(message.includes('Cannot coerce the result to a single JSON object')
        ? 'Your account is missing its profile row. Run the existing-profile backfill migration in Supabase, then try again.'
        : message)
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    setBusy(true)
    setError('')
    try {
      await signOut()
      router.replace('/auth')
    } catch (caught) {
      setError(getErrorMessage(caught, 'Could not sign out.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <SafeAreaView edges={['top']} style={commonStyles.safe}>
    <ScrollView contentContainerStyle={styles.content}>
      <ScreenTitle eyebrow="YOUR READER PROFILE" title="A name for your shelf." subtitle="Your display name and avatar are visible to other members." />
      <Card style={styles.profileCard}>
        <View style={styles.avatarRow}>
          {avatarUri
            ? <Image accessibilityLabel="Avatar preview" source={{ uri: avatarUri }} style={styles.avatarPreview} />
            : <Avatar name={displayName} uri={null} size={76} />}
          <View style={styles.avatarActions}>
            <AppButton onPress={() => void chooseAvatar()} title={avatar ? 'Choose another image' : 'Upload an avatar'} variant="secondary" />
            {avatar ? <Text onPress={() => setAvatar(null)} style={styles.link}>Discard selection</Text> : null}
            {!avatar && profile.avatarUrl && !removeAvatar ? (
              <Text onPress={() => setRemoveAvatar(true)} style={styles.remove}>Remove avatar</Text>
            ) : null}
            {removeAvatar ? <Text onPress={() => setRemoveAvatar(false)} style={styles.link}>Undo remove</Text> : null}
            <Text style={styles.hint}>JPEG, PNG, or WebP · up to 2 MB</Text>
          </View>
        </View>
        <TextField autoCapitalize="words" label="Display name" maxLength={60} onChangeText={setDisplayName} value={displayName} />
        <View style={styles.account}>
          <Text style={styles.label}>ACCOUNT EMAIL</Text>
          <Text style={styles.email}>{user?.email ?? ''}</Text>
          <Text style={styles.hint}>Your email address stays private.</Text>
        </View>
      </Card>
      <InlineMessage message={error} />
      <AppButton loading={busy} onPress={() => void save()} title="Save profile" />
      <AppButton disabled={busy} onPress={() => void logout()} title="Sign out" variant="quiet" />
    </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md, backgroundColor: colors.canvas },
  profileCard: { gap: 20 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  avatarPreview: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#eee9d9' },
  avatarActions: { flex: 1, alignItems: 'flex-start', gap: 8 },
  hint: { color: colors.muted, fontSize: 11 },
  link: { color: colors.forest, fontSize: 12, fontWeight: '700' },
  remove: { color: colors.error, fontSize: 12, fontWeight: '700' },
  account: { paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.line, gap: 6 },
  label: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  email: { color: colors.ink, fontSize: 14 },
})
