import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Download,
  Eye,
  EyeOff,
  Filter,
  Landmark,
  Receipt,
  Tag,
} from 'lucide-react-native';
import {
  ActionButton,
  AppHeader,
  Card,
  EmptyState,
  ScreenContainer,
  SearchBar,
  SecondaryButton,
  SectionHeader,
  TransactionRow,
} from '@/components';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import type { Transaction } from '@/types';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

type DirectionFilter = 'all' | 'credit' | 'debit';
type DateFilter = 'all' | 'today' | 'yesterday' | 'earlier';
type StatusFilter = 'all' | 'completed' | 'pending' | 'failed';
type CategoryFilter =
  | 'all'
  | 'bank'
  | 'upi'
  | 'loan'
  | 'insurance'
  | 'recharge'
  | 'bills';

const DATE_FILTERS: { id: DateFilter; labelKey: string }[] = [
  { id: 'all', labelKey: 'history.allDates' },
  { id: 'today', labelKey: 'history.today' },
  { id: 'yesterday', labelKey: 'history.yesterday' },
  { id: 'earlier', labelKey: 'history.earlier' },
];

const STATUS_FILTERS: { id: StatusFilter; labelKey: string }[] = [
  { id: 'all', labelKey: 'history.anyStatus' },
  { id: 'completed', labelKey: 'history.completed' },
  { id: 'pending', labelKey: 'history.pending' },
  { id: 'failed', labelKey: 'history.failed' },
];

const CATEGORY_FILTERS: { id: CategoryFilter; labelKey: string }[] = [
  { id: 'all', labelKey: 'common.all' },
  { id: 'bank', labelKey: 'nav.bankTransfer' },
  { id: 'upi', labelKey: 'transfer.upiTransfer' },
  { id: 'loan', labelKey: 'nav.loans' },
  { id: 'insurance', labelKey: 'nav.insurance' },
  { id: 'recharge', labelKey: 'nav.recharge' },
  { id: 'bills', labelKey: 'nav.bills' },
];

function matchesCategory(txn: Transaction, cat: CategoryFilter): boolean {
  if (cat === 'all') return true;
  if (cat === 'bank') return txn.category === 'bank';
  if (cat === 'upi') return txn.category === 'upi' || txn.category === 'merchant';
  if (cat === 'loan') return txn.category === 'loan';
  if (cat === 'insurance') return txn.category === 'insurance';
  if (cat === 'recharge') return txn.category === 'recharge';
  return txn.category === 'bills';
}

export default function BalanceAndHistoryScreen() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const banks = useAppStore((s) => s.banks);
  const transactions = useAppStore((s) => s.transactions);
  const hiddenIds = useAppStore((s) => s.hiddenTransactionIds);
  const balanceVisible = useAppStore((s) => s.balanceVisible);
  const toggleBalanceVisibility = useAppStore((s) => s.toggleBalanceVisibility);
  const showToast = useAppStore((s) => s.showToast);

  const [direction, setDirection] = useState<DirectionFilter>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [showHidden, setShowHidden] = useState(false);
  const [query, setQuery] = useState('');

  const totalMockBalance = useMemo(
    () => banks.reduce((sum, b) => sum + b.balance, 0),
    [banks]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((t) => {
      if (!showHidden && hiddenIds.includes(t.id)) return false;
      if (direction !== 'all' && t.type !== direction) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (dateFilter === 'today' && t.date !== 'Today') return false;
      if (dateFilter === 'yesterday' && t.date !== 'Yesterday') return false;
      if (dateFilter === 'earlier' && (t.date === 'Today' || t.date === 'Yesterday')) {
        return false;
      }
      if (!matchesCategory(t, category)) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.bankName.toLowerCase().includes(q) ||
        t.upiRef.toLowerCase().includes(q)
      );
    });
  }, [transactions, hiddenIds, showHidden, direction, statusFilter, dateFilter, category, query]);

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF">
      <AppHeader
        title={t('history.title')}
        subtitle={t('history.passbookSub')}
        showBack
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Balance Dashboard */}
        <Card variant="tinted" padding="lg" style={styles.balanceCard}>
          <View style={styles.balTop}>
            <View>
              <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                {t('history.totalBalance')}
              </Text>
              <Text style={[typography.currencyLarge, { color: colors.deepBlue }]}>
                {balanceVisible ? formatINR(totalMockBalance, true) : '₹ •••••••'}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                haptics.selection();
                toggleBalanceVisibility();
              }}
              style={[
                styles.eyeBtn,
                { backgroundColor: colors.white, borderColor: colors.border },
              ]}
              accessibilityRole="button"
            >
              {balanceVisible ? (
                <EyeOff size={15} color={colors.deepBlue} />
              ) : (
                <Eye size={15} color={colors.deepBlue} />
              )}
              <Text style={[styles.eyeText, { color: colors.deepBlue }]}>
                {balanceVisible ? t('history.hide') : t('history.show')}
              </Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.banksRow}
          >
            {banks.map((bank) => (
              <Pressable
                key={bank.id}
                onPress={() => router.push('/bank')}
                style={[
                  styles.bankTile,
                  { backgroundColor: colors.white, borderColor: colors.border },
                ]}
              >
                <View style={styles.bankTileTop}>
                  <Landmark size={15} color={colors.deepBlue} />
                  <Text
                    style={[typography.caption, { color: colors.textPrimary, fontWeight: '700' }]}
                    numberOfLines={1}
                  >
                    {bank.bankName}
                  </Text>
                </View>
                <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                  {bank.maskedNumber}
                </Text>
                <Text style={[typography.currencySmall, { color: colors.deepBlue }]}>
                  {balanceVisible ? formatINR(bank.balance, true) : '₹ •••••'}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <SecondaryButton
            label={t('history.downloadStatement')}
            icon={<Download size={15} color={colors.deepBlue} />}
            size="sm"
            onPress={() => {
              haptics.success();
              showToast(
                t('loans.statementDownloaded'),
                'success',
                'Paytm_Demo_Statement_Nov2026.pdf'
              );
            }}
          />
        </Card>

        {/* Search & Filters */}
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder={t('history.searchPlaceholder')}
          style={styles.searchBar}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          style={styles.filterScroll}
        >
          <ActionButton
            label={t('common.all')}
            icon={<Filter size={12} color={direction === 'all' ? '#FFFFFF' : colors.textSecondary} />}
            active={direction === 'all'}
            onPress={() => setDirection('all')}
          />
          <ActionButton
            label={t('history.incoming')}
            icon={<ArrowDownLeft size={12} color={direction === 'credit' ? '#FFFFFF' : colors.success} />}
            active={direction === 'credit'}
            onPress={() => setDirection('credit')}
          />
          <ActionButton
            label={t('history.outgoing')}
            icon={<ArrowUpRight size={12} color={direction === 'debit' ? '#FFFFFF' : colors.textSecondary} />}
            active={direction === 'debit'}
            onPress={() => setDirection('debit')}
          />
          {DATE_FILTERS.map((df) => (
            <ActionButton
              key={df.id}
              label={t(df.labelKey)}
              icon={<Calendar size={12} color={dateFilter === df.id ? '#FFFFFF' : colors.textSecondary} />}
              active={dateFilter === df.id}
              onPress={() => setDateFilter(df.id)}
            />
          ))}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          style={styles.filterScroll}
        >
          {CATEGORY_FILTERS.map((cf) => (
            <ActionButton
              key={cf.id}
              label={t(cf.labelKey)}
              icon={<Tag size={12} color={category === cf.id ? '#FFFFFF' : colors.primary} />}
              active={category === cf.id}
              onPress={() => setCategory(cf.id)}
            />
          ))}
          {STATUS_FILTERS.map((sf) => (
            <ActionButton
              key={sf.id}
              label={t(sf.labelKey)}
              icon={<Filter size={12} color={statusFilter === sf.id ? '#FFFFFF' : colors.textSecondary} />}
              active={statusFilter === sf.id}
              onPress={() => setStatusFilter(sf.id)}
            />
          ))}
        </ScrollView>

        <Card padding="md">
          <SectionHeader
            title={`${t('nav.transactions')} (${filtered.length})`}
            subtitle={
              hiddenIds.length > 0
                ? t('profile.hiddenCount', { count: hiddenIds.length })
                : t('history.tapForReceipt')
            }
            actionLabel={
              hiddenIds.length > 0
                ? showHidden
                  ? t('history.hide')
                  : t('history.show')
                : undefined
            }
            onActionPress={
              hiddenIds.length > 0 ? () => setShowHidden((v) => !v) : undefined
            }
          />

          {filtered.length === 0 ? (
            <EmptyState
              title={t('history.noTransactions')}
              description={t('history.noTransactionsDesc')}
              icon={<Receipt size={26} color={colors.primary} />}
              actionLabel="Reset All Filters"
              onActionPress={() => {
                setDirection('all');
                setDateFilter('all');
                setCategory('all');
                setQuery('');
              }}
            />
          ) : (
            filtered.map((txn, idx) => (
              <TransactionRow
                key={txn.id}
                transaction={txn}
                showDivider={idx < filtered.length - 1}
                onPress={(selected) =>
                  router.push({
                    pathname: '/history/[id]',
                    params: { id: selected.id },
                  })
                }
              />
            ))
          )}
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  balanceCard: { marginBottom: spacing.md, gap: spacing.md },
  balTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  eyeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  eyeText: { fontSize: 12, fontWeight: '700' },
  banksRow: { gap: spacing.sm },
  bankTile: {
    width: 152,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 4,
  },
  bankTileTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  searchBar: { marginBottom: spacing.sm + 2 },
  filterScroll: { marginBottom: spacing.sm },
  filterRow: { gap: spacing.sm, paddingRight: spacing.lg },
});
