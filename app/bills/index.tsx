import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { BadgeIndianRupee, CreditCard, Droplets, Flame, Phone, Wifi, Zap } from 'lucide-react-native';
import {
  AppHeader,
  Card,
  PrimaryButton,
  ScreenContainer,
  SectionHeader,
} from '@/components';
import { colors, radius, spacing, typography } from '@/theme';

const BILL_SHORTCUTS = [
  { id: 'elec', title: 'Electricity Bill', subtitle: 'Tata Power, MSEDCL, BESCOM & more', route: '/bills/electricity' as const, icon: Zap, tint: colors.amberTint, color: colors.amber },
  { id: 'cc', title: 'Credit Card Bill', subtitle: 'HDFC, ICICI, SBI & all RuPay/Visa cards', route: '/bills/credit-card' as const, icon: CreditCard, tint: colors.surfaceNavyTint, color: colors.deepBlue },
  { id: 'postpaid', title: 'Mobile Postpaid Bill', subtitle: 'Airtel, Jio, Vi & BSNL Postpaid', route: '/bills/mobile-postpaid' as const, icon: Phone, tint: colors.surfaceTint, color: colors.primary },
  { id: 'emi', title: 'Loan EMI Payment', subtitle: 'Aditya Birla, Bajaj Finserv, HDFC & more', route: '/bills/loan-emi' as const, icon: BadgeIndianRupee, tint: colors.indigoTint, color: colors.indigo },
  { id: 'gas', title: 'Gas Bill & Cylinder', subtitle: 'MGL, IGL, HP Gas & Indane', route: '/bills/utility?type=gas' as const, icon: Flame, tint: colors.roseTint, color: colors.rose },
  { id: 'water', title: 'Water Bill', subtitle: 'MCGM, Delhi Jal Board & BWSSB', route: '/bills/utility?type=water' as const, icon: Droplets, tint: colors.surfaceTint, color: colors.primary },
  { id: 'broadband', title: 'Broadband & WiFi', subtitle: 'JioFiber, Airtel Xstream & ACT', route: '/bills/utility?type=broadband' as const, icon: Wifi, tint: colors.surfaceTint, color: colors.primary },
  { id: 'landline', title: 'Landline Bill', subtitle: 'Airtel, BSNL & MTNL Fixedline', route: '/bills/utility?type=landline' as const, icon: Phone, tint: colors.indigoTint, color: colors.indigo },
];

export default function BillsHubScreen() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  if (type === 'electricity') return <Redirect href="/bills/electricity" />;
  if (type === 'credit-card') return <Redirect href="/bills/credit-card" />;
  if (type === 'gas' || type === 'water' || type === 'broadband' || type === 'landline') {
    return <Redirect href={`/bills/utility?type=${type}`} />;
  }

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor={colors.white}>
      <AppHeader
        title="Bill Payments"
        subtitle="Bharat BillPay (BBPS) Verified"
        showBack
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <SectionHeader
          title="Select a Bill Category"
          subtitle="Instant fetch & zero convenience fee"
        />
        <View style={styles.list}>
          {BILL_SHORTCUTS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.id} padding="md" onPress={() => router.push(item.route)}>
                <View style={styles.row}>
                  <View style={[styles.iconBox, { backgroundColor: item.tint }]}>
                    <Icon size={20} color={item.color} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={typography.cardTitle}>{item.title}</Text>
                    <Text style={typography.caption}>{item.subtitle}</Text>
                  </View>
                  <PrimaryButton
                    label="Pay"
                    size="sm"
                    fullWidth={false}
                    onPress={() => router.push(item.route)}
                  />
                </View>
              </Card>
            );
          })}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  list: { gap: spacing.sm + 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
});
