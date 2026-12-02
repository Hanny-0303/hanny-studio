'use client';
import {useRef,useEffect} from 'react';
import type {PointerEvent,MouseEvent,KeyboardEvent,DragEvent} from 'react';
type Slot={el:HTMLElement;id:string;rect:DOMRect};
type Gesture={id:string;target:string;pointerId:number;startX:number;startY:number;x:number;y:number;active:boolean;slots:Slot[];scroll:HTMLElement|null;scrollStart:number;frame:number};
export function usePointerSort(selector:string,attribute:string){
 const gesture=useRef<Gesture|null>(null),suppressUntil=useRef(0);
 function clear(){const g=gesture.current;if(!g)return;cancelAnimationFrame(g.frame);g.slots.forEach(({el})=>{el.style.transform='';el.classList.remove('sort-moving','sort-shifting')});gesture.current=null}
 useEffect(()=>clear,[]);
 function frame(){const g=gesture.current;if(!g||!g.active)return;
  const bounds=g.scroll?.getBoundingClientRect();const top=bounds?.top??0,bottom=bounds?.bottom??window.innerHeight;
  const delta=g.y<top+36?-12:g.y>bottom-36?12:0;
  if(delta){if(g.scroll)g.scroll.scrollTop+=delta;else window.scrollBy(0,delta)}
  const dy=(g.scroll?.scrollTop??window.scrollY)-g.scrollStart;
  const from=g.slots.findIndex(s=>s.id===g.id);const source=g.slots[from];if(!source)return;
  const px=source.rect.left+source.rect.width/2+g.x-g.startX,py=source.rect.top+source.rect.height/2+g.y-g.startY+dy;
  let to=from,best=Infinity;
  g.slots.forEach((s,i)=>{const d=Math.hypot((s.rect.left+s.rect.width/2-px),(s.rect.top+s.rect.height/2-py));if(d<best){best=d;to=i}});
  g.target=g.slots[to].id;
  g.slots.forEach((s,i)=>{if(i===from){s.el.classList.add('sort-moving');s.el.style.transform='translate3d('+ (g.x-g.startX)+'px,'+(g.y-g.startY+dy)+'px,0)'}else{const n=from<to&&i>from&&i<=to?i-1:from>to&&i>=to&&i<from?i+1:i;const r=g.slots[n].rect;s.el.classList.add('sort-shifting');s.el.style.transform='translate3d('+(r.left-s.rect.left)+'px,'+(r.top-s.rect.top)+'px,0)'}});
  g.frame=requestAnimationFrame(frame)
 }
 function props(id:string,ids:string[],move:(from:string,to:string)=>void,enabled=true,exclude=''){
  const canSort=enabled&&ids.length>1;
  return {tabIndex:canSort?0:undefined,
   onPointerDown:(e:PointerEvent<HTMLElement>)=>{suppressUntil.current=0;if(!canSort||e.button!==0||!e.isPrimary)return;const target=e.target as Element;if(exclude&&target.closest(exclude))return;const scroll=e.currentTarget.closest<HTMLElement>('.modal-body,.workspace-table');gesture.current={id,target:id,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,active:false,slots:Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(el=>ids.includes(el.getAttribute(attribute)||'')).map(el=>({el,id:el.getAttribute(attribute)!,rect:el.getBoundingClientRect()})),scroll,scrollStart:scroll?.scrollTop??window.scrollY,frame:0};target.setPointerCapture(e.pointerId)},
   onPointerMove:(e:PointerEvent<HTMLElement>)=>{const g=gesture.current;if(!g||g.id!==id||g.pointerId!==e.pointerId)return;g.x=e.clientX;g.y=e.clientY;if(!g.active&&Math.hypot(g.x-g.startX,g.y-g.startY)>=6){g.active=true;g.frame=requestAnimationFrame(frame)}},
   onPointerUp:(e:PointerEvent<HTMLElement>)=>{const g=gesture.current;if(!g||g.id!==id||g.pointerId!==e.pointerId)return;clear();if(g.active){suppressUntil.current=Date.now()+500;e.preventDefault();move(g.id,g.target)}},
   onPointerCancel:clear,onLostPointerCapture:clear,
   onDragStart:(e:DragEvent<HTMLElement>)=>{if(canSort)e.preventDefault()},
   onClickCapture:(e:MouseEvent<HTMLElement>)=>{if(e.detail!==0&&Date.now()<suppressUntil.current){e.preventDefault();e.stopPropagation();suppressUntil.current=0}},
   onKeyDown:(e:KeyboardEvent<HTMLElement>)=>{if(!canSort||e.target!==e.currentTarget||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const next=ids[ids.indexOf(id)+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1)];if(next)move(id,next)}
  }
 }
 return {drag:null as {id:string;target:string}|null,props};
}
