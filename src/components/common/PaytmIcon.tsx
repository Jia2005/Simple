import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

export type PaytmIconName =
  | 'mobile-recharge'
  | 'fastag'
  | 'electricity'
  | 'dth'
  | 'credit-card'
  | 'mobile-postpaid'
  | 'loan-emi'
  | 'broadband'
  | 'flight'
  | 'bus'
  | 'train'
  | 'hotel'
  | 'gold'
  | 'silver'
  | 'mutual-fund'
  | 'ipo'
  | 'loan'
  | 'postpaid'
  | 'car-insurance'
  | 'deals'
  | 'vouchers'
  | 'cashback'
  | 'all-services';

interface PaytmIconProps {
  name: PaytmIconName;
  size?: number;
}

export function PaytmVectorIcon({ name, size = 34 }: PaytmIconProps) {
  const { isDark } = useThemeColors();
  const stroke = isDark ? '#E2E8F0' : '#0B3578';
  const fill = isDark ? '#1E3A5F' : '#CDE8FF';
  const accent = '#00BAF2';

  switch (name) {
    case 'mobile-recharge':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Rect x="10" y="4" width="16" height="28" rx="3" fill={fill} stroke={stroke} strokeWidth="1.7" />
          <Line x1="15" y1="7.5" x2="21" y2="7.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <Path d="M19 12L15 18.5H18.5L17 24L21.5 17H18L19 12Z" fill={stroke} />
        </Svg>
      );

    case 'fastag':
      return (
        <Svg width={size + 4} height={size} viewBox="0 0 40 36" fill="none">
          {/* FASTag tricolor ribbon */}
          <Rect x="9" y="3" width="22" height="5.5" rx="2" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="0.8" />
          <Path d="M10 4.5H20" stroke="#F97316" strokeWidth="2.2" strokeLinecap="round" />
          <Path d="M20 4.5H30" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" />
          <SvgText x="20" y="7.8" fontSize="4.6" fontWeight="800" fill="#0B3578" textAnchor="middle">
            FASTag
          </SvgText>
          {/* Car body */}
          <Path
            d="M11 19L13.5 13.5C14 12.4 15 12 16.2 12H23.8C25 12 26 12.4 26.5 13.5L29 19"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <Rect x="8.5" y="19" width="23" height="8.5" rx="2.5" fill={fill} stroke={stroke} strokeWidth="1.65" />
          <Circle cx="13.5" cy="23.2" r="1.5" fill={stroke} />
          <Circle cx="26.5" cy="23.2" r="1.5" fill={stroke} />
          <Line x1="11.5" y1="27.5" x2="11.5" y2="30.5" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="28.5" y1="27.5" x2="28.5" y2="30.5" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </Svg>
      );

    case 'electricity':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Path
            d="M18 5C12.8 5 9 8.8 9 13.8C9 17.1 10.9 19.6 12.8 21.6C13.5 22.3 14 23.4 14 24.5V25.5H22V24.5C22 23.4 22.5 22.3 23.2 21.6C25.1 19.6 27 17.1 27 13.8C27 8.8 23.2 5 18 5Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <Path d="M18.8 10.5L15.6 15.5H18.4L17.2 20L20.8 14.5H18L18.8 10.5Z" fill={stroke} />
          <Line x1="14.5" y1="28.2" x2="21.5" y2="28.2" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
          <Line x1="16" y1="31" x2="20" y2="31" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
        </Svg>
      );

    case 'dth':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Path
            d="M11 11C15.5 6.5 23 14 18.5 18.5L26 26C21 29.5 12.5 27.5 8.5 22.5C5.5 18.8 6.5 13 11 11Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <Line x1="18.5" y1="18.5" x2="24" y2="13" stroke={stroke} strokeWidth="1.65" strokeLinecap="round" />
          <Circle cx="24.5" cy="12.5" r="1.8" fill={accent} stroke={stroke} strokeWidth="1.3" />
          <Path d="M25 7.5C27.5 8 29 9.5 29.5 12" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <Line x1="11" y1="31" x2="24" y2="31" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <Line x1="17.5" y1="26.5" x2="17.5" y2="31" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </Svg>
      );

    case 'credit-card':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Rect x="4.5" y="9" width="27" height="18" rx="3" fill={fill} stroke={stroke} strokeWidth="1.7" />
          <Line x1="4.5" y1="14.5" x2="31.5" y2="14.5" stroke={stroke} strokeWidth="2.2" />
          <Rect x="8.5" y="19" width="6" height="4" rx="1" fill="#FFFFFF" stroke={stroke} strokeWidth="1.3" />
          <Line x1="21" y1="21.5" x2="27.5" y2="21.5" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </Svg>
      );

    case 'mobile-postpaid':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Rect x="7" y="5" width="16" height="26" rx="3" fill={fill} stroke={stroke} strokeWidth="1.65" />
          <Line x1="12" y1="8.5" x2="18" y2="8.5" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
          <Rect x="18" y="14" width="12" height="15" rx="2" fill="#FFFFFF" stroke={stroke} strokeWidth="1.5" />
          <SvgText x="24" y="24.5" fontSize="10" fontWeight="800" fill={stroke} textAnchor="middle">
            ₹
          </SvgText>
        </Svg>
      );

    case 'loan-emi':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Rect x="6" y="8" width="24" height="22" rx="3" fill={fill} stroke={stroke} strokeWidth="1.65" />
          <Line x1="6" y1="14" x2="30" y2="14" stroke={stroke} strokeWidth="1.5" />
          <Line x1="12" y1="5" x2="12" y2="10" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <Line x1="24" y1="5" x2="24" y2="10" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <SvgText x="18" y="25.5" fontSize="11.5" fontWeight="800" fill={stroke} textAnchor="middle">
            ₹
          </SvgText>
        </Svg>
      );

    case 'broadband':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Path d="M9 13.5C14 9 22 9 27 13.5" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
          <Path d="M12.5 17.5C15.5 14.8 20.5 14.8 23.5 17.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <Rect x="6" y="22" width="24" height="8" rx="2.5" fill={fill} stroke={stroke} strokeWidth="1.65" />
          <Circle cx="11.5" cy="26" r="1.4" fill={stroke} />
          <Circle cx="16.5" cy="26" r="1.4" fill={accent} />
          <Line x1="22" y1="26" x2="26.5" y2="26" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </Svg>
      );

    case 'flight':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Path
            d="M18 6V16M18 16L6 21V23.5L18 20.5L30 23.5V21L18 16ZM18 20.5V27.5L14 30V31.5L18 30.2L22 31.5V30L18 27.5"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx="18" cy="14" r="2.2" fill={fill} stroke={stroke} strokeWidth="1.5" />
        </Svg>
      );

    case 'bus':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Rect x="8" y="6" width="20" height="22" rx="4" fill={fill} stroke={stroke} strokeWidth="1.7" />
          <Rect x="10.5" y="10" width="15" height="9" rx="1.5" fill="#FFFFFF" stroke={stroke} strokeWidth="1.4" />
          <Circle cx="12.5" cy="23.5" r="1.5" fill={stroke} />
          <Circle cx="23.5" cy="23.5" r="1.5" fill={stroke} />
          <Line x1="11.5" y1="28" x2="11.5" y2="31" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="24.5" y1="28" x2="24.5" y2="31" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </Svg>
      );

    case 'train':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Rect x="9.5" y="5.5" width="17" height="20.5" rx="4.5" fill={fill} stroke={stroke} strokeWidth="1.7" />
          <Rect x="12.5" y="9.5" width="11" height="7" rx="1.5" fill="#FFFFFF" stroke={stroke} strokeWidth="1.4" />
          <Circle cx="13.5" cy="21.5" r="1.4" fill={stroke} />
          <Circle cx="22.5" cy="21.5" r="1.4" fill={stroke} />
          <Line x1="12.5" y1="26.5" x2="9" y2="31.5" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
          <Line x1="23.5" y1="26.5" x2="27" y2="31.5" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
          <Line x1="11" y1="29.5" x2="25" y2="29.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        </Svg>
      );

    case 'hotel':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Rect x="7" y="8" width="16" height="22" rx="2" fill={fill} stroke={stroke} strokeWidth="1.65" />
          <Line x1="11" y1="13" x2="13" y2="13" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
          <Line x1="17" y1="13" x2="19" y2="13" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
          <Line x1="11" y1="18" x2="13" y2="18" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
          <Line x1="17" y1="18" x2="19" y2="18" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
          <Rect x="13" y="24" width="4" height="6" fill="#FFFFFF" stroke={stroke} strokeWidth="1.4" />
          <Path
            d="M26 17C23.8 17 22 18.8 22 21C22 24 26 29 26 29C26 29 30 24 30 21C30 18.8 28.2 17 26 17Z"
            fill={stroke}
          />
          <Circle cx="26" cy="21" r="1.5" fill="#FFFFFF" />
        </Svg>
      );

    case 'gold':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Path d="M12.5 14H23.5L25 20H11L12.5 14Z" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <Path d="M7.5 21H17.5L19 27H6L7.5 21Z" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <Path d="M18.5 21H28.5L30 27H17L18.5 21Z" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <Line x1="18" y1="6.5" x2="18" y2="10" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          <Line x1="12" y1="8.5" x2="14" y2="11" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          <Line x1="24" y1="8.5" x2="22" y2="11" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </Svg>
      );

    case 'silver':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Path d="M8 22L19 11L24 16L13 27L8 22Z" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <Path d="M16 25L24 17L28 21L20 29L16 25Z" fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <Line x1="10" y1="9" x2="10" y2="13" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
          <Line x1="8" y1="11" x2="12" y2="11" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
        </Svg>
      );

    case 'mutual-fund':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Rect x="7" y="21" width="4.5" height="9" rx="1" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <Rect x="15.5" y="16" width="4.5" height="14" rx="1" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <Rect x="24" y="12" width="4.5" height="18" rx="1" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <Path d="M7 15L15 10L21 12L28 6.5" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M24 6.5H28V10.5" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );

    case 'ipo':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Rect x="6" y="12" width="24" height="15" rx="3" fill={fill} stroke={stroke} strokeWidth="1.65" />
          <SvgText x="18" y="22.5" fontSize="9.5" fontWeight="800" fill={stroke} textAnchor="middle">
            IPO
          </SvgText>
          <Line x1="18" y1="6.5" x2="18" y2="9.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <Line x1="12" y1="8" x2="14" y2="10" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
          <Line x1="24" y1="8" x2="22" y2="10" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
        </Svg>
      );

    case 'loan':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Path
            d="M14 9L12.5 6H23.5L22 9M14 9H22C25.5 11.5 27.5 15.8 27.5 21C27.5 26 24 29.5 18 29.5C12 29.5 8.5 26 8.5 21C8.5 15.8 10.5 11.5 14 9Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <SvgText x="18" y="23.5" fontSize="11.5" fontWeight="800" fill={stroke} textAnchor="middle">
            ₹
          </SvgText>
        </Svg>
      );

    case 'postpaid':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Rect x="7.5" y="8" width="21" height="22" rx="3" fill={fill} stroke={stroke} strokeWidth="1.65" />
          <Line x1="13" y1="5.5" x2="13" y2="10" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <Line x1="23" y1="5.5" x2="23" y2="10" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <SvgText x="18" y="24" fontSize="12" fontWeight="800" fill={stroke} textAnchor="middle">
            ₹
          </SvgText>
        </Svg>
      );

    case 'car-insurance':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Path
            d="M9 18L11.5 12C12 11 13 10.5 14.2 10.5H21.8C23 10.5 24 11 24.5 12L27 18"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <Rect x="6.5" y="18" width="23" height="9" rx="2.5" fill={fill} stroke={stroke} strokeWidth="1.65" />
          <Circle cx="11.5" cy="22.5" r="1.5" fill={stroke} />
          <Circle cx="24.5" cy="22.5" r="1.5" fill={stroke} />
          <Line x1="9.5" y1="27" x2="9.5" y2="30" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <Line x1="26.5" y1="27" x2="26.5" y2="30" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </Svg>
      );

    case 'deals':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Path
            d="M7 18.5V8.5C7 7.7 7.7 7 8.5 7H18.5L29 17.5L17.5 29L7 18.5Z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <Circle cx="12.5" cy="12.5" r="1.8" fill={stroke} />
        </Svg>
      );

    case 'vouchers':
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Rect x="6.5" y="14" width="23" height="15" rx="2.5" fill={fill} stroke={stroke} strokeWidth="1.65" />
          <Line x1="18" y1="14" x2="18" y2="29" stroke={stroke} strokeWidth="1.65" />
          <Line x1="6.5" y1="19.5" x2="29.5" y2="19.5" stroke={stroke} strokeWidth="1.65" />
          <Path d="M18 14C14 14 11.5 11.5 13 9.5C14.5 7.8 18 11 18 14Z" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <Path d="M18 14C22 14 24.5 11.5 23 9.5C21.5 7.8 18 11 18 14Z" fill={fill} stroke={stroke} strokeWidth="1.5" />
        </Svg>
      );

    case 'cashback':
      return (
        <Svg width={size + 4} height={size} viewBox="0 0 40 36" fill="none">
          <Rect x="4" y="8" width="32" height="20" rx="4" fill="#0B4696" />
          <SvgText x="20" y="17.5" fontSize="8.5" fontWeight="900" fill="#FFFFFF" textAnchor="middle">
            Cash
          </SvgText>
          <SvgText x="20" y="25" fontSize="8.5" fontWeight="900" fill="#38BDF8" textAnchor="middle">
            Back
          </SvgText>
        </Svg>
      );

    case 'all-services':
    default:
      return (
        <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
          <Rect x="7.5" y="7.5" width="8.5" height="8.5" rx="2.2" fill={fill} stroke={stroke} strokeWidth="1.65" />
          <Rect x="20" y="7.5" width="8.5" height="8.5" rx="2.2" fill={fill} stroke={stroke} strokeWidth="1.65" />
          <Rect x="7.5" y="20" width="8.5" height="8.5" rx="2.2" fill={fill} stroke={stroke} strokeWidth="1.65" />
          <Rect x="20" y="20" width="8.5" height="8.5" rx="2.2" fill={fill} stroke={stroke} strokeWidth="1.65" />
        </Svg>
      );
  }
}

interface PaytmServiceTileProps {
  icon: PaytmIconName;
  label: string;
  onPress: () => void;
}

export function PaytmServiceTile({ icon, label, onPress }: PaytmServiceTileProps) {
  const { colors } = useThemeColors();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPressIn={() => {
        scale.value = withSpring(0.92, { damping: 14, stiffness: 260 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 14, stiffness: 260 });
      }}
      onPress={() => {
        haptics.light();
        onPress();
      }}
      style={styles.tile}
      accessibilityRole="button"
      accessibilityLabel={label.replace('\n', ' ')}
    >
      <Animated.View style={[styles.iconWrap, animStyle]}>
        <PaytmVectorIcon name={icon} size={34} />
      </Animated.View>
      <Text style={[styles.label, { color: colors.textPrimary }]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: '24%',
    alignItems: 'center',
    gap: 7,
  },
  iconWrap: {
    width: 42,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11.8,
    lineHeight: 15.5,
    fontWeight: '500',
    textAlign: 'center',
  },
});
