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
  const post=mode==='post'&&posts.find(p=>p.id===value)
  const cat=mode==='category'?value:''
  input.value=mode==='search'?value:''
  const label=post?post.title:cat||(input.value?'Search results for “'+input.value+'”':'All posts')
  $('#location').textContent='My Blog  ›  '+label
  $('#go').href=location.hash||'#home'
  document.title=label+' – Justin Verstijnen'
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
