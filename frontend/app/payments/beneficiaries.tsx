import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import {
  ArrowUpRight,
  Edit3,
  Landmark,
  Plus,
  SearchX,
  Trash2,
} from 'lucide-react-native';
import {
  AppHeader,
  BottomSheet,
  Card,
  EmptyState,
  PrimaryButton,
  ScreenContainer,
  SearchBar,
  SectionHeader,
} from '@/components';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import type { Beneficiary } from '@/types';
import { haptics } from '@/utils/haptics';

const IFSC_MAP: Record<string, string> = {
  HDFC: 'HDFC Bank',
  ICIC: 'ICICI Bank',
  SBIN: 'State Bank of India',
  UTIB: 'Axis Bank',
  KKBK: 'Kotak Mahindra Bank',
};

export default function BeneficiariesScreen() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const beneficiaries = useAppStore((s) => s.beneficiaries);
  const addBeneficiary = useAppStore((s) => s.addBeneficiary);
  const updateBeneficiary = useAppStore((s) => s.updateBeneficiary);
  const deleteBeneficiary = useAppStore((s) => s.deleteBeneficiary);
  const openDialog = useAppStore((s) => s.openDialog);
  const showToast = useAppStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Beneficiary | null>(null);

  const [name, setName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [bankName, setBankName] = useState('');
  const [nickname, setNickname] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return beneficiaries;
    return beneficiaries.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.bankName.toLowerCase().includes(q) ||
        b.ifsc.toLowerCase().includes(q) ||
        (b.nickname && b.nickname.toLowerCase().includes(q))
    );
  }, [beneficiaries, query]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setAccountNumber('');
    setIfsc('');
    setBankName('');
    setNickname('');
    setSheetOpen(true);
  };

  const openEdit = (ben: Beneficiary) => {
    setEditing(ben);
    setName(ben.name);
    setAccountNumber(ben.accountNumber);
    setIfsc(ben.ifsc);
    setBankName(ben.bankName);
    setNickname(ben.nickname ?? '');
    setSheetOpen(true);
  };

  const handleSave = () => {
    const cleanAcc = accountNumber.replace(/\D/g, '');
    const cleanIfsc = ifsc.trim().toUpperCase();
    if (name.trim().length < 2) {
      showToast('Enter recipient full name', 'error');
      return;
    }
    if (cleanAcc.length < 9 || cleanAcc.length > 18) {
      showToast('Account number must be 9–18 digits', 'error');
      return;
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      showToast('Enter valid 11-char IFSC (e.g. HDFC0000240)', 'error');
      return;
    }

    haptics.success();
    if (editing) {
      updateBeneficiary(editing.id, {
        name: name.trim(),
        accountNumber: cleanAcc,
        ifsc: cleanIfsc,
        bankName: bankName.trim() || 'Demo Bank',
        nickname: nickname.trim() || undefined,
      });
      showToast('Beneficiary updated', 'success');
    } else {
      addBeneficiary({
        name: name.trim(),
        accountNumber: cleanAcc,
        ifsc: cleanIfsc,
        bankName: bankName.trim() || 'Demo Bank',
        nickname: nickname.trim() || undefined,
      });
      showToast('Beneficiary saved locally', 'success');
    }
    setSheetOpen(false);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF" keyboardAvoiding>
      <AppHeader
        title={t('transfer.savedBeneficiaries')}
        subtitle={`${beneficiaries.length} ${t('transfer.savedAccounts')}`}
        showBack
        rightAccessory={
          <Pressable
            onPress={openAdd}
            style={[styles.addIconBtn, { backgroundColor: colors.surfaceTint }]}
            accessibilityRole="button"
            accessibilityLabel={t('transfer.addBeneficiary')}
          >
            <Plus size={18} color={colors.deepBlue} />
          </Pressable>
        }
      />

      <View style={[styles.searchWrap, { backgroundColor: colors.white, borderBottomColor: colors.border }]}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder={t('search.placeholder')}
        />
      </View>

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <SectionHeader
          title={t('transfer.savedAccounts')}
          actionLabel={`+ ${t('transfer.addBeneficiary')}`}
          onActionPress={openAdd}
        />

        {filtered.length === 0 ? (
          <EmptyState
            title="No beneficiaries found"
            description="Add a mock bank beneficiary to send instant demo transfers."
            icon={<SearchX size={26} color={colors.primary} />}
            actionLabel="Add Beneficiary"
            onActionPress={openAdd}
          />
        ) : (
          <View style={styles.list}>
            {filtered.map((ben) => (
              <Card key={ben.id} padding="md">
                <View style={styles.row}>
                  <View style={[styles.iconBox, { backgroundColor: colors.surfaceTint }]}>
                    <Landmark size={19} color={colors.deepBlue} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
                      {ben.name}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>
                      {ben.bankName} •••• {ben.accountNumber.slice(-4)} • {ben.ifsc}
                    </Text>
                    {ben.nickname && (
                      <Text style={[typography.metadata, { color: colors.primary, fontWeight: '700' }]}>
                        {ben.nickname}
                      </Text>
                    )}
                  </View>
                </View>

                <View style={styles.actionsRow}>
                  <PrimaryButton
                    label="Transfer"
                    icon={<ArrowUpRight size={14} color="#FFFFFF" />}
                    size="sm"
                    onPress={() =>
                      router.push({
                        pathname: '/payments/bank-transfer',
                        params: {
                          benName: ben.name,
                          benAcc: ben.accountNumber,
                          benIfsc: ben.ifsc,
                          benBank: ben.bankName,
                        },
                      })
                    }
                    style={styles.flex}
                  />
                  <Pressable
                    onPress={() => openEdit(ben)}
                    style={[styles.toolBtn, { backgroundColor: colors.surfaceSubtle }]}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${ben.name}`}
                  >
                    <Edit3 size={15} color={colors.deepBlue} />
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      openDialog({
                        title: `Delete ${ben.name}?`,
                        message: 'Remove this mock beneficiary from your saved list?',
                        confirmLabel: 'Delete',
                        destructive: true,
                        onConfirm: () => {
                          deleteBeneficiary(ben.id);
                          showToast('Beneficiary removed', 'info');
                        },
                      })
                    }
                    style={[styles.toolBtn, { backgroundColor: colors.errorLight }]}
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${ben.name}`}
                  >
                    <Trash2 size={15} color={colors.error} />
                  </Pressable>
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Edit Beneficiary' : 'Add Mock Beneficiary'}
        subtitle="Stored locally in AsyncStorage"
      >
        <View style={styles.sheetBody}>
          <Text style={styles.label}>Recipient Full Name</Text>
          <TextInput value={name} onChangeText={setName} style={styles.input} placeholder="e.g. Rohan Mehta" />

          <Text style={styles.label}>Mock Account Number (9–18 digits)</Text>
          <TextInput
            value={accountNumber}
            onChangeText={(t) => setAccountNumber(t.replace(/\D/g, '').slice(0, 18))}
            keyboardType="numeric"
            style={styles.input}
            placeholder="50100294810482"
          />

          <Text style={styles.label}>IFSC Code</Text>
          <TextInput
            value={ifsc}
            onChangeText={(t) => {
              const up = t.toUpperCase().slice(0, 11);
              setIfsc(up);
              const detected = IFSC_MAP[up.slice(0, 4)];
              if (detected) setBankName(detected);
            }}
            autoCapitalize="characters"
            style={styles.input}
            placeholder="HDFC0000240"
          />

          <Text style={styles.label}>Bank Name</Text>
          <TextInput value={bankName} onChangeText={setBankName} style={styles.input} placeholder="HDFC Bank" />

          <Text style={styles.label}>Nickname (Optional)</Text>
          <TextInput value={nickname} onChangeText={setNickname} style={styles.input} placeholder="Rent, Vendor..." />

          <PrimaryButton label={editing ? 'Save Changes' : 'Save Beneficiary'} onPress={handleSave} />
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  addIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  list: { gap: spacing.sm + 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  toolBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: { gap: spacing.sm },
  label: { ...typography.caption, fontWeight: '700' },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: '#D0D7E2',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
});
