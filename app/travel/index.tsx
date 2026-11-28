import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Bus,
  Hotel,
  Minus,
  Plane,
  Plus,
  Search,
  Ticket,
  TrainFront,
} from 'lucide-react-native';
import {
  ActionButton,
  AppHeader,
  Card,
  PaymentConfirmSheet,
  PaymentProcessingOverlay,
  PrimaryButton,
  ScreenContainer,
  SectionHeader,
} from '@/components';
import {
  MOCK_BUSES,
  MOCK_FLIGHTS,
  MOCK_HOTELS,
  MOCK_TRAINS,
} from '@/data/serviceCatalog';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const MODES = [
  { id: 'flights', label: 'Flights', icon: Plane },
  { id: 'trains', label: 'Trains', icon: TrainFront },
  { id: 'bus', label: 'Buses', icon: Bus },
  { id: 'hotels', label: 'Hotels', icon: Hotel },
  { id: 'metro', label: 'Metro', icon: Ticket },
] as const;

type TravelMode = (typeof MODES)[number]['id'];

export default function TravelHubScreen() {
  const { mode: modeParam } = useLocalSearchParams<{ mode?: string }>();
  const validModes: TravelMode[] = ['flights', 'trains', 'bus', 'hotels', 'metro'];
  const initialMode: TravelMode =
    modeParam && validModes.includes(modeParam as TravelMode)
      ? (modeParam as TravelMode)
      : 'flights';

  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const showToast = useAppStore((s) => s.showToast);
  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [mode, setMode] = useState<TravelMode>(initialMode);
  const [fromCity, setFromCity] = useState('Mumbai (BOM)');
  const [toCity, setToCity] = useState('Bengaluru (BLR)');
  const [departDate, setDepartDate] = useState('05 Dec 2026');
  const [returnDate, setReturnDate] = useState('08 Dec 2026');
  const [travellers, setTravellers] = useState(1);

  const [hotelCity, setHotelCity] = useState('Mumbai');
  const [checkIn, setCheckIn] = useState('05 Dec 2026');
  const [checkOut, setCheckOut] = useState('07 Dec 2026');
  const [guests, setGuests] = useState(2);

  const [searched, setSearched] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<{
    title: string;
    subtitle: string;
    price: number;
  } | null>(null);

  useEffect(() => {
    if (modeParam && validModes.includes(modeParam as TravelMode)) {
      setMode(modeParam as TravelMode);
    }
  }, [modeParam]);

  const handleModeSwitch = (next: TravelMode) => {
    setMode(next);
    setSearched(true);
    if (next === 'flights') {
      setFromCity('Mumbai (BOM)');
      setToCity('Bengaluru (BLR)');
    } else if (next === 'trains') {
      setFromCity('CSMT Mumbai');
      setToCity('Pune Jn');
    } else if (next === 'bus') {
      setFromCity('Bengaluru');
      setToCity('Hyderabad');
    }
  };

  const handleSearch = () => {
    haptics.light();
    if (mode !== 'hotels' && mode !== 'metro' && (!fromCity.trim() || !toCity.trim())) {
      showToast('Enter both origin and destination', 'error');
      return;
    }
    setSearched(true);
    showToast('Updated demo availability', 'info');
  };

  const startBooking = (title: string, subtitle: string, price: number) => {
    haptics.light();
    setSelectedBooking({ title, subtitle, price });
    setConfirmOpen(true);
  };

  const handleConfirmBooking = () => {
    if (!selectedBooking) return;
    setConfirmOpen(false);
    setProcessing(true);

    setTimeout(() => {
      const result = executeDemoPayment({
        recipientName: selectedBooking.title,
        recipientSubtitle: selectedBooking.subtitle,
        amount: selectedBooking.price,
        bankId: primaryBank.id,
        category: 'travel',
        avatarColor: colors.deepBlue,
        simulateFailure,
      });

      setProcessing(false);

      if (result.success) {
        haptics.success();
        router.replace({
          pathname: '/payments/success',
          params: {
            txnId: result.transaction.id,
            upiRef: result.transaction.upiRef,
            amount: String(result.transaction.amount),
            recipient: selectedBooking.title,
            recipientUpi: selectedBooking.subtitle,
            bankName: result.transaction.bankName,
            date: `${result.transaction.date}, ${result.transaction.time}`,
          },
        });
      } else {
        haptics.error();
        router.replace({
          pathname: '/payments/failure',
          params: {
            amount: String(selectedBooking.price),
            recipient: selectedBooking.title,
            bankName: `${primaryBank.bankName} ${primaryBank.maskedNumber}`,
            reason: result.failureReason || 'Travel booking payment declined.',
          },
        });
      }
    }, 1100);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor={colors.white} keyboardAvoiding>
      <AppHeader title="Paytm Travel" subtitle="Zero Convenience Fee • Demo" showBack />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.modeRow}
          style={styles.modeScroll}
        >
          {MODES.map((m) => {
            const Icon = m.icon;
            return (
              <ActionButton
                key={m.id}
                label={m.label}
                icon={<Icon size={14} color={mode === m.id ? colors.white : colors.deepBlue} />}
                active={mode === m.id}
                onPress={() => handleModeSwitch(m.id)}
              />
            );
          })}
        </ScrollView>

        {/* Search Forms */}
        {mode !== 'metro' && (
          <Card padding="lg" style={styles.card}>
            {mode === 'hotels' ? (
              <>
                <Text style={styles.label}>City / Locality</Text>
                <TextInput
                  value={hotelCity}
                  onChangeText={setHotelCity}
                  style={styles.input}
                  placeholder="Enter city"
                  placeholderTextColor={colors.textMuted}
                />
                <View style={styles.row2}>
                  <View style={styles.flex}>
                    <Text style={styles.label}>Check-in</Text>
                    <TextInput value={checkIn} onChangeText={setCheckIn} style={styles.input} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.label}>Check-out</Text>
                    <TextInput value={checkOut} onChangeText={setCheckOut} style={styles.input} />
                  </View>
                </View>
                <View style={styles.stepperRow}>
                  <Text style={typography.bodySemibold}>Guests</Text>
                  <View style={styles.stepperControls}>
                    <Pressable
                      onPress={() => setGuests((g) => Math.max(1, g - 1))}
                      style={styles.stepBtn}
                    >
                      <Minus size={15} color={colors.deepBlue} />
                    </Pressable>
                    <Text style={typography.cardTitle}>{guests}</Text>
                    <Pressable
                      onPress={() => setGuests((g) => Math.min(8, g + 1))}
                      style={styles.stepBtn}
                    >
                      <Plus size={15} color={colors.deepBlue} />
                    </Pressable>
                  </View>
                </View>
              </>
            ) : (
              <>
                <View style={styles.row2}>
                  <View style={styles.flex}>
                    <Text style={styles.label}>
                      {mode === 'trains' ? 'From Station' : 'From'}
                    </Text>
                    <TextInput value={fromCity} onChangeText={setFromCity} style={styles.input} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.label}>
                      {mode === 'trains' ? 'To Station' : 'To'}
                    </Text>
                    <TextInput value={toCity} onChangeText={setToCity} style={styles.input} />
                  </View>
                </View>

                <View style={styles.row2}>
                  <View style={styles.flex}>
                    <Text style={styles.label}>Departure Date</Text>
                    <TextInput value={departDate} onChangeText={setDepartDate} style={styles.input} />
                  </View>
                  {mode === 'flights' && (
                    <View style={styles.flex}>
                      <Text style={styles.label}>Return Date</Text>
                      <TextInput value={returnDate} onChangeText={setReturnDate} style={styles.input} />
                    </View>
                  )}
                </View>

                {mode === 'flights' && (
                  <View style={styles.stepperRow}>
                    <Text style={typography.bodySemibold}>Travellers</Text>
                    <View style={styles.stepperControls}>
                      <Pressable
                        onPress={() => setTravellers((t) => Math.max(1, t - 1))}
                        style={styles.stepBtn}
                      >
                        <Minus size={15} color={colors.deepBlue} />
                      </Pressable>
                      <Text style={typography.cardTitle}>{travellers}</Text>
                      <Pressable
                        onPress={() => setTravellers((t) => Math.min(9, t + 1))}
                        style={styles.stepBtn}
                      >
                        <Plus size={15} color={colors.deepBlue} />
                      </Pressable>
                    </View>
                  </View>
                )}
              </>
            )}

            <PrimaryButton
              label={
                mode === 'flights'
                  ? 'Search Flights'
                  : mode === 'trains'
                    ? 'Search Trains'
                    : mode === 'bus'
                      ? 'Search Buses'
                      : 'Search Hotels'
              }
              icon={<Search size={15} color={colors.white} />}
              onPress={handleSearch}
              style={styles.searchBtn}
            />
          </Card>
        )}

        {/* Mock Search Results */}
        {searched && mode === 'flights' && (
          <View style={styles.results}>
            <SectionHeader
              title={`Flights: ${fromCity} → ${toCity}`}
              subtitle={`${departDate} • ${travellers} Traveller(s)`}
            />
            {MOCK_FLIGHTS.map((fl) => (
              <Card key={fl.id} padding="md">
                <View style={styles.resRow}>
                  <View style={styles.flex}>
                    <Text style={typography.cardTitle}>{fl.airline}</Text>
                    <Text style={typography.bodySemibold}>
                      {fl.depart} → {fl.arrive} ({fl.duration})
                    </Text>
                    <Text style={typography.metadata}>{fl.stops} • Free Cancellation</Text>
                  </View>
                  <View style={styles.priceCol}>
                    <Text style={typography.currencyMedium}>
                      {formatINR(fl.price * travellers)}
                    </Text>
                    <PrimaryButton
                      label="Book"
                      size="sm"
                      fullWidth={false}
                      onPress={() =>
                        startBooking(
                          fl.airline,
                          `${fromCity} → ${toCity} • ${departDate}`,
                          fl.price * travellers
                        )
                      }
                    />
                  </View>
                </View>
              </Card>
            ))}
          </View>
        )}

        {searched && mode === 'trains' && (
          <View style={styles.results}>
            <SectionHeader
              title={`Trains: ${fromCity} → ${toCity}`}
              subtitle={`${departDate} • IRCTC Demo Results`}
            />
            {MOCK_TRAINS.map((tr) => (
              <Card key={tr.id} padding="md">
                <View style={styles.resRow}>
                  <View style={styles.flex}>
                    <Text style={typography.cardTitle}>{tr.name}</Text>
                    <Text style={typography.bodySemibold}>
                      {tr.depart} → {tr.arrive} ({tr.duration})
                    </Text>
                    <Text style={[typography.metadata, { color: colors.success }]}>
                      {tr.classInfo}
                    </Text>
                  </View>
                  <View style={styles.priceCol}>
                    <Text style={typography.currencyMedium}>{formatINR(tr.price)}</Text>
                    <PrimaryButton
                      label="Book"
                      size="sm"
                      fullWidth={false}
                      onPress={() =>
                        startBooking(tr.name, `${fromCity} → ${toCity} • ${departDate}`, tr.price)
                      }
                    />
                  </View>
                </View>
              </Card>
            ))}
          </View>
        )}

        {searched && mode === 'bus' && (
          <View style={styles.results}>
            <SectionHeader
              title={`Buses: ${fromCity} → ${toCity}`}
              subtitle={`${departDate} • Live Tracking`}
            />
            {MOCK_BUSES.map((bs) => (
              <Card key={bs.id} padding="md">
                <View style={styles.resRow}>
                  <View style={styles.flex}>
                    <Text style={typography.cardTitle}>{bs.operator}</Text>
                    <Text style={typography.bodySemibold}>
                      {bs.depart} → {bs.arrive} • {bs.rating}
                    </Text>
                    <Text style={[typography.metadata, { color: colors.amber }]}>
                      {bs.seats}
                    </Text>
                  </View>
                  <View style={styles.priceCol}>
                    <Text style={typography.currencyMedium}>{formatINR(bs.price)}</Text>
                    <PrimaryButton
                      label="Book"
                      size="sm"
                      fullWidth={false}
                      onPress={() =>
                        startBooking(bs.operator, `${fromCity} → ${toCity} • ${departDate}`, bs.price)
                      }
                    />
                  </View>
                </View>
              </Card>
            ))}
          </View>
        )}

        {searched && mode === 'hotels' && (
          <View style={styles.results}>
            <SectionHeader
              title={`Hotels in ${hotelCity}`}
              subtitle={`${checkIn} to ${checkOut} • ${guests} Guest(s)`}
            />
            {MOCK_HOTELS.map((ht) => (
              <Card key={ht.id} padding="md">
                <View style={styles.resRow}>
                  <View style={styles.flex}>
                    <Text style={typography.cardTitle}>{ht.name}</Text>
                    <Text style={typography.caption}>
                      {ht.area} • {ht.rating}
                    </Text>
                    <Text style={[typography.metadata, { color: colors.success }]}>
                      {ht.perks}
                    </Text>
                  </View>
                  <View style={styles.priceCol}>
                    <Text style={typography.currencyMedium}>{formatINR(ht.price)}</Text>
                    <PrimaryButton
                      label="Reserve"
                      size="sm"
                      fullWidth={false}
                      onPress={() =>
                        startBooking(ht.name, `${hotelCity} • ${checkIn} to ${checkOut}`, ht.price)
                      }
                    />
                  </View>
                </View>
              </Card>
            ))}
          </View>
        )}

        {mode === 'metro' && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title="Metro QR Ticket & Smart Card"
              subtitle="Mumbai, Delhi & Bengaluru Metro"
            />
            <Text style={typography.body}>
              Instant QR entry pass or smart card recharge with zero queue wait.
            </Text>
            <PrimaryButton
              label="Recharge Metro Card (₹200)"
              onPress={() =>
                startBooking('Mumbai Metro Smart Card', 'Card •••• 9182 Top-up', 200)
              }
            />
          </Card>
        )}
      </ScrollView>

      {selectedBooking && (
        <>
          <PaymentConfirmSheet
            visible={confirmOpen}
            onClose={() => setConfirmOpen(false)}
            recipientName={selectedBooking.title}
            recipientUpi={selectedBooking.subtitle}
            amount={selectedBooking.price}
            bank={primaryBank}
            note="Paytm Travel Demo Booking"
            simulateFailure={simulateFailure}
            onToggleSimulateFailure={setSimulateFailure}
            onConfirm={handleConfirmBooking}
          />
          <PaymentProcessingOverlay
            visible={processing}
            amount={selectedBooking.price}
            recipientName={selectedBooking.title}
            bankName={`${primaryBank.bankName} ${primaryBank.maskedNumber}`}
          />
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  modeScroll: { marginBottom: spacing.md },
  modeRow: { gap: spacing.sm },
  card: { marginBottom: spacing.md, gap: spacing.sm },
  row2: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1, gap: 2 },
  label: { ...typography.metadata, fontWeight: '700', color: colors.textSecondary, marginBottom: 4 },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.bodySemibold,
    backgroundColor: colors.white,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  stepperControls: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtn: { marginTop: spacing.xs },
  results: { gap: spacing.sm + 2 },
  resRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  priceCol: { alignItems: 'flex-end', gap: 6 },
});
