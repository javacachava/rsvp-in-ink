import {z} from 'zod';
const uuid=z.string().uuid();
const guest=z.object({id:uuid,name:z.string().trim().min(1).max(80),group:z.string().max(80),tags:z.string().max(120).default(''),allowed:z.number().int().min(0).max(10),diet:z.string().max(120),message:z.string().max(180),tableId:z.string().uuid().nullable(),checkedIn:z.boolean(),checkedInAt:z.string().datetime().nullable().default(null),deliveries:z.object({food:z.number().int().min(0).max(11),drink:z.number().int().min(0).max(11),cake:z.number().int().min(0).max(11)}).strict().default({food:0,drink:0,cake:0})}).strict();
const table=z.object({id:uuid,name:z.string().trim().min(1).max(60),capacity:z.number().int().min(1).max(30),x:z.number().min(0).max(100).optional(),y:z.number().min(0).max(100).optional()}).strict();
const agenda=z.object({id:uuid,time:z.string().regex(/^\d{2}:\d{2}$/),title:z.string().trim().min(1).max(100)}).strict();
const expense=z.object({id:uuid,title:z.string().trim().min(1).max(100),vendor:z.string().max(100),cents:z.number().int().min(0).max(100000000)}).strict();
const normalized=(name:string)=>name.trim().normalize('NFKC').toLocaleLowerCase('es');
export const organizerSchema=z.object({version:z.literal(1),revision:z.number().int().min(0),guests:z.array(guest).max(500),tables:z.array(table).max(60),agenda:z.array(agenda).max(100),expenses:z.array(expense).max(200)}).strict().refine(data=>{
 const unique=(ids:string[])=>new Set(ids).size===ids.length;
 if(!unique(data.guests.map(g=>g.id))||!unique(data.guests.map(g=>normalized(g.name)))||!unique(data.tables.map(t=>t.id))||!unique(data.agenda.map(a=>a.id))||!unique(data.expenses.map(e=>e.id)))return false;
 if(data.guests.some(g=>g.tableId&&!data.tables.some(t=>t.id===g.tableId)))return false;
 return data.tables.every(t=>data.guests.filter(g=>g.tableId===t.id).reduce((n,g)=>n+1+g.allowed,0)<=t.capacity);
});
export type OrganizerData=z.infer<typeof organizerSchema>;
export type AgendaItem=z.infer<typeof agenda>;
export type Guest=z.infer<typeof guest>;
export type Table=z.infer<typeof table>;
export const emptyOrganizer=():OrganizerData=>({version:1,revision:0,guests:[],tables:[],agenda:[],expenses:[]});
function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const req=indexedDB.open('rsvp-ink-organizer-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('events');req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();resolve(req.result)};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('Database blocked'))})}
export async function loadOrganizer(eventId:string):Promise<OrganizerData>{const db=await database();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('events','readonly'),request=tx.objectStore('events').get(eventId);request.onsuccess=()=>{if(request.result===undefined){resolve(emptyOrganizer());return}const parsed=organizerSchema.safeParse(request.result);if(parsed.success)resolve(parsed.data);else reject(new Error('Invalid organizer data'))};request.onerror=()=>reject(request.error)})}finally{db.close()}}
export async function saveOrganizer(eventId:string,next:OrganizerData,expected:number):Promise<OrganizerData>{const db=await database();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('events','readwrite'),store=tx.objectStore('events'),get=store.get(eventId);let result:OrganizerData;let problem:Error|undefined;get.onsuccess=()=>{const previous=get.result===undefined?emptyOrganizer():organizerSchema.safeParse(get.result);if('success' in previous&&!previous.success){problem=new Error('Invalid saved data');tx.abort();return}const current='success' in previous?previous.data:previous;if(current.revision!==expected){problem=new Error('Concurrent update');tx.abort();return}const parsed=organizerSchema.safeParse({...next,revision:expected+1});if(!parsed.success){problem=new Error('Invalid update');tx.abort();return}result=parsed.data;store.put(result,eventId)};tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(problem??tx.error);tx.onabort=()=>reject(problem??tx.error??new Error('Transaction aborted'))})}finally{db.close()}}

/** Remove an unpublished copy created by a failed local duplication. */
export async function deleteOrganizer(eventId:string):Promise<void>{const db=await database();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('events','readwrite');tx.objectStore('events').delete(eventId);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??Error('Transaction aborted'))})}finally{db.close()}}
