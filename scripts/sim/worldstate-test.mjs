// Deterministic unit test for js/worldState.js. Run: node scripts/sim/worldstate-test.mjs
import { WorldState } from '../../js/worldState.js';

let passed = 0, failed = 0;
function check(name, cond) {
    if (cond) { passed++; }
    else { failed++; console.error(`  FAIL: ${name}`); }
}

const ws = new WorldState();

// defaults
check('default playerName', ws.getVar('playerName') === 'WANDERER');
check('default gold 0', ws.gold === 0);

// flags
ws.setFlag('metElara');
check('setFlag/getFlag', ws.getFlag('metElara') === true);
check('hasFlag', ws.hasFlag('metElara'));
ws.clearFlag('metElara');
check('clearFlag', ws.getFlag('metElara') === false);
check('unknown flag false', ws.getFlag('nope') === false);

// counters + gold
ws.addCounter('kills', 5);
ws.addCounter('kills', 3);
check('addCounter accumulates', ws.getCounter('kills') === 8);
ws.addGold(100);
check('addGold', ws.gold === 100);
check('spendGold ok', ws.spendGold(30) === true && ws.gold === 70);
check('spendGold insufficient', ws.spendGold(1000) === false && ws.gold === 70);

// vars
ws.setVar('playerName', 'ELOWEN');
check('setVar', ws.getVar('playerName') === 'ELOWEN');

// token format — known + unknown preserved
ws.setCounter('gold', 42);
check('format playerName+gold', ws.format('HELLO {playerName}, YOU HAVE {gold} GOLD') === 'HELLO ELOWEN, YOU HAVE 42 GOLD');
check('format preserves unknown', ws.format('WAIT {cooldown}S') === 'WAIT {cooldown}S');
check('format extra wins', ws.format('LV {level}', { level: 7 }) === 'LV 7');
check('format empty safe', ws.format(null) === '');

// quests
ws.startQuest('findRelic');
check('quest active', ws.isQuestActive('findRelic'));
ws.completeQuest('findRelic');
check('quest complete', ws.isQuestComplete('findRelic'));
check('quest inactive default', ws.questState('ghost') === 'inactive');

// conditions
ws.setFlag('hasBoat');
ws.setCounter('lore', 12);
check('cond flag', ws.evalCondition({ flag: 'hasBoat' }) === true);
check('cond notFlag', ws.evalCondition({ notFlag: 'hasBoat' }) === false);
check('cond counter gte', ws.evalCondition({ counter: 'lore', gte: 10 }) === true);
check('cond counter lte fail', ws.evalCondition({ counter: 'lore', lte: 5 }) === false);
check('cond all', ws.evalCondition({ all: [{ flag: 'hasBoat' }, { counter: 'lore', gte: 10 }] }) === true);
check('cond any', ws.evalCondition({ any: [{ flag: 'nope' }, { counter: 'lore', gte: 10 }] }) === true);
check('cond not', ws.evalCondition({ not: { flag: 'nope' } }) === true);
check('cond quest', ws.evalCondition({ quest: 'findRelic', is: 'complete' }) === true);
check('cond true/undefined', ws.evalCondition(true) === true && ws.evalCondition(undefined) === true);
check('cond fn', ws.evalCondition((s) => s.gold === 42) === true);

// conditional dialogue node selection (first match wins, ordered)
const nodes = [
    { when: { flag: 'tidewardenDead' }, lines: ['THE FOURTH MASTER IS GONE.'] },
    { when: { counter: 'lore', gte: 10 }, lines: ['YOU HAVE READ DEEPLY.'] },
    { lines: ['DEFAULT GREETING.'] },
];
const pick = ws.selectDialogueNode(nodes);
check('selectDialogueNode picks lore node', pick && pick.lines[0] === 'YOU HAVE READ DEEPLY.');
ws.setFlag('tidewardenDead');
check('selectDialogueNode priority order', ws.selectDialogueNode(nodes).lines[0] === 'THE FOURTH MASTER IS GONE.');

// serialize / restore round-trip
const snap = ws.serialize();
const ws2 = new WorldState();
ws2.restore(snap);
check('restore flags', ws2.getFlag('hasBoat') === true);
check('restore counters', ws2.getCounter('lore') === 12);
check('restore vars', ws2.getVar('playerName') === 'ELOWEN');
check('restore quests', ws2.isQuestComplete('findRelic'));

console.log(`WorldState test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
