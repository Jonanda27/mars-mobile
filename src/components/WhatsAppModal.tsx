import { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, getAssetLabel, getTenantLabel } from '../constants/theme';
import { FlightSchedule } from '../types';
import { BottomSheetModal } from './BottomSheetModal';

interface WhatsAppModalProps {
  schedule: FlightSchedule | null;
  onClose: () => void;
}

function normalizeWaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export function WhatsAppModal({ schedule, onClose }: WhatsAppModalProps) {
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (!schedule) return;
    setPhone(schedule.tenant?.nomor_telepon || '');
  }, [schedule]);

  if (!schedule) return null;

  const tenantName =
    schedule.tenant?.nama_perusahaan ||
    (schedule.tenants ? getTenantLabel(schedule.tenants) : 'Tenant');
  const regNumber =
    schedule.aircrafts?.registration_number ||
    schedule.registration_number ||
    schedule.aircraft_reg ||
    '-';
  const aircraftType = schedule.aircraft_type || schedule.aircrafts?.type || 'Pesawat Standar';
  const parkingLoc = schedule.assets
    ? getAssetLabel(schedule.assets)
    : schedule.parking_location || 'Hanggar Mozes Kilangin';
  const waktuIso = schedule.estimated_arrival || schedule.scheduled_arrival;
  const waktuMasuk = waktuIso ? `${new Date(waktuIso).toLocaleString('id-ID')} WIT` : '-';
  const ticketUrl = `https://mars.mimikakab.net/cetak/tiket-izin/${schedule.id}`;

  const messageText = `*PEMBERITAHUAN IZIN MASUK HANGGAR*
*BANDARA MOZES KILANGIN TIMIKA*

Yth. Manajemen *${tenantName}*,

Pengajuan Jadwal Masuk & Penempatan Pesawat Anda telah *DISETUJUI*.

*Rincian Izin Masuk (E-Gate Pass):*
- No. Izin: *${schedule.schedule_number || `#${schedule.id}`}*
- Tanda Pendaftaran: *${regNumber}* (${aircraftType})
- Alokasi Penempatan: *${parkingLoc}*
- Estimasi Waktu Masuk: *${waktuMasuk}*
- Status Izin: *DISETUJUI & VALID*

*Tautan E-Tiket PDF Resmi:*
${ticketUrl}

Harap tunjukkan tiket ini kepada Petugas Pos Jaga / Marshaller Airside saat pesawat tiba di bandara.

Terima kasih,
*Petugas Lapangan Hanggar & Apron*
Bandara Mozes Kilangin Timika`;

  const handleSend = async () => {
    const normalized = normalizeWaPhone(phone);
    if (!normalized || normalized.length < 9) {
      Alert.alert('Perhatian', 'Masukkan nomor WhatsApp tenant yang valid.');
      return;
    }
    const url = `https://wa.me/${normalized}?text=${encodeURIComponent(messageText)}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert('Tidak Dapat Membuka WhatsApp', 'Pastikan aplikasi WhatsApp terpasang di perangkat.');
        return;
      }
      await Linking.openURL(url);
      onClose();
    } catch {
      Alert.alert('Gagal', 'Tidak dapat membuka WhatsApp.');
    }
  };

  return (
    <BottomSheetModal
      visible={Boolean(schedule)}
      title="Kirim Izin via WhatsApp"
      subtitle={`${regNumber} • ${tenantName}`}
      icon="logo-whatsapp"
      iconColor="#059669"
      iconBg="#ECFDF5"
      onClose={onClose}
      footer={
        <TouchableOpacity style={styles.sendBtn} onPress={() => void handleSend()} activeOpacity={0.85}>
          <Ionicons name="send" size={16} color={COLORS.white} />
          <Text style={styles.sendText}>Buka &amp; Kirim di WhatsApp</Text>
        </TouchableOpacity>
      }
    >
      <Text style={styles.label}>Nomor WhatsApp Tenant *</Text>
      <TextInput
        style={styles.input}
        value={phone}
        onChangeText={setPhone}
        placeholder="Contoh: 081234567890"
        placeholderTextColor="#94A3B8"
        keyboardType="phone-pad"
      />

      <Text style={styles.label}>Pratinjau Pesan Resmi</Text>
      <View style={styles.previewBox}>
        <Text style={styles.previewText}>{messageText}</Text>
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 14,
  },
  previewBox: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 12,
    padding: 12,
  },
  previewText: {
    fontSize: 11.5,
    color: '#14532D',
    lineHeight: 17,
  },
  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#059669',
    borderRadius: 13,
    paddingVertical: 14,
  },
  sendText: {
    color: COLORS.white,
    fontSize: 14.5,
    fontWeight: '800',
  },
});
