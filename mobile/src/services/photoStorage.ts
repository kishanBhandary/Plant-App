import * as FileSystem from 'expo-file-system';

const PHOTO_DIR = `${FileSystem.documentDirectory ?? ''}plant-photos/`;

async function ensurePhotoDir(): Promise<void> {
  if (!FileSystem.documentDirectory) return;
  const info = await FileSystem.getInfoAsync(PHOTO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(PHOTO_DIR, { intermediates: true });
  }
}

export async function savePlantPhotoLocally(
  sourceUri: string,
  mimeType = 'image/jpeg',
): Promise<{ localUri: string; fileName: string; mimeType: string; sizeBytes: number | null }> {
  await ensurePhotoDir();
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
  const fileName = `plant-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const destination = `${PHOTO_DIR}${fileName}`;

  await FileSystem.copyAsync({ from: sourceUri, to: destination });
  const info = await FileSystem.getInfoAsync(destination);

  return {
    localUri: destination,
    fileName,
    mimeType,
    sizeBytes: info.exists && 'size' in info ? (info.size ?? null) : null,
  };
}

export async function deleteLocalPhotos(uris: string[]): Promise<void> {
  for (const uri of uris) {
    if (!uri || !uri.startsWith('file://')) continue;
    try {
      const info = await FileSystem.getInfoAsync(uri);
      if (info.exists) {
        await FileSystem.deleteAsync(uri, { idempotent: true });
      }
    } catch {
      // Ignore cleanup failures for missing files
    }
  }
}
