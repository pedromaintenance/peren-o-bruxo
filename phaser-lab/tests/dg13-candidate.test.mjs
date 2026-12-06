import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,craftable,validatePhaserBackup} from '../src/progress.js';
const base='abd24bd8aa4e9a57865a73370b9b57a5e4875543';
const root=new URL('../../data/',import.meta.url);
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,JSON.parse(readFileSync(new URL(n+'.json',root)))]));
const original=JSON.parse(execFileSync('git',['show',base+':data/receitas.json'],{maxBuffer:20*1024*1024}));
const previous=buildCatalogs({...data,receitas:original}),candidate=buildCatalogs(data);
const zero=i=>i.item==='mat-cristal-de-alma-maior'&&i.quantidade===0;
const affected=original.filter(r=>r.estacao==='encantamento'&&r.ingredientes.some(zero));
test('DG13 only removes the 102 DG01 zero requirements; all IDs and positive inputs remain',()=>{
 assert.equal(affected.length,102);assert.equal(data.receitas.length,2316);
 assert.deepEqual(data.receitas,original.map(r=>({...r,ingredientes:r.ingredientes.filter(i=>!(r.estacao==='encantamento'&&zero(i)))})));
 assert.equal(data.receitas.filter(r=>r.estacao==='encantamento'&&r.ingredientes.some(i=>i.item==='mat-cristal-de-alma-maior'&&i.quantidade>0)).length,11);
 assert.ok(data.receitas.every(r=>r.ingredientes.every(i=>Number.isSafeInteger(i.quantidade)&&i.quantidade>0)));
});
test('DG13 all 102 corrected recipes craft; legacy zero input rejects transaction',()=>{
 for(const r of affected){
  const corrected=candidate.receitasById[r.id],raw=newClassicState();
  raw.city='garganta';raw.skills.encantamento=2500;
  raw.bag={...raw.bag,...Object.fromEntries(corrected.ingredientes.map(i=>[i.item,i.quantidade]))};
  delete raw.bag['mat-cristal-de-alma-maior'];
  const old=stageFromClassic(raw,previous),next=stageFromClassic(raw,candidate);
  assert.equal(craftable(next.character,corrected,candidate),true,r.id);
  const newResult=applyTransaction(next,{type:'craft',id:r.id},candidate);
  const oldSnapshot=JSON.stringify(old);
  assert.throws(()=>applyTransaction(old,{type:'craft',id:r.id},previous),/Item inválido/,r.id);
  assert.equal(JSON.stringify(old),oldSnapshot,r.id);
  assert.equal(newResult.next.character.bag[r.resultado],(next.character.bag[r.resultado]||0)+r.quantidade,r.id);
  for(const i of corrected.ingredientes)assert.equal(newResult.next.character.bag[i.item]||0,(next.character.bag[i.item]||0)-i.quantidade,r.id);
  assert.equal(newResult.next.character.bag['mat-cristal-de-alma-maior'],undefined,r.id);
  assert.deepEqual(validatePhaserBackup(JSON.stringify(old),candidate),validatePhaserBackup(JSON.stringify(old),previous),r.id);
 }
});
test('DG13 eleven positive crystal requirements still block crafting without the crystal',()=>{
 for(const r of data.receitas.filter(r=>r.estacao==='encantamento'&&r.ingredientes.some(i=>i.item==='mat-cristal-de-alma-maior'))){
  const raw=newClassicState();raw.city='garganta';raw.skills.encantamento=2500;raw.bag=Object.fromEntries(r.ingredientes.map(i=>[i.item,i.quantidade]));delete raw.bag['mat-cristal-de-alma-maior'];
  assert.equal(craftable(stageFromClassic(raw,candidate).character,r,candidate),false,r.id);
 }
});
