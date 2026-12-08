import test from 'node:test';
import assert from 'node:assert/strict';
import {spatialTarget} from '../src/reforged-menu-navigation.js';
const rect=(x,y,width=40,height=30)=>({x,y,width,height});
test('D-pad selects the nearest aligned control, not the nearest diagonal',()=>{
 const origin=rect(100,100);
 assert.equal(spatialTarget(origin,[rect(130,140),rect(100,180),rect(100,0)],'down'),1);
 assert.equal(spatialTarget(origin,[rect(180,100),rect(135,160),rect(0,100)],'right'),0);
});
test('all four directions respect the correct half-plane',()=>{
 const origin=rect(100,100),options=[rect(100,20),rect(20,100),rect(100,180),rect(180,100)];
 for(const [d,i] of Object.entries({up:0,left:1,down:2,right:3}))assert.equal(spatialTarget(origin,options,d),i);
});
test('no candidate does not wrap into another row or activate a control',()=>{
 assert.equal(spatialTarget(rect(50,50),[rect(100,50),rect(50,50)],'left'),-1);
 assert.equal(spatialTarget(rect(50,50),[],'up'),-1);
});
