'use client';
import {useEffect,useRef,useState} from 'react';
import type {Locale} from '@/lib/domain';
export function Envelope({locale,onOpen}:{locale:Locale;onOpen:()=>void}){
 const [opening,setOpening]=useState(false),timer=useRef<number|null>(null),en=locale==='en';
 useEffect(()=>()=>{if(timer.current!==null)window.clearTimeout(timer.current)},[]);
 function open(){if(opening)return;if(matchMedia('(prefers-reduced-motion: reduce)').matches){onOpen();return}setOpening(true);timer.current=window.setTimeout(onOpen,700)}
 return <div className={`envelope-intro${opening?' is-opening':''}`}><p className="eyebrow">{en?'A NOTE FOR YOU':'UNA NOTA PARA TI'}</p><button type="button" onClick={open} disabled={opening} aria-label={en?'Open the sample invitation':'Abrir la invitación de prueba'}><span className="envelope-paper" aria-hidden="true">RSVP<br/><em>in Ink</em></span><span className="envelope-body" aria-hidden="true"></span><span className="envelope-flap" aria-hidden="true"></span><span className="envelope-seal" aria-hidden="true">✳</span></button><p>{en?'Open the envelope to discover your invitation.':'Abre el sobre para descubrir la invitación.'}</p></div>
}
