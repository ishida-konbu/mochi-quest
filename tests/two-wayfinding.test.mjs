import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../two/game.js';
import { ISE_ARRIVAL } from '../two/ise-shrine-layout.js';
import { BOUND, groundHeight, waterSurfaceAt } from '../two/terrain.js';
import { todaijiPoint } from '../two/todaiji-geography.js';
import { atlasDestinations } from '../two/atlas-destinations.js';
import { guideBearing, mapPoint, restoreMapGoal, savedMapGoal } from '../two/wayfinding.js';
import { normalizeMiniMap, waypointRotation } from '../two/mini-map.js';
import { decodeTransfer, transferURL, PAGES_ORIGIN, WORKER_ORIGIN } from '../two/journey-transfer.js';

test('the pointing mochi follows camera-relative movement in all eight directions and across the seam', () => {
  const player = { x: 0, z: 0 };
  const poses = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
  for (const [i, pose] of poses.entries()) {
    const angle = i * Math.PI / 4;
    const place = { x: 10 * Math.sin(angle), z: -10 * Math.cos(angle) };
    assert.equal(guideBearing(player, place, 0).pose, pose);
    assert.equal(guideBearing(player, place, Math.PI / 2).pose, poses[(i + 2) % 8]);
  }
  const across = guideBearing({ x: BOUND - 2, z: 0 }, { x: -BOUND + 3, z: 0 }, 0);
  assert.equal(across.pose, 'e');
  assert.equal(across.distance, 5);
  assert.equal(guideBearing(player, player, 0, 1).pose, 'arrived');
  assert.equal(guideBearing(player, player, 0, 12).label, '真上');
  assert.equal(guideBearing(player, player, 0, -12).label, '真下');
});

test('a waypoint stays at twelve o’clock on the small map, including across the world seam', () => {
  const player = { x: 26, z: -70 };
  for (const [east, south] of [[0, -7], [5, -5], [7, 0], [5, 5], [0, 7], [-5, 5], [-7, 0], [-5, -5]]) {
    const angle = waypointRotation(player, { x: player.x + east, z: player.z + south });
    assert.ok(Math.abs(east * Math.cos(angle) - south * Math.sin(angle)) < 1e-10);
    assert.ok(east * Math.sin(angle) + south * Math.cos(angle) < 0);
  }
  assert.equal(waypointRotation({ x: BOUND - 2, z: 0 }, { x: -BOUND + 3, z: 0 }), -Math.PI / 2);
  assert.equal(waypointRotation(player, player, .75), .75);
  assert.equal(waypointRotation(player, null, .75), 0);
  for (const old of [undefined, {}, { goalUp: 'false' }]) assert.equal(normalizeMiniMap(old).goalUp, false);
});

test('new and old map goals reopen at surveyed positions, and a custom pin retains its exact location on transfer', () => {
  const game = createGame();
  const destinations = atlasDestinations(game.state);
  assert.equal(new Set(destinations.map(place => place.id)).size, destinations.length);
  assert.equal(restoreMapGoal('moon', destinations).kind, 'region');
  for (const kind of ['port', 'bath']) {
    const place = destinations.find(entry => entry.kind === kind);
    assert.ok(place);
    assert.equal(restoreMapGoal(savedMapGoal(place), destinations), place);
  }
  const pin = mapPoint(184.63, -23.92);
  const transfers = [
    { goal: destinations.find(place => place.kind === 'port').id, minimap: { size: 'large', zoom: 2 } },
    { goal: savedMapGoal(pin), minimap: { size: 'mochi', zoom: .25, goalUp: true } },
  ];
  for (const { goal, minimap } of transfers) {
    // The orientation preference travels, while a temporary pan is reset.
    const settings = { sound: true, yaw: .35, minimap: { ...minimap, centerX: 18, centerZ: -40 }, goal };
    const hash = new URL(transferURL(PAGES_ORIGIN, game.save(), settings)).hash;
    const incoming = decodeTransfer(WORKER_ORIGIN, hash, createGame);
    assert.deepEqual(incoming.settings.goal, goal);
    assert.deepEqual(incoming.settings.minimap, { goalUp: false, ...minimap });
  }
  assert.deepEqual(restoreMapGoal(savedMapGoal(pin), destinations), pin);
  for (const x of [Infinity, '30', null, BOUND + 1]) {
    assert.equal(restoreMapGoal({ kind: 'point', x, z: 0 }, destinations), null);
  }
});

test('a legacy custom pin on Todaiji follows the ground and is saved on the current survey', () => {
  const game=createGame(),destinations=atlasDestinations(game.state);
  const old={kind:'point',x:341,z:683};
  const migrated=restoreMapGoal(old,destinations);
  assert.deepEqual(migrated,mapPoint(...todaijiPoint(old.x,old.z)));
  assert.deepEqual(restoreMapGoal(savedMapGoal(migrated),destinations),migrated);
  const preferences={sound:true,yaw:.35,goal:old};
  const hash=new URL(transferURL(PAGES_ORIGIN,game.save(),preferences)).hash;
  const incoming=decodeTransfer(WORKER_ORIGIN,hash,createGame);
  assert.deepEqual(incoming.settings.goal,savedMapGoal(migrated));
});

test('custom pins from the expanded shrine follow the restored survey', () => {
  const oldShrine = { kind: 'point', survey: 3, x: 833, z: 837 };
  const entrance = mapPoint(ISE_ARRIVAL.x, ISE_ARRIVAL.z);
  assert.deepEqual(restoreMapGoal(oldShrine, []), entrance);

  const oldCoast = restoreMapGoal({ kind: 'point', survey: 3, x: 947, z: 875 }, []);
  assert.ok(oldCoast && groundHeight(oldCoast.x, oldCoast.z) > waterSurfaceAt(oldCoast.x, oldCoast.z));
  assert.deepEqual(restoreMapGoal(savedMapGoal(oldCoast), []), oldCoast);

  const originalShrine = { ...entrance, survey: 2 };
  assert.deepEqual(restoreMapGoal(originalShrine, []), entrance);
});

test('the atlas only names a hidden market after local trade and disclosure allow it', () => {
  const state={objects:[],livingWorld:{contacts:{}},holdingsRegion:'river'};
  const markets=()=>atlasDestinations(state).filter(place=>place.category==='市');
  assert.equal(markets().length,15);
  for(const region of ['peach','ryugu']){
    const contact={discovered:true,localIntroduced:true,tradePermission:false,exportPermission:false,publicDisclosurePermission:false};
    state.livingWorld.contacts[region]=contact;
    state.holdingsRegion=region;
    const destination=()=>markets().find(place=>place.region===region);
    assert.equal(destination(),undefined);
    contact.tradePermission=true;
    assert.deepEqual(destination().localScopes,[region]);
    state.holdingsRegion='river';
    assert.equal(destination(),undefined);
    contact.exportPermission=true;
    assert.equal(destination(),undefined);
    contact.publicDisclosurePermission=true;
    assert.equal(destination().kind,'shop');
  }
  assert.equal(markets().length,17);
});
