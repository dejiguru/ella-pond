// Beats 1-2 (0.0s - 10.0s): the pond at 2:47 AM, ELLA awake on its post.
// Self-contained 2D canvas, no three.js. Captions + tag chips come from the host.
(function(){
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  const ease=(x)=>{x=clamp(x);return x*x*(3-2*x);};
  const seg=(t,a,b)=>ease((t-a)/(b-a));
  const R=(c,x,y,w,h,r)=>{ r=Math.min(r,w/2,h/2); c.beginPath();
    c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); };
  function rnd(seed){ let s=seed|0; return ()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

  const STARS=(()=>{ const r=rnd(907), a=[]; for(let i=0;i<94;i++) a.push([r()*1600, r()*430, 0.4+r()*1.3, r()*6.28]); return a; })();
  const REEDS=(()=>{ const r=rnd(451), a=[]; for(let i=0;i<26;i++) a.push([430+r()*300, 700+r()*170, 190+r()*280, -40+r()*80]); return a; })();

  function draw(c,t,W,H){
    const push=1+0.032*seg(t,0,10);
    const hz=520;

    // ---- sky
    let g=c.createLinearGradient(0,0,0,hz);
    g.addColorStop(0,'#02090c'); g.addColorStop(0.45,'#05171a');
    g.addColorStop(0.8,'#0a2626'); g.addColorStop(1,'#0d3230');
    c.fillStyle=g; c.fillRect(0,0,W,hz);

    // stars
    for(const [sx,sy,sz,ph] of STARS){
      const tw=0.55+0.45*Math.sin(t*0.9+ph);
      c.globalAlpha=0.18+0.5*sz*tw;
      c.fillStyle='#dff2ec'; c.beginPath(); c.arc(sx,sy,sz*0.9,0,7); c.fill();
    }
    c.globalAlpha=1;

    // moon + halo
    const mx=1196, my=142;
    const mg=c.createRadialGradient(mx,my,8,mx,my,330);
    mg.addColorStop(0,'rgba(196,232,224,0.20)'); mg.addColorStop(0.35,'rgba(150,205,196,0.08)');
    mg.addColorStop(1,'rgba(150,205,196,0)');
    c.fillStyle=mg; c.fillRect(0,0,W,hz+80);
    c.fillStyle='rgba(240,252,246,0.94)'; c.beginPath(); c.arc(mx,my,33,0,7); c.fill();
    c.fillStyle='rgba(214,236,228,0.35)';
    c.beginPath(); c.arc(mx-9,my-7,6,0,7); c.fill();
    c.beginPath(); c.arc(mx+11,my+9,4.5,0,7); c.fill();

    // far treeline
    const r=rnd(1201);
    c.fillStyle='#071b19';
    c.beginPath(); c.moveTo(0,hz);
    let x=0;
    while(x<W){ const w=18+r()*40, hh=5+r()*17;
      c.quadraticCurveTo(x+w*0.5,hz-hh,x+w,hz); x+=w; }
    c.lineTo(W,hz+14); c.lineTo(0,hz+14); c.closePath(); c.fill();

    // ---- water
    g=c.createLinearGradient(0,hz,0,H);
    g.addColorStop(0,'#0f3b37'); g.addColorStop(0.28,'#0a2c29');
    g.addColorStop(0.66,'#06201e'); g.addColorStop(1,'#03100f');
    c.fillStyle=g; c.fillRect(0,hz,W,H-hz);

    // moon path
    c.save(); c.globalCompositeOperation='lighter';
    const rr=rnd(71);
    for(let i=0;i<34;i++){
      const k=i/34, y=hz+8+i*10.4;
      const halfW=(58*(1-k*0.62))*(0.5+rr()*0.9);
      const px=mx+Math.sin(t*0.9+i*1.5)*(6+k*20)+(rr()-0.5)*26;
      c.fillStyle=`rgba(190,228,216,${0.16*(1-k*0.9)})`;
      c.fillRect(px-halfW,y,halfW*2,2.1);
    }
    c.restore();

    // slow ripples
    c.strokeStyle='rgba(150,210,198,0.06)'; c.lineWidth=2;
    for(let i=0;i<7;i++){
      const y=hz+40+i*52, ph=(t*0.24+i*0.3)%1;
      c.globalAlpha=0.5*(1-ph);
      c.beginPath();
      for(let px=0;px<=W;px+=26){
        const py=y+Math.sin(px*0.012+t*0.5+i)*3.2;
        px===0?c.moveTo(px,py):c.lineTo(px,py);
      }
      c.stroke();
    }
    c.globalAlpha=1;

    // ---- camera push
    c.save(); c.translate(800,470); c.scale(push,push); c.translate(-800,-470);

    // near bank, bottom left
    c.fillStyle='#061513';
    c.beginPath();
    c.moveTo(0,H); c.lineTo(0,742);
    c.bezierCurveTo(150,752,268,790,330,846);
    c.bezierCurveTo(360,872,372,890,376,H);
    c.closePath(); c.fill();
    c.fillStyle='rgba(46,230,200,0.05)';
    c.beginPath(); c.moveTo(0,742); c.bezierCurveTo(150,752,268,790,330,846);
    c.lineTo(330,858); c.bezierCurveTo(262,802,146,766,0,756); c.closePath(); c.fill();

    // reeds
    for(const [bx,by,bh,lean] of REEDS){
      const sway=Math.sin(t*0.7+bx*0.02)*10;
      c.strokeStyle='rgba(9,30,25,0.96)'; c.lineWidth=5.4; c.lineCap='round';
      c.beginPath(); c.moveTo(bx,by);
      c.quadraticCurveTo(bx+lean*0.3+sway*0.4,by-bh*0.62,bx+lean+sway,by-bh);
      c.stroke();
    }

    // ---- the post
    const px=392, pw=86, ptop=176;
    g=c.createLinearGradient(px,0,px+pw,0);
    g.addColorStop(0,'#4c3726'); g.addColorStop(0.16,'#342619');
    g.addColorStop(0.68,'#251a12'); g.addColorStop(1,'#160f09');
    c.fillStyle=g; c.fillRect(px,ptop,pw,720);
    c.strokeStyle='rgba(10,7,5,0.40)'; c.lineWidth=1.6;
    for(let i=0;i<5;i++){ const gx=px+18+i*15; c.beginPath(); c.moveTo(gx,ptop); c.bezierCurveTo(gx+5,340,gx-4,560,gx+3,900); c.stroke(); }
    c.fillStyle='rgba(255,206,158,0.10)'; c.fillRect(px,ptop,5,720);
    // wet band at the waterline
    c.fillStyle='rgba(4,20,18,0.45)'; c.fillRect(px,hz-6,pw,26);
    // post reflection
    c.save(); c.globalAlpha=0.15; c.translate(0,hz*2); c.scale(1,-1);
    c.fillStyle='#2a1d13'; c.fillRect(px,ptop,pw,hz-ptop); c.restore();

    // ---- device (shared hub drawing: same body as the CAD hero)
    window.drawHub2D(c, px + pw/2 - 76, 250, 152, 134, { led:'#2ee6c8', glow:true, cable:false });
    // cable from the device down into the water
    c.strokeStyle='#1b2a2d'; c.lineWidth=5; c.lineCap='round';
    c.beginPath(); c.moveTo(px+62,376);
    c.bezierCurveTo(px+110,600,px+pw+40,690,px+pw+96,764); c.stroke();

    // ---- farmhouse, far right bank
    const hx=1046, hy=hz;
    c.save(); c.translate(hx,hy);
    c.fillStyle='#0a1d1a';
    c.beginPath(); c.moveTo(-72,0); c.lineTo(-72,-54); c.lineTo(0,-104); c.lineTo(72,-54); c.lineTo(72,0); c.closePath(); c.fill();
    c.fillStyle='#081715'; c.fillRect(-78,-56,156,10);
    // warm window
    const wg=c.createRadialGradient(16,-38,2,16,-38,54);
    wg.addColorStop(0,'rgba(255,179,92,0.55)'); wg.addColorStop(1,'rgba(255,179,92,0)');
    c.fillStyle=wg; c.fillRect(-40,-96,120,120);
    c.fillStyle='rgba(255,196,120,0.92)'; c.fillRect(9,-48,17,20);
    c.fillStyle='rgba(255,196,120,0.30)'; c.fillRect(9,-48,17,20);
    // reflection
    c.globalAlpha=0.12; c.fillStyle='#ffb35c'; c.fillRect(9,4,17,40);
    c.restore();

    // ---- life: faint fish ripples
    for(let i=0;i<3;i++){
      const ph=((t*0.35)+i*0.33)%1;
      const cx=760+i*230, cy=690+i*42;
      c.strokeStyle=`rgba(150,215,200,${0.18*(1-ph)})`; c.lineWidth=2;
      c.beginPath(); c.ellipse(cx,cy,18+ph*92,5+ph*22,0,0,7); c.stroke();
    }

    // ---- warm night fireflies over the reeds & water
    c.save(); c.globalCompositeOperation='lighter';
    for(let i=0;i<11;i++){
      const fx=260+((i*137)%1180)+Math.sin(t*0.65+i*1.9)*28;
      const fy=510+((i*83)%240)+Math.cos(t*0.8+i*2.3)*14;
      const pulse=0.25+0.75*(0.5+0.5*Math.sin(t*2.1+i*1.7));
      const fg=c.createRadialGradient(fx,fy,0.5,fx,fy,14);
      fg.addColorStop(0,`rgba(255,212,130,${0.48*pulse})`);
      fg.addColorStop(1,'rgba(255,212,130,0)');
      c.fillStyle=fg; c.beginPath(); c.arc(fx,fy,14,0,7); c.fill();
    }
    c.restore();

    c.restore();

    // low haze over the water
    const hg=c.createLinearGradient(0,hz-20,0,hz+190);
    hg.addColorStop(0,'rgba(190,225,215,0.10)'); hg.addColorStop(1,'rgba(190,225,215,0)');
    c.fillStyle=hg; c.fillRect(0,hz-20,W,210);
  }

  window.drawOpenBeat=function(c,t,W,H){ draw(c,t,W||1600,H||900); };
})();