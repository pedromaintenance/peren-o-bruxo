// C54: read-only combat HUD derived from the authoritative public battle state.
export function combatReadout(state){
 const number=v=>Number.isFinite(v)?Math.max(0,v):0;
 const pair=(value,max)=>number(value)+' / '+number(max);
 return {
  hp:pair(state.hp,state.maxHp)+' PV',mp:pair(state.mp,state.maxMp)+' PM',
  enemy:pair(state.enemyHp,state.enemyMaxHp)+' PV',
  conditions:[...(state.charged?['Inimigo preparando ataque especial']:[]),...(Array.isArray(state.alchemyConditions)?state.alchemyConditions.filter(s=>typeof s==='string'&&s.trim()):[])],
  status:state.busy?'Ação em andamento':state.status==='active'?'Sua vez':'Combate encerrado'
 };
}
export function initCombatReforged(doc=document){
 const q=id=>doc.getElementById(id),root=q('battleUI');
 if(!root)return null;
 const hp=doc.createElement('output'),mp=doc.createElement('output');
 hp.className=mp.className='rf-combat-value';
 q('battleHpFill').parentElement.before(hp);
 q('battleMpFill').parentElement.before(mp);
 const conditions=doc.createElement('details');conditions.id='rfCombatConditions';
 const label=doc.createElement('summary'),body=doc.createElement('div');
 label.textContent='Condições (0)';body.className='rf-condition-list';
 conditions.append(label,body);q('battleJournal').before(conditions);
 const note=root.querySelector('.battle-note');
 if(note)note.textContent='Direcional: navegar · A: confirmar · LB/RB: categorias · B: fugir · X: poção · Y: fogo';
 let lastKey=null;
 function render(state){
  const view=combatReadout(state);
  if(lastKey!==state.key){lastKey=state.key;conditions.open=false;}
  hp.textContent=view.hp;mp.textContent=view.mp;
  q('battleStats').textContent='';
  label.textContent='Condições ('+view.conditions.length+')';
  conditions.hidden=view.conditions.length===0;
  body.replaceChildren(...view.conditions.map(text=>{const p=doc.createElement('p');p.textContent=text;return p;}));
  root.dataset.phase=state.busy?'busy':state.status;
 }
 return {render};
}
