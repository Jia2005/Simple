import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  HelpCircle,
  TrendingDown,
  Wallet,
} from 'lucide-react-native';
import { formatINR } from '@/utils/formatters';

const DS = {
  navy: '#001F5B',
  navyDark: '#000F3A',
  blue: '#4F8EF7',
  blueLight: '#7AABFF',
  accent: '#1F3D6B',
  surface: '#F0F4FF',
  surfaceLight: '#E8F0FE',
  text: '#0D1B3E',
  textMuted: 'rgba(13,27,62,0.5)',
  success: '#00C896',
  successLight: 'rgba(0,200,150,0.08)',
  error: '#FF4B6E',
  white: '#FFFFFF',
  border: 'rgba(79,142,247,0.15)',
  gold: '#F59E0B',
};

export interface LoanCostBreakdownProps {
  lender_name?: string;
  principal: number;
  tenure_months: number;
  annual_interest_rate: number;
  monthly_interest_rate_pct?: number;
  processing_fee_pct: number;
  processing_fee: number;
  gst_pct?: number;
  gst_on_processing_fee: number;
  total_deductions: number;
  net_disbursal: number;
  monthly_emi: number;
  total_interest: number;
  broken_period_interest?: number;
  total_repayment: number;
  first_emi_date: string;
  onAskExplanation?: () => void;
}

function RowItem({
  label,
  value,
  bold = false,
  highlight = false,
  prefix,
}: {
  label: string;
  value: string;
  bold?: boolean;
  highlight?: boolean;
  prefix?: string;
}) {
  return (
    <View style={rowStyles.row}>
      <Text style={[rowStyles.label, bold && rowStyles.labelBold]}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {prefix ? <Text style={[rowStyles.prefix]}>{prefix}</Text> : null}
        <Text
          style={[
            rowStyles.value,
            bold && rowStyles.valueBold,
            highlight && { color: DS.success },
          ]}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

export function LoanCostBreakdownCard({
  lender_name = 'Aditya Birla Capital',
  principal,
  tenure_months,
  annual_interest_rate,
  monthly_interest_rate_pct,
  processing_fee_pct,
  processing_fee,
  gst_pct = 18,
  gst_on_processing_fee,
  total_deductions,
  net_disbursal,
  monthly_emi,
  total_interest,
  broken_period_interest = 0,
  total_repayment,
  first_emi_date,
  onAskExplanation,
}: LoanCostBreakdownProps) {
  const [expanded, setExpanded] = useState(true);
  const [showFormula, setShowFormula] = useState(false);

  const monthlyRate = monthly_interest_rate_pct ?? Number((annual_interest_rate / 12).toFixed(2));

  return (
    <View style={styles.card}>
      {/* ── Hero Header (gradient) ───────────────────────────────── */}
      <LinearGradient
        colors={[DS.navy, DS.navyDark]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.hero}
      >
        <View style={styles.heroLeft}>
          <Wallet size={18} color={DS.blue} />
          <View>
            <Text style={styles.heroLabel}>Amount you get</Text>
            <Text style={styles.heroSubLabel}>{lender_name}</Text>
          </View>
        </View>
        <View style={styles.heroRight}>
          <Text style={styles.heroAmount}>{formatINR(net_disbursal)}</Text>
          <View style={styles.emiChip}>
            <Text style={styles.emiChipText}>
              EMI {formatINR(monthly_emi)}/mo × {tenure_months}
            </Text>
          </View>
        </View>
      </LinearGradient>

      {/* ── Collapse Toggle ──────────────────────────────────────── */}
      <Pressable onPress={() => setExpanded((v) => !v)} style={styles.toggleRow}>
        <Text style={styles.toggleText}>{expanded ? 'Hide details' : 'Show full breakdown'}</Text>
        {expanded ? (
          <ChevronUp size={16} color={DS.blue} />
        ) : (
          <ChevronDown size={16} color={DS.blue} />
        )}
      </Pressable>

      {expanded && (
        <View style={styles.body}>
          {/* Principal */}
          <RowItem label="Total loan amount (Principal)" value={formatINR(principal)} bold />
          <View style={styles.divider} />

          {/* Deductions */}
          <Text style={styles.sectionHead}>DEDUCTIONS</Text>
          <RowItem label={`Processing fee (${processing_fee_pct}%)`} value={formatINR(processing_fee)} prefix="−" />
          <RowItem label={`GST on processing fee (${gst_pct}%)`} value={formatINR(gst_on_processing_fee)} prefix="−" />
          <View style={[styles.deductionTotal]}>
            <Text style={styles.deductionLabel}>Total deductions</Text>
            <Text style={styles.deductionValue}>− {formatINR(total_deductions)}</Text>
          </View>
          <View style={styles.divider} />

          {/* Repayment */}
          <Text style={styles.sectionHead}>TOTAL YOU REPAY</Text>
          <RowItem label="Principal" value={formatINR(principal)} />
          <RowItem label="Total interest (Reducing balance)" value={formatINR(total_interest)} />
          {broken_period_interest > 0 && (
            <RowItem label="Broken-period interest" value={formatINR(broken_period_interest)} />
          )}
          <RowItem label="Total repayment" value={formatINR(total_repayment)} bold />
          <View style={styles.divider} />

          {/* EMI Details */}
          <Text style={styles.sectionHead}>EMI DETAILS</Text>
          <RowItem label="Monthly EMI" value={formatINR(monthly_emi)} bold highlight />
          <RowItem label="Number of EMIs" value={`${tenure_months} instalments`} />
          <RowItem label="Interest rate" value={`${annual_interest_rate}% p.a. (${monthlyRate}%/mo)`} />
          <RowItem label="First EMI date" value={first_emi_date} />

          {/* Explain button */}
          <Pressable
            onPress={() => {
              setShowFormula((v) => !v);
              onAskExplanation?.();
            }}
            style={styles.explainBtn}
          >
            <HelpCircle size={14} color={DS.blue} />
            <Text style={styles.explainText}>How is this calculated?</Text>
            <ChevronRight size={14} color={DS.blue} />
          </Pressable>

          {showFormula && (
            <View style={styles.formulaBox}>
              <TrendingDown size={14} color={DS.blue} />
              <Text style={styles.formulaText}>
                EMI = P × r × (1+r)^n / ((1+r)^n − 1){'\n'}
                P = {formatINR(principal)}, r = {monthlyRate}%/mo, n = {tenure_months} months{'\n'}
                Processing fee ({formatINR(processing_fee)}) + {gst_pct}% GST ({formatINR(gst_on_processing_fee)}) deducted upfront.
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  label: { color: DS.textMuted, fontSize: 13, flex: 1 },
  labelBold: { color: DS.navy, fontWeight: '700' },
  value: { color: DS.text, fontSize: 13, fontWeight: '600' },
  valueBold: { color: DS.navy, fontWeight: '800', fontSize: 14 },
  prefix: { color: DS.error, fontSize: 13, fontWeight: '700' },
});

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: DS.border,
    backgroundColor: DS.white,
    shadowColor: DS.navy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  heroLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  heroLabel: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  heroSubLabel: {
    color: DS.blueLight,
    fontSize: 12,
    fontWeight: '600',
  },
  heroRight: { alignItems: 'flex-end', gap: 4 },
  heroAmount: {
    color: DS.white,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  emiChip: {
    backgroundColor: 'rgba(79,142,247,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  emiChipText: { color: DS.blueLight, fontSize: 11, fontWeight: '700' },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: DS.border,
  },
  toggleText: { color: DS.blue, fontSize: 12, fontWeight: '700' },
  body: { padding: 16, gap: 2 },
  divider: { height: 1, backgroundColor: DS.border, marginVertical: 10 },
  sectionHead: {
    color: DS.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 4,
    marginTop: 2,
  },
  deductionTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: DS.surfaceLight,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 4,
  },
  deductionLabel: { color: DS.navy, fontWeight: '700', fontSize: 13 },
  deductionValue: { color: DS.error, fontWeight: '800', fontSize: 14 },
  explainBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: DS.surfaceLight,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  explainText: { color: DS.blue, fontSize: 13, fontWeight: '700', flex: 1 },
  formulaBox: {
    marginTop: 8,
    backgroundColor: DS.surface,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderColor: DS.border,
  },
  formulaText: {
    color: DS.textMuted,
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
});
