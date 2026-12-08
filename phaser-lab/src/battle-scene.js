import {battleAlchemySummary} from './combat.js';
import {inspectAdvanced} from './advanced-alchemy.js';
import {inspectBattlePreparation} from './prepared-use.js';
/** Animated JRPG battle stage. State changes are delegated to combat.js (pure). */
import Phaser from 'phaser';
import {newBattle,stepBattle,settleBattle,settleEscape,defaultProfile,battleRng,SPELLS} from './combat.js';
import {regionFromSeed} from './regions.js';
import {REGIONAL_BESTIARY} from './bestiary.js';
import {PEREN_BATTLE_ART,BATTLE_ART_FILES,casterForAction,createRegionBattleBackdrop,measuredBattleArea} from './battle-visuals.js';

const ART='./art/';
export class BattleScene extends Phaser.Scene {
  constructor(){super({key:'BattleScene'});this.busy=false;this.resolved=false;this.state=null;}
  init(data){this.config=data;this.busy=false;this.resolved=false;}
  preload(){
    this.load.image('murin-battle-bg',ART+'battle/murin-battle.webp');
    for(const sheet of BATTLE_ART_FILES)this.load.spritesheet(sheet.key,ART+sheet.file,{frameWidth:sheet.width,frameHeight:sheet.height});
    for(const type of ['fire','ice','arcane'])this.load.spritesheet('vfx-'+type,ART+`vfx/${type}.png`,{frameWidth:80,frameHeight:80});
  }
  create(){
    const profile=this.registry.get('combatProfile')||defaultProfile();
    this.registry.set('combatProfile',profile);
    const {beast,key}=this.config;
    this.state=newBattle(beast,profile,key);this.actions=[];
    this.rng=battleRng(key+':round');
    const w=this.scale.width,h=this.scale.height;
    this.region=this.registry.get('region')||regionFromSeed(this.registry.get('seed'));
    this.cameras.main.setBackgroundColor('#0c161a');
    this.backdrop=null;this.drawBackdrop();
    this.add.rectangle(w/2,h*.095,w,h*.16,0x07121a,.9).setDepth(-4);
    this.add.rectangle(w/2,h*.875,w,h*.22,0x07121a,.88).setDepth(-4);
    // The 560x821, four-frame approved Peren battler replaces the overworld sprite.
    this.peren=this.add.sprite(0,0,PEREN_BATTLE_ART.idle.key,0).setOrigin(.5,1).setDepth(12);
    if(!this.anims.exists('peren-battler-idle-loop'))this.anims.create({
      key:'peren-battler-idle-loop',
      frames:this.anims.generateFrameNumbers(PEREN_BATTLE_ART.idle.key,{start:0,end:PEREN_BATTLE_ART.idle.frames-1}),
      frameRate:PEREN_BATTLE_ART.idle.fps,repeat:-1
    });
    this.peren.play('peren-battler-idle-loop');
    for(const sheet of [PEREN_BATTLE_ART.fire,PEREN_BATTLE_ART.ice,PEREN_BATTLE_ART.neutral]){
      const key=sheet.key+'-cast';
      if(!this.anims.exists(key))this.anims.create({
        key,frames:this.anims.generateFrameNumbers(sheet.key,{start:0,end:sheet.frames-1}),
        frameRate:sheet.fps,repeat:0
      });
    }
    // Original monster atlas remains the animated enemy battler until bespoke ones exist.
    this.foe=this.add.sprite(0,0,beast.type,0).setOrigin(.5,1).setDepth(11).setFlipX(true);
    if(this.region?.id!=='murin'&&!REGIONAL_BESTIARY[beast.type])this.foe.setTint(Number.parseInt(this.region.colors[6].slice(1),16));
    this.foe.play(beast.type+'-idle');
    this.nameText=this.add.text(0,0,beast.name.toUpperCase(),{
      fontFamily:'Georgia,serif',fontSize:'15px',color:'#f0d7a5',stroke:'#091117',strokeThickness:3
    }).setOrigin(.5).setDepth(15);
    this.activeCaster=null;
    this.applyBattleLayout();
        this.hpBar=this.add.graphics().setDepth(16);
    this.floatGroup=this.add.group();
    for(const type of ['fire','ice','arcane'])if(!this.anims.exists('vfx-'+type))this.anims.create({key:'vfx-'+type,frames:this.anims.generateFrameNumbers('vfx-'+type,{start:0,end:9}),frameRate:18,repeat:0});
    this.scale.on('resize',this.resize,this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>this.scale.off('resize',this.resize,this));
    this.registry.set('battleState',this.publicState());
    this.game.events.emit('peren-battle-change',this.publicState());
    this.updateBar();
  }
  drawBackdrop(){
    if(this.backdrop?.active)this.backdrop.destroy();
    const w=this.scale.width,h=this.scale.height;
    if(this.region?.id==='murin'){
      this.backdrop=this.add.image(w/2,h*.52,'murin-battle-bg').setDepth(-8).setDisplaySize(w,h*.72);
    }else{
      this.backdrop=createRegionBattleBackdrop(this,this.region,this.registry.get('seed')||'murin-001');
    }
  }
  applyBattleLayout(){
    if(!this.peren?.active)return;
    const area=measuredBattleArea(this);
    const x=area.w*(area.compact?.27:.25),foeX=area.w*(area.compact?.76:.74);
    const playerScale=Math.min(area.w*(area.compact?.46:.37)/PEREN_BATTLE_ART.idle.width,
      area.height*.89/PEREN_BATTLE_ART.idle.height);
    const enemyScale=Math.min(area.w*(area.compact?.32:.28)/64,area.height*.60/64);
    this.peren.setPosition(x,area.ground).setScale(playerScale);
    this.foe.setPosition(foeX,area.ground-5).setScale(enemyScale);
    this.nameText.setPosition(foeX,Math.max(area.top+16,area.ground-enemyScale*64-30));
    if(this.activeCaster?.active){
      const sheet=this.activeCasterSheet;
      const scale=Math.min(area.w*(area.compact?.46:.37)/sheet.width,area.height*.89/sheet.height);
      this.activeCaster.setPosition(x,area.ground).setScale(scale);
    }
    this.updateBar();
  }
  resize(){
    if(!this.peren?.active)return;
    this.drawBackdrop();
    this.applyBattleLayout();
  }
  async showCasting(action){
    const sheet=casterForAction(action);
    if(!sheet||!this.textures.exists(sheet.key))return false;
    this.peren.setVisible(false);
    this.activeCasterSheet=sheet;
    const caster=this.add.sprite(this.peren.x,this.peren.y,sheet.key,0).setOrigin(.5,1).setDepth(13);
    this.activeCaster=caster;
    this.applyBattleLayout();
    caster.play(sheet.key+'-cast');
    return true;
  }
  restoreIdle(){
    this.activeCaster?.destroy();
    this.activeCaster=null;this.activeCasterSheet=null;
    if(this.peren?.active)this.peren.setVisible(true).play('peren-battler-idle-loop',true);
  }
    publicState(){if(!this.state)return null;const b=this.state,p=this.registry.get('combatProfile')||defaultProfile();return {status:b.status,round:b.round,enemyId:b.enemyId,monster:b.enemyName,enemyHp:b.hp,enemyMaxHp:b.maxHp,hp:b.playerHp,maxHp:b.playerMaxHp,mp:b.playerMp,maxMp:b.playerMaxMp,potions:b.potions,relic:b.relic,relicFind:b.relicFind,charged:!!b.charged,alchemyConditions:battleAlchemySummary(b),preparations:(b.preparations||[]).map((p,i)=>{const restore=p.family==='pocao'&&p.effects.every(e=>['restaurar_saude','restaurar_magia'].includes(e.id));const check=p.advanced===1&&!restore?inspectAdvanced(p,b):inspectBattlePreparation(p);return {id:p.id,label:p.name||'Preparo '+(i+1),allowed:check.ok,reason:check.error||''};}),log:b.log.slice(0,3),busy:this.busy,level:p.level,gold:p.gold,xp:p.xp,bag:p.bag,key:b.key,reward:this.reward||null};}
  updateBar(){if(!this.hpBar||!this.foe)return;const f=this.state;
    this.hpBar.clear();const x=this.foe.x-56,y=this.foe.y-this.foe.displayHeight-25;
    this.hpBar.fillStyle(0x090f13,.93);this.hpBar.fillRoundedRect(x,y,112,11,3);
    this.hpBar.fillStyle(0xa64f42);this.hpBar.fillRoundedRect(x+2,y+2,108*f.hp/f.maxHp,7,2);
  }
  announce(){const state=this.publicState();this.registry.set('battleState',state);this.game.events.emit('peren-battle-change',state);this.updateBar();}
  async wait(ms){return new Promise(resolve=>this.time.delayedCall(ms,resolve));}
  hitText(who,damage,color='#f6da9e'){
    const target=who==='enemy'?this.foe:this.peren;
    const label=this.add.text(target.x,target.y-Math.max(48,target.displayHeight*.68),'-'+damage,{fontFamily:'Georgia,serif',fontSize:'25px',fontStyle:'bold',stroke:'#101417',strokeThickness:4,color}).setOrigin(.5).setDepth(30);
    this.tweens.add({targets:label,y:label.y-30,alpha:0,duration:620,onComplete:()=>label.destroy()});
  }
  async animatePlayer(action,events){
    if(action==='attack'){
      const from=this.peren.x;
      // No dedicated attack battler exists yet. Keep official idle pose and lunge.
      await new Promise(done=>this.tweens.add({
        targets:this.peren,x:from+Math.min(85,this.scale.width*.20),duration:170,yoyo:true,
        ease:'Quad.easeOut',onComplete:done
      }));
    }else if(action.startsWith('spell:')||action==='relic:missiles'){
      await this.showCasting(action);
      const spell=SPELLS.find(s=>s.id===action.slice(6));
      const effect=['fire','ice'].includes(spell?.effect)?spell.effect:'arcane';
      const target=['heal','shield'].includes(spell?.mode)?this.peren:this.foe;
      const fx=this.add.sprite(target.x,target.y-target.displayHeight*.58,'vfx-'+effect,0)
        .setScale(Math.min(1.6,this.scale.width/270)).setDepth(25).setBlendMode(Phaser.BlendModes.ADD);
      fx.play('vfx-'+effect);
      await this.wait(680);
      fx.destroy();
      this.restoreIdle();
    }else if(action==='defend'||action==='potion'||action.startsWith('prepared:')){
      const color=(action==='potion'||action.startsWith('prepared:'))?0x79d98a:0x87c3ee;
      const rune=this.add.circle(this.peren.x,this.peren.y-this.peren.displayHeight*.46,18,color,.46).setDepth(22);
      this.tweens.add({targets:rune,scale:2.7,alpha:0,duration:370,onComplete:()=>rune.destroy()});
      await this.wait(380);
    }
    if(events.some(e=>e.kind==='hit'&&e.source==='player')){
      const hit=events.find(e=>e.kind==='hit'&&e.source==='player');
      this.hitText('enemy',hit.damage,'#f7c978');
      if(this.state.status==='won')this.foe.play(this.config.beast.type+'-death',true);
      else this.foe.play(this.config.beast.type+'-hurt',true);
      this.cameras.main.shake(95,.003);await this.wait(270);
    }
  }
  async animateEnemy(events){
    const hit=events.find(e=>e.kind==='hit'&&e.source==='enemy');
    if(hit){
      this.foe.play(this.config.beast.type+'-attack',true);await this.wait(270);
      this.peren.setTintFill(0xe5a7a4);
      this.hitText('player',hit.damage,'#ff858e');
      this.cameras.main.shake(80,.004);
      await this.wait(220);
      this.peren.clearTint();
    }else if(events.some(e=>e.kind==='frozen')){
      const ice=this.add.circle(this.foe.x,this.foe.y-this.foe.displayHeight*.55,24,0x7ecbed,.55).setDepth(30);
      this.tweens.add({targets:ice,scale:1.7,alpha:0,duration:400,onComplete:()=>ice.destroy()});
      await this.wait(300);
    }
  }
  async takeTurn(action){
    if(this.busy||this.resolved||!this.state||this.state.status!=='active')return false;
    const result=stepBattle(this.state,action,this.rng);
    if(result.error){this.game.events.emit('peren-battle-error',result.error);return false;}
    this.actions.push(action);this.busy=true;this.announce();this.state=result.state;
    if(action==='flee'){this.announce();this.busy=false;return true;}
    await this.animatePlayer(action,result.events);
    await this.animateEnemy(result.events);
    this.restoreIdle();
    if(this.state.status==='active')this.foe.play(`${this.config.beast.type}-idle`,true);
    else if(this.state.status==='lost')this.peren.setTint(0xca8588);
    this.busy=false;this.announce();return true;
  }
  endBattle(){
    if(this.busy||this.resolved||this.state.status==='active')return false;
    this.resolved=true;
    const profile=this.registry.get('combatProfile')||defaultProfile();
    const bridge=this.registry.get('progressBridge');
    let next,applied,reward;
    if(bridge){
      let done;
      try{done=bridge.finishBattle(this.state,this.actions)}
      catch(err){this.resolved=false;this.game.events.emit('peren-battle-error',`Não foi possível salvar: ${err.message}. Exporte ou libere armazenamento e tente novamente.`);return false;}
      next=bridge.combatProfile();applied=done.applied;reward=this.state.status==='won'?done.result:null;
    }else{
      const done=settleBattle(profile,this.state);
      next=done.applied?done.profile:settleEscape(profile,this.state);
      applied=done.applied;reward=done.reward||null;
    }
    // The reward is already committed: never re-open settlement if UI or scene
    // teardown fails. A throwing event subscriber previously skipped scene.stop()
    // and left this.resolved=true, making the end-of-battle screen unrecoverable.
    this.reward=reward;
    let finalizationError=null;
    try{this.registry.set('combatProfile',next);this.registry.set('battleState',null);}
    catch(err){finalizationError=err;}
    try{
      const explorer=this.scene.get('ExplorationScene');
      explorer.finishCombat(this.state.status);
    }catch(err){
      finalizationError??=err;
      // Keep navigation possible even if a stale creature collider crashed.
      try{
        const explorer=this.scene.get('ExplorationScene');
        explorer.activeEncounter=null;
        explorer.registry.set('encounter',null);
        explorer.scene.resume();
      }catch(fallbackErr){console.error('Falha ao restaurar a floresta:',fallbackErr);}
    }
    try{
      this.game.events.emit('peren-battle-end',{result:this.state.status,reward:this.reward,applied,profile:next});
    }catch(err){finalizationError??=err;}
    finally{
      // Critical: cleanup must execute even when a DOM event subscriber throws.
      try{this.scene.stop();}catch(err){finalizationError??=err;}
    }
    if(finalizationError){
      console.error('Falha recuperada após encerrar combate:',finalizationError);
      try{this.game.events.emit('peren-battle-error','Combate concluído e salvo; houve falha ao atualizar a interface. Recarregue se algum comando permanecer travado.');}
      catch(err){console.error('Falha ao emitir aviso de recuperação:',err);}
    }
    return true;
  }
}
