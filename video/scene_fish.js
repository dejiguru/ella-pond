// Beats 6-7 (30.0s - 42.0s): the fish go quiet, then the status lights.
// Self-contained 2D canvas, no three.js. Host draws captions underneath.
(function(){
  const F = (s, w, a) => { const c=document.getElementById('font-probe'); return `${a||700} ${s}px "Plus Jakarta Sans", sans-serif`; };
  const R = (c,x,y,w,h,r)=>{ r=Math.min(r,w/2,h/2); c.beginPath();
    c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); };
  const clamp=(x)=>Math.max(0,Math.min(1,x));
  const ease=(x)=>{x=clamp(x);return x*x*(3-2*x);};
  const seg=(t,a,b)=>ease((t-a)/(b-a));
  const mix=(a,b,k)=>a+(b-a)*k;
  const hex=(h)=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const mixHex=(a,b,k)=>{const A=hex(a),B=hex(b);return `rgb(${A.map((v,i)=>Math.round(mix(v,B[i],k))).join(',')})`;};
  function rnd(seed){ let s=seed|0; return ()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

  // ---------------- underwater beat ----------------
  const SHOAL=(()=>{
    const r=rnd(73), out=[];
    for(let i=0;i<16;i++){
      out.push({
        x: 140+r()*1420,
        y: 330+r()*380,
        s: 0.72+r()*0.7,
        ph: r()*Math.PI*2,
        sp: 0.22+r()*0.3,
        lane: (r()-0.5)*70,
        a: 0.5+r()*0.4
      });
    }
    return out;
  })();

  function drawFish(c,x,y,s,ang,tail,alpha,col,rim){
    c.save(); c.translate(x,y); c.rotate(ang); c.scale(s,s);
    c.globalAlpha=alpha;
    // glow behind the body so the silhouette lifts off the water
    const gg=c.createRadialGradient(-4,0,4,-4,0,78);
    gg.addColorStop(0,'rgba(120,240,215,0.13)'); gg.addColorStop(1,'rgba(120,240,215,0)');
    c.fillStyle=gg; c.fillRect(-100,-90,200,180);
    // body
    c.fillStyle=col;
    c.beginPath();
    c.moveTo(-58,0);
    c.bezierCurveTo(-40,-26,10,-30,38,-6);
    c.bezierCurveTo(46,-2,46,2,38,6);
    c.bezierCurveTo(10,30,-40,26,-58,0);
    c.closePath(); c.fill();
    // tail
    c.beginPath();
    c.moveTo(-54,0);
    c.bezierCurveTo(-78,-6+tail*10,-92,-26+tail*12,-96,-34+tail*14);
    c.bezierCurveTo(-80,-8+tail*6,-80,8+tail*6,-96,34+tail*14);
    c.bezierCurveTo(-92,26+tail*12,-78,6+tail*10,-54,0);
    c.closePath(); c.fill();
    // dorsal
    c.beginPath();
    c.moveTo(-24,-24); c.quadraticCurveTo(4,-44+tail*5,30,-18); c.closePath(); c.fill();
    // pectoral
    c.beginPath(); c.moveTo(6,16); c.quadraticCurveTo(22,34,32,18); c.closePath(); c.fill();
    // rim light along the back
    c.strokeStyle=rim; c.lineWidth=2.2; c.globalAlpha=alpha*0.85;
    c.beginPath(); c.moveTo(-46,-8); c.bezierCurveTo(-20,-24,12,-26,36,-6); c.stroke();
    c.globalAlpha=alpha*0.35; c.lineWidth=1.4;
    c.beginPath(); c.moveTo(-44,10); c.bezierCurveTo(-16,22,10,24,34,8); c.stroke();
    // eye
    c.globalAlpha=alpha*0.75; c.fillStyle='#02110f';
    c.beginPath(); c.arc(26,-4,2.6,0,7); c.fill();
    c.restore();
  }

  function drawUnder(c,t,W,H){
    // water column
    let g=c.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'#0d3d38'); g.addColorStop(0.35,'#0a2e2b');
    g.addColorStop(0.75,'#061c1a'); g.addColorStop(1,'#03100f');
    c.fillStyle=g; c.fillRect(0,0,W,H);

    // surface, seen from below
    const sus=190+Math.sin(t*0.6)*8;
    g=c.createLinearGradient(0,0,0,sus);
    g.addColorStop(0,'rgba(150,235,215,0.30)'); g.addColorStop(1,'rgba(46,230,200,0)');
    c.fillStyle=g; c.fillRect(0,0,W,sus);
    c.save(); c.globalCompositeOperation='lighter';
    for(let i=0;i<5;i++){
      const x=(i*340+Math.sin(t*0.35+i)*40)%1760-120;
      const gg=c.createLinearGradient(x,0,x+240,sus);
      gg.addColorStop(0,'rgba(120,230,205,0)'); gg.addColorStop(0.5,'rgba(120,230,205,0.045)'); gg.addColorStop(1,'rgba(120,230,205,0)');
      c.fillStyle=gg; c.beginPath();
      c.moveTo(x,0); c.lineTo(x+150,0); c.lineTo(x+300,sus); c.lineTo(x+60,sus); c.closePath(); c.fill();
    }
    c.restore();

    // drifting particles
    const r=rnd(311);
    c.fillStyle='rgba(190,240,225,0.30)';
    for(let i=0;i<60;i++){
      const bx=r()*W, by=120+r()*(H-260), sp=0.1+r()*0.16;
      const x=(bx+Math.sin(t*0.25+i)*22)%W, y=(by+Math.cos(t*0.18+i*1.7)*16);
      c.globalAlpha=0.10+r()*0.22;
      c.beginPath(); c.arc(x,y,1+r()*1.7,0,7); c.fill();
    }
    c.globalAlpha=1;

    // the shoal: flowing, then all at once still and wary
    const freeze=seg(t,32.0,32.7);
    const drive=1-freeze*0.94;
    for(const f of SHOAL){
      const ph=f.ph+t*f.sp*drive;
      const x=f.x+Math.sin(ph)*130*drive+freeze*58;
      const y=f.y+Math.cos(ph*0.8)*54*drive+f.lane*0.4-freeze*16;
      const ang=Math.cos(ph)*0.18*drive-freeze*0.10;
      const tail=Math.sin(t*7*drive+f.ph)*drive;
      drawFish(c,x,y,f.s,ang,tail,Math.min(1,f.a*(0.86+0.14*drive)),'#0d4038','#7ff3dd');
    }

    // floor shadow
    g=c.createLinearGradient(0,H-220,0,H);
    g.addColorStop(0,'rgba(2,12,11,0)'); g.addColorStop(1,'rgba(2,12,11,0.85)');
    c.fillStyle=g; c.fillRect(0,H-220,W,220);
  }

  function alertCard(c,t,W,appear,title,sub,stamp,accent){
    const k=seg(t,appear,appear+0.55); if(k<=0.01) return;
    const w=440,h=132,x=W-56-w,y=64+(1-k)*22;
    c.save(); c.globalAlpha=k; c.filter=`blur(${(1-k)*4}px)`;
    c.fillStyle='rgba(8,20,19,0.94)'; R(c,x,y,w,h,22); c.fill();
    c.strokeStyle='rgba(46,230,200,0.34)'; c.lineWidth=1.5; R(c,x,y,w,h,22); c.stroke();
    // icon disc
    const ix=x+24, iy=y+24, ir=26;
    c.fillStyle=accent; c.beginPath(); c.arc(ix+ir,iy+ir,ir,0,7); c.fill();
    c.strokeStyle='#06231f'; c.lineWidth=3.4; c.lineCap='round';
    c.beginPath(); c.moveTo(ix+16,iy+34); c.bezierCurveTo(ix+22,iy+22,ix+34,iy+20,ix+38,iy+30);
    c.stroke();
    c.beginPath(); c.arc(ix+38,iy+32,2.4,0,7); c.fillStyle='#06231f'; c.fill();
    c.textAlign='left';
    c.fillStyle='#eafffa'; c.font='700 24px "Plus Jakarta Sans", sans-serif';
    c.fillText(title,x+92,y+44);
    c.fillStyle='#9fc4be'; c.font='500 20px "Plus Jakarta Sans", sans-serif';
    c.fillText(sub,x+92,y+74);
    c.textAlign='right'; c.fillStyle='#5f8079'; c.font='500 18px "Plus Jakarta Sans", sans-serif';
    c.fillText(stamp,x+w-24,y+44);
    c.restore();
  }

  // ---------------- status light beat ----------------
  function ledState(t){
    // returns [hex, intensity]
    if(t<37.6) return [mixHex('#2ee6c8','#2ee6c8',0),1];
    if(t<39.2){ const k=seg(t,37.5,37.8); return [mixHex('#2ee6c8','#ff5d5d',k),1]; }
    if(t<40.8){ const k=seg(t,39.1,39.4); return [mixHex('#ff5d5d','#ffb35c',k),1]; }
    const k=seg(t,40.7,41.0);
    return [mixHex('#ffb35c','#2ee6c8',k),1];
  }

  function drawStatus(c,t,W,H){
    // sky + horizon
    let g=c.createLinearGradient(0,0,0,560);
    g.addColorStop(0,'#04100f'); g.addColorStop(0.55,'#071c1a'); g.addColorStop(1,'#0a2422');
    c.fillStyle=g; c.fillRect(0,0,W,560);
    // water
    g=c.createLinearGradient(0,540,0,H);
    g.addColorStop(0,'#0d3330'); g.addColorStop(0.4,'#0a2725'); g.addColorStop(1,'#041211');
    c.fillStyle=g; c.fillRect(0,540,W,H-540);
    // moon removed: the legend chips live in that corner

    // post
    const px=430, pw=210;
    g=c.createLinearGradient(px,0,px+pw,0);
    g.addColorStop(0,'#4a3624'); g.addColorStop(0.16,'#33251a');
    g.addColorStop(0.7,'#241a12'); g.addColorStop(1,'#171009');
    c.fillStyle=g; c.fillRect(px,-20,pw,800);
    c.strokeStyle='rgba(10,7,5,0.45)'; c.lineWidth=2;
    for(let i=0;i<7;i++){ const gx=px+30+i*26; c.beginPath(); c.moveTo(gx,-20); c.bezierCurveTo(gx+7,240,gx-5,470,gx+4,780); c.stroke(); }
    c.fillStyle='rgba(255,206,158,0.10)'; c.fillRect(px,-20,7,800);
    // post reflection
    c.save(); c.globalAlpha=0.16; c.translate(0,1080); c.scale(1,-1);
    c.fillStyle='#2a1d13'; c.fillRect(px,300,pw,220); c.restore();

    // backplate
    const bx=402, by=214, bw=300, bh=332;
    c.fillStyle='#18211f'; R(c,bx,by,bw,bh,26); c.fill();
    c.strokeStyle='rgba(140,190,180,0.14)'; c.lineWidth=2; R(c,bx,by,bw,bh,26); c.stroke();
    c.fillStyle='#2b3532';
    R(c,bx+74,by-16,40,30,9); c.fill();
    R(c,bx+188,by-16,40,30,9); c.fill();

    // device body
    const dx=bx+22, dy=by+22, dw=bw-44, dh=bh-44;
    g=c.createLinearGradient(dx,dy,dx+dw,dy+dh);
    g.addColorStop(0,'#ffffff'); g.addColorStop(0.5,'#f5f2e8'); g.addColorStop(1,'#cfcbba');
    c.fillStyle=g; R(c,dx,dy,dw,dh,44); c.fill();
    c.strokeStyle='rgba(115,108,90,0.30)'; c.lineWidth=2; R(c,dx,dy,dw,dh,44); c.stroke();
    // soft top highlight
    c.save(); R(c,dx,dy,dw,dh,44); c.clip();
    c.fillStyle='rgba(255,255,255,0.5)'; R(c,dx+24,dy+14,dw-120,16,8); c.fill();
    c.restore();
    // ring recess
    c.strokeStyle='rgba(120,134,126,0.35)'; c.lineWidth=3;
    c.beginPath(); c.arc(dx+62,dy+dh-58,30,0,7); c.stroke();
    c.fillStyle='rgba(46,230,200,0.10)'; c.beginPath(); c.arc(dx+62,dy+dh-58,30,0,7); c.fill();
    // camera window
    c.fillStyle='#101c1a'; R(c,dx+dw-96,dy+34,58,44,14); c.fill();
    c.strokeStyle='rgba(150,220,205,0.28)'; c.lineWidth=1.6; R(c,dx+dw-96,dy+34,58,44,14); c.stroke();

    // status light
    const [col]=ledState(t);
    const lx=dx+62, ly=dy+72;
    // glow
    const gl=c.createRadialGradient(lx,ly,2,lx,ly,150);
    gl.addColorStop(0,col.replace('rgb','rgba').replace(')',',0.42)'));
    gl.addColorStop(0.45,col.replace('rgb','rgba').replace(')',',0.12)'));
    gl.addColorStop(1,col.replace('rgb','rgba').replace(')',',0)'));
    c.fillStyle=gl; c.fillRect(lx-150,ly-150,300,300);
    // recess
    c.fillStyle='#0c1614'; c.beginPath(); c.arc(lx,ly,25,0,7); c.fill();
    const pulse=0.86+0.14*Math.sin(t*3.4);
    c.globalAlpha=pulse; c.fillStyle=col; c.beginPath(); c.arc(lx,ly,16,0,7); c.fill();
    c.globalAlpha=0.6; c.fillStyle='rgba(255,255,255,0.8)'; c.beginPath(); c.arc(lx-4,ly-5,4.4,0,7); c.fill();
    c.globalAlpha=1;

    // cable into the water
    c.strokeStyle='#16242a'; c.lineWidth=12; c.lineCap='round';
    c.beginPath(); c.moveTo(dx+dw-6,dy+dh-26);
    c.bezierCurveTo(dx+dw+90,dy+dh+120,880,700,830,900); c.stroke();

    // optional solar panel, on a short arm above the plate
    c.save(); c.translate(bx+bw/2,by-52); c.rotate(-0.05);
    c.fillStyle='#1e3540'; R(c,-118,-34,236,66,9); c.fill();
    c.strokeStyle='rgba(170,215,225,0.42)'; c.lineWidth=2; R(c,-118,-34,236,66,9); c.stroke();
    c.strokeStyle='rgba(120,180,195,0.26)'; c.lineWidth=1.4;
    for(let i=1;i<5;i++){ c.beginPath(); c.moveTo(-118+i*47,-34); c.lineTo(-118+i*47,32); c.stroke(); }
    c.beginPath(); c.moveTo(-118,-6); c.lineTo(118,-6); c.stroke();
    c.fillStyle='rgba(255,240,210,0.12)'; R(c,-110,-30,220,14,6); c.fill();
    c.restore();
    // bracket
    c.fillStyle='#2b3532'; R(c,bx+bw/2-16,by-20,32,22,6); c.fill();
    c.fillStyle='#1a2321'; R(c,bx+bw/2-34,by-24,68,12,5); c.fill();

    // legend chips, top right
    const rows=[['Working','#2ee6c8',36.5,37.6],['Battery low','#ff5d5d',37.7,39.2],['Check pond','#ffb35c',39.3,41.0]];
    rows.forEach(([label,col,f0,f1],i)=>{
      const on=seg(t,f0,f0+0.25)*(1-seg(t,f1,f1+0.3));
      const x=W-56-300, y=70+i*68;
      c.save(); c.globalAlpha=0.34+0.66*on;
      c.fillStyle='rgba(8,20,19,0.88)'; R(c,x,y,300,56,16); c.fill();
      c.strokeStyle=on>0.4?`rgba(46,230,200,${0.20+0.5*on})`:'rgba(46,230,200,0.12)';
      c.lineWidth=1.5; R(c,x,y,300,56,16); c.stroke();
      c.fillStyle=col; c.globalAlpha=(0.35+0.65*on); c.beginPath(); c.arc(x+30,y+28,7,0,7); c.fill();
      c.globalAlpha=0.55+0.45*on; c.fillStyle='#eafffa'; c.font='600 21px "Plus Jakarta Sans", sans-serif'; c.textAlign='left';
      c.fillText(label,x+52,y+36);
      c.restore();
    });
  }

  window.drawFishBeat=function(c,t,W,H){
    if(t<36.0) drawUnder(c,t,W,H);
    else drawStatus(c,t,W,H);
    // one continuous alert, timed to the shoal freezing
    const k=seg(t,32.6,33.2)*(1-seg(t,35.4,35.8));
    if(k>0.01){
      c.save(); c.globalAlpha=k;
      alertCard(c,t,W,32.6,'Fish behaving differently','2:03 AM','', '#2ee6c8');
      c.restore();
    }
  };
})();