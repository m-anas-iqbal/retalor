import {NativeModules, Platform} from 'react-native';

export type BiometricStatus = {
  available: boolean;
  hasCredentials: boolean;
  email: string;
};

export type BiometricCredentials = {
  email: string;
  password: string;
};

type NativeBiometricModule = {
  isAvailable: () => Promise<BiometricStatus>;
  saveCredentials: (email: string, password: string) => Promise<boolean>;
  clearCredentials: () => Promise<boolean>;
  authenticateAndGetCredentials: (
    title: string,
    subtitle: string,
    cancelText: string,
  ) => Promise<BiometricCredentials>;
};

function getNativeModule(): NativeBiometricModule | null {
  if (Platform.OS !== 'android') {
    return null;
  }
  const mod = NativeModules.BiometricAuth as NativeBiometricModule | undefined;
  return mod && typeof mod.isAvailable === 'function' ? mod : null;
}

export async function getBiometricStatus(): Promise<BiometricStatus> {
  const mod = getNativeModule();
  if (!mod) {
    return {available: false, hasCredentials: false, email: ''};
  }
  try {
    const res = await mod.isAvailable();
    return {
      available: Boolean(res?.available),
      hasCredentials: Boolean(res?.hasCredentials),
      email: typeof res?.email === 'string' ? res.email : '',
    };
  } catch {
    return {available: false, hasCredentials: false, email: ''};
  }
}

export async function saveBiometricCredentials(email: string, password: string): Promise<boolean> {
  const mod = getNativeModule();
  if (!mod) {
    return false;
  }
  try {
    return Boolean(await mod.saveCredentials(email, password));
  } catch {
    return false;
  }
}

export async function clearBiometricCredentials(): Promise<void> {
  const mod = getNativeModule();
  if (!mod) {
    return;
  }
  try {
    await mod.clearCredentials();
  } catch {
    // Ignore storage cleanup errors
  }
}

export async function authenticateWithBiometrics(
  title: string,
  subtitle: string,
  cancelText: string,
): Promise<{credentials?: BiometricCredentials; cancelled?: boolean; error?: string}> {
  const mod = getNativeModule();
  if (!mod) {
    return {error: 'Biometric login is not available on this device.'};
  }
  try {
    const credentials = await mod.authenticateAndGetCredentials(title, subtitle, cancelText);
    if (!credentials?.email || !credentials?.password) {
      return {error: 'Saved fingerprint credentials are incomplete.'};
    }
    return {credentials};
  } catch (err: any) {
    const code = err?.code;
    if (code === 'CANCELLED') {
      return {cancelled: true};
    }
    return {
      error: err instanceof Error ? err.message : 'Fingerprint authentication failed.',
    };
  }
}
