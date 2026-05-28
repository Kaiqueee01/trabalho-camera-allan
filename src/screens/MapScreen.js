import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import MapView, { Callout, Marker } from 'react-native-maps';

import { listPhotos } from '../database/database';

const DEFAULT_REGION = {
  latitude: -23.55052,
  longitude: -46.633308,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

const hasCoordinates = (photo) =>
  typeof photo.latitude === 'number' &&
  typeof photo.longitude === 'number' &&
  Number.isFinite(photo.latitude) &&
  Number.isFinite(photo.longitude);

export default function MapScreen() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const loadPhotos = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const data = await listPhotos();
      setPhotos(data.filter(hasCoordinates));
    } catch (error) {
      setErrorMessage(error.message || 'Nao foi possivel carregar o mapa.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPhotos();
    }, [loadPhotos])
  );

  const region = useMemo(() => {
    if (!photos.length) {
      return DEFAULT_REGION;
    }

    return {
      latitude: photos[0].latitude,
      longitude: photos[0].longitude,
      latitudeDelta: 0.04,
      longitudeDelta: 0.04,
    };
  }, [photos]);

  return (
    <View style={styles.screen}>
      <MapView key={`${photos.length}-${region.latitude}-${region.longitude}`} style={styles.map} initialRegion={region}>
        {photos.map((photo) => (
          <Marker
            key={photo.id}
            coordinate={{
              latitude: photo.latitude,
              longitude: photo.longitude,
            }}
            title={photo.title}
          >
            <Callout>
              <View style={styles.callout}>
                <Image source={{ uri: photo.image_uri }} style={styles.calloutImage} />
                <View style={styles.calloutTextArea}>
                  <Text numberOfLines={2} style={styles.calloutTitle}>
                    {photo.title}
                  </Text>
                  <Text style={styles.calloutSubtitle}>Imagem cadastrada</Text>
                </View>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>

      {loading && (
        <View style={styles.statusBox}>
          <ActivityIndicator color="#1f7a8c" />
          <Text style={styles.statusText}>Atualizando pontos...</Text>
        </View>
      )}

      {!loading && !photos.length && (
        <View style={styles.statusBox}>
          <Ionicons color="#65747b" name="map-outline" size={26} />
          <Text style={styles.statusTitle}>Sem imagens no mapa</Text>
          <Text style={styles.statusText}>Cadastre imagens na galeria para ver os marcadores.</Text>
        </View>
      )}

      {!!errorMessage && (
        <View style={[styles.statusBox, styles.errorBox]}>
          <Ionicons color="#b3261e" name="alert-circle-outline" size={24} />
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  callout: {
    flexDirection: 'row',
    gap: 10,
    maxWidth: 230,
    padding: 4,
  },
  calloutImage: {
    backgroundColor: '#d8e3e6',
    borderRadius: 6,
    height: 62,
    width: 62,
  },
  calloutSubtitle: {
    color: '#65747b',
    fontSize: 12,
    marginTop: 4,
  },
  calloutTextArea: {
    flexShrink: 1,
    justifyContent: 'center',
  },
  calloutTitle: {
    color: '#203038',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 19,
  },
  errorBox: {
    borderColor: '#f1d0cc',
  },
  errorText: {
    color: '#8d2118',
    flex: 1,
    lineHeight: 18,
    textAlign: 'center',
  },
  map: {
    flex: 1,
  },
  screen: {
    backgroundColor: '#eef3f5',
    flex: 1,
  },
  statusBox: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d8e4e8',
    borderRadius: 8,
    borderWidth: 1,
    bottom: 18,
    gap: 8,
    maxWidth: 330,
    padding: 14,
    position: 'absolute',
  },
  statusText: {
    color: '#65747b',
    lineHeight: 18,
    textAlign: 'center',
  },
  statusTitle: {
    color: '#203038',
    fontWeight: '700',
  },
});
