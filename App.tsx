import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { PetugasTabs } from './src/navigation/PetugasTabs';
import { LoginScreen } from './src/screens/LoginScreen';
import { SplashScreenView } from './src/screens/SplashScreenView';

function RootRouter() {
  const { user, isRestoring } = useAuth();
  const [splashDone, setSplashDone] = useState(false);

  return (
    <View style={[styles.root, splashDone && styles.rootReady]}>
      {!isRestoring ? (
        <NavigationContainer>
          {user ? <PetugasTabs /> : <LoginScreen />}
        </NavigationContainer>
      ) : null}

      {!splashDone ? (
        <SplashScreenView
          readyToExit={!isRestoring}
          onFinish={() => setSplashDone(true)}
        />
      ) : null}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AuthProvider>
        <RootRouter />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#07172E',
  },
  rootReady: {
    backgroundColor: '#F8FAFC',
  },
});
