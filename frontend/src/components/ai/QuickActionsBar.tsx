import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  ArrowRight,
  BadgeIndianRupee,
  Calculator,
  FileText,
  Headphones,
  Lightbulb,
  type LucideIcon,
} from 'lucide-react-native';
import { haptics } from '@/utils/haptics';

interface QuickActionItem {
  id: string;
  label: string;
  icon: LucideIcon;
  onPress: () => void;
}

interface QuickActionsBarProps {
  loanMode: 'customer' | 'merchant';
  onSendPrompt: (text: string) => void;
}

export function QuickActionsBar({
  loanMode,
  onSendPrompt,
}: QuickActionsBarProps) {
  const [showMore, setShowMore] = useState(false);

  const primaryActions: QuickActionItem[] =
    loanMode === 'customer'
      ? [
          {
            id: 'eligibility',
            label: 'Check\nEligibility',
            icon: Calculator,
            onPress: () => onSendPrompt('Check my loan eligibility'),
          },
          {
            id: 'emi',
            label: 'Compare\nEMI Plans',
            icon: BadgeIndianRupee,
            onPress: () => onSendPrompt('Compare EMI for ₹2 lakh'),
          },
          {
            id: 'details',
            label: 'Loan\nDetails',
            icon: FileText,
            onPress: () => onSendPrompt('What are my existing loans?'),
          },
          {
            id: 'expert',
            label: 'Talk to\nExpert',
            icon: Headphones,
            onPress: () => router.push('/(tabs)/profile'),
          },
        ]
      : [
          {
            id: 'biz-loan',
            label: 'Business\nLoan',
            icon: Calculator,
            onPress: () => onSendPrompt('I need a business loan'),
          },
          {
            id: 'working-cap',
            label: 'Working\nCapital',
            icon: BadgeIndianRupee,
            onPress: () => onSendPrompt('Working capital for my shop'),
          },
          {
            id: 'offers',
            label: 'Merchant\nOffers',
            icon: FileText,
            onPress: () => onSendPrompt('What merchant loan offers do I have?'),
          },
          {
            id: 'expert',
            label: 'Talk to\nExpert',
            icon: Headphones,
            onPress: () => router.push('/(tabs)/profile'),
          },
        ];

  const extraPrompts =
    loanMode === 'customer'
      ? ['How does KYC work?', 'Help me with a wedding loan', 'Change loan amount to ₹2 lakh']
      : ['Expand my business — need funds', 'How does daily EMI work?'];

  return (
    <View style={styles.strip}>
      {/* Compact Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Lightbulb size={12} color="#F59E0B" fill="#FDE68A" strokeWidth={2.2} />
          <Text style={styles.headerTitle}>Quick Actions</Text>
        </View>

        <Pressable
          onPress={() => {
            haptics.light();
            setShowMore((prev) => !prev);
          }}
          hitSlop={6}
          style={({ pressed }) => [styles.seeAllBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={showMore ? 'Show fewer quick actions' : 'See all quick actions'}
        >
          <Text style={styles.seeAllText}>{showMore ? 'Less' : 'See all'}</Text>
          <ArrowRight size={11} color="#0066E6" strokeWidth={2.3} />
        </Pressable>
      </View>

      {/* Single-row 4 compact actions with subtle vertical dividers */}
      <View style={styles.actionsRow}>
        {primaryActions.map((item, idx) => {
          const Icon = item.icon;
          return (
            <React.Fragment key={item.id}>
              {idx > 0 && <View style={styles.divider} />}
              <Pressable
                onPress={() => {
                  haptics.light();
                  item.onPress();
                }}
                style={({ pressed }) => [styles.actionItem, pressed && styles.itemPressed]}
                accessibilityRole="button"
                accessibilityLabel={item.label.replace('\n', ' ')}
              >
                <View style={styles.iconWrap}>
                  <Icon size={14} color="#0066E6" strokeWidth={2.1} />
                </View>
                <Text style={styles.actionLabel} numberOfLines={2}>
                  {item.label}
                </Text>
              </Pressable>
            </React.Fragment>
          );
        })}
      </View>

      {/* Expandable extra prompts when "See all" is tapped */}
      {showMore && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.moreRow}
        >
          {extraPrompts.map((prompt) => (
            <Pressable
              key={prompt}
              onPress={() => {
                haptics.light();
                onSendPrompt(prompt);
              }}
              style={({ pressed }) => [styles.moreChip, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Text style={styles.moreChipText}>{prompt}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    marginHorizontal: 14,
    marginBottom: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 7,
    borderWidth: 1,
    borderColor: '#E1ECFA',
    shadowColor: '#0B3B91',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    gap: 5,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  headerTitle: {
    color: '#061B5A',
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    color: '#0066E6',
    fontSize: 11,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
    paddingHorizontal: 2,
    borderRadius: 10,
    gap: 3,
  },
  itemPressed: {
    backgroundColor: '#EBF4FF',
    transform: [{ scale: 0.96 }],
  },
  iconWrap: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: '#EBF4FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    color: '#0D2558',
    fontSize: 9.8,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 12,
  },
  divider: {
    width: 1,
    height: 28,
    backgroundColor: '#E4EEFC',
  },
  moreRow: {
    gap: 6,
    paddingTop: 3,
  },
  moreChip: {
    backgroundColor: '#EEF5FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D4E6FF',
  },
  moreChipText: {
    color: '#062068',
    fontSize: 11,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.72,
  },
});
