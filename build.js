import {load} from 'cheerio'
import sanitize from 'sanitize-html'
import {mkdir,writeFile,readFile,cp,rm} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'

const origin='https://justinverstijnen.nl'
const posts=[], links=new Map()
async function page(path){
  const url=new URL(path,origin)
  if(url.origin!==origin) throw Error(url)
  const file='cache/'+createHash('sha256').update(url.href).digest('hex')
  if(process.env.LOCAL_CACHE){
    try{return load(await readFile(file,'utf8'))}catch{}
  }
  for(let n=1;n<=4;n++){
    try{
      const res=await fetch(url,{signal:AbortSignal.timeout(25000)})
      if(!res.ok) throw Error(res.status+' '+url)
      const html=await res.text()
      if(process.env.LOCAL_CACHE) await writeFile(file,html)
      return load(html)
    }catch(e){if(n===4) throw e; await delay(1500*n)}
  }
}
await mkdir('cache',{recursive:true})
await rm('dist',{recursive:true,force:true})
await cp('public','dist',{recursive:true})
await mkdir('dist/posts')
// Use the last known list if the About page is temporarily unavailable.
try {
  const about=await page('/about/')
  const profiles=about('.about-social-grid a').toArray().map(el=>{
    const a=about(el)
    const url=new URL(a.attr('href'),origin)
    const badge=a.find('.about-tile-icon').remove().text().trim()
    return {name:a.text().trim(),href:url.href,badge}
  }).filter(p=>p.name&&p.href.startsWith('https://'))
  if(!profiles.length) throw Error('No profiles found')
  await writeFile('dist/profiles.json',JSON.stringify(profiles,null,2))
}catch(e){console.warn('Using bundled profiles:',e.message)}
let next='/blog/'
const seen=new Set()
while(next){
  if(seen.has(next)) throw Error('Pagination loop')
  seen.add(next)
  const $=await page(next)
  const cards=$('.td-blog-posts-list__item')
  if(!cards.length) throw Error('No cards at '+next)
  for(const card of cards){
    const c=$(card), a=c.find('.jv-blog-card__stretched-link')
    const path=new URL(a.attr('href'),origin).pathname
    if(path==='/getting-started/') continue
    const id=path.replace(/^\/|\/$/g,'').replaceAll('/','~')
    if(!/^[a-z0-9._~-]+$/i.test(id)||!a.text()||links.has(path)) throw Error('Invalid or duplicate article '+path)
    links.set(path,id)
    const meta=c.find('.jv-blog-card__meta-tool')
    posts.push({id,path,title:a.text().trim(),date:meta.eq(0).text().trim(),duration:meta.eq(1).text().trim(),category:c.find('a[href*="/categories/"]').first().text().trim()||'General',excerpt:c.find('.jv-blog-card__excerpt').text().trim()})
  }
  next=$('a[aria-label="Next"]').attr('href')
}
console.log(posts.length,'posts',posts[0])
if(posts.length<190) throw Error('Unexpectedly short archive')
await writeFile('dist/index.json',JSON.stringify(posts))
async function article(p){
  const $=await page(p.path), body=$('main .td-content').first()
  const end=body.find('h2').filter((_,h)=>$(h).text().trim()==='End of the page 🎉')
  end.next('p').remove()
  end.remove()
  // Import quiz content as inert data, never as executable markup.
  body.find('.jv-quiz').each((_,el)=>{
    const quiz=$(el), pre=quiz.closest('pre')
    const data=quiz.find('script.jv-quiz__data').text()
    const out=$('<div>').attr('data-quiz',encodeURIComponent(data))
    if(pre.length) pre.replaceWith(out)
    else quiz.replaceWith(out)
  })
  body.find('h1:first-child,.lead,.jv-post-meta,.article-footer-actions,.article-footer-terms,.td-page-meta__lastmod,ul.justify-content-between,.td-heading-self-link,script,style,button').remove()
  if(body.text().trim().length<30) throw Error('Empty article '+p.path)
  body.find('a[href],img[src],video[src],source[src]').each((_,el)=>{
    const attr=el.name==='a'?'href':'src'
    const url=new URL($(el).attr(attr),origin+p.path)
    const id=url.origin===origin&&links.get(url.pathname)
    $(el).attr(attr,id&&attr==='href'?'#post/'+id+url.hash:url.href)
    if(el.name==='img') $(el).attr('loading','lazy')
  })
  // Preserve Docsy labels without copying Bootstrap controls or inline styling.
  body.find('pre').each((_,el)=>{
    const pre=$(el), card=pre.closest('.td-card')
    const label=card.find('.card-header').first()
    const language=pre.find('code').attr('data-lang')
    pre.attr('data-label',label.text().trim().replaceAll('**','')||language||'Plain text')
    if(card.find('pre').length===1) label.remove()
  })
  const html=sanitize(body.html(),{
    allowedTags:[...sanitize.defaults.allowedTags,'img','details','summary','video','source','kbd','mark','del','figure','figcaption'],
    allowedClasses:{
      div:['alert','alert-heading','alert-info','alert-success','alert-warning','alert-danger'],
      span:['k','kd','kt','kc','nb','nv','vm','c','cm','s','s1','s2','sd','sh','se','mi','mf','mh','m','nt','na','nc','nd','py']
    },
    allowedAttributes:{div:['data-quiz'],pre:['data-label'],'*':['id','colspan','rowspan'],a:['href','title'],img:['src','alt','loading'],video:['controls','src'],source:['src','type'],ol:['start']},
    allowedSchemes:['https','http','mailto','tel']
  })
  await writeFile('dist/posts/'+p.id+'.html',html)
}
const queue=[...posts]
await Promise.all(Array.from({length:5},async()=>{while(queue.length) await article(queue.shift())}))
console.log('Archive complete')

