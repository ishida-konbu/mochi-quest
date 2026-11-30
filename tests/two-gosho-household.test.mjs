import test from 'node:test';
import assert from 'node:assert/strict';
import { GOSHO_GATE, goshoGatePosts } from '../two/gosho-layout.js';
import { GOSHO_DOOR, GOSHO_LAWN, goshoGardenPlay, goshoGateGuardPose,
  goshoGateLeaves, goshoGateOpenness } from '../two/gosho-household-layout.js';
import { staticVolumeAt, terrainContactHeight, waterSurfaceAt } from '../two/terrain.js';
import { DAY_MINUTES, SECONDS_PER_MINUTE } from '../two/world-clock.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const fromHinge=(leaf,u,v=0)=>({
  x:leaf.hinge.x+u*Math.cos(leaf.yaw)+v*Math.sin(leaf.yaw),
  z:leaf.hinge.z-u*Math.sin(leaf.yaw)+v*Math.cos(leaf.yaw),
});

test('the Gosho gate swings open at dawn and shuts at night on the same hinges every day',()=>{
  const schedule=[[359,0],[360,0],[362,.5],[364,1],[720,1],[1136,1],[1138,.5],[1140,0],[1260,0]];
  for(const [minute,open] of schedule){
    assert.equal(goshoGateOpenness(minute),open);
    assert.equal(goshoGateOpenness(DAY_MINUTES+minute),open);
    for(const leaf of goshoGateLeaves(GOSHO_GATE,minute)){
      const local=-leaf.side*leaf.halfWidth;
      assert.ok(distance(leaf,fromHinge(leaf,local))<1e-10);
      assert.ok(Math.abs(leaf.angle+leaf.side*Math.PI/2*open)<1e-10);
      assert.ok(Math.abs(leaf.hinge.x-GOSHO_GATE.x)<1e-10);
      assert.equal(leaf.hinge.z,GOSHO_GATE.z-leaf.side*GOSHO_GATE.opening/2);
      assert.equal(leaf.bottom,GOSHO_DOOR.bottom);
      assert.equal(leaf.top,GOSHO_DOOR.top);
    }
  }
  const shut=goshoGateLeaves(GOSHO_GATE,1260).map(l=>fromHinge(l,-l.side*2*l.halfWidth));
  assert.ok(distance(...shut)<.05,'closed meeting stiles leave only a narrow seam');
  const folded=goshoGateLeaves(GOSHO_GATE,720);
  assert.ok(folded.every(l=>l.x<GOSHO_GATE.x-1.8 && l.z===l.hinge.z));
  assert.ok(GOSHO_DOOR.top<GOSHO_GATE.head,'door volume stays below the gate arch');
});

test('both guards work the actual ring locations from the street face and stand outside through the closed night',()=>{
  for(const minute of [355,359,360,362,364,367,720,1131,1134,1136,1138,1140,1144,1146]){
    const states=goshoGateLeaves(GOSHO_GATE,minute).map(leaf=>{
      const guard=goshoGateGuardPose(GOSHO_GATE,leaf,minute);
      if(minute===720)assert.ok(guard.x<GOSHO_GATE.x);
      if(minute===355 || minute===1146)assert.ok(guard.x>GOSHO_GATE.x+4);
      assert.ok(distance(guard.handle,fromHinge(leaf,-leaf.side*2*leaf.halfWidth*GOSHO_DOOR.handleAlong,.16))<1e-10);
      if([360,362,364,1136,1138,1140].includes(minute)){
        assert.equal(guard.contact,1);
        assert.ok(distance(guard,guard.handle)<.45);
      }
      if([720,1146].includes(minute))assert.equal(guard.contact,0);
      return guard;
    });
    assert.ok(distance(...states)>.73,'the two guards occupy separate sides of the gate');
  }
  for(const minute of [0,90,354,1145,1260,1439,1441,1440+1260]){
    for(const leaf of goshoGateLeaves(GOSHO_GATE,minute)){
      const guard=goshoGateGuardPose(GOSHO_GATE,leaf,minute);
      assert.ok(guard.x>GOSHO_GATE.x+4 && Math.abs(guard.z-GOSHO_GATE.z)>5);
    }
  }
  const posts=goshoGatePosts();
  for(const [start,end] of [[355,369],[1131,1145]])for(let minute=start;minute<end;minute+=.05){
    for(const leaf of goshoGateLeaves(GOSHO_GATE,minute)){
      const guard=goshoGateGuardPose(GOSHO_GATE,leaf,minute);
      assert.ok(posts.every(post=>distance(post,guard)-post.radius>.50),'stays clear of the gate pillars');
      const y=terrainContactHeight(guard.x,guard.z)+.045;
      assert.equal(staticVolumeAt(guard.x,guard.z,y,.34,1.8,true),false,'clears their broad stone feet');
    }
  }
});

test('the town children play safely on the lawn and leave it before the doors close',()=>{
  for(const minute of [330,360,1136,1260,DAY_MINUTES+354])
    assert.deepEqual(goshoGardenPlay(minute),{children:[],ball:null});
  for(const minute of [366,378.99,1122,1134.99]){
    const {children,ball}=goshoGardenPlay(minute);
    assert.equal(children.length,3);
    assert.equal(ball,null);
    assert.ok(children.every(p=>p.x>100 && p.x<136 && p.z> -850));
  }
  assert.ok(goshoGardenPlay(366).children.every(p=>p.x>GOSHO_GATE.x));
  assert.ok(goshoGardenPlay(369.3).children.every(p=>Math.abs(p.z-GOSHO_GATE.z)<1.1));
  assert.ok(goshoGardenPlay(1134.99).children.every(p=>p.x>GOSHO_GATE.x));
  for(let minute=480;minute<531;minute+=.05){
    const {children,ball}=goshoGardenPlay(minute);
    assert.ok(children.every(p=>Math.hypot((p.x-GOSHO_LAWN.x)/GOSHO_LAWN.width,
      (p.z-GOSHO_LAWN.z)/GOSHO_LAWN.depth)<1 && p.scale<.70));
    assert.ok(children.every((p,i)=>children.every((q,j)=>i===j||distance(p,q)>3)));
    assert.ok(ball.h>.45 && ball.h<1.60);
    assert.ok(ball.x>100 && ball.x<120);
  }
  for(const [start,end] of [[366,382],[1122,1135]])for(let minute=start;minute<end;minute+=.05){
    for(const child of goshoGardenPlay(minute).children){
      const y=terrainContactHeight(child.x,child.z)+child.hop+.035;
      assert.ok(y>waterSurfaceAt(child.x,child.z));
      assert.equal(staticVolumeAt(child.x,child.z,y,.35*child.scale,1.6*child.scale,true),false,
        'the route from the town stays free of the door frame and dry');
    }
  }
  const playStarts=379;
  for(let pass=1;pass<10;pass++){
    const at=playStarts+pass*5.60/SECONDS_PER_MINUTE;
    const before=goshoGardenPlay(at-.00005).ball,after=goshoGardenPlay(at+.00005).ball;
    assert.ok(distance(before,after)<.012,'the handoff keeps the ball in the same place');
  }
});
