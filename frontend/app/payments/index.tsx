import { Redirect, useLocalSearchParams } from 'expo-router';

export default function PaymentsEntryRedirect() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  if (mode === 'contact') {
    return <Redirect href="/payments/contacts" />;
  }
  return <Redirect href="/payments/scan" />;
}
