import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowUpRight, SearchX, Smartphone } from 'lucide-react-native';
import {
  AppHeader,
  Avatar,
  Card,
  EmptyState,
  ScreenContainer,
  SearchBar,
  SectionHeader,
  TransactionRow,
} from '@/components';
import { QUICK_CONTACTS } from '@/data/mockData';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import type { QuickContact } from '@/types';
import { haptics } from '@/utils/haptics';

export default function ContactsPaymentScreen() {
  const [query, setQuery] = useState('');
  const transactions = useAppStore((s) => s.transactions);

  const normalized = query.trim().toLowerCase();
  const digitsOnly = query.replace(/\D/g, '');
  const isNewMobile = digitsOnly.length === 10;

  const filteredContacts = useMemo(() => {
    if (!normalized) return QUICK_CONTACTS;
    return QUICK_CONTACTS.filter(
      (c) =>
        c.name.toLowerCase().includes(normalized) ||
        c.phone.replace(/\s/g, '').includes(normalized.replace(/\s/g, '')) ||
        c.upiId.toLowerCase().includes(normalized)
    );
  }, [normalized]);

  const recentPayments = useMemo(
    () => transactions.filter((t) => t.category === 'upi').slice(0, 3),
    [transactions]
  );

  const openSendScreen = (contact: QuickContact) => {
    haptics.light();
    router.push({
      pathname: '/payments/send',
      params: {
        name: contact.name,
        phone: contact.phone,
        upiId: contact.upiId,
        initials: contact.initials,
        color: contact.color,
      },
    });
  };

  return (
    <ScreenContainer
      edges={['top', 'left', 'right', 'bottom']}
      backgroundColor={colors.white}
      keyboardAvoiding
    >
      <AppHeader
        title="To Mobile / Contact"
        subtitle="Pay any UPI app via mobile number"
        showBack
      />

      <View style={styles.searchWrap}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Enter mobile number, name, or UPI ID"
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {isNewMobile && (
          <Card
            variant="tinted"
            padding="md"
            style={styles.sectionCard}
            onPress={() =>
              openSendScreen({
                id: `mob-${digitsOnly}`,
                name: `+91 ${digitsOnly.slice(0, 5)} ${digitsOnly.slice(5)}`,
                phone: `+91 ${digitsOnly.slice(0, 5)} ${digitsOnly.slice(5)}`,
                upiId: `${digitsOnly}@ptyes`,
                initials: 'MB',
                color: colors.deepBlue,
              })
            }
          >
            <View style={styles.newMobRow}>
              <View style={styles.newMobIcon}>
                <Smartphone size={20} color={colors.white} />
              </View>
              <View style={styles.flex}>
                <Text style={typography.cardTitle}>
                  Pay +91 {digitsOnly.slice(0, 5)} {digitsOnly.slice(5)}
                </Text>
                <Text style={typography.caption}>
                  Verified UPI ID: {digitsOnly}@ptyes
                </Text>
              </View>
              <ArrowUpRight size={18} color={colors.deepBlue} />
            </View>
          </Card>
        )}

        {!normalized && (
          <Card padding="md" style={styles.sectionCard}>
            <SectionHeader title="Recent Contacts" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recentStrip}
            >
              {QUICK_CONTACTS.slice(0, 5).map((contact) => (
                <Pressable
                  key={contact.id}
                  onPress={() => openSendScreen(contact)}
                  style={({ pressed }) => [
                    styles.recentTile,
                    pressed && styles.pressed,
                  ]}
                >
                  <Avatar
                    initials={contact.initials}
                    size={48}
                    backgroundColor={contact.color}
                  />
                  <Text style={styles.recentName} numberOfLines={1}>
                    {contact.name.split(' ')[0]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </Card>
        )}

        {!normalized && recentPayments.length > 0 && (
          <Card padding="md" style={styles.sectionCard}>
            <SectionHeader
              title="Recent UPI Payments"
              actionLabel="History"
              onActionPress={() => router.push('/history')}
            />
            {recentPayments.map((txn, idx) => (
              <TransactionRow
                key={txn.id}
                transaction={txn}
                showDivider={idx < recentPayments.length - 1}
                onPress={(selected) =>
                  router.push({
                    pathname: '/history/[id]',
                    params: { id: selected.id },
                  })
                }
              />
            ))}
          </Card>
        )}

        <Card padding="md" style={styles.sectionCard}>
          <SectionHeader
            title={
              normalized
                ? `Matching Contacts (${filteredContacts.length})`
                : 'All Contacts'
            }
          />
          {filteredContacts.length === 0 ? (
            <EmptyState
              title="No matching contact"
              description="Enter a valid 10-digit mobile number above to pay any UPI user directly."
              icon={<SearchX size={24} color={colors.primary} />}
              actionLabel="Clear Search"
              onActionPress={() => setQuery('')}
            />
          ) : (
            filteredContacts.map((contact, idx) => (
              <Pressable
                key={contact.id}
                onPress={() => openSendScreen(contact)}
                style={({ pressed }) => [
                  styles.contactRow,
                  idx < filteredContacts.length - 1 && styles.divider,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Pay ${contact.name}`}
              >
                <Avatar
                  initials={contact.initials}
                  size={42}
                  backgroundColor={contact.color}
                />
                <View style={styles.flex}>
                  <Text style={typography.bodySemibold}>{contact.name}</Text>
                  <Text style={typography.caption}>{contact.phone}</Text>
                  {contact.lastPaid && (
                    <Text style={[typography.metadata, { color: colors.primary }]}>
                      {contact.lastPaid}
                    </Text>
                  )}
                </View>
                <View style={styles.payPill}>
                  <Text style={styles.payPillText}>Pay</Text>
                  <ArrowUpRight size={13} color={colors.deepBlue} />
                </View>
              </Pressable>
            ))
          )}
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  sectionCard: { marginBottom: spacing.md },
  newMobRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  newMobIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    backgroundColor: colors.deepBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentStrip: { gap: spacing.lg, paddingVertical: spacing.xs },
  recentTile: { alignItems: 'center', width: 60, gap: 6 },
  recentName: {
    ...typography.metadata,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  flex: { flex: 1, gap: 2 },
  payPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.surfaceTint,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  payPillText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.deepBlue,
  },
  pressed: { opacity: 0.72 },
});
