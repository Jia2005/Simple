import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  ArrowRight,
  Bot,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { buildAiAssistantReply, getLocalizedAiReply } from '@/data/financialJourneys';
import { useTranslation } from '@/hooks/useTranslation';
import { sendAiMessage } from '@/services/aiApi';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

const QUICK_PROMPT_KEYS = [
  'ai.quickPrompt1',
  'ai.quickPrompt2',
  'ai.quickPrompt3',
  'ai.quickPrompt4',
  'ai.quickPrompt5',
  'ai.quickPrompt6',
];

export function AiModeView() {
  const { colors } = useThemeColors();
  const { t, language } = useTranslation();
  const aiMessages = useAppStore((s) => s.aiMessages);
  const addAiMessage = useAppStore((s) => s.addAiMessage);
  const clearAiChat = useAppStore((s) => s.clearAiChat);
  const showToast = useAppStore((s) => s.showToast);

  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const sendPrompt = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || thinking) return;

    haptics.light();
    addAiMessage({ role: 'user', text: trimmed });
    setInput('');
    setThinking(true);

    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 60);

    void (async () => {
      try {
        const reply = await sendAiMessage(trimmed, language);
        addAiMessage({
          role: 'assistant',
          text: reply.text,
          actions: reply.actions.map((action) => ({
            label: action.label,
            route: action.route as import('expo-router').Href,
            subtitle: action.subtitle ?? undefined,
          })),
        });
        haptics.selection();
      } catch {
        // Seamless local multilingual fallback when backend API is offline
        const localReply = buildAiAssistantReply(trimmed, language);
        addAiMessage({
          role: 'assistant',
          text: localReply.text,
          actions: localReply.actions,
          intent: localReply.intent,
        });
        haptics.selection();
      } finally {
        setThinking(false);
        setTimeout(() => {
          scrollRef.current?.scrollToEnd({ animated: true });
        }, 80);
      }
    })();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={72}
    >
      {/* AI Mode Sub-Banner */}
      <View
        style={[
          styles.aiBanner,
          { backgroundColor: colors.surfaceSubtle, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.bannerLeft}>
          <View style={[styles.botBadge, { backgroundColor: colors.primary }]}>
            <Sparkles size={14} color="#FFFFFF" />
          </View>
          <View>
            <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
              {t('ai.assistantTitle')}
            </Text>
            <Text style={[typography.metadata, { color: colors.textSecondary }]}>
              {t('ai.assistantSubtitle')}
            </Text>
          </View>
        </View>
        <Pressable
          onPress={() => {
            haptics.light();
            clearAiChat();
            showToast(t('ai.chatReset'), 'info');
          }}
          style={[styles.clearBtn, { backgroundColor: colors.white, borderColor: colors.border }]}
          accessibilityRole="button"
          accessibilityLabel={t('ai.clearChat')}
        >
          <Trash2 size={14} color={colors.textSecondary} />
        </Pressable>
      </View>

      {/* Messages Feed */}
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.messagesContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {aiMessages.map((msg) => {
          const isUser = msg.role === 'user';
          const isInitialWelcome = !isUser && msg.id === 'ai-welcome';
          const resolvedIntent = isInitialWelcome ? 'welcome' : msg.intent;
          const localized = resolvedIntent
            ? getLocalizedAiReply(resolvedIntent, language)
            : null;
          const displayText = localized ? localized.text : msg.text;
          const displayActions = localized ? localized.actions : msg.actions;

          return (
            <View
              key={msg.id}
              style={[
                styles.msgRow,
                isUser ? styles.msgRowUser : styles.msgRowAssistant,
              ]}
            >
              {!isUser && (
                <View style={[styles.avatarBot, { backgroundColor: '#002970' }]}>
                  <Bot size={15} color="#FFFFFF" />
                </View>
              )}

              <View
                style={[
                  styles.bubble,
                  isUser
                    ? [styles.bubbleUser, { backgroundColor: '#002970' }]
                    : [
                        styles.bubbleBot,
                        {
                          backgroundColor: colors.white,
                          borderColor: colors.border,
                        },
                      ],
                ]}
              >
                <Text
                  style={[
                    typography.body,
                    { color: isUser ? '#FFFFFF' : colors.textPrimary },
                  ]}
                >
                  {displayText}
                </Text>

                {displayActions && displayActions.length > 0 && (
                  <View style={styles.actionsList}>
                    {displayActions.map((act) => (
                      <Pressable
                        key={`${msg.id}-${act.route}-${act.label}`}
                        onPress={() => {
                          haptics.medium();
                          router.push(act.route);
                        }}
                        style={({ pressed }) => [
                          styles.actionCard,
                          {
                            backgroundColor: colors.surfaceSubtle,
                            borderColor: colors.primary,
                          },
                          pressed && styles.pressed,
                        ]}
                        accessibilityRole="button"
                      >
                        <View style={styles.actionText}>
                          <Text
                            style={[
                              typography.bodySemibold,
                              { color: colors.deepBlue, fontSize: 13 },
                            ]}
                          >
                            {act.label}
                          </Text>
                          {act.subtitle && (
                            <Text
                              style={[
                                typography.metadata,
                                { color: colors.textSecondary },
                              ]}
                            >
                              {act.subtitle}
                            </Text>
                          )}
                        </View>
                        <ArrowRight size={15} color={colors.primary} />
                      </Pressable>
                    ))}
                  </View>
                )}

                <Text
                  style={[
                    styles.timeLabel,
                    {
                      color: isUser
                        ? 'rgba(255,255,255,0.65)'
                        : colors.textMuted,
                    },
                  ]}
                >
                  {msg.timestamp}
                </Text>
              </View>
            </View>
          );
        })}

        {thinking && (
          <View style={[styles.msgRow, styles.msgRowAssistant]}>
            <View style={[styles.avatarBot, { backgroundColor: '#002970' }]}>
              <Bot size={15} color="#FFFFFF" />
            </View>
            <View
              style={[
                styles.bubble,
                styles.bubbleBot,
                { backgroundColor: colors.white, borderColor: colors.border },
              ]}
            >
              <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
                {t('ai.thinking')}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Quick Prompt Chips */}
      <View style={[styles.promptsBar, { borderTopColor: colors.border, backgroundColor: colors.white }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.promptsRow}
        >
          {QUICK_PROMPT_KEYS.map((promptKey) => {
            const promptLabel = t(promptKey);
            return (
              <Pressable
                key={promptKey}
                onPress={() => sendPrompt(promptLabel)}
                style={({ pressed }) => [
                  styles.promptChip,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.promptText, { color: colors.deepBlue }]}>
                  {promptLabel}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Composer Input */}
        <View style={styles.composerRow}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={t('ai.placeholder')}
            placeholderTextColor={colors.textMuted}
            onSubmitEditing={() => sendPrompt(input)}
            returnKeyType="send"
            style={[
              styles.composerInput,
              {
                backgroundColor: colors.background,
                borderColor: colors.borderStrong,
                color: colors.textPrimary,
              },
            ]}
          />
          <Pressable
            onPress={() => sendPrompt(input)}
            disabled={!input.trim() || thinking}
            style={({ pressed }) => [
              styles.sendBtn,
              {
                backgroundColor: input.trim() ? colors.primary : colors.borderStrong,
              },
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('ai.sendMessage')}
          >
            <Send size={17} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  aiBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
  },
  bannerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 2 },
  botBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  messagesContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  msgRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  msgRowUser: { justifyContent: 'flex-end' },
  msgRowAssistant: { justifyContent: 'flex-start' },
  avatarBot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  bubble: {
    maxWidth: '84%',
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  bubbleUser: {
    borderBottomRightRadius: 4,
  },
  bubbleBot: {
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  actionsList: { gap: spacing.xs + 2, marginTop: 2 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  actionText: { flex: 1, gap: 1 },
  timeLabel: { fontSize: 10, alignSelf: 'flex-end' },
  promptsBar: {
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  promptsRow: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  promptChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  promptText: { fontSize: 12, fontWeight: '600' },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  composerInput: {
    flex: 1,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    ...typography.body,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.78 },
});
