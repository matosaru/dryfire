import {useLayoutEffect,useRef} from 'react';
/** A non-layout boundary for a stable, independently owned native subtree. */
export function RetainedNode({node,className,onAttach}:{node:HTMLElement;className?:string;onAttach?:()=>void}){
 const ref=useRef<HTMLDivElement>(null);
 const onAttachRef=useRef(onAttach);onAttachRef.current=onAttach;
 useLayoutEffect(()=>{const host=ref.current!;host.append(node);onAttachRef.current?.();return()=>{if(node.parentNode===host)host.removeChild(node);};},[node]);
 return <div className={className} style={{display:'contents'}} ref={ref}/>;
}
