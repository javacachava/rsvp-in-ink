import { Temporal } from '@js-temporal/polyfill';
import { z } from 'zod';

export type Locale = 'es' | 'en';
export const STORAGE_KEY = 'rsvp-ink-next-demo-v1';
export const zones = ['America/El_Salvador','America/Mexico_City','America/New_York','UTC'] as const;
export const themes = ['linen','garden','rose','graduation','anniversary','corporate','private'] as const;
export const accents = ['umber','sage','berry'] as const;
const fieldsSchema = z.object({
  title: z.string().trim().min(1).max(48), subtitle: z.string().max(100),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), time: z.string().regex(/^\d{2}:\d{2}$/),
  zone: z.enum(zones), occurrence: z.enum(['','earlier','later']), location: z.string().max(120),
  note: z.string().max(160), theme: z.enum(themes), accent: z.enum(accents).default('umber'), limit: z.number().int().min(0).max(10),
});
const responseSchema = z.object({id:z.string().min(1).max(80),name:z.string().trim().min(1).max(80),answer:z.enum(['yes','no']),guests:z.number().int().min(0).max(10)}).refine(value=>value.answer!=='no'||value.guests===0,'Declined responses cannot include guests');
const draftSchema = z.object({archived:z.boolean().default(false),id:z.string().regex(/^[a-z0-9-]{1,80}$/i),fields:fieldsSchema,responses:z.array(responseSchema).max(500)}).refine(value=>resolveTime(value.fields).kind==='valid' && new Set(value.responses.map(r=>r.id)).size===value.responses.length && new Set(value.responses.map(r=>normalizedName(r.name))).size===value.responses.length,'Invalid date or duplicate responses');
export const workspaceSchema = z.object({version:z.literal(1),revision:z.number().int().min(0),active:z.string(),drafts:z.array(draftSchema).min(1).max(30)}).refine(value => value.drafts.some(d => d.id===value.active&&!d.archived) && new Set(value.drafts.map(d=>d.id)).size===value.drafts.length, 'Invalid active draft or duplicate IDs');
export type Fields = z.infer<typeof fieldsSchema>;
export type Response = z.infer<typeof responseSchema>;
export type Draft = z.infer<typeof draftSchema>;
export type Workspace = z.infer<typeof workspaceSchema>;
export type TimeResolution = {kind:'valid'; epoch:number; offset:string}|{kind:'ambiguous'; earlier:string; later:string}|{kind:'gap'|'invalid'};

export function defaults(locale: Locale): Fields {
  return {title:locale==='en'?'A special celebration':'Una celebración especial',subtitle:locale==='en'?'We would love to share this moment with you':'Queremos compartir este momento contigo',date:'2027-05-22',time:'16:00',zone:'America/El_Salvador',occurrence:'',location:locale==='en'?'Sample venue':'Lugar de ejemplo',note:'',theme:'linen',accent:'umber',limit:2};
}
export function initialWorkspace(locale: Locale): Workspace {return {version:1,revision:0,active:'default',drafts:[{id:'default',fields:defaults(locale),responses:[],archived:false}]};}
export function validateFields(input: unknown) {return fieldsSchema.safeParse(input);}

/** Detect gaps and repeated local times instead of guessing a UTC instant. */
export function resolveTime(fields: Pick<Fields,'date'|'time'|'zone'|'occurrence'>): TimeResolution {
  try {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.date) || !/^\d{2}:\d{2}$/.test(fields.time)) return {kind:'invalid'};
    const local=Temporal.PlainDateTime.from(`${fields.date}T${fields.time}`,{overflow:'reject'});
    const first=local.toZonedDateTime(fields.zone,{disambiguation:'earlier'}), last=local.toZonedDateTime(fields.zone,{disambiguation:'later'});
    if(!first.toPlainDateTime().equals(local) || !last.toPlainDateTime().equals(local)) return {kind:'gap'};
    if(first.epochMilliseconds!==last.epochMilliseconds && !fields.occurrence) return {kind:'ambiguous',earlier:first.offset,later:last.offset};
    const chosen=fields.occurrence==='later'?last:first;
    return {kind:'valid',epoch:chosen.epochMilliseconds,offset:chosen.offset};
  } catch {return {kind:'invalid'};}
}
export function csvCell(value: string|number): string {let text=String(value);if(/^[\s]*[=+\-@\t\r]/.test(text))text="'"+text;return `"${text.replaceAll('"','""')}"`;}
export function makeCsv(responses: Response[],locale: Locale): string {
  const en=locale==='en';
  const rows:(string|number)[][]=[[en?'Name':'Nombre',en?'Response':'Respuesta',en?'Guests':'Acompañantes'],...responses.map(r=>[r.name,r.answer==='yes'?(en?'Attending':'Asistiré'):(en?'Not attending':'No asistiré'),r.guests])];
  return '\ufeff'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n');
}
export function normalizedName(name: string) {return name.trim().normalize('NFKC').toLocaleLowerCase('es');}
