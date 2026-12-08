import { Link, Stack } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'
import { colors } from '@/lib/theme'

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <View style={styles.container}>
        <Text style={styles.title}>This page isn’t on our shelf.</Text>
        <Link href="/" style={styles.link}>Return to Books & Friends</Link>
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16, backgroundColor: colors.canvas },
  title: { color: colors.ink, fontSize: 21, fontWeight: '700', textAlign: 'center' },
  link: { color: colors.forest, fontSize: 14, fontWeight: '700' },
})
