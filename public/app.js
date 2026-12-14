const $=s=>document.querySelector(s)
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const win=$('#window'), main=$('main'), input=$('input'), menu=$('#menu')
let posts=[], generation=0
function show(open=true){
  win.hidden=!open
  $('#task').classList.toggle('inactive',!open)
  menu.hidden=true
}
$('#min').onclick=$('#close').onclick=()=>show(false)
$('#desktop').onclick=()=>show()
$('#task').onclick=()=>show(win.hidden)
$('#max').onclick=()=>win.classList.toggle('full')
$('#back').onclick=()=>history.back()
$('#forward').onclick=()=>history.forward()
$('#folders').onclick=()=>win.classList.toggle('toggle')
$('#start').onclick=()=>menu.hidden=!menu.hidden
document.addEventListener('click',e=>{if(!e.target.closest('#start')) menu.hidden=true})
document.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.hidden=true;win.classList.remove('toggle')}})
$('#menu a').onclick=()=>show()
$('#rover').onclick=$('#startSearch').onclick=$('#find').onclick=()=>{
  show()
  win.classList.toggle('toggle',matchMedia('(max-width:760px)').matches)
  input.focus()
  input.select()
}
$('form').onsubmit=e=>{
  e.preventDefault()
  location.hash=input.value.trim()?'search/'+encodeURIComponent(input.value.trim()):'home'
  win.classList.remove('toggle')
}
function tick(){$('time').textContent=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}
tick()
setInterval(tick,10000)
async function get(path){
  const res=await fetch(path,{cache:'no-cache'})
  if(!res.ok) throw Error(path)
  return res
}
const meta=p=>'<div class="meta">'+esc(p.date)+' &nbsp; | &nbsp; '+esc(p.duration)+' &nbsp; | &nbsp; <a href="#category/'+encodeURIComponent(p.category)+'">'+esc(p.category)+'</a></div>'
async function render(){
  const version=++generation
  show()
  if(matchMedia('(max-width:760px)').matches) win.classList.remove('toggle')
  const [route,anchor]=location.hash.slice(1).split('#')
  const [mode,key='',num]=route.split('/')
  const value=decodeURIComponent(key)
  if(mode==='post'&&main.dataset.route===route&&main.querySelector('article')){
    if(anchor) document.getElementById(decodeURIComponent(anchor))?.scrollIntoView()
    else main.scrollTop=0
    return
  }
  delete main.dataset.route
  const post=mode==='post'&&posts.find(p=>p.id===value)
  const cat=mode==='category'?value:''
  input.value=mode==='search'?value:''
  const label=post?post.title:cat||(input.value?'Search results for “'+input.value+'”':'All posts')
  $('#location').textContent='My Blog  ›  '+label
  $('#go').href=location.hash||'#home'
  document.title=label+' – Justin Verstijnen'
  trackPage(mode==='search'?'search':route||'home',mode==='search'?'Search':document.title)
  const counts=new Map()
  posts.forEach(p=>counts.set(p.category,(counts.get(p.category)||0)+1))
  $('#categories').innerHTML=[['All posts',posts.length],...[...counts].sort(([a],[b])=>a.localeCompare(b))].map(([name,n],i)=>
    '<a class="'+(name===(post?.category||cat||'All posts')?'active':'')+'" href="#'+(i?'category/'+encodeURIComponent(name):'home')+'">'+icon('folder')+esc(name)+'<small>'+n+'</small></a>').join('')
  main.scrollTop=0
  if(post){
    $('#status').textContent=post.category
    main.innerHTML='<article><a href="#home">← All posts</a><h1>'+esc(post.title)+'</h1>'+meta(post)+'<p class="lead">'+esc(post.excerpt)+'</p><div id="body">Loading…</div><hr><a href="https://justinverstijnen.nl'+encodeURI(post.path)+'">Read original article ↗</a></article>'
    const content=await (await get('posts/'+post.id+'.html')).text()
    if(version!==generation) return
    $('#body').innerHTML=content
    formatArticle($('#body'))
    main.dataset.route=route
    articleAd($('#body'))
    if(anchor) document.getElementById(decodeURIComponent(anchor))?.scrollIntoView()
    return
  }
  const matches=posts.filter(p=>(!cat||cat===p.category)&&[p.title,p.category,p.excerpt].join(' ').toLowerCase().includes(input.value.toLowerCase()))
  const pages=Math.ceil(matches.length/10)
  const page=Math.max(1,Math.min(pages,parseInt(num)||1))
  $('#status').textContent=matches.length+' article'+(matches.length===1?'':'s')
  const link=n=>'#'+(mode||'home')+'/'+encodeURIComponent(value)+'/'+n
  main.innerHTML='<div class="hero">'+icon('pc')+'<div><h1>Justin Verstijnen</h1>Microsoft Cloud &amp; Infrastructure</div></div>'+
    '<h2 class="heading">'+esc(label==='All posts'?'Latest blog posts':label)+'</h2>'+
    matches.slice((page-1)*10,page*10).map(p=>'<section class="post">'+icon('doc')+'<div><h2><a href="#post/'+p.id+'">'+esc(p.title)+'</a></h2>'+meta(p)+'<p>'+esc(p.excerpt)+'</p></div></section>').join('')+
    (!matches.length?'<p>No posts found. <a href="#home">Show all posts</a></p>':'<div class="pages">'+(page>1?'<a href="'+link(page-1)+'">← Newer</a>':'')+' Page '+page+' of '+pages+' '+(page<pages?'<a href="'+link(page+1)+'">Older →</a>':'')+'</div>')
}
function fail(e){
  console.error(e)
  main.innerHTML='<p>Unable to load this page. <a href="https://justinverstijnen.nl/blog/">Visit the original blog</a></p>'
}
get('profiles.json').then(r=>r.json()).then(profiles=>{
  for(const {name,href,badge} of profiles){
    const link=document.createElement('a'), mark=document.createElement('span')
    mark.textContent=badge
    link.href=href
    link.target='_blank'
    link.rel='noopener'
    link.append(mark,name)
    $('#profiles').append(link)
  }
}).catch(console.error)
get('index.json').then(r=>r.json()).then(data=>{
  posts=data
  window.onhashchange=()=>render().catch(fail)
  return render()
}).catch(fail)
for(const launcher of document.querySelectorAll('[data-open]')){
  launcher.onclick=()=>document.getElementById(launcher.dataset.open).showModal()
}
for(const button of document.querySelectorAll('dialog button')){
  button.onclick=()=>button.closest('dialog').close()
}

function formatArticle(body){
  for(const heading of body.querySelectorAll('.alert-heading')){
    if(/^sources?\b/i.test(heading.textContent.trim())) formatSources(heading)
  }
  for(const quiz of body.querySelectorAll('[data-quiz]')) renderQuiz(quiz)
  for(const table of body.querySelectorAll('table')){
    const frame=document.createElement('div')
    frame.className='table-frame'
    frame.tabIndex=0
    table.replaceWith(frame)
    frame.append(table)
    table.querySelectorAll('thead th').forEach(cell=>cell.scope='col')
  }
  for(const pre of body.querySelectorAll('pre')){
    const box=document.createElement('div')
    box.className='snippet'
    const bar=document.createElement('div')
    bar.className='snippet-bar'
    const title=document.createElement('strong')
    const label=pre.dataset.label||'Plain text'
    title.textContent=label
    const copy=document.createElement('button')
    copy.textContent='Copy'
    copy.title='Copy code to clipboard'
    copy.setAttribute('aria-live','polite')
    let reset
    copy.onclick=async()=>{
      clearTimeout(reset)
      try{
        await navigator.clipboard.writeText(pre.textContent)
        copy.textContent='Copied!'
      }catch{
        const selection=window.getSelection()
        selection.selectAllChildren(pre)
        copy.textContent='Press Ctrl+C'
      }
      reset=setTimeout(()=>copy.textContent='Copy',2400)
    }
    bar.innerHTML=icon('doc')
    bar.append(title,copy)
    pre.tabIndex=0
    pre.replaceWith(box)
    box.append(bar,pre)
  }
}

// Hash routes do not trigger Umami's automatic navigation handler.
let previousPage='', pendingViews=[]
function sendViews(){
  if(!window.umami?.track) return
  for(const view of pendingViews.splice(0)){
    window.umami.track(data=>({...data,...view})).catch(()=>{})
  }
}
document.querySelector('script[data-website-id]')?.addEventListener('load',sendViews)
function trackPage(route,title){
  const url=location.origin+location.pathname+(route==='home'?'':'#'+route)
  if(previousPage===url) return
  pendingViews.push({url,title,referrer:previousPage||document.referrer})
  previousPage=url
  sendViews()
}

function articleAd(body){
  const ad=document.createElement('ins')
  ad.className='adsbygoogle'
  ad.style.cssText='display:block;text-align:center'
  Object.assign(ad.dataset,{adLayout:'in-article',adFormat:'fluid',adClient:'ca-pub-4082816808518335',adSlot:'9865066433'})
  body.append(ad)
  const observer=new ResizeObserver(()=>{
    if(!ad.isConnected || ad.clientWidth===0) return
    observer.disconnect()
    try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}
    catch(e){console.warn('Ad unavailable',e)}
  })
  observer.observe(ad)
  window.addEventListener('hashchange',()=>{if(!ad.isConnected) observer.disconnect()},{once:true})
}

function formatSources(heading){
  const panel=heading.parentElement
  panel.classList.remove('alert')
  panel.classList.add('sources')
  heading.innerHTML=icon('folder')+' Sources'
  for(const p of panel.querySelectorAll('p')){
    if(!p.querySelector('a')&&/^These sources helped me/i.test(p.textContent.trim())) p.remove()
  }
  for(const a of panel.querySelectorAll('a[href]')){
    const u=new URL(a.href)
    if(!/^https?:$/.test(u.protocol)) continue
    a.textContent=u.href
  }
}

function renderQuiz(quiz){
  try{
    const {intro,questions}=JSON.parse(decodeURIComponent(quiz.dataset.quiz))
    quiz.className='quiz'
    const note=document.createElement('p')
    note.textContent=intro
    quiz.append(note)
    for(const q of questions){
      const group=document.createElement('fieldset')
      const title=document.createElement('legend')
      title.textContent=q.question
      const result=document.createElement('div')
      result.setAttribute('role','status')
      group.append(title)
      for(const answer of q.answers){
        const label=document.createElement('label')
        const input=document.createElement('input')
        input.type='radio'
        input.name='answer'
        input.onchange=()=>{
          result.textContent=answer.message||(answer.correct?'Correct!':'Try again.')
          result.className=answer.correct?'correct':'incorrect'
        }
        label.append(input,answer.text)
        group.append(label)
      }
      const form=document.createElement('form')
      group.append(result)
      form.append(group)
      quiz.append(form)
    }
  }catch{
    quiz.textContent='Open the original article to take this quiz.'
  }
  delete quiz.dataset.quiz
}

// Fictional XP status messages. No device or network information is read.
const notice=$('#notice')
let trayButton
function hideNotice(){
  notice.hidden=true
  trayButton?.setAttribute('aria-expanded','false')
  trayButton=null
}
document.addEventListener('click',e=>{
  const button=e.target.closest('#tray button')
  const same=button===trayButton
  hideNotice()
  if(!button||same) return
  trayButton=button
  button.setAttribute('aria-expanded','true')
  notice.querySelector('strong').replaceChildren(button.querySelector('svg').cloneNode(true),button.title)
  notice.querySelector('p').textContent=button.dataset.status
  notice.style.setProperty('--tip',($('#tray').offsetWidth-button.offsetLeft-button.offsetWidth/2-5)+'px')
  notice.hidden=false
})
document.addEventListener('keydown',e=>{if(e.key==='Escape') hideNotice()})
window.addEventListener('resize',hideNotice)
