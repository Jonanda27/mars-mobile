import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { petugasService } from '../services/petugasService';
import { getErrorMessage } from '../utils/errorHelper';
import { BottomSheetModal } from './BottomSheetModal';
import { CameraCaptureModal } from './CameraCaptureModal';

interface ProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ProfileModal({ visible, onClose }: ProfileModalProps) {
  const { user, updateUserSession } = useAuth();
  const [tab, setTab] = useState<'profil' | 'password'>('profil');
  const [loadingMe, setLoadingMe] = useState(false);

  const [namaLengkap, setNamaLengkap] = useState('');
  const [nip, setNip] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [pangkat, setPangkat] = useState('');
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);
  const [sigCamOpen, setSigCamOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setNamaLengkap(user?.nama_lengkap || user?.name || '');
    setNip(user?.nip || '');
    setJabatan(user?.jabatan || 'Pengawas / Petugas Lapangan');
    setPangkat(user?.pangkat || '');
    setSignatureUrl(user?.signature_url || null);

    (async () => {
      setLoadingMe(true);
      try {
        const me = await petugasService.getMe();
        if (me) {
          setNamaLengkap(me.nama_lengkap || me.name || '');
          setNip(me.nip || '');
          setJabatan(me.jabatan || 'Pengawas / Petugas Lapangan');
          setPangkat(me.pangkat || '');
          setSignatureUrl(me.signature_url || null);
        }
      } catch {
        // fallback to cached user session if offline
      } finally {
        setLoadingMe(false);
      }
    })();
  }, [visible, user]);

  const handleSaveProfile = async () => {
    if (!namaLengkap.trim()) {
      Alert.alert('Perhatian', 'Nama lengkap wajib diisi.');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await petugasService.updateProfile({
        nama_lengkap: namaLengkap.trim(),
        nip: nip.trim() || null,
        jabatan: jabatan.trim() || null,
        pangkat: pangkat.trim() || null,
        signature_url: signatureUrl,
      });
      if (updated) {
        await updateUserSession({
          ...user,
          ...updated,
          name: updated.nama_lengkap || updated.name || user?.name,
        });
      }
      Alert.alert('Berhasil', 'Profil petugas berhasil diperbarui.');
      onClose();
    } catch (err: unknown) {
      Alert.alert('Gagal', getErrorMessage(err, 'Gagal menyimpan profil.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Perhatian', 'Lengkapi seluruh kolom password.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Perhatian', 'Password baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Perhatian', 'Konfirmasi password baru tidak cocok.');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await petugasService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      Alert.alert('Berhasil', res?.message || 'Password berhasil diperbarui.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onClose();
    } catch (err: unknown) {
      Alert.alert('Gagal', getErrorMessage(err, 'Gagal mengubah password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  const isProfileTab = tab === 'profil';
  const busy = isProfileTab ? savingProfile : savingPassword;

  return (
    <>
      <BottomSheetModal
        visible={visible}
        title="Profil & Keamanan Akun"
        subtitle={`@${user?.username} • ${user?.role}`}
        icon="person"
        onClose={onClose}
        footer={
          <TouchableOpacity
            style={[styles.submitBtn, busy && styles.disabled]}
            onPress={isProfileTab ? handleSaveProfile : handleChangePassword}
            disabled={busy}
            activeOpacity={0.85}
          >
            {busy ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.submitText}>
                {isProfileTab ? 'Simpan Perubahan Profil' : 'Perbarui Password'}
              </Text>
            )}
          </TouchableOpacity>
        }
      >
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tabBtn, isProfileTab && styles.tabBtnActive]}
            onPress={() => setTab('profil')}
            activeOpacity={0.85}
          >
            <Ionicons
              name="id-card-outline"
              size={15}
              color={isProfileTab ? COLORS.primary : COLORS.textMuted}
            />
            <Text style={[styles.tabText, isProfileTab && styles.tabTextActive]}>
              Identitas Petugas
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, !isProfileTab && styles.tabBtnActive]}
            onPress={() => setTab('password')}
            activeOpacity={0.85}
          >
            <Ionicons
              name="lock-closed-outline"
              size={15}
              color={!isProfileTab ? COLORS.primary : COLORS.textMuted}
            />
            <Text style={[styles.tabText, !isProfileTab && styles.tabTextActive]}>
              Ubah Password
            </Text>
          </TouchableOpacity>
        </View>

        {loadingMe ? (
          <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 10 }} />
        ) : null}

        {isProfileTab ? (
          <View>
            <Text style={styles.label}>Nama Lengkap *</Text>
            <TextInput
              style={styles.input}
              value={namaLengkap}
              onChangeText={setNamaLengkap}
              placeholder="Nama lengkap petugas"
              placeholderTextColor="#94A3B8"
            />

            <Text style={styles.label}>NIP / Nomor Pegawai</Text>
            <TextInput
              style={styles.input}
              value={nip}
              onChangeText={setNip}
              placeholder="Contoh: 198801012015031001"
              placeholderTextColor="#94A3B8"
            />

            <Text style={styles.label}>Jabatan Resmi</Text>
            <TextInput
              style={styles.input}
              value={jabatan}
              onChangeText={setJabatan}
              placeholder="Pengawas / Petugas Lapangan"
              placeholderTextColor="#94A3B8"
            />

            <Text style={styles.label}>Pangkat / Golongan</Text>
            <TextInput
              style={styles.input}
              value={pangkat}
              onChangeText={setPangkat}
              placeholder="Opsional (contoh: Penata Muda / IIIa)"
              placeholderTextColor="#94A3B8"
            />

            <View style={styles.sigHeader}>
              <Text style={styles.label}>Tanda Tangan Digital (Opsional)</Text>
              {signatureUrl ? (
                <TouchableOpacity onPress={() => setSignatureUrl(null)}>
                  <Text style={styles.clearSigText}>Hapus TTD</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            {signatureUrl ? (
              <View style={styles.sigPreviewBox}>
                <Image
                  source={{ uri: signatureUrl }}
                  style={styles.sigPreviewImg}
                  resizeMode="contain"
                />
              </View>
            ) : null}
            <TouchableOpacity
              style={styles.sigBtn}
              onPress={() => setSigCamOpen(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="camera-outline" size={16} color={COLORS.primary} />
              <Text style={styles.sigBtnText}>
                {signatureUrl ? 'Ganti Foto Tanda Tangan' : 'Foto Tanda Tangan di Kertas'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View>
            <View style={styles.pwNotice}>
              <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.primary} />
              <Text style={styles.pwNoticeText}>
                Gunakan kombinasi minimal 6 karakter agar akun operasional tetap aman.
              </Text>
            </View>

            <Text style={styles.label}>Password Saat Ini *</Text>
            <View style={styles.pwWrap}>
              <Ionicons name="key-outline" size={17} color={COLORS.textMuted} />
              <TextInput
                style={styles.pwInput}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry={!showCurrent}
                placeholder="Masukkan password saat ini"
                placeholderTextColor="#94A3B8"
              />
              <TouchableOpacity onPress={() => setShowCurrent((p) => !p)}>
                <Ionicons
                  name={showCurrent ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Password Baru *</Text>
            <View style={styles.pwWrap}>
              <Ionicons name="lock-closed-outline" size={17} color={COLORS.textMuted} />
              <TextInput
                style={styles.pwInput}
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!showNew}
                placeholder="Minimal 6 karakter"
                placeholderTextColor="#94A3B8"
              />
              <TouchableOpacity onPress={() => setShowNew((p) => !p)}>
                <Ionicons
                  name={showNew ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Konfirmasi Password Baru *</Text>
            <View style={styles.pwWrap}>
              <Ionicons name="checkmark-circle-outline" size={17} color={COLORS.textMuted} />
              <TextInput
                style={styles.pwInput}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirm}
                placeholder="Ulangi password baru"
                placeholderTextColor="#94A3B8"
              />
              <TouchableOpacity onPress={() => setShowConfirm((p) => !p)}>
                <Ionicons
                  name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </BottomSheetModal>

      <CameraCaptureModal
        visible={sigCamOpen}
        title="Foto Tanda Tangan Digital"
        onClose={() => setSigCamOpen(false)}
        onCaptured={(p) => {
          if (p.base64) {
            setSignatureUrl(`data:image/jpeg;base64,${p.base64}`);
          } else {
            setSignatureUrl(p.uri);
          }
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 13,
    padding: 4,
    marginBottom: 14,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  tabBtnActive: {
    backgroundColor: COLORS.surface,
    shadowColor: '#0B2545',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  tabText: { fontSize: 12.5, fontWeight: '700', color: COLORS.textMuted },
  tabTextActive: { color: COLORS.primary, fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 12,
  },
  pwNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    borderRadius: 12,
    padding: 11,
    marginBottom: 14,
  },
  pwNoticeText: { flex: 1, fontSize: 12, color: '#1E3A8A', lineHeight: 17 },
  pwWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  pwInput: { flex: 1, paddingVertical: 11, fontSize: 14, color: COLORS.text },
  sigHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  clearSigText: { fontSize: 12, fontWeight: '700', color: COLORS.danger },
  sigPreviewBox: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    padding: 8,
    marginBottom: 8,
    alignItems: 'center',
  },
  sigPreviewImg: { width: '100%', height: 70 },
  sigBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.2,
    borderStyle: 'dashed',
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
    borderRadius: 12,
    paddingVertical: 11,
    marginBottom: 6,
  },
  sigBtnText: { fontSize: 12.5, fontWeight: '700', color: COLORS.primary },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 13,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  disabled: { opacity: 0.7 },
  submitText: { color: COLORS.white, fontSize: 14.5, fontWeight: '800' },
});
