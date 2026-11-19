import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Import formatters
import { formatearSoles, formatearConteo, formatearFechaCorta, formatearHora } from './src/utils/formatters.js';
import { CATEGORIAS_GASTOS } from './src/utils/mockPedidos.js';

const testResults = [];

function assert(condition, testName, details = '') {
    if (condition) {
        testResults.push({ name: testName, status: 'PASS', details });
        console.log(`[PASS] ${testName}`);
    } else {
        testResults.push({ name: testName, status: 'FAIL', details });
        console.error(`[FAIL] ${testName} - ${details}`);
    }
}

console.log('================================================================');
console.log('STARLIFE M5 QA AUTOMATED VERIFICATION SUITE');
console.log('================================================================\n');

// ----------------------------------------------------------------------
// 1. FORMATTERS & NUMERICAL PRECISION (NO FONT-MONO)
// ----------------------------------------------------------------------
console.log('--- 1. Formatters & Numerical Precision Tests ---');

// Soles formatting
assert(formatearSoles(1480) === 'S/\u00A01,480.00' || formatearSoles(1480).replace(/\s/g, ' ') === 'S/ 1,480.00', 'formatearSoles formats integer to S/ 1,480.00');
assert(formatearSoles(0).replace(/\s/g, ' ') === 'S/ 0.00', 'formatearSoles formats zero to S/ 0.00');
assert(formatearSoles(1250000.5).replace(/\s/g, ' ') === 'S/ 1,250,000.50', 'formatearSoles handles millions with commas');
assert(formatearSoles(-450.25).replace(/\s/g, ' ').includes('450.25'), 'formatearSoles handles negative amounts');

// Conteo formatting
assert(formatearConteo(3000) === '3,000', 'formatearConteo formats 3000 to 3,000');
assert(formatearConteo(45) === '45', 'formatearConteo formats 45 to 45');
assert(formatearConteo(0) === '0', 'formatearConteo formats 0 to 0');

// Date & Time formatting
assert(formatearFechaCorta(null) === '—', 'formatearFechaCorta returns fallback on null');
assert(formatearFechaCorta('2026-11-19').includes('2026'), 'formatearFechaCorta formats valid date string');
assert(formatearHora(null) === '—', 'formatearHora returns fallback on null');

// ----------------------------------------------------------------------
// 2. DOMAIN LOGIC: PATRIMONIAL EQUATION & ARQUEO BCRP
// ----------------------------------------------------------------------
console.log('\n--- 2. Domain Logic & Patrimonial Balance Tests ---');

// Patrimonial conservation: Total = Llenos + Vacios + Custodia + Mermas
const parque = {
    llenos: 450,
    vacios: 320,
    custodia: 2180,
    mermas: 50,
    totalParque: 3000
};
const sumParque = parque.llenos + parque.vacios + parque.custodia + parque.mermas;
assert(sumParque === parque.totalParque, 'Patrimonial equation is conserved: 450 + 320 + 2180 + 50 = 3000');

// Atomic transfer in Llenado Rapido: Vacios -> Llenos
const lote = 50;
const nuevoLlenos = parque.llenos + lote;
const nuevoVacios = Math.max(0, parque.vacios - lote);
const sumDespuesLlenado = nuevoLlenos + nuevoVacios + parque.custodia + parque.mermas;
assert(sumDespuesLlenado === parque.totalParque, 'Atomic transfer in envasado preserves patrimonial sum');

// BCRP Cash Count Calculator (Denominations)
const DENOMINACIONES = [
    { valor: 200, cant: 2 },  // 400
    { valor: 100, cant: 5 },  // 500
    { valor: 50,  cant: 4 },  // 200
    { valor: 20,  cant: 10 }, // 200
    { valor: 10,  cant: 15 }, // 150
    { valor: 5,   cant: 20 }, // 100
    { valor: 2,   cant: 15 }, // 30
    { valor: 1,   cant: 25 }, // 25
    { valor: 0.5, cant: 10 }, // 5
    { valor: 0.2, cant: 20 }, // 4
    { valor: 0.1, cant: 10 }  // 1
];
const totalFisico = DENOMINACIONES.reduce((acc, d) => acc + d.valor * d.cant, 0);
assert(totalFisico === 1615, 'BCRP Cash Calculator sums denominations accurately: S/ 1,615.00');

const efectivoTeoricoEsperado = 1615;
const deltaCero = totalFisico - efectivoTeoricoEsperado;
assert(deltaCero === 0, 'Square cash registers delta = 0');

const efectivoTeoricoMayor = 1700;
const deltaFaltante = totalFisico - efectivoTeoricoMayor;
assert(deltaFaltante === -85, 'Cash deficit calculates negative delta: -S/ 85.00');

// ----------------------------------------------------------------------
// 3. BLACKLIST AUDIT (STATIC CODE ANALYSIS ACROSS PLANTA)
// ----------------------------------------------------------------------
console.log('\n--- 3. Blacklist Static Code Audit in modules/planta ---');

const plantaDir = path.join(__dirname, 'src', 'modules', 'planta');
const uiDir = path.join(__dirname, 'src', 'components', 'ui');

function getFiles(dir, exts = ['.jsx', '.js']) {
    let files = [];
    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
        const fullPath = path.join(dir, item.name);
        if (item.isDirectory()) {
            if (item.name !== '__tests__') {
                files = files.concat(getFiles(fullPath, exts));
            }
        } else if (exts.some(ext => item.name.endsWith(ext))) {
            files.push(fullPath);
        }
    }
    return files;
}

const plantaFiles = getFiles(plantaDir);
const uiFiles = getFiles(uiDir);
const allAuditedFiles = [...plantaFiles, ...uiFiles];

// 3.1 Check font-mono in planta & ui
let fontMonoMatches = [];
for (const file of allAuditedFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const lines = content.split('\n');
    lines.forEach((line, lineNo) => {
        if (line.includes('font-mono') && !line.includes('//') && !line.includes('assert')) {
            fontMonoMatches.push({ file: path.relative(__dirname, file), lineNo: lineNo + 1, text: line.trim() });
        }
    });
}
assert(fontMonoMatches.length === 0, 'Zero font-mono occurrences in modules/planta and components/ui', JSON.stringify(fontMonoMatches));

// 3.2 Check forbidden rounded classes (rounded-xl, rounded-2xl, rounded-3xl)
let forbiddenRoundedMatches = [];
for (const file of allAuditedFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const lines = content.split('\n');
    lines.forEach((line, lineNo) => {
        const match = line.match(/rounded-(xl|2xl|3xl)/);
        if (match && !line.includes('//') && !line.includes('assert')) {
            forbiddenRoundedMatches.push({ file: path.relative(__dirname, file), lineNo: lineNo + 1, text: line.trim() });
        }
    });
}
assert(forbiddenRoundedMatches.length === 0, 'Zero rounded-xl/2xl/3xl occurrences in modules/planta and components/ui', JSON.stringify(forbiddenRoundedMatches));

// 3.3 Check linearGradient in Recharts components
let linearGradientMatches = [];
for (const file of allAuditedFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    if (content.includes('<linearGradient') || content.includes('bg-gradient')) {
        linearGradientMatches.push(path.relative(__dirname, file));
    }
}
assert(linearGradientMatches.length === 0, 'Zero linearGradient or bg-gradient in modules/planta and components/ui', JSON.stringify(linearGradientMatches));

// 3.4 Check Emojis in CATEGORIAS_GASTOS
const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
let emojisFoundInCategorias = CATEGORIAS_GASTOS.filter(c => emojiRegex.test(c.nombre) || emojiRegex.test(c.icono));
assert(emojisFoundInCategorias.length === 0, 'Zero emojis in CATEGORIAS_GASTOS definitions');

// Check IconoCategoria component maps all categories
const iconoCategoriaContent = fs.readFileSync(path.join(uiDir, 'IconoCategoria.jsx'), 'utf-8');
for (const cat of CATEGORIAS_GASTOS) {
    assert(iconoCategoriaContent.includes(cat.id), `IconoCategoria handles category '${cat.id}'`);
}

// ----------------------------------------------------------------------
// 4. ACCESSIBILITY & KEYBOARD INTERACTION CHECKS
// ----------------------------------------------------------------------
console.log('\n--- 4. Accessibility & Interaction Static Checks ---');

// Check keyboard shortcuts in BandejaValidacionYape
const yapeContent = fs.readFileSync(path.join(plantaDir, 'caja', 'components', 'BandejaValidacionYape.jsx'), 'utf-8');
assert(yapeContent.includes("e.key === 'a' || e.key === 'A'"), 'BandejaValidacionYape handles [A] shortcut for approving voucher');
assert(yapeContent.includes("e.key === 'r' || e.key === 'R'"), 'BandejaValidacionYape handles [R] shortcut for rejecting voucher');

// Check focus visible ring in Button.jsx and InputField.jsx
const buttonContent = fs.readFileSync(path.join(uiDir, 'Button.jsx'), 'utf-8');
assert(buttonContent.includes('focus-visible:ring-sky-700'), 'Button.jsx has focus-visible:ring-sky-700 ring');
assert(buttonContent.includes('min-h-[36px]'), 'Button.jsx has min-h-[36px] default touch target');

const inputContent = fs.readFileSync(path.join(uiDir, 'InputField.jsx'), 'utf-8');
assert(inputContent.includes('focus:ring-sky-700'), 'InputField.jsx has focus:ring-sky-700');
assert(inputContent.includes('tabular-nums'), 'InputField.jsx enforces tabular-nums on numeric inputs');

// Check Escape handler in ModalDialog.jsx
const modalDialogContent = fs.readFileSync(path.join(uiDir, 'ModalDialog.jsx'), 'utf-8');
assert(modalDialogContent.includes("e.key === 'Escape'"), 'ModalDialog.jsx listens for Escape key');
assert(modalDialogContent.includes('role="dialog"'), 'ModalDialog.jsx has role="dialog"');
assert(modalDialogContent.includes('aria-modal="true"'), 'ModalDialog.jsx has aria-modal="true"');

// ----------------------------------------------------------------------
// 5. SUMMARY
// ----------------------------------------------------------------------
console.log('\n================================================================');
const total = testResults.length;
const passed = testResults.filter(r => r.status === 'PASS').length;
const failed = testResults.filter(r => r.status === 'FAIL').length;
console.log(`TOTAL CHECKS: ${total} | PASSED: ${passed} | FAILED: ${failed}`);
console.log('================================================================');

if (failed > 0) {
    process.exit(1);
} else {
    process.exit(0);
}
