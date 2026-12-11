import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,skillLevel,toCombatProfile} from '../src/progress.js';
import {SPELLS,newBattle,stepBattle} from '../src/combat.js';
import {merchantStockIds} from '../src/economy.js';
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url),'utf8'))])));
const fresh=()=>stageFromClassic({...newClassicState(),gold:1000},c);
test('eight supported spells have real books and catalog values',()=>{
 assert.equal(SPELLS.length,8);
 for(const s of SPELLS){assert.equal(c.itensById[s.book].magia,s.id);assert.equal(c.magiasById[s.id].mana,s.mana);}
 const city=c.cidadesById.portomonte;assert.ok(merchantStockIds(city,city.mercadores.find(m=>m.perfil==='oculto'),c).includes('scroll-curar-ferimentos'));
});
test('purchase, study and learn, field cure and no duplicate consumption',()=>{
 let env=fresh();const run=cmd=>{const tx=applyTransaction(env,cmd,c);env=tx.next;return tx;};
 run({type:'buy',id:'scroll-curar-ferimentos'});
 assert.throws(()=>run({type:'learnSpell',id:'scroll-curar-ferimentos',context:'city'}),/Arcanismo/);
 assert.throws(()=>run({type:'studyArcana',context:'exploration'}),/cidade/);
 while(skillLevel(env.character.skills.arcanismo)<14)run({type:'studyArcana',context:'city'});
 run({type:'learnSpell',id:'scroll-curar-ferimentos',context:'city'});
 assert.ok(env.character.learned.includes('mag-curar-ferimentos'));assert.equal(env.character.bag['scroll-curar-ferimentos'],undefined);
 assert.throws(()=>run({type:'learnSpell',id:'scroll-curar-ferimentos',context:'city'}),/conhecida/);
 env.character.hp=40;env.character.mp=40;
 const cast=run({type:'castField',id:'mag-curar-ferimentos',context:'exploration'});
 assert.equal(cast.next.character.hp,74);assert.equal(cast.next.character.mp,33);
 assert.equal(cast.result.cost.minutes,2);
 assert.throws(()=>run({type:'castField',id:'mag-bola-de-fogo',context:'exploration'}));
});
test('shield lasts three rounds, healing spends mana, unknown spells cost nothing',()=>{
 const env=fresh(),profile=toCombatProfile(env,c),beast={type:'mob-ettercap',name:'Ettercap'};
 const b=newBattle(beast,profile,'qa::1');
 const shield=stepBattle(b,'spell:mag-armadura-arcana',()=>0);
 const normal=stepBattle(b,'attack',()=>0);
 assert.equal(shield.state.playerMp,b.playerMp-7);assert.ok(shield.state.playerHp>normal.state.playerHp);
 assert.equal(shield.state.timedEffects['arcane-armor'],2);
 const s2=stepBattle(shield.state,'attack',()=>0).state,s3=stepBattle(s2,'attack',()=>0).state;
 assert.equal(s3.timedEffects['arcane-armor'],undefined);
 assert.strictEqual(stepBattle(b,'spell:mag-bola-de-fogo',()=>0).state,b);
 const healed=stepBattle({...b,playerHp:40,learned:[...b.learned,'mag-curar-ferimentos']},'spell:mag-curar-ferimentos',()=>0);
 assert.ok(healed.state.playerHp>40);assert.equal(healed.state.playerMp,b.playerMp-7);assert.equal(healed.state.castPoints,7);
});
