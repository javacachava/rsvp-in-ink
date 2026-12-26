import type {Metadata} from 'next';
import '@/app/globals.css';
export const metadata: Metadata = {title: 'RSVP in Ink — Local demonstration', description: 'A fictional invitation editor and local RSVP demonstration.', robots: {index:false, follow:false}, icons:{icon:'/logo.svg'}};
export default function Layout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
