import { StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import { BottomSheetModal } from '../BottomSheetModal';
import { CapturedPhoto } from '../CameraCaptureModal';
import { PhotoPickerCard } from '../PhotoPickerCard';
import { SelectPickerField } from '../SelectPickerField';
import { COLORS, getAssetLabel, getTenantLabel } from '../../constants/theme';
import { AssetItem, TenantItem } from '../../types';

interface ManualAircraftModalProps {
  visible: boolean;
  assets: AssetItem[];
  tenants: TenantItem[];
  manualReg: string;
  manualLocation: string;
  manualAssetId: number | null;
  manualTenantId: number | null;
  manualPhoto: CapturedPhoto | null;
  onChangeReg: (value: string) => void;
  onChangeLocation: (value: string) => void;
  onChangeAssetId: (value: number | null) => void;
  onChangeTenantId: (value: number | null) => void;
  onOpenCamera: () => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function ManualAircraftModal({
  visible,
  assets,
  tenants,
  manualReg,
  manualLocation,
  manualAssetId,
  manualTenantId,
  manualPhoto,
  onChangeReg,
  onChangeLocation,
  onChangeAssetId,
  onChangeTenantId,
  onOpenCamera,
  onSubmit,
  onClose,
}: ManualAircraftModalProps) {
  return (
    <BottomSheetModal
      visible={visible}
      title="Tambah Pesawat Menginap"
      subtitle="Pesawat transit atau insidentil luar jadwal"
      icon="airplane"
      onClose={onClose}
      footer={
        <TouchableOpacity style={styles.submitBtn} onPress={onSubmit} activeOpacity={0.85}>
          <Text style={styles.submitText}>Tambahkan ke Daftar Menginap</Text>
        </TouchableOpacity>
      }
    >
      <Text style={styles.label}>Nomor Registrasi Pesawat *</Text>
      <TextInput
        style={styles.input}
        placeholder="Contoh: PK-GCA"
        placeholderTextColor="#94A3B8"
        autoCapitalize="characters"
        value={manualReg}
        onChangeText={onChangeReg}
      />

      <Text style={styles.label}>Lokasi Stand / Hanggar</Text>
      <TextInput
        style={styles.input}
        placeholder="Contoh: Apron Utara / Hanggar A"
        placeholderTextColor="#94A3B8"
        value={manualLocation}
        onChangeText={onChangeLocation}
      />

      <SelectPickerField
        label="Fasilitas (Opsional)"
        placeholder="Pilih fasilitas hanggar / apron"
        sheetTitle="Pilih Fasilitas"
        icon="location-outline"
        items={assets.map((a) => ({
          id: a.id,
          title: getAssetLabel(a),
          subtitle: [a.kode_aset || a.code, a.lokasi].filter(Boolean).join(' • ') || undefined,
        }))}
        selectedId={manualAssetId}
        allowClear
        onSelect={onChangeAssetId}
      />

      <SelectPickerField
        label="Maskapai / Tenant (Opsional)"
        placeholder="Pilih maskapai atau tenant"
        sheetTitle="Pilih Maskapai / Tenant"
        icon="business-outline"
        items={tenants.map((t) => ({
          id: t.id,
          title: getTenantLabel(t),
        }))}
        selectedId={manualTenantId}
        allowClear
        onSelect={onChangeTenantId}
      />

      <PhotoPickerCard
        photo={manualPhoto}
        title="Ambil Foto Bukti Fisik *"
        subtitle="Dokumentasi pesawat menginap manual"
        doneTitle="Foto Bukti Fisik Siap"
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
    color: COLORS.text,
    fontSize: 13.5,
    backgroundColor: '#FAFCFF',
    marginBottom: 10,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 15,
    marginTop: 4,
  },
  submitText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
