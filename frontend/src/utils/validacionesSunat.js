/**
 * Utilidades de validación tributaria oficial para SUNAT (Perú).
 */

/**
 * Valida un número de RUC según el algoritmo oficial de Módulo 11 de la SUNAT.
 * 
 * Reglas de negocio y cálculo:
 * 1. Longitud exacta: 11 caracteres numéricos.
 * 2. Prefijos permitidos: 
 *    - 10: Persona natural con negocio
 *    - 15: Persona natural con negocio (números especiales)
 *    - 17: Persona natural sin negocio / diplomático
 *    - 20: Persona jurídica (S.A.C., S.R.L., S.A., etc.)
 * 3. Factores de ponderación de los primeros 10 dígitos:
 *    [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]
 * 4. Suma producto = suma(digito[i] * factor[i]) para i = 0..9.
 * 5. Residuo = 11 - (suma % 11).
 *    Si residuo === 10 -> digitoVerificador = 0.
 *    Si residuo === 11 -> digitoVerificador = 1.
 *    En caso contrario -> digitoVerificador = residuo.
 * 6. Válido si digitoVerificador coincide con digito[10].
 * 
 * @param {string} ruc - Cadena con el número de RUC
 * @returns {boolean} - true si el RUC es válido conforme a SUNAT, false en caso contrario
 */
export function validarRucSunat(ruc) {
    if (typeof ruc !== 'string') return false;
    const rucLimpio = ruc.trim();

    // 11 dígitos con prefijo 10, 15, 17 o 20
    if (!/^(10|15|17|20)\d{9}$/.test(rucLimpio)) {
        return false;
    }

    const factores = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
    let suma = 0;
    for (let i = 0; i < 10; i++) {
        suma += parseInt(rucLimpio[i], 10) * factores[i];
    }

    const resto = suma % 11;
    let digitoCalculado = 11 - resto;
    if (digitoCalculado === 10) {
        digitoCalculado = 0;
    } else if (digitoCalculado === 11) {
        digitoCalculado = 1;
    }

    return digitoCalculado === parseInt(rucLimpio[10], 10);
}

/**
 * Valida un número de DNI peruano (8 dígitos numéricos).
 * 
 * @param {string} dni - Cadena con el número de DNI
 * @returns {boolean}
 */
export function validarDni(dni) {
    if (typeof dni !== 'string') return false;
    const dniLimpio = dni.trim();
    return /^\d{8}$/.test(dniLimpio);
}

/**
 * Valida un documento de identidad comercial (RUC o DNI).
 * 
 * @param {string} doc - Cadena con el documento
 * @returns {{ valido: boolean, tipo?: 'RUC'|'DNI', error?: string }}
 */
export function validarDocumentoIdentidad(doc) {
    if (typeof doc !== 'string') {
        return { valido: false, error: 'Número de documento inválido' };
    }
    const limpio = doc.trim();
    if (limpio.length === 11) {
        if (!validarRucSunat(limpio)) {
            return {
                valido: false,
                tipo: 'RUC',
                error: 'El RUC ingresado no supera la validación algorítmica de SUNAT (Módulo 11).'
            };
        }
        return { valido: true, tipo: 'RUC' };
    }

    if (limpio.length === 8) {
        if (!validarDni(limpio)) {
            return {
                valido: false,
                tipo: 'DNI',
                error: 'El DNI debe contener exactamente 8 dígitos numéricos.'
            };
        }
        return { valido: true, tipo: 'DNI' };
    }

    return {
        valido: false,
        error: 'El documento debe tener 11 dígitos (RUC con Módulo 11) u 8 dígitos (DNI).'
    };
}
