import React, { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  Camera,
  Flashlight,
  FlashlightOff,
  Image as ImageIcon,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react-native';
import {
  Avatar,
  BottomSheet,
  PrimaryButton,
  ScreenContainer,
} from '@/components';
import { DEMO_MERCHANTS, QUICK_CONTACTS } from '@/data/mockData';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import type { DemoMerchant } from '@/types';
import { haptics } from '@/utils/haptics';

const FRAME_SIZE = 244;

export default function ScanAndPayScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [torchOn, setTorchOn] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const hasScannedRef = useRef(false);
  const showToast = useAppStore((s) => s.showToast);

  const scanY = useSharedValue(12);

  useEffect(() => {
    scanY.value = withRepeat(
      withSequence(
        withTiming(FRAME_SIZE - 16, {
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(12, {
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
        })
      ),
      -1,
      false
    );
  }, [scanY]);

  const laserStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scanY.value }],
  }));

  const navigateToMerchant = (merchant: DemoMerchant) => {
    haptics.success();
    router.push({
      pathname: '/payments/merchant',
      params: {
        merchantId: merchant.id,
        name: merchant.name,
        upiId: merchant.upiId,
        category: merchant.category,
        initials: merchant.initials,
        color: merchant.color,
        suggestedAmount: merchant.suggestedAmount
          ? String(merchant.suggestedAmount)
          : '',
      },
    });
  };

  const handleBarcodeScanned = () => {
    if (hasScannedRef.current) return;
    hasScannedRef.current = true;
    navigateToMerchant(DEMO_MERCHANTS[0]);
    setTimeout(() => {
      hasScannedRef.current = false;
    }, 2000);
  };

  const cameraAvailable =
    Platform.OS !== 'web' && Boolean(permission?.granted);

  return (
    <ScreenContainer
      edges={['top', 'left', 'right', 'bottom']}
      backgroundColor="#061124"
      statusBarStyle="light"
    >
      <View style={styles.container}>
        {/* Camera Preview or Mock Scanner Layer */}
        {cameraAvailable ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            enableTorch={torchOn}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleBarcodeScanned}
          />
        ) : (
          <View style={styles.mockBackdrop}>
            <QrCode size={180} strokeWidth={0.9} color="rgba(0, 186, 242, 0.14)" />
          </View>
        )}

        {/* Top Bar */}
        <View style={styles.topBar}>
          <Pressable
            onPress={() => {
              haptics.light();
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(tabs)/home');
              }
            }}
            style={styles.topIconBtn}
            accessibilityRole="button"
            accessibilityLabel="Close scanner"
          >
            <X size={22} color={colors.white} />
          </Pressable>

          <View style={styles.topTitleWrap}>
            <Text style={styles.topTitle}>Scan Any QR</Text>
            <Text style={styles.topSubtitle}>Paytm • UPI • BharatQR</Text>
          </View>

          <View style={styles.topRightActions}>
            <Pressable
              onPress={() => {
                haptics.selection();
                setTorchOn((prev) => !prev);
                showToast(
                  torchOn ? 'Flashlight off' : 'Flashlight on',
                  'info'
                );
              }}
              style={[styles.topIconBtn, torchOn && styles.topIconBtnActive]}
              accessibilityRole="button"
              accessibilityLabel="Toggle flashlight"
            >
              {torchOn ? (
                <Flashlight size={20} color={colors.deepBlue} />
              ) : (
                <FlashlightOff size={20} color={colors.white} />
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                haptics.light();
                setGalleryOpen(true);
              }}
              style={styles.topIconBtn}
              accessibilityRole="button"
              accessibilityLabel="Upload QR from gallery"
            >
              <ImageIcon size={20} color={colors.white} />
            </Pressable>
          </View>
        </View>

        {/* Animated Scanning Frame */}
        <View style={styles.scannerCenter}>
          <View style={styles.frame}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
            <Animated.View style={[styles.laserLine, laserStyle]} />
          </View>

          <Text style={styles.instruction}>
            {cameraAvailable
              ? 'Align any UPI QR code inside the frame'
              : 'Camera preview unavailable — use Demo Scan QR below'}
          </Text>

          <View style={styles.scannerCtas}>
            <PrimaryButton
              label="Demo Scan QR"
              icon={<Sparkles size={16} color={colors.white} />}
              onPress={() => navigateToMerchant(DEMO_MERCHANTS[0])}
              fullWidth={false}
              style={styles.demoBtn}
            />

            {!cameraAvailable && Platform.OS !== 'web' && (
              <Pressable
                onPress={async () => {
                  haptics.light();
                  const res = await requestPermission();
                  if (!res.granted) {
                    showToast(
                      'Camera permission denied',
                      'warning',
                      'Use Demo Scan QR to test the full payment flow'
                    );
                  }
                }}
                style={styles.enableCamBtn}
                accessibilityRole="button"
              >
                <Camera size={15} color={colors.white} />
                <Text style={styles.enableCamText}>Enable Camera</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Recent Payment Recipients */}
        <View style={styles.bottomDrawer}>
          <Text style={styles.drawerTitle}>Recent Recipients</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentRow}
          >
            {QUICK_CONTACTS.slice(0, 6).map((contact) => (
              <Pressable
                key={contact.id}
                onPress={() => {
                  haptics.light();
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
                  styles.recentItem,
                  pressed && styles.pressed,
                ]}
              >
                <Avatar
                  initials={contact.initials}
                  size={44}
                  backgroundColor={contact.color}
                />
                <Text style={styles.recentName} numberOfLines={1}>
                  {contact.name.split(' ')[0]}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* Gallery QR Upload Mock Picker */}
      <BottomSheet
        visible={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        title="Scan QR from Gallery"
        subtitle="Select a saved demo merchant QR image"
      >
        <View style={styles.galleryList}>
          {DEMO_MERCHANTS.map((merchant) => (
            <Pressable
              key={merchant.id}
              onPress={() => {
                setGalleryOpen(false);
                navigateToMerchant(merchant);
              }}
              style={({ pressed }) => [
                styles.galleryRow,
                pressed && styles.pressed,
              ]}
            >
              <Avatar
                initials={merchant.initials}
                size={42}
                backgroundColor={merchant.color}
                verified={merchant.verified}
              />
              <View style={styles.galleryInfo}>
                <Text style={typography.bodySemibold}>{merchant.name}</Text>
                <Text style={typography.caption}>
                  {merchant.category} • {merchant.upiId}
                </Text>
              </View>
              <QrCode size={18} color={colors.primary} />
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#061124',
    justifyContent: 'space-between',
  },
  mockBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#061124',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  topIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topIconBtnActive: {
    backgroundColor: colors.primary,
  },
  topTitleWrap: {
    alignItems: 'center',
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.white,
  },
  topSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.72)',
  },
  topRightActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  scannerCenter: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  frame: {
    width: FRAME_SIZE,
    height: FRAME_SIZE,
    borderRadius: radius.xl,
    backgroundColor: 'rgba(0, 41, 112, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(0, 186, 242, 0.25)',
    overflow: 'hidden',
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: colors.primary,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: radius.lg,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: radius.lg,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: radius.lg,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: radius.lg,
  },
  laserLine: {
    height: 3,
    marginHorizontal: 14,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  instruction: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.85)',
    textAlign: 'center',
  },
  scannerCtas: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  demoBtn: {
    paddingHorizontal: spacing.xl,
  },
  enableCamBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  enableCamText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.white,
  },
  bottomDrawer: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  drawerTitle: {
    ...typography.cardTitle,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  recentRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  recentItem: {
    alignItems: 'center',
    width: 60,
    gap: 6,
  },
  recentName: {
    ...typography.metadata,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  galleryList: {
    gap: spacing.sm,
  },
  galleryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSubtle,
  },
  galleryInfo: {
    flex: 1,
    gap: 2,
  },
  pressed: {
    opacity: 0.72,
  },
});
