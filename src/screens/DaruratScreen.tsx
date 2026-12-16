import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { AppHeader } from '../components/AppHeader';
import { CameraCaptureModal, CapturedPhoto } from '../components/CameraCaptureModal';
import { PhotoPickerCard } from '../components/PhotoPickerCard';
import { SelectPickerField } from '../components/SelectPickerField';
import { COLORS, getAssetLabel } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { enqueueOfflineAction } from '../services/offlineQueue';
import { petugasService } from '../services/petugasService';
import { AssetItem } from '../types';
import { getErrorMessage } from '../utils/errorHelper';
import { appendFileToFormData } from '../utils/formDataHelper';

const QUICK_REASONS = ['Kendala Teknis', 'Cuaca Buruk', 'Darurat Medis', 'Bahan Bakar Minimum'];

export function DaruratScreen() {
  const { isOnline, refreshQueueCount } = useAuth();
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [regNumber, setRegNumber] = useState('');
  const [airlineName, setAirlineName] = useState('');
  const [picName, setPicName] = useState('');
  const [picPhone, setPicPhone] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState<number | null>(null);
  const [parkingLocation, setParkingLocation] = useState('');
  const [reason, setReason] = useState('');
  const [photo, setPhoto] = useState<CapturedPhoto | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadAssets = useCallback(async () => {
    try {
      const data = await petugasService.getAssets();
      setAssets(data);
    } catch {
      // handled gracefully when offline
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadAssets();
    }, [loadAssets])
  );

  const handleQuickReason = (tag: string) => {
    setReason((prev) => {
      if (!prev.trim()) return tag;
      if (prev.toLowerCase().includes(tag.toLowerCase())) return prev;
      return `${prev.trim()} — ${tag}`;
    });
  };

  const handleSubmit = async () => {
    if (!regNumber.trim() || !airlineName.trim() || !reason.trim()) {
      Alert.alert('Data Wajib', 'Isi nomor registrasi pesawat, maskapai, dan alasan darurat.');
      return;
    }
    setSubmitting(true);
    const fullReason = photo ? `${reason.trim()} [GPS: ${photo.coordsText}]` : reason.trim();

    try {
      if (!isOnline) {
        await enqueueOfflineAction(
          `emg-${Date.now()}`,
          '/logs/emergency-checkin',
          'POST',
          {
            registration_number: regNumber.trim().toUpperCase(),
            airline_name: airlineName.trim(),
            pic_name: picName.trim(),
            pic_phone: picPhone.trim(),
            asset_id: selectedAssetId,
            parking_location: parkingLocation.trim() || 'Apron Darurat',
            emergency_reason: fullReason,
          },
          photo?.uri
        );
        await refreshQueueCount();
        Alert.alert('Tersimpan Offline', 'Laporan darurat disimpan di antrean lokal & akan dikirim otomatis.');
      } else {
        const fd = new FormData();
        fd.append('registration_number', regNumber.trim().toUpperCase());
        fd.append('airline_name', airlineName.trim());
        fd.append('pic_name', picName.trim());
        fd.append('pic_phone', picPhone.trim());
        if (selectedAssetId) fd.append('asset_id', String(selectedAssetId));
        fd.append('parking_location', parkingLocation.trim() || 'Apron Darurat');
        fd.append('emergency_reason', fullReason);
        if (photo) {
          appendFileToFormData(fd, 'log_evidence', {
            uri: photo.uri,
            name: `emergency_${Date.now()}.jpg`,
            type: 'image/jpeg',
          });
        }
        await petugasService.emergencyCheckin(fd);
        Alert.alert('Tercatat', 'Pendaratan darurat berhasil dicatat dan diteruskan ke Dinas.');
      }
      setRegNumber('');
      setAirlineName('');
      setPicName('');
      setPicPhone('');
      setSelectedAssetId(null);
      setParkingLocation('');
      setReason('');
      setPhoto(null);
    } catch (err: unknown) {
      Alert.alert('Gagal', getErrorMessage(err, 'Gagal mencatat pendaratan darurat.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.root}>
      <AppHeader
        title="Pendaratan Darurat"
        subtitle="Pelaporan Cepat Kondisi Darurat Sisi Udara"
        accentColor="#7F1D1D"
        backgroundImage={require('../../assets/images/topbar-darurat.jpg')}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.alertBox}>
            <View style={styles.alertIconWrap}>
              <Ionicons name="warning" size={20} color={COLORS.danger} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.alertTitle}>PROTOKOL PRIORITAS DARURAT</Text>
              <Text style={styles.alertText}>
                Laporan langsung masuk ke antrean koordinasi Dinas &amp; PKP-PK untuk penanganan segera.
              </Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.sectionBadge, { backgroundColor: COLORS.dangerSoft }]}>
                <Ionicons name="airplane" size={15} color={COLORS.danger} />
              </View>
              <Text style={styles.cardTitle}>Identitas Armada &amp; Operator</Text>
            </View>

            <Text style={styles.label}>Nomor Registrasi Pesawat *</Text>
            <TextInput
              style={[styles.input, styles.regInput]}
              placeholder="Contoh: PK-EMG"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
              value={regNumber}
              onChangeText={setRegNumber}
            />

            <Text style={styles.label}>Nama Maskapai / Operator *</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: PT Nasional Global Aviation"
              placeholderTextColor="#94A3B8"
              value={airlineName}
              onChangeText={setAirlineName}
            />

            <View style={styles.twoColRow}>
              <View style={styles.col}>
                <Text style={styles.label}>Nama PIC / Pilot</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Nama PIC"
                  placeholderTextColor="#94A3B8"
                  value={picName}
                  onChangeText={setPicName}
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>No. Telepon PIC</Text>
                <TextInput
                  style={styles.input}
                  placeholder="08..."
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                  value={picPhone}
                  onChangeText={setPicPhone}
                />
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.sectionBadge, { backgroundColor: COLORS.warningSoft }]}>
                <Ionicons name="location" size={15} color={COLORS.warning} />
              </View>
              <Text style={styles.cardTitle}>Penempatan &amp; Kronologi Darurat</Text>
            </View>

            {assets.length > 0 ? (
              <SelectPickerField
                label="Lokasi Aset Penempatan (Opsional)"
                placeholder="Pilih aset penempatan darurat"
                sheetTitle="Pilih Lokasi Aset"
                icon="location-outline"
                items={assets.map((a) => ({
                  id: a.id,
                  title: getAssetLabel(a),
                  subtitle: [a.kode_aset || a.code, a.lokasi].filter(Boolean).join(' • ') || undefined,
                }))}
                selectedId={selectedAssetId}
                allowClear
                onSelect={setSelectedAssetId}
              />
            ) : null}

            <Text style={styles.label}>Stand / Area Parkir</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Apron Darurat Stand 02"
              placeholderTextColor="#94A3B8"
              value={parkingLocation}
              onChangeText={setParkingLocation}
            />

            <Text style={styles.label}>Alasan Pendaratan Darurat *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              {QUICK_REASONS.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={styles.reasonChip}
                  onPress={() => handleQuickReason(item)}
                  activeOpacity={0.75}
                >
                  <Ionicons name="add" size={12} color={COLORS.danger} />
                  <Text style={styles.reasonChipText}>{item}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Jelaskan kondisi teknis, cuaca, atau kebutuhan penanganan darurat..."
              placeholderTextColor="#94A3B8"
              multiline
              value={reason}
              onChangeText={setReason}
            />
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.sectionBadge, { backgroundColor: COLORS.primarySoft }]}>
                <Ionicons name="camera" size={15} color={COLORS.primary} />
              </View>
              <Text style={styles.cardTitle}>Dokumentasi Lapangan</Text>
            </View>

            <PhotoPickerCard
              photo={photo}
              title="Ambil Foto Kondisi Pesawat + GPS"
              subtitle="Lampirkan bukti visual posisi pesawat di apron/landasan"
              doneTitle="Foto Kondisi Pesawat Siap"
              tone="danger"
              onPress={() => setCameraOpen(true)}
            />
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.85}
          >
            {submitting ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <View style={styles.submitRow}>
                <Ionicons name="alert-circle" size={18} color={COLORS.white} />
                <Text style={styles.submitText}>Kirim Laporan Darurat</Text>
              </View>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <CameraCaptureModal
        visible={cameraOpen}
        title="Foto Bukti Pendaratan Darurat"
        onClose={() => setCameraOpen(false)}
        onCaptured={(p) => setPhoto(p)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { padding: 16, paddingBottom: 32 },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 16,
    padding: 13,
    marginBottom: 14,
  },
  alertIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertTitle: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
    color: '#991B1B',
  },
  alertText: {
    fontSize: 12,
    color: '#7F1D1D',
    marginTop: 2,
    lineHeight: 17,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    shadowColor: '#0B2545',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 8,
  },
  sectionBadge: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  col: { flex: 1 },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: COLORS.bg,
    fontSize: 14,
    color: COLORS.text,
  },
  regInput: {
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  textArea: {
    minHeight: 84,
    textAlignVertical: 'top',
    marginTop: 6,
  },
  chipScroll: { marginVertical: 4 },
  reasonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 8,
  },
  reasonChipText: { fontSize: 11.5, fontWeight: '700', color: COLORS.danger },
  submitBtn: {
    marginTop: 2,
    backgroundColor: COLORS.danger,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    shadowColor: COLORS.danger,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 5,
  },
  submitRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  submitText: { color: COLORS.white, fontWeight: '800', fontSize: 15 },
});
