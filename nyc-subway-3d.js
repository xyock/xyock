import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js";

(() => {
  "use strict";
  const canvas = document.getElementById("xyMetro3dCanvas");
  if (!canvas) return;
  const host = canvas.parentElement;
  const mobile = window.matchMedia("(max-width:700px)").matches;
  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !mobile,
      alpha: false,
      powerPreference: "high-performance"
    });
  } catch (error) {
    console.error("[XYOCK subway] WebGL unavailable", error);
    host.dataset.webglUnavailable = "true";
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = !mobile;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d13);
  scene.fog = new THREE.FogExp2(0x10151b, 0.018);
  const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 180);
  camera.position.set(6.8, 6.0, 20);
  camera.lookAt(0.1, 2.55, -14);
  const world = new THREE.Group();
  scene.add(world);

  scene.add(new THREE.HemisphereLight(0xc9dcf2, 0x19130f, 1.55));
  scene.add(new THREE.AmbientLight(0x9eafc4, 0.38));
  const keyLight = new THREE.DirectionalLight(0xdde8f3, 2.2);
  keyLight.position.set(4, 13, 10);
  keyLight.castShadow = !mobile;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -18;
  keyLight.shadow.camera.right = 18;
  keyLight.shadow.camera.top = 18;
  keyLight.shadow.camera.bottom = -12;
  keyLight.shadow.bias = -0.00035;
  scene.add(keyLight);

  function texture(width, height, paint) {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    paint(c.getContext("2d"), width, height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    return t;
  }

  const tiles = texture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#b7b5aa"; ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) {
      for (let col = -1; col < 5; col++) {
        const x = col * 128 + (row % 2 ? 64 : 0) + 2;
        const y = row * 64 + 2;
        const g = ctx.createLinearGradient(x, y, x + 128, y + 64);
        g.addColorStop(0, "#e1dfd4"); g.addColorStop(.5, "#c7c5bb"); g.addColorStop(1, "#a8a69e");
        ctx.fillStyle = g; ctx.fillRect(x, y, 124, 60);
      }
    }
    ctx.strokeStyle = "rgba(58,61,61,.54)"; ctx.lineWidth = 4;
    for (let y = 0; y <= h; y += 64) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke(); }
    for (let row = 0; row < 8; row++) {
      const offset = row % 2 ? 64 : 0;
      for (let x = offset; x <= w; x += 128) {
        ctx.beginPath(); ctx.moveTo(x,row*64); ctx.lineTo(x,(row+1)*64); ctx.stroke();
      }
    }
  });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  tiles.repeat.set(4, 3);

  const concreteMap = texture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#484b4d"; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) {
      const x = (i * 97) % w, y = (i * 193) % h;
      const a = .025 + ((i * 17) % 10) / 180;
      ctx.fillStyle = i % 3 ? "rgba(220,220,210,"+a+")" : "rgba(8,10,13,"+a+")";
      ctx.fillRect(x, y, 1 + i % 3, 1 + i % 2);
    }
  });
  concreteMap.wrapS = concreteMap.wrapT = THREE.RepeatWrapping;
  concreteMap.repeat.set(4, 5);

  const muralMap = texture(1024, 384, (ctx, w, h) => {
    ctx.fillStyle = "#1b2528"; ctx.fillRect(0,0,w,h);
    ctx.fillStyle = "#e7e1d0"; ctx.fillRect(0,0,w,22); ctx.fillRect(0,h-22,w,22);
    const spots = [[85,100,90,"#f04b45"],[280,240,105,"#f5c33e"],[480,110,94,"#36b9a4"],[710,235,104,"#5e82e8"],[900,105,94,"#eb6caa"]];
    for (const s of spots) {
      ctx.fillStyle=s[3];ctx.beginPath();ctx.arc(s[0],s[1],s[2],0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="#12191f";ctx.lineWidth=8;ctx.stroke();
    }
    ctx.font="900 italic 98px Arial Black,sans-serif";ctx.textAlign="center";ctx.lineJoin="round";
    ctx.lineWidth=15;ctx.strokeStyle="#10171d";ctx.fillStyle="#f6f0db";
    ctx.strokeText("NEW YORK",512,210);ctx.fillText("NEW YORK",512,210);
    ctx.font="800 31px Arial,sans-serif";ctx.fillStyle="#f8d55a";
    ctx.fillText("CITY TRANSIT  •  42 ST  •  UPTOWN",512,285);
    ctx.strokeStyle="rgba(255,255,255,.4)";ctx.lineWidth=3;
    for(let i=0;i<22;i++){const x=(i*83)%w,y=30+((i*47)%300);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+25+(i%3)*12,y-20);ctx.stroke();}
  });

  const stationSign = texture(512, 256, ctx => {
    ctx.fillStyle="#101a26";ctx.fillRect(0,0,512,256);
    ctx.fillStyle="#d8e2e8";ctx.fillRect(10,10,492,236);
    ctx.fillStyle="#183147";ctx.fillRect(20,20,472,216);
    ctx.fillStyle="#f3d24a";ctx.font="900 45px Arial,sans-serif";ctx.fillText("42 ST",42,88);
    ctx.fillStyle="#f5f6f2";ctx.font="800 36px Arial,sans-serif";ctx.fillText("SUBWAY",42,145);
    ctx.fillStyle="#a9c1cf";ctx.font="600 19px Arial,sans-serif";ctx.fillText("DOWNTOWN • UPTOWN",42,190);
  });

  const mat = {
    steel: new THREE.MeshStandardMaterial({color:0x7f8d98,metalness:.78,roughness:.29}),
    darkSteel: new THREE.MeshStandardMaterial({color:0x20272e,metalness:.78,roughness:.43}),
    wall: new THREE.MeshStandardMaterial({map:tiles,color:0xbebbb0,roughness:.82,metalness:.04}),
    concrete: new THREE.MeshStandardMaterial({map:concreteMap,color:0x85827b,roughness:.94}),
    platform: new THREE.MeshStandardMaterial({map:concreteMap,color:0x6e7070,roughness:.93}),
    rail: new THREE.MeshStandardMaterial({color:0xa9b7c3,metalness:.94,roughness:.2}),
    yellow: new THREE.MeshStandardMaterial({color:0xf1c83c,roughness:.72}),
    rubber: new THREE.MeshStandardMaterial({color:0x10151b,roughness:.9})
  };

  function add(geo, material, pos, parent=world, rot=null) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(pos[0],pos[1],pos[2]);
    if (rot) m.rotation.set(rot[0],rot[1],rot[2]);
    m.castShadow = !mobile; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function trackX(z) { return .1 + .22 * Math.sin((z+48)/70*Math.PI); }

  // Rail bed, curved rails, steel sleepers and raised platform edges.
  add(new THREE.BoxGeometry(5.4,.42,78),mat.rubber,[0,-.18,-12]);
  // Extend the far tunnel for the longer twelve-car consist.
  add(new THREE.BoxGeometry(5.4,.42,220),mat.rubber,[0,-.18,127]);
  for(const side of [-1,1]){
    const pts=[];
    for(let z=-52;z<=234;z+=2)pts.push(new THREE.Vector3(trackX(z)+side*1.08,.16,z));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),420,.085,12,false),mat.rail,[0,0,0]);
  }
  const sleeperGeo=new THREE.BoxGeometry(3.5,.16,.34);
  for(let z=-50;z<=232;z+=1.22)add(sleeperGeo,mat.darkSteel,[trackX(z),-.015,z]);

  add(new THREE.BoxGeometry(6.2,.42,74),mat.platform,[5.75,-.03,-12]);
  add(new THREE.BoxGeometry(6.2,.42,74),mat.platform,[-5.75,-.03,-12]);
  add(new THREE.BoxGeometry(.86,.09,73),mat.yellow,[2.72,.22,-12]);

  const dots=new THREE.InstancedMesh(
    new THREE.CylinderGeometry(.055,.055,.035,8),
    new THREE.MeshStandardMaterial({color:0xffdb54,roughness:.72}),420
  );
  const dummy=new THREE.Object3D();let dotCount=0;
  for(let z=-48;z<23;z+=1.05)for(const x of [2.45,2.72,2.99]){
    dummy.position.set(x,.29,z);dummy.rotation.set(Math.PI/2,0,0);dummy.updateMatrix();
    dots.setMatrixAt(dotCount++,dummy.matrix);
  }
  dots.count=dotCount;world.add(dots);

  // Rectangular tiled walls, an arched concrete vault and iron support ribs.
  add(new THREE.BoxGeometry(.38,5.2,76),mat.wall,[-8.35,2.62,-12]);
  add(new THREE.BoxGeometry(.38,5.2,76),mat.wall,[8.8,2.62,-12]);

  const pos=[],uv=[],idx=[],nx=56,nz=70;
  for(let zi=0;zi<=nz;zi++){
    const z=-47+(zi/nz)*70;
    for(let xi=0;xi<=nx;xi++){
      const x=-8.25+(xi/nx)*16.5;
      const arc=Math.sqrt(Math.max(0,1-(x/8.4)*(x/8.4)));
      pos.push(x,4.6+arc*4.15,z);uv.push(xi/nx*3,zi/nz*5);
      if(xi<nx&&zi<nz){
        const a=zi*(nx+1)+xi,b=a+1,c=a+nx+1,d=c+1;
        idx.push(a,c,b,b,c,d);
      }
    }
  }
  const roofGeo=new THREE.BufferGeometry();
  roofGeo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  roofGeo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  roofGeo.setIndex(idx);roofGeo.computeVertexNormals();
  add(roofGeo,new THREE.MeshStandardMaterial({color:0x252b31,roughness:.88,metalness:.2,side:THREE.DoubleSide}),[0,0,0]);

  const ribMat=new THREE.MeshStandardMaterial({color:0x45515b,metalness:.72,roughness:.48});
  for(let z=-45;z<=18;z+=6){
    const p=[
      [-8.05,2.1,z],[-7.8,4.5,z],[-6.1,6.8,z],[-3.5,8.05,z],
      [0,8.35,z],[3.5,8.05,z],[6.1,6.8,z],[7.8,4.5,z],[8.45,2.1,z]
    ].map(v=>new THREE.Vector3(v[0],v[1],v[2]));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),80,.13,8,false),ribMat,[0,0,0]);
  }

  // Realistic overhead service pipes, fluorescent fixtures and cast-iron columns.
  for(let i=0;i<6;i++){
    const x=-5.2+i*2.05,r=.045+(i%2)*.018;
    add(new THREE.CylinderGeometry(r,r,72,10),i%2?mat.darkSteel:mat.steel,[x,7.15+(i%2)*.22,-12],world,[Math.PI/2,0,0]);
  }
  const lampMat=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffefca,emissiveIntensity:2.8});
  for(let z=-40;z<=18;z+=9){
    add(new THREE.BoxGeometry(.58,.11,3.5),lampMat,[0,7.72,z]);
    const light=new THREE.PointLight(0xffe8bf,125,17,1.9);light.position.set(0,6.9,z);scene.add(light);
  }

  // Platform columns and their attached station plaques removed for an unobstructed train view.
  add(new THREE.BoxGeometry(.06,2.5,9.8),new THREE.MeshStandardMaterial({map:muralMap,roughness:.84}),[-8.08,3.1,-13]);
  add(new THREE.BoxGeometry(.12,1.05,2.2),new THREE.MeshStandardMaterial({color:0x152b3a,map:stationSign,emissive:0x132330,emissiveIntensity:.65}),[-1.1,5.6,-43]);
  add(new THREE.SphereGeometry(.15,16,12),new THREE.MeshStandardMaterial({color:0x8b1e25,emissive:0xff1f31,emissiveIntensity:2.2}),[2.6,4.6,-41]);

  // Train body material: brushed stainless steel with glazed cab and sliding doors.
  const bodyMat=new THREE.MeshPhysicalMaterial({color:0xb7c0c7,metalness:.88,roughness:.25,clearcoat:.7,clearcoatRoughness:.22});
  const doorMat=new THREE.MeshStandardMaterial({color:0x8d9aa3,metalness:.82,roughness:.3});
  const glassMat=new THREE.MeshPhysicalMaterial({color:0x101d2a,metalness:.62,roughness:.16,clearcoat:1,clearcoatRoughness:.09});
  const warmGlass=new THREE.MeshStandardMaterial({color:0x9a927b,emissive:0xffc66e,emissiveIntensity:.32});
  const greenStripe=new THREE.MeshStandardMaterial({color:0x277447,metalness:.32,roughness:.42});
  const routeMat=new THREE.MeshStandardMaterial({color:0x16834a,emissive:0x06351d,emissiveIntensity:.55});
  const frontRouteMaterial=new THREE.MeshStandardMaterial({color:0x143e32,emissive:0x0f6b43,emissiveIntensity:1.1});
  const routeLines=[
    {label:"1",name:"Broadway–7th Avenue",color:"#EE352E",hex:0xee352e},
    {label:"4",name:"Lexington Avenue",color:"#00933C",hex:0x00933c},
    {label:"A",name:"Eighth Avenue",color:"#0039A6",hex:0x0039a6},
    {label:"N",name:"Broadway",color:"#FCCC0A",hex:0xfccc0a},
    {label:"7",name:"Flushing",color:"#B933AD",hex:0xb933ad},
    {label:"L",name:"Canarsie",color:"#A7A9AC",hex:0xa7a9ac}
  ];
  const routeCanvas=document.createElement("canvas");
  routeCanvas.width=256;routeCanvas.height=112;
  const routeContext=routeCanvas.getContext("2d");
  const routeTexture=new THREE.CanvasTexture(routeCanvas);
  routeTexture.colorSpace=THREE.SRGBColorSpace;
  const routeDisplayMaterial=new THREE.MeshBasicMaterial({map:routeTexture,transparent:true,side:THREE.DoubleSide,toneMapped:false});
  let currentLineIndex=-1;
  function setRouteLine(index){
    const route=routeLines[index%routeLines.length];
    greenStripe.color.set(route.hex);
    routeMat.color.set(route.hex);
    routeMat.emissive.set(route.hex);
    frontRouteMaterial.color.set(route.hex);
    frontRouteMaterial.emissive.set(route.hex);
    routeContext.clearRect(0,0,256,112);
    routeContext.fillStyle=route.color;
    routeContext.beginPath();routeContext.roundRect(12,10,232,92,20);routeContext.fill();
    routeContext.fillStyle=route.label==="N"?"#161616":"#FFFFFF";
    routeContext.font="900 82px Arial,sans-serif";
    routeContext.textAlign="center";routeContext.textBaseline="middle";
    routeContext.fillText(route.label,128,58);
    routeTexture.needsUpdate=true;
    currentLineIndex=index;
  }
  const lampMaterial=new THREE.MeshStandardMaterial({color:0xfff7df,emissive:0xffe4a4,emissiveIntensity:3.2});
  const wheelGeo=new THREE.CylinderGeometry(.43,.43,.28,20);
  const wheelMat=new THREE.MeshStandardMaterial({color:0x252d34,metalness:.84,roughness:.52});
  const wheels=[],doors=[];
  const train=new THREE.Group();scene.add(train);

  const labelMap=texture(512,128,ctx=>{
    ctx.fillStyle="#17242f";ctx.fillRect(0,0,512,128);
    ctx.fillStyle="#f4f1e7";ctx.font="900 43px Arial,sans-serif";ctx.fillText("MTA  NEW YORK CITY TRANSIT",20,58);
    ctx.fillStyle="#c7d2d9";ctx.font="600 24px Arial,sans-serif";ctx.fillText("STAINLESS STEEL • SUBWAY CAR",20,96);
  });

  function roundedBody(){
    const s=new THREE.Shape();
    s.moveTo(-1.62,.48);s.lineTo(1.62,.48);s.quadraticCurveTo(1.92,.48,1.92,.82);
    s.lineTo(1.92,3.05);s.quadraticCurveTo(1.92,3.42,1.56,3.42);
    s.lineTo(-1.56,3.42);s.quadraticCurveTo(-1.92,3.42,-1.92,3.05);
    s.lineTo(-1.92,.82);s.quadraticCurveTo(-1.92,.48,-1.62,.48);s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:11.5,bevelEnabled:true,bevelThickness:.09,bevelSize:.075,bevelSegments:3,curveSegments:12});
    g.translate(0,0,-5.75);g.computeVertexNormals();return g;
  }
  const carBody=roundedBody();

  function makeCar(index,lead){
    const car=new THREE.Group();car.position.z=-index*11.85;train.add(car);
    add(carBody,bodyMat,[0,0,0],car);
    add(new THREE.BoxGeometry(3.73,.34,10.95),mat.darkSteel,[0,.78,0],car);

    for(const side of [-1,1]){
      add(new THREE.BoxGeometry(.045,.13,10.85),greenStripe,[side*1.935,1.48,0],car);
      add(new THREE.BoxGeometry(.035,.035,10.8),mat.steel,[side*1.94,1.64,0],car);
      for(const z of [-4.65,-1.42,1.42,4.65]){
        add(new THREE.BoxGeometry(.075,1.08,1.28),mat.darkSteel,[side*1.936,2.68,z],car);
        add(new THREE.BoxGeometry(.035,.94,1.12),glassMat,[side*1.982,2.69,z],car);
        add(new THREE.BoxGeometry(.025,.08,1.04),warmGlass,[side*1.999,3.11,z],car);
      }
      for(const doorZ of [-2.85,2.85]){
        for(const direction of [-1,1]){
          const leaf=new THREE.Group();
          leaf.position.set(side*1.94,1.95,doorZ+direction*.39);car.add(leaf);
          add(new THREE.BoxGeometry(.09,2.32,.76),doorMat,[0,0,0],leaf);
          add(new THREE.BoxGeometry(.045,.82,.53),glassMat,[side*.048,.48,0],leaf);
          add(new THREE.BoxGeometry(.05,.055,.62),mat.steel,[side*.06,-.85,0],leaf);
          doors.push({leaf,baseZ:leaf.position.z,direction,amount:0,carIndex:index});
        }
      }
      const badge=add(new THREE.CylinderGeometry(.3,.3,.075,32),routeMat,[side*1.99,2.02,5.05],car,[0,0,Math.PI/2]);
      badge.castShadow=false;
      const label=add(new THREE.PlaneGeometry(2.3,.46),new THREE.MeshBasicMaterial({map:labelMap,side:THREE.DoubleSide,transparent:true}),[side*1.985,1.08,0],car,[0,side*Math.PI/2,0]);
      label.castShadow=false;
    }

    for(const z of [-4.15,4.15])for(const side of [-1,1]){
      add(new THREE.BoxGeometry(.75,.45,1.2),mat.darkSteel,[side*1.05,.55,z],car);
      const wheel=add(wheelGeo,wheelMat,[side*1.24,.48,z],car,[0,0,Math.PI/2]);wheels.push(wheel);
      add(new THREE.CylinderGeometry(.16,.16,.3,16),mat.steel,[side*1.24,.48,z],car,[0,0,Math.PI/2]);
    }
    add(new THREE.BoxGeometry(1.15,.11,4.4),mat.darkSteel,[0,3.48,-.3],car);
    for(const x of [-.62,.62])add(new THREE.BoxGeometry(.12,.08,4.8),mat.steel,[x,3.51,-.2],car);

    if(lead){
      add(new THREE.BoxGeometry(3.55,2.8,.18),doorMat,[0,2.03,5.77],car);
      add(new THREE.BoxGeometry(2.86,1.23,.08),mat.darkSteel,[0,2.67,5.89],car);
      for(const x of [-.72,.72]){
        add(new THREE.BoxGeometry(1.28,.94,.06),glassMat,[x,2.69,5.95],car);
        add(new THREE.BoxGeometry(.06,1.02,.04),mat.steel,[x>0?x-.67:x+.67,2.69,5.98],car);
      }
      add(new THREE.BoxGeometry(1.22,.35,.08),mat.rubber,[0,3.37,5.9],car);
      add(new THREE.BoxGeometry(1.12,.24,.04),frontRouteMaterial,[0,3.37,5.96],car);
      add(new THREE.PlaneGeometry(1.02,.34),routeDisplayMaterial,[0,3.37,5.985],car);
      for(const x of [-1.18,1.18]){
        const lamp=add(new THREE.SphereGeometry(.17,20,16),lampMaterial,[x,1.08,5.98],car);
        lamp.scale.set(1,.85,.45);
        const beam=new THREE.PointLight(0xffe8b5,28,19,1.7);beam.position.set(x,1.13,6.2);car.add(beam);
      }
      add(new THREE.BoxGeometry(.9,.22,.22),mat.darkSteel,[0,.48,5.9],car);
      add(new THREE.BoxGeometry(.52,.12,.12),mat.steel,[0,.46,6.02],car);
    }else{
      add(new THREE.BoxGeometry(3.02,2.7,.44),mat.rubber,[0,2.02,5.83],car);
      add(new THREE.BoxGeometry(1.05,.42,.95),mat.darkSteel,[0,.75,5.92],car);
    }
  }
  // Twelve cars: exactly twice the previous six-car train length.
  for(let i=0;i<12;i++)makeCar(i,i===0);
  setRouteLine(0);

  function smooth(t){const n=Math.max(0,Math.min(1,t));return n*n*(3-2*n);}
  // Double the current running speed, double the consist to twelve cars,
  // and move the platform stop slightly closer to the camera.
  const stopZ=-2.5;
  const arrivalDistance=57.5;
  const entryGap=5;
  const arrivalDuration=(8/1.5)*(arrivalDistance/53)/2;
  const stationDwell=7.5;
  // Twelve cars need this distance for the rear car to clear the platform.
  const departureDistance=180;
  const previousDepartureDistance=77;
  const departureDuration=8.5*departureDistance/(previousDepartureDistance*1.5*2);
  const clearanceGap=5;
  const arrivalStart=entryGap;
  const stationStopStart=arrivalStart+arrivalDuration;
  const departureStart=stationStopStart+stationDwell;
  const clearanceStart=departureStart+departureDuration;
  const cycle=clearanceStart+clearanceGap;
  let active=document.body.dataset.xyTheme==="metro";
  let cycleStart=performance.now();
  let previousZ=-60,previousTime=0;

  function updateTrain(ms){
    const seconds=(ms-cycleStart)*.001;
    const cycleNumber=Math.floor(seconds/cycle);
    const t=((seconds%cycle)+cycle)%cycle;
    const nextLine=cycleNumber%routeLines.length;
    if(nextLine!==currentLineIndex)setRouteLine(nextLine);

    let z=-60,open=0,brake=0;
    const reduced=document.body.classList.contains("xy-theme-reduced-motion")||window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if(reduced){
      z=stopZ;
    }else if(t<arrivalStart){
      // Five-second interval after the previous full train has passed.
      z=-60;
    }else if(t<stationStopStart){
      // Natural forward entry at 2x the previous speed. The final approach
      // progressively applies visible braking so the cab gently settles at stopZ.
      const p=(t-arrivalStart)/arrivalDuration;
      z=-60+arrivalDistance*smooth(p);
      brake=smooth((p-.42)/.58);
    }else if(t<departureStart){
      // Full stop at the platform; open doors, hold, close doors.
      z=stopZ;
      const dwellTime=t-stationStopStart;
      open=smooth((dwellTime-1)/.9)*(1-smooth((dwellTime-4.8)/.9));
    }else if(t<clearanceStart){
      // Keep moving forward through the opposite tunnel. Never reverse.
      const p=(t-departureStart)/departureDuration;
      z=stopZ+departureDistance*smooth(p);
      brake=smooth(p);
    }else{
      // The entire six-car train has cleared the station. Wait five seconds.
      z=stopZ+departureDistance;
    }

    const dt=previousTime?Math.max(.001,seconds-previousTime):.016;
    const speed=Math.abs(z-previousZ)/dt;
    previousZ=z;previousTime=seconds;
    train.position.set(trackX(z),.02+Math.sin(seconds*7.3)*Math.min(.018,speed*.00045),z);
    const slope=(trackX(z+.1)-trackX(z-.1))/.2;
    train.rotation.y=Math.atan(slope);
    train.rotation.x=-.024*brake+Math.sin(seconds*5.2)*Math.min(.002,speed*.00005);
    for(const wheel of wheels)wheel.rotation.x+=speed*dt*.52;
    for(const item of doors){
      const alignedWithPlatform=item.carIndex<4;
      item.leaf.position.z=item.baseZ+item.direction*open*.5*(alignedWithPlatform?1:0);
    }
  }

  function resize(){
    const w=Math.max(1,host.clientWidth||window.innerWidth);
    const h=Math.max(1,host.clientHeight||window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile?1.35:1.75));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.fov=w<520?49:43;
    camera.position.set(w<520?6.4:6.8,w<520?5.7:6.0,20);
    camera.lookAt(.1,2.55,-14);camera.updateProjectionMatrix();
  }
  resize();window.addEventListener("resize",resize,{passive:true});
  if("ResizeObserver" in window){const observer=new ResizeObserver(resize);observer.observe(host);}

  function render(ms){
    if(!active||document.hidden)return;
    updateTrain(ms);renderer.render(scene,camera);
  }
  const syncAnimation=()=>renderer.setAnimationLoop(active&&!document.hidden?render:null);
  syncAnimation();

  const themeObserver=new MutationObserver(()=>{
    active=document.body.dataset.xyTheme==="metro";
    syncAnimation();
    if(active){cycleStart=performance.now();previousTime=0;previousZ=-60;updateTrain(performance.now());renderer.render(scene,camera);}
  });
  themeObserver.observe(document.body,{attributes:true,attributeFilter:["data-xy-theme"]});
  document.addEventListener("visibilitychange",()=>{
    syncAnimation();
    if(!document.hidden&&active){previousTime=0;updateTrain(performance.now());renderer.render(scene,camera);}
  });
  updateTrain(performance.now());renderer.render(scene,camera);
})();