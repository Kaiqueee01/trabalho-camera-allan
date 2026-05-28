import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

import PhotoCard from '../components/PhotoCard';
import { addPhoto, deletePhoto, listPhotos, updatePhotoTitle } from '../database/database';

const GAP = 14;
const PAGE_PADDING = 16;

export default function GalleryScreen() {
  const { width } = useWindowDimensions();
  const columns = width >= 820 ? 3 : 2;
  const cardWidth = useMemo(() => {
    const availableWidth = width - PAGE_PADDING * 2 - GAP * (columns - 1);
    return Math.floor(availableWidth / columns);
  }, [columns, width]);

  const [photos, setPhotos] = useState([]);
  const [title, setTitle] = useState('');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [editingPhoto, setEditingPhoto] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');

  const loadPhotos = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const data = await listPhotos({ search, date: dateFilter });
      setPhotos(data);
    } catch (error) {
      setErrorMessage(error.message || 'Nao foi possivel carregar as imagens.');
    } finally {
      setLoading(false);
    }
  }, [dateFilter, search]);

  useFocusEffect(
    useCallback(() => {
      loadPhotos();
    }, [loadPhotos])
  );

  const ensureTitle = () => {
    if (!title.trim()) {
      Alert.alert('Titulo obrigatorio', 'Informe um titulo antes de cadastrar a imagem.');
      return false;
    }

    return true;
  };

  const getCurrentLocation = async () => {
    const permission = await Location.requestForegroundPermissionsAsync();

    if (permission.status !== 'granted') {
      Alert.alert(
        'Localizacao negada',
        'Nao foi possivel salvar a imagem porque a permissao de localizacao foi negada.'
      );
      return null;
    }

    return Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
  };

  const pickImage = async (source) => {
    if (!ensureTitle()) {
      return;
    }

    try {
      setSaving(true);
      setErrorMessage('');

      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permission.status !== 'granted') {
        Alert.alert(
          source === 'camera' ? 'Camera negada' : 'Galeria negada',
          'A permissao foi negada. Libere o acesso nas configuracoes do dispositivo para continuar.'
        );
        return;
      }

      const pickerOptions = {
        allowsEditing: true,
        aspect: [4, 3],
        mediaTypes: ['images'],
        quality: 0.85,
      };

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(pickerOptions)
          : await ImagePicker.launchImageLibraryAsync(pickerOptions);

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const location = await getCurrentLocation();

      if (!location) {
        return;
      }

      await addPhoto({
        title,
        imageUri: result.assets[0].uri,
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      setTitle('');
      Keyboard.dismiss();
      await loadPhotos();
    } catch (error) {
      setErrorMessage(error.message || 'Nao foi possivel cadastrar a imagem.');
      Alert.alert('Erro', error.message || 'Nao foi possivel cadastrar a imagem.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (photo) => {
    Alert.alert('Excluir imagem', `Deseja excluir "${photo.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await deletePhoto(photo.id);
            await loadPhotos();
          } catch (error) {
            setErrorMessage(error.message || 'Nao foi possivel excluir a imagem.');
          }
        },
      },
    ]);
  };

  const openEditModal = (photo) => {
    setEditingPhoto(photo);
    setEditingTitle(photo.title);
  };

  const saveEditedTitle = async () => {
    if (!editingTitle.trim()) {
      Alert.alert('Titulo obrigatorio', 'O titulo nao pode ficar vazio.');
      return;
    }

    try {
      await updatePhotoTitle(editingPhoto.id, editingTitle);
      setEditingPhoto(null);
      setEditingTitle('');
      await loadPhotos();
    } catch (error) {
      setErrorMessage(error.message || 'Nao foi possivel atualizar o titulo.');
    }
  };

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.emptyState}>
          <ActivityIndicator color="#1f7a8c" />
          <Text style={styles.emptyText}>Carregando imagens...</Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyState}>
        <Ionicons color="#7c8c93" name="images-outline" size={46} />
        <Text style={styles.emptyTitle}>Nenhuma imagem encontrada</Text>
        <Text style={styles.emptyText}>
          Cadastre uma imagem pela camera ou galeria para criar seu mapa offline.
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}
    >
      <FlatList
        key={columns}
        ListEmptyComponent={renderEmpty}
        ListHeaderComponent={
          <View style={styles.headerArea}>
            <View style={styles.form}>
              <Text style={styles.label}>Titulo da imagem</Text>
              <TextInput
                placeholder="Ex.: Fachada da escola"
                placeholderTextColor="#7b8a91"
                style={styles.input}
                value={title}
                onChangeText={setTitle}
              />
              <View style={styles.buttonRow}>
                <TouchableOpacity
                  disabled={saving}
                  style={[styles.primaryButton, saving && styles.disabledButton]}
                  onPress={() => pickImage('camera')}
                >
                  <Ionicons color="#ffffff" name="camera-outline" size={20} />
                  <Text style={styles.primaryButtonText}>Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={saving}
                  style={[styles.secondaryButton, saving && styles.disabledLightButton]}
                  onPress={() => pickImage('library')}
                >
                  <Ionicons color="#1f5f75" name="image-outline" size={20} />
                  <Text style={styles.secondaryButtonText}>Galeria</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.filters}>
              <View style={styles.searchBox}>
                <Ionicons color="#64757c" name="search" size={18} />
                <TextInput
                  placeholder="Buscar por titulo"
                  placeholderTextColor="#7b8a91"
                  style={styles.filterInput}
                  value={search}
                  onChangeText={setSearch}
                  onSubmitEditing={loadPhotos}
                />
              </View>
              <View style={styles.dateBox}>
                <Ionicons color="#64757c" name="calendar-outline" size={18} />
                <TextInput
                  keyboardType="numbers-and-punctuation"
                  placeholder="AAAA-MM-DD"
                  placeholderTextColor="#7b8a91"
                  style={styles.filterInput}
                  value={dateFilter}
                  onChangeText={setDateFilter}
                  onSubmitEditing={loadPhotos}
                />
              </View>
              <TouchableOpacity accessibilityLabel="Atualizar lista" style={styles.refreshButton} onPress={loadPhotos}>
                <Ionicons color="#1f5f75" name="refresh" size={20} />
              </TouchableOpacity>
            </View>

            {!!errorMessage && (
              <View style={styles.errorBanner}>
                <Ionicons color="#b3261e" name="alert-circle-outline" size={18} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            )}
          </View>
        }
        columnWrapperStyle={columns > 1 ? styles.gridRow : undefined}
        contentContainerStyle={styles.listContent}
        data={photos}
        numColumns={columns}
        refreshing={loading}
        renderItem={({ item }) => (
          <PhotoCard photo={item} width={cardWidth} onDelete={confirmDelete} onEdit={openEditModal} />
        )}
        keyExtractor={(item) => String(item.id)}
        onRefresh={loadPhotos}
      />

      <Modal animationType="fade" transparent visible={!!editingPhoto}>
        <Pressable style={styles.modalBackdrop} onPress={() => setEditingPhoto(null)}>
          <Pressable style={styles.modalContent}>
            <Text style={styles.modalTitle}>Editar titulo</Text>
            <TextInput
              autoFocus
              placeholder="Novo titulo"
              placeholderTextColor="#7b8a91"
              style={styles.input}
              value={editingTitle}
              onChangeText={setEditingTitle}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setEditingPhoto(null)}>
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={saveEditedTitle}>
                <Ionicons color="#ffffff" name="checkmark" size={18} />
                <Text style={styles.saveText}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  cancelButton: {
    alignItems: 'center',
    borderColor: '#cbd7dc',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 12,
  },
  cancelText: {
    color: '#42525a',
    fontWeight: '700',
  },
  dateBox: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d8e4e8',
    borderRadius: 8,
    borderWidth: 1,
    flex: 0.78,
    flexDirection: 'row',
    gap: 8,
    minWidth: 128,
    paddingHorizontal: 12,
  },
  disabledButton: {
    backgroundColor: '#80aeb9',
  },
  disabledLightButton: {
    opacity: 0.6,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 46,
  },
  emptyText: {
    color: '#65747b',
    lineHeight: 20,
    marginTop: 8,
    textAlign: 'center',
  },
  emptyTitle: {
    color: '#21323a',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 12,
  },
  errorBanner: {
    alignItems: 'center',
    backgroundColor: '#fff2f0',
    borderColor: '#f1d0cc',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    padding: 12,
  },
  errorText: {
    color: '#8d2118',
    flex: 1,
    lineHeight: 18,
  },
  filterInput: {
    color: '#203038',
    flex: 1,
    minHeight: 44,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  form: {
    backgroundColor: '#ffffff',
    borderColor: '#d8e4e8',
    borderRadius: 8,
    borderWidth: 1,
    padding: 14,
  },
  gridRow: {
    gap: GAP,
  },
  headerArea: {
    marginBottom: 14,
  },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#cbd7dc',
    borderRadius: 8,
    borderWidth: 1,
    color: '#203038',
    minHeight: 46,
    paddingHorizontal: 12,
  },
  label: {
    color: '#42525a',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  listContent: {
    padding: PAGE_PADDING,
    paddingBottom: 28,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  modalBackdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(18, 28, 33, 0.45)',
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 18,
    width: '100%',
  },
  modalTitle: {
    color: '#203038',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 14,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#1f7a8c',
    borderRadius: 8,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 46,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  refreshButton: {
    alignItems: 'center',
    backgroundColor: '#eaf5f7',
    borderRadius: 8,
    height: 46,
    justifyContent: 'center',
    width: 48,
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#1f7a8c',
    borderRadius: 8,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    paddingVertical: 12,
  },
  saveText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  screen: {
    backgroundColor: '#f5f7f8',
    flex: 1,
  },
  searchBox: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d8e4e8',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    minWidth: 190,
    paddingHorizontal: 12,
  },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: '#eaf5f7',
    borderRadius: 8,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 46,
  },
  secondaryButtonText: {
    color: '#1f5f75',
    fontWeight: '700',
  },
});
