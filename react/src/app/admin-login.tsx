import { useState } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ThemeColors, useTheme, useThemeStyles } from '../theme-context';
import { login, logout } from '../api';
import { I18nAlert as Alert, I18nText as Text, I18nTextInput as TextInput } from '../i18n';

export default function AdminLogin() {
  const { colors: C } = useTheme();
  const s = useThemeStyles(createStyles);
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Champs manquants', 'Saisissez votre email professionnel et votre mot de passe.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await login(email, password);
      if (result.role !== 'admin') {
        await logout();
        Alert.alert('Accès refusé', 'Ce compte n’est pas administrateur.');
        return;
      }
      router.replace('/admin' as never);
    } catch (error) {
      Alert.alert('Connexion impossible', error instanceof Error ? error.message : 'Une erreur est survenue.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.shield}>
        <Text style={{ fontSize: 28, color: C.teal }}>⛨</Text>
      </View>
      <Text style={s.title}>Espace administrateur</Text>
      <Text style={s.sub}>Accès réservé à l’équipe DarImmo : modération des annonces et gestion des utilisateurs.</Text>

      <View style={s.card}>
        <Text style={s.label}>Email professionnel</Text>
        <TextInput
          style={s.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="admin@darimmo.tn"
          placeholderTextColor="#5B6B85"
        />

        <Text style={[s.label, { marginTop: 14 }]}>Mot de passe</Text>
        <TextInput
          style={s.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="••••••••"
          placeholderTextColor="#5B6B85"
        />

        <TouchableOpacity style={s.primary} onPress={submit} disabled={submitting}>
          <Text style={s.primaryText}>{submitting ? 'Connexion...' : 'Accéder au tableau de bord'}</Text>
        </TouchableOpacity>
      </View>

      <Text style={s.foot}>
        Vous êtes un client ?{' '}
        <Text style={s.footLink} onPress={() => router.replace('/login' as never)}>Connexion client</Text>
      </Text>
    </SafeAreaView>
  );
}

const createStyles = (C: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg, paddingHorizontal: 20, paddingTop: 40 },
  shield: { width: 56, height: 56, borderRadius: 16, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 28, color: C.text, marginTop: 18 },
  sub: { fontFamily: 'Inter_400Regular', fontSize: 14, color: C.muted, marginTop: 8, lineHeight: 21 },
  card: { backgroundColor: C.surface, borderRadius: 24, borderWidth: 1, borderColor: C.border, padding: 20, marginTop: 28 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: C.text, marginBottom: 6 },
  input: { height: 52, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.surfaceAlt, paddingHorizontal: 14, fontFamily: 'Inter_400Regular', fontSize: 15, color: C.text },
  primary: { height: 52, borderRadius: 14, backgroundColor: C.teal, alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  primaryText: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: C.bg },
  foot: { textAlign: 'center', marginTop: 24, fontFamily: 'Inter_400Regular', color: C.muted, fontSize: 14 },
  footLink: { fontFamily: 'Inter_600SemiBold', color: C.teal },
});
