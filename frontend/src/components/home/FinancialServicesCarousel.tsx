import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowRight, Wallet } from 'lucide-react-native';
import { SectionHeader } from '@/components/common/SectionHeader';
import { SERVICE_ICON_MAP } from '@/components/common/ServiceIcon';
import { FINANCIAL_SERVICES } from '@/constants/services';
import { colors, iconSizes, radius, shadows, spacing, typography } from '@/theme';
import { haptics } from '@/utils/haptics';

export function FinancialServicesCarousel() {
  return (
    <View style={styles.section}>
      <View style={styles.headerPad}>
        <SectionHeader
          title="Financial Services"
          subtitle="Wealth, loans, cards & protection"
          actionLabel="View All"
          onActionPress={() => {
            haptics.light();
            router.push('/services');
          }}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {FINANCIAL_SERVICES.map((item) => {
          const IconComponent = SERVICE_ICON_MAP[item.icon] ?? Wallet;
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                haptics.light();
                router.push(item.route);
              }}
              style={({ pressed }) => [
                styles.serviceCard,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={item.title}
            >
              <View style={styles.cardTop}>
                <View style={[styles.iconCircle, { backgroundColor: item.tintBg }]}>
                  <IconComponent
                    size={iconSizes.md}
                    strokeWidth={iconSizes.strokeWidth}
                    color={item.iconColor}
                  />
                </View>
                <View style={styles.highlightPill}>
                  <Text style={styles.highlightText} numberOfLines={1}>
                    {item.highlight}
                  </Text>
                </View>
              </View>

              <Text style={typography.cardTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.subtitle} numberOfLines={2}>
                {item.subtitle}
              </Text>

              <View style={styles.footerLink}>
                <Text style={styles.linkText}>Explore</Text>
                <ArrowRight size={13} strokeWidth={2.3} color={colors.primary} />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: spacing.md,
    marginHorizontal: -spacing.lg,
  },
  headerPad: {
    paddingHorizontal: spacing.lg,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    paddingBottom: 4,
  },
  serviceCard: {
    width: 172,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs + 2,
    ...shadows.card,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginBottom: 4,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightPill: {
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.full,
    maxWidth: 96,
  },
  highlightText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.deepBlue,
  },
  subtitle: {
    ...typography.metadata,
    lineHeight: 16,
    minHeight: 32,
  },
  footerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  linkText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
});
