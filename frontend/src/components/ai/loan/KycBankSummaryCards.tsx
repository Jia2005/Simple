import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as DocumentPicker from 'expo-document-picker';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit3,
  FileText,
  Landmark,
  RefreshCw,
  ShieldCheck,
  User,
  Wallet,
  X,
  Zap,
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
  errorLight: 'rgba(255,75,110,0.08)',
  amber: '#F59E0B',
  amberLight: 'rgba(245,158,11,0.1)',
  white: '#FFFFFF',
  border: 'rgba(79,142,247,0.15)',
  borderStrong: 'rgba(79,142,247,0.35)',
};

// ─── Shared styles ─────────────────────────────────────────────────────────────
const shared = StyleSheet.create({
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: DS.border,
    backgroundColor: DS.white,
    shadowColor: DS.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerTitle: { color: DS.white, fontSize: 15, fontWeight: '700', flex: 1 },
  headerSub: { color: 'rgba(255,255,255,0.6)', fontSize: 11, fontWeight: '500' },
  body: { padding: 16, gap: 14 },
  input: {
    backgroundColor: DS.surface,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: DS.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: DS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  confirmBtn: { borderRadius: 12, overflow: 'hidden' },
  confirmBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    gap: 8,
  },
  confirmBtnText: { color: DS.white, fontSize: 14, fontWeight: '700' },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: DS.surfaceLight,
  },
  statusChipText: { color: DS.navy, fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
});

// ─── DigiLockerKycCard ─────────────────────────────────────────────────────────
export function DigiLockerKycCard({
  props,
  onAction,
}: {
  props: Record<string, any>;
  onAction: (action: 'INITIATE' | 'VERIFY_OTP' | 'SIMULATE_DELAY' | 'SIMULATE_FAIL' | 'RETRY', otp?: string) => void;
}) {
  const status: string = props.kyc_status || 'NOT_STARTED';
  const [otp, setOtp] = useState('123456');

  // Shield animation
  const shieldScale = useSharedValue(1);
  useEffect(() => {
    if (status === 'PROCESSING') {
      shieldScale.value = withRepeat(
        withSequence(withTiming(1.1, { duration: 500 }), withTiming(1, { duration: 500 })),
        -1,
        true
      );
    } else {
      shieldScale.value = withSpring(1);
    }
  }, [status, shieldScale]);
  const shieldStyle = useAnimatedStyle(() => ({ transform: [{ scale: shieldScale.value }] }));

  const statusColor =
    status === 'VERIFIED' ? DS.success
    : status === 'FAILED' || status === 'EXPIRED' ? DS.error
    : status === 'DELAYED' ? DS.amber
    : DS.blue;

  const statusBg =
    status === 'VERIFIED' ? DS.successLight
    : status === 'FAILED' || status === 'EXPIRED' ? DS.errorLight
    : status === 'DELAYED' ? DS.amberLight
    : DS.surfaceLight;

  return (
    <View style={shared.card}>
      <LinearGradient colors={[DS.navy, DS.navyDark]} style={shared.header}>
        <Animated.View style={shieldStyle}>
          <ShieldCheck size={20} color={statusColor} />
        </Animated.View>
        <Text style={shared.headerTitle}>DigiLocker KYC</Text>
        <View style={[shared.statusChip, { backgroundColor: `${statusColor}20` }]}>
          <Text style={[shared.statusChipText, { color: statusColor }]}>{status.replace('_', ' ')}</Text>
        </View>
      </LinearGradient>

      <View style={shared.body}>
        <Text style={{ color: DS.textMuted, fontSize: 12, lineHeight: 17 }}>
          {props.demo_disclaimer || 'Demo journey only — no real DigiLocker or Aadhaar OTP verification is performed.'}
        </Text>

        {status === 'NOT_STARTED' && (
          <Pressable onPress={() => onAction('INITIATE')} style={shared.confirmBtn}>
            <LinearGradient colors={[DS.blue, '#3A77E8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={shared.confirmBtnGrad}>
              <ShieldCheck size={16} color={DS.white} />
              <Text style={shared.confirmBtnText}>Connect DigiLocker (Demo)</Text>
            </LinearGradient>
          </Pressable>
        )}

        {(status === 'INITIATED' || status === 'OTP_PENDING') && (
          <View style={{ gap: 10 }}>
            <View style={{ backgroundColor: DS.surfaceLight, borderRadius: 10, padding: 12, gap: 4 }}>
              <Text style={{ color: DS.navy, fontWeight: '700', fontSize: 13 }}>
                ✅ Simulated redirect authorised
              </Text>
              <Text style={{ color: DS.textMuted, fontSize: 12 }}>
                Enter the demo OTP below (any 6 digits — try 123456)
              </Text>
            </View>

            {/* OTP boxes */}
            <TextInput
              value={otp}
              onChangeText={(v) => setOtp(v.replace(/\D/g, '').slice(0, 6))}
              keyboardType="numeric"
              placeholder="123456"
              placeholderTextColor={DS.textMuted}
              style={[shared.input, { textAlign: 'center', letterSpacing: 8, fontSize: 20, fontWeight: '800' }]}
            />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => onAction('VERIFY_OTP', otp)} style={[shared.confirmBtn, { flex: 1 }]}>
                <LinearGradient colors={[DS.success, '#00A87A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={shared.confirmBtnGrad}>
                  <Text style={shared.confirmBtnText}>Verify OTP</Text>
                </LinearGradient>
              </Pressable>
              <Pressable
                onPress={() => onAction('SIMULATE_DELAY')}
                style={{ padding: 13, borderRadius: 12, borderWidth: 1.5, borderColor: DS.amber, alignItems: 'center', justifyContent: 'center' }}
              >
                <Clock size={16} color={DS.amber} />
              </Pressable>
            </View>
          </View>
        )}

        {(status === 'DELAYED' || status === 'FAILED' || status === 'EXPIRED') && (
          <View style={{ backgroundColor: DS.amberLight, borderRadius: 12, padding: 14, gap: 10, borderWidth: 1, borderColor: DS.amber }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Clock size={16} color={DS.amber} />
              <Text style={{ color: DS.navy, fontWeight: '700', fontSize: 13, flex: 1 }}>
                KYC {status} — application preserved
              </Text>
            </View>
            <Text style={{ color: DS.textMuted, fontSize: 12 }}>
              Retry without losing progress. Your data is safe.
            </Text>
            <Pressable onPress={() => onAction('RETRY')} style={shared.confirmBtn}>
              <LinearGradient colors={[DS.blue, '#3A77E8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={shared.confirmBtnGrad}>
                <RefreshCw size={14} color={DS.white} />
                <Text style={shared.confirmBtnText}>Retry KYC</Text>
              </LinearGradient>
            </Pressable>
          </View>
        )}

        {status === 'VERIFIED' && (
          <View style={{ backgroundColor: DS.successLight, borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: DS.success }}>
            <CheckCircle2 size={20} color={DS.success} />
            <Text style={{ color: DS.success, fontWeight: '800', fontSize: 14, flex: 1 }}>
              DigiLocker KYC Verified ✓
            </Text>
          </View>
        )}

        {status === 'PROCESSING' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
            <ActivityIndicator color={DS.blue} size="small" />
            <Text style={{ color: DS.blue, fontWeight: '600', fontSize: 13 }}>Verifying with DigiLocker…</Text>
          </View>
        )}
      </View>
    </View>
  );
}

// ─── SelfieCaptureCard ─────────────────────────────────────────────────────────
export function SelfieCaptureCard({
  props,
  onCapture,
}: {
  props: Record<string, any>;
  onCapture: (simulateFailure?: boolean, imageBase64?: string) => Promise<boolean> | void;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [showCamera, setShowCamera] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [previewBase64, setPreviewBase64] = useState<string | undefined>(undefined);
  const [validating, setValidating] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const cameraRef = useRef<CameraView>(null);

  const status: string = props.selfie_status || 'NOT_STARTED';

  const handleCapture = async () => {
    if (!cameraRef.current) return;
    setCamError(null);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.6,
        base64: true,
        skipProcessing: true,
      });
      if (photo?.uri) {
        setPreviewUri(photo.uri);
        setPreviewBase64(photo.base64 ?? undefined);
      }
    } catch {
      setCamError('Could not capture photo. Try again.');
    }
  };

  const handleSubmitCaptured = async () => {
    setValidating(true);
    setCamError(null);
    try {
      const ok = await onCapture(false, previewBase64);
      if (ok !== false) {
        setSubmitted(true);
        setShowCamera(false);
        setPreviewUri(null);
      } else {
        setCamError('Selfie failed clarity/lighting check. Please retake.');
        setPreviewUri(null);
      }
    } finally {
      setValidating(false);
    }
  };

  return (
    <View style={shared.card}>
      <LinearGradient colors={[DS.navy, DS.accent]} style={shared.header}>
        <Camera size={18} color={DS.blue} />
        <Text style={shared.headerTitle}>Selfie Verification</Text>
        <Text style={shared.headerSub}>Quick identity check</Text>
      </LinearGradient>

      {/* Full-screen Camera Popup Modal */}
      <Modal
        visible={showCamera}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => {
          if (!validating) {
            setShowCamera(false);
            setPreviewUri(null);
          }
        }}
      >
        <View style={selfieStyles.modalRoot}>
          <LinearGradient colors={[DS.navy, DS.navyDark]} style={selfieStyles.modalHeader}>
            <Text style={selfieStyles.modalTitle}>Selfie Verification</Text>
            <Pressable
              disabled={validating}
              onPress={() => {
                setShowCamera(false);
                setPreviewUri(null);
              }}
              style={selfieStyles.modalCloseBtn}
            >
              <X size={20} color={DS.white} />
            </Pressable>
          </LinearGradient>

          {!previewUri ? (
            <View style={{ flex: 1 }}>
              <CameraView ref={cameraRef} style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 32 }} facing="front">
                <View style={selfieStyles.modalOval} />
                <Text style={selfieStyles.cameraHint}>Center your face inside the oval</Text>
              </CameraView>
              <View style={selfieStyles.camBtns}>
                <Pressable
                  onPress={() => {
                    setShowCamera(false);
                    setPreviewUri(null);
                  }}
                  style={selfieStyles.camSecBtn}
                >
                  <X size={16} color={DS.navy} />
                  <Text style={selfieStyles.camSecBtnText}>Cancel</Text>
                </Pressable>
                <Pressable onPress={() => void handleCapture()} style={selfieStyles.camBtn}>
                  <LinearGradient colors={[DS.blue, '#3A77E8']} style={selfieStyles.camBtnGrad}>
                    <Camera size={18} color={DS.white} />
                    <Text style={shared.confirmBtnText}>Capture</Text>
                  </LinearGradient>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={{ flex: 1 }}>
              <Image source={{ uri: previewUri }} style={{ flex: 1, resizeMode: 'cover' }} />
              {camError && (
                <View style={{ backgroundColor: DS.errorLight, padding: 12 }}>
                  <Text style={{ color: DS.error, fontWeight: '700', textAlign: 'center' }}>{camError}</Text>
                </View>
              )}
              <View style={selfieStyles.camBtns}>
                <Pressable
                  disabled={validating}
                  onPress={() => {
                    setPreviewUri(null);
                    setCamError(null);
                  }}
                  style={selfieStyles.camSecBtn}
                >
                  <RefreshCw size={16} color={DS.navy} />
                  <Text style={selfieStyles.camSecBtnText}>Retake</Text>
                </Pressable>
                <Pressable
                  disabled={validating}
                  onPress={() => void handleSubmitCaptured()}
                  style={selfieStyles.camBtn}
                >
                  <LinearGradient colors={[DS.success, '#00A87A']} style={selfieStyles.camBtnGrad}>
                    {validating ? (
                      <ActivityIndicator size="small" color={DS.white} />
                    ) : (
                      <CheckCircle2 size={18} color={DS.white} />
                    )}
                    <Text style={shared.confirmBtnText}>
                      {validating ? 'Validating…' : 'Submit Selfie'}
                    </Text>
                  </LinearGradient>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>

      <View style={shared.body}>
        {!submitted && status !== 'VERIFIED' && (
          <>
            <View style={selfieStyles.avatarCircle}>
              <User size={48} color={DS.blue} />
              <Text style={selfieStyles.avatarHint}>Face this way 😊</Text>
            </View>

            <Text style={{ color: DS.textMuted, fontSize: 12, textAlign: 'center', lineHeight: 17 }}>
              A quick face capture confirms your identity and checks photo clarity automatically.
            </Text>

            <View style={{ gap: 10 }}>
              <Pressable
                onPress={async () => {
                  if (!permission?.granted) {
                    const p = await requestPermission();
                    if (!p.granted) {
                      setCamError('Camera permission denied.');
                      return;
                    }
                  }
                  setPreviewUri(null);
                  setCamError(null);
                  setShowCamera(true);
                }}
                style={shared.confirmBtn}
              >
                <LinearGradient colors={[DS.blue, '#3A77E8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={shared.confirmBtnGrad}>
                  <Camera size={16} color={DS.white} />
                  <Text style={shared.confirmBtnText}>Open Camera</Text>
                </LinearGradient>
              </Pressable>

              <Pressable
                onPress={() => {
                  setSubmitted(true);
                  void onCapture(false);
                }}
                style={[shared.confirmBtn, { borderWidth: 1.5, borderColor: DS.border }]}
              >
                <View style={[shared.confirmBtnGrad, { backgroundColor: DS.surface }]}>
                  <Zap size={14} color={DS.blue} />
                  <Text style={{ color: DS.blue, fontWeight: '700', fontSize: 14 }}>Simulate Demo Selfie</Text>
                </View>
              </Pressable>
            </View>
          </>
        )}

        {(submitted || status === 'VERIFIED') && (
          <View style={{ backgroundColor: DS.successLight, borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: DS.success }}>
            <CheckCircle2 size={20} color={DS.success} />
            <Text style={{ color: DS.success, fontWeight: '800', fontSize: 14, flex: 1 }}>
              Selfie Submitted & Verified ✓
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const selfieStyles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    backgroundColor: DS.navyDark,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
  },
  modalTitle: {
    color: DS.white,
    fontSize: 17,
    fontWeight: '700',
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOval: {
    position: 'absolute',
    top: '18%',
    alignSelf: 'center',
    width: 220,
    height: 280,
    borderRadius: 140,
    borderWidth: 3,
    borderColor: 'rgba(79,142,247,0.85)',
    backgroundColor: 'transparent',
  },
  cameraCard: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: DS.navy,
    gap: 0,
  },
  cameraPreview: {
    height: 300,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 20,
  },
  ovalOverlay: {
    position: 'absolute',
    top: 30,
    alignSelf: 'center',
    width: 160,
    height: 200,
    borderRadius: 100,
    borderWidth: 3,
    borderColor: 'rgba(79,142,247,0.8)',
    backgroundColor: 'transparent',
  },
  cameraHint: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  camBtns: { flexDirection: 'row', gap: 10, padding: 14 },
  camBtn: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  camBtnGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 13, gap: 8 },
  camSecBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 13, borderRadius: 12, backgroundColor: DS.surface },
  camSecBtnText: { color: DS.navy, fontWeight: '700', fontSize: 14 },
  avatarCircle: { alignSelf: 'center', width: 110, height: 110, borderRadius: 55, backgroundColor: DS.surfaceLight, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: DS.borderStrong, gap: 4 },
  avatarHint: { color: DS.textMuted, fontSize: 10, textAlign: 'center' },
});

// ─── BankAccountSelectorCard ───────────────────────────────────────────────────
export function BankAccountSelectorCard({
  props,
  onSelectLinked,
  onSubmitManual,
  onUploadBankDoc,
}: {
  props: Record<string, any>;
  onSelectLinked: (id: string) => void;
  onSubmitManual: (payload: any) => void;
  onUploadBankDoc: (uri: string, name: string, mimeType: string) => Promise<Record<string, any> | null>;
}) {
  const accounts: any[] = props.accounts || [];
  const [showNewAccount, setShowNewAccount] = useState<boolean>(accounts.length === 0);
  const [holderName, setHolderName] = useState('');
  const [bankName, setBankName] = useState('');
  const [accNo, setAccNo] = useState('');
  const [confirmAccNo, setConfirmAccNo] = useState('');
  const [ifsc, setIfsc] = useState('');

  const accMatch = accNo.length > 0 && confirmAccNo.length > 0 && accNo === confirmAccNo;
  const bankColors = ['#003087', '#0070BA', '#E60012', '#1D6EC5', '#00704A'];

  return (
    <View style={shared.card}>
      <LinearGradient colors={[DS.navy, DS.navyDark]} style={shared.header}>
        <Landmark size={18} color={DS.blue} />
        <Text style={shared.headerTitle}>Bank Account for Disbursement</Text>
      </LinearGradient>

      <View style={shared.body}>
        {!showNewAccount && accounts.length > 0 && (
          <View style={{ gap: 10 }}>
            {accounts.map((acc, idx) => (
              <Pressable
                key={acc.id}
                onPress={() => onSelectLinked(acc.id)}
                style={bankStyles.linkedCard}
              >
                <View style={[bankStyles.bankLogo, { backgroundColor: bankColors[idx % bankColors.length] }]}>
                  <Text style={bankStyles.bankLogoText}>
                    {(acc.bank_name || 'BK').slice(0, 2).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={bankStyles.bankName}>{acc.bank_name || 'Unknown Bank'}</Text>
                  <Text style={bankStyles.bankMasked}>{acc.masked_number || 'XX•••XXXX'} · {acc.account_type || 'Savings'}</Text>
                </View>
                {acc.is_primary && (
                  <View style={bankStyles.primaryBadge}>
                    <Text style={bankStyles.primaryBadgeText}>Primary</Text>
                  </View>
                )}
                <ChevronRight size={16} color={DS.blue} />
              </Pressable>
            ))}

            <Pressable
              onPress={() => setShowNewAccount(true)}
              style={[bankStyles.uploadOpt, { justifyContent: 'center', marginTop: 4 }]}
            >
              <Text style={{ color: DS.blue, fontWeight: '700', fontSize: 13 }}>
                + Add New Bank Account
              </Text>
            </Pressable>
          </View>
        )}

        {showNewAccount && (
          <View style={{ gap: 12 }}>
            {accounts.length > 0 && (
              <Pressable onPress={() => setShowNewAccount(false)}>
                <Text style={{ color: DS.blue, fontSize: 12, fontWeight: '700' }}>
                  ← Back to Linked Accounts
                </Text>
              </Pressable>
            )}

            {/* Upload Passbook / Cancelled Cheque at top */}
            <Text style={{ color: DS.navy, fontWeight: '700', fontSize: 13 }}>
              Upload Passbook or Cancelled Cheque
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[
                { label: 'Passbook', type: 'passbook' },
                { label: 'Cancelled Cheque', type: 'cheque' },
              ].map((opt) => (
                <Pressable
                  key={opt.type}
                  onPress={async () => {
                    const res = await DocumentPicker.getDocumentAsync({ type: ['image/*', 'application/pdf'], copyToCacheDirectory: true });
                    if (res.canceled || !res.assets?.[0]) return;
                    const a = res.assets[0];
                    const extracted = await onUploadBankDoc(a.uri, a.name || `${opt.type}.pdf`, a.mimeType || 'application/pdf');
                    if (extracted?.account_holder) setHolderName(extracted.account_holder);
                    if (extracted?.account_number) {
                      setAccNo(extracted.account_number);
                      setConfirmAccNo(extracted.account_number);
                    }
                    if (extracted?.ifsc) setIfsc(extracted.ifsc);
                  }}
                  style={[bankStyles.uploadOpt, { flex: 1, padding: 10 }]}
                >
                  <FileText size={15} color={DS.blue} />
                  <Text style={{ color: DS.navy, fontWeight: '700', fontSize: 12 }} numberOfLines={1}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* OR Divider */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 2 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: DS.border }} />
              <Text style={{ color: DS.textMuted, fontSize: 11, fontWeight: '800' }}>OR</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: DS.border }} />
            </View>

            {/* Manual details below */}
            {[
              { label: 'Account Holder Name', val: holderName, set: setHolderName, kbt: 'default' as any },
              { label: 'Bank Name', val: bankName, set: setBankName, kbt: 'default' as any },
              { label: 'Account Number', val: accNo, set: setAccNo, kbt: 'numeric' as any },
              { label: 'Confirm Account Number', val: confirmAccNo, set: setConfirmAccNo, kbt: 'numeric' as any },
              { label: 'IFSC Code', val: ifsc, set: setIfsc, kbt: 'default' as any },
            ].map(({ label, val, set, kbt }) => (
              <View key={label} style={{ gap: 4 }}>
                <Text style={{ color: DS.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Text>
                <TextInput
                  value={val}
                  onChangeText={set}
                  placeholder={label}
                  placeholderTextColor={DS.textMuted}
                  keyboardType={kbt}
                  autoCapitalize={label.includes('IFSC') ? 'characters' : 'words'}
                  style={[shared.input, label.includes('Account') && { letterSpacing: 2 }]}
                />
              </View>
            ))}
            {accNo.length > 4 && confirmAccNo.length > 4 && !accMatch && (
              <Text style={{ color: DS.error, fontSize: 11, fontWeight: '600' }}>Account numbers do not match</Text>
            )}
            <Pressable
              onPress={() => onSubmitManual({ source: 'MANUAL', account_holder: holderName, bank_name: bankName, account_number: accNo, confirm_account_number: confirmAccNo, ifsc })}
              disabled={!holderName.trim() || !bankName.trim() || !accMatch || ifsc.length < 11}
              style={[shared.confirmBtn, (!holderName || !accMatch || ifsc.length < 11) && { opacity: 0.4 }]}
            >
              <LinearGradient colors={[DS.blue, '#3A77E8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={shared.confirmBtnGrad}>
                <Text style={shared.confirmBtnText}>Save Bank Details</Text>
              </LinearGradient>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const bankStyles = StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: DS.surface, borderBottomWidth: 1, borderColor: DS.border },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: DS.blue },
  tabText: { color: DS.textMuted, fontSize: 12, fontWeight: '700' },
  tabTextActive: { color: DS.blue },
  linkedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: DS.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1.5,
    borderColor: DS.border,
  },
  bankLogo: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  bankLogoText: { color: DS.white, fontWeight: '800', fontSize: 14 },
  bankName: { color: DS.navy, fontWeight: '700', fontSize: 14 },
  bankMasked: { color: DS.textMuted, fontSize: 12, marginTop: 2 },
  primaryBadge: { backgroundColor: DS.surfaceLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  primaryBadgeText: { color: DS.blue, fontSize: 10, fontWeight: '800' },
  uploadOpt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: DS.surfaceLight,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: DS.border,
  },
});

// ─── ApplicationSummaryCard ────────────────────────────────────────────────────
export function ApplicationSummaryCard({
  props,
  onSubmitApplication,
  onChangeDetails,
}: {
  props: Record<string, any>;
  onSubmitApplication: () => void;
  onChangeDetails: () => void;
}) {
  const [tab, setTab] = useState<'applicant' | 'verification' | 'loan'>('applicant');
  const app = props.applicant || {};
  const ver = props.verification || {};
  const loan = props.loan_details || {};

  return (
    <View style={shared.card}>
      <LinearGradient colors={[DS.navy, DS.navyDark]} style={shared.header}>
        <Wallet size={18} color={DS.blue} />
        <Text style={shared.headerTitle}>Application Summary</Text>
        <Text style={shared.headerSub}>Review before submitting</Text>
      </LinearGradient>

      {/* Tabs */}
      <View style={summaryStyles.tabs}>
        {[
          { key: 'applicant', label: 'Applicant' },
          { key: 'verification', label: 'Verification' },
          { key: 'loan', label: 'Loan Terms' },
        ].map((t) => (
          <Pressable
            key={t.key}
            onPress={() => setTab(t.key as any)}
            style={[summaryStyles.tab, tab === t.key && summaryStyles.tabActive]}
          >
            <Text style={[summaryStyles.tabText, tab === t.key && summaryStyles.tabTextActive]}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={shared.body}>
        {tab === 'applicant' && (
          <View style={{ gap: 10 }}>
            {[
              { label: 'Full Name', value: app.full_name },
              { label: 'Email', value: app.email },
              { label: 'Employment', value: app.employment_type === 'SALARIED' ? 'Salaried' : 'Self-Employed' },
              { label: 'Employer / Business', value: app.employer_or_business },
              { label: 'Annual Income', value: formatINR(Number(app.annual_income || 0)) },
              { label: 'Address', value: app.address },
              { label: 'PIN Code', value: app.pin_code },
              { label: 'Loan Purpose', value: app.loan_purpose },
            ].map((r) => r.value ? <SummaryRow key={r.label} label={r.label} value={r.value} /> : null)}
          </View>
        )}

        {tab === 'verification' && (
          <View style={{ gap: 10 }}>
            {[
              { label: 'PAN', value: ver.pan_status },
              { label: 'Aadhaar / DigiLocker', value: ver.aadhaar_digilocker_status },
              { label: 'Selfie', value: ver.selfie_status },
              { label: 'Bank Account', value: ver.bank_account_status },
            ].map((r) => r.value ? <SummaryRow key={r.label} label={r.label} value={r.value} verified /> : null)}
          </View>
        )}

        {tab === 'loan' && (
          <View style={{ gap: 10 }}>
            {[
              { label: 'Lender', value: loan.lender_name },
              { label: 'Loan Amount', value: formatINR(Number(loan.loan_amount || 0)) },
              { label: 'Tenure', value: `${loan.tenure_months} months` },
              { label: 'Interest Rate', value: `${loan.interest_rate}% p.a.` },
              { label: 'Processing Fee', value: formatINR(Number(loan.processing_fee || 0)) },
              { label: 'GST', value: formatINR(Number(loan.gst || 0)) },
              { label: 'Net Disbursal', value: formatINR(Number(loan.net_disbursal || 0)) },
              { label: 'Monthly EMI', value: formatINR(Number(loan.monthly_emi || 0)), bold: true },
              { label: 'Total Interest', value: formatINR(Number(loan.total_interest || 0)) },
              { label: 'Total Repayment', value: formatINR(Number(loan.total_repayment || 0)) },
              { label: 'First EMI Date', value: loan.first_emi_date },
            ].map((r) => r.value ? <SummaryRow key={r.label} label={r.label} value={r.value} bold={r.bold} /> : null)}
          </View>
        )}

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
          <Pressable
            onPress={onChangeDetails}
            style={[summaryStyles.changeBtn]}
          >
            <Edit3 size={14} color={DS.navy} />
            <Text style={summaryStyles.changeBtnText}>Edit</Text>
          </Pressable>
          <Pressable onPress={onSubmitApplication} style={[shared.confirmBtn, { flex: 1 }]}>
            <LinearGradient colors={[DS.success, '#00A87A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={shared.confirmBtnGrad}>
              <Text style={shared.confirmBtnText}>Submit & Disburse ₹</Text>
              <ChevronRight size={16} color={DS.white} />
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function SummaryRow({ label, value, bold, verified }: { label: string; value: string; bold?: boolean; verified?: boolean }) {
  return (
    <View style={summaryStyles.row}>
      <Text style={summaryStyles.rowLabel}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1, justifyContent: 'flex-end' }}>
        {verified && <CheckCircle2 size={12} color={DS.success} />}
        <Text style={[summaryStyles.rowValue, bold && { fontWeight: '800', color: DS.navy }]} numberOfLines={2}>
          {value}
        </Text>
      </View>
    </View>
  );
}

const summaryStyles = StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: DS.surface, borderBottomWidth: 1, borderColor: DS.border },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: DS.blue },
  tabText: { color: DS.textMuted, fontSize: 12, fontWeight: '700' },
  tabTextActive: { color: DS.blue },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  rowLabel: { color: DS.textMuted, fontSize: 12, flex: 0.9 },
  rowValue: { color: DS.text, fontSize: 12, fontWeight: '600', textAlign: 'right' },
  changeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5, borderColor: DS.border },
  changeBtnText: { color: DS.navy, fontWeight: '700', fontSize: 13 },
});

// ─── DisbursementLoaderCard ────────────────────────────────────────────────────
export function DisbursementLoaderCard() {
  const stages = [
    'Verifying application details…',
    'Contacting lender partner…',
    'Processing disbursal…',
    'Initiating bank transfer…',
    'Almost done…',
  ];
  const [stageIdx, setStageIdx] = useState(0);
  const maxStage = stages.length - 1;

  useEffect(() => {
    if (stageIdx >= maxStage) return;
    const t = setTimeout(() => setStageIdx((i) => i + 1), 900);
    return () => clearTimeout(t);
  }, [stageIdx, maxStage]);

  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming((stageIdx + 1) / stages.length, { duration: 800 });
  }, [stageIdx, progress, stages.length]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View style={[shared.card, { overflow: 'hidden' }]}>
      <LinearGradient colors={[DS.navy, DS.navyDark]} style={shared.header}>
        {stageIdx < maxStage ? (
          <ActivityIndicator color={DS.blue} size="small" />
        ) : (
          <CheckCircle2 size={18} color={DS.success} />
        )}
        <Text style={shared.headerTitle}>
          {stageIdx < maxStage ? 'Disbursing your loan…' : 'Disbursal complete!'}
        </Text>
      </LinearGradient>

      <View style={shared.body}>
        {/* Progress bar */}
        <View style={loaderStyles.track}>
          <Animated.View style={[loaderStyles.fill, barStyle]} />
        </View>

        <Text style={loaderStyles.stage}>{stages[stageIdx]}</Text>

        {/* Step checks */}
        {stages.map((s, i) => (
          <View key={s} style={loaderStyles.stageRow}>
            {i <= stageIdx ? (
              <CheckCircle2 size={14} color={DS.success} />
            ) : (
              <View style={loaderStyles.pendingDot} />
            )}
            <Text style={[loaderStyles.stageText, i <= stageIdx && { color: DS.navy, fontWeight: '700' }]}>
              {s}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const loaderStyles = StyleSheet.create({
  track: { height: 6, backgroundColor: DS.border, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: DS.blue, borderRadius: 3 },
  stage: { color: DS.blue, fontWeight: '700', fontSize: 13, textAlign: 'center' },
  stageRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pendingDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: DS.border },
  stageText: { color: DS.textMuted, fontSize: 12 },
});

// ─── DisbursementSuccessCard ───────────────────────────────────────────────────
export function DisbursementSuccessCard({
  props,
  onActionPrompt,
}: {
  props: Record<string, any>;
  onActionPrompt?: (prompt: string) => void;
}) {
  const bounce = useSharedValue(0.5);
  useEffect(() => {
    bounce.value = withSpring(1, { damping: 10, stiffness: 120 });
  }, [bounce]);
  const bounceStyle = useAnimatedStyle(() => ({ transform: [{ scale: bounce.value }] }));

  const followUps = [
    { label: 'View My Active Loans', prompt: 'What are my existing loans?' },
    { label: 'Check EMI Schedule', prompt: 'When is my next EMI due?' },
    { label: 'Apply for Another Loan', prompt: 'I want to apply for another personal loan' },
  ];

  return (
    <View style={[shared.card, { overflow: 'hidden' }]}>
      <LinearGradient colors={[DS.success, '#00A87A']} style={shared.header}>
        <Animated.View style={bounceStyle}>
          <CheckCircle2 size={24} color={DS.white} />
        </Animated.View>
        <Text style={shared.headerTitle}>Loan Disbursed! 🎉</Text>
      </LinearGradient>

      <View style={shared.body}>
        <View style={successStyles.amountBox}>
          <Text style={successStyles.amountLabel}>Amount Credited</Text>
          <Text style={successStyles.amount}>{formatINR(Number(props.amount_disbursed || 0))}</Text>
          <Text style={successStyles.bank}>{props.bank_name} · {props.bank_account_masked}</Text>
        </View>

        {[
          { label: 'Application ID', value: props.application_id },
          { label: 'Transaction Ref', value: props.mock_transaction_ref },
        ].map((r) => r.value ? (
          <View key={r.label} style={successStyles.row}>
            <Text style={successStyles.rowLabel}>{r.label}</Text>
            <Text style={successStyles.rowValue}>{r.value}</Text>
          </View>
        ) : null)}

        <View style={successStyles.demoTag}>
          <Text style={successStyles.demoText}>
            {props.demo_label || 'Simulated Demo — No real transfer performed'}
          </Text>
        </View>

        {onActionPrompt && (
          <View style={{ gap: 6, marginTop: 4 }}>
            <Text style={{ color: DS.navy, fontSize: 12, fontWeight: '700' }}>
              Anything else I can help you with?
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {followUps.map((f) => (
                <Pressable
                  key={f.label}
                  onPress={() => onActionPrompt(f.prompt)}
                  style={{
                    backgroundColor: DS.surfaceLight,
                    borderWidth: 1,
                    borderColor: DS.borderStrong,
                    borderRadius: 16,
                    paddingHorizontal: 11,
                    paddingVertical: 6,
                  }}
                >
                  <Text style={{ color: DS.navy, fontSize: 11, fontWeight: '700' }}>{f.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const successStyles = StyleSheet.create({
  amountBox: {
    alignItems: 'center',
    backgroundColor: DS.successLight,
    borderRadius: 14,
    padding: 20,
    gap: 4,
    borderWidth: 1,
    borderColor: DS.success,
  },
  amountLabel: { color: DS.success, fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  amount: { color: DS.navy, fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  bank: { color: DS.textMuted, fontSize: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowLabel: { color: DS.textMuted, fontSize: 12 },
  rowValue: { color: DS.navy, fontSize: 12, fontWeight: '700' },
  demoTag: { backgroundColor: DS.amberLight, borderRadius: 10, padding: 10, borderWidth: 1, borderColor: DS.amber },
  demoText: { color: DS.amber, fontSize: 11, textAlign: 'center', fontWeight: '600' },
});
