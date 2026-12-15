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
import { CameraCaptureModal, CapturedPhoto } from '../components/CameraCaptureModal';
import { PhotoPickerCard } from '../components/PhotoPickerCard';
import { SelectPickerField } from '../components/SelectPickerField';
import { COLORS, getAssetLabel, getTenantLabel } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { enqueueOfflineAction } from '../services/offlineQueue';
import { petugasService } from '../services/petugasService';
import { AssetItem, OperationalLog, TenantItem } from '../types';

function formatDateTimeShort(iso?: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function LogScreen() {
  const { isOnline, refreshQueueCount } = useAuth();
  const [tab, setTab] = useState<'aktif' | 'riwayat'>('aktif');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLogs, setActiveLogs] = useState<OperationalLog[]>([]);
  const [allLogs, setAllLogs] = useState<OperationalLog[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [tenants, setTenants] = useState<TenantItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [regNumber, setRegNumber] = useState('');
  const [parkingLocation, setParkingLocation] = useState('');
  const [selectedAssetId, setSelectedAssetId] = useState<number | null>(null);
  const [selectedTenantId, setSelectedTenantId] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<CapturedPhoto | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [checkoutTarget, setCheckoutTarget] = useState<OperationalLog | null>(null);
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [act, all, ast, tnt] = await Promise.all([
        petugasService.getActiveLogs(),
        petugasService.getAllLogs(),
        petugasService.getAssets(),
        petugasService.getTenants(),
      ]);
      setActiveLogs(act);
      setAllLogs(all);
      setAssets(ast);
      setTenants(tnt);
    } catch (err: any) {
      Alert.alert('Gagal Memuat', err?.response?.data?.message || 'Tidak dapat memuat log operasional.');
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

  const handleCheckOut = (log: OperationalLog) => {
    setCheckoutNotes('');
    setCheckoutTarget(log);
  };

  const handleConfirmCheckOut = async () => {
    if (!checkoutTarget) return;
    setCheckingOut(true);
    try {
      await petugasService.updateLogExit(checkoutTarget.id, checkoutNotes.trim());
      const reg = checkoutTarget.registration_number;
      setCheckoutTarget(null);
      Alert.alert('Berhasil', `${reg} telah Check-Out.`);
      await loadData();
    } catch (err: any) {
      Alert.alert('Gagal', err?.response?.data?.message || 'Gagal melakukan Check-Out.');
    } finally {
      setCheckingOut(false);
    }
  };

  const handleSubmitEntry = async () => {
    if (!regNumber.trim() || !selectedAssetId || !selectedTenantId || !photo) {
      Alert.alert('Data Belum Lengkap', 'Isi registrasi pesawat, pilih tenant & aset, serta ambil foto bukti.');
      return;
    }
    setSubmitting(true);
    const fullNotes = `${notes.trim()} [GPS: ${photo.coordsText}]`.trim();

    try {
      if (!isOnline) {
        await enqueueOfflineAction(
          `entry-${Date.now()}`,
          '/logs/entry',
          'POST',
          {
            registration_number: regNumber.trim().toUpperCase(),
            tenant_id: selectedTenantId,
            asset_id: selectedAssetId,
            parking_location: parkingLocation.trim() || 'Apron',
            entry_time: new Date().toISOString(),
            notes: fullNotes,
          },
          photo.uri
        );
        await refreshQueueCount();
        Alert.alert('Tersimpan Offline', 'Data masuk ke antrean SQLite dan akan dikirim otomatis saat online.');
      } else {
        const fd = new FormData();
        fd.append('registration_number', regNumber.trim().toUpperCase());
        fd.append('tenant_id', String(selectedTenantId));
        fd.append('asset_id', String(selectedAssetId));
        fd.append('parking_location', parkingLocation.trim() || 'Apron');
        fd.append('entry_time', new Date().toISOString());
        fd.append('notes', fullNotes);
        fd.append('log_evidence', {
          uri: photo.uri,
          name: `entry_${Date.now()}.jpg`,
          type: 'image/jpeg',
        } as any);
        await petugasService.createLogEntry(fd);
        Alert.alert('Berhasil', 'Check-In pesawat berhasil dicatat.');
      }
      setEntryModalOpen(false);
      setRegNumber('');
      setParkingLocation('');
      setNotes('');
      setPhoto(null);
      setSelectedAssetId(null);
      setSelectedTenantId(null);
      await loadData();
    } catch (err: any) {
      Alert.alert('Gagal', err?.response?.data?.message || 'Gagal mencatat Check-In.');
    } finally {
      setSubmitting(false);
    }
  };

  const list = useMemo(() => {
    const base = tab === 'aktif' ? activeLogs : allLogs;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((log) => {
      const reg = (log.registration_number || '').toLowerCase();
      const tenant = getTenantLabel(log.tenants).toLowerCase();
      const loc = (log.assets ? getAssetLabel(log.assets) : log.parking_location || '').toLowerCase();
      return reg.includes(q) || tenant.includes(q) || loc.includes(q);
    });
  }, [tab, activeLogs, allLogs, searchQuery]);

  return (
    <View style={styles.root}>
      <AppHeader
        title="Log Operasional"
        subtitle="Check-In, Check-Out & Alokasi Stand Parkir"
        backgroundImage={require('../../assets/images/topbar-log.jpg')}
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
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setEntryModalOpen(true)}
          activeOpacity={0.85}
        >
          <View style={styles.addBtnIcon}>
            <Ionicons name="add" size={20} color={COLORS.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.addBtnText}>Catat Check-In Pesawat Manual</Text>
            <Text style={styles.addBtnSub}>Alokasi stand, tenant &amp; foto bukti GPS</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.85)" />
        </TouchableOpacity>

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={17} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari registrasi, tenant, atau stand..."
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

        <View style={styles.segmentWrap}>
          <TouchableOpacity
            style={[styles.segmentBtn, tab === 'aktif' && styles.segmentActive]}
            onPress={() => setTab('aktif')}
            activeOpacity={0.85}
          >
            <Text style={[styles.segmentText, tab === 'aktif' && styles.segmentTextActive]}>
              Armada Aktif ({activeLogs.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segmentBtn, tab === 'riwayat' && styles.segmentActive]}
            onPress={() => setTab('riwayat')}
            activeOpacity={0.85}
          >
            <Text style={[styles.segmentText, tab === 'riwayat' && styles.segmentTextActive]}>
              Semua Log ({allLogs.length})
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 18 }} /> : null}

        {list.length === 0 && !loading ? (
          <View style={styles.emptyCard}>
            <Ionicons name="airplane-outline" size={28} color="#94A3B8" />
            <Text style={styles.emptyTitle}>Tidak Ada Data Log</Text>
            <Text style={styles.emptyText}>
              {searchQuery
                ? 'Tidak ditemukan log yang sesuai dengan pencarian.'
                : 'Belum ada data log operasional pada kategori ini.'}
            </Text>
          </View>
        ) : (
          list.map((log) => {
            const isFinished = Boolean(log.exit_time);
            return (
              <View key={log.id} style={styles.logCard}>
                <View style={styles.logCardTop}>
                  <View style={styles.logCardLeft}>
                    <View
                      style={[
                        styles.logAccent,
                        { backgroundColor: isFinished ? '#94A3B8' : COLORS.primary },
                      ]}
                    />
                    <View
                      style={[
                        styles.logIconBox,
                        {
                          backgroundColor: isFinished ? '#F1F5F9' : COLORS.primarySoft,
                        },
                      ]}
                    >
                      <Ionicons
                        name="airplane"
                        size={17}
                        color={isFinished ? COLORS.textMuted : COLORS.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{log.registration_number}</Text>
                      <Text style={styles.itemTenant} numberOfLines={1}>
                        {getTenantLabel(log.tenants)}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.statusChip,
                      isFinished ? styles.statusFinished : styles.statusActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusChipText,
                        { color: isFinished ? COLORS.textMuted : COLORS.success },
                      ]}
                    >
                      {isFinished ? 'Selesai' : log.status || 'Parkir Aktif'}
                    </Text>
                  </View>
                </View>

                <View style={styles.logMetaBox}>
                  <View style={styles.metaItem}>
                    <Ionicons name="location-outline" size={13} color={COLORS.textMuted} />
                    <Text style={styles.metaText} numberOfLines={1}>
                      {log.assets ? getAssetLabel(log.assets) : log.parking_location || '-'}
                    </Text>
                  </View>
                  <View style={styles.timeRow}>
                    <View style={styles.timeCell}>
                      <Text style={styles.timeLabel}>Masuk</Text>
                      <Text style={styles.timeVal}>{formatDateTimeShort(log.entry_time)}</Text>
                    </View>
                    <View style={styles.timeDivider} />
                    <View style={styles.timeCell}>
                      <Text style={styles.timeLabel}>Keluar</Text>
                      <Text style={styles.timeVal}>
                        {log.exit_time ? formatDateTimeShort(log.exit_time) : 'Masih Parkir'}
                      </Text>
                    </View>
                  </View>
                </View>

                {!isFinished ? (
                  <TouchableOpacity
                    style={styles.checkoutBtn}
                    onPress={() => handleCheckOut(log)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="log-out-outline" size={16} color={COLORS.white} />
                    <Text style={styles.checkoutText}>Check-Out Pesawat</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>

      <BottomSheetModal
        visible={entryModalOpen}
        title="Catat Check-In Manual"
        subtitle="Kedatangan & alokasi stand fasilitas"
        icon="airplane"
        onClose={() => setEntryModalOpen(false)}
        footer={
          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            onPress={handleSubmitEntry}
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
          onChangeText={setRegNumber}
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
          onSelect={setSelectedTenantId}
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
          onSelect={setSelectedAssetId}
        />

        <Text style={styles.label}>Stand / Lokasi Parkir</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: STAND 01 / Hanggar"
          placeholderTextColor="#94A3B8"
          value={parkingLocation}
          onChangeText={setParkingLocation}
        />

        <Text style={styles.label}>Catatan Operasional</Text>
        <TextInput
          style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
          placeholder="Catatan tambahan (opsional)"
          placeholderTextColor="#94A3B8"
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <PhotoPickerCard
          photo={photo}
          title="Ambil Foto Bukti + GPS *"
          subtitle="Wajib untuk dokumentasi fisik pesawat masuk"
          doneTitle="Foto Bukti + GPS Siap"
          onPress={() => setCameraOpen(true)}
        />
      </BottomSheetModal>

      <CameraCaptureModal
        visible={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCaptured={(p) => setPhoto(p)}
      />

      <BottomSheetModal
        visible={Boolean(checkoutTarget)}
        title={`Check-Out ${checkoutTarget?.registration_number || ''}`}
        subtitle={`Lokasi: ${checkoutTarget?.parking_location || 'Apron / Hanggar'}`}
        icon="log-out-outline"
        iconColor={COLORS.warning}
        iconBg={COLORS.warningSoft}
        onClose={() => setCheckoutTarget(null)}
        footer={
          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: COLORS.warning }, checkingOut && { opacity: 0.7 }]}
            disabled={checkingOut}
            onPress={() => void handleConfirmCheckOut()}
            activeOpacity={0.85}
          >
            {checkingOut ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.submitBtnText}>Konfirmasi Check-Out</Text>
            )}
          </TouchableOpacity>
        }
      >
        <Text style={styles.label}>Catatan Keberangkatan (Opsional)</Text>
        <TextInput
          style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
          placeholder="Catatan kondisi atau keberangkatan pesawat..."
          placeholderTextColor="#94A3B8"
          value={checkoutNotes}
          onChangeText={setCheckoutNotes}
          multiline
        />
      </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { padding: 16, paddingBottom: 28 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 8,
    elevation: 4,
  },
  addBtnIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 14 },
  addBtnSub: { color: 'rgba(226, 232, 240, 0.9)', fontSize: 11.5, marginTop: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13.5,
    color: COLORS.text,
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
  logCard: {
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
  logCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  logCardLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  logAccent: { width: 4, height: 32, borderRadius: 2 },
  logIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  itemTenant: { fontSize: 12, color: COLORS.textMuted, marginTop: 1 },
  statusChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusActive: { backgroundColor: COLORS.successSoft },
  statusFinished: { backgroundColor: '#F1F5F9' },
  statusChipText: { fontSize: 11, fontWeight: '800' },
  logMetaBox: {
    marginTop: 11,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 8 },
  metaText: { fontSize: 12, fontWeight: '600', color: COLORS.text, flex: 1 },
  timeRow: { flexDirection: 'row', alignItems: 'center' },
  timeCell: { flex: 1 },
  timeDivider: { width: 1, height: 24, backgroundColor: COLORS.border, marginHorizontal: 10 },
  timeLabel: { fontSize: 10.5, fontWeight: '700', color: COLORS.textMuted },
  timeVal: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginTop: 1 },
  checkoutBtn: {
    marginTop: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.warning,
    paddingVertical: 11,
    borderRadius: 11,
  },
  checkoutText: { color: COLORS.white, fontWeight: '800', fontSize: 13 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginBottom: 6, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: '#F8FAFC',
    marginBottom: 4,
  },
  regInput: { fontWeight: '800', letterSpacing: 0.5 },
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
  submitBtnText: { color: COLORS.white, fontWeight: '800', fontSize: 14.5 },
});
