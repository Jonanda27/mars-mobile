import { StyleSheet, Text, View } from 'react-native';
import { BottomSheetModal } from '../BottomSheetModal';
import { COLORS } from '../../constants/theme';
import { OvernightReport } from '../../types';

interface OvernightReportDetailModalProps {
  report: OvernightReport | null;
  onClose: () => void;
}

export function OvernightReportDetailModal({
  report,
  onClose,
}: OvernightReportDetailModalProps) {
  return (
    <BottomSheetModal
      visible={Boolean(report)}
      title="Detail Laporan Tutup Hari"
      subtitle={`Ref #${report?.id ?? '-'} • ${
        report?.report_date
          ? new Date(report.report_date).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })
          : '-'
      }`}
      icon="document-text"
      onClose={onClose}
    >
      <View style={styles.detailGrid}>
        <View style={styles.detailBox}>
          <Text style={styles.detailLabel}>Petugas Pelapor</Text>
          <Text style={styles.detailVal}>
            {report?.officer?.nama_lengkap || report?.officer?.username || 'Petugas'}
          </Text>
        </View>
        <View style={styles.detailBox}>
          <Text style={styles.detailLabel}>Total Armada</Text>
          <Text style={styles.detailVal}>
            {report?.total_aircraft_staying ??
              report?.total_aircraft ??
              report?.items?.length ??
              0}{' '}
            Pesawat
          </Text>
        </View>
      </View>

      {report?.general_notes || report?.notes ? (
        <View style={styles.notesBox}>
          <Text style={styles.detailLabel}>Catatan Shift</Text>
          <Text style={styles.notesText}>{report.general_notes || report.notes}</Text>
        </View>
      ) : null}

      <Text style={[styles.label, { marginTop: 12 }]}>
        Rincian Armada Menginap ({report?.items?.length || 0})
      </Text>
      {!report?.items || report.items.length === 0 ? (
        <Text style={styles.subText}>Tidak ada rincian armada.</Text>
      ) : (
        report.items.map((item, idx) => (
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
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginBottom: 6, marginTop: 4 },
  detailGrid: { flexDirection: 'row', gap: 10 },
  detailBox: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
  },
  detailVal: { fontSize: 13.5, fontWeight: '800', color: COLORS.text, marginTop: 4 },
  notesBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 10,
  },
  notesText: { fontSize: 12.5, color: COLORS.text, marginTop: 4 },
  rosterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  regText: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  subText: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
});
