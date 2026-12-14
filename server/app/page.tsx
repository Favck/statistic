'use client'
import {useEffect,useRef,useState} from 'react'
type Label={code:string,name:string,note:string}
type Stats={day:string,rows:{day:string,code:string,n:number}[],labels:Label[]}
export default function Page(){
 const [data,set]=useState<Stats>(),[error,msg]=useState(''),[period,choose]=useState(0)
 const [edit,change]=useState<Label>(),[busy,wait]=useState(false)
 const key=useRef(''),seq=useRef(0)
 async function refresh(label?:Label, reset=false){
   const id=++seq.current
   wait(true)
   try{
     const r=await fetch('/stats',{method:reset?'DELETE':label?'POST':'GET',headers:{'X-Key':key.current,'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(label)})
     if(id!==seq.current)return
     if(r.status===403){set(undefined);key.current='';return msg('Неверный пароль. Попробуйте ещё раз.')}
     if(!r.ok)throw Error()
     const result=await r.json() as Stats
     if(id!==seq.current)return
     set(result);msg('')
     if(label)change(undefined)
   }catch{if(id===seq.current)msg(reset?'Не удалось обнулить переходы. Обновите статистику.':label?'Не удалось сохранить. Повторите попытку.':'Не удалось загрузить данные. Попробуйте ещё раз.')}
   finally{if(id===seq.current)wait(false)}
 }
 useEffect(()=>{
   if(location.hash.length>1){key.current=location.hash.slice(1);history.replaceState(null,'',location.pathname);refresh()}
 },[])
 useEffect(()=>{
   if(!data||edit||busy)return
   const id=setTimeout(()=>refresh(),30000)
   return()=>clearTimeout(id)
 },[data,edit,busy])
 const rows=Array.from({length:10},(_,i)=>{
 const code=String(i+1).padStart(2,'0')
 const label=data?.labels.find(x=>x.code===code)??{code,name:'',note:''}
 return {...label,n:data?.rows.filter(x=>x.code===code&&(!period||Date.parse(data.day)-Date.parse(x.day)<period*86400000)).reduce((a,x)=>a+x.n,0)||0}
 })
 const total=rows.reduce((a,x)=>a+x.n,0)
 const alert=error&&<p role="alert">{error}</p>
 return <main><header><b>▦　School eSports</b>{data?<button onClick={()=>{seq.current++;key.current='';set(undefined);change(undefined);msg('');wait(false)}}>Выйти</button>:<span>Fortnite · 2026</span>}</header>
 {!data?<form className="login" onSubmit={e=>{e.preventDefault();key.current=String(new FormData(e.currentTarget).get('password')).trim();refresh()}}>
 <h1>Статистика QR-кодов</h1>
 <label>Пароль<input name="password" type="password" autoComplete="current-password" required/></label>
 {alert}<button disabled={busy} className="primary">{busy?'Проверяем…':'Войти'}</button></form>
 :<><nav>{['Всё время','Сегодня','7 дней'].map((x,i)=><button key={x} aria-pressed={period===[0,1,7][i]} onClick={()=>choose([0,1,7][i])}>{x}</button>)}</nav>
 <h1>Переходы по QR-кодам</h1><strong>{total.toLocaleString('ru')}</strong>
 {!edit&&alert}
 <p><button disabled={busy||!!edit} onClick={()=>{
   if(window.confirm('Удалить историю переходов по всем 10 кодам? Названия и комментарии сохранятся.'))refresh(undefined,true)
 }}>Обнулить переходы</button></p>
 <section>{rows.map(({code,name,note,n})=><article key={code}>
 <div><b>QR-{code}</b><i><em style={{width:(total?100*n/total:0)+'%'}}/></i><b>{n}</b>
 {!edit&&<button aria-label={'Изменить QR-'+code} onClick={()=>change({code,name,note})}>Изменить</button>}</div>
 {edit?.code===code?<form onSubmit={e=>{e.preventDefault();refresh(edit)}}>
 <label>Название<input maxLength={48} value={edit.name} placeholder="Например, школа № 5" onChange={e=>change({...edit,name:e.target.value})}/></label>
 <label>Комментарий<textarea maxLength={160} rows={2} value={edit.note} placeholder="Например, у главного входа" onChange={e=>change({...edit,note:e.target.value})}/></label>
 {alert}<button className="primary" disabled={busy}>Сохранить</button> <button type="button" disabled={busy} onClick={()=>{change(undefined);msg('')}}>Отмена</button>
 </form>:<>{name&&<h2>{name}</h2>}{note&&<p>{note}</p>}</>}
 </article>)}</section>
 <p>Время московское · Обновление каждые 30 секунд</p><p>Повторные открытия учитываются.</p></>}
 <a href="https://fortnite.srv-node.com/" referrerPolicy="no-referrer">Страница турнира</a></main>
}
