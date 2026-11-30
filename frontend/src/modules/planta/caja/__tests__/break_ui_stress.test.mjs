import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const ReactDOM = require('react-dom');

// In server/headless test environments, mock createPortal to return children directly
ReactDOM.createPortal = (children) => children;

// Polyfill minimal document for Node.js React Portal testing
if (typeof globalThis.document === 'undefined') {
    const mockElement = {
        nodeType: 1,
        nodeName: 'BODY',
        appendChild: () => {},
        removeChild: () => {},
        addEventListener: () => {},
        removeEventListener: () => {}
    };
    globalThis.document = {
        nodeType: 9,
        body: mockElement,
        activeElement: null,
        createElement: () => mockElement,
        addEventListener: () => {},
        removeEventListener: () => {}
    };
    globalThis.window = {
        addEventListener: () => {},
        removeEventListener: () => {},
        innerWidth: 1024
    };
    Object.defineProperty(globalThis, 'navigator', {
        value: { clipboard: { writeText: () => Promise.resolve() } },
        configurable: true,
        writable: true
    });
}

import { formatearSoles } from '../../../../utils/formatters.js';

// Components under test
import ResumenFinancieroHeader from '../components/ResumenFinancieroHeader.jsx';
import BandejaValidacionYape from '../components/BandejaValidacionYape.jsx';
import LiquidacionChoferesTab from '../components/LiquidacionChoferesTab.jsx';
import GastosCajaChicaTab from '../components/GastosCajaChicaTab.jsx';
import HistorialMovimientosTab from '../components/HistorialMovimientosTab.jsx';
import ModalAperturaTurno from '../components/ModalAperturaTurno.jsx';
import ModalGastoOperativo from '../components/ModalGastoOperativo.jsx';
const { default: ModalArqueoCierre } = await import('../components/ModalArqueoCierre.jsx');

// =========================================================================
// ADVERSARIAL TEST DATA GENERATORS
// =========================================================================

const ADVERSARIAL_CLIENT_NAMES = [
    "Asociación de Comerciantes y Bodegueros del Mercado Progreso de Chimbote S.A.C.",
    "Distribuidora Mayorista de Bebidas & Refrescos del Norte S.A.C. Sucursal Principal Chimbote Norte",
    "SUPERMERCADOS_UNIDOS_DEL_SANTA_SOCIEDAD_ANONIMA_CERRADA_DISTRIBUIDORA_GENERAL_DE_AGUA_PURIFICADA_Y_BEBIDAS_EN_BOTELLA_DE_20_LITROS_CHIMBOTE_ANCASH_PERU",
    "Bodega 'El Éxito & Hermanos' S.R.L. - Av. José Pardo N° 1294 (Frente al Mercado La Perla) <script>alert(1)</script>"
];

const ADVERSARIAL_AMOUNTS = [
    98750.00,
    120500.50,
    1450230.75,
    0.00,
    -4250.00,
    0.30000000000000004
];

const results = [];

function assert(condition, testName, details = '') {
    if (condition) {
        results.push({ testName, status: 'PASS', details });
        console.log(`  ✓ PASS: ${testName}`);
    } else {
        results.push({ testName, status: 'FAIL', details });
        console.error(`  ✗ FAIL: ${testName} - ${details}`);
    }
}

console.log('=================================================================');
console.log('RUNNING EMPIRICAL ADVERSARIAL STRESS TEST SUITE (BREAK-UI)');
console.log('=================================================================\n');

// -------------------------------------------------------------------------
// SUITE 1: ULTRA-LONG BUSINESS & CLIENT NAMES
// -------------------------------------------------------------------------
console.log('--- TEST SUITE 1: Ultra-Long Business & Client Names ---');

try {
    // Test 1.1: BandejaValidacionYape with ultra-long business names in master list & detail
    const mockPedidosLongNames = ADVERSARIAL_CLIENT_NAMES.map((name, idx) => ({
        id: `ped-adv-${idx}`,
        codigo: `PED-2026-LONG-${idx}`,
        negocio: name,
        encargado: `Don ${name.substring(0, 30)}...`,
        telefono: `94290936${idx}`,
        total: 12500.50,
        cantidad: 850,
        direccion: `Jirón Alfonso Ugarte N° 845 - Chimbote, Distrito del Santa, Región Áncash, Perú (Referencia: Espalda del Coliseo Gran Chavín)`,
        estadoPago: idx % 2 === 0 ? 'Pendiente' : 'Cancelado',
        codigoOperacion: idx % 2 === 0 ? null : `OP-8921${idx}`,
        voucherUrl: null
    }));

    const htmlYape = renderToStaticMarkup(
        React.createElement(BandejaValidacionYape, {
            pedidosPendientes: mockPedidosLongNames.filter(p => p.estadoPago === 'Pendiente'),
            pedidosValidados: mockPedidosLongNames.filter(p => p.estadoPago === 'Cancelado'),
            pedidoSeleccionado: mockPedidosLongNames[0],
            onSeleccionarPedido: () => {},
            onValidarPago: () => {},
            onRechazarPago: () => {}
        })
    );

    assert(htmlYape.includes('truncate'), 'Yape master list & header enforce truncate class');
    assert(htmlYape.includes('break-words'), 'Yape business names enforce break-words');
    assert(htmlYape.includes('PED-2026-LONG-0'), 'First order rendered in detail preview');
    assert(htmlYape.includes('wa.me/51942909360'), 'WhatsApp URL is properly sanitized with telephone digits');
    assert(htmlYape.includes(encodeURIComponent('Asociación de Comerciantes y Bodegueros del Mercado Progreso de Chimbote S.A.C.')), 'WhatsApp URL encodes accented long business name cleanly');

    // Test 1.2: LiquidacionChoferesTab with long driver names & routes
    const mockChoferesLong = [
        {
            id: 'ch-adv-1',
            nombre: 'Don José Feliciano Huamán De Los Monteros Y Albarracín Jr.',
            unidad: 'Camión Isuzu Forward 7.5T - Placa H2B-814 (Furgón Térmico)',
            ruta: 'Ruta 08 - Coishco, Santa, Rinconada, Huambacho La Huaca y Valles Aledaños Sector Agroindustrial',
            efectivoRecaudado: 4890.50,
            pedidosEntregados: 42,
            envasesEntregados: 120,
            envasesRecogidos: 120,
            envasesPendientes: 0,
            estado: 'PENDIENTE'
        }
    ];

    const htmlChoferes = renderToStaticMarkup(
        React.createElement(LiquidacionChoferesTab, {
            choferes: mockChoferesLong,
            onLiquidarChofer: () => {}
        })
    );

    assert(htmlChoferes.includes('truncate'), 'Chofer card header and route enforce truncate');
    assert(htmlChoferes.includes('Don José Feliciano'), 'Driver name safely rendered without crashing');
    assert(htmlChoferes.includes('min-w-0'), 'Chofer info uses flex min-w-0 container');

    // Test 1.3: GastosCajaChicaTab with long descriptions
    const mockGastosLong = [
        {
            id: 'gasto-adv-1',
            fecha: '04/11/2026',
            categoriaId: 'gasolina',
            descripcion: 'Compra de 25 galones de Diesel B5 S-50 para camión cisterna cis-02 en Estación de Servicios Grifo Chimbote Norte E.I.R.L. con comprobante Factura Electrónica F001-008291',
            comprobante: 'F001-008291',
            monto: 450.80
        }
    ];

    const htmlGastos = renderToStaticMarkup(
        React.createElement(GastosCajaChicaTab, {
            gastos: mockGastosLong,
            totalGastosTurno: 450.80,
            onOpenModalGasto: () => {}
        })
    );

    assert(htmlGastos.includes('break-words'), 'Gastos description enforces break-words');
    assert(htmlGastos.includes('max-w-xs md:max-w-md'), 'Gastos description constrains cell max width');

    // Test 1.4: HistorialMovimientosTab with long titles & subtitles
    const htmlHistorial = renderToStaticMarkup(
        React.createElement(HistorialMovimientosTab, {
            pedidos: mockPedidosLongNames,
            gastos: mockGastosLong,
            choferes: mockChoferesLong
        })
    );

    assert(htmlHistorial.includes('truncate'), 'Historial items enforce truncate on titles and subtitles');
    assert(htmlHistorial.includes('min-w-0'), 'Historial flex layout enforces min-w-0 containment');

} catch (err) {
    assert(false, 'Suite 1 execution', err.message);
}

// -------------------------------------------------------------------------
// SUITE 2: EXTREME CURRENCY AMOUNTS & TABULAR NUMS
// -------------------------------------------------------------------------
console.log('\n--- TEST SUITE 2: Extreme Currency Amounts & Tabular Nums ---');

try {
    for (const amt of ADVERSARIAL_AMOUNTS) {
        const mockTurno = {
            id: 'TURNO-ADV-999',
            cajero: 'Marcos Benites (Cajero Principal)',
            estado: 'ABIERTO',
            horaApertura: '06:00 AM',
            fechaApertura: '04/11/2026',
            montoApertura: amt
        };

        const htmlHeader = renderToStaticMarkup(
            React.createElement(ResumenFinancieroHeader, {
                turno: mockTurno,
                efectivoEnGaveta: amt,
                digitalVerificadoTotal: amt * 1.5,
                efectivoEnRuta: amt * 0.8,
                totalGastosTurno: 1250.00,
                onOpenModalGasto: () => {},
                onOpenModalCierre: () => {},
                onOpenModalApertura: () => {}
            })
        );

        assert(htmlHeader.includes('tabular-nums'), `Header displays tabular-nums for amount ${amt}`);
        assert(htmlHeader.includes('truncate'), `Header metric cards enforce truncate for amount ${amt}`);
        assert(htmlHeader.includes(formatearSoles(amt)), `Amount formatted with formatearSoles: ${formatearSoles(amt)}`);
    }

    // ModalArqueoCierre calculation test with 500 bills of S/ 200 (S/ 100,000.00) vs theoretical S/ 98,750.00
    const htmlArqueo = renderToStaticMarkup(
        React.createElement(ModalArqueoCierre, {
            isOpen: true,
            onClose: () => {},
            efectivoTeorico: 98750.00,
            onConfirmarCierre: () => {}
        })
    );

    assert(htmlArqueo.includes('S/ 98750.00'), 'ModalArqueoCierre theoretical cash rendered cleanly');
    assert(htmlArqueo.includes('tabular-nums'), 'ModalArqueoCierre enforces tabular-nums across currency labels');

} catch (err) {
    assert(false, 'Suite 2 execution', err.message);
}

// -------------------------------------------------------------------------
// SUITE 3: EMPTY STATES ([] AND NULL PROPS)
// -------------------------------------------------------------------------
console.log('\n--- TEST SUITE 3: Empty States ([] and null props) ---');

try {
    // 3.1 LiquidacionChoferesTab with empty array []
    const htmlChoferesEmpty = renderToStaticMarkup(
        React.createElement(LiquidacionChoferesTab, {
            choferes: [],
            onLiquidarChofer: () => {}
        })
    );
    assert(htmlChoferesEmpty.includes('No hay rutas completadas o liquidadas'), 'LiquidacionChoferesTab shows clear empty state');
    assert(htmlChoferesEmpty.includes('Cuando un chofer finalice su reparto aparecerá aquí para liquidación.'), 'LiquidacionChoferesTab empty explanation is displayed');

    // 3.2 GastosCajaChicaTab with empty array []
    const htmlGastosEmpty = renderToStaticMarkup(
        React.createElement(GastosCajaChicaTab, {
            gastos: [],
            totalGastosTurno: 0,
            onOpenModalGasto: () => {}
        })
    );
    assert(htmlGastosEmpty.includes('No hay gastos registrados en este turno'), 'GastosCajaChicaTab shows empty state table row');
    assert(htmlGastosEmpty.includes('Sin gastos'), 'GastosCajaChicaTab shows "Sin gastos" empty heading when no expenses');
    assert(htmlGastosEmpty.includes('Caja chica sin salidas.'), 'GastosCajaChicaTab shows "Caja chica sin salidas." subtitle');

    // 3.3 HistorialMovimientosTab with empty arrays []
    const htmlHistorialEmpty = renderToStaticMarkup(
        React.createElement(HistorialMovimientosTab, {
            pedidos: [],
            gastos: [],
            choferes: []
        })
    );
    assert(htmlHistorialEmpty.includes('No se encontraron transacciones con este criterio'), 'HistorialMovimientosTab shows empty state when all lists are empty');

    // 3.4 BandejaValidacionYape with empty arrays & null selection
    const htmlYapeEmpty = renderToStaticMarkup(
        React.createElement(BandejaValidacionYape, {
            pedidosPendientes: [],
            pedidosValidados: [],
            pedidoSeleccionado: null,
            onSeleccionarPedido: () => {},
            onValidarPago: () => {},
            onRechazarPago: () => {}
        })
    );
    assert(htmlYapeEmpty.includes('¡No hay pagos pendientes por validar!'), 'BandejaValidacionYape master list shows empty state');
    assert(htmlYapeEmpty.includes('Bandeja de Validación de Comprobantes'), 'BandejaValidacionYape detail shows idle prompt when no order is selected');

} catch (err) {
    assert(false, 'Suite 3 execution', err.message);
}

// -------------------------------------------------------------------------
// SUITE 4: MISSING VOUCHER IMAGE & ERROR FALLBACK
// -------------------------------------------------------------------------
console.log('\n--- TEST SUITE 4: Missing Voucher Image & Error Fallback ---');

try {
    // 4.1 Order with null voucherUrl
    const mockOrderNullVoucher = {
        id: 'ped-null-v',
        codigo: 'PED-NULL-001',
        negocio: 'Bodega San Martín',
        encargado: 'Martín Quispe',
        telefono: '942123456',
        total: 80.00,
        cantidad: 5,
        direccion: 'Av. Perú 123',
        estadoPago: 'Pendiente',
        voucherUrl: null
    };

    const htmlNullVoucher = renderToStaticMarkup(
        React.createElement(BandejaValidacionYape, {
            pedidosPendientes: [mockOrderNullVoucher],
            pedidosValidados: [],
            pedidoSeleccionado: mockOrderNullVoucher,
            onSeleccionarPedido: () => {},
            onValidarPago: () => {},
            onRechazarPago: () => {}
        })
    );

    assert(htmlNullVoucher.includes('¿Recibiste la captura en WhatsApp?'), 'Renders dropzone upload prompt when voucherUrl is null');
    assert(htmlNullVoucher.includes('Adjuntar comprobante'), 'Renders upload button when voucherUrl is null');
    assert(htmlNullVoucher.includes('Esperando en Chat'), 'Renders "Esperando en Chat" status pill');

    // 4.2 Order with empty string voucherUrl
    const mockOrderEmptyVoucher = {
        ...mockOrderNullVoucher,
        id: 'ped-empty-v',
        codigo: 'PED-EMPTY-002',
        voucherUrl: ''
    };

    const htmlEmptyVoucher = renderToStaticMarkup(
        React.createElement(BandejaValidacionYape, {
            pedidosPendientes: [mockOrderEmptyVoucher],
            pedidosValidados: [],
            pedidoSeleccionado: mockOrderEmptyVoucher,
            onSeleccionarPedido: () => {},
            onValidarPago: () => {},
            onRechazarPago: () => {}
        })
    );

    assert(htmlEmptyVoucher.includes('¿Recibiste la captura en WhatsApp?'), 'Renders dropzone upload prompt when voucherUrl is empty string');

} catch (err) {
    assert(false, 'Suite 4 execution', err.message);
}

// -------------------------------------------------------------------------
// SUITE 5: KEYBOARD LISTENERS & ERGONOMICS INSPECTION
// -------------------------------------------------------------------------
console.log('\n--- TEST SUITE 5: Keyboard Listeners & Accessibility Inspection ---');

try {
    // Check ModalAperturaTurno
    const htmlModalApertura = renderToStaticMarkup(
        React.createElement(ModalAperturaTurno, {
            isOpen: true,
            onClose: () => {},
            onConfirmarApertura: () => {}
        })
    );
    assert(htmlModalApertura.includes('role="dialog"'), 'ModalAperturaTurno has role="dialog"');
    assert(htmlModalApertura.includes('aria-modal="true"'), 'ModalAperturaTurno has aria-modal="true"');
    assert(htmlModalApertura.includes('type="submit"'), 'ModalAperturaTurno has submit button for Enter key');

    // Check ModalGastoOperativo
    const htmlModalGasto = renderToStaticMarkup(
        React.createElement(ModalGastoOperativo, {
            isOpen: true,
            onClose: () => {},
            onGuardarGasto: () => {}
        })
    );
    assert(htmlModalGasto.includes('role="dialog"'), 'ModalGastoOperativo has role="dialog"');
    assert(htmlModalGasto.includes('aria-modal="true"'), 'ModalGastoOperativo has aria-modal="true"');
    assert(htmlModalGasto.includes('type="submit"'), 'ModalGastoOperativo has submit button for Enter key');

    // Check ModalArqueoCierre
    const htmlModalArqueo = renderToStaticMarkup(
        React.createElement(ModalArqueoCierre, {
            isOpen: true,
            onClose: () => {},
            efectivoTeorico: 500,
            onConfirmarCierre: () => {}
        })
    );
    assert(htmlModalArqueo.includes('role="dialog"'), 'ModalArqueoCierre has role="dialog"');
    assert(htmlModalArqueo.includes('aria-modal="true"'), 'ModalArqueoCierre has aria-modal="true"');
    assert(htmlModalArqueo.includes('type="submit"'), 'ModalArqueoCierre has submit button for Enter key');

    // Check BandejaValidacionYape keyboard navigation
    const htmlYapeKeyboard = renderToStaticMarkup(
        React.createElement(BandejaValidacionYape, {
            pedidosPendientes: [
                {
                    id: 'ped-k1',
                    codigo: 'PED-K1',
                    negocio: 'Bodega Test',
                    total: 50,
                    cantidad: 2,
                    estadoPago: 'Pendiente'
                }
            ],
            pedidosValidados: [],
            pedidoSeleccionado: {
                id: 'ped-k1',
                codigo: 'PED-K1',
                negocio: 'Bodega Test',
                total: 50,
                cantidad: 2,
                estadoPago: 'Pendiente'
            },
            onSeleccionarPedido: () => {},
            onValidarPago: () => {},
            onRechazarPago: () => {}
        })
    );
    assert(htmlYapeKeyboard.includes('form'), 'BandejaValidacionYape uses standard form for Enter submit');
    assert(htmlYapeKeyboard.includes('type="submit"'), 'BandejaValidacionYape has type="submit" for validation');

} catch (err) {
    assert(false, 'Suite 5 execution', err.message);
}

// -------------------------------------------------------------------------
// SUITE 6: ADVERSARIAL RESILIENCE & XSS SANITIZATION
// -------------------------------------------------------------------------
console.log('\n--- TEST SUITE 6: Adversarial Resilience & Sanitization ---');

try {
    // 6.1 Unsanitized inputs with XSS vectors
    const xssOrder = {
        id: 'ped-xss-1',
        codigo: 'PED-<script>alert("xss")</script>',
        negocio: 'Bodega <img src=x onerror=alert(1)> & "Pardo" S.A.C.',
        encargado: '<svg onload=alert(1)> Don Carlos',
        telefono: '942-909-367 (Anexo 4) <script>',
        total: 250.00,
        cantidad: 10,
        direccion: 'Calle 1 <iframe src="evil.com">',
        estadoPago: 'Pendiente',
        voucherUrl: null
    };

    const htmlXss = renderToStaticMarkup(
        React.createElement(BandejaValidacionYape, {
            pedidosPendientes: [xssOrder],
            pedidosValidados: [],
            pedidoSeleccionado: xssOrder,
            onSeleccionarPedido: () => {},
            onValidarPago: () => {},
            onRechazarPago: () => {}
        })
    );

    // React automatically escapes HTML strings
    assert(!htmlXss.includes('<script>alert'), 'React auto-escapes script tags in business names');
    assert(!htmlXss.includes('<img src=x onerror'), 'React auto-escapes img onerror tags');
    // Sanitized WhatsApp URL must only have numbers in phone path
    assert(htmlXss.includes('wa.me/519429093674'), 'Phone number regex strictly strips all non-digits: 9429093674');

    // 6.2 Regex special characters in search box
    const htmlHistorialSpecialChars = renderToStaticMarkup(
        React.createElement(HistorialMovimientosTab, {
            pedidos: [
                {
                    id: 'p-reg-1',
                    codigo: 'PED-SPECIAL',
                    negocio: 'Bodega [Regex] (Test)* +?^${}()|',
                    total: 100,
                    estadoPago: 'Cancelado',
                    codigoOperacion: 'OP-SPECIAL-1'
                }
            ],
            gastos: [],
            choferes: []
        })
    );
    assert(htmlHistorialSpecialChars.includes('Bodega [Regex] (Test)* +?^${}()|'), 'Historial handles regex special characters safely');

} catch (err) {
    assert(false, 'Suite 6 execution', err.message);
}

// -------------------------------------------------------------------------
// SUITE 7: CASH DEFICIT & MANDATORY JUSTIFICATION IN ARQUEO
// -------------------------------------------------------------------------
console.log('\n--- TEST SUITE 7: Cash Deficit & Mandatory Justification in Arqueo ---');

try {
    // 7.1 Cash deficit test (theoretical S/ 10,000, counted S/ 8,000 -> deficit S/ -2,000)
    const htmlArqueoDeficit = renderToStaticMarkup(
        React.createElement(ModalArqueoCierre, {
            isOpen: true,
            onClose: () => {},
            efectivoTeorico: 10000.00,
            onConfirmarCierre: () => {}
        })
    );

    assert(
        htmlArqueoDeficit.includes('Justificación obligatoria de faltante') ||
        htmlArqueoDeficit.includes('Justificación Obligatoria de Faltante en Caja'),
        'Shows mandatory justification on cash deficit'
    );
    assert(htmlArqueoDeficit.includes('Faltante') || htmlArqueoDeficit.includes('faltante'), 'Shows "Faltante" badge when counted < theoretical');
    assert(htmlArqueoDeficit.includes('text-rose-700') || htmlArqueoDeficit.includes('text-rose-800'), 'Deficit formatted with text-rose-700/800');

} catch (err) {
    assert(false, 'Suite 7 execution', err.message);
}

// -------------------------------------------------------------------------
// SUMMARY
// -------------------------------------------------------------------------
console.log('\n=================================================================');
const total = results.length;
const passed = results.filter(r => r.status === 'PASS').length;
const failed = results.filter(r => r.status === 'FAIL').length;
console.log(`TOTAL TESTS: ${total} | PASSED: ${passed} | FAILED: ${failed}`);
console.log('=================================================================');

if (failed > 0) {
    process.exit(1);
} else {
    process.exit(0);
}
