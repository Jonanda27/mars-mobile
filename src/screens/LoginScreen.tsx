import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/errorHelper';

export function LoginScreen() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'username' | 'password' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const usernameInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const handleSubmit = async () => {
    setErrorMessage(null);
    if (!username.trim() || !password) {
      setErrorMessage('Masukkan username dan password Anda terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      await login(username, password);
    } catch (err: unknown) {
      setErrorMessage(
        getErrorMessage(err, 'Gagal terhubung ke server MARS. Periksa koneksi internet Anda.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="always"
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <ImageBackground
            source={require('../../assets/images/airport-hero.jpg')}
            style={styles.hero}
            imageStyle={styles.heroImage}
          >
            <View style={styles.heroOverlay}>
              <SafeAreaView edges={['top']} style={styles.heroSafe}>
                <View style={styles.heroBrand}>
                  <View style={styles.govLogos}>
                    <Image
                      source={require('../../assets/images/logo-mimika.png')}
                      style={styles.govLogo}
                      resizeMode="contain"
                    />
                    <Image
                      source={require('../../assets/images/logo-dishub.png')}
                      style={styles.govLogo}
                      resizeMode="contain"
                    />
                  </View>
                  <Image
                    source={require('../../assets/images/mars-logo-white.png')}
                    style={styles.marsLogo}
                    resizeMode="contain"
                  />
                  <View style={styles.heroRolePill}>
                    <View style={styles.heroRoleDot}>
                      <Ionicons name="airplane" size={10} color="#07172E" />
                    </View>
                    <Text style={styles.heroTagline}>PORTAL PETUGAS LAPANGAN</Text>
                  </View>
                  <Text style={styles.heroLocation}>
                    Bandara Mozes Kilangin • Kabupaten Mimika
                  </Text>
                </View>
              </SafeAreaView>
            </View>
          </ImageBackground>

          <View style={styles.sheet}>
            <View>
              <View style={styles.sheetHeader}>
                <Text style={styles.formTitle}>Selamat Datang</Text>
                <Text style={styles.formHint}>
                  Masuk dengan akun Petugas Lapangan atau Pengawas Rekap untuk memulai operasional shift.
                </Text>
              </View>

              {errorMessage ? (
                <View style={styles.errorBanner} accessibilityRole="alert">
                  <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Username</Text>
                <Pressable
                  onPress={() => usernameInputRef.current?.focus()}
                  style={[
                    styles.inputWrap,
                    focusedField === 'username' && styles.inputWrapFocused,
                  ]}
                >
                  <Ionicons
                    name="person-outline"
                    size={19}
                    color={focusedField === 'username' ? COLORS.primary : COLORS.textMuted}
                  />
                  <TextInput
                    ref={usernameInputRef}
                    style={styles.input}
                    placeholder="Contoh: petugas_budi"
                    placeholderTextColor="#94A3B8"
                    underlineColorAndroid="transparent"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="username"
                    textContentType="username"
                    returnKeyType="next"
                    value={username}
                    onFocus={() => setFocusedField('username')}
                    onBlur={() => setFocusedField(null)}
                    onChangeText={(text) => {
                      setUsername(text);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    onSubmitEditing={() => passwordInputRef.current?.focus()}
                  />
                  {username.length > 0 ? (
                    <TouchableOpacity
                      onPress={() => setUsername('')}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityLabel="Hapus username"
                    >
                      <Ionicons name="close-circle" size={18} color="#94A3B8" />
                    </TouchableOpacity>
                  ) : null}
                </Pressable>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Password</Text>
                <Pressable
                  onPress={() => passwordInputRef.current?.focus()}
                  style={[
                    styles.inputWrap,
                    focusedField === 'password' && styles.inputWrapFocused,
                  ]}
                >
                  <Ionicons
                    name="lock-closed-outline"
                    size={19}
                    color={focusedField === 'password' ? COLORS.primary : COLORS.textMuted}
                  />
                  <TextInput
                    ref={passwordInputRef}
                    style={styles.input}
                    placeholder="Masukkan password"
                    placeholderTextColor="#94A3B8"
                    underlineColorAndroid="transparent"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="password"
                    textContentType="password"
                    returnKeyType="done"
                    value={password}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    onChangeText={(text) => {
                      setPassword(text);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    onSubmitEditing={handleSubmit}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityLabel={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color={COLORS.textMuted}
                    />
                  </TouchableOpacity>
                </Pressable>
              </View>

              <TouchableOpacity
                style={[styles.submitBtn, submitting && styles.submitDisabled]}
                onPress={handleSubmit}
                disabled={submitting}
                activeOpacity={0.85}
                accessibilityRole="button"
              >
                {submitting ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <View style={styles.submitContent}>
                    <Text style={styles.submitText}>Masuk ke Aplikasi</Text>
                    <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
                  </View>
                )}
              </TouchableOpacity>

              <View style={styles.infoCard}>
                <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.primary} />
                <Text style={styles.infoText}>
                  Akses resmi khusus Petugas Lapangan &amp; Pengawas Rekap. Aktivitas pencatatan pesawat dan rekonsiliasi shift terhubung langsung ke sistem Dinas Perhubungan.
                </Text>
              </View>
            </View>

            <SafeAreaView edges={['bottom']} style={styles.footer}>
              <Text style={styles.footerTitle}>Dinas Perhubungan Kabupaten Mimika</Text>
              <Text style={styles.footerVersion}>Bandara Mozes Kilangin • v1.0.0</Text>
            </SafeAreaView>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },
  hero: {
    width: '100%',
    minHeight: 255,
  },
  heroImage: {
    resizeMode: 'cover',
  },
  heroOverlay: {
    flex: 1,
    backgroundColor: 'rgba(7, 23, 46, 0.72)',
    paddingHorizontal: 20,
    paddingBottom: 42,
  },
  heroSafe: {
    flex: 1,
    justifyContent: 'center',
  },
  govLogos: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginBottom: 14,
  },
  govLogo: {
    width: 38,
    height: 38,
  },
  heroBrand: {
    alignItems: 'center',
    paddingTop: 8,
  },
  marsLogo: {
    width: 158,
    height: 54,
  },
  heroRolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
    paddingLeft: 5,
    paddingRight: 13,
    paddingVertical: 4.5,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.55)',
  },
  heroRoleDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FBBF24',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTagline: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.6,
    color: '#FDE68A',
  },
  heroLocation: {
    marginTop: 7,
    fontSize: 12,
    fontWeight: '500',
    color: '#E2E8F0',
  },
  sheet: {
    flex: 1,
    justifyContent: 'space-between',
    marginTop: -24,
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 16,
  },
  sheetHeader: {
    marginBottom: 18,
  },
  formTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  formHint: {
    marginTop: 5,
    fontSize: 13.5,
    lineHeight: 19,
    color: COLORS.textMuted,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.danger,
    lineHeight: 17,
  },
  fieldGroup: {
    marginBottom: 15,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 7,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    gap: 10,
  },
  inputWrapFocused: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFFFFF',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  input: {
    flex: 1,
    minHeight: 46,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.text,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  submitDisabled: {
    opacity: 0.7,
  },
  submitContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitText: {
    color: COLORS.white,
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 18,
    padding: 13,
    borderRadius: 14,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: '#1E3A8A',
  },
  footer: {
    marginTop: 24,
    alignItems: 'center',
    gap: 3,
  },
  footerTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  footerVersion: {
    fontSize: 10.5,
    color: '#94A3B8',
  },
});
