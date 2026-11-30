import {todaijiPose} from './todaiji-geography.js';
import {KYO_MARKET} from './kyo-layout.js';
import {RICE_SHOP} from './living-layout.js';
import {MARKET_STALLS} from './terrain.js';

const turn = Math.PI / 8;
// A straight row follows the edge of the clearing. The middle seller of a
// three-shop row receives orders. Local +Z faces the customer.
function row(x,z,bearing,offsets) {
  const yaw=bearing*turn;
  return offsets.map(u=>[x+u*Math.cos(yaw),z-u*Math.sin(yaw),yaw]);
}
const pair=[-2.35,2.35], three=[0,-4.7,4.7];
export const MARKET_LOTS={
  river:[[-13,83,3*turn],[-15,87,3*turn]],
  shrine:row(-159,-74,4,pair),
  market:[MARKET_STALLS[0],MARKET_STALLS[1],[1,-46,0],[-3.5,-46,0],[-8,-46,0]],
  spring:[[170,-155,2*turn],[175,-149,6*turn],[172,-159,2*turn]],
  terraces:[[RICE_SHOP.x,RICE_SHOP.z,0],[141,84.5,Math.PI],[146,84.5,Math.PI]],
  coast:row(-140,101,0,pair),
  snow:row(703,-1114,8,pair),
  autumn:row(309,-54,-4,pair),
  moon:row(-85,303,1,pair),
  dawn:row(292,169,-2,pair),
  kyo:[[KYO_MARKET.x,KYO_MARKET.z-1.65,0],[256,-853.8,0],[251,-853.8,0],[247,-855.7,Math.PI/2],[247,-860.7,Math.PI/2]],
  peach:row(-778,-174,-8,pair),
  ryugu:[[-692,285,Math.PI],[-697.5,282.7,Math.PI/2],[-697.5,277.8,Math.PI/2],[-686.8,285,Math.PI],[-681.6,285,Math.PI]],
  todaiji:row(441,859,-4,three).map(pose=>todaijiPose(...pose)),
  // The lacquer awning steps back from the wedding porter's worktable.
  inari:[[432,-409,Math.PI],[436.7,-407.7,Math.PI],[427.3,-409,Math.PI]],
  tsuruga:row(337,-1447,-4,three),
  sakai:[[-194,-606,0],[-191,-609,2*turn],[-196,-602,Math.PI]],
};
