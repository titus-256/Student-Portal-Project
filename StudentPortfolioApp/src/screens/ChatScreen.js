import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../api/apiService';

const ChatScreen = ({ route, navigation }) => {
  const { userId, userName } = route.params;
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const flatListRef = useRef(null);

  useEffect(() => {
    navigation.setOptions({ title: userName });
    initChat();
  }, [userId]);

  const initChat = async () => {
    const userData = await AsyncStorage.getItem('user');
    if (userData) {
      const parsed = JSON.parse(userData);
      setCurrentUserId(parsed.id);
    }
    await loadThread();
  };

  const loadThread = async () => {
    try {
      const res = await api.getMessageThread(userId);
      if (Array.isArray(res)) {
        setMessages(res);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to load messages');
    } finally {
      setLoading(false);
    }
    // Auto-scroll after load
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: false }), 200);
  };

  const handleSend = async () => {
    const text = newMessage.trim();
    if (!text) return;

    setSending(true);
    try {
      const res = await api.sendMessage({
        receiver_id: userId,
        message: text,
      });

      if (res.success) {
        setNewMessage('');
        await loadThread();
      } else {
        Alert.alert('Error', res.error || 'Failed to send');
      }
    } catch (e) {
      Alert.alert('Error', e.message || 'Network error');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const renderItem = ({ item, index }) => {
    const isMine = item.sender_id === currentUserId;
    const prev = messages[index - 1];
    const showDate =
      !prev || formatDate(prev.created_at) !== formatDate(item.created_at);

    return (
      <>
        {showDate && (
          <View style={styles.dateDivider}>
            <Text style={styles.dateText}>{formatDate(item.created_at)}</Text>
          </View>
        )}
        <View style={[styles.bubbleRow, isMine ? styles.myRow : styles.theirRow]}>
          <View style={[styles.bubble, isMine ? styles.myBubble : styles.theirBubble]}>
            <Text style={[styles.messageText, isMine ? styles.myText : styles.theirText]}>
              {item.message}
            </Text>
            <Text style={[styles.timeText, isMine ? styles.myTime : styles.theirTime]}>
              {formatTime(item.created_at)}
              {isMine && (
                <Text> {item.is_read == 1 ? '✓✓' : '✓'}</Text>
              )}
            </Text>
          </View>
        </View>
      </>
    );
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderItem}
        keyExtractor={(i) => i.id.toString()}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <Text style={styles.emptyChatIcon}>💬</Text>
            <Text style={styles.emptyChatText}>
              Say hello to {userName}!
            </Text>
          </View>
        }
      />

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          value={newMessage}
          onChangeText={setNewMessage}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!newMessage.trim() || sending) && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!newMessage.trim() || sending}
        >
          {sending ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Icon name="send" size={20} color="#fff" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#e5ddd5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 12, paddingBottom: 20 },
  dateDivider: {
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginVertical: 12,
  },
  dateText: { fontSize: 11, color: '#555', fontWeight: '600' },
  bubbleRow: { marginBottom: 8 },
  myRow: { alignItems: 'flex-end' },
  theirRow: { alignItems: 'flex-start' },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  myBubble: {
    backgroundColor: '#dcf8c6',
    borderTopRightRadius: 4,
  },
  theirBubble: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 4,
  },
  messageText: { fontSize: 15, lineHeight: 20 },
  myText: { color: '#000' },
  theirText: { color: '#000' },
  timeText: { fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
  myTime: { color: '#667781' },
  theirTime: { color: '#667781' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  input: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 100,
    marginRight: 8,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: { backgroundColor: '#bdc3c7' },
  emptyChat: { alignItems: 'center', paddingVertical: 60 },
  emptyChatIcon: { fontSize: 60, marginBottom: 12 },
  emptyChatText: { fontSize: 15, color: '#7f8c8d' },
});

export default ChatScreen;