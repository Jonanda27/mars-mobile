import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { AppHeader } from '../components/AppHeader';
import { COLORS, getAssetLabel, getTenantLabel } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { PetugasTabParamList } from '../navigation/PetugasTabs';
import { petugasService } from '../services/petugasService';
import { FlightSchedule, OperationalLog } from '../types';
import { getErrorMessage } from '../utils/errorHelper';

type FeedTab = 'active' | 'expected';

function formatTodayLabel(): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return 'Hari Ini';
  }
}

function formatTimeShort(iso?: string): string {
  if (!iso) return '--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export function BerandaScreen() {
  const navigation = useNavigation<BottomTabNavigationProp<PetugasTabParamList>>();
  const { pendingCount, isOnline, syncNow } = useAuth();
  const [activeLogs, setActiveLogs] = useState<OperationalLog[]>([]);
  const [expectedToday, setExpectedToday] = useState<FlightSchedule[]>([]);
  const [feedTab, setFeedTab] = useState<FeedTab>('active');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setErrorMsg(null);
    try {
      const [logsData, todayData] = await Promise.all([
        petugasService.getActiveLogs(),
        petugasService.getExpectedToday(),
      ]);
      setActiveLogs(logsData);
      setExpectedToday(todayData);
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, 'Gagal memuat ringkasan dari server.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadSummary();
    }, [loadSummary])
  );

  const handleManualSync = async () => {
    if (!isOnline) {
      Alert.alert('Offline', 'Koneksi internet belum tersedia untuk sinkronisasi.');
      return;
    }
    setSyncing(true);
    try {
      const { synced, failed } = await syncNow();
      Alert.alert('Sinkronisasi Selesai', `Berhasil: ${synced} item\nGagal: ${failed} item`);
      await loadSummary();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <View style={styles.root}>
      <AppHeader
        title="Beranda Petugas"
        subtitle="Ringkasan Operasional Sisi Udara & Apron"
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
              void loadSummary();
            }}
          />
        }
      >
        {errorMsg ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        <View style={styles.bentoRow}>
          <TouchableOpacity
            style={styles.bentoPrimary}
            onPress={() => navigation.navigate('Log')}
            activeOpacity={0.88}
          >
            <ImageBackground
              source={require('../../assets/images/topbar-log.jpg')}
              style={styles.bentoPrimaryBg}
              imageStyle={styles.bentoPrimaryBgImg}
            >
              <View style={styles.bentoPrimaryOverlay}>
                <View style={styles.bentoPrimaryTop}>
                  <View style={styles.bentoIconGlass}>
                    <Ionicons name="airplane" size={19} color={COLORS.white} />
                  </View>
                </View>
                <View>
                  <Text style={styles.bentoPrimaryVal}>
                    {loading ? '—' : activeLogs.length}
                  </Text>
                  <Text style={styles.bentoPrimaryLabel}>Pesawat Parkir</Text>
                  <Text style={styles.bentoPrimaryHint}>Menempati stand saat ini</Text>
                </View>
              </View>
            </ImageBackground>
          </TouchableOpacity>

          <View style={styles.bentoRightCol}>
            <TouchableOpacity
              style={styles.bentoMini}
              onPress={() => navigation.navigate('Verifikasi')}
              activeOpacity={0.82}
            >
              <View style={styles.bentoMiniHeader}>
                <Text style={styles.bentoMiniLabel}>Jadwal Masuk</Text>
                <View style={[styles.bentoMiniBadge, { backgroundColor: COLORS.successSoft }]}>
                  <Ionicons name="calendar-outline" size={14} color={COLORS.success} />
                </View>
              </View>
              <Text style={styles.bentoMiniVal}>
                {loading ? '—' : expectedToday.length}
              </Text>
              <Text style={styles.bentoMiniHint}>Kedatangan hari ini</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.bentoMini}
              onPress={handleManualSync}
              disabled={syncing}
              activeOpacity={0.82}
            >
              <View style={styles.bentoMiniHeader}>
                <Text style={styles.bentoMiniLabel}>Antrean Sync</Text>
                <View
                  style={[
                    styles.bentoMiniBadge,
                    {
                      backgroundColor:
                        pendingCount > 0 ? COLORS.warningSoft : COLORS.primarySoft,
                    },
                  ]}
                >
                  {syncing ? (
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  ) : (
                    <Ionicons
                      name="sync"
                      size={14}
                      color={pendingCount > 0 ? COLORS.warning : COLORS.primary}
                    />
                  )}
                </View>
              </View>
              <Text style={styles.bentoMiniVal}>{pendingCount}</Text>
              <Text style={styles.bentoMiniHint}>
                {pendingCount > 0 ? 'Ketuk untuk kirim' : 'SQLite tersinkron'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.segmentWrap}>
          <TouchableOpacity
            style={[styles.segmentBtn, feedTab === 'active' && styles.segmentBtnActive]}
            onPress={() => setFeedTab('active')}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.segmentText,
                feedTab === 'active' && styles.segmentTextActive,
              ]}
            >
              Pesawat Aktif ({activeLogs.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segmentBtn, feedTab === 'expected' && styles.segmentBtnActive]}
            onPress={() => setFeedTab('expected')}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.segmentText,
                feedTab === 'expected' && styles.segmentTextActive,
              ]}
            >
              Jadwal Masuk ({expectedToday.length})
            </Text>
          </TouchableOpacity>
        </View>

        {feedTab === 'active' ? (
          <View style={styles.feedList}>
            {activeLogs.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="airplane-outline" size={28} color="#94A3B8" />
                <Text style={styles.emptyTitle}>Belum Ada Pesawat Aktif</Text>
                <Text style={styles.emptySub}>
                  Pesawat yang check-in di apron atau hanggar akan tampil di sini.
                </Text>
              </View>
            ) : (
              activeLogs.slice(0, 5).map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.ticketCard}
                  onPress={() => navigation.navigate('Log')}
                  activeOpacity={0.8}
                >
                  <View style={styles.ticketLeft}>
                    <View style={styles.ticketIcon}>
                      <Ionicons name="airplane" size={16} color={COLORS.primary} />
                    </View>
                    <View style={styles.ticketInfo}>
                      <Text style={styles.ticketReg}>{item.registration_number}</Text>
                      <Text style={styles.ticketSub} numberOfLines={1}>
                        {getTenantLabel(item.tenants)}
                      </Text>
                      <View style={styles.ticketMetaRow}>
                        <Ionicons name="location-outline" size={12} color={COLORS.textMuted} />
                        <Text style={styles.ticketMetaText} numberOfLines={1}>
                          {item.parking_location || 'Apron / Hanggar'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.ticketRight}>
                    <View style={styles.statusPill}>
                      <Text style={styles.statusPillText}>{item.status || 'Aktif'}</Text>
                    </View>
                    <Text style={styles.ticketTime}>
                      Masuk {formatTimeShort(item.entry_time)}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        ) : (
          <View style={styles.feedList}>
            {expectedToday.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="calendar-outline" size={28} color="#94A3B8" />
                <Text style={styles.emptyTitle}>Tidak Ada Jadwal Tersisa</Text>
                <Text style={styles.emptySub}>
                  Semua jadwal kedatangan hari ini sudah diproses atau belum tersedia.
                </Text>
              </View>
            ) : (
              expectedToday.slice(0, 5).map((flight) => {
                const reg =
                  flight.aircrafts?.registration_number ||
                  flight.registration_number ||
                  flight.aircraft_reg ||
                  flight.flight_number ||
                  `#${flight.id}`;
                const tenant =
                  flight.tenants
                    ? getTenantLabel(flight.tenants)
                    : flight.tenant?.nama_perusahaan || flight.airline_name || 'Operator Terjadwal';
                return (
                  <TouchableOpacity
                    key={flight.id}
                    style={styles.ticketCard}
                    onPress={() => navigation.navigate('Verifikasi')}
                    activeOpacity={0.8}
                  >
                    <View style={styles.ticketLeft}>
                      <View
                        style={[styles.ticketIcon, { backgroundColor: COLORS.successSoft }]}
                      >
                        <Ionicons name="calendar" size={16} color={COLORS.success} />
                      </View>
                      <View style={styles.ticketInfo}>
                        <Text style={styles.ticketReg}>{reg}</Text>
                        <Text style={styles.ticketSub} numberOfLines={1}>
                          {tenant}
                        </Text>
                        <View style={styles.ticketMetaRow}>
                          <Ionicons
                            name="location-outline"
                            size={12}
                            color={COLORS.textMuted}
                          />
                          <Text style={styles.ticketMetaText} numberOfLines={1}>
                            {flight.assets ? getAssetLabel(flight.assets) : flight.parking_location || 'Apron / Hanggar'}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.ticketRight}>
                      <View style={[styles.statusPill, { backgroundColor: COLORS.primarySoft }]}>
                        <Text style={[styles.statusPillText, { color: COLORS.primary }]}>
                          {flight.status}
                        </Text>
                      </View>
                      <Text style={styles.ticketTime}>
                        ETA {formatTimeShort(flight.estimated_arrival || flight.scheduled_arrival)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}

        <TouchableOpacity
          style={styles.shiftFooter}
          onPress={() => navigation.navigate('TutupHari')}
          activeOpacity={0.8}
        >
          <View style={styles.shiftFooterLeft}>
            <Ionicons name="time-outline" size={16} color={COLORS.warning} />
            <Text style={styles.shiftFooterText} numberOfLines={1}>
              {formatTodayLabel()} • Batas Tutup Hari 23:59 WIT
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  body: {
    padding: 16,
    paddingBottom: 28,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    color: COLORS.danger,
    fontSize: 12.5,
    fontWeight: '600',
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  bentoPrimary: {
    flex: 1.05,
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    overflow: 'hidden',
    minHeight: 168,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 5,
  },
  bentoPrimaryBg: {
    flex: 1,
    width: '100%',
  },
  bentoPrimaryBgImg: {
    resizeMode: 'cover',
  },
  bentoPrimaryOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 37, 69, 0.68)',
    padding: 16,
    justifyContent: 'space-between',
  },
  bentoPrimaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  bentoIconGlass: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoPrimaryVal: {
    fontSize: 36,
    fontWeight: '900',
    color: COLORS.white,
    letterSpacing: -1,
  },
  bentoPrimaryLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 2,
  },
  bentoPrimaryHint: {
    fontSize: 11,
    color: 'rgba(226, 232, 240, 0.85)',
    marginTop: 2,
  },
  bentoRightCol: {
    flex: 1,
    gap: 10,
  },
  bentoMini: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'space-between',
    shadowColor: '#0B2545',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  bentoMiniHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  bentoMiniLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  bentoMiniBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoMiniVal: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.text,
    marginTop: 2,
  },
  bentoMiniHint: {
    fontSize: 10.5,
    color: COLORS.textMuted,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 14,
    padding: 4,
    marginBottom: 12,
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
  segmentText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  segmentTextActive: {
    color: COLORS.text,
    fontWeight: '800',
  },
  feedList: {
    gap: 10,
    marginBottom: 14,
  },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 8,
  },
  emptySub: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
  },
  ticketCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0B2545',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  ticketLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  ticketIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticketInfo: {
    flex: 1,
  },
  ticketReg: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.text,
  },
  ticketSub: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 1,
  },
  ticketMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  ticketMetaText: {
    fontSize: 11,
    color: COLORS.textMuted,
    flex: 1,
  },
  ticketRight: {
    alignItems: 'flex-end',
    gap: 5,
  },
  statusPill: {
    backgroundColor: COLORS.successSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: COLORS.success,
  },
  ticketTime: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  shiftFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  shiftFooterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  shiftFooterText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
});
