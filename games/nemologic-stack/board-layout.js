/* Shared measured geometry for the input board and composite preview. */
(() => {
  const context=document.createElement('canvas').getContext('2d');
  const profile=globalThis.StackLayoutProfile;
  const referenceSize=profile?.size||N;
  const clues=[...C.clues.flat(),...C.combinedClues];
  if(profile)clues.push(...profile.rows.map(groups=>({axis:'row',groups})),...profile.columns.map(groups=>({axis:'col',groups})));
  const slots={row:Math.max(1,...clues.filter(c=>c.axis==='row').map(c=>c.groups.length)),col:Math.max(1,...clues.filter(c=>c.axis==='col').map(c=>c.groups.length))};
  const measurements=new Map(),viewMeasurements=new Map(),tokenMetrics=new Map();
  function measureToken(number,font){
    const key=`${font}:${number}`;
    if(!tokenMetrics.has(key)){
      context.font=`500 ${font}px "Roboto Condensed", system-ui`;
      const text=context.measureText(String(number));
      tokenMetrics.set(key,text.width);
    }
    return tokenMetrics.get(key);
  }
  function rowGap(first,second,font,slotWidth){
    const wide=Number(first)>=10||Number(second)>=10;
    const averageWidth=(measureToken(first,font)+measureToken(second,font))/2;
    const gap=Math.max(0,slotWidth-averageWidth)/2;
    return Math.min(wide?3:2,gap+(wide?font*.22:0));
  }
  function packedRowWidth(groups,font,slotWidth){
    return groups.reduce((sum,n,i)=>sum+measureToken(n,font)+(i?rowGap(groups[i-1],n,font,slotWidth):0),0);
  }
  window.getStackCluePositions=(groups,axis,layout)=>{
    if(axis==='col'){
      return groups.map((_,i)=>layout.top-layout.paddingY-(groups.length-i-.5)*layout.lineHeight);
    }
    let edge=layout.left-layout.paddingX;
    const positions=[];
    for(let i=groups.length-1;i>=0;i--){
      const width=measureToken(groups[i],layout.font);
      positions[i]=edge-width/2;
      edge-=width;
      if(i)edge-=rowGap(groups[i-1],groups[i],layout.font,layout.slotWidth);
    }
    return positions;
  };
  window.getStackBoardLayout=(maxWidth,maxHeight=Infinity)=>{
    const view=clues;
    for(let font=maxWidth<600?9:11;font>=1;font-=.25){
      if(!measurements.has(font)){
        const slotWidth=Math.ceil(Math.max(font,...clues.filter(c=>c.axis==='row').flatMap(c=>c.groups.map(n=>measureToken(n,font)+2))));
        const columnWidth=Math.max(font,...clues.filter(c=>c.axis==='col').flatMap(c=>c.groups.map(n=>measureToken(n,font)+2)));
        const lineHeight=font,referenceLeft=slots.row*slotWidth,referenceTop=slots.col*Math.ceil(Math.max(font+1,font*1.1)),end=font+4;
        measurements.set(font,{slotWidth,columnWidth,lineHeight,referenceLeft,referenceTop,end});
      }
      const {slotWidth,columnWidth,lineHeight,referenceLeft,referenceTop,end}=measurements.get(font);
      // Keep glyph size and horizontal spacing stable while fitting the compact clue gutters.
      const referenceCell=Math.min((maxWidth-referenceLeft-end)/referenceSize,(maxHeight-referenceTop-end)/referenceSize);
      if(referenceCell<columnWidth&&font>1)continue;
      const key=font;
      if(!viewMeasurements.has(key)){
        const rowExtent=Math.max(0,...view.filter(c=>c.axis==='row').map(c=>packedRowWidth(c.groups,font,slotWidth)));
        const colExtent=slots.col*lineHeight;
        const paddingX=Math.min(2,Math.max(0,(referenceLeft-rowExtent)/2)),paddingY=Math.min(2,Math.max(0,(referenceTop-colExtent)/2));
        const labelWidth=measureToken(`${referenceSize},${referenceSize}`,font);
        const left=Math.ceil(Math.max(rowExtent+2*paddingX,labelWidth+12));
        const top=Math.max(Math.ceil(colExtent+2*paddingY),Math.min(referenceTop,Math.ceil(font*1.2+12)));
        const coordinatePadding=Math.min(6,left/6,top/6);
        const coordinateSize=Math.max(1,Math.min(12,12*(left-2*coordinatePadding)/measureToken(`${N},${N}`,12),(top-2*coordinatePadding)/1.2));
        viewMeasurements.set(key,{left,top,paddingX,paddingY,coordinatePadding,coordinateSize,previewSize:Math.max(0,Math.min(left,top)-4)});
      }
      const packed=viewMeasurements.get(key),{left,top}=packed;
      const cell=Math.max(.1,Math.min((maxWidth-left-end)/N,(maxHeight-top-end)/N));
      if(cell*N/referenceSize<columnWidth&&font>1)continue;
      return {width:left+N*cell+end,height:top+N*cell+end,...packed,end,cell,font,gap:0,padding:0,lineHeight,columnGap:0,slotWidth};
    }
  };
})();
