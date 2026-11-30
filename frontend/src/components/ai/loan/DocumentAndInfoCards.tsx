import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import {
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  ChevronRight,
  FileText,
  FileUp,
  Home,
  Image as ImageIcon,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  UploadCloud,
  User,
  X,
  Zap,
} from 'lucide-react-native';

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
  white: '#FFFFFF',
  border: 'rgba(79,142,247,0.15)',
  borderStrong: 'rgba(79,142,247,0.35)',
};

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PIN_REGEX = /^\d{6}$/;

// ─── Shared Styled Input ───────────────────────────────────────────────────────
function StyledInput({
  label,
  value,
  onChange,
  placeholder,
  error,
  keyboardType = 'default',
  autoCapitalize = 'none',
  icon,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: boolean;
  keyboardType?: any;
  autoCapitalize?: any;
  icon?: React.ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 4 }}>
      <Text style={inputStyles.label}>{label}</Text>
      <View
        style={[
          inputStyles.wrap,
          focused && inputStyles.wrapFocused,
          error && inputStyles.wrapError,
        ]}
      >
        {icon && <View style={inputStyles.iconBox}>{icon}</View>}
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder || label}
          placeholderTextColor={DS.textMuted}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[inputStyles.input, icon ? { paddingLeft: 0 } : undefined]}
        />
      </View>
    </View>
  );
}

const inputStyles = StyleSheet.create({
  label: { color: DS.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DS.surface,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: DS.border,
    paddingHorizontal: 12,
  },
  wrapFocused: { borderColor: DS.blue },
  wrapError: { borderColor: DS.error, backgroundColor: DS.errorLight },
  iconBox: { marginRight: 8 },
  input: {
    flex: 1,
    paddingVertical: 10,
    color: DS.text,
    fontSize: 14,
    fontWeight: '600',
  },
});

// ─── Upload Option Button ──────────────────────────────────────────────────────
function UploadOption({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        uploadStyles.btn,
        pressed && { opacity: 0.7 },
        disabled && { opacity: 0.4 },
      ]}
    >
      <View style={uploadStyles.iconCircle}>{icon}</View>
      <Text style={uploadStyles.label}>{label}</Text>
    </Pressable>
  );
}

const uploadStyles = StyleSheet.create({
  btn: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
    paddingVertical: 12,
    backgroundColor: DS.surfaceLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DS.border,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: DS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: DS.borderStrong,
  },
  label: { color: DS.navy, fontSize: 11, fontWeight: '700', textAlign: 'center' },
});

// ─── Document Section ──────────────────────────────────────────────────────────
function DocSection({
  title,
  subtitle,
  verified,
  busy,
  onCamera,
  onGallery,
  onFile,
  onDemo,
}: {
  title: string;
  subtitle: string;
  verified: boolean;
  busy: boolean;
  onCamera: () => void;
  onGallery: () => void;
  onFile: () => void;
  onDemo: () => void;
}) {
  return (
    <View style={docStyles.section}>
      <View style={docStyles.sectionHead}>
        <View style={[docStyles.dot, { backgroundColor: verified ? DS.success : DS.blue }]} />
        <View style={{ flex: 1 }}>
          <Text style={docStyles.sectionTitle}>{title}</Text>
          <Text style={docStyles.sectionSub}>{subtitle}</Text>
        </View>
        {verified && <CheckCircle2 size={18} color={DS.success} />}
      </View>

      {!verified && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <UploadOption icon={<Camera size={16} color={DS.blue} />} label="Camera" onPress={onCamera} disabled={busy} />
          <UploadOption icon={<ImageIcon size={16} color={DS.blue} />} label="Gallery" onPress={onGallery} disabled={busy} />
          <UploadOption icon={<FileText size={16} color={DS.blue} />} label="File" onPress={onFile} disabled={busy} />
          <UploadOption icon={<ShieldCheck size={16} color={DS.success} />} label="Demo Doc" onPress={onDemo} disabled={busy} />
        </View>
      )}
    </View>
  );
}

const docStyles = StyleSheet.create({
  section: { gap: 10 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: { color: DS.navy, fontSize: 13, fontWeight: '700' },
  sectionSub: { color: DS.textMuted, fontSize: 11, marginTop: 1 },
});

// ─── PersonalDocumentUploadCard ────────────────────────────────────────────────
export function PersonalDocumentUploadCard({
  props,
  onUploadFile,
  onConfirmDocuments,
}: {
  props: Record<string, any>;
  onUploadFile: (docType: 'pan' | 'aadhaar', uri: string, name: string, mimeType: string) => Promise<Record<string, any> | null>;
  onConfirmDocuments: (data: {
    applicant_name: string;
    pan_number: string;
    aadhaar_demo_ack: boolean;
    aadhaar_masked: string;
  }) => void;
}) {
  const [name, setName] = useState<string>(props.applicant_name || 'Srushti Kadam');
  const [pan, setPan] = useState<string>(props.masked_pan ? 'ABCDE1234F' : '');
  const [aadhaarAck, setAadhaarAck] = useState<boolean>(Boolean(props.aadhaar_demo_ack));
  const [aadhaarMasked, setAadhaarMasked] = useState<string>(props.aadhaar_masked || 'XXXX XXXX 4821');
  const [error, setError] = useState<string | null>(null);
  const [busyDoc, setBusyDoc] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<boolean>(
    Boolean(props.masked_pan || props.aadhaar_demo_ack)
  );

  const pickDoc = async (docType: 'pan' | 'aadhaar', mode: 'camera' | 'gallery' | 'file' | 'demo') => {
    setError(null);
    setBusyDoc(docType);
    try {
      if (mode === 'demo') {
        // Simulate extraction
        await new Promise((r) => setTimeout(r, 800));
        if (docType === 'pan') { setPan('ABCDE1234F'); }
        else { setAadhaarAck(true); setAadhaarMasked('XXXX XXXX 4821'); }
        setBusyDoc(null);
        return;
      }

      let uri = '';
      let fileName = `${docType}_demo.jpg`;
      let mimeType = 'image/jpeg';

      if (mode === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) { setError('Camera permission denied. Use Gallery, File Upload, or Demo.'); setBusyDoc(null); return; }
        const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
        if (res.canceled || !res.assets?.[0]) { setBusyDoc(null); return; }
        uri = res.assets[0].uri;
        fileName = res.assets[0].fileName || fileName;
        mimeType = res.assets[0].mimeType || mimeType;
      } else if (mode === 'gallery') {
        const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
        if (res.canceled || !res.assets?.[0]) { setBusyDoc(null); return; }
        uri = res.assets[0].uri;
        fileName = res.assets[0].fileName || fileName;
        mimeType = res.assets[0].mimeType || mimeType;
      } else {
        const res = await DocumentPicker.getDocumentAsync({ type: ['image/*', 'application/pdf'], copyToCacheDirectory: true });
        if (res.canceled || !res.assets?.[0]) { setBusyDoc(null); return; }
        uri = res.assets[0].uri;
        fileName = res.assets[0].name || fileName;
        mimeType = res.assets[0].mimeType || 'application/pdf';
      }

      if (mode !== 'file' && !/\.(png|jpe?g|webp)$/i.test(fileName)) {
        fileName = `${docType}_capture.jpg`;
        mimeType = 'image/jpeg';
      }

      const extracted = await onUploadFile(docType, uri, fileName, mimeType);
      if (!extracted) {
        setError(`Could not extract ${docType.toUpperCase()} details. Please retry with a clearer photo or enter manually.`);
        setBusyDoc(null);
        return;
      }
      if (docType === 'pan') {
        if (extracted.name) setName(extracted.name);
        if (extracted.pan_number) setPan(String(extracted.pan_number).toUpperCase());
      } else {
        setAadhaarAck(true);
        setAadhaarMasked(extracted.aadhaar_number || 'XXXX XXXX 4821');
      }
    } catch {
      setError(`Could not process ${docType.toUpperCase()} document. Try Demo Doc or correct the field below.`);
    } finally {
      setBusyDoc(null);
    }
  };

  const panOk = PAN_REGEX.test(pan.trim().toUpperCase());
  const canSubmit = panOk && aadhaarAck && name.trim().length > 1;

  return (
    <View style={docCardStyles.outer}>
      {/* Top Document Verification Panel (Reference-inspired) */}
      <LinearGradient
        colors={['#E6F2FF', '#F3F8FF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={docCardStyles.heroPanel}
      >
        <View style={docCardStyles.heroRow}>
          <View style={docCardStyles.docIconWrap}>
            <FileUp size={28} color="#0066E6" strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={docCardStyles.heroTitle}>Document Verification</Text>
            <Text style={docCardStyles.heroSub}>
              {panOk && aadhaarAck
                ? 'PAN + Aadhaar ready to confirm'
                : 'PAN + Aadhaar (Demo)'}
            </Text>
          </View>
          {panOk && aadhaarAck && <CheckCircle2 size={20} color={DS.success} />}
        </View>

        <Pressable
          onPress={() => setExpanded((prev) => !prev)}
          style={({ pressed }) => [
            docCardStyles.uploadCtaWrap,
            pressed && { opacity: 0.88, transform: [{ scale: 0.985 }] },
          ]}
          accessibilityRole="button"
          accessibilityLabel={expanded ? 'Hide document upload options' : 'Upload Documents'}
        >
          <LinearGradient
            colors={['#1E88FF', '#0052CC']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={docCardStyles.uploadCta}
          >
            <UploadCloud size={18} color="#FFFFFF" strokeWidth={2.2} />
            <Text style={docCardStyles.uploadCtaText}>
              {expanded ? 'Hide Upload Options' : 'Upload Documents'}
            </Text>
          </LinearGradient>
        </Pressable>
      </LinearGradient>

      {/* Expandable Full Upload & Verification Controls (preserves 100% existing functionality) */}
      {expanded && (
        <View style={cardStyles.body}>
          {/* PAN */}
          <DocSection
            title="PAN Card"
            subtitle="Upload, capture, or use demo document"
            verified={panOk}
            busy={busyDoc === 'pan'}
            onCamera={() => void pickDoc('pan', 'camera')}
            onGallery={() => void pickDoc('pan', 'gallery')}
            onFile={() => void pickDoc('pan', 'file')}
            onDemo={() => void pickDoc('pan', 'demo')}
          />

          <StyledInput
            label="Applicant Name (from PAN)"
            value={name}
            onChange={setName}
            placeholder="Full name as on PAN"
            icon={<User size={14} color={DS.blue} />}
          />
          <StyledInput
            label="PAN Number"
            value={pan}
            onChange={(v) => setPan(v.toUpperCase())}
            placeholder="ABCDE1234F"
            error={pan.length > 0 && !panOk}
            autoCapitalize="characters"
            icon={<FileText size={14} color={DS.blue} />}
          />
          {pan.length > 0 && !panOk && (
            <Text style={cardStyles.errorText}>PAN must be in ABCDE1234F format</Text>
          )}

          <View style={cardStyles.divider} />

          {/* Aadhaar */}
          <DocSection
            title="Aadhaar (Demo)"
            subtitle="Synthetic/redacted demo document only — no real Aadhaar stored"
            verified={aadhaarAck}
            busy={busyDoc === 'aadhaar'}
            onCamera={() => void pickDoc('aadhaar', 'camera')}
            onGallery={() => void pickDoc('aadhaar', 'gallery')}
            onFile={() => void pickDoc('aadhaar', 'file')}
            onDemo={() => void pickDoc('aadhaar', 'demo')}
          />

          {aadhaarAck && (
            <View style={cardStyles.verifiedRow}>
              <CheckCircle2 size={14} color={DS.success} />
              <Text style={cardStyles.verifiedText}>Aadhaar demo acknowledged · {aadhaarMasked}</Text>
            </View>
          )}

          {error && (
            <View style={cardStyles.errorBox}>
              <X size={14} color={DS.error} />
              <Text style={cardStyles.errorBoxText}>{error}</Text>
            </View>
          )}

          <Pressable
            onPress={() => canSubmit && onConfirmDocuments({
              applicant_name: name.trim(),
              pan_number: pan.trim().toUpperCase(),
              aadhaar_demo_ack: true,
              aadhaar_masked: aadhaarMasked,
            })}
            style={[cardStyles.confirmBtn, !canSubmit && { opacity: 0.45 }]}
            disabled={!canSubmit}
          >
            <LinearGradient
              colors={canSubmit ? ['#1E88FF', '#0052CC'] : ['#9BB6E0', '#87A4D4']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={cardStyles.confirmBtnGrad}
            >
              <Text style={cardStyles.confirmBtnText}>Confirm Documents & Continue</Text>
              <ChevronRight size={16} color={DS.white} />
            </LinearGradient>
          </Pressable>
        </View>
      )}

      {/* 3 Compact Trust Indicators */}
      <View style={docCardStyles.trustRow}>
        <View style={docCardStyles.trustItem}>
          <ShieldCheck size={13} color="#0066E6" strokeWidth={2.2} />
          <Text style={docCardStyles.trustText}>100% Secure</Text>
        </View>
        <View style={docCardStyles.trustSep} />
        <View style={docCardStyles.trustItem}>
          <Zap size={13} color="#0066E6" strokeWidth={2.2} />
          <Text style={docCardStyles.trustText}>Fast Process</Text>
        </View>
        <View style={docCardStyles.trustSep} />
        <View style={docCardStyles.trustItem}>
          <Lock size={13} color="#0066E6" strokeWidth={2.2} />
          <Text style={docCardStyles.trustText}>Your Data Safe</Text>
        </View>
      </View>
    </View>
  );
}

const docCardStyles = StyleSheet.create({
  outer: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E1ECFA',
  },
  heroPanel: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 13,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 6,
  },
  docIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: '#D4E6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    color: '#061B5A',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  heroSub: {
    color: '#4E6285',
    fontSize: 12.5,
    fontWeight: '500',
    marginTop: 2,
  },
  uploadCtaWrap: {
    borderRadius: 999,
    overflow: 'hidden',
    shadowColor: '#0052CC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 4,
  },
  uploadCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 999,
  },
  uploadCtaText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: '#F8FBFF',
    borderTopWidth: 1,
    borderTopColor: '#EAF2FC',
  },
  trustItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  trustText: {
    color: '#3B5074',
    fontSize: 10.5,
    fontWeight: '600',
  },
  trustSep: {
    width: 1,
    height: 12,
    backgroundColor: '#D9E6F7',
  },
});

// ─── EmploymentTypeSelectorCard ────────────────────────────────────────────────
export function EmploymentTypeSelectorCard({
  onSelect,
}: {
  onSelect: (type: 'SALARIED' | 'SELF_EMPLOYED') => void;
}) {
  const [selected, setSelected] = useState<'SALARIED' | 'SELF_EMPLOYED' | null>(null);

  return (
    <View style={cardStyles.card}>
      <LinearGradient colors={[DS.navy, DS.accent]} style={cardStyles.header}>
        <Briefcase size={18} color={DS.blue} />
        <Text style={cardStyles.headerTitle}>Employment Type</Text>
        <Text style={cardStyles.headerSub}>How do you earn your income?</Text>
      </LinearGradient>

      <View style={[cardStyles.body, { flexDirection: 'row', gap: 12 }]}>
        {(['SALARIED', 'SELF_EMPLOYED'] as const).map((t) => {
          const active = selected === t;
          const label = t === 'SALARIED' ? 'Salaried' : 'Self-Employed';
          const icon = t === 'SALARIED' ? <Briefcase size={22} color={active ? DS.white : DS.blue} /> : <Building2 size={22} color={active ? DS.white : DS.blue} />;

          return (
            <Pressable
              key={t}
              onPress={() => { setSelected(t); onSelect(t); }}
              style={[empStyles.option, active && empStyles.optionActive]}
            >
              <View style={[empStyles.iconCircle, active && empStyles.iconCircleActive]}>
                {icon}
              </View>
              <Text style={[empStyles.label, active && empStyles.labelActive]}>{label}</Text>
              {active && <CheckCircle2 size={16} color={DS.success} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const empStyles = StyleSheet.create({
  option: {
    flex: 1,
    alignItems: 'center',
    gap: 10,
    padding: 20,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: DS.border,
    backgroundColor: DS.surface,
  },
  optionActive: {
    backgroundColor: DS.navy,
    borderColor: DS.navy,
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: DS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleActive: { backgroundColor: 'rgba(79,142,247,0.2)' },
  label: { color: DS.navy, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  labelActive: { color: DS.white },
});

// ─── EmploymentDetailsFormCard (Combined Type + Conditional Details) ─────────
export function EmploymentDetailsFormCard({
  props,
  onSubmit,
}: {
  props: Record<string, any>;
  onSubmit: (patch: Record<string, any>) => void;
}) {
  const mode = props.mode || 'employment_combined';
  const [empType, setEmpType] = useState<'SALARIED' | 'SELF_EMPLOYED' | null>(
    props.employment_type === 'SELF_EMPLOYED'
      ? 'SELF_EMPLOYED'
      : props.employment_type === 'SALARIED'
        ? 'SALARIED'
        : mode === 'employment_combined'
          ? null
          : 'SALARIED'
  );
  const isSalaried = empType === 'SALARIED';

  const [email, setEmail] = useState(props.email || '');
  const [company, setCompany] = useState(props.employer_name || '');
  const [bizName, setBizName] = useState(props.business_name || '');
  const [bizType, setBizType] = useState(props.business_type || '');
  const [income, setIncome] = useState(props.annual_income ? String(props.annual_income) : '');
  const [submitted, setSubmitted] = useState(false);

  const emailOk = EMAIL_REGEX.test(email.trim());

  const handleSubmit = () => {
    if (submitted) return;
    const patch: Record<string, any> = {};
    if (mode === 'email_only' || mode === 'full') {
      if (!emailOk) return;
      patch.email = email.trim();
    }
    if (mode === 'employment_combined' && empType) {
      patch.employment_type = empType;
    }
    if (mode === 'employment' || mode === 'employment_combined' || mode === 'full') {
      patch.annual_income = Number(income.replace(/,/g, ''));
      if (isSalaried) patch.employer_name = company.trim();
      else { patch.business_name = bizName.trim(); patch.business_type = bizType.trim(); }
    }
    setSubmitted(true);
    onSubmit(patch);
  };

  const empFieldsOk =
    Number(income.replace(/,/g, '')) > 0 &&
    empType !== null &&
    (isSalaried
      ? company.trim().length > 0
      : bizName.trim().length > 0 && bizType.trim().length > 0);

  const isValid =
    mode === 'email_only'
      ? emailOk
      : mode === 'employment' || mode === 'employment_combined'
        ? empFieldsOk
        : emailOk && empFieldsOk;

  return (
    <View style={[cardStyles.card, submitted && { opacity: 0.55 }]} pointerEvents={submitted ? 'none' : 'auto'}>
      <LinearGradient colors={[DS.navy, DS.accent]} style={cardStyles.header}>
        <Mail size={18} color={DS.blue} />
        <Text style={cardStyles.headerTitle}>
          {mode === 'email_only' ? 'Your Email' : 'Employment & Income'}
        </Text>
        <Text style={cardStyles.headerSub}>
          {submitted ? 'Saved ✓' : 'Needed for your loan'}
        </Text>
      </LinearGradient>

      <View style={cardStyles.body}>
        {(mode === 'email_only' || mode === 'full') && (
          <StyledInput
            label="Email Address"
            value={email}
            onChange={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            error={email.length > 0 && !emailOk}
            icon={<Mail size={14} color={DS.blue} />}
          />
        )}

        {(mode === 'employment_combined' || mode === 'full') && (
          <View style={{ gap: 6 }}>
            <Text style={inputStyles.label}>Employment Type</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {(['SALARIED', 'SELF_EMPLOYED'] as const).map((t) => {
                const active = empType === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => setEmpType(t)}
                    style={[empStyles.option, { padding: 12 }, active && empStyles.optionActive]}
                  >
                    <Text style={[empStyles.label, { fontSize: 13 }, active && empStyles.labelActive]}>
                      {t === 'SALARIED' ? '💼 Salaried' : '🏪 Self-Employed'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {(mode === 'employment' || mode === 'employment_combined' || mode === 'full') &&
          empType !== null && isSalaried && (
          <StyledInput
            label="Employer / Company Name"
            value={company}
            onChange={setCompany}
            placeholder="e.g. Acme FinTech Pvt Ltd"
            icon={<Building2 size={14} color={DS.blue} />}
          />
        )}

        {(mode === 'employment' || mode === 'employment_combined' || mode === 'full') &&
          empType !== null && !isSalaried && (
          <>
            <StyledInput
              label="Business Name"
              value={bizName}
              onChange={setBizName}
              placeholder="Your business name"
              icon={<Building2 size={14} color={DS.blue} />}
            />
            <StyledInput
              label="Business Type"
              value={bizType}
              onChange={setBizType}
              placeholder="e.g. Retail, IT Services"
              icon={<Briefcase size={14} color={DS.blue} />}
            />
          </>
        )}

        {(mode === 'employment' || mode === 'employment_combined' || mode === 'full') &&
          empType !== null && (
          <StyledInput
            label="Annual Income (₹)"
            value={income}
            onChange={setIncome}
            placeholder="e.g. 900000"
            keyboardType="numeric"
            icon={<Text style={{ color: DS.blue, fontWeight: '800', fontSize: 13 }}>₹</Text>}
          />
        )}

        <Pressable
          onPress={handleSubmit}
          disabled={!isValid || submitted}
          style={[cardStyles.confirmBtn, (!isValid || submitted) && { opacity: 0.4 }]}
        >
          <LinearGradient
            colors={isValid ? [DS.blue, '#3A77E8'] : ['#aaa', '#888']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={cardStyles.confirmBtnGrad}
          >
            <Text style={cardStyles.confirmBtnText}>{submitted ? 'Saved ✓' : 'Save & Continue'}</Text>
            {!submitted && <ChevronRight size={16} color={DS.white} />}
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

// ─── AddressConfirmationCard ───────────────────────────────────────────────────
export function AddressConfirmationCard({
  props,
  onConfirm,
}: {
  props: Record<string, any>;
  onConfirm: (address: string, pin: string) => void;
}) {
  const [address, setAddress] = useState(props.residential_address || '');
  const [pin, setPin] = useState(props.pin_code || '');
  const pinOk = PIN_REGEX.test(pin.trim());
  const isValid = address.trim().length > 5 && pinOk;

  return (
    <View style={cardStyles.card}>
      <LinearGradient colors={[DS.navy, DS.accent]} style={cardStyles.header}>
        <MapPin size={18} color={DS.blue} />
        <Text style={cardStyles.headerTitle}>Residential Address</Text>
        {props.prefilled_from_profile && (
          <View style={cardStyles.prefilledBadge}>
            <Text style={cardStyles.prefilledText}>Pre-filled</Text>
          </View>
        )}
      </LinearGradient>

      <View style={cardStyles.body}>
        {props.prefilled_from_profile && (
          <View style={cardStyles.infoBox}>
            <Home size={13} color={DS.blue} />
            <Text style={cardStyles.infoText}>Fetched from your Paytm profile. Confirm or edit below.</Text>
          </View>
        )}

        <View style={{ gap: 4 }}>
          <Text style={inputStyles.label}>Full Address</Text>
          <TextInput
            value={address}
            onChangeText={setAddress}
            placeholder="House no, Street, Area, City"
            placeholderTextColor={DS.textMuted}
            multiline
            numberOfLines={3}
            style={[inputStyles.wrap, { paddingVertical: 10, height: 80, textAlignVertical: 'top', color: DS.text, fontSize: 14 }]}
          />
        </View>

        <StyledInput
          label="PIN Code"
          value={pin}
          onChange={(v) => setPin(v.replace(/\D/g, '').slice(0, 6))}
          placeholder="6-digit PIN"
          keyboardType="numeric"
          error={pin.length > 0 && !pinOk}
          icon={<MapPin size={14} color={DS.blue} />}
        />

        <Pressable
          onPress={() => isValid && onConfirm(address.trim(), pin.trim())}
          disabled={!isValid}
          style={[cardStyles.confirmBtn, !isValid && { opacity: 0.4 }]}
        >
          <LinearGradient
            colors={isValid ? [DS.blue, '#3A77E8'] : ['#aaa', '#888']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={cardStyles.confirmBtnGrad}
          >
            <Text style={cardStyles.confirmBtnText}>Confirm Address</Text>
            <ChevronRight size={16} color={DS.white} />
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

// ─── LoanPurposeSelectorCard ───────────────────────────────────────────────────
const PURPOSES = [
  { key: 'MEDICAL', label: '🏥 Medical expenses' },
  { key: 'EDUCATION', label: '🎓 Education' },
  { key: 'TRAVEL', label: '✈️ Travel' },
  { key: 'DEBT_CONSOLIDATION', label: '💳 Debt consolidation' },
  { key: 'PERSONAL', label: '💼 Personal expenses' },
  { key: 'HOME', label: '🏠 Home-related expenses' },
  { key: 'WEDDING', label: '💍 Wedding/Family events' },
];

export function LoanPurposeSelectorCard({
  props,
  onSelect,
}: {
  props: Record<string, any>;
  onSelect: (purpose: string, other?: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [customText, setCustomText] = useState('');
  const [locked, setLocked] = useState(false);

  const pickPreset = (label: string, key: string) => {
    if (locked) return;
    setSelected(key);
    setLocked(true);
    onSelect(label);
  };

  const submitCustom = () => {
    if (locked || !customText.trim()) return;
    setLocked(true);
    onSelect('Other', customText.trim());
  };

  return (
    <View style={[cardStyles.card, locked && { opacity: 0.55 }]} pointerEvents={locked ? 'none' : 'auto'}>
      <LinearGradient colors={[DS.navy, DS.accent]} style={cardStyles.header}>
        <Text style={{ fontSize: 20 }}>🎯</Text>
        <Text style={cardStyles.headerTitle}>Purpose of Loan</Text>
        <Text style={cardStyles.headerSub}>{locked ? 'Selected ✓' : 'Pick or type below'}</Text>
      </LinearGradient>

      <View style={cardStyles.body}>
        <View style={purposeStyles.grid}>
          {PURPOSES.map((p) => {
            const active = selected === p.key;
            return (
              <Pressable
                key={p.key}
                disabled={locked}
                onPress={() => pickPreset(p.label, p.key)}
                style={[purposeStyles.option, active && purposeStyles.optionActive]}
              >
                <Text style={[purposeStyles.optionText, active && purposeStyles.optionTextActive]}>
                  {p.label}
                </Text>
                {active && <CheckCircle2 size={14} color={DS.success} />}
              </Pressable>
            );
          })}
        </View>

        <View style={cardStyles.divider} />

        {/* Direct inline input instead of extra "Other" step */}
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <StyledInput
              label="Or type your purpose"
              value={customText}
              onChange={setCustomText}
              placeholder="e.g. Home renovation, gadget…"
            />
          </View>
          <Pressable
            onPress={submitCustom}
            disabled={!customText.trim() || locked}
            style={[cardStyles.confirmBtn, { paddingHorizontal: 14, height: 42, justifyContent: 'center', backgroundColor: customText.trim() ? DS.blue : '#aaa', borderRadius: 10 }]}
          >
            <Text style={cardStyles.confirmBtnText}>Go</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const purposeStyles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: DS.border,
    backgroundColor: DS.surface,
  },
  optionActive: { backgroundColor: DS.navy, borderColor: DS.navy },
  optionText: { color: DS.navy, fontSize: 12, fontWeight: '600' },
  optionTextActive: { color: DS.white },
});

// ─── Shared card styles ────────────────────────────────────────────────────────
const cardStyles = StyleSheet.create({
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
  headerTitle: {
    color: DS.white,
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  headerSub: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 11,
    fontWeight: '500',
  },
  body: { padding: 16, gap: 14 },
  divider: { height: 1, backgroundColor: DS.border },
  confirmBtn: { borderRadius: 12, overflow: 'hidden' },
  confirmBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    gap: 8,
  },
  confirmBtnText: { color: DS.white, fontSize: 14, fontWeight: '700' },
  errorText: { color: DS.error, fontSize: 11, fontWeight: '600' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: DS.errorLight,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: DS.error,
  },
  errorBoxText: { color: DS.error, fontSize: 12, flex: 1 },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: DS.successLight,
    padding: 10,
    borderRadius: 10,
  },
  verifiedText: { color: DS.success, fontSize: 12, fontWeight: '600' },
  prefilledBadge: {
    backgroundColor: 'rgba(79,142,247,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  prefilledText: { color: DS.blueLight, fontSize: 10, fontWeight: '700' },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: DS.surfaceLight,
    padding: 10,
    borderRadius: 10,
  },
  infoText: { color: DS.blue, fontSize: 12, flex: 1 },
});
