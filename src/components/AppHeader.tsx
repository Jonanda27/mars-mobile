import { useState } from 'react';
import {
  Alert,
  Image,
  ImageBackground,
  ImageSourcePropType,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { ProfileModal } from './ProfileModal';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  accentColor?: string;
  backgroundImage?: ImageSourcePropType;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(11, 37, 69, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function formatRoleLabel(role?: string): string {
  const r = (role || '').trim().toLowerCase();
  if (r === 'petugas') return 'Petugas Lapangan';
  if (r === 'pengawas_rekap') return 'Pengawas Rekap';
  if (r === 'admin') return 'Admin';
  if (r === 'superadmin') return 'Superadmin';
  return role || 'Petugas';
}

function getInitials(name?: string): string {
  const parts = (name || 'P').trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'PL').toUpperCase();
}

export function AppHeader({
  title,
  subtitle,
  accentColor = COLORS.navy,
  backgroundImage = require('../../assets/images/airport-hero.jpg'),
}: AppHeaderProps) {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  const confirmLogout = () => {
    Alert.alert('Konfirmasi Logout', 'Keluar dari sesi Petugas Lapangan?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => void logout() },
    ]);
  };

  const displayName = user?.name || user?.username || 'Petugas';
  const overlayColor = hexToRgba(accentColor, 0.78);

  return (
    <View style={[styles.wrapper, { backgroundColor: accentColor }]}>
      <ImageBackground
        source={backgroundImage}
        style={styles.bg}
        imageStyle={styles.bgImage}
      >
        <View
          style={[
            styles.overlay,
            { paddingTop: insets.top + 8, backgroundColor: overlayColor },
          ]}
        >
          <View style={styles.topBar}>
            <View style={styles.brandLeft}>
              <Image
                source={require('../../assets/images/logo-mimika.png')}
                style={styles.govLogo}
                resizeMode="contain"
              />
              <Image
                source={require('../../assets/images/logo-dishub.png')}
                style={styles.govLogo}
                resizeMode="contain"
              />
              <View style={styles.brandDivider} />
              <Image
                source={require('../../assets/images/mars-logo-white.png')}
                style={styles.brandLogo}
                resizeMode="contain"
              />
            </View>

            <View style={styles.profileCluster}>
              <TouchableOpacity
                style={styles.profilePill}
                onPress={() => setProfileOpen(true)}
                activeOpacity={0.8}
                accessibilityLabel="Buka profil petugas"
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{getInitials(displayName)}</Text>
                </View>
                <View style={styles.profileMeta}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {displayName}
                  </Text>
                  <Text style={styles.roleText} numberOfLines={1}>
                    {formatRoleLabel(user?.role)}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.logoutBtn}
                onPress={confirmLogout}
                activeOpacity={0.8}
                accessibilityLabel="Logout"
              >
                <Ionicons name="log-out-outline" size={17} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.titleBlock}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.subtitle} numberOfLines={2}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
      </ImageBackground>
      <ProfileModal visible={profileOpen} onClose={() => setProfileOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    shadowColor: '#07172E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 7,
  },
  bg: {
    width: '100%',
  },
  bgImage: {
    resizeMode: 'cover',
  },
  overlay: {
    paddingHorizontal: 18,
    paddingBottom: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  govLogo: {
    width: 22,
    height: 22,
  },
  brandDivider: {
    width: 1,
    height: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    marginHorizontal: 2,
  },
  brandLogo: {
    width: 52,
    height: 18,
  },
  profileCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 999,
    paddingVertical: 4,
    paddingLeft: 5,
    paddingRight: 11,
    maxWidth: 175,
  },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FBBF24',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#07172E',
  },
  profileMeta: {
    flexShrink: 1,
  },
  userName: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.white,
    lineHeight: 14,
  },
  roleText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#CBD5E1',
    lineHeight: 12,
  },
  logoutBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    paddingTop: 2,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12.5,
    color: 'rgba(226, 232, 240, 0.9)',
    marginTop: 2,
    lineHeight: 17,
  },
});
