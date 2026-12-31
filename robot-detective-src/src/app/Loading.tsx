import {useEffect,useState} from 'react';
import logo from '../brand/logo.svg';

/** A short branded opening. It sits above the page and never blocks it. */
export function Loading(){
  const [shown,setShown]=useState(true);
  useEffect(()=>{const t=window.setTimeout(()=>setShown(false),1400);return ()=>window.clearTimeout(t);},[]);
  if(!shown)return null;
  return <div className="loading">
    <img src={logo} alt="Turing Education" width={72} height={72}/>
    <p>Robot Detective</p>
  </div>;
}
