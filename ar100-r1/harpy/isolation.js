const HALL_PREVIEW_ART = new URLSearchParams(location.search).get('art')==='classic'?'classic':'harpy';
const HALL_PREVIEW_STILL = new URLSearchParams(location.search).get('art')==='still';
const HALL_STEEL_FX = new URLSearchParams(location.search).get('impact')!=='original';
const HALL_WALK48 = new URLSearchParams(location.search).get('motion')!=='original';
const HALL_WEATHER48 = new URLSearchParams(location.search).get('weather')!=='original';
const HALL_ORBIT_FX = new URLSearchParams(location.search).get('wave')!=='original';
const HALL_DIRECTIONS = new URLSearchParams(location.search).get('look')!=='original';
const HALL_POLISH_FX = new URLSearchParams(location.search).get('fx')!=='original';
const HALL_FEATHER_TEST = HALL_PREVIEW_ART==='harpy'&&!HALL_PREVIEW_STILL&&new URLSearchParams(location.search).get('pattern')!=='original';

const HALL_SKIN=new URLSearchParams(location.search).get('skin');
const HALL_EAGLE=HALL_PREVIEW_ART==='harpy'&&HALL_SKIN!=='silver'&&HALL_SKIN!=='c2';
const HALL_SILVER=HALL_PREVIEW_ART==='harpy'&&HALL_SKIN==='silver';
const hallSkinFile=name=>'./harpy/'+(HALL_SILVER?'silver/':'')+name;
