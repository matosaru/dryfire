/** Capture stable text and layout facts shared by native and React page renderers. */
export async function captureRenderParity(page, rootSelector, selectors) {
  return page.locator(rootSelector).evaluate((root, landmarks) => {
    const rect = element => {
      const bounds = element.getBoundingClientRect();
      return ['x', 'y', 'width', 'height'].map(key => Math.round(bounds[key] * 100) / 100);
    };
    return {
      text: root.innerText,
      dimensions: [root.scrollWidth, root.scrollHeight],
      layout: [root, root.parentElement, root.parentElement?.parentElement, root.parentElement?.parentElement?.parentElement].filter(Boolean).map(element => {
        const bounds=element.getBoundingClientRect(),style=getComputedStyle(element);
        return {selector:element.id?`#${element.id}`:element.className?.toString()||element.tagName.toLowerCase(),rect:[bounds.x,bounds.y,bounds.width,bounds.height].map(value=>Math.round(value*100)/100),client:[element.clientWidth,element.clientHeight],scroll:[element.scrollWidth,element.scrollHeight],display:style.display,height:style.height,minHeight:style.minHeight,maxHeight:style.maxHeight,overflowY:style.overflowY,flex:style.flex,position:style.position};
      }),
      sectionText: Object.fromEntries(landmarks.map(selector => [selector,document.querySelector(selector)?.innerText??''])),
      progressBoxes: [...(root.querySelector('#progressSection')?.querySelectorAll('h3,p,.progress-stats,svg,details,table')??[])].map(element => {
        const bounds=element.getBoundingClientRect(),style=getComputedStyle(element);
        return {selector:element.id?`#${element.id}`:element.className?.toString()||element.tagName.toLowerCase(),text:element.innerText?.slice(0,160)??'',rect:[bounds.x,bounds.y,bounds.width,bounds.height].map(value=>Math.round(value*100)/100),lineHeight:style.lineHeight,margin:style.margin,padding:style.padding};
      }),
      landmarks: landmarks.map(selector => {
        const element = document.querySelector(selector);
        if (!element) throw new Error(`Missing render parity landmark: ${selector}`);
        const style = getComputedStyle(element);
        return {
          selector,
          rect: rect(element),
          font: [style.fontFamily, style.fontSize, style.fontWeight, style.lineHeight],
          color: style.color,
          backgroundColor: style.backgroundColor,
        };
      }),
    };
  }, selectors);
}

/** Count changed pixels; a small allowance is for a live meter repaint during
 * the native-to-React renderer handoff, not for layout or content changes. */
export async function countPixelDifferences(page, first, second) {
  return (await inspectPixelDifferences(page, first, second)).count;
}

/** Capture one tall page region from a full-page screenshot without locator auto-scrolling. */
export async function captureElementScreenshot(page, selector) {
  const rect = await page.locator(selector).evaluate(element => {
    const bounds = element.getBoundingClientRect(), scale = devicePixelRatio;
    return {
      x: Math.round((bounds.left + scrollX) * scale), y: Math.round((bounds.top + scrollY) * scale),
      width: Math.round(bounds.width * scale), height: Math.round(bounds.height * scale),
    };
  });
  const screenshot = await page.screenshot({animations:'disabled',fullPage:true,style:'.tabs .tab:focus-within{outline:none!important}'});
  const cropped = await page.evaluate(async ({data, crop}) => {
    const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = crop.width; canvas.height = crop.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context is unavailable.');
    context.drawImage(image,crop.x,crop.y,crop.width,crop.height,0,0,crop.width,crop.height);
    return canvas.toDataURL('image/png').slice('data:image/png;base64,'.length);
  }, {data:screenshot.toString('base64'),crop:rect});
  return Buffer.from(cropped,'base64');
}

/** Count changed pixels and return their smallest enclosing rectangle for browser failure reports. */
export async function inspectPixelDifferences(page, first, second) {
  return page.evaluate(async ([left, right]) => {
    const decode = async data => {
      const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas 2D context is unavailable.');
      context.drawImage(image, 0, 0); return context.getImageData(0, 0, canvas.width, canvas.height);
    };
    const [a, b] = await Promise.all([decode(left), decode(right)]);
    if (a.width !== b.width || a.height !== b.height) return {count:Infinity,bounds:null,dimensions:[[a.width,a.height],[b.width,b.height]]};
    let changed = 0,minX=a.width,minY=a.height,maxX=-1,maxY=-1;
    for (let index = 0; index < a.data.length; index += 4) {
      if (a.data[index] !== b.data[index] || a.data[index + 1] !== b.data[index + 1] ||
          a.data[index + 2] !== b.data[index + 2] || a.data[index + 3] !== b.data[index + 3]) {
        changed++;
        const pixel=index/4,x=pixel%a.width,y=Math.floor(pixel/a.width);
        minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
      }
    }
    return {count:changed,bounds:changed?{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1}:null,dimensions:[a.width,a.height]};
  }, [first.toString('base64'), second.toString('base64')]);
}
