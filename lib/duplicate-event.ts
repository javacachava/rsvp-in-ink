import type {Fields} from './domain';
import {deleteOrganizer,loadOrganizer,saveOrganizer} from './organizer-db';
import {deleteDesign,loadDesign,saveDesign} from './design-db';
import {deleteGallery,loadGallery,saveGallery} from './gallery-db';
/** Delete only the newly created target if duplication is interrupted. */
export async function discardCopy(id:string){await Promise.allSettled([deleteOrganizer(id),deleteDesign(id),deleteGallery(id)])}
/** Copy local materials and planning. Responses live separately and are deliberately not copied. */
export async function duplicateEvent(sourceId:string,targetId:string,fields:Fields){
 const [organizer,design,gallery]=await Promise.all([loadOrganizer(sourceId),loadDesign(sourceId,fields),loadGallery(sourceId)]);
 let organizerWritten=false,designWritten=false,galleryWritten=false;
 try{
  await saveOrganizer(targetId,{...organizer,revision:0,guests:organizer.guests.map(guest=>({...guest,checkedIn:false,checkedInAt:null,deliveries:{food:0,drink:0,cake:0}}))},0);organizerWritten=true;
  await saveDesign(targetId,{...design,revision:0},0);designWritten=true;
  await saveGallery(targetId,{...gallery,revision:0},0);galleryWritten=true;
 }catch(error){await Promise.allSettled([organizerWritten?deleteOrganizer(targetId):Promise.resolve(),designWritten?deleteDesign(targetId):Promise.resolve(),galleryWritten?deleteGallery(targetId):Promise.resolve()]);throw error}
}
