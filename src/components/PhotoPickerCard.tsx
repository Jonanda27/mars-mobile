import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { CapturedPhoto } from './CameraCaptureModal';

interface PhotoPickerCardProps {
  photo: CapturedPhoto | null;
  title: string;
  subtitle: string;
  doneTitle: string;
  tone?: 'primary' | 'danger';
  onPress: () => void;
}

export function PhotoPickerCard({
  photo,
  title,
  subtitle,
  doneTitle,
  tone = 'primary',
  onPress,
}: PhotoPickerCardProps) {
  const isDanger = tone === 'danger';
  const accentColor = isDanger ? COLORS.danger : COLORS.primary;
  const idleBg = isDanger ? '#FFF5F5' : '#F8FAFC';
  const idleBorder = isDanger ? '#FCA5A5' : '#93C5FD';
  const iconBg = isDanger ? '#FEE2E2' : COLORS.primarySoft;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        { backgroundColor: idleBg, borderColor: idleBorder },
        photo && styles.cardDone,
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {photo ? (
        <View style={styles.row}>
          <Image source={{ uri: photo.uri }} style={styles.thumb} />
          <View style={styles.textWrap}>
            <Text style={styles.titleDone}>{doneTitle}</Text>
            <Text style={styles.sub}>
              GPS: {photo.coordsText} • Ketuk untuk ganti
            </Text>
          </View>
          <Ionicons name="checkmark-circle" size={22} color={COLORS.success} />
        </View>
      ) : (
        <View style={styles.row}>
          <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
            <Ionicons name="camera-outline" size={20} color={accentColor} />
          </View>
          <View style={styles.textWrap}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.sub}>{subtitle}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 8,
    borderRadius: 14,
    borderWidth: 1.2,
    borderStyle: 'dashed',
    padding: 12,
  },
  cardDone: {
    borderStyle: 'solid',
    borderColor: '#A7F3D0',
    backgroundColor: '#ECFDF5',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    width: 46,
    height: 46,
    borderRadius: 10,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  titleDone: {
    fontSize: 13,
    fontWeight: '800',
    color: '#065F46',
  },
  sub: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
