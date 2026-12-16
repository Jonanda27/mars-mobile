import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import { BottomSheetModal } from '../BottomSheetModal';
import { CapturedPhoto } from '../CameraCaptureModal';
import { PhotoPickerCard } from '../PhotoPickerCard';
import { SelectPickerField } from '../SelectPickerField';
import { COLORS, getAssetLabel, getTenantLabel } from '../../constants/theme';
import { AssetItem, TenantItem } from '../../types';

interface LogEntryModalProps {
  visible: boolean;
  submitting: boolean;
  regNumber: string;
  parkingLocation: string;
  notes: string;
  selectedTenantId: number | null;
  selectedAssetId: number | null;
  photo: CapturedPhoto | null;
  tenants: TenantItem[];
  assets: AssetItem[];
  onChangeRegNumber: (value: string) => void;
  onChangeParkingLocation: (value: string) => void;
  onChangeNotes: (value: string) => void;
  onChangeTenantId: (value: number | null) => void;
  onChangeAssetId: (value: number | null) => void;
  onOpenCamera: () => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function LogEntryModal({
  visible,
  submitting,
  regNumber,
  parkingLocation,
  notes,
  selectedTenantId,
  selectedAssetId,
  photo,
  tenants,
  assets,
  onChangeRegNumber,
  onChangeParkingLocation,
  onChangeNotes,
  onChangeTenantId,
  onChangeAssetId,
  onOpenCamera,
  onSubmit,
  onClose,
}: LogEntryModalProps) {
  return (
    <BottomSheetModal
      visible={visible}
      title="Catat Check-In Manual"
      subtitle="Kedatangan & alokasi stand fasilitas"
      icon="airplane"
      onClose={onClose}
      footer={
        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
          onPress={onSubmit}
          disabled={submitting}
          activeOpacity={0.85}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.submitBtnText}>Simpan Check-In</Text>
          )}
        </TouchableOpacity>
      }
    >
      <Text style={styles.label}>Nomor Registrasi Pesawat *</Text>
      <TextInput
        style={[styles.input, styles.regInput]}
        placeholder="Contoh: PK-AVP"
        placeholderTextColor="#94A3B8"
        autoCapitalize="characters"
        value={regNumber}
        onChangeText={onChangeRegNumber}
      />

      <SelectPickerField
        label="Pilih Tenant / Maskapai *"
        placeholder="Pilih tenant atau maskapai"
        sheetTitle="Pilih Tenant / Maskapai"
        icon="business-outline"
        items={tenants.map((t) => ({
          id: t.id,
          title: getTenantLabel(t),
        }))}
        selectedId={selectedTenantId}
        onSelect={onChangeTenantId}
      />

      <SelectPickerField
        label="Pilih Aset / Fasilitas *"
        placeholder="Pilih fasilitas hanggar / apron"
        sheetTitle="Pilih Aset / Fasilitas"
        icon="location-outline"
        items={assets.map((a) => ({
          id: a.id,
          title: getAssetLabel(a),
          subtitle: [a.kode_aset || a.code, a.lokasi].filter(Boolean).join(' • ') || undefined,
        }))}
        selectedId={selectedAssetId}
        onSelect={onChangeAssetId}
      />

      <Text style={styles.label}>Stand / Lokasi Parkir</Text>
      <TextInput
        style={styles.input}
        placeholder="Contoh: STAND 01 / Hanggar"
        placeholderTextColor="#94A3B8"
        value={parkingLocation}
        onChangeText={onChangeParkingLocation}
      />

      <Text style={styles.label}>Catatan Operasional</Text>
      <TextInput
        style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
        placeholder="Catatan tambahan (opsional)"
        placeholderTextColor="#94A3B8"
        value={notes}
        onChangeText={onChangeNotes}
        multiline
      />

      <PhotoPickerCard
        photo={photo}
        title="Ambil Foto Bukti + GPS *"
        subtitle="Wajib untuk dokumentasi fisik pesawat masuk"
        doneTitle="Foto Bukti + GPS Siap"
        onPress={onOpenCamera}
      />
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginBottom: 6, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 13.5,
    color: COLORS.text,
    marginBottom: 12,
    backgroundColor: '#FAFCFF',
  },
  regInput: { fontWeight: '800', letterSpacing: 1 },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  submitBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
});
