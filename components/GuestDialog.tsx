'use client';
import {useEffect,useRef,useState} from 'react';
import {Check,CheckCircle2,Minus,Plus,X} from 'lucide-react';
import type {Locale,Response} from '@/lib/domain';
import {ActionButton} from './ActionButton';

interface Props { locale:Locale; limit:number; entry:Response|null; initialName?:string; lockName?:boolean; close:()=>void; save:(name:string,answer:'yes'|'no',guests:number)=>string|null }
export default function GuestDialog({locale,limit,entry,initialName,lockName=false,close,save}:Props) {
  const en=locale==='en', dialog=useRef<HTMLDialogElement>(null), timer=useRef<ReturnType<typeof setTimeout>|null>(null), submitted=useRef(false);
  const [name,setName]=useState(entry?.name||initialName||''),[answer,setAnswer]=useState<'yes'|'no'>(entry?.answer||'yes'),[guests,setGuests]=useState(Math.min(entry?.guests||0,limit)),[error,setError]=useState(''),[success,setSuccess]=useState(false);
  useEffect(()=>{const el=dialog.current;if(el&&!el.open)el.showModal();return()=>{if(timer.current)clearTimeout(timer.current)}},[]);
  function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();if(submitted.current||!e.currentTarget.reportValidity())return;
    const problem=save(name,answer,answer==='no'?0:guests);if(problem){setError(problem);return}
    submitted.current=true;setError('');setSuccess(true);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer.current=setTimeout(()=>dialog.current?.close(),reduced?0:650);
  }
  return <dialog ref={dialog} id="guest-dialog" className="rsvp-dialog" aria-labelledby="guest-title" onClose={close}>
    <form id="guest-form" onSubmit={submit}>
      <div className="rsvp-dialog-top"><span className="rsvp-dialog-overline">RSVP IN INK / {en?'LOCAL DEMO':'DEMO LOCAL'}</span><button className="rsvp-close" type="button" aria-label={en?'Close':'Cerrar'} onClick={()=>dialog.current?.close()}><X size={19} aria-hidden="true"/></button></div>
      <div className="rsvp-dialog-heading"><span className="rsvp-flourish" aria-hidden="true">✳</span><h2 id="guest-title">{en?'Will you join us?':'¿Nos acompañas?'}</h2><p>{en?'Your response is saved only in this browser.':'Tu respuesta se guarda solamente en este navegador.'}</p></div>
      <label className="rsvp-name-label" htmlFor="guest">{en?'Sample name':'Nombre de prueba'}</label><input id="guest" value={name} onChange={e=>setName(e.target.value)} readOnly={lockName} required maxLength={80} placeholder={en?'Write a fictional name':'Escribe un nombre ficticio'}/>
      <fieldset className="rsvp-choice"><legend>{en?'Your response':'Tu respuesta'}</legend><div className="rsvp-choice-grid">
        {([['yes',en?'Yes, I’ll attend':'Sí, asistiré'],['no',en?'Unable to attend':'No podré asistir']] as const).map(([value,label])=><label className="rsvp-option" key={value}><input type="radio" name="answer" value={value} checked={answer===value} onChange={()=>setAnswer(value)}/><span className="rsvp-option-check" aria-hidden="true"><Check size={14}/></span><span>{label}</span></label>)}
      </div></fieldset>
      <div className={`rsvp-quantity${answer==='no'?' is-disabled':''}`}><div><label htmlFor="guests">{en?'Guests':'Acompañantes'}</label><small>{en?`Up to ${limit} additional ${limit===1?'person':'people'}`:`Máximo ${limit} ${limit===1?'persona adicional':'personas adicionales'}`}</small></div><div className="rsvp-stepper"><button type="button" aria-label={en?'Remove guest':'Restar acompañante'} disabled={answer==='no'||guests<=0} onClick={()=>setGuests(n=>Math.max(0,n-1))}><Minus size={16}/></button><input id="guests" type="number" min="0" max={limit} value={answer==='no'?0:guests} onChange={e=>setGuests(Number(e.target.value))} disabled={answer==='no'} required={answer==='yes'}/><button type="button" aria-label={en?'Add guest':'Añadir acompañante'} disabled={answer==='no'||guests>=limit} onClick={()=>setGuests(n=>Math.min(limit,n+1))}><Plus size={16}/></button></div></div>
      <ActionButton type="submit" className="rsvp-submit" disabled={success}>{success?<><CheckCircle2 size={18} aria-hidden="true"/>{en?'Saved':'Guardado'}</>:(en?'Save sample response':'Guardar respuesta de prueba')}</ActionButton>
      <p id="guest-error" role="alert">{error}</p><p className="rsvp-privacy">{en?'Sample only · Nothing is sent':'Solo de prueba · No se envía ninguna respuesta'}</p>
    </form>
  </dialog>;
}
