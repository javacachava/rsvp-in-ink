'use client';
import {useEffect,useRef} from 'react';
import type {Fields,Locale} from '@/lib/domain';
export default function ReviewDialog({fields,locale,close}:{fields:Fields;locale:Locale;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null),en=locale==='en';
 useEffect(()=>{const el=ref.current;if(el&&!el.open)el.showModal()},[]);
 return <dialog ref={ref} id="review-dialog" aria-labelledby="review-title" onClose={close}><div className="dialog-head"><h2 id="review-title">{en?'Review your draft':'Revisa tu borrador'}</h2><button type="button" aria-label={en?'Close review':'Cerrar revisión'} onClick={()=>ref.current?.close()}>×</button></div><p>{en?'This is a local example. Nothing has been published or sent.':'Esto es una vista local de ejemplo. No se ha publicado ni enviado.'}</p><dl className="draft-summary"><dt>{en?'Event':'Evento'}</dt><dd>{fields.title}</dd><dt>{en?'Date and zone':'Fecha y zona'}</dt><dd>{fields.date} · {fields.time} · {fields.zone}</dd><dt>{en?'Place':'Lugar'}</dt><dd>{fields.location|| (en?'No location':'Sin lugar')}</dd><dt>{en?'Public link':'Enlace público'}</dt><dd>{en?'Unavailable in this demonstration':'No disponible en esta demostración'}</dd></dl><button type="button" className="primary" onClick={()=>ref.current?.close()}>{en?'Return to editor':'Volver al editor'}</button></dialog>;
}
