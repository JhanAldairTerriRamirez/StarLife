import crypto from 'node:crypto';

const BUCKET_COMPROBANTES = 'comprobantes-pago';
const MAX_BYTES_COMPROBANTE = 750 * 1024; // 750 KB (las capturas comprimidas pesan ~80–120 KB)
const SIGNED_URL_CACHE_TTL_MS = 45 * 60 * 1000; // 45 min (las URLs firmadas expiran a los 60 min)
const MAX_SIGNED_URL_CACHE_ENTRIES = 1000;
const signedUrlCache = new Map();

function getCachedSignedUrl(key) {
    const entry = signedUrlCache.get(key);
    if (!entry) return null;
    if (Date.now() >= entry.expiresAt) {
        signedUrlCache.delete(key);
        return null;
    }
    return entry.url;
}

function setCachedSignedUrl(key, url) {
    if (!key || !url) return;
    if (signedUrlCache.size >= MAX_SIGNED_URL_CACHE_ENTRIES) {
        const oldestKey = signedUrlCache.keys().next().value;
        if (oldestKey) signedUrlCache.delete(oldestKey);
    }
    signedUrlCache.set(key, {
        url,
        expiresAt: Date.now() + SIGNED_URL_CACHE_TTL_MS,
    });
}

const MIME_TO_EXT = {
    'image/webp': 'webp',
    'image/jpeg': 'jpg',
    'image/png': 'png',
};

function getSupabaseStorageConfig() {
    const url = typeof process.env.SUPABASE_URL === 'string'
        ? process.env.SUPABASE_URL.trim().replace(/\/+$/, '')
        : '';
    const key = typeof process.env.SUPABASE_SECRET_KEY === 'string'
        ? process.env.SUPABASE_SECRET_KEY.trim()
        : '';
    return { url, key };
}

/**
 * Verifica mediante magic bytes que el binario corresponde realmente a WebP, JPEG o PNG.
 */
export function validarImagenComprobante(buffer, mimeType) {
    if (!Buffer.isBuffer(buffer) || buffer.length < 16) {
        const error = new Error('El archivo de imagen está vacío o corrupto.');
        error.statusCode = 400;
        throw error;
    }

    if (buffer.length > MAX_BYTES_COMPROBANTE) {
        const error = new Error('La captura excede el máximo permitido de 750 KB.');
        error.statusCode = 413;
        throw error;
    }

    const mimeNormalizado = String(mimeType || '').split(';')[0].trim().toLowerCase();
    const ext = MIME_TO_EXT[mimeNormalizado];
    if (!ext) {
        const error = new Error('Formato de captura no soportado. Usa PNG, JPG o WebP.');
        error.statusCode = 400;
        throw error;
    }

    const esWebp = buffer.slice(0, 4).toString('ascii') === 'RIFF'
        && buffer.slice(8, 12).toString('ascii') === 'WEBP';
    const esJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const esPng = buffer[0] === 0x89
        && buffer[1] === 0x50
        && buffer[2] === 0x4e
        && buffer[3] === 0x47
        && buffer[4] === 0x0d
        && buffer[5] === 0x0a
        && buffer[6] === 0x1a
        && buffer[7] === 0x0a;

    const firmaValida =
        (mimeNormalizado === 'image/webp' && esWebp)
        || (mimeNormalizado === 'image/jpeg' && esJpeg)
        || (mimeNormalizado === 'image/png' && esPng);

    if (!firmaValida) {
        const error = new Error('El contenido del archivo no coincide con una imagen válida.');
        error.statusCode = 400;
        throw error;
    }

    return { mimeType: mimeNormalizado, ext };
}

/**
 * Sube una captura comprimida al bucket privado `comprobantes-pago` de Supabase Storage.
 * Devuelve la ruta interna persistible (`comprobantes-pago/...`).
 */
export async function subirComprobanteStorage({ idPedido, buffer, mimeType }) {
    const { mimeType: mimeValidado, ext } = validarImagenComprobante(buffer, mimeType);
    const { url, key } = getSupabaseStorageConfig();

    if (!url || !key) {
        const error = new Error('El almacenamiento de comprobantes no está configurado en el servidor.');
        error.statusCode = 500;
        throw error;
    }

    const objectPath = `pedido-${idPedido}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const uploadRes = await fetch(`${url}/storage/v1/object/${BUCKET_COMPROBANTES}/${objectPath}`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${key}`,
            apikey: key,
            'Content-Type': mimeValidado,
            'x-upsert': 'true',
        },
        body: buffer,
    });

    if (!uploadRes.ok) {
        const detail = await uploadRes.text().catch(() => '');
        const error = new Error(`No se pudo guardar la captura del comprobante.${detail ? '' : ''}`);
        error.statusCode = 502;
        throw error;
    }

    return `${BUCKET_COMPROBANTES}/${objectPath}`;
}

/**
 * Resuelve una ruta privada `comprobantes-pago/...` a una URL firmada temporal (1 hora).
 * Si la URL ya es externa (https://...), la conserva sin cambios.
 */
export async function resolverUrlComprobante(voucherUrl) {
    if (!voucherUrl || typeof voucherUrl !== 'string') {
        return null;
    }

    const trimmed = voucherUrl.trim();
    if (!trimmed) return null;
    if (/^https?:\/\//i.test(trimmed)) return trimmed;

    const prefix = `${BUCKET_COMPROBANTES}/`;
    if (!trimmed.startsWith(prefix)) return trimmed;

    const cached = getCachedSignedUrl(trimmed);
    if (cached) return cached;

    const objectPath = trimmed.slice(prefix.length);
    const { url, key } = getSupabaseStorageConfig();
    if (!url || !key || !objectPath) return null;

    try {
        const res = await fetch(`${url}/storage/v1/object/sign/${BUCKET_COMPROBANTES}/${objectPath}`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${key}`,
                apikey: key,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ expiresIn: 3600 }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        const signed = data?.signedURL;
        if (!signed) return null;
        const fullSignedUrl = signed.startsWith('http') ? signed : `${url}/storage/v1${signed}`;
        setCachedSignedUrl(trimmed, fullSignedUrl);
        return fullSignedUrl;
    } catch {
        return null;
    }
}

/**
 * Hidrata `voucherUrl` firmada en arreglos de pedidos formateados sin fallar ante errores puntuales.
 */
export async function resolverUrlsComprobantesEnPedidos(pedidos) {
    if (!Array.isArray(pedidos) || pedidos.length === 0) return pedidos;
    return Promise.all(
        pedidos.map(async (p) => {
            if (!p?.voucherUrl) return p;
            const resolved = await resolverUrlComprobante(p.voucherUrl);
            return { ...p, voucherUrl: resolved };
        })
    );
}
