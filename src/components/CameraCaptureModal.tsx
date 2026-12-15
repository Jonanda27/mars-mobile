import { useRef, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';

export interface CapturedPhoto {
  uri: string;
  base64?: string;
  coordsText: string;
  capturedAt: string;
}

interface CameraCaptureModalProps {
  visible: boolean;
  title?: string;
  onClose: () => void;
  onCaptured: (photo: CapturedPhoto) => void;
}

export function CameraCaptureModal({
  visible,
  title = 'Ambil Foto Bukti Lapangan',
  onClose,
  onCaptured,
}: CameraCaptureModalProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [capturing, setCapturing] = useState(false);
  const cameraRef = useRef<CameraView | null>(null);

  const handleCapture = async () => {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);
    try {
      const pic = await cameraRef.current.takePictureAsync({ quality: 0.5, base64: true });
      let coordsText = 'GPS tidak tersedia';
      try {
        const locPerm = await Location.requestForegroundPermissionsAsync();
        if (locPerm.status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          coordsText = `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`;
        }
      } catch {
        // fallback gracefully if GPS disabled
      }
      if (pic?.uri) {
        onCaptured({
          uri: pic.uri,
          base64: pic.base64 ?? undefined,
          coordsText,
          capturedAt: new Date().toISOString(),
        });
        onClose();
      }
    } finally {
      setCapturing(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        {!permission?.granted ? (
          <View style={styles.permBox}>
            <Ionicons name="camera-outline" size={44} color={COLORS.white} />
            <Text style={styles.permText}>
              Izin kamera diperlukan untuk mengambil foto fisik pesawat di lapangan.
            </Text>
            <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
              <Text style={styles.permBtnText}>Izinkan Kamera</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.camWrap}>
            <CameraView ref={cameraRef} style={styles.camera} facing="back" />
            <View style={styles.bottomBar}>
              <TouchableOpacity
                style={styles.shutterBtn}
                onPress={handleCapture}
                disabled={capturing}
              >
                {capturing ? (
                  <ActivityIndicator color={COLORS.navy} />
                ) : (
                  <View style={styles.shutterInner} />
                )}
              </TouchableOpacity>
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
  permBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  permText: { color: '#E2E8F0', textAlign: 'center', fontSize: 14, lineHeight: 20 },
  permBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  permBtnText: { color: COLORS.white, fontWeight: '700' },
  camWrap: { flex: 1 },
  camera: { flex: 1 },
  bottomBar: {
    position: 'absolute',
    bottom: 34,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  shutterBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.white,
  },
});
