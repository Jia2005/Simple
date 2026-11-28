import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Card } from '@/components/cards/Card';
import { SectionHeader } from '@/components/common/SectionHeader';
import { ServiceIcon } from '@/components/common/ServiceIcon';
import { spacing } from '@/theme';
import type { ServiceItem } from '@/types';

interface ServiceGridCardProps {
  title: string;
  subtitle?: string;
  services: ServiceItem[];
  actionLabel?: string;
  onActionPress?: () => void;
}

export function ServiceGridCard({
  title,
  subtitle,
  services,
  actionLabel,
  onActionPress,
}: ServiceGridCardProps) {
  return (
    <Card padding="md" style={styles.card}>
      <SectionHeader
        title={title}
        subtitle={subtitle}
        actionLabel={actionLabel}
        onActionPress={onActionPress}
      />
      <View style={styles.grid}>
        {services.map((service) => (
          <ServiceIcon
            key={service.id}
            icon={service.icon}
            label={service.label}
            tintBg={service.tintBg}
            iconColor={service.iconColor}
            badge={service.badge}
            onPress={() => router.push(service.route)}
          />
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.md,
  },
});
