'use client';
import {useRef,useState} from 'react';
import {Move} from 'lucide-react';
import type {Locale} from '@/lib/domain';
import type {Guest,Table} from '@/lib/organizer-db';

type Position={id:string;x:number;y:number};
type Props={tables:Table[];guests:Guest[];locale:Locale;busy:boolean;onMove:(id:string,x:number,y:number)=>void};
const clamp=(n:number,min:number,max:number)=>Math.round(Math.max(min,Math.min(max,n)));
const initial=(table:Table,index:number,height:number)=>({x:table.x??(18+(index%3)*32),y:table.y??((Math.floor(index/3)*100+50)/height*100)});
export function SeatingPlan({tables,guests,locale,busy,onMove}:Props){
 const en=locale==='en',stage=useRef<HTMLDivElement>(null),moving=useRef<Position|null>(null),[preview,setPreview]=useState<Position|null>(null),[selected,setSelected]=useState('');
 const height=Math.max(320,Math.ceil(tables.length/3)*100);
 function bounds(){const rect=stage.current?.getBoundingClientRect();return {x:rect?Math.min(45,4000/rect.width):14,y:rect?Math.min(45,4000/rect.height):15}}
 function update(id:string,clientX:number,clientY:number){const rect=stage.current?.getBoundingClientRect();if(!rect)return;const edge=bounds(),next={id,x:clamp((clientX-rect.left)/rect.width*100,edge.x,100-edge.x),y:clamp((clientY-rect.top)/rect.height*100,edge.y,100-edge.y)};moving.current=next;setPreview(next)}
 function finish(){const position=moving.current;moving.current=null;setPreview(null);if(position)onMove(position.id,position.x,position.y)}
 if(!tables.length)return <div className="seating-empty"><Move size={20} aria-hidden="true"/><p>{en?'Create a table to arrange your floor plan.':'Crea una mesa para organizar el plano.'}</p></div>;
 return <div className="seating-plan-wrap"><div className="seating-plan-heading"><div><strong>{en?'Floor plan':'Plano del espacio'}</strong><p>{en?'Drag a table or select it and use the arrow keys.':'Arrastra una mesa o selecciónala y usa las flechas del teclado.'}</p></div><Move size={18} aria-hidden="true"/></div><div className="seating-plan" ref={stage} style={{height}}>
   {tables.map((table,index)=>{const pos=preview?.id===table.id?preview:initial(table,index,height),used=guests.filter(g=>g.tableId===table.id).reduce((sum,g)=>sum+1+g.allowed,0);return <button type="button" key={table.id} className="seating-node" style={{left:`${pos.x}%`,top:`${pos.y}%`}} aria-pressed={selected===table.id} disabled={busy} onClick={()=>setSelected(table.id)} onPointerDown={e=>{if(e.button!==0)return;setSelected(table.id);e.currentTarget.setPointerCapture(e.pointerId);moving.current={id:table.id,...pos}}} onPointerMove={e=>{if(moving.current?.id===table.id&&e.currentTarget.hasPointerCapture(e.pointerId))update(table.id,e.clientX,e.clientY)}} onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))finish()}} onPointerCancel={()=>{moving.current=null;setPreview(null)}} onKeyDown={e=>{const delta:Record<string,[number,number]>={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]};if(!delta[e.key])return;e.preventDefault();const current=moving.current?.id===table.id?moving.current:pos,edge=bounds();const next={id:table.id,x:clamp(current.x+delta[e.key][0],edge.x,100-edge.x),y:clamp(current.y+delta[e.key][1],edge.y,100-edge.y)};moving.current=next;setPreview(next);setSelected(table.id)}} onKeyUp={e=>{if(e.key.startsWith('Arrow'))finish()}}><strong>{table.name}</strong><span>{used} / {table.capacity}</span><span className="visually-hidden">{en?'Move table':'Mover mesa'}</span></button>})}
 </div></div>;
}
