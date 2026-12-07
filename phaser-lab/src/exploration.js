import {dungeonStatus,dungeonTraits,visibleDungeonWorld,canRevealSecret} from './dungeons.js';
import {relicTravelTraits} from './relics.js';
import {guardPolicy} from './political-gameplay.js';
import Phaser from 'phaser';
import {REFORGED,installReforgedTrees,murinLandscape,reforgedTree} from './reforged-art.js';
import {NINJA_ATLAS} from './reforged-atlas.js';
import {nearestResource,validExit,TILE,WIDTH,HEIGHT} from './world.js';
import {buildExpedition,spawnRegionalCreatures} from './regions.js';
import {installRegionTextures,installEcologyTextures,regionGroundKey,regionObstacleKey} from './region-art.js';
import {lightForClock,regionEpochState,abyssRiftTiles} from './world-epoch.js';
import {MURIN_BEASTS,monsterDecision,worldWeather,environmentAt,safeRetreat} from './encounters.js';
import {encounterKey,defaultProfile} from './combat.js';
import {harvestProximity} from './harvest-proximity.js';
import {resourceKind} from './ecology.js';
import {installBestiaryArt} from './bestiary-art.js';
import {REGIONAL_BESTIARY} from './bestiary.js';
import {trailOrientation} from './trail-orientation.js';
import {RETREAT_GRACE_MS,tickRetreatGrace,retreatGraceActive} from './retreat-grace.js';
import {sneakActive,travelSpeed} from './stealth.js';
import {travelTraits,terrainAllowed,safeLanding,resourceSignals} from './exploration-alchemy.js';
const ISOLATED_PREVIEW=import.meta.env?.VITE_PEREN_M1HF_PREVIEW!=='0';

const ASSET = './art/';
const artVariant=new URLSearchParams(location.search).get('art');
const PEREN=({'m1h':'./art-m1h/characters/peren/','m1hb':'./art-m1hb/characters/peren/','m1hc':'./art-m1hc/characters/peren/','m1hd':'./art-m1hd/characters/peren/'})[artVariant]||`${ASSET}characters/peren/`;
const MURIN = `${ASSET}regions/floresta-murin/`;
const MONSTER_ART=artVariant==='m1hf'?'./art-m1hf/monsters/':artVariant==='m1he'?'./art-m1he/monsters/':`${ASSET}monsters/`;
const directions={down:0,left:1,right:2,up:3};
const actions=['idle','walk','run','interact','gather','hurt','cast','attack'];
const directionsList=Object.keys(directions);

export class ExplorationScene extends Phaser.Scene {
  constructor(){super({key:'ExplorationScene'});this.mode='idle';this.isGathering=false;this.collected=new Set();}
  preload(){
    if(REFORGED)this.load.image('reforged-ninja',NINJA_ATLAS);
    this.load.spritesheet('peren',PEREN+'peren-atlas.png',{frameWidth:48,frameHeight:64});
    this.load.spritesheet('forest-ground',MURIN+'ground-tiles.png',{frameWidth:32,frameHeight:32});
    ['tree-0','tree-1','tree-2','herb','mushroom','stone','rune','exit','bush'].forEach(n=>this.load.image(n,MURIN+n+'.png'));
    for(const beast of MURIN_BEASTS){
      this.load.spritesheet(beast.id,`${MONSTER_ART}${beast.id}/atlas.png`,{frameWidth:64,frameHeight:64});
      this.load.image(`${beast.id}-portrait`,`${MONSTER_ART}${beast.id}/portrait.png`);
    }
  }
  create(){
    this.world=buildExpedition(this.registry.get('seed')||'murin-001');
    this.registry.set('region',this.world.region);
    this.registry.set('regionName',this.world.region.name);
    this.registry.set('regionColors',this.world.region.colors);
    const bridge=this.registry.get('progressBridge');
    this.collected=new Set(bridge?.collectedIds(this.world.seed)||[]);
    if(!this.registry.get('combatProfile'))this.registry.set('combatProfile',defaultProfile());
    this.weather=this.world.dungeon?'sereno':worldWeather(this.world.seed);
    this.activeEncounter=null;this.enemyClock=0;this.worldTimeMs=0;
    this.harvestCueSignature=undefined;
    this.registry.set('harvestCue',null);
    this.trailCellSignature=undefined;
    this.registry.set('trailCue',null);
    this.retreatGraceMs=0;this.lastGraceSeconds=0;
    this.sneakToggle=false;this.sneakingEffective=false;
    this.registry.set('sneakState',{active:false,touch:false});
    this.registry.set('retreatGrace',0);
    if(!validExit(this.world))throw new Error('Expedição sem caminho até saída');
    const world=this.world; this.registry.set('worldValid',true);
    installRegionTextures(this,world.region);installEcologyTextures(this);installBestiaryArt(this);
    this.cameras.main.setBounds(0,0,WIDTH*TILE,HEIGHT*TILE);
    this.physics.world.setBounds(0,0,WIDTH*TILE,HEIGHT*TILE);
    const reforged=REFORGED&&world.regionId==='murin'&&!world.dungeon&&this.textures.exists('reforged-ninja');
    this.registry.set('reforgedMurin',reforged);
    if(reforged){installReforgedTrees(this);murinLandscape(this,world);}
    const terrain=this.add.group();
    if(!reforged)for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
      const tile=world.ground[y][x],murin=world.regionId==='murin';
      terrain.add(this.add.image(x*TILE,y*TILE,murin?'forest-ground':regionGroundKey(world.region,tile),murin?tile:undefined).setOrigin(0).setDepth(-10));
    }
    // Foliage is visual only. Physics colliders are small trunk footprints.
    // Keeping images separate avoids StaticBody offsets turning crowns into walls.
    const colliders=this.physics.add.staticGroup();
    this.treeTrunks=[];
    for(const obj of world.obstacles){
      const x=(obj.x+.5)*TILE,y=(obj.y+.5)*TILE;
      const tree=obj.kind==='tree';
      const art=world.regionId==='murin'?(tree?`tree-${obj.variant}`:'stone'):regionObstacleKey(world.region,obj.kind);
      if(reforged&&tree)reforgedTree(this,x,y,obj.variant);
      else this.add.image(x,y,art)
        .setOrigin(.5,tree?.91:.88).setDepth(y+(tree?6:0));
      const trunk=colliders.create(x,y+(tree?-2:-5),'stone');
      trunk.setDisplaySize(tree?14:22,tree?14:14).setVisible(false);
      trunk.refreshBody();
      if(tree)this.treeTrunks.push({id:obj.id,x,y,collider:trunk});
    }
    // Static blockers over water, invisible. Sprite art remains in the ground layer.
    const blockers=this.physics.add.staticGroup();
    for(const pos of world.blocked){if(world.obstacles.some(o=>`${o.x},${o.y}`===pos))continue;const [x,y]=pos.split(',').map(Number);
      const obj=blockers.create((x+.5)*TILE,(y+.5)*TILE,'forest-ground',7).setVisible(false);
      obj.body.setSize(TILE,TILE);obj.refreshBody();
    }
    this.resources=new Map();
    for(const node of world.nodes){if(this.collected.has(node.id))continue;const kind=resourceKind(node,world),texture=['herb','mushroom'].includes(kind)?node.sprite:'eco-'+kind;const s=this.add.image((node.x+.5)*TILE,(node.y+.5)*TILE,texture).setDepth(node.y*TILE+16);if(node.secret)s.setVisible(Boolean(canRevealSecret(bridge?.state?.alchemy?.field)));this.resources.set(node.id,s)}
    const ex=world.exit;const marker=this.add.image((ex.x+.5)*TILE,(ex.y+.5)*TILE,'exit').setDepth(ex.y*TILE+15);
    this.tweens.add({targets:marker,alpha:.55,duration:850,yoyo:true,repeat:-1});
    this.animsForPeren();
    const spawn=world.entry;this.player=this.physics.add.sprite((spawn.x+.5)*TILE,(spawn.y+.5)*TILE,'peren',0);
    this.player.setSize(20,14).setOffset(14,47).setCollideWorldBounds(true).setMaxVelocity(210);
    this.player.setDrag(500);this.direction='right';this.currentAnimation='';
    this.alchemyTraits=dungeonTraits(relicTravelTraits(travelTraits(bridge?.state?.alchemy?.field),bridge?.state?.equip?.relic),this.world);this.lastSafe={x:this.player.x,y:this.player.y};
    this.physics.add.collider(this.player,colliders,undefined,()=>!this.alchemyTraits.fly);
    this.physics.add.collider(this.player,blockers,undefined,()=>!this.alchemyTraits.fly&&!this.alchemyTraits.swim);
    this.alchemyMarkers=this.add.graphics().setDepth(9000);
    this.createBeasts(colliders,blockers);
    this.cameras.main.startFollow(this.player,true,.10,.10);
    this.cameras.main.setZoom(reforged?1.65:1.4);
    this.key=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT,E,SPACE,ESC,C');
    // A joystick is drawn in fixed HTML, outside the zoomed camera.
    this.joy={x:0,y:0,active:false};this.gamepadInput={move:{x:0,y:0},sprint:false,sneak:false};
    this.registry.set('collected',{});this.registry.set('atExit',false);
    this.registry.set('status',this.weather==='neblina'?`Névoa em ${world.region.name}. Avance com cautela.`:`${world.region.name} · ${world.region.subtitle}.`);
    this.registry.set('beastCount',this.beasts.length);this.registry.set('weather',this.weather);this.registry.set('threat','Patrulhas distantes');
    // M1h-F.8: display-only conditions, never persisted or used as AI input.
    this.fieldSignature='';
    this.registry.set('fieldSignals',{cover:false,wet:false,sprint:false,weather:this.weather,detected:0,investigating:0});
    this.registry.set('ready',true);
    // a few subtle environmental motes, spatial and not interactive
    const motes=this.add.particles(0,0,'rune',{x:{min:0,max:WIDTH*TILE},y:{min:0,max:HEIGHT*TILE},scale:{start:.08,end:0},alpha:{start:.32,end:0},lifespan:1800,frequency:400,quantity:1,blendMode:'ADD'}).setDepth(1000);
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)motes.stop();
    // Overworld nightfall and historical scenery are read from the persisted
    // world clock. They never alter collision, loot, combat or the save.
    this.epochRifts=[];this.epochRiftState='';this.worldEpochLight='';
    this.timeShade=this.add.rectangle(WIDTH*TILE/2,HEIGHT*TILE/2,WIDTH*TILE,HEIGHT*TILE,0x081326,0).setDepth(10000);
    this.updateEpochVisuals();
    const arrivingFromTravel=this.registry.get('regionTransitionInProgress')===true;
    this.registry.set('regionTransitionInProgress',false);
    if(!arrivingFromTravel&&!document.getElementById('hub').hidden)this.scene.pause();
  }
  updateEpochVisuals(){
    const bridge=this.registry.get('progressBridge');
    if(!bridge)return;
    const light=lightForClock(bridge.clock);
    const flags=bridge.historicalFlags;
    const local=regionEpochState(this.world.regionId,bridge.clock,flags);
    const phaseKey=light.phase+':'+light.dimension+':'+(local.invaded?'invadido':'normal');
    if(this.worldEpochLight!==phaseKey){
      this.worldEpochLight=phaseKey;
      // A mild crimson tint replaces the usual blue night only in the
      // post-983 Abyss. The effect is visual, not an invented damage mechanic.
      this.timeShade.setFillStyle(local.invaded?0x3b081d:0x081326,1);
      this.timeShade.setAlpha(light.alpha);
      this.registry.set('worldLightPhase',light.label);
    }
    const stateKey=local.invaded?'post-983':'pre-983';
    if(this.epochRiftState!==stateKey){
      for(const g of this.epochRifts)g.destroy();
      this.epochRifts=[];this.epochRiftState=stateKey;
      if(local.invaded){
        for(const tile of abyssRiftTiles(this.world)){
          const x=(tile.x+.5)*TILE,y=(tile.y+.5)*TILE;
          const crack=this.add.graphics().setPosition(x,y).setDepth(y+15);
          crack.fillStyle(0x6c092c,.52).fillEllipse(0,-14,22,45);
          crack.lineStyle(2,0xff7290,.9).strokeEllipse(0,-14,22,45);
          crack.lineStyle(2,0xf43f67,.8).lineBetween(-6,-24,4,-36);
          crack.lineStyle(1,0xfac5be,.75).lineBetween(5,-11,-3,1);
          this.epochRifts.push(crack);
        }
      }
      this.registry.set('worldEpochState',local);
    }
  }
  animsForPeren(){
    for(const [dir,di] of Object.entries(directions))for(const [ai,act] of actions.entries()){
      const key=`peren-${dir}-${act}`;
      if(this.anims.exists(key))continue;
      this.anims.create({key,frames:this.anims.generateFrameNumbers('peren',{start:di*32+ai*4,end:di*32+ai*4+3}),frameRate:{idle:3,walk:8,run:12,interact:6,gather:6,hurt:6,cast:8,attack:10}[act],repeat:['idle','walk','run'].includes(act)?-1:0});
    }
  }
  playState(act){const key=`peren-${this.direction}-${act}`;if(this.currentAnimation!==key){this.currentAnimation=key;this.player.anims.play(key,true)}}
  createBeasts(colliders,blockers){
    const claims=this.registry.get('combatProfile')?.claims||{};
    const status=this.world.dungeon?dungeonStatus(this.registry.get('progressBridge').read(),this.world.dungeon):null;
    this.beasts=spawnRegionalCreatures(this.world).filter(monster=>status?!status.won:!claims[encounterKey(this.world.seed,monster.instanceId)]).map(monster=>{
      if(status)monster.instanceId=status.instanceId;
      const spr=this.physics.add.sprite(monster.x,monster.y,monster.type,0);
      spr.setCollideWorldBounds(true).setSize(25,18).setOffset(20,38).setMaxVelocity(95);
      spr.setDepth(spr.y+28);
      if(this.world.regionId!=='murin'&&!REGIONAL_BESTIARY[monster.type])spr.setTint(Number.parseInt(this.world.region.colors[6].slice(1),16));
      this.physics.add.collider(spr,colliders);this.physics.add.collider(spr,blockers);
      for(const [ai,act] of ['idle','walk','alert','attack','hurt','retreat','death'].entries()){
        const key=`${monster.type}-${act}`;
        if(!this.anims.exists(key))this.anims.create({key,
          frames:this.anims.generateFrameNumbers(monster.type,{start:ai*4,end:ai*4+3}),
          frameRate:{idle:3,walk:7,alert:6,attack:10,hurt:8,retreat:8,death:6}[act],
          repeat:['idle','walk','alert','retreat'].includes(act)?-1:0});
      }
      spr.anims.play(`${monster.type}-idle`);
      const bar=this.add.graphics().setDepth(5000);
      return {...monster,sprite:spr,bar};
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
      for(const beast of this.beasts){beast.sprite?.destroy();beast.bar?.destroy();}
    });
  }
  updateBeasts(delta,time){
    if(!this.beasts||this.activeEncounter)return;
    const player={x:this.player.x,y:this.player.y};
    const running=this.key.SHIFT.isDown||this.sprintTouch||this.gamepadInput?.sprint;
    const sneaking=ISOLATED_PREVIEW&&Boolean(this.sneakingEffective);
    // Movement, not merely a held sprint key, makes audible footsteps.
    const moving=Math.hypot(this.player.body?.velocity?.x||0,this.player.body?.velocity?.y||0)>40;
    const traits=this.alchemyTraits||travelTraits();
    const noise=ISOLATED_PREVIEW&&Boolean(running&&moving&&!traits.fly);
    let highest=0,investigating=0,heardCount=0;
    for(let i=0;i<this.beasts.length;i++){
      const beast=this.beasts[i];const spr=beast.sprite;
      const politics=guardPolicy(this.registry.get('progressBridge')?.state,this.world.regionId,beast.type);
      const decision=monsterDecision(this.world,beast,player,Math.min(100,delta),{politics,sprint:running,sneak:sneaking,noise,weather:this.weather,time,invisible:traits.invisible,stealth:traits.stealth});
      Object.assign(beast,decision.next);
      if(decision.detected)highest++;
      if(decision.heard)heardCount++;
      if(beast.state==='investigacao')investigating++;
      // Preview-only contact shield: the beasts still perceive and pursue normally.
      if(decision.encounter && !(ISOLATED_PREVIEW && retreatGraceActive(this.retreatGraceMs))){this.openEncounter(beast);return;}
      const target=beast.target;
      const walk=target?Math.hypot(target.x-spr.x,target.y-spr.y):0;
      const speed=beast.state==='perseguicao'?beast.speed*1.15:beast.state==='retirada'?beast.speed*.85:beast.speed*.65;
      if(target&&walk>8){spr.setVelocity((target.x-spr.x)/walk*speed,(target.y-spr.y)/walk*speed);}else spr.setVelocity(0,0);
      const wanted=beast.state==='perseguicao'?'alert':beast.state==='retirada'?'retreat':walk>8?'walk':'idle';
      const anim=`${beast.type}-${wanted}`;
      if(spr.anims.currentAnim?.key!==anim)spr.anims.play(anim,true);
      spr.setFlipX(target?.x<spr.x);spr.setDepth(spr.y+28);
      beast.x=spr.x;beast.y=spr.y;
      const bar=beast.bar;bar.clear();
      // The red alert rune appears only when the creature perceives Peren.
      if(beast.state==='perseguicao'){
        bar.fillStyle(0x11151a,.82);bar.fillRoundedRect(spr.x-14,spr.y-39,28,5,2);
        bar.fillStyle(0xe99d68,1);bar.fillRoundedRect(spr.x-13,spr.y-38,26,3,1);
      }
    }
    const label=highest?`${highest} criatura(s) perceberam Peren`:heardCount?`${heardCount} criatura(s) ouviram passos`:'Patrulhas distantes';
    if(this.registry.get('threat')!==label)this.registry.set('threat',label);
    // Uses precisely the environment and sprint boolean passed to canDetect().
    const env=environmentAt(this.world,player.x,player.y);
    const signals={cover:env.cover,wet:env.wet,sprint:Boolean(running),sneak:Boolean(sneaking),weather:this.weather,detected:highest,investigating,heard:heardCount,invisible:traits.invisible,alchemyStealth:traits.stealth,flight:traits.fly,swim:traits.swim};
    const signature=JSON.stringify(signals);
    if(signature!==this.fieldSignature){this.fieldSignature=signature;this.registry.set('fieldSignals',signals);}
  }
  openEncounter(beast){
    if(this.activeEncounter)return;
    this.activeEncounter=beast;
    this.player.setVelocity(0,0);beast.sprite.setVelocity(0,0);
    this.registry.set('status',`Encontro: ${beast.name}. É possível observar ou recuar.`);
    this.registry.set('encounter',{id:beast.instanceId,type:beast.type,name:beast.name,behavior:beast.behavior});
    this.game.events.emit('peren-encounter',this.registry.get('encounter'));
    this.scene.pause();
  }
  fightEncounter(){
    const beast=this.activeEncounter;
    if(!beast||this.scene.isActive('BattleScene'))return false;
    this.registry.set('encounter',null);
    const key=encounterKey(this.world.seed,beast.instanceId);
    const bridge=this.registry.get('progressBridge');if(bridge)this.registry.set('combatProfile',bridge.combatProfile());
    this.scene.launch('BattleScene',{beast:{type:beast.type,name:beast.name,instanceId:beast.instanceId},key});
    return true;
  }
  beginRetreatGrace(){
    if(!ISOLATED_PREVIEW)return;
    this.retreatGraceMs=RETREAT_GRACE_MS;
    this.lastGraceSeconds=Math.ceil(RETREAT_GRACE_MS/1000);
    this.registry.set('retreatGrace',this.retreatGraceMs);
  }
  finishCombat(outcome){
    const beast=this.activeEncounter;
    if(!beast){this.scene.resume();return false;}
    if(outcome==='won'){
      beast.sprite?.destroy();beast.bar?.destroy();
      this.beasts=this.beasts.filter(b=>b!==beast);
      this.registry.set('beastCount',this.beasts.length);
      this.registry.set('status',`${beast.name} foi derrotado. Os materiais estão no inventário de Peren.`);
    }else{
      const safe=safeRetreat(this.world,{x:this.player.x,y:this.player.y},beast,this.beasts.filter(b=>b!==beast));
      this.player.body.reset(safe.x,safe.y);
      if(this.world.dungeon)beast.instanceId=dungeonStatus(this.registry.get('progressBridge').read(),this.world.dungeon).instanceId;
      beast.cooldown=14000;beast.state='retirada';beast.lastSeen=null;
      beast.sprite.body.reset(beast.sprite.x,beast.sprite.y);
      this.beginRetreatGrace();
      this.registry.set('status',outcome==='fled'?'Peren escapou. Nenhuma recompensa concedida.':'Peren foi resgatado. Nenhuma recompensa concedida.');
    }
    this.activeEncounter=null;
    this.registry.set('encounter',null);
    this.scene.resume();return true;
  }
  retreatEncounter(){
    const beast=this.activeEncounter;if(!beast)return false;
    const safe=safeRetreat(this.world,{x:this.player.x,y:this.player.y},beast,this.beasts.filter(b=>b!==beast));
    this.player.body.reset(safe.x,safe.y);
    beast.cooldown=10000;beast.state='retirada';beast.lastSeen=null;
    beast.sprite.body.reset(beast.sprite.x,beast.sprite.y);
    this.beginRetreatGrace();
    this.activeEncounter=null;
    this.registry.set('encounter',null);
    this.registry.set('status',`Você recuou de ${beast.name}. Nenhum XP, ouro ou loot foi concedido.`);
    this.scene.resume();return true;
  }
  updateTrailCue(){
    // Orientation only updates when Peren crosses a map tile or the exit
    // threshold. No trail scan in every 60fps frame.
    const px=this.player?.x,py=this.player?.y;
    if(!Number.isFinite(px)||!Number.isFinite(py))return;
    const e=this.world.exit,nearExit=Math.hypot((e.x+.5)*TILE-px,(e.y+.5)*TILE-py)<40;
    const tileKey=`${Math.floor(px/TILE)}:${Math.floor(py/TILE)}:${Number(nearExit)}`;
    if(tileKey===this.trailCellSignature)return;
    this.trailCellSignature=tileKey;
    this.registry.set('trailCue',trailOrientation(this.world,px,py));
  }
  updateHarvestCue(){
    // Match collect() exactly: one nearest uncollected resource within 57px.
    const cue=harvestProximity(visibleDungeonWorld(this.world,this.registry.get('progressBridge')?.state?.alchemy?.field),this.player?.x,this.player?.y,this.collected,this.isGathering);
    const signature=cue?`${cue.nodeId}:${cue.name}:${cue.count}`:'';
    if(this.harvestCueSignature!==signature){
      this.harvestCueSignature=signature;
      this.registry.set('harvestCue',cue);
    }
  }
  collect(){
    // A paused expedition or pending encounter must not accept stale field input.
    if(this.activeEncounter||!this.scene.isActive()||this.isGathering)return;
    const n=nearestResource(visibleDungeonWorld(this.world,this.registry.get('progressBridge')?.state?.alchemy?.field),this.player.x,this.player.y,this.collected);
    if(!n){this.registry.set('status','Aproxime-se de um recurso do terreno.');return}
    if(n.guarded&&!dungeonStatus(this.registry.get('progressBridge').read(),this.world.dungeon).won){this.registry.set('status','O guardião protege o depósito.');return;}
    this.isGathering=true;this.player.setVelocity(0,0);this.playState('gather');
    this.player.once(Phaser.Animations.Events.ANIMATION_COMPLETE,()=>{
      if(this.collected.has(n.id)){this.isGathering=false;return}
      const bridge=this.registry.get('progressBridge');
      let receipt=null;if(bridge){try{receipt=bridge.execute({type:'collect',seed:this.world.seed,nodeId:n.id,world:this.world}).result;
         this.registry.set('combatProfile',bridge.combatProfile());this.game.events.emit('peren-progress-change',bridge.read());
       }catch(err){this.registry.set('status','Coleta não salva: '+err.message);this.game.events.emit('peren-progress-error',err.message);this.isGathering=false;return}}
      this.collected.add(n.id);
      const bag={...this.registry.get('collected')};bag[n.itemId]=(bag[n.itemId]||0)+n.count;
      this.registry.set('collected',bag);
      this.registry.set('status',`+${n.count} ${n.name}`+(receipt?.damage?' · Armadilha: -'+receipt.damage+' PV':receipt?.disarmed?' · Armadilha neutralizada':''));
      const s=this.resources.get(n.id);if(s){this.tweens.add({targets:s,y:s.y-20,alpha:0,duration:300,onComplete:()=>s.destroy()})}
      this.isGathering=false;
    });
  }
  command(action){
    if(action==='gather')this.collect();
    if(action==='sneak'&&ISOLATED_PREVIEW)this.sneakToggle=!this.sneakToggle;
    if(action==='sprint'){this.sprintTouch=true;if(ISOLATED_PREVIEW)this.sneakToggle=false;}
    if(action==='walk')this.sprintTouch=false;
  }
  update(_t,delta){
    if(!this.player)return;
    // 1 real second = 1 in-world minute. Only the actively running Carcaça
    // scene advances; menus, combat and tab suspension never create catch-up.
    // Batch 3 minutes per atomic save to avoid one storage write per frame.
    if(!this.isGathering&&!this.activeEncounter&&!this.registry.get('battleState')){
      this.worldTimeMs+=Math.min(Math.max(0,delta),250);
      if(this.worldTimeMs>=3000){
        const minutes=Math.min(15,Math.floor(this.worldTimeMs/1000));
        this.worldTimeMs-=minutes*1000;
        const bridge=this.registry.get('progressBridge');
        try{
          const tx=bridge?.execute({type:'passTime',minutes});
          if(tx?.applied){
            this.registry.set('combatProfile',bridge.combatProfile());
            this.updateEpochVisuals();
            this.game.events.emit('peren-world-clock',{clock:tx.next.worlds.clock,alive:tx.next.character.survival.alive});
            const newest=tx.next.character.journal[0]||'';
            if(newest.includes('MARCO HISTÓRICO'))this.registry.set('status',newest);
          }
        }catch(error){this.game.events.emit('peren-progress-error',error.message);this.scene.pause();return;}
      }
    }
    if(ISOLATED_PREVIEW && retreatGraceActive(this.retreatGraceMs)){
      this.retreatGraceMs=tickRetreatGrace(this.retreatGraceMs,delta);
      const seconds=Math.ceil(this.retreatGraceMs/1000);
      if(seconds!==this.lastGraceSeconds){
        this.lastGraceSeconds=seconds;
        this.registry.set('retreatGrace',this.retreatGraceMs);
      }
    }
    const progress=this.registry.get('progressBridge')?.state,field=progress?.alchemy?.field,previous=this.alchemyTraits;
    this.alchemyTraits=dungeonTraits(relicTravelTraits(travelTraits(field),progress?.equip?.relic),this.world);
    const traits=this.alchemyTraits,px=this.player.x,py=this.player.y;
    if((previous?.swim&&!traits.swim||previous?.fly&&!traits.fly)&&!terrainAllowed(this.world,Math.floor(px/TILE),Math.floor(py/TILE),traits)){
      const safe=safeLanding(this.world,px,py,this.lastSafe);if(safe){this.player.body.reset(safe.x,safe.y);this.registry.set('status','O efeito de travessia terminou. Peren retornou ao último terreno seguro.');}
    }
    if(terrainAllowed(this.world,Math.floor(this.player.x/TILE),Math.floor(this.player.y/TILE)))this.lastSafe={x:this.player.x,y:this.player.y};
    this.player.setAlpha(traits.invisible ? .42 : 1);
    this.player.setMaxVelocity(Math.ceil(210*traits.speedFactor*(this.world.ground[Math.floor(py/TILE)]?.[Math.floor(px/TILE)]===7?(traits.swimSpeed||1):1)));
    this.alchemyMarkers.clear();
    const revealField=this.registry.get('progressBridge')?.state?.alchemy?.field;
    if(this.world.dungeon)for(const n of this.world.nodes)if(n.secret&&!this.collected.has(n.id))this.resources.get(n.id)?.setVisible(Boolean(canRevealSecret(revealField)));
    for(const node of resourceSignals(visibleDungeonWorld(this.world,revealField),this.player.x,this.player.y,this.collected,traits)){
      this.alchemyMarkers.lineStyle(1.5,0x8fe6c8,.75);this.alchemyMarkers.strokeCircle((node.x+.5)*TILE,(node.y+.5)*TILE,13);
    }
    this.updateHarvestCue();
    this.updateTrailCue();
    if(this.isGathering||this.activeEncounter)return;
    if(Phaser.Input.Keyboard.JustDown(this.key.E)||Phaser.Input.Keyboard.JustDown(this.key.SPACE)){this.collect();return}
    let x=0,y=0;
    if(this.key.A.isDown||this.key.LEFT.isDown)x--;if(this.key.D.isDown||this.key.RIGHT.isDown)x++;
    if(this.key.W.isDown||this.key.UP.isDown)y--;if(this.key.S.isDown||this.key.DOWN.isDown)y++;
    x+=this.joy.active?this.joy.x:0;y+=this.joy.active?this.joy.y:0;
    x+=this.gamepadInput?.move?.x||0;y+=this.gamepadInput?.move?.y||0;
    const n=Math.hypot(x,y);const sprint=this.sprintTouch||this.key.SHIFT.isDown||this.gamepadInput?.sprint;
    const sneak=ISOLATED_PREVIEW&&sneakActive({touch:this.sneakToggle,keyboard:this.key.C.isDown,gamepad:this.gamepadInput?.sneak,sprint});
    if(sneak!==this.sneakingEffective || this.registry.get('sneakState')?.touch!==this.sneakToggle){
      this.sneakingEffective=sneak;
      this.registry.set('sneakState',{active:sneak,touch:this.sneakToggle});
    }
    // Crouch costs movement speed and reduces the real AI detection range.
    const env=environmentAt(this.world,this.player.x,this.player.y);
    const speed=(ISOLATED_PREVIEW?travelSpeed({sprint,sneak,wet:env.wet&&!traits.fly&&!traits.swim}):(sprint?205:135)*(env.wet&&!traits.fly&&!traits.swim ? .78 : 1))*traits.speedFactor;
    const vx=n>0?x/n*speed:0,vy=n>0?y/n*speed:0;
    // Accelerator keeps movement fluid without grid snapping.
    const k=Math.min(1,delta*.012);
    this.player.setVelocity(Phaser.Math.Linear(this.player.body.velocity.x,vx,k),Phaser.Math.Linear(this.player.body.velocity.y,vy,k));
    if(n>.12){this.direction=Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up';this.playState(sprint?'run':'walk')}
    else this.playState('idle');
    this.player.setDepth(this.player.y+24);
    this.updateBeasts(delta,_t);
    const e=this.world.exit;if(Math.hypot((e.x+.5)*TILE-this.player.x,(e.y+.5)*TILE-this.player.y)<40){this.registry.set('status',`Saída de ${this.world.region.name} alcançada. Retorne a ${this.registry.get('progressBridge')?.state?.city||'cidade'}.`);this.registry.set('atExit',true)}
    else if(this.registry.get('atExit'))this.registry.set('atExit',false);
  }
}
