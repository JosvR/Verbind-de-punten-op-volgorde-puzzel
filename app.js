const VERSION='V01.04.00'
document.querySelectorAll('.version').forEach(el=>el.textContent=VERSION)
const LEVEL_SIZE=100
const names=['Heel makkelijk','Makkelijk','Gemiddeld','Moeilijk','Expert']
const palettes=[['Salie','#087c73','#55cbb1'],['Zee','#27547c','#8fbfe4'],['Lavendel','#624a89','#baa6de'],['Terracotta','#8c462f','#e7a282'],['Grafiet','#27323a','#a5b0b7']]
const modes=[
  {
    name:'Getallen', create:Puzzles.numbers,
    desc:'Volg de getallen op volgorde en vul elk vakje één keer.',
    rule:'Begin bij 1 en volg de getallen op volgorde. Vul elk vakje precies één keer.',
    help:'Sleep of tik vanaf 1 naar een vakje ernaast. Beweeg horizontaal of verticaal. Eindig bij het laatste getal. Tik op je lijn om terug te gaan.'
  },{
    name:'Kleurparen', create:Puzzles.pairs,
    desc:'Verbind dezelfde kleuren zonder dat lijnen kruisen.',
    rule:'Verbind punten met dezelfde kleur. Lijnen mogen elkaar niet kruisen.',
    help:'Sleep vanaf een gekleurd punt of tik vakje voor vakje. Ga horizontaal of verticaal. Vakjes mogen leeg blijven. Tik op een lijn om die in te korten of op een beginpunt om opnieuw te tekenen. De symbolen helpen je de kleuren te herkennen.'
  },{
    name:'Bruggen', create:Puzzles.bridges,
    desc:'Verbind de eilanden met het juiste aantal bruggen.',
    rule:'Maak één netwerk. Elk getal geeft aan hoeveel bruggen dat eiland nodig heeft.',
    help:'Tik op twee eilanden op dezelfde rij of kolom, of sleep van het ene naar het andere. Herhaal voor een dubbele brug en nog eens om te wissen. Je kunt ook tussen twee eilanden tikken. Bruggen mogen elkaar en andere eilanden niet kruisen.'
  }
]
const colors=['#ed4266','#286de6','#009778','#f28917','#8247d7','#09899e','#a34b29']
const symbols=['●','◆','▲','★','✚','■','♥']
const colorNames=['Rood','Blauw','Groen','Oranje','Paars','Turkoois','Bruin']
const board=$('board'), popup=$('popup')
let state=Progress.load(), userId=null
const profile=m=>Progress.profile(state,m)
let mode=null, puzzle,g,n, active=-1, cursor=-1, drag=null, won=false, audio, storageWarning=false

function save(){
  try{Progress.save(state,userId);storageWarning=false}
  catch{storageWarning=true}
  $('storage-warning').hidden=!storageWarning
}

function saveMove(){
  g.updated=Math.max(Date.now(),(g.updated??0)+1)
  if(won){
    g.completed=g.num
    updateProgress()
  }
  save()
  window.dispatchEvent(new CustomEvent('punt-progress',{detail:{solved:won}}))
}

function refreshGame(){
  if(mode===null)return
  start(mode,profile(mode).level,false)
}

window.puntProgress={
  get rows(){return Progress.rows(state)},
  get guestRows(){return Progress.rows(Progress.load())},
  get userId(){return userId},
  switchUser(next){
    if(userId===next)return
    const {color,sound}=state
    drag=null
    userId=next
    state=Progress.load(userId)
    state.color=color
    state.sound=sound
    refreshGame()
    updateProgress()
  },
  merge(rows){
    if(drag){
      const owner=userId
      board.addEventListener('lostpointercapture',()=>{
        if(userId===owner)window.puntProgress.merge(rows)
      },{once:true})
      return
    }
    const level=mode===null?null:profile(mode).level
    const boardBefore=mode===null?null:profile(mode).games[level]
    const playedModes=new Set(Progress.rows(state).map(row=>row.mode))
    if(!Progress.merge(state,rows))return
    for(let m=0;m<modes.length;m++){
      const group=profile(m)
      if(playedModes.has(m))continue
      const latest=Progress.rows(state).filter(row=>row.mode===m).sort((a,b)=>b.updated-a.updated)[0]
      if(latest)group.level=latest.level
    }
    if(mode!==null&&(finished(mode,level)||level!==profile(mode).level||boardBefore!==profile(mode).games[level]))refreshGame()
    updateProgress()
    save()
  }
}
window.addEventListener('storage',event=>{
  if(event.key===(userId?'punt-v1:'+userId:'punt-v1'))window.puntProgress.merge(Progress.rows(Progress.load(userId)))
})

function theme(i){
  state.color=i
  document.documentElement.style.setProperty('--ink',palettes[i][1])
  document.documentElement.style.setProperty('--line',palettes[i][2])
}
theme(state.color)

function chime(notes=[523]){
  if(!state.sound || !window.AudioContext)return
  try{
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume()
    notes.forEach((hz,i)=>{
      const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+i*.11
      osc.frequency.value=hz
      gain.gain.setValueAtTime(.0001,t)
      gain.gain.exponentialRampToValueAtTime(.09,t+.015)
      gain.gain.exponentialRampToValueAtTime(.0001,t+.32)
      osc.connect(gain).connect(audio.destination)
      osc.start(t);osc.stop(t+.34)
    })
  }catch{}
}
function soundIcon(){
  $('sound').innerHTML=icon(state.sound?'sound':'mute')
  $('sound').title=state.sound?'Geluid uitzetten':'Geluid aanzetten'
  $('sound').setAttribute('aria-label',$('sound').title)
}
soundIcon()
$('sound').onclick=()=>{state.sound=!state.sound;soundIcon();chime([523,659]);save()}

function dialog(title,content){
  $('dialogTitle').textContent=title
  $('content').innerHTML=content
  popup.style.setProperty('--main',mode===null?'var(--ink)':getComputedStyle($('game')).getPropertyValue('--main'))
  popup.showModal()
}
function option(label,fn,selected=false){
  const button=document.createElement('button')
  button.className='option'
  button.innerHTML=label
  button.setAttribute('aria-pressed',selected)
  button.onclick=()=>{popup.close();fn()}
  $('content').append(button)
}
$('results').onclick=()=>{
  const results=Progress.results(state).map(group=>group.map(count=>Math.min(count,LEVEL_SIZE)))
  const total=results.flat().reduce((sum,count)=>sum+count,0)
  const summary=total===1?'1 puzzel opgelost':total+' puzzels opgelost'
  const note=storageWarning?'Opslaan lukt momenteel niet in deze browser.':
    userId?'Bekijk je synchronisatiestatus onder Account.':'Opgeslagen in deze browser.'
  dialog('Mijn resultaten','<p><strong>'+summary+'</strong> · '+note+'</p>'+
    modes.map(({name},mode)=>'<h3>'+name+'</h3><dl class="result-list">'+
      names.map((level,i)=>'<div><dt>'+level+'</dt><dd>'+results[mode][i]+'</dd></div>').join('')+
      '</dl>').join(''))
  option(userId?'Account':'Inloggen om overal verder te spelen',()=>$('account').click())
}
$('close').onclick=()=>popup.close()
popup.onclick=e=>{if(e.target===popup){
  const r=popup.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)popup.close()
}}
$('theme').onclick=()=>{
  dialog('Kies je kleurthema','')
  palettes.forEach(([name,a,b],i)=>option('<i style="background:linear-gradient(90deg,'+a+' 50%,'+b+' 50%)"></i>'+name,()=>{theme(i);save()},state.color===i))
}
$('help').onclick=()=>{
  const keys=['Gebruik de pijltjestoetsen om je lijn te tekenen.','Verplaats de aanwijzer met de pijltjestoetsen en kies een punt met Enter. Gebruik daarna de pijltjestoetsen om te tekenen. Druk op Escape om los te laten.','Gebruik de pijltjestoetsen en kies twee eilanden met Enter.']
  dialog('Zo speel je',mode===null?modes.map(m=>'<h3>'+m.name+'</h3><p>'+m.rule+'</p>').join('')+'<p>De vijf balkjes tellen je opgeloste puzzels per niveau. Los alle 100 puzzels van een niveau op om een beker te verdienen. Daarna ga je door naar het volgende open niveau.</p>':
    '<p>'+modes[mode].rule+'</p><p>'+modes[mode].help+'</p><h3>Toetsenbord</h3><p>'+keys[mode]+'</p>')
}
function chooseLevel(){
  const p=profile(mode)
  dialog('Kies je niveau','')
  names.forEach((name,i)=>{
    const size=i+(mode===2?5:4)
    const done=finished(mode,i)
    const detail=done?'🏆 100/100':size+' × '+size
    option((i+1)+'. '+name+'<span>'+detail+'</span>',()=>start(mode,i),i===p.level)
    $('content').lastElementChild.disabled=done
  })
}
$('level').onclick=chooseLevel
$('home').onclick=()=>{
  mode=null;drag=null
  $('game').hidden=true
  $('menu').hidden=false
  updateProgress()
  window.scrollTo(0,0)
}
modes.forEach(({name,desc},i)=>{
  const card=document.createElement('button')
  card.className='card mode'+i
  card.innerHTML='<span class="art">'+preview(i)+'</span><strong>'+name+'</strong><span class="desc">'+desc+'</span><span class="play">'+icon('play')+'Spelen</span><span class="level-bars"></span>'
  card.onclick=()=>{
    const first=!profile(i).games.some(Boolean)
    start(i)
    if(first)chooseLevel()
  }
  $('cards').append(card)
  const tab=document.createElement('button')
  tab.textContent=name
  tab.onclick=()=>{if(mode!==i)start(i)}
  $('switch').append(tab)
})

function finished(m,level){
  return profile(m).games[level]?.completed>=LEVEL_SIZE
}

function openLevel(m,from){
  for(let offset=0;offset<names.length;offset++){
    const level=(from+offset)%names.length
    if(!finished(m,level))return level
  }
  return -1
}

function showAward(m,level,next){
  const allDone=next===-1
  const title=allDone?modes[m].name+' uitgespeeld!':names[level]+' voltooid!'
  const total=allDone?names.length*LEVEL_SIZE:LEVEL_SIZE
  const subtitle=allDone?'Alle vijf niveaus voltooid':modes[m].name+' · Niveau '+(level+1)
  dialog(title,`<div class="award">
    <div class="cup" aria-hidden="true">🏆</div>
    <strong>${total} van ${total}</strong>
    <p>${subtitle}</p>
    <button class="primary" id="continue-game">${allDone?'Kies een ander spel':'Verder met '+names[next]}</button>
  </div>`)
  $('continue-game').onclick=()=>popup.close()
  $('continue-game').focus()
}

// A rising sparkle with a lingering metallic ring, using the game's sound setting.
function awardSound(){
  if(!state.sound||!window.AudioContext)return
  try{
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume()
    for(const [i,hz] of [880,1420,2190,3160,4280].entries()){
      const tone=audio.createOscillator()
      const gain=audio.createGain()
      const t=audio.currentTime+i*.085
      tone.frequency.setValueAtTime(hz*.65,t)
      tone.frequency.exponentialRampToValueAtTime(hz,t+.09)
      gain.gain.setValueAtTime(.0001,t)
      gain.gain.exponentialRampToValueAtTime(.066/(i+1),t+.03)
      gain.gain.exponentialRampToValueAtTime(.0001,t+1.35)
      tone.connect(gain).connect(audio.destination)
      tone.start(t)
      tone.stop(t+1.4)
    }
  }catch{}
}

function finishLevel(){
  const m=mode,level=profile(m).level
  const next=openLevel(m,level+1)
  awardSound()
  if(next===-1)$('home').click()
  else start(m,next)
  showAward(m,level,next)
}


function levelMeter(m,level,compact){
  const game=profile(m).games[level]
  const target=LEVEL_SIZE
  const count=Math.min(game?.completed??0,target)
  const label=names[level]+', '+count+' van '+target+' opgelost'
  const title=compact?'Niv. '+(level+1):'Opgelost'
  return `<span class="meter" title="${label}" role="img" aria-label="${label}">
    <span>${count===target?'🏆 ':''}${title}</span>
    <span class="track"><span style="width:${100*count/target}%"></span></span>
    <span>${count}/${target}</span>
  </span>`
}

function updateProgress(){
  if(mode===null){
    Array.from($('cards').children).forEach((card,m)=>{
      card.querySelector('.level-bars').innerHTML=names.map((_,level)=>levelMeter(m,level,true)).join('')
    })
  }else{
    $('level-progress').innerHTML=levelMeter(mode,profile(mode).level,false)
  }
}
updateProgress()

const initial=()=>mode===0?[puzzle.marks[0]]:mode===1?puzzle.ends.map(()=>[]):puzzle.edges.map(()=>0)
function start(m,level=profile(m).level,scroll=true){
  level=openLevel(m,level)
  if(level===-1){
    $('home').click()
    showAward(m,0,-1)
    return
  }
  mode=m; active=cursor=-1;drag=null
  const p=profile(mode)
  p.level=level
  g=p.games[level]??={num:1}
  puzzle=modes[m].create(level,g.num)
  n=puzzle.n
  g.path??=initial()
  g.history??=[]
  g.completed??=g.num-1
  $('menu').hidden=true
  $('game').hidden=false
  $('game').className='mode'+m
  Array.from($('switch').children).forEach((tab,i)=>tab.setAttribute('aria-current',i===m))
  $('rule').textContent=modes[m].rule
  $('level').innerHTML=names[level]+icon('down')
  $('number').textContent='Puzzel '+g.num
  board.setAttribute('viewBox','0 0 '+n*100+' '+n*100)
  board.setAttribute('aria-label',modes[m].name+' – puzzelveld van '+n+' bij '+n)
  render()
  if(won)g.completed=g.num
  updateProgress()
  save()
  if(scroll)window.scrollTo(0,0)
}

const x=v=>v%n*100+50, y=v=>Math.floor(v/n)*100+50
const near=(a,b)=>Puzzles.distance(n,a,b)===1
function dot(v,r,fill,stroke='none',width=0){
  return `<circle cx="${x(v)}" cy="${y(v)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
}
function label(v,str,color='white',size=36){
  return `<text x="${x(v)}" y="${y(v)}" text-anchor="middle" dy=".35em" font-size="${size}" fill="${color}">${str}</text>`
}
function line(path,color,width,dx=0,dy=0){
  return `<polyline stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" fill="none" points="${path.map(v=>(x(v)+dx)+','+(y(v)+dy)).join(' ')}"/>`
}
const complete=(p,i)=>p.length>1&&puzzle.ends[i].includes(p.at(-1))
const sums=()=>Puzzles.counts(puzzle.islands,puzzle.edges,g.path)
function render(message){
  const p=g.path
  let svg='',status,count
  if(mode!==2) for(let j=1;j<n;j++)
    svg+='<path d="M'+j*100+' 0v900M0 '+j*100+'h900" stroke="#d8e4ed" stroke-width="2"/>'
  if(mode===0){
    const next=puzzle.marks.findIndex(v=>!p.includes(v))
    won=p.length===n*n
    for(const v of p)svg+=dot(v,46,'var(--pale)')
    svg+=line(p,'var(--line)',34)+dot(p.at(-1),23,'var(--line)')
    puzzle.marks.forEach((v,i)=>{
      if(i===next)svg+=dot(v,41,'var(--line)')
      svg+=dot(v,31,p.includes(v)?'var(--ink)':'var(--navy)')+label(v,i+1)
    })
    status='Op naar '+(next+1)
    count=p.length+' / '+n*n+' vakjes'
  }else if(mode===1){
    const done=p.filter(complete).length
    won=done===p.length
    p.forEach((path,i)=>{
      if(path.length)svg+=line(path,colors[i],28)
      if(active===i)svg+=dot(path.at(-1),41,'none',colors[i],5)
    })
    puzzle.ends.forEach((pair,i)=>pair.forEach(v=>{
      svg+=dot(v,32,colors[i],'white',4)+label(v,complete(p[i],i)?'✓':symbols[i],'white',28)
    }))
    status=active<0?'Kies een kleur':colorNames[active]+' verbinden'
    count=done+' / '+p.length+' paren'
  }else{
    const totals=sums()
    const done=puzzle.islands.filter(v=>totals[v]===puzzle.goals[v]).length
    const full=done===puzzle.islands.length
    won=full&&Puzzles.connected(puzzle,p)
    for(let i=0;i<n*n;i++)svg+=dot(i,4,'#c4d6e4')
    puzzle.edges.forEach(({a,b},i)=>{
      const dx=x(a)===x(b)?11:0,dy=dx?0:11
      if(p[i]===2)svg+=line([a,b],'var(--main)',10,dx,dy)+line([a,b],'var(--main)',10,-dx,-dy)
      else if(p[i])svg+=line([a,b],'var(--main)',12)
      else if((a===active||b===active)&&!puzzle.edges[i].cross.some(j=>p[j]))
        svg+='<g stroke-dasharray="6 16">'+line([a,b],'#ecb17b',6)+'</g>'
    })
    puzzle.islands.forEach(v=>{
      const full=totals[v]===puzzle.goals[v]
      if(v===active)svg+=dot(v,44,'#ffd9a1')
      svg+=dot(v,33,full?'var(--main)':'white','var(--main)',5)+label(v,puzzle.goals[v],full?'white':'var(--navy)',38)
    })
    status=full?'Verbind alle groepen':active<0?'Kies een eiland':totals[active]+' van '+puzzle.goals[active]+' bruggen'
    count=done+' / '+puzzle.islands.length+' eilanden'
  }
  if(cursor>=0 && mode!==0)svg+=`<rect x="${x(cursor)-47}" y="${y(cursor)-47}" width="94" height="94" rx="18" stroke="#183451" stroke-width="5" fill="none"/>`
  board.innerHTML=svg
  $('msg').textContent=won?'Goed gedaan!':message||status
  $('count').textContent=count
  $('action').innerHTML=won?icon('play')+'Volgende':icon('hint')+'Hint'
  $('undo').disabled=!g.history.length && !(mode===0&&p.length>1)
  $('reset').disabled=JSON.stringify(p)===JSON.stringify(initial())
}

function change(next,selected=-1,message){
  const before=won
  g.history.push([g.path,active])
  if(g.history.length>100)g.history.shift()
  g.path=next
  active=selected
  render(message)
  saveMove()
  if(won&&!before){
    if(g.num===LEVEL_SIZE)finishLevel()
    else chime([523,659,784,1047])
    const confetti=document.createElement('div')
    confetti.id='confetti'
    for(let i=0;i<55;i++){
      const piece=document.createElement('i')
      piece.style.cssText='left:'+Math.random()*100+'%;background:'+colors[i%colors.length]+';animation-delay:'+Math.random()*.55+'s'
      confetti.append(piece)
    }
    const container=popup.open?popup:document.body
    container.append(confetti)
    setTimeout(()=>confetti.remove(),2400)
  }
}
$('undo').onclick=()=>{
  if(g.history.length)[g.path,active]=g.history.pop()
  else if(mode===0&&g.path.length>1)g.path.pop()
  cursor=-1
  render();saveMove()
}
$('reset').onclick=()=>change(initial())
function numberMove(v,tap){
  const p=g.path, marks=puzzle.marks
  if(p.at(-1)===v)return
  if(p.includes(v)){
    if(tap||p.at(-2)===v)change(p.slice(0,p.indexOf(v)+1))
    return
  }
  if(!near(p.at(-1),v))return
  if(marks.includes(v)&&marks.find(z=>!p.includes(z))!==v)return render('Volg de volgorde')
  if(v===marks.at(-1)&&p.length<n*n-1)return render('Vul eerst alle vakjes')
  change([...p,v])
  if(!popup.open&&!won&&marks.includes(v))chime()
}
function setPair(i,path,message){
  const next=g.path.slice()
  next[i]=path
  change(next,complete(path,i)?-1:i,message)
  if(!popup.open&&complete(path,i)&&!won)chime([523,784])
}
function pairMove(v,tap){
  const paths=g.path, end=puzzle.ends.findIndex(pair=>pair.includes(v))
  const owner=paths.findIndex(path=>path.includes(v))
  const p=paths[active]
  if(tap && end>=0 && (end!==active||v===p[0])){
    if(paths[end].length===1){active=end;render()}
    else setPair(end,[v])
    return
  }
  if(tap && owner>=0){
    const cut=paths[owner].slice(0,paths[owner].indexOf(v)+1)
    if(cut.length===paths[owner].length){active=owner;render()}
    else setPair(owner,cut)
    return
  }
  if(!p||p.at(-1)===v||!near(p.at(-1),v))return
  if(v===p.at(-2))return setPair(active,p.slice(0,-1))
  if(owner>=0||end>=0&&end!==active)return render('Deze plek is bezet')
  setPair(active,[...p,v])
}

function bridgeMove(v){
  const {edges,islands,goals}=puzzle
  const island=islands.includes(v)
  if(island&&v===active){active=-1;return render()}
  const choices=edges.flatMap(({a,b,tiles},i)=>
    (island?[a,b].includes(active)&&[a,b].includes(v):tiles.includes(v))?[i]:[])
  if(!choices.length&&island){active=v;return render()}
  if(!choices.length)return
  const i=choices.find(j=>g.path[j])??choices.find(j=>[edges[j].a,edges[j].b].includes(active))??choices[0]
  const {a,b,cross}=edges[i]
  if(cross.some(j=>g.path[j]))return render('Bruggen mogen niet kruisen')
  const totals=sums(), next=g.path.slice()
  const full=totals[a]>=goals[a]||totals[b]>=goals[b]
  if(full&&!next[i])return render('Eiland heeft al genoeg bruggen')
  next[i]=full?0:(next[i]+1)%3
  change(next)
  if(!popup.open&&!won&&next[i])chime()
}

function hint(){
  const p=g.path,s=puzzle.solution
  if(won){
    if(g.num>=LEVEL_SIZE)return finishLevel()
    const profileNow=profile(mode)
    profileNow.games[profileNow.level]={num:g.num+1,completed:g.num,updated:g.updated}
    start(mode)
    return saveMove()
  }
  // Give one step towards a known solution. If a move conflicts, undo only
  // the divergent part. The player's previous attempt stays in the undo stack.
  const back='Terug naar een mogelijke route'
  if(mode===0){
    const j=p.findIndex((v,i)=>s[i]!==v)
    if(j>=0)return change(p.slice(0,j),-1,back)
    return numberMove(s[p.length])
  }
  if(mode===1){
    const routes=s.map((path,i)=>p[i][0]===path.at(-1)?path.slice().reverse():path)
    const order=p.map((_,i)=>i)
    if(active>=0)order.unshift(active)
    for(const i of order){
      if(complete(p[i],i))continue
      const route=routes[i],j=p[i].findIndex((v,k)=>route[k]!==v)
      if(j>=0)return setPair(i,p[i].slice(0,j),back)
      const extended=route.slice(0,Math.max(2,p[i].length+1))
      const owner=p.findIndex((path,k)=>k!==i && path.includes(extended.at(-1)))
      if(owner>=0){
        const path=p[owner]
        return setPair(owner,path.slice(0,path.indexOf(extended.at(-1))),'Ruimte voor een andere lijn')
      }
      return setPair(i,extended)
    }
  }
  const next=p.slice(), excess=p.findIndex((w,i)=>w>s[i])
  if(excess>=0)next[excess]--
  else next[p.findIndex((w,i)=>w<s[i])]++
  change(next,-1,excess>=0?'Een brug minder':'Een brug erbij')
}
$('action').onclick=hint
const move=(v,tap)=>[numberMove,pairMove,bridgeMove][mode](v,tap)
function tile(e){
  const r=board.getBoundingClientRect()
  const a=Math.floor((e.clientX-r.left)*n/r.width),b=Math.floor((e.clientY-r.top)*n/r.height)
  return a<0||b<0||a>=n||b>=n?-1:a+n*b
}
board.onpointerdown=e=>{
  if(drag||e.button!==0)return
  const v=tile(e)
  if(v<0)return
  cursor=-1
  drag={id:e.pointerId,from:v}
  board.setPointerCapture(e.pointerId)
  move(v,true)
}
board.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||mode===2)return
  const v=tile(e)
  if(v<0)return
  // Fill skipped cells when a quick swipe passes several in a straight line.
  const tip=()=>mode===0?g.path.at(-1):g.path[active]?.at(-1)
  let a=tip()
  if(a==null||v===a||x(a)!==x(v)&&y(a)!==y(v))return
  const step=Math.sign(v-a)*(x(a)===x(v)?n:1)
  while(a!==v){
    a+=step
    move(a,false)
    if(!drag||tip()!==a)break
  }
}
board.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  const v=tile(e)
  if(mode===2&&v>=0&&v!==drag.from&&active===drag.from&&puzzle.islands.includes(v))bridgeMove(v)
  else if(mode!==2)board.onpointermove(e)
  drag=null
}
board.onlostpointercapture=()=>{drag=null}
document.onkeydown=e=>{
  if(mode===null||popup.open||e.altKey||e.ctrlKey||e.metaKey)return
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-n,ArrowDown:n}[e.key]
  if(mode!==0 && document.activeElement===board){
    if(e.key==='Escape'){active=-1;render();return}
    if(e.key==='Enter'||e.key===' '){e.preventDefault();if(cursor>=0)move(cursor,true);return}
  }
  if(!delta)return
  e.preventDefault()
  board.focus({preventScroll:true})
  const from=mode===0?g.path.at(-1):mode===1&&active>=0?g.path[active].at(-1):cursor
  const v=from+delta
  if(v<0||v>=n*n||!near(from,v))return
  cursor=v
  if(mode===0||mode===1&&active>=0)move(v,false)
  else render()
}
board.onfocus=()=>{
  if(mode!==0&&cursor<0&&!drag){cursor=mode===1?puzzle.ends[0][0]:puzzle.islands[0];render()}
}
board.onblur=()=>{if(cursor>=0&&mode!==null){cursor=-1;render()}}
