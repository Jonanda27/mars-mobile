import { useCallback, useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface SplashScreenViewProps {
  readyToExit: boolean;
  onFinish: () => void;
}

const LOGO_WIDTH = 220;
const LOGO_HEIGHT = 91;

export function SplashScreenView({ readyToExit, onFinish }: SplashScreenViewProps) {
  const insets = useSafeAreaInsets();
  const containerOpacity = useRef(new Animated.Value(1)).current;
  const govOpacity = useRef(new Animated.Value(0)).current;
  const govTranslateY = useRef(new Animated.Value(-10)).current;

  // Runway sweep reveal: mask bergerak dari -LOGO_WIDTH ke 0, gambar counter-shift dari +LOGO_WIDTH ke 0
  const maskX = useRef(new Animated.Value(-LOGO_WIDTH)).current;
  const beamOpacity = useRef(new Animated.Value(0)).current;

  const lineScaleX = useRef(new Animated.Value(0)).current;
  const subOpacity = useRef(new Animated.Value(0)).current;
  const subTranslateY = useRef(new Animated.Value(12)).current;
  const hintOpacity = useRef(new Animated.Value(0)).current;

  const readyToExitRef = useRef(readyToExit);
  const tapRequestedRef = useRef(false);
  const exitStarted = useRef(false);

  readyToExitRef.current = readyToExit;

  const triggerExit = useCallback(() => {
    if (exitStarted.current || !readyToExitRef.current) return;
    exitStarted.current = true;
    Animated.timing(containerOpacity, {
      toValue: 0,
      duration: 320,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start(() => onFinish());
  }, [containerOpacity, onFinish]);

  const handlePress = useCallback(() => {
    tapRequestedRef.current = true;
    triggerExit();
  }, [triggerExit]);

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(govOpacity, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(govTranslateY, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.sequence([
          Animated.timing(beamOpacity, {
            toValue: 1,
            duration: 120,
            useNativeDriver: true,
          }),
          Animated.delay(640),
          Animated.timing(beamOpacity, {
            toValue: 0,
            duration: 180,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(maskX, {
          toValue: 0,
          duration: 860,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(lineScaleX, {
          toValue: 1,
          duration: 860,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(subOpacity, {
          toValue: 1,
          duration: 440,
          useNativeDriver: true,
        }),
        Animated.timing(subTranslateY, {
          toValue: 0,
          duration: 440,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    const hintLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintOpacity, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(hintOpacity, {
          toValue: 0.45,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const hintTimer = setTimeout(() => {
      hintLoop.start();
    }, 1500);

    return () => {
      clearTimeout(hintTimer);
      hintLoop.stop();
    };
  }, []);

  useEffect(() => {
    if (readyToExit && tapRequestedRef.current) {
      triggerExit();
    }
  }, [readyToExit, triggerExit]);

  const topPad = Math.max(insets.top + 16, 48);
  const bottomPad = Math.max(insets.bottom + 18, 36);
  const counterX = Animated.multiply(maskX, -1);
  const beamX = Animated.add(maskX, LOGO_WIDTH);

  return (
    <Animated.View style={[styles.container, { opacity: containerOpacity }]}>
      <ImageBackground
        source={require('../../assets/images/airport-hero.jpg')}
        style={styles.bg}
        imageStyle={styles.bgImg}
      >
        <View style={styles.overlay}>
          <Pressable
            style={[styles.pressArea, { paddingTop: topPad, paddingBottom: bottomPad }]}
            onPress={handlePress}
          >
            <Animated.View
              style={[
                styles.topGovHeader,
                { opacity: govOpacity, transform: [{ translateY: govTranslateY }] },
              ]}
            >
              <View style={styles.govRow}>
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
              </View>
              <Text style={styles.govLabel}>
                PEMERINTAH KABUPATEN MIMIKA • DINAS PERHUBUNGAN
              </Text>
            </Animated.View>

            <View style={styles.centerContent}>
              <View style={styles.logoBox}>
                <Animated.View
                  style={[styles.revealMask, { transform: [{ translateX: maskX }] }]}
                >
                  <Animated.Image
                    source={require('../../assets/images/mars-logo-white.png')}
                    style={[styles.marsLogo, { transform: [{ translateX: counterX }] }]}
                    resizeMode="stretch"
                  />
                </Animated.View>

                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.sweepBeam,
                    { opacity: beamOpacity, transform: [{ translateX: beamX }] },
                  ]}
                />
              </View>

              <Animated.View
                style={[styles.divider, { transform: [{ scaleX: lineScaleX }] }]}
              />

              <Animated.View
                style={[
                  styles.textBlock,
                  { opacity: subOpacity, transform: [{ translateY: subTranslateY }] },
                ]}
              >
                <Text style={styles.subtitle}>MIMIKA AIRPORT REVENUE SYSTEM</Text>
                <View style={styles.rolePill}>
                  <View style={styles.roleIconDot}>
                    <Ionicons name="airplane" size={11} color="#07172E" />
                  </View>
                  <Text style={styles.roleTag}>PORTAL PETUGAS LAPANGAN</Text>
                </View>
                <View style={styles.locationRow}>
                  <Ionicons name="location-outline" size={13} color="#93C5FD" />
                  <Text style={styles.locationTag}>Bandara Mozes Kilangin • Timika</Text>
                </View>
              </Animated.View>
            </View>

            <Animated.View style={[styles.footer, { opacity: subOpacity }]}>
              <Animated.View style={[styles.tapPill, { opacity: hintOpacity }]}>
                <Text style={styles.tapHint}>Ketuk layar untuk masuk</Text>
                <Ionicons name="arrow-forward" size={14} color="#F8FAFC" />
              </Animated.View>
              <Text style={styles.footerText}>Versi 1.0.0</Text>
            </Animated.View>
          </Pressable>
        </View>
      </ImageBackground>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.flatten({
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 50,
    }),
    backgroundColor: '#07172E',
  },
  bg: {
    flex: 1,
    width: '100%',
  },
  bgImg: {
    resizeMode: 'cover',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(7, 23, 46, 0.84)',
  },
  pressArea: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  topGovHeader: {
    alignItems: 'center',
    gap: 10,
  },
  govRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  govLogo: {
    width: 46,
    height: 46,
  },
  govLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: '#CBD5E1',
    textAlign: 'center',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBox: {
    width: LOGO_WIDTH,
    height: LOGO_HEIGHT,
    overflow: 'hidden',
    position: 'relative',
  },
  revealMask: {
    width: LOGO_WIDTH,
    height: LOGO_HEIGHT,
    overflow: 'hidden',
  },
  marsLogo: {
    width: LOGO_WIDTH,
    height: LOGO_HEIGHT,
  },
  sweepBeam: {
    position: 'absolute',
    top: 4,
    left: -2,
    width: 3,
    height: LOGO_HEIGHT - 8,
    borderRadius: 2,
    backgroundColor: '#93C5FD',
    shadowColor: '#93C5FD',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },
  divider: {
    width: 110,
    height: 3,
    borderRadius: 999,
    backgroundColor: '#38BDF8',
    marginTop: 14,
    marginBottom: 16,
  },
  textBlock: {
    alignItems: 'center',
  },
  subtitle: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 2.2,
    color: '#F8FAFC',
    textAlign: 'center',
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingLeft: 6,
    paddingRight: 14,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(147, 197, 253, 0.48)',
  },
  roleIconDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#38BDF8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleTag: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.6,
    color: '#E0F2FE',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 10,
  },
  locationTag: {
    fontSize: 12,
    fontWeight: '600',
    color: '#93C5FD',
  },
  footer: {
    alignItems: 'center',
    gap: 14,
  },
  tapPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.32)',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
  },
  tapHint: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  footerText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: '#94A3B8',
  },
});
