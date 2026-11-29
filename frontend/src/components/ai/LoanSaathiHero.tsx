import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient as SvgLinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Sparkles, Store, Trash2, User } from 'lucide-react-native';
import { haptics } from '@/utils/haptics';

interface LoanSaathiHeroProps {
  loanMode: 'customer' | 'merchant';
  onChangeLoanMode: (mode: 'customer' | 'merchant') => void;
  onClearChat: () => void;
  applicationId: string | null;
  workflowStep: string;
  clearLabel: string;
}

/** Lightweight, crisp vector AI mascot inspired by Paytm LoanSaathi */
function LoanSaathiMascot() {
  const floatY = useSharedValue(0);

  useEffect(() => {
    floatY.value = withRepeat(
      withSequence(
        withTiming(-3, { duration: 1800 }),
        withTiming(2, { duration: 1800 })
      ),
      -1,
      true
    );
  }, [floatY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
  }));

  return (
    <Animated.View style={[styles.mascotWrap, animStyle]} pointerEvents="none">
      <Svg width={116} height={96} viewBox="0 0 116 96">
        <Defs>
          <SvgLinearGradient id="botHead" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FFFFFF" />
            <Stop offset="100%" stopColor="#DCEBFF" />
          </SvgLinearGradient>
          <SvgLinearGradient id="botVisor" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#071C54" />
            <Stop offset="100%" stopColor="#0D2F7E" />
          </SvgLinearGradient>
          <SvgLinearGradient id="botEar" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#46B8FF" />
            <Stop offset="100%" stopColor="#0B5ED7" />
          </SvgLinearGradient>
          <SvgLinearGradient id="tabletGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#0B57D0" />
            <Stop offset="100%" stopColor="#061D5C" />
          </SvgLinearGradient>
        </Defs>

        {/* Subtle blue halo behind bot */}
        <Circle cx="66" cy="46" r="38" fill="rgba(0, 184, 245, 0.16)" />

        {/* Sparkle accent rays to the left of bot */}
        <Path
          d="M15 24 L21 28 M12 34 L19 35 M17 44 L23 41"
          stroke="#7AD4FF"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Antenna */}
        <Path d="M66 10 L66 17" stroke="#9AD7FF" strokeWidth="2.5" strokeLinecap="round" />
        <Circle cx="66" cy="8" r="3.5" fill="#00C8FF" />

        {/* Headphones / ears */}
        <Rect x="29" y="33" width="9" height="20" rx="4.5" fill="url(#botEar)" />
        <Rect x="94" y="33" width="9" height="20" rx="4.5" fill="url(#botEar)" />

        {/* Robot body */}
        <Path
          d="M44 68 C44 60, 88 60, 88 68 L91 88 C91 92, 41 92, 41 88 Z"
          fill="url(#botHead)"
        />
        {/* Right arm */}
        <Ellipse cx="88" cy="76" rx="8" ry="6" fill="#E6F1FF" />

        {/* Robot head */}
        <Rect x="36" y="16" width="60" height="48" rx="22" fill="url(#botHead)" />

        {/* Face visor */}
        <Rect x="43" y="25" width="46" height="30" rx="14" fill="url(#botVisor)" />

        {/* Happy glowing eyes */}
        <Path
          d="M52 39 Q56 33 60 39"
          stroke="#43D9FF"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M72 39 Q76 33 80 39"
          stroke="#43D9FF"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        {/* Cute smile */}
        <Path
          d="M61 45 Q66 50 71 45"
          stroke="#43D9FF"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />

        {/* Paytm tablet held by bot */}
        <Rect
          x="18"
          y="58"
          width="46"
          height="32"
          rx="7"
          fill="url(#tabletGrad)"
          stroke="#4CB8FF"
          strokeWidth="1.2"
        />
        {/* Tablet top cyan bar */}
        <Rect x="24" y="64" width="14" height="3" rx="1.5" fill="#00C8FF" />
        {/* Paytm text on tablet */}
        <SvgText
          x="41"
          y="79"
          fill="#FFFFFF"
          fontSize="10"
          fontWeight="800"
          textAnchor="middle"
        >
          Paytm
        </SvgText>
        {/* Left hand holding tablet */}
        <Circle cx="63" cy="74" r="5.5" fill="#F4F9FF" />
      </Svg>
    </Animated.View>
  );
}

export function LoanSaathiHero({
  loanMode,
  onChangeLoanMode,
  onClearChat,
  applicationId,
  workflowStep,
  clearLabel,
}: LoanSaathiHeroProps) {
  return (
    <View style={styles.outerWrap}>
      <LinearGradient
        colors={['#0B49B8', '#062068', '#09348E']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        {/* Decorative soft light arcs */}
        <View style={styles.glowTopLeft} pointerEvents="none" />
        <View style={styles.glowBottomRight} pointerEvents="none" />
        <View style={styles.curveRibbon} pointerEvents="none" />

        {/* Main Hero Row: Title + Mascot */}
        <View style={styles.heroTopRow}>
          <View style={styles.heroTextCol}>
            <View style={styles.titleRow}>
              <View style={styles.sparkleWrap}>
                <Sparkles size={20} color="#3AC8FF" strokeWidth={2.2} />
              </View>
              <Text style={styles.titleMain} numberOfLines={1}>
                LoanSaathi{' '}
                <Text style={styles.titleAi}>AI</Text>
              </Text>
            </View>

            <Text style={styles.subtitle} numberOfLines={1}>
              {loanMode === 'customer'
                ? 'Your personal loan assistant'
                : 'Your merchant business loan assistant'}
            </Text>

            <View style={styles.taglineRow}>
              <Text style={styles.tagline}>
                {applicationId
                  ? `App ${applicationId.slice(-6)} • ${workflowStep.replace(/_/g, ' ')}`
                  : 'Ask  •  Apply  •  Get Help'}
              </Text>
            </View>
          </View>

          <LoanSaathiMascot />
        </View>

        {/* Bottom Controls: Customer / Merchant Segmented Toggle + Clear Chat */}
        <View style={styles.controlsRow}>
          <View style={styles.segmentWrap}>
            <Pressable
              onPress={() => {
                haptics.light();
                onChangeLoanMode('customer');
              }}
              style={({ pressed }) => [
                styles.segmentBtn,
                loanMode === 'customer' && styles.segmentBtnActive,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: loanMode === 'customer' }}
              accessibilityLabel="Customer loan mode"
            >
              <User
                size={14}
                strokeWidth={2.2}
                color={loanMode === 'customer' ? '#062068' : 'rgba(255,255,255,0.85)'}
              />
              <Text
                style={[
                  styles.segmentText,
                  loanMode === 'customer' && styles.segmentTextActive,
                ]}
              >
                Customer
              </Text>
            </Pressable>

            <View style={styles.segmentDivider} />

            <Pressable
              onPress={() => {
                haptics.light();
                onChangeLoanMode('merchant');
              }}
              style={({ pressed }) => [
                styles.segmentBtn,
                loanMode === 'merchant' && styles.segmentBtnActive,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: loanMode === 'merchant' }}
              accessibilityLabel="Merchant loan mode"
            >
              <Store
                size={14}
                strokeWidth={2.2}
                color={loanMode === 'merchant' ? '#062068' : 'rgba(255,255,255,0.85)'}
              />
              <Text
                style={[
                  styles.segmentText,
                  loanMode === 'merchant' && styles.segmentTextActive,
                ]}
              >
                Merchant
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => {
              haptics.light();
              onClearChat();
            }}
            style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={clearLabel}
          >
            <Trash2 size={15} strokeWidth={2} color="rgba(255,255,255,0.9)" />
          </Pressable>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 6,
  },
  heroCard: {
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    overflow: 'hidden',
    shadowColor: '#061B5A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 6,
  },
  glowTopLeft: {
    position: 'absolute',
    top: -42,
    left: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(0, 184, 245, 0.2)',
  },
  glowBottomRight: {
    position: 'absolute',
    bottom: -45,
    right: -25,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(58, 200, 255, 0.16)',
  },
  curveRibbon: {
    position: 'absolute',
    bottom: -18,
    left: -20,
    right: -20,
    height: 54,
    borderTopLeftRadius: 120,
    borderTopRightRadius: 120,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  heroTextCol: {
    flex: 1,
    paddingRight: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sparkleWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(58, 200, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(58, 200, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleMain: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  titleAi: {
    color: '#67C6FF',
    fontWeight: '800',
  },
  subtitle: {
    color: 'rgba(235, 244, 255, 0.92)',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
    marginLeft: 38,
  },
  taglineRow: {
    marginTop: 3,
    marginLeft: 38,
  },
  tagline: {
    color: 'rgba(182, 214, 255, 0.85)',
    fontSize: 11.5,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  mascotWrap: {
    width: 112,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -6,
    marginBottom: -8,
    marginRight: -6,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 10,
  },
  segmentWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingLeft: 18,
  },
  segmentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.11)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    minWidth: 108,
  },
  segmentBtnActive: {
    backgroundColor: '#EBF4FF',
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentDivider: {
    width: 1,
    height: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  segmentText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12.5,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#062068',
  },
  clearBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
});
