import { Ionicons } from '@expo/vector-icons';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const formatDate = (value) => {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(value));
  } catch {
    return value;
  }
};

export default function PhotoCard({ photo, width, onDelete, onEdit }) {
  return (
    <View style={[styles.card, { width }]}>
      <Image source={{ uri: photo.image_uri }} style={styles.image} />
      <View style={styles.body}>
        <Text numberOfLines={2} style={styles.title}>
          {photo.title}
        </Text>
        <Text numberOfLines={1} style={styles.date}>
          {formatDate(photo.created_at)}
        </Text>
        <View style={styles.actions}>
          <TouchableOpacity
            accessibilityLabel={`Editar titulo de ${photo.title}`}
            style={[styles.iconButton, styles.editButton]}
            onPress={() => onEdit(photo)}
          >
            <Ionicons color="#1f5f75" name="pencil" size={18} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityLabel={`Excluir ${photo.title}`}
            style={[styles.iconButton, styles.deleteButton]}
            onPress={() => onDelete(photo)}
          >
            <Ionicons color="#b3261e" name="trash-outline" size={18} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  body: {
    padding: 10,
  },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#dde7ea',
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 14,
    overflow: 'hidden',
  },
  date: {
    color: '#65747b',
    fontSize: 12,
    marginTop: 4,
  },
  deleteButton: {
    backgroundColor: '#fff0ee',
  },
  editButton: {
    backgroundColor: '#eaf5f7',
  },
  iconButton: {
    alignItems: 'center',
    borderRadius: 8,
    height: 36,
    justifyContent: 'center',
    width: 42,
  },
  image: {
    aspectRatio: 1,
    backgroundColor: '#d8e3e6',
    width: '100%',
  },
  title: {
    color: '#21323a',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
    minHeight: 40,
  },
});
