'use client';
/* eslint-disable @next/next/no-img-element */
import {ArrowDown,ArrowUpRight} from 'lucide-react';
import type {Fields,Locale} from '@/lib/domain';
import type {Guest} from '@/lib/organizer-db';
import {templateArt} from '@/lib/template-art';

type Props={fields:Fields;locale:Locale;person:{guest:Guest}|null;image:string|null;onImageError:()=>void};
export function StoryHero({fields,locale,person,image,onImageError}:Props){
 const en=locale==='en',t=(es:string,english:string)=>en?english:es,art=templateArt[fields.theme];
 const photo=<figure className="story-cover"><img id={image?'p-image':undefined} className="story-hero-image" src={image||art.src} alt={image?t('Fotografía de portada seleccionada','Selected cover photograph'):(en?art.altEn:art.altEs)} onError={image?onImageError:undefined}/>{!image&&<figcaption><a className="story-photo-credit" href={art.credit} target="_blank" rel="noopener noreferrer">{t('Foto de referencia','Reference photo')} · {art.photographer}</a></figcaption>}</figure>;
 const overline=<span className="story-overline">{person?t('UNA INVITACIÓN PARA','AN INVITATION FOR')+' '+person.guest.name:t('UNA INVITACIÓN PARA COMPARTIR','AN INVITATION TO SHARE')}</span>;
 const title=<><p className="story-hero-kicker">{en?art.captionEn:art.captionEs}</p><h1 id="p-title">{fields.title}</h1><p id="p-sub">{fields.subtitle}</p></>;
 const action=<a className="story-hero-button" href="#confirmar">{t('Confirmar asistencia','Respond to invitation')} <ArrowUpRight size={16} aria-hidden="true"/></a>;
 const content=<div className="story-hero-content">{overline}{title}{action}</div>;
 const monogram=fields.title.trim().split(/\s+/).slice(0,2).map(word=>Array.from(word)[0]).join('').toLocaleUpperCase(locale);
 let layout;
 switch(fields.theme){
  case 'linen': layout=<div className="cover-layout cover-wedding"><div className="cover-wedding-copy"><div className="cover-monogram" aria-hidden="true">{monogram}</div>{content}<span className="cover-wedding-flourish" aria-hidden="true">❧</span></div>{photo}</div>;break;
  case 'garden': layout=<div className="cover-layout cover-birthday"><div className="cover-confetti" aria-hidden="true"><span>✳</span><span>✦</span><span>✳</span></div>{content}<div className="cover-birthday-portrait">{photo}<span className="cover-stamp" aria-hidden="true">{art.number} / RSVP</span></div></div>;break;
  case 'rose': layout=<div className="cover-layout cover-baby"><div className="cover-baby-orbit" aria-hidden="true"><span>✦</span><span>✦</span><span>✧</span></div><div className="cover-baby-content">{content}</div><div className="cover-baby-photo">{photo}</div></div>;break;
  case 'graduation': layout=<div className="cover-layout cover-graduation"><div className="cover-graduation-top"><span>RSVP IN INK</span><span>{fields.date.slice(0,4)}</span></div><div className="cover-graduation-main">{content}{photo}</div><div className="cover-graduation-bottom"><span>{fields.date}</span><span>{fields.location}</span></div></div>;break;
  case 'anniversary': layout=<div className="cover-layout cover-anniversary"><div className="cover-anniversary-copy">{content}<span className="cover-signature" aria-hidden="true">{monogram}</span></div><div className="cover-collage">{photo}<div className="cover-collage-frame" aria-hidden="true"><img src={image||art.src} alt=""/></div><span className="cover-collage-caption">{fields.date}</span></div></div>;break;
  case 'corporate': layout=<div className="cover-layout cover-corporate"><div className="cover-corporate-index"><span>RSVP IN INK / {art.number}</span><span>{fields.date}</span></div><div className="cover-corporate-main">{content}<div className="cover-corporate-image">{photo}<span className="cover-corporate-shape" aria-hidden="true"/></div></div><div className="cover-corporate-meta"><span>{fields.time}</span><span>{fields.location}</span></div></div>;break;
  case 'private': layout=<div className="cover-layout cover-private">{photo}<div className="cover-private-card"><span className="cover-private-number" aria-hidden="true">{art.number}</span>{content}</div></div>;break;
 }
 return <section className="story-hero" aria-labelledby="p-title">{layout}<a href="#detalles" className="story-scroll" aria-label={t('Ir a los detalles','Go to event details')}><ArrowDown size={18} aria-hidden="true"/></a></section>;
}
