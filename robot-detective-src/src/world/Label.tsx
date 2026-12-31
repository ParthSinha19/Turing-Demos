import {useEffect,useMemo} from 'react';
import {CanvasTexture,SRGBColorSpace} from 'three';

/** A floating name tag drawn to a canvas, so no font files are needed in 3D. */
export function Label({text,position,dim=false}:{text:string;position:[number,number,number];dim?:boolean}){
  const {texture,width}=useMemo(()=>{
    const canvas=document.createElement('canvas'),c=canvas.getContext('2d')!;
    const font='600 44px Lexend, system-ui, sans-serif';
    c.font=font;canvas.width=Math.ceil(c.measureText(text).width)+56;canvas.height=80;
    c.font=font;c.fillStyle=dim?'rgba(20,12,48,.8)':'rgba(50,18,122,.92)';
    c.beginPath();
    // Older tablets have no roundRect.
    if(c.roundRect)c.roundRect(0,0,canvas.width,80,24);else c.rect(0,0,canvas.width,80);
    c.fill();
    c.fillStyle=dim?'#b9b3d6':'#ffffff';c.textBaseline='middle';c.fillText(text,28,42);
    const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;
    return {texture,width:canvas.width};
  },[text,dim]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  return <sprite position={position} scale={[width/150,80/150,1]}><spriteMaterial map={texture} depthWrite={false} fog={false}/></sprite>;
}
