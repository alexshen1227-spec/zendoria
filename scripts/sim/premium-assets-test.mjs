// Runtime landmark integrity gate. Rebuild first when source masters change:
//   python scripts/build_premium_assets.py
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RUNTIME_WORLD_ART_CONTRACT } from '../../js/pixelArtNormalize.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
let passed = 0;
let failed = 0;
const check = (label, condition, details = '') => {
    if (condition) {
        passed++;
        return;
    }
    failed++;
    console.error(`  FAIL: ${label}${details ? ` — ${details}` : ''}`);
};

try {
    const output = execFileSync('python', [join(root, 'scripts', 'audit_premium_assets.py')], {
        cwd: root,
        encoding: 'utf8',
    });
    check('premium asset audit accepts all runtime art',
        /Premium asset audit PASSED: 51 assets/.test(output), output.trim());
} catch (error) {
    failed++;
    console.error('  FAIL: premium asset audit rejected the runtime art');
    if (error.stdout) console.error(String(error.stdout).trim());
    if (error.stderr) console.error(String(error.stderr).trim());
}

const manifest = JSON.parse(readFileSync(
    join(root, 'assets', 'sprites', 'premium', 'runtime', 'manifest.json'),
    'utf8',
));
const standard = manifest.renderStandard || {};
check('manifest declares the fourth-generation measured rendering contract', manifest.version === 4);
check('all premium art uses the Tideworn 32-colour family', standard.palette === 'tideworn-32');
check('premium material detail resolves on the native one-pixel canvas grid',
    standard.nativePixelUnit === RUNTIME_WORLD_ART_CONTRACT.nativePixelUnit
    && standard.nativePixelUnit === 1);
check('broad premium forms retain the shared two-pixel macro rhythm',
    standard.macroCluster === RUNTIME_WORLD_ART_CONTRACT.macroCluster);
check('premium silhouettes use a one-pixel ink contour', standard.outlineWidth === 1);
check('premium contour mode preserves material pixels inside an external silhouette',
    standard.outlineMode === RUNTIME_WORLD_ART_CONTRACT.outlineMode);
check('premium lighting follows the north-west world light', standard.lightDirection === 'north-west');
check('premium landmarks use the shared three-quarter world projection',
    standard.projection === RUNTIME_WORLD_ART_CONTRACT.projection);
check('premium landmarks declare a bottom-centre terrain contact',
    standard.contactAnchor === RUNTIME_WORLD_ART_CONTRACT.contactAnchor);
check('premium value grouping has a strict material-colour ceiling',
    standard.maxMaterialColors === RUNTIME_WORLD_ART_CONTRACT.maxMaterialColors);
check('premium size-class limits mirror the runtime world contract',
    JSON.stringify(standard.sizeClasses) === JSON.stringify(RUNTIME_WORLD_ART_CONTRACT.sizeClasses));
check('all premium assets carry the rendering contract', manifest.landmarks.every((entry) =>
    entry.pixelUnit === standard.nativePixelUnit
    && entry.macroCluster === standard.macroCluster
    && entry.outlineWidth === standard.outlineWidth
    && entry.lightDirection === standard.lightDirection
    && entry.projection === standard.projection
    && entry.contactAnchor === standard.contactAnchor));
check('every premium sprite stays inside the compact value-group budget', manifest.landmarks.every((entry) =>
    entry.materialColorCount > 0
    && entry.materialColorCount <= standard.maxMaterialColors));
check('every blocking premium sprite publishes a collider-bearing contact span', manifest.landmarks.every((entry) =>
    !entry.colliderWidth || entry.contactSpan >= Math.min(
        entry.colliderWidth,
        Math.max(8, Math.round(entry.width * 0.45)),
    )));
check('every premium cutout belongs to a declared size class', manifest.landmarks.every((entry) => {
    const limits = standard.sizeClasses[entry.sizeClass];
    return limits
        && entry.width >= limits.minWidth && entry.width <= limits.maxWidth
        && entry.height >= limits.minHeight && entry.height <= limits.maxHeight;
}));
check('support, feature and sanctuary size classes are all represented',
    new Set(manifest.landmarks.map((entry) => entry.sizeClass)).size === 3);
check('every premium cutout publishes measured native density and ink weight', manifest.landmarks.every((entry) =>
    entry.macroClusterRatio >= (entry.sizeClass === 'support' ? 0.82 : entry.sizeClass === 'feature' ? 0.90 : 0.92)
    && entry.inkRatio >= 0.10 && entry.inkRatio <= 0.60));
check('premium set has a measurable north-west light bias', (() => {
    const weighted = manifest.landmarks.reduce((sum, entry) => sum + entry.northWestLightRatio * entry.width * entry.height, 0);
    const area = manifest.landmarks.reduce((sum, entry) => sum + entry.width * entry.height, 0);
    return weighted / area >= 1.03;
})());
check('blocking art is never visually narrower than its collider plus contour guard',
    manifest.landmarks.every((entry) => !entry.colliderWidth || entry.width >= entry.colliderWidth + 4));
check('hero-scale blocking art is never narrower than its authored collider', manifest.landmarks.every((entry) =>
    entry.colliderWidth < 34 || entry.width >= entry.colliderWidth));
check('hero-scale blocking art is never shorter than its authored collider', manifest.landmarks.every((entry) =>
    entry.colliderWidth < 34 || entry.height >= entry.colliderHeight));

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
