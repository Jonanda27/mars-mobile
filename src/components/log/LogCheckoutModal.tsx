import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import { BottomSheetModal } from '../BottomSheetModal';
import { COLORS } from '../../constants/theme';
import { OperationalLog } from '../../types';

interface LogCheckoutModalProps {
  target: OperationalLog | null;
  checkoutNotes: string;
  checkingOut: boolean;
  onChangeNotes: (value: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}

export function LogCheckoutModal({
  target,
  checkoutNotes,
  checkingOut,
  onChangeNotes,
  onConfirm,
  onClose,
}: LogCheckoutModalProps) {
  return (
    <BottomSheetModal
      visible={Boolean(target)}
      title={`Check-Out ${target?.registration_number || ''}`}
      subtitle={`Lokasi: ${target?.parking_location || 'Apron / Hanggar'}`}
      icon="log-out-outline"
      iconColor={COLORS.warning}
      iconBg={COLORS.warningSoft}
      onClose={onClose}
      footer={
        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: COLORS.warning }, checkingOut && { opacity: 0.7 }]}
          disabled={checkingOut}
          onPress={onConfirm}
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
        onChangeText={onChangeNotes}
        multiline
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
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  submitBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
});
