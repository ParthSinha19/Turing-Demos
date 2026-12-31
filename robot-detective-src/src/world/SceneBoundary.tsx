import {Component,type ReactNode} from 'react';

/** If a download or the 3D renderer fails, show something usable instead of a blank page. */
export class SceneBoundary extends Component<{fallback:ReactNode;children:ReactNode},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?this.props.fallback:this.props.children;}
}
