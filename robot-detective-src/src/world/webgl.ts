export const hasWebGL=()=>{
  if(typeof window==='undefined'||!('WebGLRenderingContext' in window))return false;
  try{const c=document.createElement('canvas');return !!c.getContext('webgl2');}catch{return false;}
};

/** React Three Fiber force-loses the context of a canvas it has removed; only a canvas still on the page counts. */
export function watchContext(canvas:HTMLCanvasElement,onLost:()=>void){
  canvas.addEventListener('webglcontextlost',e=>{if(!canvas.isConnected)return;e.preventDefault();onLost();},{once:true});
}
