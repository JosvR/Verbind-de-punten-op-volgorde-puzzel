const url='https://fmbqxxzmitigckqmzpsg.supabase.co'
const key='sb_publishable_BKlnwKwoBi9NTW0AHc-uww_O0dLFr9s'
const sdk='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm'
const progress=window.puntProgress
const account=document.getElementById('account')
let client, player, loading, syncing, timer
let status=''

function notice(message){
  status=message
  const messageBox=document.getElementById('account-status')
  if(popup.open&&messageBox)messageBox.textContent=message
}

function showAccount(){
  const loggedIn=Boolean(player)
  const body=loggedIn?
    '<p id="account-email"></p><p id="account-status" role="status"></p>':
    '<p>Ontvang eenmalig een inloglink per e-mail. Gebruik op elk apparaat hetzelfde e-mailadres.</p>'+
    '<form class="account-form"><label for="account-email">E-mailadres</label>'+
    '<input id="account-email" name="email" type="email" autocomplete="email" maxlength="254" required>'+
    '<button class="option" type="submit">Stuur mij een inloglink</button></form>'+
    '<p id="account-status" role="status"></p>'
  dialog(loggedIn?'Mijn account':'Inloggen',body)
  notice(status)
  if(loggedIn){
    document.getElementById('account-email').textContent=player.email
    if(progress.guestRows.length){
      option('Neem gastvoortgang van dit apparaat mee',()=>{
        progress.merge(progress.guestRows)
        showAccount()
        queueSync()
      })
    }
    option('Nu synchroniseren',()=>{showAccount();sync()})
    option('Uitloggen',async()=>{
      clearTimeout(timer)
      await syncing
      await sync()
      const {error}=await client.auth.signOut({scope:'local'})
      if(error){status='Uitloggen lukt momenteel niet.';showAccount()}
    })
  }else{
    document.querySelector('.account-form').addEventListener('submit',sendLink)
  }
}

async function sendLink(event){
  event.preventDefault()
  const form=event.currentTarget
  const email=new FormData(form).get('email').trim()
  const button=form.querySelector('button')
  button.disabled=true
  notice('Inloglink aanvragen…')
  try{
    await connect()
    const redirect=new URL(location.pathname,location.origin).href
    const {error}=await client.auth.signInWithOtp({email,options:{emailRedirectTo:redirect}})
    if(error)throw error
    notice('Controleer je inbox en open de inloglink op dit apparaat.')
  }catch(error){
    const messages={
      over_email_send_rate_limit:'Er is kortgeleden al een link aangevraagd. Wacht even en probeer opnieuw.',
      email_address_not_authorized:'Inloggen is voor dit e-mailadres nog niet beschikbaar.'
    }
    notice(messages[error.code]??'De inloglink kon niet worden verstuurd. Probeer het later opnieuw.')
  }finally{button.disabled=false}
}

function connect(){
  if(loading)return loading
  loading=import(sdk).then(({createClient})=>{
    client=createClient(url,key,{auth:{storageKey:'punt-v1-auth'}})
    client.auth.onAuthStateChange((event,session)=>{
      const next=session?.user
      if(next?.id===player?.id)return
      player=next
      progress.switchUser(next?.id??null)
      account.textContent=next?'Mijn account':'Inloggen om overal verder te spelen'
      if(popup.open&&document.getElementById('account-status'))popup.close()
      notice(next?'Voortgang synchroniseren…':'')
      if(next)setTimeout(sync,0)
    })
  }).catch(error=>{loading=null;throw error})
  return loading
}

async function sync(){
  if(!player||syncing)return syncing
  const id=player.id
  notice('Voortgang synchroniseren…')
  syncing=(async()=>{
    try{
      const {data,error}=await client.rpc('punt_sync_progress',{incoming:progress.rows})
      if(error)throw error
      if(player?.id!==id)return
      progress.merge(data)
      notice('Je voortgang is bijgewerkt.')
    }catch{
      if(player?.id===id)notice('Synchroniseren lukt momenteel niet. Je voortgang blijft in deze browser bewaard.')
    }finally{syncing=null}
  })()
  return syncing
}

function queueSync(event){
  if(!player)return
  clearTimeout(timer)
  timer=setTimeout(async()=>{
    await syncing
    sync()
  },event?.detail?.solved?0:700)
}
account.onclick=showAccount
window.addEventListener('punt-progress',queueSync)
window.addEventListener('online',queueSync)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&player){
    clearTimeout(timer)
    sync()
  }else queueSync()
})
setInterval(()=>{if(!document.hidden)queueSync()},45000)
const callback=new URLSearchParams(location.hash.slice(1))
if(callback.has('error_code')){
  status='Deze inloglink is verlopen of al gebruikt. Vraag een nieuwe link aan.'
  history.replaceState(null,'',location.pathname+location.search)
  showAccount()
}
if(callback.has('access_token')||localStorageSafe())connect().catch(()=>{})
function localStorageSafe(){
  try{return Boolean(localStorage.getItem('punt-v1-auth'))}catch{return false}
}
