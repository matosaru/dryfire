import {DRILLS} from '../src/drills.js';
import {GUIDE_MANUALS} from '../src/practiceGuideManuals.js';
import {guidePathFor,appTitleFor} from '../src/appPaths.js';

/** Runtime-safe route inventory shared by the Worker and build-time page renderer. */
export const CANONICAL_ORIGIN='https://easydryfire.com';
export const PUBLIC_LOCALES=Object.freeze(['en','de','nl']);
const prefixPath=(path,locale)=>locale==='en'?path:`/${locale}${path==='/'?'/':path}`;
const manual=id=>{const guide=GUIDE_MANUALS.find(row=>row.id===id);return{id,path:guidePathFor(id),title:appTitleFor({view:'practiceGuide',guideId:id}),heading:DRILLS.find(drill=>id==='sequence-'+drill.id)?.title??guide.title,description:guide.purpose,guide,appView:'practiceGuide'};};
export const sourceRoutes=[
 {id:'home',path:'/',appView:'home'},
 {id:'practice',path:'/practice-modes/'},
 manual('single'),
 manual('repeated'),
 manual('par'),
 manual('control'),
 manual('sequence-rack-trigger'),
 manual('sequence-mag-trigger'),
 manual('sequence-draw-mag-trigger'),
 {id:'sequence',path:'/sequence-drills-guide/'},
 {id:'calibration',path:'/trigger-click-calibration-guide/'},
 {id:'help',path:'/help/'},
 {id:'about',path:'/about/',appView:'about'},
 {id:'contact',path:'/contact/',appView:'contact'},
];
const paths=new Set(PUBLIC_LOCALES.flatMap(locale=>sourceRoutes.map(route=>prefixPath(route.path,locale))));
export const isPublicRoute=path=>paths.has(path);
export const publicAssetPath=path=>path==='/'?'/index.html':`/site${path}index.html`;
