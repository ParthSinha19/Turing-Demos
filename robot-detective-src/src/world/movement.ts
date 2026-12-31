export interface Vec2 { x:number; z:number; }
export interface Spot { id:string; label:string; position:Vec2; radius:number; locked?:boolean; }

export function step(from:Vec2,to:Vec2,speed:number,dt:number):Vec2{
  const dx=to.x-from.x,dz=to.z-from.z,distance=Math.hypot(dx,dz),reach=speed*dt;
  return distance<=reach?{x:to.x,z:to.z}:{x:from.x+dx/distance*reach,z:from.z+dz/distance*reach};
}
/** How much further back the camera sits so an upright screen still shows the sides. */
export const zoomFor=(aspect:number)=>aspect>=1?1:Math.min(1.7,Math.pow(1/aspect,1.3));
export function clampToRadius(p:Vec2,r:number):Vec2{
  const d=Math.hypot(p.x,p.z);
  return d<=r?p:{x:p.x/d*r,z:p.z/d*r};
}
export const spotAt=(p:Vec2,spots:Spot[]):Spot|null=>spots.find(s=>!s.locked&&Math.hypot(p.x-s.position.x,p.z-s.position.z)<=s.radius)??null;

/** Places count when the robot arrives or walks into them by keyboard, not when it passes on the way to a tapped one. */
export function visit(p:Vec2,spots:Spot[],inside:string|null,travelling:boolean):{inside:string|null;enter:string|null}{
  if(travelling)return {inside,enter:null};
  const id=spotAt(p,spots)?.id??null;
  return {inside:id,enter:id!==inside?id:null};
}
/** The place tapped again while the robot is already standing on it. */
export function tapHere(robot:Vec2,tap:Vec2,spots:Spot[]):Spot|null{
  const spot=spotAt(tap,spots);
  return spot&&spotAt(robot,[spot]);
}
const KEYS:Record<string,Vec2>={w:{x:0,z:-1},arrowup:{x:0,z:-1},s:{x:0,z:1},arrowdown:{x:0,z:1},a:{x:-1,z:0},arrowleft:{x:-1,z:0},d:{x:1,z:0},arrowright:{x:1,z:0}};
export function keyDirection(e:KeyboardEvent):Vec2|null{
  if(e.ctrlKey||e.metaKey||e.altKey)return null;
  const target=e.target as Element|null;
  if(target?.closest?.('input,textarea,select,[role="dialog"],[contenteditable="true"]'))return null;
  return KEYS[e.key.toLowerCase()]??null;
}
