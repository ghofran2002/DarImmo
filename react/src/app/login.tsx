import { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ThemeColors, useTheme, useThemeStyles } from '../theme-context';
import { login } from '../api';
import { setProfile } from '../profile';
import { I18nAlert as Alert, I18nText as Text, I18nTextInput as TextInput } from '../i18n';

export default function Login() {
  const { colors: C } = useTheme();
  const s = useThemeStyles(createStyles);
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Champs manquants', 'Saisissez votre email et votre mot de passe.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await login(email, password);
      setProfile({
        name: result.user.name,
        email: result.user.email,
        phone: result.user.phone || '',
        avatar: result.user.avatar ?? null,
      });
      router.replace(result.role === 'admin' ? '/admin' as never : '/home' as never);
    } catch (error) {
      Alert.alert('Connexion impossible', error instanceof Error ? error.message : 'Une erreur est survenue.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <LinearGradient colors={[C.blue, C.teal]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.header}>
        <View style={s.logo}>
          <Text style={{ fontSize: 32, color: '#fff' }}>⌂</Text>
        </View>
        <Text style={s.brand}>DarImmo</Text>
        <Text style={s.pitch}>
          Achetez, louez et publiez vos biens immobiliers en toute simplicité.
        </Text>
      </LinearGradient>

      <View style={s.card}>
        <Text style={s.cardTitle}>Connexion client</Text>

        <Text style={s.label}>Email</Text>
        <TextInput
          style={s.input}
          placeholder="nom@exemple.com"
          placeholderTextColor={C.muted}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={[s.label, { marginTop: 14 }]}>Mot de passe</Text>
        <TextInput
          style={s.input}
          placeholder="••••••••"
          placeholderTextColor={C.muted}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity style={{ alignSelf: 'flex-end', marginTop: 12 }} onPress={() => router.push('/mot-de-passe-oublie' as never)}>
          <Text style={s.forgot}>Mot de passe oublié ?</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.primary} onPress={submit} disabled={submitting}>
          <Text style={s.primaryText}>{submitting ? 'Connexion...' : 'Se connecter'}</Text>
        </TouchableOpacity>

      </View>

      <Text style={s.foot}>
        Pas encore de compte ?{' '}
        <Text style={s.footLink} onPress={() => router.push('/signup' as never)}>Créer un compte</Text>
      </Text>
      <Text style={[s.foot, { marginTop: 8 }]}>
        Administrateur ? <Text style={s.footLink} onPress={() => router.push('/admin-login' as never)}>Espace admin</Text>
      </Text>
    </ScrollView>
  );
}

const createStyles = (C: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 70, paddingHorizontal: 24, paddingBottom: 90, borderBottomLeftRadius: 40, borderBottomRightRadius: 40 },
  logo: { width: 56, height: 56, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  brand: { fontFamily: 'Poppins_700Bold', fontSize: 32, color: '#fff', marginTop: 16 },
  pitch: { fontFamily: 'Inter_400Regular', fontSize: 15, color: 'rgba(255,255,255,0.9)', marginTop: 8, lineHeight: 22 },
  card: {
    backgroundColor: C.surface, borderRadius: 28, padding: 24, marginHorizontal: 16, marginTop: -56,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 4,
  },
  cardTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 22, color: C.text, marginBottom: 16 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: C.text, marginBottom: 6 },
  input: {
    height: 52, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg,
    paddingHorizontal: 14, fontFamily: 'Inter_400Regular', fontSize: 15, color: C.text,
  },
  forgot: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: C.blue },
  primary: { height: 52, borderRadius: 14, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  primaryText: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: '#fff' },
  foot: { textAlign: 'center', marginTop: 20, fontFamily: 'Inter_400Regular', color: C.muted, fontSize: 14 },
  footLink: { fontFamily: 'Inter_600SemiBold', color: C.blue },
});


