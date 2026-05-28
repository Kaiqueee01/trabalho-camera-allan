import { Ionicons } from '@expo/vector-icons';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { initDatabase } from './src/database/database';
import GalleryScreen from './src/screens/GalleryScreen';
import MapScreen from './src/screens/MapScreen';

const Tab = createBottomTabNavigator();

export default function App() {
  const [loading, setLoading] = useState(true);
  const [databaseError, setDatabaseError] = useState('');

  const prepareDatabase = useCallback(async () => {
    try {
      setLoading(true);
      setDatabaseError('');
      await initDatabase();
    } catch (error) {
      setDatabaseError(error.message || 'Nao foi possivel iniciar o banco local.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    prepareDatabase();
  }, [prepareDatabase]);

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <StatusBar style="dark" />
        <ActivityIndicator color="#1f7a8c" size="large" />
        <Text style={styles.loadingText}>Preparando galeria...</Text>
      </SafeAreaView>
    );
  }

  if (databaseError) {
    return (
      <SafeAreaView style={styles.centered}>
        <StatusBar style="dark" />
        <View style={styles.errorBox}>
          <Ionicons color="#b3261e" name="alert-circle-outline" size={38} />
          <Text style={styles.errorTitle}>Erro no banco local</Text>
          <Text style={styles.errorMessage}>{databaseError}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={prepareDatabase}>
            <Ionicons color="#ffffff" name="refresh" size={18} />
            <Text style={styles.retryText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: styles.header,
          headerTitleStyle: styles.headerTitle,
          tabBarActiveTintColor: '#1f7a8c',
          tabBarInactiveTintColor: '#65747b',
          tabBarStyle: styles.tabBar,
          tabBarIcon: ({ color, size }) => {
            const iconName = route.name === 'Galeria' ? 'images-outline' : 'map-outline';
            return <Ionicons color={color} name={iconName} size={size} />;
          },
        })}
      >
        <Tab.Screen component={GalleryScreen} name="Galeria" />
        <Tab.Screen component={MapScreen} name="Mapa" />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  centered: {
    alignItems: 'center',
    backgroundColor: '#f5f7f8',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  errorBox: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#f0d4d1',
    borderRadius: 8,
    borderWidth: 1,
    gap: 12,
    padding: 22,
    width: '100%',
  },
  errorMessage: {
    color: '#5c6870',
    lineHeight: 20,
    textAlign: 'center',
  },
  errorTitle: {
    color: '#2e3a40',
    fontSize: 18,
    fontWeight: '700',
  },
  header: {
    backgroundColor: '#ffffff',
  },
  headerTitle: {
    color: '#203038',
    fontWeight: '700',
  },
  loadingText: {
    color: '#5c6870',
    marginTop: 12,
  },
  retryButton: {
    alignItems: 'center',
    backgroundColor: '#1f7a8c',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  retryText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  tabBar: {
    borderTopColor: '#d9e3e7',
    height: 62,
    paddingBottom: 8,
    paddingTop: 6,
  },
});
