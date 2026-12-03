import { useState } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { forgotPassword, resetPassword } from '../api';
import { ThemeColors, useTheme, useThemeStyles } from '../theme-context';
import { I18nAlert as Alert, I18nText as Text, I18nTextInput as TextInput } from '../i18n';
import { backOrNavigate } from '../navigation';

export default function MotDePasseOublie() {
  const { colors: C } = useTheme();
  const s = useThemeStyles(createStyles);
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const send = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      Alert.alert('Email invalide', 'Veuillez saisir un email valide.');
      return;
    }
    setLoading(true);
    try {
      await forgotPassword(email);
      setCodeSent(true);
      Alert.alert('Code envoyé', 'Si un compte existe, un code arrive par email.');
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  };

  const reset = async () => {
    if (!/^\d{6}$/.test(code)) {
      Alert.alert('Code invalide', 'Entrez le code à 6 chiffres.');
      return;
    }
    if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password)
    ) {
      Alert.alert('Mot de passe invalide', 'Utilisez au moins 8 caractères, une majuscule, une minuscule et un chiffre.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Erreur', 'Les mots de passe ne correspondent pas.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email, code, password);
      Alert.alert('Mot de passe modifié', 'Vous pouvez maintenant vous connecter.', [
        { text: 'OK', onPress: () => router.replace('/login') },
      ]);
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.top}>
        <TouchableOpacity style={s.back} onPress={() => backOrNavigate(router, () => router.replace('/login' as never))}>
          <Text style={s.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={s.heading}>Mot de passe oublié</Text>
      </View>

      <View style={{ padding: 20 }}>
        <Text style={s.info}>
          Saisissez l’email de votre compte. Nous vous enverrons un code pour choisir un nouveau mot de passe.
        </Text>
        <Text style={s.label}>Email</Text>
        <TextInput
          style={s.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="nom@exemple.com"
          placeholderTextColor={C.muted}
          editable={!codeSent}
        />
        {codeSent && (
          <>
            <Text style={[s.label, { marginTop: 14 }]}>Code à 6 chiffres</Text>
            <TextInput
              style={s.input}
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="123456"
              placeholderTextColor={C.muted}
            />
            <Text style={[s.label, { marginTop: 14 }]}>Nouveau mot de passe</Text>
            <TextInput
              style={s.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="8 caractères, majuscule, minuscule et chiffre"
              placeholderTextColor={C.muted}
            />
            <Text style={[s.label, { marginTop: 14 }]}>Confirmer le mot de passe</Text>
            <TextInput
              style={s.input}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              placeholderTextColor={C.muted}
            />
          </>
        )}
        <TouchableOpacity
          style={[s.primary, loading && { opacity: 0.6 }]}
          onPress={loading ? undefined : (codeSent ? reset : send)}
        >
          <Text style={s.primaryText}>
            {loading ? 'Veuillez patienter...' : (codeSent ? 'Changer le mot de passe' : 'Envoyer le code')}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (C: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 28, color: C.text, marginTop: -4 },
  heading: { fontFamily: 'Poppins_600SemiBold', fontSize: 20, color: C.text },
  info: { fontFamily: 'Inter_400Regular', fontSize: 14, color: C.muted, lineHeight: 21, marginTop: 8, marginBottom: 20 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: C.text, marginBottom: 6 },
  input: {
    height: 52, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface,
    paddingHorizontal: 14, fontFamily: 'Inter_400Regular', fontSize: 15, color: C.text,
  },
  primary: { height: 52, borderRadius: 14, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  primaryText: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: '#fff' },
});
