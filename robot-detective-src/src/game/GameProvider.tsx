import {createContext,useContext,useEffect,useReducer,useState,type ReactNode} from 'react';
import {gameReducer,type Action,type GameState} from './store';
import {loadGame,saveGame} from '../save/storage';

interface Game { state:GameState; dispatch:(a:Action)=>void; canSave:boolean; }
const Context=createContext<Game|null>(null);

export function GameProvider({children}:{children:ReactNode}){
  const [loaded]=useState(loadGame);
  const [state,dispatch]=useReducer(gameReducer,loaded.state);
  const [canSave,setCanSave]=useState(loaded.canSave);
  useEffect(()=>setCanSave(saveGame(state)),[state]);
  return <Context.Provider value={{state,dispatch,canSave}}>{children}</Context.Provider>;
}
export function useGame():Game{
  const game=useContext(Context);
  if(!game)throw new Error('useGame needs a GameProvider');
  return game;
}
