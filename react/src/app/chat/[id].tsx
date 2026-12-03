
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
    FlatList,
    KeyboardAvoidingView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChatMessage, getMessages, sendMessage as sendChatMessage } from '../../api';
import { ThemeColors, useTheme, useThemeStyles } from '../../theme-context';
import { useUnreadMessages } from '../../unread-messages-context';
import { I18nAlert as Alert, I18nText as Text, I18nTextInput as TextInput } from '../../i18n';
import { backOrNavigate } from '../../navigation';

export default function Chat() {
  const router = useRouter();
  const { colors: C } = useTheme();
  const { refreshUnreadCount } = useUnreadMessages();
  const s = useThemeStyles(createStyles);
  const { id, name, propertyId } = useLocalSearchParams<{ id: string; name?: string; propertyId?: string }>();
  const userId = String(id);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const contactName = name || 'Conversation';
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getMessages(userId)
        .then((items) => {
          if (active) {
            setMessages(items);
            void refreshUnreadCount();
          }
        })
        .catch((error) => {
          if (active) {
            Alert.alert('Conversation indisponible', error instanceof Error ? error.message : 'Une erreur est survenue.');
          }
        });
      return () => {
        active = false;
      };
    }, [refreshUnreadCount, userId])
  );

  const send = async () => {
    const t = text.trim();
    if (!t || sending) return;
    setSending(true);
    try {
      await sendChatMessage(userId, t, propertyId);
      setText('');
    } catch (error) {
      Alert.alert('Message non envoyé', error instanceof Error ? error.message : 'Une erreur est survenue.');
      return;
    } finally {
      setSending(false);
    }

    try {
      setMessages(await getMessages(userId));
      await refreshUnreadCount();
    } catch (error) {
      Alert.alert(
        'Conversation non actualisée',
        error instanceof Error ? `Votre message a été envoyé, mais ${error.message}` : 'Votre message a été envoyé, mais la conversation ne peut pas être actualisée.',
      );
    }
  };

  return (
    <SafeAreaView style={s.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <View style={s.header}>
          <TouchableOpacity style={s.back} onPress={() => backOrNavigate(router, () => router.replace('/(tabs)/messages' as never))}>
            <Text style={s.backText}>‹</Text>
          </TouchableOpacity>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{contactName.split(/\s+/).map((part) => part[0] ?? '').join('').slice(0, 2).toUpperCase()}</Text>
          </View>
          <View>
            <Text style={s.name}>{contactName}</Text>
          </View>
        </View>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListHeaderComponent={<Text style={s.day}>Aujourd’hui</Text>}
          ListEmptyComponent={<Text style={s.empty}>Envoyez le premier message</Text>}
          renderItem={({ item }) => (
            <View style={[s.bubble, item.from === 'me' ? s.me : s.them]}>
              <Text style={[s.msg, item.from === 'me' && { color: '#fff' }]}>{item.text}</Text>
            </View>
          )}
        />

        <View style={s.inputRow}>
          <TextInput
            style={s.input}
            value={text}
            onChangeText={setText}
            placeholder="Écrire un message"
            placeholderTextColor={C.muted}
            onSubmitEditing={() => void send()}
            returnKeyType="send"
            editable={!sending}
          />
          <TouchableOpacity style={s.send} onPress={() => void send()} disabled={sending}>
            <Text style={s.sendText}>➤</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (C: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border },
  back: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 30, color: C.text, marginTop: -4 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: 'Poppins_600SemiBold', color: '#fff' },
  name: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: C.text },
  day: { textAlign: 'center', fontFamily: 'Inter_400Regular', fontSize: 12, color: C.muted, marginBottom: 6 },
  empty: { textAlign: 'center', fontFamily: 'Inter_400Regular', color: C.muted, paddingVertical: 30 },
  bubble: { maxWidth: '78%', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 20 },
  them: { alignSelf: 'flex-start', backgroundColor: C.surface, borderBottomLeftRadius: 6 },
  me: { alignSelf: 'flex-end', backgroundColor: C.blue, borderBottomRightRadius: 6 },
  msg: { fontFamily: 'Inter_400Regular', fontSize: 15, color: C.text, lineHeight: 21 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.border },
  input: { flex: 1, height: 48, borderRadius: 24, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg, paddingHorizontal: 18, fontFamily: 'Inter_400Regular', fontSize: 15, color: C.text },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  sendText: { color: '#fff', fontSize: 18 },
});