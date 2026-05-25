import { Player, PLAYER_WEAPON_UPGRADES } from '../../../js/player.js';

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

function makePlayer() {
    return new Player(32, 32, { playerSheet: null, slashSheet: null });
}

const player = makePlayer();

assert(PLAYER_WEAPON_UPGRADES.echoShardfang, 'Echo Shardfang upgrade definition missing');
assert(player.currentWeapon().id === 'shardfang', 'Fresh player should start with base Shardfang');

const wasNew = player.grantWeaponUpgrade('echoShardfang', { select: true });
assert(wasNew === true, 'First Echo Shardfang grant should be new');
assert(player.hasWeaponUpgrade('echoShardfang'), 'Echo Shardfang upgrade flag not stored');
assert(player.currentWeaponId === 'shardfang', 'Echo Shardfang must stay on slot 1 base weapon');
assert(player.currentWeapon().id === 'echoShardfang', 'currentWeapon did not resolve upgraded Shardfang');
assert(player.currentWeapon().name === 'ECHO SHARDFANG', 'Echo Shardfang display name mismatch');
assert(player.attackDamage === 2, 'Echo Shardfang should raise slot-1 damage to 2');
assert(player.critChance >= 0.08, 'Echo Shardfang crit chance missing');

const duplicate = player.grantWeaponUpgrade('echoShardfang', { select: true });
assert(duplicate === false, 'Second Echo Shardfang grant should report already owned');

const saved = player.serializeWeaponState();
const restored = makePlayer();
restored.restoreWeaponState(saved);
assert(restored.hasWeaponUpgrade('echoShardfang'), 'Echo Shardfang upgrade did not restore');
assert(restored.currentWeapon().id === 'echoShardfang', 'Restored currentWeapon did not resolve Echo Shardfang');
assert(restored.attackDamage === player.attackDamage, 'Restored Echo Shardfang damage mismatch');

console.log('round10 echo shardfang headless: PASS');
