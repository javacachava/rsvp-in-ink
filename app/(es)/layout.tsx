import type {Metadata} from 'next';
import '@/app/globals.css';
export const metadata: Metadata = {title: 'RSVP in Ink — Demostración local', description: 'Editor de invitaciones ficticias y demostración local de respuestas.', robots: {index:false, follow:false}, icons:{icon:'/logo.svg'}};
export default function Layout({children}:{children:React.ReactNode}) {return <html lang="es"><body>{children}</body></html>}
