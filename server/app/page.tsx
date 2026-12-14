'use client'
import {useEffect,useState} from 'react'
type Stats={day:string,rows:{day:string,code:string,n:number}[]}
export default function Page(){
 const [data,set]=useState<Stats>(),[error,msg]=useState(''),[period,choose]=useState(0)
 async function refresh(){
 const key=location.hash.slice(1)
 if(!key)return msg('Для просмотра статистики откройте личную ссылку.')
 try{
 const r=await fetch('/stats',{headers:{'X-Key':key},cache:'no-store'})
 if(r.status===403)return msg('Проверьте личную ссылку.')
 if(!r.ok)throw Error()
 set(await r.json());msg('')
 }catch{msg('Не удалось обновить данные. Попробуйте ещё раз.')}
 }
 useEffect(()=>{refresh();const id=setInterval(refresh,30000);return()=>clearInterval(id)},[])
 const rows=Array.from({length:10},(_,i)=>{
 const code=String(i+1).padStart(2,'0')
 return {code,n:data?.rows.filter(x=>x.code===code&&(!period||Date.parse(data.day)-Date.parse(x.day)<period*86400000)).reduce((a,x)=>a+x.n,0)||0}
 })
 const total=rows.reduce((a,x)=>a+x.n,0)
 return <main><header><b>▦　School eSports</b><span>Fortnite · 2026</span></header>
 {error&&<p>{error}</p>}
 {data&&<><nav>{['Всё время','Сегодня','7 дней'].map((x,i)=><button key={x} aria-pressed={period===[0,1,7][i]} onClick={()=>choose([0,1,7][i])}>{x}</button>)}</nav>
 <h1>Переходы по QR-кодам</h1><strong>{total.toLocaleString('ru')}</strong>
 <section>{rows.map(x=><div key={x.code}><b>QR {x.code}</b><i><em style={{width:(total?100*x.n/total:0)+'%'}}/></i><b>{x.n}</b></div>)}</section>
 <p>Время московское · Обновление каждые 30 секунд</p><p>Повторные открытия учитываются.</p></>}
 <a href="https://fortnite.srv-node.com/" referrerPolicy="no-referrer">Страница турнира</a></main>
}
