/**
 * Shrinks a phone photo before upload: longest side 1600 px, JPEG ~0.82. A 4 MB camera shot
 * becomes ~300 KB, which matters on hotel Wi-Fi in a basement corridor. Files the browser
 * cannot decode (HEIC on some desktops, PDFs) are sent as they are.
 */
export async function compressImage(file: File, maxSide = 1600, quality = 0.82): Promise<{ blob: Blob; name: string }> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return { blob: file, name: file.name };

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 600 * 1024) {
      bitmap.close?.();
      return { blob: file, name: file.name };
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return { blob: file, name: file.name };
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob) return { blob: file, name: file.name };
    const base = file.name.replace(/\.[^.]+$/, '') || 'photo';
    return { blob, name: `${base}.jpg` };
  } catch {
    return { blob: file, name: file.name };
  }
}
