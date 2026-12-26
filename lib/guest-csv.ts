import {csvCell,normalizedName} from './domain.ts';
import type {Guest} from './organizer-db.ts';
/** Parse CSV with quoted commas, quotes and line breaks. Reject the whole file if malformed. */
export function parseCsv(text:string):string[][]{
 const rows:string[][]=[];let row:string[]=[],cell='',quoted=false,closed=false;
 for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=ch;continue}if(closed&&ch!==','&&ch!=='\r'&&ch!=='\n')throw Error('Malformed CSV');if(ch==='"'){if(cell||closed)throw Error('Malformed CSV');quoted=true}else if(ch===','){row.push(cell);cell='';closed=false}else if(ch==='\r'||ch==='\n'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(v=>v.trim()))rows.push(row);row=[];cell='';closed=false}else cell+=ch}
 if(quoted)throw Error('Malformed CSV');row.push(cell);if(row.some(v=>v.trim()))rows.push(row);return rows;
}
export function importGuests(text:string,existing:Guest[],makeId:()=>string):Guest[]{
 const rows=parseCsv(text.replace(/^\ufeff/,''));if(rows.length<2||rows.length>501)throw Error('Empty or too many rows');const headers=rows[0].map(v=>v.trim().toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu,''));const get=(row:string[],keys:string[])=>{const i=headers.findIndex(h=>keys.includes(h));return i<0?'':(row[i]??'').trim()};if(!headers.some(h=>['nombre','name'].includes(h)))throw Error('Missing name');
 const seen=new Set(existing.map(g=>normalizedName(g.name)));const added:Guest[]=[];
 for(const row of rows.slice(1)){if(row.length!==headers.length)throw Error('Mismatched column count');const name=get(row,['nombre','name']),group=get(row,['grupo','group']),tags=get(row,['etiquetas','tags']),diet=get(row,['dieta','diet']),message=get(row,['mensaje','message']),raw=get(row,['acompanantes','acompanantes permitidos','guests','allowed','allowed guests'])||'0';if(!name||name.length>80||group.length>80||tags.length>120||diet.length>120||message.length>180||!/^\d+$/.test(raw)||Number(raw)>10||seen.has(normalizedName(name)))throw Error('Invalid or duplicate guest');seen.add(normalizedName(name));added.push({id:makeId(),name,group,tags,diet,message,allowed:Number(raw),tableId:null,checkedIn:false,checkedInAt:null,deliveries:{food:0,drink:0,cake:0}})}
 if(existing.length+added.length>500)throw Error('Too many guests');return added;
}
export function exportGuests(guests:Guest[],status:(guest:Guest)=>string,tableName:(guest:Guest)=>string,locale:'es'|'en'){
 const rows:(string|number)[][]=[[...(locale==='es'?['Nombre','Grupo','Etiquetas','Acompañantes permitidos','Dieta','Mensaje','Estado','Mesa','Entrada','Comida entregada','Bebida entregada','Pastel entregado']:['Name','Group','Tags','Allowed guests','Diet','Message','Status','Table','Check-in','Food delivered','Drink delivered','Cake delivered'])],...guests.map(g=>[g.name,g.group,g.tags,g.allowed,g.diet,g.message,status(g),tableName(g),g.checkedIn?(locale==='es'?'Registrada':'Checked in'):'',g.deliveries.food,g.deliveries.drink,g.deliveries.cake])];return '\ufeff'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n');
}
