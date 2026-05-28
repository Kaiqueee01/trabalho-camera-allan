import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'photos-gallery.db';

let databasePromise;

const getDatabase = async () => {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(DATABASE_NAME);
  }

  return databasePromise;
};

const toDatabaseError = (error, fallbackMessage) => {
  console.error(fallbackMessage, error);
  return new Error(fallbackMessage);
};

export const initDatabase = async () => {
  try {
    const db = await getDatabase();

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS photos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        image_uri TEXT NOT NULL,
        latitude REAL,
        longitude REAL,
        created_at TEXT NOT NULL
      );
    `);
  } catch (error) {
    throw toDatabaseError(error, 'Nao foi possivel criar a tabela de fotos.');
  }
};

export const addPhoto = async ({ title, imageUri, latitude, longitude }) => {
  try {
    const db = await getDatabase();
    const createdAt = new Date().toISOString();
    const cleanTitle = title.trim();

    const result = await db.runAsync(
      `INSERT INTO photos (title, image_uri, latitude, longitude, created_at)
       VALUES (?, ?, ?, ?, ?);`,
      [cleanTitle, imageUri, latitude, longitude, createdAt]
    );

    return {
      id: result.lastInsertRowId,
      title: cleanTitle,
      image_uri: imageUri,
      latitude,
      longitude,
      created_at: createdAt,
    };
  } catch (error) {
    throw toDatabaseError(error, 'Nao foi possivel salvar a foto.');
  }
};

export const listPhotos = async ({ search = '', date = '' } = {}) => {
  try {
    const db = await getDatabase();
    const filters = [];
    const params = [];
    const cleanSearch = search.trim();
    const cleanDate = date.trim();

    if (cleanSearch) {
      filters.push('title LIKE ? COLLATE NOCASE');
      params.push(`%${cleanSearch}%`);
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      filters.push('created_at LIKE ?');
      params.push(`${cleanDate}%`);
    }

    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

    return db.getAllAsync(
      `SELECT id, title, image_uri, latitude, longitude, created_at
       FROM photos
       ${where}
       ORDER BY datetime(created_at) DESC;`,
      params
    );
  } catch (error) {
    throw toDatabaseError(error, 'Nao foi possivel carregar as fotos.');
  }
};

export const deletePhoto = async (id) => {
  try {
    const db = await getDatabase();

    await db.runAsync('DELETE FROM photos WHERE id = ?;', [id]);
  } catch (error) {
    throw toDatabaseError(error, 'Nao foi possivel excluir a foto.');
  }
};

export const updatePhotoTitle = async (id, title) => {
  try {
    const db = await getDatabase();

    await db.runAsync('UPDATE photos SET title = ? WHERE id = ?;', [title.trim(), id]);
  } catch (error) {
    throw toDatabaseError(error, 'Nao foi possivel atualizar o titulo.');
  }
};
