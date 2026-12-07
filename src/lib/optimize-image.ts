const MAX_IMAGE_DIMENSION = 2048;
const MAX_UNCOMPRESSED_FILE_SIZE = 2 * 1024 * 1024;
const JPEG_QUALITY = 0.9;

/**
 * Reduces large camera photos before sending them to the generation function.
 * This keeps the request within the function's memory limits while retaining
 * enough resolution for a high-quality portrait.
 */
export async function optimizeImageForGeneration(file: File): Promise<File> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();

    const width = image.naturalWidth;
    const height = image.naturalHeight;
    if (!width || !height) return file;

    const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(width, height));
    if (scale === 1 && file.size <= MAX_UNCOMPRESSED_FILE_SIZE) return file;

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));

    const context = canvas.getContext("2d");
    if (!context) return file;

    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY);
    });
    if (!blob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "pet-photo";
    return new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: file.lastModified,
    });
  } catch {
    // If the browser cannot decode the original format, keep the existing flow.
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
