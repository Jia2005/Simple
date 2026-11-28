import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  BellOff,
  CheckCheck,
  Gift,
  Mail,
  MailOpen,
  Receipt,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  Wallet,
} from 'lucide-react-native';
import {
  ActionButton,
  AppHeader,
  Card,
  EmptyState,
  ScreenContainer,
} from '@/components';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import type { NotificationItem } from '@/types';
import { haptics } from '@/utils/haptics';

type NotifCategory = 'all' | NotificationItem['category'];

const FILTER_TABS: { id: NotifCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'payment', label: 'Payments' },
  { id: 'offers', label: 'Offers' },
  { id: 'recharge', label: 'Recharge' },
  { id: 'bill', label: 'Bills' },
  { id: 'rewards', label: 'Rewards' },
];

export default function NotificationsScreen() {
  const { colors } = useThemeColors();
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const toggleNotificationRead = useAppStore((s) => s.toggleNotificationRead);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);
  const clearNotifications = useAppStore((s) => s.clearNotifications);
  const openDialog = useAppStore((s) => s.openDialog);
  const showToast = useAppStore((s) => s.showToast);

  const [category, setCategory] = useState<NotifCategory>('all');

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filtered = useMemo(() => {
    if (category === 'all') return notifications;
    return notifications.filter((n) => n.category === category);
  }, [notifications, category]);

  const getCategoryMeta = (cat: NotificationItem['category']) => {
    switch (cat) {
      case 'rewards':
        return { icon: Gift, bg: colors.amberTint, color: colors.amber };
      case 'bill':
        return { icon: Receipt, bg: colors.roseTint, color: colors.rose };
      case 'recharge':
        return { icon: Smartphone, bg: colors.indigoTint, color: colors.indigo };
      case 'offers':
        return { icon: Sparkles, bg: colors.emeraldTint, color: colors.emerald };
      default:
        return { icon: Wallet, bg: colors.surfaceTint, color: colors.deepBlue };
    }
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF">
      <AppHeader
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread alerts` : 'All caught up'}
        showBack
        rightAccessory={
          <View style={styles.headerActions}>
            {unreadCount > 0 && (
              <Pressable
                onPress={() => {
                  haptics.light();
                  markAllNotificationsRead();
                  showToast('All marked as read', 'success');
                }}
                style={[styles.actionPill, { backgroundColor: colors.surfaceSubtle }]}
                accessibilityRole="button"
                accessibilityLabel="Mark all as read"
              >
                <CheckCheck size={15} color={colors.deepBlue} />
              </Pressable>
            )}
            {notifications.length > 0 && (
              <Pressable
                onPress={() => {
                  haptics.light();
                  openDialog({
                    title: 'Clear all notifications?',
                    message: 'This removes all demo alerts from your notification feed.',
                    confirmLabel: 'Clear All',
                    destructive: true,
                    onConfirm: () => {
                      clearNotifications();
                      showToast('Notifications cleared', 'info');
                    },
                  });
                }}
                style={[styles.actionPill, { backgroundColor: colors.errorLight }]}
                accessibilityRole="button"
                accessibilityLabel="Clear notifications"
              >
                <Trash2 size={15} color={colors.error} />
              </Pressable>
            )}
          </View>
        }
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          style={styles.filterScroll}
        >
          {FILTER_TABS.map((tab) => (
            <ActionButton
              key={tab.id}
              label={tab.label}
              icon={
                <Tag
                  size={12}
                  color={category === tab.id ? '#FFFFFF' : colors.textSecondary}
                />
              }
              active={category === tab.id}
              onPress={() => setCategory(tab.id)}
            />
          ))}
        </ScrollView>

        {filtered.length === 0 ? (
          <EmptyState
            title="No notifications here"
            description="Payment alerts, bill reminders, recharge reminders, and rewards will appear here."
            icon={<BellOff size={26} color={colors.primary} />}
            actionLabel={category !== 'all' ? 'Show All' : undefined}
            onActionPress={category !== 'all' ? () => setCategory('all') : undefined}
          />
        ) : (
          <View style={styles.list}>
            {filtered.map((item) => {
              const meta = getCategoryMeta(item.category);
              const Icon = meta.icon;
              return (
                <Card
                  key={item.id}
                  padding="md"
                  variant={item.read ? 'default' : 'tinted'}
                  onPress={() => {
                    haptics.light();
                    markNotificationRead(item.id);
                    if (item.route) {
                      router.push(item.route);
                    }
                  }}
                >
                  <View style={styles.row}>
                    <View style={[styles.iconBox, { backgroundColor: meta.bg }]}>
                      <Icon size={20} color={meta.color} />
                    </View>
                    <View style={styles.textCol}>
                      <View style={styles.titleRow}>
                        <Text
                          style={[
                            typography.bodySemibold,
                            styles.title,
                            { color: colors.textPrimary },
                          ]}
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                        {!item.read && (
                          <View
                            style={[
                              styles.unreadDot,
                              { backgroundColor: colors.primary },
                            ]}
                          />
                        )}
                      </View>
                      <Text style={[typography.caption, { color: colors.textSecondary }]}>
                        {item.body}
                      </Text>
                      <View style={styles.bottomRow}>
                        <Text style={[typography.metadata, { color: colors.textMuted }]}>
                          {item.time}
                        </Text>
                        <Pressable
                          onPress={() => {
                            haptics.selection();
                            toggleNotificationRead(item.id);
                          }}
                          hitSlop={8}
                          style={styles.readToggle}
                          accessibilityRole="button"
                        >
                          {item.read ? (
                            <Mail size={12} color={colors.primary} />
                          ) : (
                            <MailOpen size={12} color={colors.textSecondary} />
                          )}
                          <Text style={[styles.readToggleText, { color: colors.primary }]}>
                            {item.read ? 'Mark unread' : 'Mark read'}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  headerActions: { flexDirection: 'row', gap: spacing.xs + 2 },
  actionPill: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterScroll: { marginBottom: spacing.md },
  filterRow: { gap: spacing.sm, paddingRight: spacing.lg },
  list: { gap: spacing.sm + 2 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: { flex: 1, gap: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  readToggle: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  readToggleText: { fontSize: 11, fontWeight: '700' },
});
