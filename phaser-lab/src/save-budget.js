/** DG42: single import/commit budget, measured in UTF-8 bytes.
 * Compact JSON is lossless formatting only; no receipt is pruned.
 */
export const MAX_BACKUP_BYTES=2_000_000;
export const WARN_BACKUP_BYTES=1_500_000;
const encoder=new TextEncoder();
export const utf8Bytes=text=>encoder.encode(text).length;
export function assertBackupText(text){
 if(typeof text!=='string'||utf8Bytes(text)>MAX_BACKUP_BYTES)throw Error('Backup inválido ou maior que 2 MB.');
 return text;
}
export function compactBackup(env){return JSON.stringify(env);}
export function storagePayload(env){
 const raw=compactBackup(env);
 if(utf8Bytes(raw)>MAX_BACKUP_BYTES)throw Error('Save atingiu o limite de 2 MB para recuperação. Último progresso preservado; exporte o backup. Nenhum registro foi apagado.');
 return raw;
}
export function backupBudget(env){
 const bytes=utf8Bytes(compactBackup(env));
 return {bytes,limit:MAX_BACKUP_BYTES,remaining:Math.max(0,MAX_BACKUP_BYTES-bytes),status:bytes>MAX_BACKUP_BYTES?'oversize':bytes>=WARN_BACKUP_BYTES?'warning':'ok'};
}
export function budgetText(b){
 const size=(b.bytes/1e6).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:3});
 return 'Backup compacto: '+size+' / 2 MB'+(b.status==='oversize'?' · acima do limite; preserve uma cópia. Novas gravações podem ser bloqueadas.':b.status==='warning'?' · próximo do limite. Exporte uma cópia.':'');
}
