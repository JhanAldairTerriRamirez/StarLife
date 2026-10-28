// Utilidad de validación estricta y sugerencia de correos electrónicos para StarLife Frontend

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

/**
 * Valida si un correo electrónico es legítimo, sin errores tipográficos evidentes ni servicios temporales.
 * @param {string} email
 * @returns {{ isValid: boolean, error?: string, suggestion?: string, cleanEmail?: string }}
 */
export function validarCorreoFrontend(email) {
    if (!email || typeof email !== 'string') {
        return { isValid: false, error: 'Ingresa tu correo electrónico' };
    }

    const clean = email.toLowerCase().trim();

    if (clean.length < 6) {
        return { isValid: false, error: 'El correo debe tener al menos 6 caracteres' };
    }

    const partes = clean.split('@');
    if (partes.length !== 2) {
        return { isValid: false, error: 'El correo debe contener un único @' };
    }

    const [usuario, dominio] = partes;

    if (!usuario || usuario.length > 64) {
        return { isValid: false, error: 'Nombre de correo inválido antes del @' };
    }

    if (usuario.startsWith('.') || usuario.endsWith('.') || usuario.includes('..')) {
        return { isValid: false, error: 'El correo no puede tener puntos seguidos (..) ni al inicio/final' };
    }

    const usuarioRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
    if (!usuarioRegex.test(usuario)) {
        return { isValid: false, error: 'El correo contiene caracteres no permitidos' };
    }

    if (!dominio || dominio.length < 3) {
        return { isValid: false, error: 'Dominio de correo incompleto' };
    }

    if (dominio.startsWith('.') || dominio.endsWith('.') || dominio.includes('..')) {
        return { isValid: false, error: 'Dominio de correo inválido' };
    }

    const partesDominio = dominio.split('.');
    if (partesDominio.length < 2) {
        return { isValid: false, error: 'Falta la extensión del correo (ej. .com, .pe)' };
    }

    const tld = partesDominio[partesDominio.length - 1];
    if (!/^[a-zA-Z]{2,10}$/.test(tld)) {
        return { isValid: false, error: `La extensión .${tld} no es válida` };
    }

    if (TLD_TYPOS[tld]) {
        const sugeridoTld = TLD_TYPOS[tld];
        const partesSugeridas = [...partesDominio];
        partesSugeridas[partesSugeridas.length - 1] = sugeridoTld;
        const dominioSugerido = partesSugeridas.join('.');
        return {
            isValid: false,
            error: `Termina en ".${tld}". ¿Quisiste decir "${usuario}@${dominioSugerido}"?`,
            suggestion: `${usuario}@${dominioSugerido}`
        };
    }

    if (DOMAIN_TYPOS[dominio]) {
        const dominioCorrecto = DOMAIN_TYPOS[dominio];
        return {
            isValid: false,
            error: `¿Quisiste escribir "${usuario}@${dominioCorrecto}"?`,
            suggestion: `${usuario}@${dominioCorrecto}`
        };
    }

    if (DOMINIOS_DESECHABLES.has(dominio)) {
        return {
            isValid: false,
            error: 'No se permiten correos temporales. Por favor usa un correo real.'
        };
    }

    return { isValid: true, cleanEmail: clean };
}

