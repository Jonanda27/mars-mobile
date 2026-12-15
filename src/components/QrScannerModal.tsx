import { useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';

interface QrScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onScanned: (rawData: string) => void;
}

export function QrScannerModal({ visible, onClose, onScanned }: QrScannerModalProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [locked, setLocked] = useState(false);

  const handleBarcode = ({ data }: { data: string }) => {
    if (locked || !data) return;
    setLocked(true);
    onScanned(data);
    setTimeout(() => setLocked(false), 1200);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.title}>Scan QR Tiket Kedatangan</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        {!permission?.granted ? (
          <View style={styles.permBox}>
            <Ionicons name="camera-outline" size={44} color={COLORS.white} />
            <Text style={styles.permText}>
              Izin kamera diperlukan untuk memindai QR Code tiket pesawat.
            </Text>
            <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
              <Text style={styles.permBtnText}>Izinkan Kamera</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.camWrap}>
            <CameraView
              style={styles.camera}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={handleBarcode}
            />
            <View style={styles.frameOverlay}>
              <View style={styles.scanBox} />
              <Text style={styles.hint}>Arahkan kamera ke QR Code pada tiket tenant</Text>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#020617' },
  header: {
    paddingTop: 52,
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.navy,
  },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.white },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  permText: { color: '#E2E8F0', textAlign: 'center', fontSize: 14, lineHeight: 20 },
  permBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  permBtnText: { color: COLORS.white, fontWeight: '700' },
  camWrap: { flex: 1, position: 'relative' },
  camera: { flex: 1 },
  frameOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(2, 6, 23, 0.35)',
  },
  scanBox: {
    width: 230,
    height: 230,
    borderWidth: 3,
    borderColor: '#38BDF8',
    borderRadius: 18,
    backgroundColor: 'transparent',
  },
  hint: {
    marginTop: 18,
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
    backgroundColor: 'rgba(2,6,23,0.7)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
});
