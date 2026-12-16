import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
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
import { BottomSheetModal } from '../components/BottomSheetModal';
import { QrScannerModal } from '../components/QrScannerModal';
import { WhatsAppModal } from '../components/WhatsAppModal';
import { COLORS, getAssetLabel, getTenantLabel } from '../constants/theme';
import { petugasService } from '../services/petugasService';
import { ExtensionRequestItem, FlightSchedule } from '../types';
import { getErrorMessage } from '../utils/errorHelper';

function getScheduleTone(status?: string) {
  if (status === 'Disetujui') {
    return { accent: COLORS.success, bg: COLORS.successSoft };
  }
  if (status === 'Ditolak' || status === 'Cancelled') {
    return { accent: COLORS.danger, bg: COLORS.dangerSoft };
  }
  if (
    status === 'Menunggu Verifikasi Petugas' ||
    status === 'Menunggu Verifikasi' ||
    status === 'Pending'
  ) {
    return { accent: COLORS.warning, bg: COLORS.warningSoft };
  }
  return { accent: COLORS.primary, bg: COLORS.primarySoft };
}

export function VerifikasiScreen() {
  const [tab, setTab] = useState<'jadwal' | 'perpanjangan'>('jadwal');
  const [searchQuery, setSearchQuery] = useState('');
  const [schedules, setSchedules] = useState<FlightSchedule[]>([]);
  const [extensions, setExtensions] = useState<ExtensionRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [waSchedule, setWaSchedule] = useState<FlightSchedule | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<{
    item: FlightSchedule;
    status: 'Disetujui' | 'Ditolak';
  } | null>(null);
  const [verifyLocation, setVerifyLocation] = useState('');
  const [verifyNotes, setVerifyNotes] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [schedData, extData] = await Promise.all([
        petugasService.getSchedules(),
        petugasService.getPendingExtensions(),
      ]);
      setSchedules(schedData);
      setExtensions(extData);
    } catch (err: unknown) {
      Alert.alert('Gagal Memuat', getErrorMessage(err, 'Tidak dapat memuat data.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  const openVerifyModal = (item: FlightSchedule, status: 'Disetujui' | 'Ditolak') => {
    setVerifyLocation(
      item.parking_location || (item.assets ? getAssetLabel(item.assets) : 'Hanggar')
    );
    setVerifyNotes(item.officer_notes || '');
    setVerifyTarget({ item, status });
  };

  const handleConfirmVerify = async () => {
    if (!verifyTarget) return;
    const { item, status } = verifyTarget;
    setBusyId(item.id);
    try {
      await petugasService.verifySchedule(item.id, {
        status,
        parking_location: verifyLocation.trim() || 'Hanggar',
        officer_notes: verifyNotes.trim() || undefined,
      });
      setVerifyTarget(null);
      Alert.alert('Berhasil', `Jadwal #${item.id} telah ${status.toLowerCase()}.`);
      await loadData();
    } catch (err: unknown) {
      Alert.alert('Gagal', getErrorMessage(err, 'Gagal memverifikasi jadwal.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleCheckInSchedule = async (item: FlightSchedule) => {
    setBusyId(item.id);
    try {
      await petugasService.checkInFromSchedule(item.id, {
        parking_location: item.parking_location || 'Apron',
      });
      Alert.alert('Check-In Berhasil', 'Armada berhasil dicatat masuk fasilitas.');
      await loadData();
    } catch (err: unknown) {
      Alert.alert('Gagal Check-In', getErrorMessage(err, 'Gagal melakukan check-in.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleQrScanned = async (raw: string) => {
    setScannerOpen(false);
    const match =
      raw.match(/tiket-izin\/(\d+)/) ||
      raw.match(/ticket\/(\d+)/) ||
      raw.match(/(\d+)\s*$/);
    const scheduleId = match ? Number(match[1]) : Number(raw);
    if (!Number.isFinite(scheduleId) || scheduleId <= 0) {
      Alert.alert('QR Tidak Dikenal', `Isi QR: ${raw}`);
      return;
    }
    const target = schedules.find((s) => s.id === scheduleId);
    if (!target) {
      Alert.alert('Tiket Tidak Ditemukan', `Jadwal #${scheduleId} tidak ditemukan di daftar aktif.`);
      return;
    }
    Alert.alert(
      `Tiket Jadwal #${target.id}`,
      `Armada: ${target.aircrafts?.registration_number || target.registration_number || '-'}\nStatus: ${target.status}`,
      target.status === 'Disetujui'
        ? [
            { text: 'Batal', style: 'cancel' },
            { text: 'Check-In Sekarang', onPress: () => void handleCheckInSchedule(target) },
          ]
        : [{ text: 'Tutup' }]
    );
  };

  const handleReviewExtension = async (id: number, action: 'APPROVE' | 'REJECT') => {
    setBusyId(id);
    try {
      await petugasService.reviewExtension(id, action);
      Alert.alert('Berhasil', `Permohonan perpanjangan #${id} diproses.`);
      await loadData();
    } catch (err: unknown) {
      Alert.alert('Gagal', getErrorMessage(err, 'Gagal memproses perpanjangan.'));
    } finally {
      setBusyId(null);
    }
  };

  const filteredSchedules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return schedules;
    return schedules.filter((item) => {
      const reg = (
        item.aircrafts?.registration_number ||
        item.registration_number ||
        item.aircraft_reg ||
        ''
      ).toLowerCase();
      const tenant = (
        item.tenants ? getTenantLabel(item.tenants) : item.tenant?.nama_perusahaan || item.airline_name || ''
      ).toLowerCase();
      const loc = (item.assets ? getAssetLabel(item.assets) : item.parking_location || '').toLowerCase();
      return reg.includes(q) || tenant.includes(q) || loc.includes(q);
    });
  }, [schedules, searchQuery]);

  const filteredExtensions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return extensions;
    return extensions.filter((ext) => {
      const num = (ext.nomor_pengajuan || ext.application_number || `#${ext.id}`).toLowerCase();
      const tenant = getTenantLabel(ext.tenants).toLowerCase();
      const asset = (ext.assets ? getAssetLabel(ext.assets) : '').toLowerCase();
      return num.includes(q) || tenant.includes(q) || asset.includes(q);
    });
  }, [extensions, searchQuery]);

  return (
    <View style={styles.root}>
      <AppHeader
        title="Verifikasi Lapangan"
        subtitle="Jadwal Masuk Pesawat & Pengajuan Perpanjangan"
        backgroundImage={require('../../assets/images/topbar-verifikasi.jpg')}
      />
      <ScrollView
        contentContainerStyle={styles.body}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={COLORS.primary}
            onRefresh={() => {
              setRefreshing(true);
              void loadData();
            }}
          />
        }
      >
        <View style={styles.topControlRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={17} color={COLORS.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Cari registrasi, tenant, atau nomor..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={17} color="#94A3B8" />
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            style={styles.qrIconBtn}
            onPress={() => setScannerOpen(true)}
            activeOpacity={0.85}
            accessibilityLabel="Scan QR Tiket"
          >
            <Ionicons name="qr-code-outline" size={20} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.segmentWrap}>
          <TouchableOpacity
            style={[styles.segmentBtn, tab === 'jadwal' && styles.segmentActive]}
            onPress={() => setTab('jadwal')}
            activeOpacity={0.85}
          >
            <Text style={[styles.segmentText, tab === 'jadwal' && styles.segmentTextActive]}>
              Jadwal Masuk ({schedules.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segmentBtn, tab === 'perpanjangan' && styles.segmentActive]}
            onPress={() => setTab('perpanjangan')}
            activeOpacity={0.85}
          >
            <Text style={[styles.segmentText, tab === 'perpanjangan' && styles.segmentTextActive]}>
              Perpanjangan ({extensions.length})
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 18 }} /> : null}

        {tab === 'jadwal' ? (
          filteredSchedules.length === 0 && !loading ? (
            <View style={styles.emptyCard}>
              <Ionicons name="calendar-outline" size={28} color="#94A3B8" />
              <Text style={styles.emptyTitle}>Tidak Ada Jadwal</Text>
              <Text style={styles.emptyText}>
                {searchQuery
                  ? 'Tidak ditemukan jadwal yang sesuai dengan pencarian.'
                  : 'Belum ada jadwal penerbangan yang terdaftar.'}
              </Text>
            </View>
          ) : (
            filteredSchedules.map((item) => {
              const reg =
                item.aircrafts?.registration_number ||
                item.registration_number ||
                item.aircraft_reg ||
                `Jadwal #${item.id}`;
              const tenant = item.tenants
                ? getTenantLabel(item.tenants)
                : item.tenant?.nama_perusahaan || item.airline_name || '-';
              const location = item.assets
                ? getAssetLabel(item.assets)
                : item.parking_location || '-';
              const arrivalIso = item.estimated_arrival || item.scheduled_arrival;
              const tone = getScheduleTone(item.status);
              const isPending =
                item.status === 'Menunggu Verifikasi Petugas' ||
                item.status === 'Menunggu Verifikasi' ||
                item.status === 'Pending';
              const isBusy = busyId === item.id;

              return (
                <View key={item.id} style={styles.itemCard}>
                  <View style={styles.cardTop}>
                    <View style={styles.cardTopLeft}>
                      <View style={[styles.accentBar, { backgroundColor: tone.accent }]} />
                      <View style={[styles.iconBadge, { backgroundColor: tone.bg }]}>
                        <Ionicons name="airplane" size={16} color={tone.accent} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>{reg}</Text>
                        <Text style={styles.itemSub} numberOfLines={1}>
                          {tenant}
                        </Text>
                      </View>
                    </View>
                    <View style={[styles.statusChip, { backgroundColor: tone.bg }]}>
                      <Text style={[styles.statusChipText, { color: tone.accent }]}>
                        {item.status}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.metaBox}>
                    <View style={styles.metaRow}>
                      <Ionicons name="location-outline" size={13} color={COLORS.textMuted} />
                      <Text style={styles.metaText} numberOfLines={1}>
                        {location}
                      </Text>
                    </View>
                    <View style={styles.metaRow}>
                      <Ionicons name="time-outline" size={13} color={COLORS.textMuted} />
                      <Text style={styles.metaText}>
                        {arrivalIso ? new Date(arrivalIso).toLocaleString('id-ID') : '-'}
                      </Text>
                    </View>
                  </View>

                  {isPending ? (
                    <View style={styles.btnRow}>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.approveBtn]}
                        disabled={isBusy}
                        onPress={() => openVerifyModal(item, 'Disetujui')}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="checkmark-circle-outline" size={16} color={COLORS.white} />
                        <Text style={styles.actionBtnText}>Setujui</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.rejectBtn]}
                        disabled={isBusy}
                        onPress={() => openVerifyModal(item, 'Ditolak')}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="close-circle-outline" size={16} color={COLORS.white} />
                        <Text style={styles.actionBtnText}>Tolak</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}

                  {item.status === 'Disetujui' ? (
                    <View style={styles.btnRow}>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.checkinBtn]}
                        disabled={isBusy}
                        onPress={() => void handleCheckInSchedule(item)}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="log-in-outline" size={16} color={COLORS.white} />
                        <Text style={styles.actionBtnText}>Check-In Masuk</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.waBtn]}
                        onPress={() => setWaSchedule(item)}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="logo-whatsapp" size={15} color={COLORS.white} />
                        <Text style={styles.actionBtnText}>Kirim WhatsApp</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              );
            })
          )
        ) : filteredExtensions.length === 0 && !loading ? (
          <View style={styles.emptyCard}>
            <Ionicons name="document-text-outline" size={28} color="#94A3B8" />
            <Text style={styles.emptyTitle}>Tidak Ada Pengajuan Perpanjangan</Text>
            <Text style={styles.emptyText}>
              {searchQuery
                ? 'Tidak ditemukan permohonan yang sesuai dengan pencarian.'
                : 'Tidak ada pengajuan perpanjangan sewa yang menunggu verifikasi.'}
            </Text>
          </View>
        ) : (
          filteredExtensions.map((ext) => {
            const isBusy = busyId === ext.id;
            return (
              <View key={ext.id} style={styles.itemCard}>
                <View style={styles.cardTop}>
                  <View style={styles.cardTopLeft}>
                    <View style={[styles.accentBar, { backgroundColor: COLORS.warning }]} />
                    <View style={[styles.iconBadge, { backgroundColor: COLORS.warningSoft }]}>
                      <Ionicons name="calendar-outline" size={16} color={COLORS.warning} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>
                        {ext.nomor_pengajuan || ext.application_number || `Permohonan #${ext.id}`}
                      </Text>
                      <Text style={styles.itemSub} numberOfLines={1}>
                        {getTenantLabel(ext.tenants)}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.statusChip, { backgroundColor: COLORS.warningSoft }]}>
                    <Text style={[styles.statusChipText, { color: COLORS.warning }]}>
                      {ext.status}
                    </Text>
                  </View>
                </View>

                <View style={styles.metaBox}>
                  <View style={styles.metaRow}>
                    <Ionicons name="location-outline" size={13} color={COLORS.textMuted} />
                    <Text style={styles.metaText} numberOfLines={1}>
                      {ext.assets ? getAssetLabel(ext.assets) : 'Hanggar / Apron'}
                    </Text>
                  </View>
                </View>

                <View style={styles.btnRow}>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.approveBtn]}
                    disabled={isBusy}
                    onPress={() => void handleReviewExtension(ext.id, 'APPROVE')}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="checkmark-circle-outline" size={16} color={COLORS.white} />
                    <Text style={styles.actionBtnText}>Setujui</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.rejectBtn]}
                    disabled={isBusy}
                    onPress={() => void handleReviewExtension(ext.id, 'REJECT')}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="close-circle-outline" size={16} color={COLORS.white} />
                    <Text style={styles.actionBtnText}>Tolak</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <QrScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={(d) => void handleQrScanned(d)}
      />
      <WhatsAppModal schedule={waSchedule} onClose={() => setWaSchedule(null)} />

      <BottomSheetModal
        visible={Boolean(verifyTarget)}
        title={verifyTarget?.status === 'Disetujui' ? 'Setujui Jadwal Masuk' : 'Tolak Jadwal Masuk'}
        subtitle={`Jadwal #${verifyTarget?.item.id ?? '-'}`}
        icon={verifyTarget?.status === 'Disetujui' ? 'checkmark-circle' : 'close-circle'}
        iconColor={verifyTarget?.status === 'Disetujui' ? COLORS.success : COLORS.danger}
        iconBg={verifyTarget?.status === 'Disetujui' ? COLORS.successSoft : COLORS.dangerSoft}
        onClose={() => setVerifyTarget(null)}
        footer={
          <TouchableOpacity
            style={[
              styles.actionBtn,
              verifyTarget?.status === 'Disetujui' ? styles.approveBtn : styles.rejectBtn,
              { flex: 0, paddingVertical: 13 },
            ]}
            disabled={busyId !== null}
            onPress={() => void handleConfirmVerify()}
          >
            <Text style={styles.actionBtnText}>
              {busyId !== null
                ? 'Memproses...'
                : verifyTarget?.status === 'Disetujui'
                ? 'Konfirmasi Setujui'
                : 'Konfirmasi Tolak'}
            </Text>
          </TouchableOpacity>
        }
      >
        <Text style={styles.modalLabel}>Alokasi Lokasi Parkir / Stand</Text>
        <TextInput
          style={styles.modalInput}
          value={verifyLocation}
          onChangeText={setVerifyLocation}
          placeholder="Contoh: Hanggar A / Stand 01"
          placeholderTextColor="#94A3B8"
        />
        <Text style={styles.modalLabel}>Catatan Petugas (Opsional)</Text>
        <TextInput
          style={[styles.modalInput, { minHeight: 74, textAlignVertical: 'top' }]}
          value={verifyNotes}
          onChangeText={setVerifyNotes}
          placeholder="Catatan hasil verifikasi lapangan..."
          placeholderTextColor="#94A3B8"
          multiline
        />
      </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { padding: 16, paddingBottom: 28 },
  topControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13.5,
    color: COLORS.text,
  },
  qrIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0B2545',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 3,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 14,
    padding: 4,
    marginBottom: 14,
  },
  segmentBtn: { flex: 1, paddingVertical: 9, borderRadius: 11, alignItems: 'center' },
  segmentActive: {
    backgroundColor: COLORS.surface,
    shadowColor: '#0B2545',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentText: { fontSize: 12.5, fontWeight: '700', color: COLORS.textMuted },
  segmentTextActive: { color: COLORS.text, fontWeight: '800' },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text, marginTop: 8 },
  emptyText: { fontSize: 12, color: COLORS.textMuted, textAlign: 'center', marginTop: 4 },
  itemCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    shadowColor: '#0B2545',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTopLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  accentBar: { width: 4, height: 32, borderRadius: 2 },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  itemSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 1 },
  statusChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    maxWidth: 135,
  },
  statusChipText: { fontSize: 10.5, fontWeight: '800' },
  metaBox: {
    marginTop: 11,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    gap: 5,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12, fontWeight: '600', color: COLORS.text, flex: 1 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 11 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 11,
  },
  approveBtn: { backgroundColor: COLORS.success },
  rejectBtn: { backgroundColor: COLORS.danger },
  checkinBtn: { backgroundColor: COLORS.primary },
  waBtn: { backgroundColor: '#059669' },
  actionBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 12.5 },
  modalLabel: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  modalInput: {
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
});
