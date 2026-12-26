'use client';
/* The user-selected blob stays in the browser and cannot go through an image optimizer. */
/* eslint-disable @next/next/no-img-element */
import { motion } from 'motion/react';
import {useSyncExternalStore} from 'react';
import { MapPin, CalendarDays } from 'lucide-react';
import { resolveTime, type Fields, type Locale } from '@/lib/domain';
import type {AgendaItem} from '@/lib/organizer-db';
import {supportingArt,templateArt} from '@/lib/template-art';

const reducedQuery='(prefers-reduced-motion: reduce)';
const subscribe=(callback:()=>void)=>{const media=matchMedia(reducedQuery);media.addEventListener('change',callback);return()=>media.removeEventListener('change',callback)};
const reducedSnapshot=()=>matchMedia(reducedQuery).matches;
const serverReducedSnapshot=()=>true;
export default function Invitation({fields, locale, image, onImageError, onRespond, now, agenda=[]}: {fields: Fields; locale: Locale; image: string|null; onImageError: () => void; onRespond: () => void; now: number; agenda?:AgendaItem[]}) {
  const en=locale==='en', reduced=useSyncExternalStore(subscribe,reducedSnapshot,serverReducedSnapshot);
  const resolved=resolveTime(fields);
  const displayed = resolved.kind==='valid' ? new Intl.DateTimeFormat(en?'en-US':'es-SV',{dateStyle:'long',timeZone:fields.zone}).format(resolved.epoch) : '';
  const remaining=resolved.kind==='valid'&&now?Math.max(0,resolved.epoch-now):null;
  const countdown=remaining===null?null:{days:Math.floor(remaining/86400000),hours:Math.floor(remaining/3600000)%24,minutes:Math.floor(remaining/60000)%60};
  const location=fields.location.trim(),art=templateArt[fields.theme],detail=supportingArt[fields.theme];
  const zoneLabel:Record<Fields['zone'],string>={
    'America/El_Salvador':'El Salvador',
    'America/Mexico_City':en?'Mexico City':'Ciudad de México',
    'America/New_York':en?'New York':'Nueva York',
    UTC:'UTC',
  };
  return <motion.div key={fields.theme} id="card" className={`invitation ${fields.theme} ink-${fields.accent}`} initial={false} animate={reduced?{}:{opacity:[.8,1],y:[8,0]}} transition={{duration:.35}}>
    <div className="invitation-cover"><img id={image?'p-image':undefined} src={image||art.src} onError={image?onImageError:undefined} alt={image?(en?'Selected sample photograph':'Fotografía de prueba seleccionada'):(en?art.altEn:art.altEs)} /><span className="invitation-cover-number" aria-hidden="true">{art.number} / RSVP IN INK</span></div>
    {!image&&<a className="invitation-photo-credit" href={art.credit} target="_blank" rel="noopener noreferrer">{en?'Reference photo':'Fotografía de referencia'} · {art.photographer}</a>}
    <p className="invitation-kicker">{en?art.captionEn:art.captionEs}</p><span id="p-sub">{fields.subtitle}</span><span className="ornament" aria-hidden="true">✳</span><h2 id="p-title">{fields.title}</h2>
    <p id="p-date"><CalendarDays size={15} aria-hidden="true" /> {displayed} · {fields.time} · {zoneLabel[fields.zone]}{resolved.kind==='valid' ? ` (UTC${resolved.offset})` : ''}</p>
    {location && <p id="p-location"><MapPin size={15} aria-hidden="true" /> {location}</p>}
    {fields.note && <p id="p-note">{fields.note}</p>}{!image&&<figure className="invitation-story-photo"><img src={detail.src} alt={en?detail.altEn:detail.altEs} loading="lazy"/><figcaption><a href={detail.credit} target="_blank" rel="noopener noreferrer">{en?'Reference photo':'Fotografía de referencia'} · {detail.photographer}</a></figcaption></figure>}{agenda.length>0&&<div className="invitation-agenda"><h3>{en?'The day':'El programa'}</h3><ol>{[...agenda].sort((a,b)=>a.time.localeCompare(b.time)).map(item=><li key={item.id}><time>{item.time}</time><span>{item.title}</span></li>)}</ol></div>}
    {location && <a id="p-map" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`} target="_blank" rel="noopener noreferrer">{en?'View location on map':'Ver ubicación en mapa'}</a>}
    <div className="countdown" id="countdown">{remaining===null?null:remaining>0?<><p>{en?'UNTIL WE CELEBRATE':'FALTA PARA CELEBRAR'}</p><div className="countdown-units">{([[countdown!.days,en?'days':'días'],[countdown!.hours,en?'hours':'horas'],[countdown!.minutes,en?'minutes':'minutos']] as const).map(([value,label])=><span key={label}><strong>{String(value).padStart(2,'0')}</strong><small>{label}</small></span>)}</div></>:<p>{en?'The event date has arrived or passed':'La fecha del evento ha llegado o ya pasó'}</p>}</div>
    <button type="button" id="rsvp" onClick={onRespond}>{en?'RSVP':'Confirmar asistencia'}</button>
    <p className="invitation-note">{en?'Demonstration view · not a real event':'Vista de demostración · no es un evento real'}</p>
  </motion.div>;
}
