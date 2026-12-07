import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,toCombatProfile,weaponStats} from '../src/progress.js';
import {buildExpedition,spawnRegionalCreatures} from '../src/regions.js';
import {fightQA} from '../scripts/expedition-risk.mjs';
import {encounterKey} from '../src/combat.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
function fixture(){
 let e=stageFromClassic(newClassicState(),c);const commands=[];
 const ctx={get env(){return e},battles:{won:0,lost:0,fled:0,potions:0,turns:0},act(cmd){commands.push(cmd);const t=applyTransaction(e,cmd,c,{verifyBattles:true});e=t.next;return t;}};
 return {ctx,commands,reload(){e=validatePhaserBackup(JSON.stringify(e),c);}};
}
test('QA battle uses canonical replay and carries state across consecutive encounters and reload',()=>{
 const {ctx,commands,reload}=fixture(),world=buildExpedition(ctx.env.worlds.activeSeed),beasts=spawnRegionalCreatures(world);
 assert.equal(fightQA(ctx,c,world,beasts[0]).status,'won');
 const previous=toCombatProfile(ctx.env,c);
 reload();assert.deepEqual(toCombatProfile(ctx.env,c),previous);
 assert.equal(fightQA(ctx,c,world,beasts[1]).status,'won');
 assert.equal(ctx.battles.won,2);
 for(const cmd of commands)assert.ok(cmd.actions.length>0);
 assert.equal(ctx.env.character.kills,2);
 assert.ok(ctx.env.ledger['battle:'+encounterKey(world.seed,beasts[0].instanceId)]);
 assert.ok(ctx.env.ledger['battle:'+encounterKey(world.seed,beasts[1].instanceId)]);
 const duplicate=ctx.act(commands[0]);assert.equal(duplicate.applied,false);assert.equal(ctx.env.character.kills,2);
});
test('gifted equipment comparison uses real weapon and armor contributions',()=>{
 const stats=['ferrugem','prata','mitral'].map(material=>{
  const s=newClassicState();s.equip.weapon='eq-adaga-de-'+material;s.equip.armor='eq-peitoral-de-'+material;
  return weaponStats(stageFromClassic(s,c).character,c);
 });
 assert.ok(stats[0].attack<stats[1].attack&&stats[1].attack<stats[2].attack);
 assert.ok(stats[0].defense<stats[1].defense&&stats[1].defense<stats[2].defense);
});
