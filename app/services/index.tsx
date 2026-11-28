import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { SearchX } from 'lucide-react-native';
import {
  AppHeader,
  Card,
  EmptyState,
  ScreenContainer,
  SearchBar,
  SectionHeader,
  ServiceIcon,
} from '@/components';
import { colors, spacing } from '@/theme';
import type { ServiceIconName } from '@/types';

interface DirectoryItem {
  id: string;
  label: string;
  icon: ServiceIconName;
  route: Href;
  tintBg: string;
  iconColor: string;
  badge?: string;
}

interface DirectoryCategory {
  id: string;
  title: string;
  subtitle: string;
  items: DirectoryItem[];
}

const SERVICE_DIRECTORY: DirectoryCategory[] = [
  {
    id: 'recharge',
    title: 'Recharge',
    subtitle: 'Mobile, DTH, FASTag & Metro',
    items: [
      { id: 'r-mobile', label: 'Mobile\nRecharge', icon: 'Smartphone', route: '/recharge', tintBg: colors.surfaceTint, iconColor: colors.primary, badge: 'OFFER' },
      { id: 'r-dth', label: 'DTH\nRecharge', icon: 'Tv', route: '/recharge/dth', tintBg: colors.indigoTint, iconColor: colors.indigo },
      { id: 'r-fastag', label: 'FASTag\nRecharge', icon: 'Car', route: '/recharge/fastag', tintBg: colors.emeraldTint, iconColor: colors.emerald },
      { id: 'r-metro', label: 'Metro\nRecharge', icon: 'Ticket', route: '/travel?mode=metro', tintBg: colors.purpleTint, iconColor: colors.purple },
    ],
  },
  {
    id: 'bills',
    title: 'Bills',
    subtitle: 'Bharat BillPay (BBPS) Utilities',
    items: [
      { id: 'b-elec', label: 'Electricity', icon: 'Zap', route: '/bills/electricity', tintBg: colors.amberTint, iconColor: colors.amber },
      { id: 'b-water', label: 'Water', icon: 'Droplets', route: '/bills/utility?type=water', tintBg: colors.surfaceTint, iconColor: colors.primary },
      { id: 'b-gas', label: 'Gas', icon: 'Flame', route: '/bills/utility?type=gas', tintBg: colors.roseTint, iconColor: colors.rose },
      { id: 'b-broad', label: 'Broadband', icon: 'Wifi', route: '/bills/utility?type=broadband', tintBg: colors.surfaceTint, iconColor: colors.primary },
      { id: 'b-land', label: 'Landline', icon: 'Phone', route: '/bills/utility?type=landline', tintBg: colors.indigoTint, iconColor: colors.indigo },
      { id: 'b-cc', label: 'Credit Card\nBill', icon: 'CreditCard', route: '/bills/credit-card', tintBg: colors.surfaceNavyTint, iconColor: colors.deepBlue },
      { id: 'b-postpaid', label: 'Mobile\nPostpaid', icon: 'Smartphone', route: '/bills/mobile-postpaid', tintBg: colors.surfaceTint, iconColor: colors.primary },
      { id: 'b-emi', label: 'Loan EMI\nPayment', icon: 'BadgeIndianRupee', route: '/bills/loan-emi', tintBg: colors.indigoTint, iconColor: colors.indigo },
      { id: 'b-ins', label: 'Insurance\nPremium', icon: 'ShieldCheck', route: '/insurance', tintBg: colors.emeraldTint, iconColor: colors.emerald },
    ],
  },
  {
    id: 'financial',
    title: 'Financial Services',
    subtitle: 'Loans, Gold, Cards & Insurance',
    items: [
      { id: 'f-loans', label: 'Personal\nLoans', icon: 'BadgeIndianRupee', route: '/loans/personal', tintBg: colors.surfaceNavyTint, iconColor: colors.deepBlue },
      { id: 'f-mloans', label: 'Merchant\nLoans', icon: 'Briefcase', route: '/loans/merchant', tintBg: colors.surfaceTint, iconColor: colors.primary },
      { id: 'f-myloans', label: 'My Loans\nHub', icon: 'TrendingUp', route: '/loans/my-loans', tintBg: colors.indigoTint, iconColor: colors.indigo },
      { id: 'f-ins', label: 'Insurance', icon: 'ShieldCheck', route: '/insurance', tintBg: colors.emeraldTint, iconColor: colors.emerald },
      { id: 'f-gold', label: 'Paytm\nGold', icon: 'Coins', route: '/gold', tintBg: colors.amberTint, iconColor: colors.amber },
      { id: 'f-cards', label: 'Credit\nCards', icon: 'CreditCard', route: '/bills/credit-card', tintBg: colors.surfaceTint, iconColor: colors.primary },
    ],
  },
  {
    id: 'travel',
    title: 'Travel',
    subtitle: 'Zero convenience fee bookings',
    items: [
      { id: 't-flights', label: 'Flights', icon: 'Plane', route: '/travel?mode=flights', tintBg: colors.surfaceTint, iconColor: colors.deepBlue, badge: 'SALE' },
      { id: 't-trains', label: 'Trains', icon: 'TrainFront', route: '/travel?mode=trains', tintBg: colors.indigoTint, iconColor: colors.indigo },
      { id: 't-buses', label: 'Buses', icon: 'Bus', route: '/travel?mode=bus', tintBg: colors.emeraldTint, iconColor: colors.emerald },
      { id: 't-hotels', label: 'Hotels', icon: 'Hotel', route: '/travel?mode=hotels', tintBg: colors.amberTint, iconColor: colors.amber, badge: 'NEW' },
    ],
  },
  {
    id: 'other',
    title: 'Other Services',
    subtitle: 'Entertainment, Events & Deals',
    items: [
      { id: 'o-movies', label: 'Movie\nTickets', icon: 'Clapperboard', route: '/(tabs)/offers', tintBg: colors.roseTint, iconColor: colors.rose },
      { id: 'o-events', label: 'Events', icon: 'CalendarDays', route: '/(tabs)/offers', tintBg: colors.purpleTint, iconColor: colors.purple },
      { id: 'o-shop', label: 'Shopping\nOffers', icon: 'ShoppingBag', route: '/(tabs)/offers', tintBg: colors.surfaceTint, iconColor: colors.primary },
    ],
  },
];

export default function ServicesDirectoryScreen() {
  const [query, setQuery] = useState('');
  const normalized = query.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    if (!normalized) return SERVICE_DIRECTORY;
    return SERVICE_DIRECTORY.map((cat) => ({
      ...cat,
      items: cat.items.filter(
        (item) =>
          item.label.toLowerCase().includes(normalized) ||
          cat.title.toLowerCase().includes(normalized)
      ),
    })).filter((cat) => cat.items.length > 0);
  }, [normalized]);

  return (
    <ScreenContainer
      edges={['top', 'left', 'right', 'bottom']}
      backgroundColor={colors.white}
      keyboardAvoiding
    >
      <AppHeader
        title="All Paytm Services"
        subtitle="Recharge, Bills, Finance & Travel"
        showBack
      />

      <View style={styles.searchWrap}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search any service (e.g. Electricity, FASTag, Flights)"
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {filteredCategories.length === 0 ? (
          <EmptyState
            title="No matching services"
            description={`No service matched "${query}". Try searching for recharge, bills, travel, or gold.`}
            icon={<SearchX size={26} color={colors.primary} />}
            actionLabel="Clear Search"
            onActionPress={() => setQuery('')}
          />
        ) : (
          filteredCategories.map((category) => (
            <Card key={category.id} padding="md" style={styles.sectionCard}>
              <SectionHeader
                title={category.title}
                subtitle={category.subtitle}
              />
              <View style={styles.grid}>
                {category.items.map((item) => (
                  <ServiceIcon
                    key={item.id}
                    icon={item.icon}
                    label={item.label}
                    tintBg={item.tintBg}
                    iconColor={item.iconColor}
                    badge={item.badge}
                    onPress={() => router.push(item.route)}
                  />
                ))}
              </View>
            </Card>
          ))
        )}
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.md,
  },
});
