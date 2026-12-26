import type {Fields} from './domain';
type Theme=Fields['theme'];
export const templateArt:Record<Theme,{src:string;altEs:string;altEn:string;captionEs:string;captionEn:string;credit:string;photographer:string;number:string}>= {
 linen:{src:'/assets/invitations/linen.webp',altEs:'Ramo de flores blancas sobre una mesa.',altEn:'White floral bouquet on a table.',captionEs:'Una historia para celebrar',captionEn:'A story worth celebrating',credit:'https://www.pexels.com/photo/close-up-of-a-wedding-bouquet-on-a-table-7876084/',photographer:'Jenny Wu',number:'01'},
 garden:{src:'/assets/invitations/garden.webp',altEs:'Pastel de cumpleaños con velas encendidas.',altEn:'Birthday cake with lit candles.',captionEs:'Un año más, un deseo más',captionEn:'Another year, another wish',credit:'https://www.pexels.com/photo/festive-birthday-cake-with-lit-candles-30018772/',photographer:'Nati',number:'02'},
 rose:{src:'/assets/invitations/rose.webp',altEs:'Ropa y accesorios de bebé en tonos suaves.',altEn:'Baby clothes and accessories in soft colors.',captionEs:'Una pequeña gran alegría',captionEn:'A little bundle of joy',credit:'https://www.pexels.com/photo/close-up-of-baby-clothes-in-neutral-colors-16681603/',photographer:'Aljona Ovtšinnikova',number:'03'},
 graduation:{src:'/assets/invitations/graduation.webp',altEs:'Birrete y diploma de graduación.',altEn:'Graduation cap and diploma.',captionEs:'El comienzo de algo grande',captionEn:'The beginning of something big',credit:'https://www.pexels.com/photo/close-up-shot-of-square-academic-cap-and-diploma-on-concrete-surface-12794087/',photographer:'Feyza Tuğba',number:'04'},
 anniversary:{src:'/assets/invitations/anniversary.webp',altEs:'Dos copas sobre una mesa.',altEn:'Two glasses on a table.',captionEs:'Por todo lo compartido',captionEn:'To everything we have shared',credit:'https://www.pexels.com/photo/clear-champagne-glasses-on-the-table-9031951/',photographer:'Taryn Elliott',number:'05'},
 corporate:{src:'/assets/invitations/corporate.webp',altEs:'Sala preparada para una reunión.',altEn:'A room arranged for a meeting.',captionEs:'Ideas que nos reúnen',captionEn:'Ideas that bring us together',credit:'https://www.pexels.com/photo/modern-office-conference-room-with-empty-chairs-36755512/',photographer:'Jakub Zerdzicki',number:'06'},
 private:{src:'/assets/invitations/private.webp',altEs:'Mesa preparada con flores y copas.',altEn:'A table set with flowers and glasses.',captionEs:'Una ocasión para compartir',captionEn:'A moment to share',credit:'https://www.pexels.com/photo/flowers-decorations-and-glasses-on-table-16985161/',photographer:'Matheus Bertelli',number:'07'},
};
export const supportingArt:Record<Theme,Pick<(typeof templateArt)[Theme],'src'|'altEs'|'altEn'|'credit'|'photographer'>>={
 linen:templateArt.anniversary,
 garden:templateArt.private,
 rose:{src:'/assets/invitations/baby-detail.webp',altEs:'Ropa y zapatitos de bebé sobre madera.',altEn:'Baby clothes and shoes on wood.',credit:'https://www.pexels.com/photo/composition-of-baby-clothes-and-shoes-on-wooden-floor-3932934/',photographer:'Tatiana Syrikova'},
 graduation:{src:'/assets/invitations/graduation-detail.webp',altEs:'Biblioteca con estanterías de libros.',altEn:'Library bookshelves.',credit:'https://www.pexels.com/photo/opened-bookshelves-with-various-literature-in-library-5499564/',photographer:'Diana'},
 anniversary:templateArt.linen,
 corporate:templateArt.private,
 private:templateArt.garden,
};
