import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
import { CameraCaptureModal, CapturedPhoto } from '../components/CameraCaptureModal';
import { PhotoPickerCard } from '../components/PhotoPickerCard';
import { SelectPickerField } from '../components/SelectPickerField';
import { COLORS, getAssetLabel, getTenantLabel } from '../constants/theme';
import { petugasService } from '../services/petugasService';
import { AssetItem, OvernightDraftItem, OvernightReport, TenantItem } from '../types';

export function TutupHariScreen() {
  const [activeTab, setActiveTab] = useState<'form' | 'riwayat'>('form');
  const [roster, setRoster] = useState<OvernightDraftItem[]>([]);
  const [isAlreadySubmitted, setIsAlreadySubmitted] = useState(false);
  const [reports, setReports] = useState<OvernightReport[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [tenants, setTenants] = useState<TenantItem[]>([]);
  const [photos, setPhotos] = useState<Record<number, CapturedPhoto>>({});
  const [activeLogId, setActiveLogId] = useState<number | null>(null);
  const [generalPhoto, setGeneralPhoto] = useState<CapturedPhoto | null>(null);
  const [generalCameraOpen, setGeneralCameraOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [selectedReport, setSelectedReport] = useState<OvernightReport | null>(null);

  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualCameraOpen, setManualCameraOpen] = useState(false);
  const [manualReg, setManualReg] = useState('');
  const [manualTenantId, setManualTenantId] = useState<number | null>(null);
  const [manualAssetId, setManualAssetId] = useState<number | null>(null);
  const [manualLocation, setManualLocation] = useState('');
  const [manualPhoto, setManualPhoto] = useState<CapturedPhoto | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [draftData, repData, assetData, tenantData] = await Promise.all([
        petugasService.getOvernightDraftToday(),
        petugasService.getOvernightReports(),
        petugasService.getAssets(),
        petugasService.getTenants(),
      ]);
      setRoster(draftData.roster);
      setIsAlreadySubmitted(draftData.isAlreadySubmitted);
      setReports(repData);
      setAssets(assetData);
      setTenants(tenantData);
    } catch (err: any) {
      Alert.alert('Gagal Memuat', err?.response?.data?.message || 'Gagal memuat data tutup hari.');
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

  const handleAddManualAircraft = () => {
    if (!manualReg.trim() || !manualPhoto) {
      Alert.alert('Data Wajib', 'Nomor registrasi pesawat dan foto bukti fisik wajib diisi.');
      return;
    }
    const tempId = -Date.now();
    const tenant = tenants.find((t) => t.id === manualTenantId);
    const asset = assets.find((a) => a.id === manualAssetId);
    const newItem: OvernightDraftItem = {
      log_id: tempId,
      operational_log_id: null,
      registration_number: manualReg.trim().toUpperCase(),
      tenant_id: manualTenantId ?? null,
      tenant_name: tenant ? getTenantLabel(tenant) : 'Maskapai Insidentil / Umum',
      asset_id: manualAssetId ?? null,
      asset_name: asset ? getAssetLabel(asset) : 'Hanggar / Apron',
      aircraft_type: 'Pesawat Insidentil',
      parking_location: manualLocation.trim() || (asset ? getAssetLabel(asset) : 'Apron / Hanggar'),
      entry_time: new Date().toISOString(),
      is_adhoc: true,
    };
    setRoster((prev) => [...prev, newItem]);
    setPhotos((prev) => ({ ...prev, [tempId]: manualPhoto }));
    setManualReg('');
    setManualTenantId(null);
    setManualAssetId(null);
    setManualLocation('');
    setManualPhoto(null);
    setManualModalOpen(false);
  };

  const getItemKey = (item: OvernightDraftItem, idx: number): number =>
    item.operational_log_id ?? item.log_id ?? -(idx + 1);

  const handleSubmit = async () => {
    if (isAlreadySubmitted) {
      Alert.alert('Sudah Terkirim', 'Laporan Tutup Hari untuk hari ini sudah dikirim sebelumnya.');
      return;
    }

    const missingPhotos = roster.filter((item, idx) => !photos[getItemKey(item, idx)]);
    if (missingPhotos.length > 0) {
      Alert.alert(
        'Foto Bukti Wajib',
        `Wajib ambil foto bukti fisik untuk: ${missingPhotos.map((m) => m.registration_number).join(', ')}`
      );
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('report_date', new Date().toISOString().slice(0, 10));
      fd.append('general_notes', notes.trim());
      if (generalPhoto) {
        fd.append('general_photo', {
          uri: generalPhoto.uri,
          name: `general_hanggar_${Date.now()}.jpg`,
          type: 'image/jpeg',
        } as any);
      }
      const itemsPayload = roster.map((item, idx) => {
        const key = getItemKey(item, idx);
        const p = photos[key];
        if (p) {
          fd.append(`photo_${idx}`, {
            uri: p.uri,
            name: `ron_${idx}_${Date.now()}.jpg`,
            type: 'image/jpeg',
          } as any);
        }
        return {
          operational_log_id: item.operational_log_id ?? item.log_id ?? null,
          registration_number: item.registration_number,
          tenant_id: item.tenant_id ?? null,
          asset_id: item.asset_id ?? null,
          aircraft_type: item.aircraft_type,
          parking_location: item.parking_location,
          is_adhoc: Boolean(item.is_adhoc),
          notes: item.notes,
        };
      });
      fd.append('items', JSON.stringify(itemsPayload));
      await petugasService.submitOvernightReport(fd);
      Alert.alert('Berhasil', 'Laporan Tutup Hari berhasil dikirim.');
      setNotes('');
      setPhotos({});
      setGeneralPhoto(null);
      await loadData();
      setActiveTab('riwayat');
    } catch (err: any) {
      Alert.alert('Gagal Mengirim', err?.response?.data?.message || 'Gagal mengirim laporan tutup hari.');
    } finally {
      setSubmitting(false);
    }
  };

  const capturedCount = roster.filter((r, idx) => Boolean(photos[getItemKey(r, idx)])).length;

  return (
    <View style={styles.root}>
      <AppHeader
        title="Laporan Tutup Hari"
        subtitle="Rekapitulasi Harian Shift & Deteksi Overstay"
        backgroundImage={require('../../assets/images/topbar-tutup-hari.jpg')}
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
        <View style={styles.segmentWrap}>
          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'form' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('form')}
            activeOpacity={0.85}
          >
            <Text style={[styles.segmentText, activeTab === 'form' && styles.segmentTextActive]}>
              Laporan Hari Ini ({roster.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'riwayat' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('riwayat')}
            activeOpacity={0.85}
          >
            <Text style={[styles.segmentText, activeTab === 'riwayat' && styles.segmentTextActive]}>
              Riwayat Arsip ({reports.length})
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 18 }} /> : null}

        {activeTab === 'form' ? (
          <>
            <View style={styles.summaryStrip}>
              <View style={styles.summaryTile}>
                <View style={[styles.summaryIcon, { backgroundColor: COLORS.primarySoft }]}>
                  <Ionicons name="airplane" size={16} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.summaryVal}>{roster.length}</Text>
                  <Text style={styles.summaryLabel}>Armada Menginap</Text>
                </View>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryTile}>
                <View
                  style={[
                    styles.summaryIcon,
                    {
                      backgroundColor:
                        roster.length > 0 && capturedCount === roster.length
                          ? COLORS.successSoft
                          : COLORS.warningSoft,
                    },
                  ]}
                >
                  <Ionicons
                    name="camera"
                    size={16}
                    color={
                      roster.length > 0 && capturedCount === roster.length
                        ? COLORS.success
                        : COLORS.warning
                    }
                  />
                </View>
                <View>
                  <Text style={styles.summaryVal}>
                    {capturedCount}/{roster.length}
                  </Text>
                  <Text style={styles.summaryLabel}>Foto Terverifikasi</Text>
                </View>
              </View>
            </View>

            <View style={styles.cutoffBanner}>
              <Ionicons name="time-outline" size={16} color="#B45309" />
              <Text style={styles.cutoffText}>
                Batas pengiriman laporan pukul <Text style={{ fontWeight: '800' }}>23:59 WIT</Text>
              </Text>
            </View>

            {isAlreadySubmitted ? (
              <View style={styles.submittedBanner}>
                <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                <Text style={styles.submittedText}>
                  Laporan Tutup Hari untuk hari ini sudah dikirim dan tercatat di arsip.
                </Text>
              </View>
            ) : null}

            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Checklist Armada Menginap</Text>
                <TouchableOpacity
                  style={styles.addManualChip}
                  onPress={() => setManualModalOpen(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="add" size={15} color={COLORS.primary} />
                  <Text style={styles.addManualChipText}>Tambah Manual</Text>
                </TouchableOpacity>
              </View>

              {roster.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="moon-outline" size={26} color="#94A3B8" />
                  <Text style={styles.emptyTitle}>Tidak ada armada menginap</Text>
                  <Text style={styles.emptySub}>
                    Gunakan tombol Tambah Manual jika ada pesawat transit/insidentil.
                  </Text>
                </View>
              ) : (
                roster.map((item, idx) => {
                  const rowKey = getItemKey(item, idx);
                  const captured = photos[rowKey];
                  return (
                    <View
                      key={rowKey}
                      style={[
                        styles.rosterRow,
                        idx === roster.length - 1 && { borderBottomWidth: 0, paddingBottom: 2 },
                      ]}
                    >
                      <View style={styles.rosterLeft}>
                        {captured ? (
                          <Image source={{ uri: captured.uri }} style={styles.thumbImg} />
                        ) : (
                          <View style={styles.rosterIcon}>
                            <Ionicons name="airplane-outline" size={17} color={COLORS.primary} />
                          </View>
                        )}
                        <View style={{ flex: 1 }}>
                          <Text style={styles.regText}>{item.registration_number}</Text>
                          <Text style={styles.subText} numberOfLines={1}>
                            {item.tenant_name || '-'} • {item.parking_location || '-'}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        style={[styles.photoBtn, captured && styles.photoBtnDone]}
                        onPress={() => setActiveLogId(rowKey)}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={captured ? 'checkmark-circle' : 'camera-outline'}
                          size={15}
                          color={COLORS.white}
                        />
                        <Text style={styles.photoBtnText}>{captured ? 'Siap' : 'Foto'}</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Dokumentasi &amp; Catatan Shift</Text>

              <PhotoPickerCard
                photo={generalPhoto}
                title="Foto Dokumentasi Umum Hanggar"
                subtitle="Ambil foto kondisi penerangan, APAR & area hanggar (opsional)"
                doneTitle="Foto Kondisi Hanggar Siap"
                onPress={() => setGeneralCameraOpen(true)}
              />

              <Text style={styles.label}>Catatan Operasional Shift</Text>
              <TextInput
                style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                placeholder="Catatan kondisi hanggar, penerangan, atau kendala operasional..."
                placeholderTextColor="#94A3B8"
                value={notes}
                onChangeText={setNotes}
                multiline
              />

              <TouchableOpacity
                style={[styles.submitBtn, (submitting || isAlreadySubmitted) && { opacity: 0.6 }]}
                onPress={handleSubmit}
                disabled={submitting || isAlreadySubmitted}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <View style={styles.submitRow}>
                    <Ionicons name="paper-plane" size={16} color={COLORS.white} />
                    <Text style={styles.submitText}>
                      {isAlreadySubmitted ? 'Laporan Hari Ini Sudah Terkirim' : 'Kirim Laporan Tutup Hari'}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={styles.archiveList}>
            {reports.length === 0 ? (
              <View style={styles.card}>
                <View style={styles.emptyBox}>
                  <Ionicons name="folder-open-outline" size={28} color="#94A3B8" />
                  <Text style={styles.emptyTitle}>Belum Ada Arsip Tutup Hari</Text>
                  <Text style={styles.emptySub}>
                    Laporan tutup hari yang sudah dikirim akan tercatat di sini.
                  </Text>
                </View>
              </View>
            ) : (
              reports.slice(0, 15).map((r) => {
                const count = r.total_aircraft_staying ?? r.total_aircraft ?? r.items?.length ?? 0;
                return (
                  <TouchableOpacity
                    key={r.id}
                    style={styles.archiveCard}
                    onPress={() => setSelectedReport(r)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.archiveLeft}>
                      <View style={styles.archiveIcon}>
                        <Ionicons name="document-text" size={18} color={COLORS.primary} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.archiveDate}>
                          {new Date(r.report_date).toLocaleDateString('id-ID', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </Text>
                        <Text style={styles.archiveMeta}>
                          Ref #{r.id} • {r.officer?.nama_lengkap || r.officer?.username || 'Petugas'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.archiveRight}>
                      <View style={styles.archiveCountBadge}>
                        <Text style={styles.archiveCountText}>{count} Armada</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}
      </ScrollView>

      <CameraCaptureModal
        visible={activeLogId !== null}
        title="Foto Bukti Armada Menginap"
        onClose={() => setActiveLogId(null)}
        onCaptured={(p) => {
          if (activeLogId !== null) {
            setPhotos((prev) => ({ ...prev, [activeLogId]: p }));
          }
        }}
      />

      <CameraCaptureModal
        visible={manualCameraOpen}
        title="Foto Pesawat Menginap Manual"
        onClose={() => setManualCameraOpen(false)}
        onCaptured={(p) => setManualPhoto(p)}
      />

      <CameraCaptureModal
        visible={generalCameraOpen}
        title="Foto Dokumentasi Umum Hanggar"
        onClose={() => setGeneralCameraOpen(false)}
        onCaptured={(p) => setGeneralPhoto(p)}
      />

      <BottomSheetModal
        visible={manualModalOpen}
        title="Tambah Pesawat Menginap"
        subtitle="Pesawat transit atau insidentil luar jadwal"
        icon="airplane"
        onClose={() => setManualModalOpen(false)}
        footer={
          <TouchableOpacity style={styles.submitBtn} onPress={handleAddManualAircraft} activeOpacity={0.85}>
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
          onChangeText={setManualReg}
        />

        <Text style={styles.label}>Lokasi Stand / Hanggar</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: Apron Utara / Hanggar A"
          placeholderTextColor="#94A3B8"
          value={manualLocation}
          onChangeText={setManualLocation}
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
          onSelect={setManualAssetId}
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
          onSelect={setManualTenantId}
        />

        <PhotoPickerCard
          photo={manualPhoto}
          title="Ambil Foto Bukti Fisik *"
          subtitle="Dokumentasi pesawat menginap manual"
          doneTitle="Foto Bukti Fisik Siap"
          onPress={() => setManualCameraOpen(true)}
        />
      </BottomSheetModal>

      <BottomSheetModal
        visible={Boolean(selectedReport)}
        title="Detail Laporan Tutup Hari"
        subtitle={`Ref #${selectedReport?.id ?? '-'} • ${
          selectedReport?.report_date
            ? new Date(selectedReport.report_date).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })
            : '-'
        }`}
        icon="document-text"
        onClose={() => setSelectedReport(null)}
      >
        <View style={styles.detailGrid}>
          <View style={styles.detailBox}>
            <Text style={styles.detailLabel}>Petugas Pelapor</Text>
            <Text style={styles.detailVal}>
              {selectedReport?.officer?.nama_lengkap ||
                selectedReport?.officer?.username ||
                'Petugas'}
            </Text>
          </View>
          <View style={styles.detailBox}>
            <Text style={styles.detailLabel}>Total Armada</Text>
            <Text style={styles.detailVal}>
              {selectedReport?.total_aircraft_staying ??
                selectedReport?.total_aircraft ??
                selectedReport?.items?.length ??
                0}{' '}
              Pesawat
            </Text>
          </View>
        </View>

        {selectedReport?.general_notes || selectedReport?.notes ? (
          <View style={styles.notesBox}>
            <Text style={styles.detailLabel}>Catatan Shift</Text>
            <Text style={styles.notesText}>
              {selectedReport.general_notes || selectedReport.notes}
            </Text>
          </View>
        ) : null}

        <Text style={[styles.label, { marginTop: 12 }]}>
          Rincian Armada Menginap ({selectedReport?.items?.length || 0})
        </Text>
        {!selectedReport?.items || selectedReport.items.length === 0 ? (
          <Text style={styles.subText}>Tidak ada rincian armada.</Text>
        ) : (
          selectedReport.items.map((item, idx) => (
            <View key={item.id ?? idx} style={styles.rosterRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.regText}>{item.registration_number || '-'}</Text>
                <Text style={styles.subText}>
                  {item.tenant?.nama_perusahaan || item.tenant_name || '-'} •{' '}
                  {item.parking_location || '-'}
                </Text>
              </View>
            </View>
          ))
        )}
      </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { padding: 16, paddingBottom: 28 },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 14,
    padding: 4,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 11,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: COLORS.surface,
    shadowColor: '#0B2545',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentText: { fontSize: 12.5, fontWeight: '700', color: COLORS.textMuted },
  segmentTextActive: { color: COLORS.text, fontWeight: '800' },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
    shadowColor: '#0B2545',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  summaryTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryVal: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  summaryLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted },
  summaryDivider: { width: 1, height: 32, backgroundColor: COLORS.border, marginHorizontal: 8 },
  cutoffBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 14,
  },
  cutoffText: { fontSize: 12, color: '#92400E' },
  submittedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  submittedText: { flex: 1, fontSize: 12, fontWeight: '700', color: '#065F46' },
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
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  addManualChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  addManualChipText: { fontSize: 11.5, fontWeight: '700', color: COLORS.primary },
  emptyBox: { alignItems: 'center', paddingVertical: 18, paddingHorizontal: 10 },
  emptyTitle: { fontSize: 13.5, fontWeight: '800', color: COLORS.text, marginTop: 8 },
  emptySub: { fontSize: 12, color: COLORS.textMuted, textAlign: 'center', marginTop: 3, lineHeight: 17 },
  rosterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },
  rosterLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rosterIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbImg: { width: 38, height: 38, borderRadius: 11 },
  regText: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  subText: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  photoBtnDone: { backgroundColor: COLORS.success },
  photoBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 12 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginTop: 14, marginBottom: 6 },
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
  submitBtn: {
    marginTop: 16,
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
  submitRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  submitText: { color: COLORS.white, fontWeight: '800', fontSize: 14.5 },
  archiveList: { gap: 10 },
  archiveCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0B2545',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  archiveLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11 },
  archiveIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  archiveDate: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  archiveMeta: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
  archiveRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  archiveCountBadge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  archiveCountText: { fontSize: 11, fontWeight: '800', color: COLORS.primary },
  detailGrid: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  detailBox: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailLabel: { fontSize: 10.5, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase' },
  detailVal: { fontSize: 13.5, fontWeight: '800', color: COLORS.text, marginTop: 4 },
  notesBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  notesText: { fontSize: 13, color: COLORS.text, marginTop: 4, lineHeight: 18 },
});
