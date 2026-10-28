import { promises as dns } from 'node:dns';

// Lista de dominios de correos temporales / desechables conocidos
const DOMINIOS_DESECHABLES = new Set([
    'yopmail.com', 'yopmail.fr', 'yopmail.net',
    'mailinator.com', 'mailinator2.com', 'suremail.info',
    'tempmail.com', 'temp-mail.org', 'tempmail.net', 'tempmailaddress.com',
    '10minutemail.com', '10minutemail.net', '10minmail.com',
    'guerrillamail.com', 'guerrillamailblock.com', 'sharklasers.com', 'grr.la', 'guerrillamail.biz',
    'throwawaymail.com', 'dispostable.com', 'getnada.com', 'nada.ltd',
    'trashmail.com', 'trashmail.net', 'trashmail.me',
    'mohmal.com', 'burnermail.io', 'crazymailing.com',
    'fakemailgenerator.com', 'emailondeck.com', 'inboxkitten.com',
    'dropmail.me', 'generator.email', 'mytemp.email', 'tempail.com',
    'clipmail.eu', 'armyspy.com', 'cuvox.de', 'dayrep.com', 'fleckens.hu',
    'gustr.com', 'jourrapide.com', 'rhyta.com', 'superrito.com', 'teleworm.us'
]);

// Errores tipográficos comunes en TLDs
const TLD_TYPOS = {
    'comm': 'com',
    'con': 'com',
    'coom': 'com',
    'cpm': 'com',
    'col': 'com',
    'cmo': 'com',
    'ocm': 'com',
    'vom': 'com',
    'ccom': 'com',
    'xom': 'com',
    'neet': 'net',
    'neto': 'net',
    'nrt': 'net',
    'orgg': 'org',
    'ogr': 'org',
    'og': 'org',
    'pee': 'pe',
    'p': 'pe'
};

// Errores tipográficos comunes en dominios populares
const DOMAIN_TYPOS = {
    'gmail.comm': 'gmail.com',
    'gmail.con': 'gmail.com',
    'gmail.co': 'gmail.com',
    'gmail.cm': 'gmail.com',
    'gmaill.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'gamil.com': 'gmail.com',
    'gmial.com': 'gmail.com',
    'gmal.com': 'gmail.com',
    'gmaild.com': 'gmail.com',
    'gmaik.com': 'gmail.com',
    'gmaio.com': 'gmail.com',
    'gmaol.com': 'gmail.com',
    'gmeil.com': 'gmail.com',

    'hotmail.comm': 'hotmail.com',
    'hotmail.con': 'hotmail.com',
    'hotmail.co': 'hotmail.com',
    'hotmial.com': 'hotmail.com',
    'hotmai.com': 'hotmail.com',
    'hotmaill.com': 'hotmail.com',
    'hotmal.com': 'hotmail.com',
    'hotmil.com': 'hotmail.com',

    'outlook.comm': 'outlook.com',
    'outlook.con': 'outlook.com',
    'outlook.co': 'outlook.com',
    'outlok.com': 'outlook.com',
    'outllok.com': 'outlook.com',
    'outluk.com': 'outlook.com',
    'outlock.com': 'outlook.com',

    'yahoo.comm': 'yahoo.com',
    'yahoo.con': 'yahoo.com',
    'yahoo.co': 'yahoo.com',
    'yaho.com': 'yahoo.com',
    'yahool.com': 'yahoo.com',

    'icloud.comm': 'icloud.com',
    'icloud.con': 'icloud.com',
    'iclou.com': 'icloud.com'
};

// Dominios oficiales del sistema StarLife permitidos para desarrollo y producción
const DOMINIOS_INTERNOS_PERMITIDOS = new Set([
    'starlife.pe',
    'starlife.com'
]);

/**
 * Valida un correo electrónico con reglas de seguridad estrictas:
 * 1. Estructura sintáctica RFC
 * 2. TLD válido (sin .comm, .con, etc.)
 * 3. Detección de errores tipográficos en dominios populares
 * 4. Bloqueo de dominios de correos desechables / temporales
 * 5. Verificación de existencia real de registros MX en DNS
 * 
 * @param {string} email Correo a validar
 * @param {Object} [options]
 * @param {boolean} [options.checkDns=true] Si debe verificar registros MX vía DNS
 * @returns {Promise<{ isValid: boolean, error?: string, suggestion?: string, cleanEmail?: string }>}
 */
export async function validarCorreoReal(email, { checkDns = true } = {}) {
    if (!email || typeof email !== 'string') {
        return { isValid: false, error: 'Debe ingresar un correo electrónico' };
    }

    const clean = email.toLowerCase().trim();

    // 1. Longitud básica
    if (clean.length < 6 || clean.length > 254) {
        return { isValid: false, error: 'El correo electrónico debe tener entre 6 y 254 caracteres' };
    }

    // 2. Exactamente un '@'
    const partes = clean.split('@');
    if (partes.length !== 2) {
        return { isValid: false, error: 'El correo electrónico debe contener un único símbolo @' };
    }

    const [usuario, dominio] = partes;

    // 3. Validación de la parte local (usuario)
    if (!usuario || usuario.length === 0 || usuario.length > 64) {
        return { isValid: false, error: 'El nombre de usuario antes del @ es inválido o excede 64 caracteres' };
    }

    if (usuario.startsWith('.') || usuario.endsWith('.')) {
        return { isValid: false, error: 'El correo no puede comenzar ni terminar con un punto' };
    }

    if (usuario.includes('..')) {
        return { isValid: false, error: 'El correo no puede contener puntos consecutivos (..)' };
    }

    const usuarioRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
    if (!usuarioRegex.test(usuario)) {
        return { isValid: false, error: 'El nombre de usuario del correo contiene caracteres no permitidos' };
    }

    // 4. Validación del dominio
    if (!dominio || dominio.length < 3 || dominio.length > 255) {
        return { isValid: false, error: 'El dominio del correo electrónico es inválido' };
    }

    if (dominio.startsWith('.') || dominio.endsWith('.') || dominio.startsWith('-') || dominio.endsWith('-')) {
        return { isValid: false, error: 'El dominio no puede iniciar ni terminar con punto o guion' };
    }

    if (dominio.includes('..')) {
        return { isValid: false, error: 'El dominio no puede contener puntos consecutivos (..)' };
    }

    // 5. Extracción y verificación del TLD (extensión final: com, pe, etc.)
    const partesDominio = dominio.split('.');
    if (partesDominio.length < 2) {
        return { isValid: false, error: 'El correo debe incluir una extensión de dominio válida (ej. .com, .pe)' };
    }

    const tld = partesDominio[partesDominio.length - 1];
    if (!/^[a-zA-Z]{2,10}$/.test(tld)) {
        return { isValid: false, error: `La extensión .${tld} no es válida` };
    }

    // 6. Detectar TLDs erróneos típicos como .comm, .con, .coom
    if (TLD_TYPOS[tld]) {
        const sugeridoTld = TLD_TYPOS[tld];
        const partesSugeridas = [...partesDominio];
        partesSugeridas[partesSugeridas.length - 1] = sugeridoTld;
        const dominioSugerido = partesSugeridas.join('.');
        return {
            isValid: false,
            error: `El correo termina en ".${tld}". ¿Quisiste decir "${usuario}@${dominioSugerido}"?`,
            suggestion: `${usuario}@${dominioSugerido}`
        };
    }

    // 7. Detectar errores tipográficos en proveedores masivos (@gmai.com, @gmail.comm, etc.)
    if (DOMAIN_TYPOS[dominio]) {
        const dominioCorrecto = DOMAIN_TYPOS[dominio];
        return {
            isValid: false,
            error: `El dominio "@${dominio}" parece incorrecto. ¿Quisiste escribir "@${dominioCorrecto}"?`,
            suggestion: `${usuario}@${dominioCorrecto}`
        };
    }

    // 8. Bloquear correos temporales / desechables
    if (DOMINIOS_DESECHABLES.has(dominio)) {
        return {
            isValid: false,
            error: 'No se permiten correos electrónicos temporales o desechables. Por favor usa un correo real o corporativo.'
        };
    }

    // 9. Verificación de existencia real en DNS (registros MX o A)
    if (checkDns && !DOMINIOS_INTERNOS_PERMITIDOS.has(dominio)) {
        try {
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('DNS_TIMEOUT')), 2500)
            );

            // Intentar resolver registros MX
            const mxRecords = await Promise.race([
                dns.resolveMx(dominio),
                timeoutPromise
            ]);

            if (!mxRecords || mxRecords.length === 0) {
                // Si no hay MX, algunos dominios reciben correo directamente en su registro A
                const aRecords = await Promise.race([
                    dns.resolve4(dominio),
                    timeoutPromise
                ]);
                if (!aRecords || aRecords.length === 0) {
                    return {
                        isValid: false,
                        error: `El dominio "@${dominio}" no tiene servidores de correo configurados para recibir mensajes.`
                    };
                }
            }
        } catch (dnsErr) {
            if (dnsErr.code === 'ENOTFOUND' || dnsErr.code === 'NODATA' || dnsErr.code === 'NXDOMAIN') {
                return {
                    isValid: false,
                    error: `El dominio "@${dominio}" no existe en internet. Verifica que el correo esté escrito correctamente.`
                };
            }
            // Si hubo timeout o falla de red local, permitimos continuar si la sintaxis fue correcta
            console.warn(`[emailValidator] Advertencia de verificación DNS para ${dominio}:`, dnsErr.message || dnsErr.code);
        }
    }

    return { isValid: true, cleanEmail: clean };
}
