(() => {
  const book = document.querySelector('.vaz-book');
  if (!book) return;
  const stage = book.querySelector('.vaz-book-stage');
  const pages = book.querySelector('.vaz-book-pages');
  const left = book.querySelector('.vaz-book-left img');
  const right = book.querySelector('.vaz-book-right img');
  const previous = book.querySelector('[data-book-prev]');
  const next = book.querySelector('[data-book-next]');
  const counter = book.querySelector('[data-book-counter]');
  const spreads = [[null,1],[2,3],[4,5],[6,7],[8,null]];
  const src = n => `../../assets/vaz-2103/book/${n}.webp`;
  const cache = new Map();
  const load = n => {
    if (!n) return Promise.resolve(null);
    if (!cache.has(n)) {
      const image = new Image(); image.src = src(n);
      cache.set(n, image.decode().then(() => image).catch(() => null));
    }
    return cache.get(n);
  };
  const setPage = (image, n) => {
    image.hidden = !n;
    if (n) {
      if (image.getAttribute('src') !== src(n)) image.src = src(n);
      image.alt = `Страница ${n} буклета ВАЗ 2103`;
    }
    else { image.removeAttribute('src'); image.alt = ''; }
  };
  const canvas = document.createElement('canvas');
  canvas.className = 'vaz-book-curl';
  canvas.hidden = true;
  canvas.setAttribute('aria-hidden','true');
  pages.append(canvas);
  const ctx = canvas.getContext('2d');
  let index = 0, busy = false, userInteracted = false;
  const position = n => n === 0 ? -25 : n === spreads.length-1 ? 25 : 0;
  const setPosition = value => { pages.style.transform = `translateX(${value}%)`; };
  function render() {
    const [l,r] = spreads[index]; setPage(left,l); setPage(right,r);
    previous.disabled = index === 0; next.disabled = index === spreads.length-1;
    counter.textContent = `${String(index+1).padStart(2,'0')} / ${String(spreads.length).padStart(2,'0')}`;
    [spreads[index-1],spreads[index+1]].filter(Boolean).flat().forEach(load);
  }
  const clamp = x => Math.min(1, Math.max(0, x));
  const smooth = x => { x=clamp(x); return x*x*(3-2*x); };
  // Texture a triangle of the paper so its content follows the curved sheet.
  function triangle(img, a,b,c, sa,sb,sc) {
    const det=sa.x*(sb.y-sc.y)+sb.x*(sc.y-sa.y)+sc.x*(sa.y-sb.y);
    if (Math.abs(det)<.001) return;
    const A=(a.x*(sb.y-sc.y)+b.x*(sc.y-sa.y)+c.x*(sa.y-sb.y))/det;
    const C=(a.x*(sc.x-sb.x)+b.x*(sa.x-sc.x)+c.x*(sb.x-sa.x))/det;
    const E=(a.x*(sb.x*sc.y-sc.x*sb.y)+b.x*(sc.x*sa.y-sa.x*sc.y)+c.x*(sa.x*sb.y-sb.x*sa.y))/det;
    const B=(a.y*(sb.y-sc.y)+b.y*(sc.y-sa.y)+c.y*(sa.y-sb.y))/det;
    const D=(a.y*(sc.x-sb.x)+b.y*(sa.x-sc.x)+c.y*(sb.x-sa.x))/det;
    const F=(a.y*(sb.x*sc.y-sc.x*sb.y)+b.y*(sc.x*sa.y-sa.x*sc.y)+c.y*(sa.x*sb.y-sb.x*sa.y))/det;
    ctx.save(); ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();ctx.clip();
    ctx.transform(A,B,C,D,E,F);ctx.drawImage(img,0,0);ctx.restore();
  }
  function drawCurl(progress, front, back, coverTransition) {
    const w=canvas.width,h=canvas.height,pw=w/2, cols=16,rows=8;
    ctx.clearRect(0,0,w,h);
    const lift=Math.sin(Math.PI*progress);
    const shadowFade = 1-smooth((progress-.72)/.18);
    // Covers expose the spine against the dark background. Back the join
    // with paper while both sides are visible so antialiased edges cannot
    // show a dark hairline between the moving and the stationary page.
    const joined = coverTransition === 'front' ? progress > .48 :
                   coverTransition === 'back' ? progress < .52 : false;
    if (joined) { ctx.fillStyle='#fff';ctx.fillRect(pw-1.5,0,3,h); }
    // Soft shadow remains continuous as the sheet rises and settles.
    if (!coverTransition && lift * shadowFade > .001) {
      const shade=ctx.createLinearGradient(pw-pw*.45,0,pw+pw*.45,0);
      shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(.5,`rgba(0,0,0,${.12*lift*shadowFade})`);shade.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    }
    const grid=[];
    for(let j=0;j<=rows;j++){
      const v=j/rows; let x=0,z=0; const row=[];
      for(let i=0;i<=cols;i++){
        const u=i/cols;
        const angle=Math.PI*smooth((progress-.10*(1-v)*u-.08*(1-u))/.82);
        if(i){const mid=(i-.5)/cols;const a=Math.PI*smooth((progress-.10*(1-v)*mid-.08*(1-mid))/.82);x+=Math.cos(a)/cols;z+=Math.sin(a)/cols;}
        const depth=z*pw, perspective=1+depth/(h*5);
        row.push({x:pw+x*pw*perspective,y:h/2+(v-.5)*h*perspective,depth,angle,u,v});
      }
      grid.push(row);
    }
    // A continuous paper surface prevents sub-pixel gaps between the
    // textured triangles from revealing the dark background on covers.
    ctx.beginPath();
    ctx.moveTo(grid[0][0].x,grid[0][0].y);
    for(let i=1;i<=cols;i++) ctx.lineTo(grid[0][i].x,grid[0][i].y);
    for(let j=1;j<=rows;j++) ctx.lineTo(grid[j][cols].x,grid[j][cols].y);
    for(let i=cols-1;i>=0;i--) ctx.lineTo(grid[rows][i].x,grid[rows][i].y);
    for(let j=rows-1;j>=0;j--) ctx.lineTo(grid[j][0].x,grid[j][0].y);
    ctx.closePath();ctx.fillStyle='#fff';ctx.fill();
    const cells=[];
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
      const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i+1],d=grid[j+1][i];
      cells.push({a,b,c,d,depth:(a.depth+b.depth+c.depth+d.depth)/4,angle:(a.angle+b.angle+c.angle+d.angle)/4});
    }
    cells.sort((a,b)=>a.depth-b.depth);
    for(const cell of cells){
      const {a,b,c,d,angle}=cell, isBack=angle>Math.PI/2, img=isBack?back:front;
      if(!img) continue;
      const uv = p => ({x:(isBack?1-p.u:p.u)*img.naturalWidth,y:p.v*img.naturalHeight});
      triangle(img,a,b,c,uv(a),uv(b),uv(c));triangle(img,a,c,d,uv(a),uv(c),uv(d));
      const spineFade = coverTransition ? smooth((a.u+b.u+c.u+d.u)*1.25) : 1;
      const darkness=.17*Math.sin(angle)*lift*spineFade;
      if(darkness>.001){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();ctx.fillStyle=`rgba(0,0,0,${darkness})`;ctx.fill();}
    }
  }
  async function turn(direction) {
    const dest = index + direction;
    if (busy || dest < 0 || dest >= spreads.length) return;
    busy = true;
    const old = spreads[index], target = spreads[dest];
    const [oldLeft,oldRight,newLeft,newRight] = await Promise.all([...old,...target].map(load));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && ctx && (direction>0 ? oldRight && newLeft : newRight && oldLeft)) {
      const front = direction > 0 ? oldRight : newRight;
      const back = direction > 0 ? newLeft : oldLeft;
      const dpr=Math.min(devicePixelRatio||1,1.5);
      canvas.width=Math.round(stage.clientWidth*dpr);canvas.height=Math.round(stage.clientHeight*dpr);
      const coverTransition = Math.min(index,dest) === 0 ? 'front' :
                              Math.max(index,dest) === spreads.length-1 ? 'back' : null;
      // Paint the first frame before exposing the next stationary page.
      drawCurl(direction > 0 ? 0 : 1,front,back,coverTransition);
      canvas.hidden=false;
      if (direction > 0) setPage(right,target[1]); else setPage(left,target[0]);
      const start=performance.now(), duration=1000;
      await new Promise(resolve=>{
        let last=-1;
        function frame(now){
          const raw=clamp((now-start)/duration);
          const step=raw===1?16:Math.floor(raw*16);
          if(step!==last){
            const t=smooth(step/16);
            setPosition(position(index)+(position(dest)-position(index))*t);
            drawCurl(direction>0?t:1-t,front,back,coverTransition);
            last=step;
          }
          if(raw<1) requestAnimationFrame(frame); else resolve();
        }
        requestAnimationFrame(frame);
      });
      index=dest;render();
      // Keep the final animation frame visible until the actual page images
      // are decoded and ready to replace it, including after a cold load.
      await Promise.all([left,right].filter(image => !image.hidden).map(image => image.decode().catch(() => {})));
      await new Promise(requestAnimationFrame);
      canvas.hidden=true;
    } else { index=dest;setPosition(position(index));render(); }
    busy=false;
  }
  previous.addEventListener('click', () => { userInteracted=true; turn(-1); });
  next.addEventListener('click', () => { userInteracted=true; turn(1); });
  book.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); userInteracted=true; turn(event.key === 'ArrowRight' ? 1 : -1); }
  });
  let gesture;
  stage.addEventListener('pointerdown', e => { if (e.button === 0) { userInteracted=true; gesture = {x:e.clientX,y:e.clientY}; } });
  stage.addEventListener('pointerup', e => {
    if (!gesture) return;
    const dx=e.clientX-gesture.x, dy=e.clientY-gesture.y; gesture=null;
    if (Math.abs(dx)>35 && Math.abs(dx)>Math.abs(dy)*1.3) turn(dx<0?1:-1);
    else if (Math.abs(dx)<8 && Math.abs(dy)<8) turn(index === 0 ? 1 : index === spreads.length-1 ? -1 : e.clientX < stage.getBoundingClientRect().left + stage.clientWidth/2 ? -1 : 1);
  });
  stage.addEventListener('pointercancel', () => { gesture=null; });
  render();
  // Open once after the page has loaded, when the book is actually visible.
  // A visitor's own interaction always takes precedence over the automatic turn.
  const autoOpen = () => {
    let seen = false;
    const observer = new IntersectionObserver(entries => {
      if (seen || !entries.some(entry => entry.isIntersecting)) return;
      seen = true; observer.disconnect();
      if (!userInteracted && index === 0 && !busy) turn(1);
    }, {threshold:0.2});
    observer.observe(stage);
  };
  const whenPageVisible = () => {
    if (window.parent === window) { autoOpen(); return; }
    const shellLoader = window.parent.document.querySelector('#site-loader');
    if (!shellLoader || shellLoader.hidden) { autoOpen(); return; }
    const onVisible = event => {
      if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== 'portfolio-initial-visible') return;
      window.removeEventListener('message',onVisible);
      autoOpen();
    };
    window.addEventListener('message',onVisible);
    if (shellLoader.hidden) { window.removeEventListener('message',onVisible); autoOpen(); }
  };
  if (document.readyState === 'complete') whenPageVisible();
  else window.addEventListener('load',whenPageVisible,{once:true});
})();
