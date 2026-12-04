/**
 * M1h-F.8 — Field awareness readout. Pure presentation derived exclusively
 * from existing movement/perception data. No stealth roll, save fields or
 * new creature sensing is introduced by this module.
 */
export function fieldAwareness({cover=false,wet=false,sprint=false,sneak=false,weather='sereno',detected=0,investigating=0,heard=0,invisible=false,alchemyStealth=0,flight=false,swim=false}={}){
 const chased=Number.isFinite(detected)?Math.max(0,Math.floor(detected)):0;
 const searching=Number.isFinite(investigating)?Math.max(0,Math.floor(investigating)):0;
 const listening=Number.isFinite(heard)?Math.max(0,Math.floor(heard)):0;
 const fog=weather==='neblina';
 const conditions=[];
 if(invisible)conditions.push('Invisibilidade reduz a detecção à proximidade');
 if(alchemyStealth)conditions.push('Furtividade alquímica +'+alchemyStealth);
 if(flight)conditions.push('Voo ativo');else if(swim)conditions.push('Travessia aquática ativa');
 if(cover)conditions.push('Folhagem dificulta a detecção');
 if(fog)conditions.push('Névoa encurta a visão inimiga');
 if(sprint)conditions.push('Corrida aumenta o alcance de detecção');
 if(sneak&&!sprint)conditions.push('Passos silenciosos reduzem a detecção, mas diminuem a velocidade');
 if(wet&&!flight&&!swim)conditions.push('Solo úmido reduz a velocidade');
 const detail=conditions.length?conditions.join(' · '):'Sem cobertura: mantenha distância das patrulhas';
 if(chased>0)return {
  state:'danger',title:'CAÇADO',detail:chased===1?'Uma criatura detectou Peren. '+detail:`${chased} criaturas detectaram Peren. ${detail}`
 };
 if(listening>0)return {state:'warning',title:'BARULHO NA MATA',
  detail:(listening===1?'Uma criatura ouviu os passos de Peren. ':listening+' criaturas ouviram os passos de Peren. ')+detail};
 if(searching>0)return {state:'warning',title:'RASTROS RECENTES',
  detail:'Uma criatura investiga o último paradeiro de Peren. '+detail};
 if(sprint)return {state:'warning',title:'PASSOS RUIDOSOS',detail};
 if(sneak&&!sprint)return {state:'quiet',title:'PASSOS SILENCIOSOS',detail};
 if(cover)return {state:'quiet',title:'SOB COBERTURA',detail};
 return {state:'neutral',title:'PASSOS CONTIDOS',detail};
}
