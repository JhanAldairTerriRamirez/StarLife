/**
 * Comprime una captura de pago en el navegador (máx. 900px, WebP o JPEG)
 * para reducir el peso típico de ~3 MB a ~80–120 KB antes de enviarla al backend.
 *
 * @param {File} file
 * @param {Object} [opts]
 * @param {number} [opts.maxDimension=900]
 * @param {number} [opts.quality=0.75]
 * @returns {Promise<{ blob: Blob, previewUrl: string, sizeKB: number }>}
 */
export async function comprimirComprobanteImagen(
    file,
    { maxDimension = 900, quality = 0.75 } = {}
) {
    if (!file || !String(file.type || '').startsWith('image/')) {
        throw new Error('Selecciona una imagen válida (PNG, JPG o WebP).');
    }

    const objectUrl = URL.createObjectURL(file);

    try {
        const img = await new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
            image.src = objectUrl;
        });

        const ratio = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * ratio));
        const height = Math.max(1, Math.round(img.height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            throw new Error('No se pudo inicializar el compresor de imagen.');
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const toBlobAsync = (mime, q) => new Promise((resolve) => canvas.toBlob(resolve, mime, q));

        let blob = await toBlobAsync('image/webp', quality);
        if (!blob || !blob.type.includes('webp')) {
            blob = await toBlobAsync('image/jpeg', quality);
        }

        if (!blob) {
            throw new Error('No se pudo comprimir la imagen.');
        }

        if (blob.size > 750 * 1024) {
            const recompressed = await toBlobAsync('image/jpeg', 0.6);
            if (recompressed && recompressed.size < blob.size) {
                blob = recompressed;
            }
        }

        if (blob.size > 750 * 1024) {
            throw new Error('La imagen comprimida supera el límite de 750 KB. Prueba con otra captura.');
        }

        const previewUrl = URL.createObjectURL(blob);
        const sizeKB = Math.max(1, Math.round(blob.size / 1024));

        return { blob, previewUrl, sizeKB };
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}
