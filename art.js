const $=id=>document.getElementById(id)
const icons={
  results:'<path d="M4 20h16M6 17v-4h3v4m2 0V9h3v8m2 0V5h3v12"/>',
  palette:'<path d="M12 3a9 9 0 1 0 0 18c4 0-1-6 4-6h1c6 0 5-12-5-12Z"/><path stroke-width="3" d="M7 13h.1M9 8.5h.1M14 8h.1M17 11h.1"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 2.5M12 17h.01"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5"/>',
  play:'<path fill="currentColor" d="M5 4Q5 1 8 3L21 11Q23 12 21 13L8 21Q5 23 5 20Z"/>',
  close:'<path d="M6 6l12 12M6 18 18 6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  undo:'<path d="m9 5-6 6 6 6M4 11h10q7 0 7 8"/>',
  reset:'<path d="M4 10a8.3 8.3 0 1 1 1.5 7M4 4v6h6"/>',
  hint:'<path d="M9 17c0-3-4-4-4-8a7 7 0 1 1 14 0c0 4-4 5-4 8ZM10 21h4"/>',
  check:'<path d="m4 12 5 5L20 6"/>'
}
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'
document.querySelectorAll('[data-icon]').forEach(el=>{
  el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon))
  if(el.title)el.setAttribute('aria-label',el.title)
})

const spark='<path d="M0 -12Q1 -1 11 0Q1 1 0 12Q-1 1 -11 0Q-1 -1 0 -12" fill="#ffb62f"/>'
const flourish='<svg viewBox="0 0 100 72" aria-hidden="true"><path d="M0 50C48 50 50 8 26 19S33 66 86 37" stroke="#52a4bc" stroke-width="3.5" stroke-dasharray="4 8" stroke-linecap="round" fill="none"/><circle cx="85" cy="37" r="8" fill="#139b8d" stroke="white" stroke-width="3"/><g transform="translate(65 10)">'+spark+'</g><g transform="translate(47 63) scale(.65)">'+spark+'</g></svg>'
const title=document.querySelector('h1')
title.innerHTML=flourish+title.textContent+flourish

// Three miniature puzzles, drawn in the same coordinate system as the game tiles.
function preview(mode) {
  const lines=(d,color,width=14)=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
  const dot=(x,y,c,label='')=>`<g transform="translate(${x} ${y})"><circle r="20" cy="3" fill="#293257" opacity=".14"/><circle r="19" fill="${c}" stroke="white" stroke-width="3"/>${label?'<text text-anchor="middle" y="7" fill="white" font-size="21" font-weight="1000">'+label+'</text>':'<ellipse rx="6" ry="3.5" cx="-4" cy="-8" fill="white" opacity=".4" transform="rotate(-20)"/>'}</g>`
  let svg=''
  for(let y=34;y<=146;y+=56)for(let x=38;x<=262;x+=56)
    svg+='<circle cx="'+x+'" cy="'+y+'" r="4.5" fill="#284763" opacity=".14"/>'
  if(mode===0) {
    svg+=lines('M38 34H136Q150 34 150 48V76Q150 90 136 90H52Q38 90 38 104V132Q38 146 52 146H192Q206 146 206 132V48Q206 34 220 34H262','var(--line)',13)
    ;[[38,34],[150,90],[94,146],[206,90],[262,34]].forEach(([x,y],i)=>svg+=dot(x,y,'var(--ink)',i+1))
  } else if(mode===1){
    const red='#f45372',blue='#397af0',yellow='#ffa91d'
    svg+=lines('M38 34H136Q150 34 150 48V90',red)+lines('M38 90H80Q94 90 94 104V132Q94 146 108 146H206',blue)+lines('M206 34V76Q206 90 220 90H248Q262 90 262 104V146',yellow)
    svg+=dot(38,34,red)+dot(150,90,red)+dot(38,90,blue)+dot(206,146,blue)+dot(206,34,yellow)+dot(262,146,yellow)
  } else {
    svg+=lines('M38 28H150M38 40H150M38 34V146H150M144 34V146M156 34V146M150 34H262M256 34V146M268 34V146M150 146H262','#e79247',6)
    ;[[38,34,3],[150,34,5],[262,34,3],[38,146,2],[150,146,4],[262,146,3]].forEach(([x,y,k])=>svg+=dot(x,y,'#df611f',k))
  }
  return '<svg aria-hidden="true" viewBox="0 0 300 180">'+svg+'</svg>'
}

function landscape() {
  const use=(id,x,y,s=1)=>`<use href="#${id}" transform="translate(${x} ${y}) scale(${s})"/>`
  const cloud=(x,y,s)=>use('cloud',x,y,s)
  const tree=(x,y,s)=>use('tree',x,y,s)
  let grass=''
  for(let i=0;i<80;i++){
    const x=i*19,y=925-(x-720)**2*.00017+34*Math.sin(i*9)
    grass+=use(i%4===0?'flower':'grass',x,y,.6+i%3*.25)
  }
  return `<svg viewBox="0 0 1440 940" preserveAspectRatio="none">
    <defs>
      <linearGradient id="lawn" x2="0" y2="1"><stop stop-color="#9edc83"/><stop offset="1" stop-color="#69c69a"/></linearGradient>
      <linearGradient id="treecolor" x2=".3" y2="1"><stop stop-color="#6bd3ad"/><stop offset="1" stop-color="#31ad92"/></linearGradient>
      <g id="cloud" fill="white" opacity=".83"><path d="M0 0C-50 0-35-56 7-46C12-114 115-122 125-55Q174-66 181-28C218-32 222 0 194 0Z"/><rect x="95" y="12" width="57" height="7" rx="4"/></g>
      <g id="tree">
        <path d="M-5-45C-60-45-39-114-30-137C-13-185 14-181 31-134C49-78 45-39-5-45" fill="url(#treecolor)"/>
        <path d="M0 0V-128M0-70l21-22M0-89l-16-18" fill="none" stroke="#267f77" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="-18" cy="-129" rx="6" ry="14" fill="#9de3b8" transform="rotate(18 -18 -129)"/>
      </g>
      <g id="grass" fill="#399e7a" opacity=".6"><path d="M0 0Q-2-14-10-14Q-10-5 0 0M3 0Q4-18 12-19Q13-6 3 0"/></g>
      <g id="flower"><path d="M0 0v-17" stroke="#459e74" stroke-width="3"/>${use('grass',0,0,.8)}
      <g fill="#fffcf1"><circle cx="-6" cy="-18" r="6"/><circle cx="6" cy="-18" r="6"/><circle cy="-24" r="6"/><circle cy="-12" r="6"/></g><circle cy="-18" r="5" fill="#ffb833"/></g>
      <g id="bush"><path d="M0 0V-165Q70-185 92-116Q133-138 155-76Q234-115 251-36Q328-64 357 0" fill="#2daa89"/><path d="M0 0V-90Q36-116 76-55Q143-95 161 0" fill="#198d7c"/>${use('flower',55,-42,1.3)}${use('flower',194,-52,.8)}${use('flower',105,-25,.8)}</g>
    </defs>
    <g class="wideSky"><circle cx="1231" cy="182" r="87" fill="#fffdca" opacity=".4"/><circle cx="1231" cy="182" r="67" fill="#ffe397"/>
    ${cloud(35,233,.94)}${cloud(1235,244,.8)}${cloud(320,86,.44)}${cloud(1000,111,.34)}${cloud(-55,504,.75)}${cloud(1340,447,.63)}
    <path d="M155 114q12-2 18 10q5-13 18-13M206 127q8-1 12 7q4-8 12-8M1180 315q10-2 16 9q5-10 15-11" fill="none" stroke="#5d9bb4" stroke-linecap="round" stroke-width="4"/>
    </g>
    <g class="narrowSky">
      ${cloud(462,215,.54)}${cloud(823,188,.62)}
      ${cloud(435,398,.55)}${cloud(883,517,.51)}
    </g>
    <path fill="#aae3d4" d="M0 615Q140 540 343 700Q565 565 777 697Q1010 533 1190 650Q1360 541 1440 561V940H0"/>
    <path fill="#83d3ad" d="M0 658Q195 612 480 809Q678 694 890 803Q1184 620 1440 665V940H0"/>
    ${tree(1350,747,1.13)}${tree(1410,741,.78)}${tree(115,736,.91)}${tree(48,731,.65)}
    <path fill="#b9e889" d="M0 710Q226 676 510 826Q1176 736 1440 715V940H0"/>
    <path fill="#a2df8c" d="M1440 703Q1242 688 1020 804T0 806V940H1440"/>
    <path fill="url(#lawn)" d="M0 738Q645 950 1440 759V940H0"/>
    ${grass}${use('bush',0,940)}<g transform="translate(1440 940) scale(-1 1)">${use('bush',0,0,1.1)}</g>
    <g class="narrowSky">
      ${use('bush',448,940,.54)}<g transform="translate(981 940) scale(-.52 .52)">${use('bush',0,0)}</g>
    </g>
  </svg>`
}
$('sky').innerHTML=landscape()
