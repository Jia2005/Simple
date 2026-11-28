import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  ArrowUpRight,
  Clock,
  Gift,
  SearchX,
  Trash2,
  TrendingUp,
} from 'lucide-react-native';
import {
  ActionButton,
  AppHeader,
  Avatar,
  Card,
  EmptyState,
  ScreenContainer,
  SearchBar,
  SectionHeader,
  ServiceIcon,
  TransactionRow,
} from '@/components';
import { ALL_SERVICES } from '@/constants/services';
import { QUICK_CONTACTS, TRENDING_SEARCHES } from '@/data/mockData';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

function fuzzyMatch(haystack: string, query: string): boolean {
  const h = haystack.toLowerCase();
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  return tokens.every((tok) => h.includes(tok));
}

export default function UniversalSearchScreen() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const recentSearches = useAppStore((s) => s.recentSearches);
  const transactions = useAppStore((s) => s.transactions);
  const offers = useAppStore((s) => s.offers);
  const addRecentSearch = useAppStore((s) => s.addRecentSearch);
  const clearRecentSearches = useAppStore((s) => s.clearRecentSearches);
  const showToast = useAppStore((s) => s.showToast);

  const normalized = query.trim();

  const matchedServices = useMemo(() => {
    if (!normalized) return ALL_SERVICES.slice(0, 8);
    return ALL_SERVICES.filter((s) =>
      fuzzyMatch(`${s.label} ${s.subtitle ?? ''} ${s.category}`, normalized)
    );
  }, [normalized]);

  const matchedContacts = useMemo(() => {
    if (!normalized) return QUICK_CONTACTS.slice(0, 5);
    return QUICK_CONTACTS.filter((c) =>
      fuzzyMatch(`${c.name} ${c.phone} ${c.upiId}`, normalized)
    );
  }, [normalized]);

  const matchedTransactions = useMemo(() => {
    if (!normalized) return [];
    return transactions
      .filter((t) =>
        fuzzyMatch(`${t.title} ${t.subtitle} ${t.category} ${t.bankName}`, normalized)
      )
      .slice(0, 4);
  }, [normalized, transactions]);

  const matchedOffers = useMemo(() => {
    if (!normalized) return [];
    return offers.filter((o) =>
      fuzzyMatch(`${o.title} ${o.subtitle} ${o.code} ${o.brand} ${o.category}`, normalized)
    );
  }, [normalized, offers]);

  const handleSelectChip = (term: string) => {
    haptics.light();
    setQuery(term);
    addRecentSearch(term);
  };

  const hasResults =
    matchedServices.length > 0 ||
    matchedContacts.length > 0 ||
    matchedTransactions.length > 0 ||
    matchedOffers.length > 0;

  return (
    <ScreenContainer
      edges={['top', 'left', 'right']}
      backgroundColor="#FFFFFF"
      keyboardAvoiding
    >
      <AppHeader
        title={t('search.title')}
        subtitle={t('search.subtitle')}
      />

      <View
        style={[
          styles.searchWrap,
          { backgroundColor: colors.white, borderBottomColor: colors.border },
        ]}
      >
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder={t('search.placeholder')}
          onSubmitEditing={() => addRecentSearch(query)}
        />
      </View>

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {!normalized && recentSearches.length > 0 && (
          <Card padding="md" style={styles.sectionCard}>
            <View style={styles.recentHeader}>
              <Text style={[typography.sectionTitle, { color: colors.textPrimary }]}>
                {t('search.recentSearches')}
              </Text>
              <Pressable
                onPress={() => {
                  haptics.light();
                  clearRecentSearches();
                  showToast(t('profile.searchCleared'), 'info');
                }}
                style={styles.clearBtn}
                accessibilityRole="button"
              >
                <Trash2 size={14} color={colors.textSecondary} />
                <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                  {t('common.clear')}
                </Text>
              </Pressable>
            </View>
            <View style={styles.chipWrap}>
              {recentSearches.map((term) => (
                <ActionButton
                  key={term}
                  label={term}
                  icon={<Clock size={13} color={colors.textSecondary} />}
                  variant="pill"
                  onPress={() => handleSelectChip(term)}
                />
              ))}
            </View>
          </Card>
        )}

        {!normalized && (
          <Card padding="md" style={styles.sectionCard}>
            <SectionHeader title={t('search.popularShortcuts')} />
            <View style={styles.chipWrap}>
              {TRENDING_SEARCHES.map((term) => (
                <ActionButton
                  key={term}
                  label={term}
                  icon={<TrendingUp size={13} color={colors.primary} />}
                  variant="compact"
                  onPress={() => handleSelectChip(term)}
                />
              ))}
            </View>
          </Card>
        )}

        {!hasResults ? (
          <EmptyState
            title={t('search.noResults')}
            description={t('search.noResultsDesc', { query })}
            icon={<SearchX size={28} color={colors.primary} />}
            actionLabel={t('search.resetSearch')}
            onActionPress={() => setQuery('')}
          />
        ) : (
          <>
            {matchedServices.length > 0 && (
              <Card padding="md" style={styles.sectionCard}>
                <SectionHeader
                  title={
                    normalized
                      ? `${t('search.servicesAndBills')} (${matchedServices.length})`
                      : t('search.popularServices')
                  }
                />
                <View style={styles.serviceGrid}>
                  {matchedServices.map((service) => (
                    <ServiceIcon
                      key={service.id}
                      icon={service.icon}
                      label={service.label}
                      tintBg={service.tintBg}
                      iconColor={service.iconColor}
                      badge={service.badge}
                      onPress={() => {
                        addRecentSearch(service.label.replace('\n', ' '));
                        router.push(service.route);
                      }}
                    />
                  ))}
                </View>
              </Card>
            )}

            {matchedContacts.length > 0 && (
              <Card padding="md" style={styles.sectionCard}>
                <SectionHeader
                  title={
                    normalized
                      ? `${t('search.contacts')} (${matchedContacts.length})`
                      : t('search.quickPayContacts')
                  }
                />
                {matchedContacts.map((contact, idx) => (
                  <Pressable
                    key={contact.id}
                    onPress={() => {
                      haptics.light();
                      addRecentSearch(contact.name);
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
                    }}
                    style={({ pressed }) => [
                      styles.contactRow,
                      idx < matchedContacts.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.divider,
                      },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Avatar
                      initials={contact.initials}
                      size={40}
                      backgroundColor={contact.color}
                    />
                    <View style={styles.contactInfo}>
                      <Text
                        style={[typography.bodySemibold, { color: colors.textPrimary }]}
                      >
                        {contact.name}
                      </Text>
                      <Text
                        style={[typography.caption, { color: colors.textSecondary }]}
                      >
                        {contact.upiId}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.payBadge,
                        { backgroundColor: colors.surfaceTint },
                      ]}
                    >
                      <Text style={[styles.payBadgeText, { color: colors.deepBlue }]}>
                        {t('common.pay')}
                      </Text>
                      <ArrowUpRight size={13} color={colors.deepBlue} />
                    </View>
                  </Pressable>
                ))}
              </Card>
            )}

            {matchedTransactions.length > 0 && (
              <Card padding="md" style={styles.sectionCard}>
                <SectionHeader
                  title={`${t('search.pastPayments')} (${matchedTransactions.length})`}
                  actionLabel={t('nav.history')}
                  onActionPress={() => router.push('/history')}
                />
                {matchedTransactions.map((txn, idx) => (
                  <TransactionRow
                    key={txn.id}
                    transaction={txn}
                    showDivider={idx < matchedTransactions.length - 1}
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

            {matchedOffers.length > 0 && (
              <Card padding="md" style={styles.sectionCard}>
                <SectionHeader
                  title={`${t('search.matchingOffers')} (${matchedOffers.length})`}
                  actionLabel={t('offers.allOffers')}
                  onActionPress={() => router.push('/(tabs)/offers')}
                />
                {matchedOffers.map((offer, idx) => (
                  <Pressable
                    key={offer.id}
                    onPress={() => router.push('/(tabs)/offers')}
                    style={[
                      styles.offerRow,
                      idx < matchedOffers.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.divider,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.offerIcon,
                        { backgroundColor: colors.amberTint },
                      ]}
                    >
                      <Gift size={18} color={colors.amber} />
                    </View>
                    <View style={styles.contactInfo}>
                      <Text
                        style={[typography.bodySemibold, { color: colors.textPrimary }]}
                      >
                        {offer.title}
                      </Text>
                      <Text
                        style={[typography.caption, { color: colors.textSecondary }]}
                      >
                        Code: {offer.code} • {offer.expiry}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </Card>
            )}
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  sectionCard: { marginBottom: spacing.md },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  serviceGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    gap: spacing.md,
  },
  contactInfo: { flex: 1, gap: 2 },
  payBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  payBadgeText: { ...typography.caption, fontWeight: '700' },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  offerIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.72 },
});
