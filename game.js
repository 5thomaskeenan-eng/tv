"use strict";
/*! WebCraft by TomEageer, MIT. See webcraft-licence.txt. Adapted for SX TV. */
function sxInstallPack() {
}
function sxUsePack() {
  if (!PACK_IMG.sxblock_grass_top) return;
  for (const id of Object.keys(PACK_IMG)) {
    if (!id.startsWith("sxblock_")) continue;
    const name = id.substring(8);
    const spec = { src: id };
    if (/^(water|lava|magma|nether_portal_anim|sea_lantern|prismarine|campfire)$/.test(name)) spec.anim = name === "water" ? 1 : 2;
    if (name === "water") {
      spec.alpha = 185;
    }
    if (name === "birch_leaves") spec.tint = [0.7, 0.94, 0.52];
    if (name === "spruce_leaves") spec.tint = [0.43, 0.67, 0.47];
    PACK_MAP[name] = spec;
  }
  if (PACK_IMG.sxblock_grass_block_side_overlay) PACK_MAP.grass_side = { layers: [
    { src: "sxblock_grass_side" },
    { src: "sxblock_grass_block_side_overlay", tint: [0.64, 0.864, 0.405] }
  ] };
  document.body.classList.add("classique");
  for (const k of ["crosshair", "hotbar", "hotbar_selection", "experience_bar_background", "experience_bar_progress"]) {
    const url = window.PACK_TEX["sxhud_" + k];
    if (url) document.body.style.setProperty("--sx-" + k, 'url("' + url + '")');
  }
}
function sxPackHud(res) {
  if (!PACK_IMG.sxhud_hotbar) return;
  function sprite(...keys) {
    const c = document.createElement("canvas");
    c.width = c.height = 18;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    for (const name of keys) {
      const im = packCanvas("sxhud_" + name);
      if (im) ctx.drawImage(im, 0, 0, 18, 18);
    }
    return c.toDataURL();
  }
  res.heartFull = sprite("heart_container", "heart_full");
  res.heartHalf = sprite("heart_container", "heart_half");
  res.heartEmpty = sprite("heart_container");
  for (const [name, art] of [["drum", "food"], ["armor", "armor"]]) {
    res[name + "Full"] = sprite(art + "_empty", art + "_full");
    res[name + "Half"] = sprite(art + "_empty", art + "_half");
    res[name + "Empty"] = sprite(art + "_empty");
  }
  res.bubble = sprite("air");
}
function sxCloudLayer(g) {
  const src = PACK_IMG.sky_clouds;
  const m = g.clouds.material;
  if (src) {
    m.map.dispose();
    m.map = packTexture("sky_clouds");
    m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping;
    m.map.repeat.set(1536 / (src.w * 10), 1536 / (src.h * 10));
  }
  m.opacity = 1;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.sxDuskTint = g.uni.sxDusk;
    shader.uniforms.sxThickness = { value: 4 * m.map.repeat.x / 1536 };
    shader.uniforms.sxCells = { value: m.map.image.width };
    shader.vertexShader = "varying vec3 vCloud;\n" + shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vCloud=mvPosition.xyz*mat3(viewMatrix);");
    shader.fragmentShader = "uniform float sxDuskTint,sxThickness,sxCells;varying vec3 vCloud;\n" + shader.fragmentShader.replace("#include <map_fragment>", [
      "float h=smoothstep(.125,.33,abs(normalize(vCloud).y))*(1.-smoothstep(600.,766.,length(vCloud.xz)));",
      "if(h<.002) discard;",
      "vec2 ray=vec2(vCloud.x,-vCloud.z)*sxThickness*sxCells/max(1.,abs(vCloud.y));",
      "vec2 uv=vUv*sxCells, cell=floor(uv), dir=sign(ray);",
      "vec2 dt=1./max(abs(ray),vec2(.0001));",
      "vec2 edge=(.5+dir*(.5-fract(uv)))*dt;",
      "float a=texture2D(map,vUv).a;",
      "vec3 base=mix(vec3(1.),vec3(.90,.93,.97),step(0.,vCloud.y));",
      "for(int i=0;i<5;i++){",
      " if(a>.01||min(edge.x,edge.y)>1.)break;",
      " vec2 axis=step(edge,edge.yx);",
      " cell+=axis*dir;edge+=axis*dt;",
      " a=texture2D(map,(cell+.5)/sxCells).a;",
      " base=mix(vec3(.94,.97,.99),vec3(1.),axis.x);",
      "}",
      "diffuseColor.rgb*=base*mix(vec3(1.),vec3(1.,.73,.62),sxDuskTint);",
      "diffuseColor.a*=a*.93*h;"
    ].join("\n"));
  };
  g.clouds.position.y = 239;
  if (sxStyle !== "classic") return;
  for (const [obj, key] of [[g.sun, "sky_sun"], [g.moon, "sky_moon"]]) {
    if (!PACK_IMG[key]) continue;
    obj.material.map = packTexture(key);
    obj.material.needsUpdate = true;
    obj.scale.setScalar(obj === g.sun ? 3.4 : 3.1);
  }
}
function sxMeadow() {
  return (sxJob == null ? void 0 : sxJob.vista) === "meadow" ? { x: 2745, z: -2831, yaw: 0.68, pitch: 0.055 } : null;
}
const sxCanopy = [];
function sxDenseLeaves() {
  const seen = /* @__PURE__ */ new Set();
  for (const def of BLOCKS) {
    if (!def.leaves) continue;
    def.render = "cutout";
    for (let f = 0; f < 6; f++) {
      const index = texOf(def, f, 0), pixels = TEX_IMG[index];
      if (!pixels || seen.has(index)) continue;
      seen.add(index);
      const src = pixels.slice(), solid = [], holes = [];
      for (let i = 0; i < src.length; i += 4) if (src[i + 3] >= 128) solid.push(i);
      if (!solid.length) continue;
      for (let i = 0; i < src.length; i += 4) if (src[i + 3] < 128) holes.push(i);
      for (let i = 0; i < src.length; i += 4) {
        const a = src[i + 3] / 255;
        if (a === 1) continue;
        const k = i >> 2, x = k % TS, y = Math.floor(k / TS);
        const back = 4 * ((y + 5) % TS * TS + (x + 7) % TS);
        const j = src[back + 3] >= 128 ? back : solid[(k * 37 + 7) % solid.length];
        for (let c = 0; c < 3; c++) pixels[i + c] = Math.round(src[i + c] * a + src[j + c] * 0.54 * (1 - a));
        pixels[i + 3] = 255;
      }
      const inside = pixels.slice(), random = mulberry32(31877 + index);
      sxCanopy[index] = TEX_IMG.push(inside) - 1;
      for (let k = holes.length - 1; k > 0; k--) {
        const j = Math.floor(random() * (k + 1));
        [holes[j], holes[k]] = [holes[k], holes[j]];
      }
      for (let j = 0; j < Math.min(holes.length, Math.round(TS * TS * 0.23)); j++) pixels.fill(0, holes[j], holes[j] + 4);
      for (let j = 0; j < Math.min(holes.length, Math.round(TS * TS * 0.12)); j++) inside.fill(0, holes[holes.length - j - 1], holes[holes.length - j - 1] + 4);
    }
  }
}
;
"use strict";
const sxTiers = {
  fast: { name: "Performance", dist: 4, map: 0, ratio: 1, mp: 0.79, span: 0 },
  balanced: { name: "Balanced", dist: 6, map: 512, ratio: 1.25, mp: 1.65, span: 55 },
  high: { name: "High", dist: 8, map: 1024, ratio: 1.5, mp: 2.6, span: 78 }
};
let sxQuality = sxTiers.high, sxStyle = "sunlit";
function sxRatio(q = sxQuality) {
  return Math.min(devicePixelRatio, q.ratio, Math.max(0.2, Math.sqrt(q.mp * 1e6 / (innerWidth * innerHeight))));
}
function sxResize(g) {
  const ratio = sxRatio() * sxScaleFactor;
  if (g.renderer.getPixelRatio() !== ratio) g.renderer.setPixelRatio(ratio);
}
const sxWorldVertex = `
attribute vec2 aLight; attribute float aAO; attribute vec3 aTint;
varying vec2 vUv; varying vec2 vLight; varying float vAO; varying vec3 vTint; varying vec3 vPos;
void main(){
 vUv=uv; vLight=aLight; vAO=aAO; vTint=aTint*1.275;
 vec4 world=modelMatrix*vec4(position,1.);
 vPos=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;
}`;
const sxWorldFragment = `
uniform sampler2D map;
uniform float sxHand,uSkyDarken, uFogFar, uFogNear, uAlphaTest, uOpacity, uGamma, uAmbient;
uniform vec3 uFogColor;
uniform vec3 sxSun;
uniform float sxDay, sxDusk, sxClear, sxLight, sxTime, sxMapSide, sxWeather;
uniform mat4 sxMatrix;
uniform sampler2D sxDepth;
uniform float sxMirrorPass;
#ifdef SX_LIQUID
uniform sampler2D sxReflectTex;
uniform mat4 sxReflectMatrix;
uniform float sxMirrorOn;
#endif
varying vec2 vUv; varying vec2 vLight; varying float vAO; varying vec3 vTint; varying vec3 vPos;
float litAt(vec2 xy,float z){
 vec2 pair=texture2D(sxDepth,xy).rg;
 return step(z,dot(pair,vec2(1.,1./255.)));
}
float lightMask(vec3 normal,float nDotL){
 if(sxMapSide<1.||sxSun.y<0.03||sxClear<.02||nDotL<.005)return 1.;
 vec3 at=(sxMatrix*vec4(vPos+normal*(.024+.04*(1.-nDotL)),1.)).xyz*.5+.5;
 vec2 p=at.xy*sxMapSide-.5;
 float edge=max(abs(at.x-.5),abs(at.y-.5));
 if(edge>.497)return 1.;
 vec2 f=fract(p),c=(floor(p)+.5)/sxMapSide;
 vec2 d=vec2(1./sxMapSide,0.);
 float z=at.z-(.00013+.00026*(1.-nDotL));
 float a=mix(litAt(c,z),litAt(c+d.xy,z),f.x);
 float b=mix(litAt(c+d.yx,z),litAt(c+d.xx,z),f.x);
 return mix(mix(a,b,f.y),1.,smoothstep(.38,.495,edge));
}
void main(){
 if(sxMirrorPass>.5 && vPos.y<127.84)discard;
 vec3 eye=vPos-cameraPosition;
 float dist=max(.001,length(eye));
 vec3 ray=eye/dist;
 vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
 // Avoid sampling adjacent atlas tiles at glancing angles.
 float footprint=max(length(dFdx(vUv)),length(dFdy(vUv)));
 float bias=min(-.18,log2(.024/max(.000001,footprint)));
 vec4 t=texture2D(map,vUv,bias);
 #ifdef SX_BLEND
 if(vTint.r<.99)t.a=max(t.a,.78);
 #endif
 if (t.a<uAlphaTest)discard;
 float sl=max(vLight.x*15.-uSkyDarken,0.);
 float sb=pow(.82,15.-sl);
 float bb=pow(.81,15.-vLight.y*15.);
 float side=max(dot(n,sxSun),0.);
 float shadow=lightMask(n,side);
 float sun=smoothstep(.02,.35,sxSun.y)*sxClear;
 float sky=mix(sb,sqrt(sb),uGamma);
 vec3 block=mix(vec3(bb),sqrt(vec3(bb)),uGamma)*vec3(1.09,.875,.62);
 vec3 fill=mix(vec3(.74,.82,1.14),vec3(.98,1.04,1.105),sxDay);
 vec3 warm=mix(vec3(1.11,1.045,.895),vec3(1.65,.88,.51),sxDusk);
 vec3 base=fill*(1.-sun*vec3(.315,.30,.245));
 vec3 light=base+sun*shadow*warm*(.145+.35*side);
 vec3 skyRGB=sky*mix(vec3(1.),light,sxLight);
 vec3 lc=max(max(skyRGB,block),vec3(uAmbient));
 if(sxHand>0.){
   float power=1.-smoothstep(.42,11.5*sxHand,dist);
   float face=.68+.32*max(0.,dot(-ray,n));
   lc=max(lc,vec3(1.,.809,.53)*power*face*sxHand);
 }
 float ao=mix(vAO,mix(vAO,sqrt(vAO),.28),sxLight);
 vec3 color=t.rgb*vTint*lc*ao;
 float luminance=dot(color,vec3(.21,.72,.07));
 color=mix(vec3(luminance),color,1.+.055*sxLight);
 float alpha=t.a*uOpacity;
 #ifdef SX_BLEND
 if(vTint.r<.99){
  float freeze=smoothstep(3.,21.,dist);
  color=mix(color,vec3(.60,.825,.96)*lc,freeze*.73);
  alpha=mix(alpha,1.,freeze);
 }
 #endif
 #ifdef SX_LIQUID
 if(vTint.r<.5){
   if(sxLight<.5){
    float d=dot(t.rgb,vec3(.25,.55,.20));
    color=vec3(.286,.488,.937)*(.43+.74*d)*lc*ao;
    alpha=mix(.66,.95,smoothstep(.55,1.,dist/uFogFar));
   }else{
   float ripple=mix(.56,dot(t.rgb,vec3(.21,.61,.18)),1.-smoothstep(8.,29.,dist));
   vec2 wave=vPos.xz;
   vec2 slopes=vec2(sin(wave.x*2.35+wave.y*1.6+sxTime*1.3)+sin(wave.y*3.1-sxTime*.94),
                    sin(wave.y*2.66-wave.x*1.3+sxTime*.97)+cos(wave.x*3.05+sxTime*1.1));
   slopes+=vec2(sin(wave.y*6.28-wave.x*.87+sxTime*1.52),cos(wave.x*5.2+wave.y*4.25+sxTime*.59))*.37;
   slopes*=1.-.86*smoothstep(12.,64.,dist);
   vec3 surf=normalize(n+vec3(slopes.x*.032,0.,slopes.y*.023));
   vec3 reflected=reflect(ray,surf);
   float view=clamp(dot(-ray,surf),0.,1.);
   float fres=pow(1.-view,3.);
   vec3 water=mix(vec3(.025,.20,.46),vec3(.095,.555,.73),clamp(ripple,0.,1.))*lc;
   vec3 shine=mix(uFogColor,vec3(.18,.48,.86)*sxDay,clamp(reflected.y,0.,1.));
   if(sxMirrorOn>.5&&abs(vPos.y-127.89)<.04&&n.y>.65){
    vec4 mirrored=sxReflectMatrix*vec4(vPos,1.);
    vec2 uv=mirrored.xy/mirrored.w*.5+.5+slopes*vec2(.0025,.005);
    float edge=max(abs(uv.x-.5),abs(uv.y-.5));
    vec3 surface=texture2D(sxReflectTex,uv).rgb;
    shine=mix(shine,surface,1.-smoothstep(.415,.5,edge));
   }
   float sparkle=pow(max(0.,dot(reflected,sxSun)),420.)*shadow*sun;
   color=mix(water,shine,(.15+.57*fres)*sxClear*smoothstep(.42,.95,vLight.x));
   color+=vec3(1.,.89,.63)*sparkle*.82;
   alpha=mix(.52+.28*fres+.095*ripple,1.,smoothstep(.44,1.,dist/uFogFar));
   }
 }else color=t.rgb*max(vec3(.86),lc);
 #endif
 float fog=smoothstep(uFogNear,uFogFar,dist);
 float air=smoothstep(.0,uFogFar,dist)*.155*sxLight;
 vec3 haze=mix(uFogColor,vec3(.75,.85,1.)*sxDay,.08*sxClear);
 color=mix(color,haze,air);
 float sunRay=max(dot(ray,sxSun),0.);
 float glow=pow(sunRay,8.)*(.09+.12*sxDusk)+pow(sunRay,65.)*.19;
 color+=vec3(1.,.79,.44)*glow*sun*sxLight*sky*smoothstep(3.,42.,dist);
 gl_FragColor=vec4(mix(color,uFogColor,fog),alpha);
}`;
const sxSkyVert = `varying vec3 vRay;
void main(){
 vRay=position;
 vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);
 gl_Position=p.xyww;
}`;
const sxSkyFrag = `varying vec3 vRay;
uniform vec3 uFogColor, sxSun;
uniform float sxDay, sxDusk, sxClear,sxWeather,sxLight;
void main(){
 vec3 view=normalize(vRay);
 float y=max(view.y,0.);
 vec3 sky=mix(vec3(.014,.019,.081),vec3(.17,.435,.85),sxDay);
 sky=mix(sky,vec3(.28,.29,.585),sxDusk*.74);
 sky=mix(sky,uFogColor,sxWeather*.60);
 float nearSun=max(dot(view,sxSun),0.);
 vec3 horizon=mix(uFogColor,vec3(1.,.44,.19),sxDusk*pow(nearSun,3.)*.72);
 vec3 c=mix(horizon,sky,1.-exp(-y*3.18));
 float glow=pow(nearSun,9.)*.22+pow(nearSun,77.)*.28+pow(nearSun,180.)*.54;
 c+=mix(vec3(.97,.87,.61),vec3(1.,.51,.24),sxDusk)*glow*sxClear*smoothstep(-.14,.11,sxSun.y);
 c+=vec3(.38,.48,.83)*pow(max(dot(-view,sxSun),0.),26.)*.45*(1.-sxDay);
 if(sxLight<.5){
  vec3 sk=mix(vec3(.016,.022,.066),vec3(.482,.664,1.),sxDay);
  sk=mix(sk,uFogColor,sxWeather*.56);
  vec3 h=mix(uFogColor,vec3(1.,.53,.32),sxDusk*pow(nearSun,3.)*.63);
  c=mix(h,sk,smoothstep(0.,.39,y));
 }
 gl_FragColor=vec4(c,1.);
}`;
function sxLighting(g) {
  const u = g.uni, item = (value) => ({ value });
  Object.assign(u, {
    sxHand: item(0),
    sxSun: item(new THREE.Vector3()),
    sxDay: item(1),
    sxDusk: item(0),
    sxWeather: item(0),
    sxClear: item(1),
    sxLight: item(1),
    sxTime: item(0),
    sxDepth: item(null),
    sxMatrix: item(new THREE.Matrix4()),
    sxMapSide: item(0),
    sxMirrorPass: item(0),
    sxMirrorOn: item(0),
    sxReflectMatrix: item(new THREE.Matrix4()),
    sxReflectTex: item(null)
  });
  g.reflectDir = new THREE.Vector3();
  g.lightCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 220);
  g.lightCam.layers.set(4);
  g.sunDepth = new THREE.ShaderMaterial({
    uniforms: { map: u.map },
    side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv; uniform sampler2D map;void main(){if(texture2D(map,vUv).a<.45)discard;
   float z=gl_FragCoord.z;float lo=fract(z*255.);gl_FragColor=vec4(z-lo/255.,lo,0.,1.);}`
  });
}
function sxBuildSky(g) {
  const u = g.uni;
  g.dome = new THREE.Mesh(new THREE.SphereGeometry(640, 36, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uFogColor: u.uFogColor, sxLight: u.sxLight, sxSun: u.sxSun, sxDay: u.sxDay, sxDusk: u.sxDusk, sxClear: u.sxClear, sxWeather: u.sxWeather },
    vertexShader: sxSkyVert,
    fragmentShader: sxSkyFrag
  }));
  g.dome.renderOrder = -10;
  g.dome.frustumCulled = false;
  g.scene.add(g.dome);
  g.clouds.renderOrder = -1;
  sxCloudLayer(g);
}
function sxWeatherLight(g, showSky, day, dusk, dir, wl, tl) {
  const u = g.uni;
  g.dome.visible = showSky;
  g.dome.position.copy(g.camera.position);
  g.clouds.visible = showSky && g.settings.clouds;
  u.sxDay.value = day;
  u.sxDusk.value = Math.min(1, dusk * 1.78);
  u.sxSun.value.copy(dir);
  u.sxWeather.value = Math.min(1, wl + 0.35 * tl);
  u.sxClear.value = showSky ? 1 - u.sxWeather.value : 0;
  u.sxLight.value = showSky && sxStyle !== "classic" ? 1 : 0;
  u.sxTime.value = performance.now() / 1e3;
}
function sxCast(g, now) {
  var _a;
  const u = g.uni, q = sxQuality;
  const lean = sxFeatures.has("shadowbudget");
  const size = Math.min(lean ? q.map * 0.75 : q.map, g.renderer.capabilities.maxTextureSize);
  const cam = g.lightCam, center = g.camera.position;
  if (size === 0 || u.sxSun.value.y < 0.03 || u.sxClear.value < 0.02 || sxStyle === "classic") {
    if (g.lightRT) {
      g.lightRT.dispose();
      g.lightRT = null;
    }
    u.sxDepth.value = null;
    u.sxMapSide.value = 0;
    return;
  }
  const changed = !g.lightRT || g.lightRT.width !== size;
  if (!changed && now - g.lastLight < (g.needsLight || g.lightPos.distanceToSquared(center) > 1 ? lean ? 165 : 120 : lean ? 850 : 520)) return;
  if (changed) {
    (_a = g.lightRT) == null ? void 0 : _a.dispose();
    g.lightRT = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false, generateMipmaps: false });
    cam.left = cam.bottom = -q.span / 2;
    cam.right = cam.top = q.span / 2;
    cam.updateProjectionMatrix();
    g.lightPos = new THREE.Vector3();
  }
  g.lightPos.copy(center);
  g.lastLight = now;
  g.needsLight = false;
  const r = g.renderer, scene = g.scene;
  cam.position.copy(center).addScaledVector(u.sxSun.value, 104);
  cam.up.set(0, 0, 1);
  cam.lookAt(center);
  cam.updateMatrixWorld(true);
  const mat = cam.matrixWorldInverse.elements, px2 = q.span / size;
  for (const i of [12, 13]) mat[i] = Math.round(mat[i] / px2) * px2;
  cam.matrixWorld.copy(cam.matrixWorldInverse).invert();
  cam.position.setFromMatrixPosition(cam.matrixWorld);
  cam.updateMatrixWorld(true);
  u.sxMatrix.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  u.sxDepth.value = g.lightRT.texture;
  u.sxMapSide.value = size;
  const old = r.getRenderTarget(), override = scene.overrideMaterial;
  try {
    r.setRenderTarget(g.lightRT);
    r.setClearColor(16777215);
    r.clear();
    scene.overrideMaterial = g.sunDepth;
    r.render(scene, cam);
  } finally {
    scene.overrideMaterial = override;
    r.setRenderTarget(old);
    r.setClearColor(u.uFogColor.value);
  }
}
function sxMirror(g, now) {
  const u = g.uni, c = g.camera, r = g.renderer;
  const height = SEA + 0.89;
  const allowed = sxQuality === sxTiers.high && u.sxClear.value > 0.02 && c.position.y > height + 0.025;
  if (!allowed || !g.hasLake) {
    u.sxMirrorOn.value = 0;
    return;
  }
  const dir = c.getWorldDirection(g.reflectDir);
  if (dir.y > 0.65) {
    u.sxMirrorOn.value = 0;
    return;
  }
  if (!g.reflectRT) {
    g.reflectRT = new THREE.WebGLRenderTarget(640, 360, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, stencilBuffer: false });
    g.reflectCam = new THREE.PerspectiveCamera();
    g.reflectCam.layers.set(4);
    g.reflectLook = new THREE.Vector3();
    g.reflectAt = new THREE.Vector3();
    g.reflectTime = -1e3;
  }
  const m = g.reflectCam;
  u.sxMirrorOn.value = 1;
  const dt = now - g.reflectTime;
  if (dt < 55 || dt < 240 && g.reflectLook.dot(dir) > 0.994 && g.reflectAt.distanceToSquared(c.position) < 0.8) return;
  g.reflectTime = now;
  g.reflectLook.copy(dir);
  g.reflectAt.copy(c.position);
  m.position.copy(c.position);
  m.position.y = 2 * height - m.position.y;
  m.up.set(0, -1, 0);
  dir.y = -dir.y;
  m.lookAt(dir.add(m.position));
  m.fov = c.fov + 10;
  m.near = c.near;
  m.far = c.far;
  m.aspect = c.aspect;
  m.updateProjectionMatrix();
  m.updateMatrixWorld(true);
  u.sxReflectMatrix.value.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse);
  u.sxReflectTex.value = g.reflectRT.texture;
  const prev = r.getRenderTarget();
  u.sxMirrorPass.value = 1;
  try {
    r.setRenderTarget(g.reflectRT);
    r.clear();
    r.render(g.scene, m);
  } finally {
    r.setRenderTarget(prev);
    u.sxMirrorPass.value = 0;
  }
}
function sxOpenView(g, p) {
  const meadow = sxMeadow();
  if (meadow) {
    p.yaw = meadow.yaw;
    p.pitch = meadow.pitch;
    p.flying = false;
    g.time = 3800;
    return;
  }
  if (p.mode === "creative" && ["22", "876"].includes(sxJob.vista)) {
    const cherry = sxJob.vista === "22", x = cherry ? 7.5 : 20.5, z = cherry ? -0.5 : 2.5;
    if (g.world.getChunk(Math.floor(x) >> 4, Math.floor(z) >> 4)) {
      let h = 260;
      while (h > 128 && !g.world.getBlock(Math.floor(x), h, Math.floor(z))) h--;
      p.pos.set(x, h + (cherry ? 14 : 4), z);
      p.vel.set(0, 0, 0);
      p.yaw = cherry ? -1.57 : 1.68;
      p.pitch = cherry ? -0.21 : -0.11;
      p.flying = true;
      g.time = cherry ? 395 : 11125;
      return;
    }
  }
  let score = -Infinity, yaw = 0;
  const eye = p.eye();
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    let value = 0;
    for (const spread of [-0.49, -0.22, 0, 0.22, 0.49]) {
      const at = a + spread;
      let length = 0;
      for (let d = 1; d <= 16; d++) {
        const x = Math.floor(eye.x - Math.sin(at) * d), y = Math.floor(eye.y - d * 0.08), z = Math.floor(eye.z - Math.cos(at) * d);
        const id = g.world.getBlock(x, y, z);
        if (id && BLOCKS[id].solid) break;
        length += 1;
      }
      value += length * (spread === 0 ? 2 : 1);
    }
    value += Math.sin(a + 1.5) * 0.8;
    if (value > score) {
      score = value;
      yaw = a;
    }
  }
  p.yaw = yaw;
  p.pitch = -0.12;
}
;
"use strict";
const sxWCProjects = [
  ["nvQzSEkH", "Jade", "inspect", "Inspect a block or creature under the crosshair."],
  ["EsAfCjCV", "AppleSkin", "food", "See saturation and food previews in Survival."],
  ["1bokaNcj", "Xaero’s Minimap", "map", "See nearby terrain, creatures and coordinates."],
  ["lfHFW1mp", "JourneyMap", "journey", "Show a minimap and a shortcut to the full map."],
  ["w7ThoJFB", "Zoomify", "zoom", "Hold C or the Zoom button to look closer."],
  ["yBW8D80W", "LambDynamicLights", "lights", "Cast light from a torch or other bright item in hand."],
  ["u6dRKJwZ", "Just Enough Items", "cookbook", "Search crafting and furnace recipes from the pause menu."],
  ["fRiHVvU7", "EMI", "cookbook", "Search crafting and furnace recipes from the pause menu."],
  ["nfn13YXA", "Roughly Enough Items", "cookbook", "Search crafting and furnace recipes from the pause menu."],
  ["YL57xq9U", "Iris Shaders", "sunlit", "Use SX Sunlit lighting. External shader ZIPs stay in Java."],
  ["gvQqBUqZ", "Lithium", "lookup", "Cache nearby chunk lookups during simulation."],
  ["uXXizFIs", "FerriteCore", "memory", "Allocate block metadata only where needed."],
  ["NNAgCjsB", "EntityCulling", "culling", "Skip drawing distant creatures behind solid walls."],
  ["AANobbMI", "Sodium", "terrain", "Cull terrain outside the view and cache atlas coordinates."],
  ["5ZwdcRci", "ImmediatelyFast", "hud", "Update recurring HUD elements only when they change."],
  ["5CTSrY8X", "GPUBooster", "adaptive", "Adjust resolution during play when frame rate drops, then restore detail."],
  ["OsnvQwPM", "Faster Shadow Mapper", "shadowbudget", "Use smaller shadow maps with less frequent updates in Sunlit lighting."],
  ["uCdwusMi", "Distant Horizons", "distance", "Extend terrain by up to two chunks. This uses full blocks and more memory."]
].map(([id, title, feature, detail]) => ({ id, title, feature, detail }));
const sxWCById = new Map(sxWCProjects.map((x) => [x.id, x]));
const sxKnownItem = /* @__PURE__ */ new Set(["stone", "grass_block", "dirt", "snowy_grass", "cobblestone", "mossy_cobblestone", "bedrock", "sand", "red_sand", "gravel", "clay", "sandstone", "ice", "packed_ice", "snow_block", "obsidian", "deepslate", "cobbled_deepslate", "magma_block", "glass", "oak_log", "oak_planks", "birch_log", "birch_planks", "spruce_log", "spruce_planks", "cherry_log", "cherry_planks", "pale_oak_log", "pale_oak_planks", "poplar_log", "poplar_planks", "oak_leaves", "birch_leaves", "spruce_leaves", "cherry_leaves", "pale_oak_leaves", "poplar_leaves_red", "poplar_leaves_yellow", "poplar_leaves_orange", "coal_ore", "deepslate_coal_ore", "iron_ore", "deepslate_iron_ore", "copper_ore", "deepslate_copper_ore", "gold_ore", "deepslate_gold_ore", "redstone_ore", "deepslate_redstone_ore", "lapis_ore", "deepslate_lapis_ore", "diamond_ore", "deepslate_diamond_ore", "emerald_ore", "deepslate_emerald_ore", "iron_block", "gold_block", "diamond_block", "copper_block", "emerald_block", "coal_block", "redstone_block", "lapis_block", "crafting_table", "furnace", "chest", "tnt", "bookshelf", "bricks", "stone_bricks", "mossy_stone_bricks", "glowstone", "moss_block", "pumpkin", "melon", "hay_block", "farmland", "terracotta", "white_wool", "orange_wool", "magenta_wool", "light_blue_wool", "yellow_wool", "lime_wool", "pink_wool", "gray_wool", "light_gray_wool", "cyan_wool", "purple_wool", "blue_wool", "brown_wool", "green_wool", "red_wool", "black_wool", "oak_slab", "oak_stairs", "stone_slab", "stone_stairs", "cobblestone_slab", "cobblestone_stairs", "stone_brick_slab", "stone_brick_stairs", "sulfur_slab", "sulfur_stairs", "cinnabar_slab", "cinnabar_stairs", "white_wool_slab", "white_wool_stairs", "sandstone_slab", "sandstone_stairs", "short_grass", "fern", "dandelion", "poppy", "cornflower", "allium", "orange_tulip", "oxeye_daisy", "dead_bush", "oak_sapling", "birch_sapling", "spruce_sapling", "cherry_sapling", "poplar_sapling", "red_mushroom", "brown_mushroom", "sugar_cane", "cactus", "torch", "campfire", "red_bed", "straw_bed", "cushion", "sulfur", "cinnabar", "potent_sulfur", "polished_sulfur", "sulfur_bricks", "polished_cinnabar", "cinnabar_bricks", "sulfur_spike", "red_shrub", "shelf_mushroom", "creaking_heart", "stick", "coal", "charcoal", "raw_iron", "raw_gold", "raw_copper", "iron_ingot", "gold_ingot", "copper_ingot", "diamond", "emerald", "redstone", "lapis_lazuli", "flint", "clay_ball", "brick", "glowstone_dust", "book", "paper", "string", "feather", "leather", "gunpowder", "bone", "bone_meal", "slime_ball", "wheat", "wheat_seeds", "arrow", "apple", "bread", "melon_slice", "porkchop", "cooked_porkchop", "beef", "cooked_beef", "chicken", "cooked_chicken", "mutton", "cooked_mutton", "rotten_flesh", "mushroom_stew", "shelf_mushroom_stew", "bucket", "water_bucket", "lava_bucket", "flint_and_steel", "shears", "bow", "wooden_pickaxe", "wooden_axe", "wooden_shovel", "wooden_hoe", "wooden_sword", "stone_pickaxe", "stone_axe", "stone_shovel", "stone_hoe", "stone_sword", "iron_pickaxe", "iron_axe", "iron_shovel", "iron_hoe", "iron_sword", "golden_pickaxe", "golden_axe", "golden_shovel", "golden_hoe", "golden_sword", "diamond_pickaxe", "diamond_axe", "diamond_shovel", "diamond_hoe", "diamond_sword", "pig_spawn_egg", "cow_spawn_egg", "sheep_spawn_egg", "chicken_spawn_egg", "fox_spawn_egg", "zombie_spawn_egg", "skeleton_spawn_egg", "creeper_spawn_egg", "spider_spawn_egg", "sulfur_cube_spawn_egg", "creaking_spawn_egg", "leather_helmet", "chainmail_helmet", "iron_helmet", "golden_helmet", "diamond_helmet", "netherite_helmet", "leather_chestplate", "chainmail_chestplate", "iron_chestplate", "golden_chestplate", "diamond_chestplate", "netherite_chestplate", "leather_leggings", "chainmail_leggings", "iron_leggings", "golden_leggings", "diamond_leggings", "netherite_leggings", "leather_boots", "chainmail_boots", "iron_boots", "golden_boots", "diamond_boots", "netherite_boots", "brewing_stand", "cauldron", "enchanting_table", "anvil", "chipped_anvil", "damaged_anvil", "grindstone", "end_stone", "end_stone_bricks", "purpur_block", "purpur_pillar", "cracked_stone_bricks", "end_rod", "dragon_egg", "end_portal_frame", "chorus_plant", "chorus_flower", "grass_path", "composter", "lectern", "smithing_table", "barrel", "stonecutter", "cartography_table", "fletching_table", "loom", "smoker", "blast_furnace", "bell", "monster_spawner", "netherrack", "soul_sand", "soul_soil", "basalt", "polished_basalt", "smooth_basalt", "blackstone", "polished_blackstone", "polished_blackstone_bricks", "gilded_blackstone", "nether_bricks", "red_nether_bricks", "nether_brick_slab", "nether_brick_stairs", "nether_brick_fence", "nether_quartz_ore", "nether_gold_ore", "ancient_debris", "crying_obsidian", "netherite_block", "crimson_stem", "warped_stem", "stripped_crimson_stem", "stripped_warped_stem", "crimson_planks", "warped_planks", "crimson_nylium", "warped_nylium", "nether_wart_block", "warped_wart_block", "shroomlight", "quartz_block", "chiseled_quartz_block", "quartz_pillar", "quartz_bricks", "quartz_slab", "quartz_stairs", "bone_block", "crimson_fungus", "warped_fungus", "crimson_roots", "warped_roots", "nether_sprouts", "weeping_vines", "twisting_vines", "nether_wart", "oak_fence", "birch_fence", "spruce_fence", "cherry_fence", "pale_oak_fence", "poplar_fence", "cobblestone_wall", "mossy_cobblestone_wall", "cobbled_deepslate_wall", "andesite_wall", "diorite_wall", "granite_wall", "glass_pane", "iron_bars", "white_stained_glass", "white_stained_glass_pane", "orange_stained_glass", "orange_stained_glass_pane", "magenta_stained_glass", "magenta_stained_glass_pane", "light_blue_stained_glass", "light_blue_stained_glass_pane", "yellow_stained_glass", "yellow_stained_glass_pane", "lime_stained_glass", "lime_stained_glass_pane", "pink_stained_glass", "pink_stained_glass_pane", "gray_stained_glass", "gray_stained_glass_pane", "light_gray_stained_glass", "light_gray_stained_glass_pane", "cyan_stained_glass", "cyan_stained_glass_pane", "purple_stained_glass", "purple_stained_glass_pane", "blue_stained_glass", "blue_stained_glass_pane", "brown_stained_glass", "brown_stained_glass_pane", "green_stained_glass", "green_stained_glass_pane", "red_stained_glass", "red_stained_glass_pane", "black_stained_glass", "black_stained_glass_pane", "white_concrete", "white_concrete_powder", "white_terracotta", "white_carpet", "orange_concrete", "orange_concrete_powder", "orange_terracotta", "orange_carpet", "magenta_concrete", "magenta_concrete_powder", "magenta_terracotta", "magenta_carpet", "light_blue_concrete", "light_blue_concrete_powder", "light_blue_terracotta", "light_blue_carpet", "yellow_concrete", "yellow_concrete_powder", "yellow_terracotta", "yellow_carpet", "lime_concrete", "lime_concrete_powder", "lime_terracotta", "lime_carpet", "pink_concrete", "pink_concrete_powder", "pink_terracotta", "pink_carpet", "gray_concrete", "gray_concrete_powder", "gray_terracotta", "gray_carpet", "light_gray_concrete", "light_gray_concrete_powder", "light_gray_terracotta", "light_gray_carpet", "cyan_concrete", "cyan_concrete_powder", "cyan_terracotta", "cyan_carpet", "purple_concrete", "purple_concrete_powder", "purple_terracotta", "purple_carpet", "blue_concrete", "blue_concrete_powder", "blue_terracotta", "blue_carpet", "brown_concrete", "brown_concrete_powder", "brown_terracotta", "brown_carpet", "green_concrete", "green_concrete_powder", "green_terracotta", "green_carpet", "red_concrete", "red_concrete_powder", "red_terracotta", "red_carpet", "black_concrete", "black_concrete_powder", "black_terracotta", "black_carpet", "ladder", "vine", "snow", "lantern", "chain", "sponge", "wet_sponge", "prismarine", "prismarine_bricks", "dark_prismarine", "sea_lantern", "andesite", "polished_andesite", "diorite", "polished_diorite", "granite", "polished_granite", "tuff", "calcite", "andesite_slab", "andesite_stairs", "polished_andesite_slab", "polished_andesite_stairs", "diorite_slab", "diorite_stairs", "polished_diorite_slab", "polished_diorite_stairs", "granite_slab", "granite_stairs", "polished_granite_slab", "polished_granite_stairs", "amethyst_block", "budding_amethyst", "small_amethyst_bud", "medium_amethyst_bud", "large_amethyst_bud", "amethyst_cluster", "tinted_glass", "exposed_copper", "weathered_copper", "oxidized_copper", "cut_copper", "exposed_cut_copper", "weathered_cut_copper", "oxidized_cut_copper", "cake", "rail", "powered_rail", "redstone_torch", "lever", "redstone_lamp", "repeater", "comparator", "observer", "note_block", "daylight_detector", "stone_button", "oak_button", "birch_button", "spruce_button", "cherry_button", "pale_oak_button", "poplar_button", "stone_pressure_plate", "oak_pressure_plate", "birch_pressure_plate", "spruce_pressure_plate", "cherry_pressure_plate", "pale_oak_pressure_plate", "poplar_pressure_plate", "light_weighted_pressure_plate", "heavy_weighted_pressure_plate", "piston", "sticky_piston", "dispenser", "dropper", "hopper", "oak_trapdoor", "oak_fence_gate", "birch_trapdoor", "birch_fence_gate", "spruce_trapdoor", "spruce_fence_gate", "cherry_trapdoor", "cherry_fence_gate", "pale_oak_trapdoor", "pale_oak_fence_gate", "poplar_trapdoor", "poplar_fence_gate", "iron_trapdoor", "glass_bottle", "water_bottle", "splash_water_bottle", "lingering_water_bottle", "potion_awkward", "splash_potion_awkward", "lingering_potion_awkward", "potion_mundane", "splash_potion_mundane", "lingering_potion_mundane", "potion_thick", "splash_potion_thick", "lingering_potion_thick", "potion_swiftness", "splash_potion_swiftness", "lingering_potion_swiftness", "potion_swiftness_long", "splash_potion_swiftness_long", "lingering_potion_swiftness_long", "potion_swiftness_strong", "splash_potion_swiftness_strong", "lingering_potion_swiftness_strong", "potion_slowness", "splash_potion_slowness", "lingering_potion_slowness", "potion_slowness_long", "splash_potion_slowness_long", "lingering_potion_slowness_long", "potion_slowness_strong", "splash_potion_slowness_strong", "lingering_potion_slowness_strong", "potion_leaping", "splash_potion_leaping", "lingering_potion_leaping", "potion_leaping_long", "splash_potion_leaping_long", "lingering_potion_leaping_long", "potion_leaping_strong", "splash_potion_leaping_strong", "lingering_potion_leaping_strong", "potion_fire_resistance", "splash_potion_fire_resistance", "lingering_potion_fire_resistance", "potion_fire_resistance_long", "splash_potion_fire_resistance_long", "lingering_potion_fire_resistance_long", "potion_healing", "splash_potion_healing", "lingering_potion_healing", "potion_healing_strong", "splash_potion_healing_strong", "lingering_potion_healing_strong", "potion_harming", "splash_potion_harming", "lingering_potion_harming", "potion_harming_strong", "splash_potion_harming_strong", "lingering_potion_harming_strong", "potion_poison", "splash_potion_poison", "lingering_potion_poison", "potion_poison_long", "splash_potion_poison_long", "lingering_potion_poison_long", "potion_poison_strong", "splash_potion_poison_strong", "lingering_potion_poison_strong", "potion_regeneration", "splash_potion_regeneration", "lingering_potion_regeneration", "potion_regeneration_long", "splash_potion_regeneration_long", "lingering_potion_regeneration_long", "potion_regeneration_strong", "splash_potion_regeneration_strong", "lingering_potion_regeneration_strong", "potion_strength", "splash_potion_strength", "lingering_potion_strength", "potion_strength_long", "splash_potion_strength_long", "lingering_potion_strength_long", "potion_strength_strong", "splash_potion_strength_strong", "lingering_potion_strength_strong", "potion_weakness", "splash_potion_weakness", "lingering_potion_weakness", "potion_weakness_long", "splash_potion_weakness_long", "lingering_potion_weakness_long", "potion_night_vision", "splash_potion_night_vision", "lingering_potion_night_vision", "potion_night_vision_long", "splash_potion_night_vision_long", "lingering_potion_night_vision_long", "potion_invisibility", "splash_potion_invisibility", "lingering_potion_invisibility", "potion_invisibility_long", "splash_potion_invisibility_long", "lingering_potion_invisibility_long", "potion_water_breathing", "splash_potion_water_breathing", "lingering_potion_water_breathing", "potion_water_breathing_long", "splash_potion_water_breathing_long", "lingering_potion_water_breathing_long", "potion_slow_falling", "splash_potion_slow_falling", "lingering_potion_slow_falling", "potion_slow_falling_long", "splash_potion_slow_falling_long", "lingering_potion_slow_falling_long", "experience_bottle", "golden_apple", "enchanted_golden_apple", "milk_bucket", "spider_eye", "fermented_spider_eye", "glistering_melon_slice", "golden_carrot", "rabbit_foot", "sugar", "enchanted_book", "eye_of_ender", "ender_pearl", "chorus_fruit", "popped_chorus_fruit", "end_crystal", "enderman_spawn_egg", "endermite_spawn_egg", "netherite_sword", "netherite_pickaxe", "netherite_axe", "netherite_shovel", "netherite_hoe", "villager_spawn_egg", "iron_golem_spawn_egg", "nether_brick", "quartz", "gold_nugget", "netherite_scrap", "netherite_ingot", "blaze_rod", "blaze_powder", "ghast_tear", "magma_cream", "fire_charge", "zombified_piglin_spawn_egg", "piglin_spawn_egg", "ghast_spawn_egg", "blaze_spawn_egg", "magma_cube_spawn_egg", "wither_skeleton_spawn_egg", "white_dye", "orange_dye", "magenta_dye", "light_blue_dye", "yellow_dye", "lime_dye", "pink_dye", "gray_dye", "light_gray_dye", "cyan_dye", "purple_dye", "blue_dye", "brown_dye", "green_dye", "red_dye", "black_dye", "ink_sac", "cocoa_beans", "snowball", "iron_nugget", "amethyst_shard", "prismarine_shard", "prismarine_crystals", "carrot", "potato", "baked_potato", "poisonous_potato", "beetroot", "beetroot_seeds", "beetroot_soup", "pumpkin_seeds", "melon_seeds", "sweet_berries", "cookie", "pumpkin_pie", "bowl", "fishing_rod", "cod", "cooked_cod", "salmon", "cooked_salmon", "tropical_fish", "pufferfish", "oak_boat", "birch_boat", "spruce_boat", "cherry_boat", "minecart", "oak_door", "birch_door", "spruce_door", "cherry_door", "pale_oak_door", "poplar_door", "iron_door"]);
const sxIngredients = /* @__PURE__ */ new Set(["#planks", "#log", "#wool", "#coals", "#stone_mat"]);
function sxModID(s) {
  return typeof s === "string" && /^[a-zA-Z0-9]{1,16}$/.test(s);
}
function sxModTitle(s) {
  return typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").slice(0, 70).trim() : "";
}
function sxCleanRecipe(r) {
  var _a;
  if (!r || !sxKnownItem.has(r.out) || !Number.isInteger(r.n) || r.n < 1 || r.n > 64) return;
  const valid = (i) => sxKnownItem.has(i) || sxIngredients.has(i);
  const { type, out, n } = r;
  if (["smelt", "smoker", "blast_furnace"].includes(type) && sxKnownItem.has(r.input) && n === 1) return { type, out, n, input: r.input };
  if (type === "shapeless" && Array.isArray(r.ings) && r.ings.length > 0 && r.ings.length <= 9 && r.ings.every(valid)) return { type, out, n, ings: r.ings.slice() };
  if (type !== "shaped" || !Array.isArray(r.pattern) || !r.pattern.length || r.pattern.length > 3) return;
  const pattern = r.pattern.slice(), key = {};
  if (!pattern.every((s) => typeof s === "string" && s.length === pattern[0].length && /^[A-I ]{1,3}$/.test(s))) return;
  for (const c of pattern.join("")) {
    if (c === " ") continue;
    const ing = (_a = r.key) == null ? void 0 : _a[c];
    if (!valid(ing)) return;
    key[c] = ing;
  }
  if (Object.keys(key).length) return { type, out, n, pattern, key };
}
function sxCleanPack(p) {
  if (!p || !sxModID(p.id) || !sxModID(p.version) || !sxModTitle(p.title) || !Array.isArray(p.recipes) || p.recipes.length > 256 || sxWCById.has(p.id)) return;
  const recipes = p.recipes.map(sxCleanRecipe).filter(Boolean);
  if (recipes.length) return { id: p.id, title: sxModTitle(p.title), version: p.version, recipes };
}
function sxSanitizePacks(packs) {
  const out = [], seen = /* @__PURE__ */ new Set();
  let n = 0;
  if (Array.isArray(packs)) for (const raw of packs.slice(0, 24)) {
    const p = sxCleanPack(raw);
    if (!p || seen.has(p.id) || n + p.recipes.length > 1024) continue;
    n += p.recipes.length;
    out.push(p);
    seen.add(p.id);
  }
  return out;
}
;
"use strict";
const sxFeatures = /* @__PURE__ */ new Set(), sxExtraHeat = { smoker: /* @__PURE__ */ new Map(), blast_furnace: /* @__PURE__ */ new Map() };
let sxChosen = [], sxRecipePacks = [], sxModRecipes = [], sxZoomHeld = false, sxHint, sxNutrition, sxLastHint = "", sxNextInfo = 0;
function sxConfigureMods(g, profile) {
  const ids = new Set(Array.isArray(profile == null ? void 0 : profile.ids) ? profile.ids : []);
  sxChosen = sxWCProjects.filter((x) => ids.has(x.id));
  for (const x of sxChosen) sxFeatures.add(x.feature);
  sxRecipePacks = sxSanitizePacks(profile == null ? void 0 : profile.packs);
  const map = sxFeatures.has("map") || sxFeatures.has("journey");
  Object.assign(g.settings, { minimap: map, minimapSize: sxSmall ? "small" : "medium", minimapMobs: true, minimapZoom: 1.75, minimapRotate: false });
  if (sxFeatures.has("distance")) g.settings.renderDist += sxSmall ? 1 : 2;
  if (sxFeatures.has("sunlit")) sxStyle = "sunlit";
}
function sxInstallRecipes() {
  const seen = /* @__PURE__ */ new Set(), batch = [];
  for (const p of sxRecipePacks) {
    p.installed = 0;
    for (const r of p.recipes) {
      const all = r.input ? [r.input] : r.ings || Object.values(r.key);
      if (!ITEMS[r.out] || r.n > ITEMS[r.out].stack || all.some((n) => !sxIngredients.has(n) && !ITEMS[n])) continue;
      const key = r.input ? r.type + r.input : r.ings ? "mix|" + r.ings.slice().sort().join("|") : r.pattern.map((row) => [...row].map((c) => r.key[c] || "-").join("|")).join("/");
      if (seen.has(key)) continue;
      seen.add(key);
      if (r.type === "smelt") SMELT[r.input] = r.out;
      else if (r.input) sxExtraHeat[r.type].set(r.input, r.out);
      else batch.push(r);
      r.source = p.title;
      p.installed++;
      sxModRecipes.push(r);
    }
  }
  if (batch.length) RECIPES.unshift(...batch);
}
function sxModText(parent2, tag, value, cls = "") {
  const e = document.createElement(tag);
  e.className = cls;
  e.textContent = value;
  parent2.append(e);
  return e;
}
function sxModControls(g) {
  const overlay = document.body;
  if (sxFeatures.has("inspect")) {
    sxHint = sxModText(overlay, "div", "", "sxInspect");
    sxHint.hidden = true;
  }
  if (sxFeatures.has("food")) {
    sxNutrition = sxModText(overlay, "div", "", "sxNutrition");
    sxNutrition.hidden = true;
  }
  if (sxFeatures.has("map") || sxFeatures.has("journey")) {
    sxModText(sxGet("minimapwrap"), "small", "", "sxWhere").id = "sxWhere";
    sxGet("minimapwrap").classList.add("sxMap");
    if (sxFeatures.has("journey")) {
      const map = sxGet("minimap");
      map.title = "Open map";
      map.setAttribute("role", "button");
      map.setAttribute("aria-label", "Open map");
      map.style.pointerEvents = "auto";
      map.style.cursor = "pointer";
      map.onclick = () => {
        if (g.state === "playing") openBigMap(g);
      };
    }
  }
  if (sxFeatures.has("zoom") && sxTouch) {
    const button = sxButton("Zoom", () => {
    });
    button.id = "sxMagnify";
    sxGet("sxHud").append(button);
    sxHold("sxMagnify", () => sxZoomHeld = true, null, () => sxZoomHeld = false);
  }
}
function sxZoomFactor(g) {
  return g.state === "playing" && sxFeatures.has("zoom") && (sxZoomHeld || g.input.keys.has("KeyC")) ? 0.27 : 1;
}
let sxNextScale = 0, sxScaleFactor = 1;
function sxBudget(g, now) {
  if (now < sxNextScale || g.state !== "playing" || !g.fps) return;
  sxNextScale = now + 2e3;
  const next = g.fps < 34 ? Math.max(0.7, sxScaleFactor - 0.1) : g.fps > 53 ? Math.min(1, sxScaleFactor + 0.05) : sxScaleFactor;
  if (next !== sxScaleFactor) {
    sxScaleFactor = next;
    sxResize(g);
  }
}
function sxModFrame(g, now) {
  var _a, _b, _c, _d, _e;
  if (sxFeatures.has("adaptive")) sxBudget(g, now);
  if (!sxFeatures.size) return;
  const p = g.player, held = p.holding(), light = g.uni.sxHand;
  if (sxFeatures.has("lights")) {
    const block = (_a = ITEMS[held]) == null ? void 0 : _a.block;
    const strength = ((_b = BLOCKS[block]) == null ? void 0 : _b.emit) || (held === "lava_bucket" ? 15 : 0);
    light.value = Math.min(1, strength / 14);
  }
  if (now < sxNextInfo) return;
  sxNextInfo = now + 95;
  const playing = g.state === "playing", pos = p.pos;
  const coords = sxGet("sxWhere");
  if (coords) {
    const s = Math.floor(pos.x) + "  " + dispY(g.world, Math.floor(pos.y)) + "  " + Math.floor(pos.z);
    if (s !== coords.textContent) coords.textContent = s;
  }
  if (sxHint) {
    const t = playing ? p.target() : {}, b = t.block && BLOCKS[t.block.id], m = t.mob;
    const header = (b == null ? void 0 : b.zh) || ((_c = m == null ? void 0 : m.def) == null ? void 0 : _c.zh) || "";
    const info = b ? [b.tool ? b.tool[0].toUpperCase() + b.tool.slice(1) : "Hand", b.hard < 0 ? "Unbreakable" : null, "Y " + dispY(g.world, t.block.y)].filter(Boolean).join(" · ") : m ? Math.ceil(m.health) + " / " + m.def.hp + " HP" : "";
    const id = header + info;
    if (id !== sxLastHint) {
      sxHint.replaceChildren();
      sxLastHint = id;
      if (header) {
        if (b && ITEMS[b.name]) {
          const img = document.createElement("img");
          img.alt = "";
          img.src = iconURL(b.name);
          sxHint.append(img);
        }
        const div = sxModText(sxHint, "div", "");
        sxModText(div, "strong", header);
        sxModText(div, "small", info);
      }
    }
    sxHint.hidden = !header || ((_d = sxGet("bossbar")) == null ? void 0 : _d.style.display) === "block";
  }
  if (sxNutrition) {
    sxNutrition.hidden = !playing || p.mode !== "survival";
    if (!sxNutrition.hidden) {
      const gain = (_e = ITEMS[held]) == null ? void 0 : _e.food;
      const toNum = (x) => Number(x.toFixed(1));
      const hint = "Sat " + toNum(p.sat) + " / 20" + (gain ? "   ·   +" + gain[0] + " food   +" + toNum(gain[1]) + " sat" : "");
      if (hint !== sxNutrition.textContent) sxNutrition.textContent = hint;
      const food = sxGet("food");
      if (food) {
        const sat = Math.ceil(p.sat / 2), start = Math.ceil(p.food / 2), max = Math.min(10, Math.ceil((p.food + ((gain == null ? void 0 : gain[0]) || 0)) / 2));
        const key = [sat, start, max].join();
        if (food.dataset.sx !== key || !food.querySelector(".sxFed")) {
          for (let i = 0; i < food.children.length; i++) {
            food.children[i].classList.toggle("sxFed", i < sat);
            food.children[i].classList.toggle("sxGain", i >= start && i < max);
          }
          food.dataset.sx = key;
        }
      }
    }
  }
  if (sxFeatures.has("culling")) sxCullMobs(g);
}
function sxBlocked(w, from, x, y, z) {
  const dx = x - from.x, dy = y - from.y, dz = z - from.z;
  const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) * 1.6);
  for (let i = 2; i < steps - 1; i++) {
    const t = i / steps;
    const def = BLOCKS[w.getBlock(Math.floor(from.x + dx * t), Math.floor(from.y + dy * t), Math.floor(from.z + dz * t))];
    if ((def == null ? void 0 : def.opaque) && def.shape === "cube") return true;
  }
  return false;
}
function sxCullMobs(g) {
  const eye = g.camera.position;
  for (const m of g.mobs) {
    if (!m.mesh || m.dead || !m.mesh.visible && !m.sxOccluded) continue;
    const { x, y, z } = m.pos, d = eye.distanceToSquared(m.pos);
    let hide = false;
    if (d > 144 && m.h <= 3 && m.w <= 1.2) {
      const dx = m.w * Math.sign(z - eye.z), dz = -m.w * Math.sign(x - eye.x);
      hide = sxBlocked(g.world, eye, x, y + m.h * 0.5, z) && [0.08, 0.96].every((h) => sxBlocked(g.world, eye, x + dx, y + m.h * h, z + dz) && sxBlocked(g.world, eye, x - dx, y + m.h * h, z - dz));
    }
    m.mesh.visible = !hide;
    m.sxOccluded = hide;
  }
}
function sxCullTerrain(g) {
  var _a, _b;
  const cam = g.camera;
  cam.updateMatrixWorld();
  const frustum = (_a = g.sxFrustum) != null ? _a : g.sxFrustum = new THREE.Frustum(), pv = (_b = g.sxPV) != null ? _b : g.sxPV = new THREE.Matrix4();
  frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const ch of g.world.chunks.values()) {
    if (!ch.meshes) continue;
    for (const mesh of ch.meshes) {
      if (!mesh.sxBounds) {
        mesh.geometry.computeBoundingBox();
        mesh.sxBounds = mesh.geometry.boundingBox.clone().translate(mesh.position);
      }
      if (frustum.intersectsBox(mesh.sxBounds)) mesh.layers.enable(0);
      else mesh.layers.disable(0);
    }
  }
}
function sxModPause(box) {
  if (!sxChosen.length && !sxRecipePacks.length) return;
  const count = sxChosen.length + sxRecipePacks.length;
  const controls = sxModText(box, "div", "", "sxModsControls");
  controls.append(sxButton("Mods (" + count + ")", () => sxBrowseMods(box, false)));
  if (sxFeatures.has("cookbook") || sxModRecipes.length) controls.append(sxButton("Recipes", () => sxBrowseMods(box, true)));
}
function sxBrowseMods(box, recipes) {
  const pane = sxModText(box.parentElement, "div", "", "sxBook");
  box.hidden = true;
  const top = sxModText(pane, "div", "", "sxBookTop");
  sxModText(top, "strong", recipes ? "Recipe book" : "WebCraft mods");
  const close = () => {
    pane.remove();
    box.hidden = false;
    removeEventListener("keydown", back, true);
  };
  const back = (e) => {
    if (e.code === "Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    }
  };
  addEventListener("keydown", back, true);
  top.append(sxButton("Back", close));
  if (!recipes) {
    sxModText(pane, "small", "Save & return to change your selection.");
    for (const { title, detail } of sxChosen) {
      const line = sxModText(pane, "div", "", "sxModInfo");
      sxModText(line, "b", title + " · WebCraft");
      sxModText(line, "small", detail);
    }
    for (const p of sxRecipePacks) {
      const line = sxModText(pane, "div", "", "sxModInfo");
      sxModText(line, "b", p.title);
      sxModText(line, "small", p.installed + " of " + p.recipes.length + " recipes active. First import wins when recipes conflict.");
    }
    return;
  }
  const search = sxModText(pane, "input", "");
  search.type = "search";
  search.placeholder = "Search items, ingredients or project";
  search.setAttribute("aria-label", "Search recipes");
  const list = sxModText(pane, "div", "", "sxRecipeList");
  const all = [...sxModRecipes];
  if (sxFeatures.has("cookbook")) {
    all.push(...RECIPES.filter((r) => !r.source));
    for (const [input, out] of Object.entries(SMELT)) if (!sxModRecipes.some((r) => r.type === "smelt" && r.input === input)) all.push({ type: "smelt", out, input, n: 1 });
  }
  const pretty = (s) => {
    var _a;
    return ((_a = ITEMS[s]) == null ? void 0 : _a.zh) || String(s).split("_").join(" ");
  };
  const ingredients = (r) => r.input ? [r.input] : r.ings || r.pattern.flatMap((row) => [...row].map((c) => r.key[c]).filter(Boolean));
  const filtered = all.filter((r) => ITEMS[r.out] && (r.ings || r.pattern || r.input));
  function render() {
    const q = search.value.toLowerCase().trim().split("_").join(" ");
    const hits = filtered.filter((r) => [r.source, pretty(r.out), ...ingredients(r).map(pretty)].join(" ").toLowerCase().includes(q));
    list.replaceChildren();
    let index = 0;
    if (!hits.length) sxModText(list, "small", "No matching recipes.");
    function more() {
      var _a;
      (_a = list.querySelector(".sxMore")) == null ? void 0 : _a.remove();
      for (const r of hits.slice(index, index + 24)) {
        const row = sxModText(list, "div", "", "sxRecipe");
        const icon = document.createElement("img");
        icon.src = iconURL(r.out);
        icon.alt = "";
        row.append(icon);
        const info = sxModText(row, "div", "");
        const method = { shapeless: "Any order", shaped: "Crafting", smelt: "Furnace", smoker: "Smoker", blast_furnace: "Blast furnace" }[r.type];
        sxModText(info, "b", (r.n > 1 ? r.n + " × " : "") + pretty(r.out));
        sxModText(info, "small", method + (r.source ? " · " + r.source : ""));
        const ings = ingredients(r);
        const need = [...new Set(ings)].map((x) => {
          const n = ings.filter((i) => i === x).length;
          return (n > 1 ? n + " × " : "") + pretty(x);
        });
        sxModText(info, "span", need.join(" + "));
        if (r.pattern) {
          const grid = sxModText(row, "div", "", "sxRGrid");
          grid.style.gridTemplateColumns = "repeat(" + r.pattern[0].length + ",1fr)";
          for (const c of r.pattern.join("")) {
            const cell = sxModText(grid, "span", "");
            if (c === " ") continue;
            const name = r.key[c], alias = { "#log": "oak_log", "#planks": "oak_planks", "#stone_mat": "cobblestone", "#wool": "white_wool", "#coals": "coal" }[name] || name;
            cell.title = pretty(name);
            if (ITEMS[alias]) {
              const img = document.createElement("img");
              img.src = iconURL(alias);
              img.alt = cell.title;
              cell.append(img);
            } else cell.textContent = c;
          }
        }
      }
      index += 24;
      if (index < hits.length) {
        const b = sxButton("More recipes", more);
        b.className = "sxMore";
        list.append(b);
      }
    }
    more();
  }
  search.oninput = render;
  render();
}
;
"use strict";
const VWG = { ok: false }, WORLD_VER = 2;
let sxJob, sxPort, sxPlaying = false;
let sxTouch = navigator.maxTouchPoints > 0 || matchMedia("(pointer:coarse)").matches;
const sxSmall = sxTouch || innerWidth < 900 || navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
class SoundSystem {
  init() {
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {
      });
    } catch (e) {
    }
  }
  setVolume(v) {
    this.vol = v;
  }
  material() {
    return "stone";
  }
  loop() {
  }
  rainTick() {
  }
  tone(f, d = 0.08, v = 0.09) {
    if (!this.ctx || !this.vol) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = "triangle";
    o.frequency.value = Math.max(40, Math.min(f, 1400));
    o.frequency.exponentialRampToValueAtTime(55, t + 0.08);
    g.gain.value = this.vol * Math.min(v, 0.2);
    g.gain.exponentialRampToValueAtTime(1e-4, t + 0.09);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(t + 0.1);
  }
  play(id) {
    this.tone(id === "hurt" ? 119 : 228);
  }
  sfx(n) {
    if (/^step|^dig|^place/.test(n)) return false;
    this.play(n);
    return true;
  }
  digSound() {
    this.tone(149);
  }
  placeSound() {
    this.tone(295);
  }
  stepSound() {
    this.tone(96, 0.05, 0.035);
  }
  noiseHit() {
    this.tone(112);
  }
}
const SaveDB = {
  pending: /* @__PURE__ */ new Map(),
  saved: /* @__PURE__ */ new Map(),
  seq: 0,
  waiting: /* @__PURE__ */ new Map(),
  async getWorld() {
    return sxJob.meta;
  },
  async getChunks() {
    return new Map(sxJob.chunks.map((c) => [c.k, { b: c.b, m: c.m, bi: c.bi }]));
  },
  async putChunks(id, rows) {
    for (const c of rows) this.pending.set(c.k, c);
  },
  async commit() {
    if (!this.nextMeta) return;
    const seq = ++this.seq, changes = Array.from(this.pending.values()), meta = this.nextMeta;
    this.nextMeta = null;
    const ok = await new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.waiting.delete(seq);
        resolve(false);
      }, 15e3);
      this.waiting.set(seq, (value) => {
        clearTimeout(timer);
        resolve(value);
      });
      sxPort.postMessage({ type: "store", seq, meta, chunks: changes });
    });
    this.failed = !ok;
    if (ok) {
      for (const c of changes) if (this.pending.get(c.k) === c) this.pending.delete(c.k);
    } else sxStatus("Unable to save. Check free space and retry.");
  }
};
function sxFill(p) {
  const names = [null, "grass_block", "stone", "oak_planks", "glass", "bricks", "oak_log", "torch", "cobblestone"];
  names.forEach((id, i) => {
    if (ITEMS[id]) p.inventory.slots[i] = { id, n: 64 };
  });
}
async function sxEnter(g) {
  const human = (s) => s.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  for (const dict of [ITEMS, BLOCKS, BIOMES, MOB_DEFS, DIM_INFO]) {
    for (const [k, item] of Object.entries(dict)) if (item && item.zh) item.zh = human(item.name || k);
  }
  for (const tab of CREATIVE_TABS) tab.zh = human(tab.id);
  if (sxJob.resume) await g.loadWorld(sxJob.id);
  else await g.createWorld(sxJob.name, sxJob.seed, sxJob.mode, null, { cheats: false });
  delete sxJob.meta;
  delete sxJob.chunks;
}
function sxSurface(name) {
  const out = new Uint8ClampedArray(TS * TS * 4);
  let state = 2166136261;
  for (const c of name) state = Math.imul(state ^ c.charCodeAt(0), 16777619) >>> 0;
  const r = () => (state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296;
  const palettes = [
    [/cherry|pink/, [198, 132, 142]],
    [/birch|sand|end_stone/, [207, 193, 142]],
    [/oak|wood|bamboo|plank|spruce|log|chest|shelf|door|fence/, [148, 104, 67]],
    [/leaf|leaves|grass|vine|moss|plant/, [82, 142, 63]],
    [/copper|terracotta|rust/, [177, 105, 73]],
    [/gold|honey|yellow/, [218, 167, 61]],
    [/ice|crystal|snow|white|quartz/, [215, 224, 225]],
    [/prismarine|teal|diamond|cyan/, [68, 159, 157]],
    [/obsidian|black|slate|charcoal/, [61, 56, 73]],
    [/stone|gravel|iron|metal|ore|rock|anvil/, [126, 126, 133]],
    [/nether|red|crimson/, [144, 55, 50]]
  ];
  const rgb = (palettes.find(([test]) => test.test(name)) || [null, [90 + r() * 65, 75 + r() * 65, 75 + r() * 60]])[1];
  const stone = /brick|tile|slab|stone/.test(name), wood = /wood|plank|log|door|shelf/.test(name);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const i = 4 * (y * TS + x);
    let v = 0.85 + r() * 0.28;
    if (stone && (y % 5 === 0 || (x + Math.floor(y / 5) * 4) % 8 === 0)) v *= 0.72;
    if (wood) v *= y % 4 === 0 ? 0.68 : 1 + 0.09 * Math.sin(x * 0.48 + y * 17);
    if (x === 0 || y === 0) v *= 1.08;
    for (let n = 0; n < 3; n++) out[i + n] = rgb[n] * v;
    out[i + 3] = 255;
  }
  return out;
}
;
"use strict";
function mulberry32(a) {
  return function() {
    a |= 0;
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash3(seed, x, y, z) {
  let h = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  h = Math.imul(h ^ h >>> 13, 1274126177);
  h ^= h >>> 16;
  return h >>> 0;
}
function rand3(seed, x, y, z) {
  return hash3(seed, x, y, z) / 4294967296;
}
function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
class Noise {
  constructor(seed) {
    const rnd2 = mulberry32(seed);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rnd2() * (i + 1));
      const t = p[i];
      p[i] = p[j];
      p[j] = t;
    }
    this.perm = new Uint8Array(512);
    this.permMod12 = new Uint8Array(512);
    for (let i = 0; i < 512; i++) {
      this.perm[i] = p[i & 255];
      this.permMod12[i] = this.perm[i] % 12;
    }
  }
  n2(xin, yin) {
    const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
    const perm = this.perm, pm = this.permMod12, g = GRAD3;
    let n0 = 0, n1 = 0, n2 = 0;
    const s = (xin + yin) * F2;
    const i = Math.floor(xin + s), j = Math.floor(yin + s);
    const t = (i + j) * G2;
    const x0 = xin - (i - t), y0 = yin - (j - t);
    let i1, j1;
    if (x0 > y0) {
      i1 = 1;
      j1 = 0;
    } else {
      i1 = 0;
      j1 = 1;
    }
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
    const ii = i & 255, jj = j & 255;
    let t0 = 0.5 - x0 * x0 - y0 * y0;
    if (t0 >= 0) {
      const gi = pm[ii + perm[jj]] * 3;
      t0 *= t0;
      n0 = t0 * t0 * (g[gi] * x0 + g[gi + 1] * y0);
    }
    let t1 = 0.5 - x1 * x1 - y1 * y1;
    if (t1 >= 0) {
      const gi = pm[ii + i1 + perm[jj + j1]] * 3;
      t1 *= t1;
      n1 = t1 * t1 * (g[gi] * x1 + g[gi + 1] * y1);
    }
    let t2 = 0.5 - x2 * x2 - y2 * y2;
    if (t2 >= 0) {
      const gi = pm[ii + 1 + perm[jj + 1]] * 3;
      t2 *= t2;
      n2 = t2 * t2 * (g[gi] * x2 + g[gi + 1] * y2);
    }
    return 70 * (n0 + n1 + n2);
  }
  n3(xin, yin, zin) {
    const F3 = 1 / 3, G3 = 1 / 6;
    const perm = this.perm, pm = this.permMod12, g = GRAD3;
    let n0 = 0, n1 = 0, n2 = 0, n3 = 0;
    const s = (xin + yin + zin) * F3;
    const i = Math.floor(xin + s), j = Math.floor(yin + s), k = Math.floor(zin + s);
    const t = (i + j + k) * G3;
    const x0 = xin - (i - t), y0 = yin - (j - t), z0 = zin - (k - t);
    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) {
      if (y0 >= z0) {
        i1 = 1;
        j1 = 0;
        k1 = 0;
        i2 = 1;
        j2 = 1;
        k2 = 0;
      } else if (x0 >= z0) {
        i1 = 1;
        j1 = 0;
        k1 = 0;
        i2 = 1;
        j2 = 0;
        k2 = 1;
      } else {
        i1 = 0;
        j1 = 0;
        k1 = 1;
        i2 = 1;
        j2 = 0;
        k2 = 1;
      }
    } else {
      if (y0 < z0) {
        i1 = 0;
        j1 = 0;
        k1 = 1;
        i2 = 0;
        j2 = 1;
        k2 = 1;
      } else if (x0 < z0) {
        i1 = 0;
        j1 = 1;
        k1 = 0;
        i2 = 0;
        j2 = 1;
        k2 = 1;
      } else {
        i1 = 0;
        j1 = 1;
        k1 = 0;
        i2 = 1;
        j2 = 1;
        k2 = 0;
      }
    }
    const x1 = x0 - i1 + G3, y1 = y0 - j1 + G3, z1 = z0 - k1 + G3;
    const x2 = x0 - i2 + 2 * G3, y2 = y0 - j2 + 2 * G3, z2 = z0 - k2 + 2 * G3;
    const x3 = x0 - 1 + 3 * G3, y3 = y0 - 1 + 3 * G3, z3 = z0 - 1 + 3 * G3;
    const ii = i & 255, jj = j & 255, kk = k & 255;
    let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
    if (t0 >= 0) {
      const gi = pm[ii + perm[jj + perm[kk]]] * 3;
      t0 *= t0;
      n0 = t0 * t0 * (g[gi] * x0 + g[gi + 1] * y0 + g[gi + 2] * z0);
    }
    let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
    if (t1 >= 0) {
      const gi = pm[ii + i1 + perm[jj + j1 + perm[kk + k1]]] * 3;
      t1 *= t1;
      n1 = t1 * t1 * (g[gi] * x1 + g[gi + 1] * y1 + g[gi + 2] * z1);
    }
    let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
    if (t2 >= 0) {
      const gi = pm[ii + i2 + perm[jj + j2 + perm[kk + k2]]] * 3;
      t2 *= t2;
      n2 = t2 * t2 * (g[gi] * x2 + g[gi + 1] * y2 + g[gi + 2] * z2);
    }
    let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
    if (t3 >= 0) {
      const gi = pm[ii + 1 + perm[jj + 1 + perm[kk + 1]]] * 3;
      t3 *= t3;
      n3 = t3 * t3 * (g[gi] * x3 + g[gi + 1] * y3 + g[gi + 2] * z3);
    }
    return 32 * (n0 + n1 + n2 + n3);
  }
  fbm2(x, y, oct) {
    let s = 0, a = 1, f = 1, n = 0;
    for (let i = 0; i < oct; i++) {
      s += this.n2(x * f, y * f) * a;
      n += a;
      a *= 0.5;
      f *= 2;
    }
    return s / n;
  }
}
const GRAD3 = new Float32Array([1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1]);
function fmtTime(ticks) {
  const h = Math.floor((ticks / 1e3 + 6) % 24), m = Math.floor(ticks % 1e3 / 1e3 * 60);
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}
;
"use strict";
const PACK_IMG = {};
let PACK_READY = false;
const PACK_MAP = {
  stone: "default_stone",
  cobblestone: "default_cobble",
  mossy_cobblestone: "default_mossycobble",
  dirt: "default_dirt",
  grass_top: "mcl_core_grass_block_top",
  grass_side: { layers: [{ src: "default_dirt" }, { src: "mcl_core_grass_block_side_overlay", tint: [0.6, 0.8, 0.36] }] },
  snow: "default_snow",
  grass_snow_side: "mcl_core_grass_side_snowed",
  sand: "default_sand",
  red_sand: "mcl_core_red_sand",
  gravel: "default_gravel",
  clay: "default_clay",
  sandstone_top: "mcl_core_sandstone_top",
  sandstone_side: "mcl_core_sandstone_normal",
  sandstone_bottom: "mcl_core_sandstone_bottom",
  bedrock: "mcl_core_bedrock",
  obsidian: "default_obsidian",
  deepslate: "mcl_deepslate",
  deepslate_top: "mcl_deepslate_top",
  cobbled_deepslate: "mcl_cobbled_deepslate",
  water: { src: "mcl_core_water_source_animation", tint: [0.42, 0.68, 1.45], alpha: 185, anim: 2 },
  lava: { src: "mcl_core_lava_source_animation", anim: 2 },
  ice: { src: "default_ice", alpha: 200 },
  packed_ice: "mcl_core_ice_packed",
  glass: "default_glass",
  magma: { src: "mcl_nether_magma", anim: 3 },
  oak_log: "default_tree",
  oak_log_top: "default_tree_top",
  oak_planks: "default_wood",
  birch_log: "mcl_core_log_birch",
  birch_log_top: "mcl_core_log_birch_top",
  birch_planks: "mcl_core_planks_birch",
  spruce_log: "mcl_core_log_spruce",
  spruce_log_top: "mcl_core_log_spruce_top",
  spruce_planks: "mcl_core_planks_spruce",
  cherry_log: "mcl_cherry_blossom_log",
  cherry_log_top: "mcl_cherry_blossom_log_top",
  cherry_planks: "mcl_cherry_blossom_planks",
  oak_leaves: "default_leaves",
  birch_leaves: { src: "default_leaves", tint: [0.5, 0.66, 0.34] },
  spruce_leaves: "mcl_core_leaves_spruce",
  cherry_leaves: "mcl_cherry_blossom_leaves",
  coal_ore: "mcl_core_coal_ore",
  iron_ore: "mcl_core_iron_ore",
  copper_ore: { layers: [{ src: "default_stone" }, { src: "mcl_copper_ore" }] },
  gold_ore: "mcl_core_gold_ore",
  redstone_ore: "mcl_core_redstone_ore",
  lapis_ore: "mcl_core_lapis_ore",
  diamond_ore: "mcl_core_diamond_ore",
  emerald_ore: "mcl_core_emerald_ore",
  deepslate_coal_ore: "mcl_deepslate_coal_ore",
  deepslate_iron_ore: "mcl_deepslate_iron_ore",
  deepslate_copper_ore: "mcl_deepslate_copper_ore",
  deepslate_gold_ore: "mcl_deepslate_gold_ore",
  deepslate_redstone_ore: "mcl_deepslate_redstone_ore",
  deepslate_lapis_ore: "mcl_deepslate_lapis_ore",
  deepslate_diamond_ore: "mcl_deepslate_diamond_ore",
  deepslate_emerald_ore: "mcl_deepslate_emerald_ore",
  iron_block: "default_steel_block",
  gold_block: "default_gold_block",
  diamond_block: "default_diamond_block",
  copper_block: "mcl_copper_block",
  emerald_block: "mcl_core_emerald_block",
  coal_block: "default_coal_block",
  redstone_block: "redstone_redstone_block",
  lapis_block: "mcl_core_lapis_block",
  crafting_table_top: "crafting_workbench_top",
  crafting_table_side: "crafting_workbench_side",
  crafting_table_front: "crafting_workbench_front",
  furnace_side: "default_furnace_side",
  furnace_top: "default_furnace_top",
  furnace_front: "default_furnace_front",
  furnace_front_lit: "default_furnace_front_active",
  chest_top: { layers: [{ fill: [60, 40, 18] }, { src: "mcl_chests_normal", crop: [14, 0, 14, 14], dst: [1, 1, 14, 14] }] },
  chest_front: { layers: [{ fill: [60, 40, 18] }, { src: "mcl_chests_normal", crop: [14, 14, 14, 5], dst: [1, 1, 14, 5] }, { src: "mcl_chests_normal", crop: [14, 33, 14, 10], dst: [1, 6, 14, 9] }, { src: "mcl_chests_normal", crop: [1, 1, 2, 4], dst: [7, 4, 2, 4] }] },
  chest_side: { layers: [{ fill: [60, 40, 18] }, { src: "mcl_chests_normal", crop: [0, 14, 14, 5], dst: [1, 1, 14, 5] }, { src: "mcl_chests_normal", crop: [0, 33, 14, 10], dst: [1, 6, 14, 9] }] },
  tnt_side: "default_tnt_side",
  tnt_top: "default_tnt_top",
  tnt_bottom: "default_tnt_bottom",
  bookshelf: "default_bookshelf",
  bricks: "default_brick",
  stone_bricks: "default_stone_brick",
  mossy_stone_bricks: "mcl_core_stonebrick_mossy",
  glowstone: "mcl_nether_glowstone",
  pumpkin_side: "farming_pumpkin_side",
  pumpkin_top: "farming_pumpkin_top",
  melon_side: "farming_melon_side",
  melon_top: "farming_melon_top",
  hay_side: "mcl_farming_hayblock_side",
  hay_top: "mcl_farming_hayblock_top",
  farmland: "mcl_farming_farmland_dry",
  terracotta: "hardened_clay",
  white_wool: "wool_white",
  orange_wool: "wool_orange",
  magenta_wool: "wool_magenta",
  yellow_wool: "wool_yellow",
  pink_wool: "wool_pink",
  gray_wool: "wool_dark_grey",
  light_gray_wool: "wool_grey",
  cyan_wool: "wool_cyan",
  purple_wool: "wool_violet",
  blue_wool: "wool_blue",
  brown_wool: "wool_brown",
  green_wool: "wool_dark_green",
  red_wool: "wool_red",
  black_wool: "wool_black",
  short_grass: "mcl_flowers_tallgrass",
  fern: "mcl_flowers_fern",
  dandelion: "flowers_dandelion_yellow",
  poppy: "mcl_flowers_poppy",
  cornflower: "mcl_flowers_cornflower",
  allium: "mcl_flowers_allium",
  orange_tulip: "flowers_tulip",
  oxeye_daisy: "mcl_flowers_oxeye_daisy",
  dead_bush: "default_dry_shrub",
  oak_sapling: "default_sapling",
  birch_sapling: "mcl_core_sapling_birch",
  spruce_sapling: "mcl_core_sapling_spruce",
  cherry_sapling: "mcl_cherry_blossom_sapling",
  red_mushroom: "farming_mushroom_red",
  brown_mushroom: "farming_mushroom_brown",
  sugar_cane: { src: "mcl_core_papyrus", tint: [0.6, 0.86, 0.42] },
  cactus_side: "mcl_core_cactus_side",
  cactus_top: "mcl_core_cactus_top",
  wheat_0: "mcl_farming_wheat_stage_1",
  wheat_1: "mcl_farming_wheat_stage_3",
  wheat_2: "mcl_farming_wheat_stage_5",
  wheat_3: "mcl_farming_wheat_stage_7",
  torch: "default_torch_on_floor"
};
for (let i = 0; i < 10; i++) PACK_MAP["destroy_" + i] = { src: "crack_anylength", frame: i };
PACK_MAP.mcl_core_crying_obsidian = { layers: [{ src: "default_obsidian" }, { src: "mcl_core_crying_obsidian" }] };
PACK_MAP.mcl_copper_ore = { layers: [{ src: "default_stone" }, { src: "mcl_copper_ore" }] };
const ICON_MAP = {
  stick: "default_stick",
  coal: "default_coal_lump",
  charcoal: "mcl_core_charcoal",
  raw_iron: "mcl_raw_ores_raw_iron",
  raw_gold: "mcl_raw_ores_raw_gold",
  raw_copper: "mcl_copper_raw",
  iron_ingot: "default_steel_ingot",
  gold_ingot: "default_gold_ingot",
  copper_ingot: "mcl_copper_ingot",
  diamond: "default_diamond",
  emerald: "mcl_core_emerald",
  redstone: "redstone_redstone_dust",
  lapis_lazuli: "mcl_core_lapis",
  flint: "default_flint",
  clay_ball: "default_clay_lump",
  brick: "default_clay_brick",
  glowstone_dust: "mcl_nether_glowstone_dust",
  book: "default_book",
  paper: "default_paper",
  string: "mcl_mobitems_string",
  feather: "mcl_mobitems_feather",
  leather: "mcl_mobitems_leather",
  gunpowder: "default_gunpowder",
  bone: "mcl_mobitems_bone",
  bone_meal: "mcl_dye_white",
  slime_ball: "mcl_mobitems_slimeball",
  wheat: "farming_wheat_harvested",
  wheat_seeds: "mcl_farming_wheat_seeds",
  arrow: "mcl_bows_arrow_inv",
  apple: "default_apple",
  bread: "farming_bread",
  melon_slice: "farming_melon",
  porkchop: "mcl_mobitems_porkchop_raw",
  cooked_porkchop: "mcl_mobitems_porkchop_cooked",
  beef: "mcl_mobitems_beef_raw",
  cooked_beef: "mcl_mobitems_beef_cooked",
  chicken: "mcl_mobitems_chicken_raw",
  cooked_chicken: "mcl_mobitems_chicken_cooked",
  mutton: "mcl_mobitems_mutton_raw",
  cooked_mutton: "mcl_mobitems_mutton_cooked",
  rotten_flesh: "mcl_mobitems_rotten_flesh",
  mushroom_stew: "farming_mushroom_stew",
  bucket: "mcl_buckets_bucket",
  water_bucket: "mcl_buckets_water_bucket",
  lava_bucket: "mcl_buckets_lava_bucket",
  flint_and_steel: "mcl_fire_flint_and_steel",
  shears: "default_tool_shears",
  bow: "mcl_bows_bow",
  red_bed: "mcl_beds_bed_red_inv",
  torch: "default_torch_on_floor",
  sugar_cane: "mcl_core_reeds"
};
{
  const t = { wooden: "wood", stone: "stone", iron: "steel", golden: "gold", diamond: "diamond" };
  const k = { pickaxe: "pick", axe: "axe", shovel: "shovel", sword: "sword" };
  for (const a in t) {
    for (const b in k) ICON_MAP[a + "_" + b] = "default_tool_" + t[a] + k[b];
    ICON_MAP[a + "_hoe"] = "farming_tool_" + t[a] + "hoe";
  }
  const eggs = { pig: "pig", cow: "cow", sheep: "sheep", chicken: "chicken", zombie: "zombie", skeleton: "skeleton", spider: "spider" };
  for (const m in eggs) ICON_MAP[m + "_spawn_egg"] = "mobs_mc_spawn_icon_" + eggs[m];
}
function hasPack() {
  return PACK_READY || !!window.PACK_TEX;
}
function vanillaHas(n) {
  return !!(PACK_IMG.sxblock_grass_top && PACK_IMG[n]);
}
async function loadPackImages(onProgress) {
  if (!hasPack()) return;
  sxInstallPack();
  const names = Object.keys(window.PACK_TEX);
  const cv = document.createElement("canvas"), ctx = cv.getContext("2d", { willReadFrequently: true });
  let done = 0;
  const decode = (n) => new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      cv.width = img.width;
      cv.height = img.height;
      ctx.clearRect(0, 0, img.width, img.height);
      ctx.drawImage(img, 0, 0);
      PACK_IMG[n] = { w: img.width, h: img.height, data: ctx.getImageData(0, 0, img.width, img.height).data };
      res();
    };
    img.onerror = () => res();
    img.src = window.PACK_TEX[n];
  });
  for (let i = 0; i < names.length; i += 64) {
    await Promise.all(names.slice(i, i + 64).map(decode));
    done += Math.min(64, names.length - i);
    if (onProgress) onProgress(done / names.length);
  }
  PACK_READY = true;
  sxUsePack();
}
function packFrame(name, frame) {
  const im = PACK_IMG[name];
  if (!im) return null;
  const out = new Uint8ClampedArray(TS * TS * 4);
  const fs = im.w, frames = Math.max(1, Math.floor(im.h / fs)), f = Math.min(frame || 0, frames - 1);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const sx = Math.floor(x * fs / TS), sy = f * fs + Math.floor(y * fs / TS);
    const si = (sy * im.w + sx) * 4, di = (y * TS + x) * 4;
    out[di] = im.data[si];
    out[di + 1] = im.data[si + 1];
    out[di + 2] = im.data[si + 2];
    out[di + 3] = im.data[si + 3];
  }
  return out;
}
function packFrameCount(name) {
  const im = PACK_IMG[name];
  return im ? Math.max(1, Math.floor(im.h / im.w)) : 0;
}
function tintPix(d, t, alpha) {
  for (let i = 0; i < d.length; i += 4) {
    if (t) {
      d[i] = Math.min(255, d[i] * t[0]);
      d[i + 1] = Math.min(255, d[i + 1] * t[1]);
      d[i + 2] = Math.min(255, d[i + 2] * t[2]);
    }
    if (alpha !== void 0 && d[i + 3] > 0) d[i + 3] = alpha;
  }
  return d;
}
function cropPix(name, crop, dst, tint, base) {
  const im = PACK_IMG[name];
  if (!im) return base;
  const [cx, cy, cw, ch] = crop || [0, 0, im.w, Math.min(im.w, im.h)];
  const [dx, dy, dw, dh] = dst || [0, 0, TS, TS];
  for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
    const sx = cx + Math.floor(x * cw / dw), sy = cy + Math.floor(y * ch / dh);
    const si = (sy * im.w + sx) * 4, di = ((dy + y) * TS + dx + x) * 4;
    const a = im.data[si + 3] / 255;
    if (a <= 0) continue;
    for (let k = 0; k < 3; k++) {
      const v = im.data[si + k] * (tint ? tint[k] : 1);
      base[di + k] = Math.min(255, base[di + k] * (1 - a) + v * a);
    }
    base[di + 3] = Math.max(base[di + 3], im.data[si + 3]);
  }
  return base;
}
function resolvePackSpec(spec) {
  if (!PACK_READY || !spec) return null;
  if (typeof spec === "string") spec = { src: spec };
  if (spec.layers) {
    const base = new Uint8ClampedArray(TS * TS * 4);
    for (const l of spec.layers) {
      if (l.fill) {
        for (let i = 0; i < base.length; i += 4) {
          base[i] = l.fill[0];
          base[i + 1] = l.fill[1];
          base[i + 2] = l.fill[2];
          base[i + 3] = 255;
        }
        continue;
      }
      if (!PACK_IMG[l.src]) return null;
      if (!l.crop && !l.dst) {
        const fr = packFrame(l.src, 0);
        const tmp = new Uint8ClampedArray(TS * TS * 4);
        tmp.set(fr);
        if (l.tint) tintPix(tmp, l.tint);
        for (let i = 0; i < tmp.length; i += 4) {
          const a = tmp[i + 3] / 255;
          if (!a) continue;
          for (let k = 0; k < 3; k++) base[i + k] = base[i + k] * (1 - a) + tmp[i + k] * a;
          base[i + 3] = Math.max(base[i + 3], tmp[i + 3]);
        }
      } else cropPix(l.src, l.crop, l.dst, l.tint, base);
    }
    return { frames: [base] };
  }
  if (!PACK_IMG[spec.src]) return null;
  const n = spec.anim ? packFrameCount(spec.src) : 1;
  const frames = [];
  for (let i = 0; i < n; i++) frames.push(tintPix(packFrame(spec.src, spec.frame !== void 0 ? spec.frame : i), spec.tint, spec.alpha));
  return { frames, speed: spec.anim || 0 };
}
const SND_MAP = {};
function packSound() {
  return null;
}
const PACK_CANVAS = /* @__PURE__ */ new Map(), PACK_THREE = /* @__PURE__ */ new Map();
function packCanvas(name) {
  if (PACK_CANVAS.has(name)) return PACK_CANVAS.get(name);
  const im = PACK_IMG[name];
  if (!im) return null;
  const cv = document.createElement("canvas");
  cv.width = im.w;
  cv.height = im.h;
  cv.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(im.data), im.w, im.h), 0, 0);
  PACK_CANVAS.set(name, cv);
  return cv;
}
function packTexture(name) {
  if (PACK_THREE.has(name)) return PACK_THREE.get(name);
  const cv = packCanvas(name);
  if (!cv) return null;
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  PACK_THREE.set(name, t);
  return t;
}
;
"use strict";
const EFFECTS = {
  // 颜色取自现行原版 MobEffects（1.19.4 起的新配色）
  speed: { zh: "迅捷", icon: "mcl_potions_effect_swiftness", color: [51, 235, 255], good: true },
  slowness: { zh: "缓慢", icon: "mcl_potions_effect_slowness", color: [139, 175, 224] },
  haste: { zh: "急迫", icon: "mcl_potions_effect_haste", color: [217, 192, 67], good: true },
  mining_fatigue: { zh: "挖掘疲劳", icon: "mcl_potions_effect_fatigue", color: [74, 66, 23] },
  strength: { zh: "力量", icon: "mcl_potions_effect_strength", color: [255, 199, 0], good: true },
  instant_health: { zh: "瞬间治疗", icon: "mcl_potions_effect_health_boost", color: [248, 36, 35], good: true, instant: true },
  instant_damage: { zh: "瞬间伤害", icon: "mcl_potions_effect_withering", color: [169, 101, 106], instant: true },
  jump_boost: { zh: "跳跃提升", icon: "mcl_potions_effect_leaping", color: [253, 255, 132], good: true },
  nausea: { zh: "反胃", icon: "mcl_potions_effect_nausea", color: [85, 29, 74] },
  regeneration: { zh: "生命恢复", icon: "mcl_potions_effect_regeneration", color: [205, 92, 171], good: true },
  resistance: { zh: "抗性提升", icon: "mcl_potions_effect_resistance", color: [145, 70, 240], good: true },
  fire_resistance: { zh: "抗火", icon: "mcl_potions_effect_fire_resistance", color: [255, 153, 0], good: true },
  water_breathing: { zh: "水下呼吸", icon: "mcl_potions_effect_water_breathing", color: [152, 218, 192], good: true },
  invisibility: { zh: "隐身", icon: "mcl_potions_effect_invisibility", color: [246, 246, 246], good: true },
  blindness: { zh: "失明", icon: "mcl_potions_effect_blindness", color: [31, 31, 35] },
  night_vision: { zh: "夜视", icon: "mcl_potions_effect_night_vision", color: [194, 255, 102], good: true },
  hunger: { zh: "饥饿", icon: "mcl_potions_effect_food_poisoning", color: [88, 118, 83] },
  weakness: { zh: "虚弱", icon: "mcl_potions_effect_weakness", color: [72, 77, 72] },
  poison: { zh: "中毒", icon: "mcl_potions_effect_poison", color: [135, 163, 99] },
  wither: { zh: "凋零", icon: "mcl_potions_effect_withering", color: [115, 97, 86] },
  absorption: { zh: "伤害吸收", icon: "mcl_potions_effect_absorption", color: [37, 82, 165], good: true },
  saturation: { zh: "饱和", icon: "mcl_potions_effect_saturation", color: [248, 36, 35], good: true },
  slow_falling: { zh: "缓降", icon: "mcl_potions_effect_slow_falling", color: [243, 207, 185], good: true },
  levitation: { zh: "飘浮", icon: "mcl_potions_effect_levitation", color: [206, 255, 255] }
};
const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
function applyEffect(ent, id, seconds, level) {
  const e = EFFECTS[id];
  if (!e) return;
  level = level || 0;
  if (e.instant) {
    const amt = 4 << level;
    const undead = ent.def && ent.def.undead;
    if (id === "instant_health" !== !!undead) {
      if (ent.isPlayer) ent.health = Math.min(ent.maxHealth(), ent.health + amt);
      else ent.health = Math.min(ent.def.hp, ent.health + amt);
    } else {
      ent.hurtTime = 0;
      ent.hurt(amt + (amt >> 1), "magic");
    }
    return;
  }
  if (!ent.effects) ent.effects = {};
  const cur = ent.effects[id];
  if (!cur || cur.level < level || cur.level === level && cur.t < seconds) ent.effects[id] = { t: seconds, level, max: seconds };
  if (id === "absorption" && ent.isPlayer) ent.absorb = Math.max(ent.absorb || 0, 4 * (level + 1));
}
function effLv(ent, id) {
  const e = ent.effects && ent.effects[id];
  return e ? e.level + 1 : 0;
}
function clearEffects(ent) {
  ent.effects = {};
  if (ent.isPlayer) ent.absorb = 0;
}
function tickEffects(ent, dt) {
  if (!ent.effects) return;
  for (const id in ent.effects) {
    const e = ent.effects[id];
    e.t -= dt;
    e.acc = (e.acc || 0) + dt;
    const lv = e.level + 1;
    if (id === "regeneration" && e.acc >= Math.max(0.15, 2.5 / lv)) {
      e.acc = 0;
      if (ent.isPlayer) ent.health = Math.min(ent.maxHealth(), ent.health + 1);
      else ent.health = Math.min(ent.def.hp, ent.health + 1);
    }
    if (id === "poison" && e.acc >= Math.max(0.2, 1.25 / lv)) {
      e.acc = 0;
      if (ent.health > 1) {
        ent.hurtTime = 0;
        ent.hurt(1, "poison");
      }
    }
    if (id === "wither" && e.acc >= Math.max(0.2, 2 / lv)) {
      e.acc = 0;
      ent.hurtTime = 0;
      ent.hurt(1, "wither");
    }
    if (id === "hunger" && ent.isPlayer) ent.exh += 0.025 * lv * dt * 20;
    if (id === "saturation" && ent.isPlayer) {
      ent.food = Math.min(20, ent.food + lv * dt * 20);
      ent.sat = Math.min(ent.food, ent.sat + lv * dt * 40);
    }
    if (id === "levitation") ent.vel.y = Math.max(ent.vel.y, 0.9 * lv);
    if (e.t <= 0) {
      delete ent.effects[id];
      if (id === "absorption") ent.absorb = 0;
    }
  }
}
const ENCHANTS = {
  protection: { zh: "保护", max: 4, for: "armor", weight: 10 },
  fire_protection: { zh: "火焰保护", max: 4, for: "armor", weight: 5 },
  feather_falling: { zh: "摔落缓冲", max: 4, for: "feet", weight: 5 },
  blast_protection: { zh: "爆炸保护", max: 4, for: "armor", weight: 2 },
  projectile_protection: { zh: "弹射物保护", max: 4, for: "armor", weight: 5 },
  respiration: { zh: "水下呼吸", max: 3, for: "head", weight: 2 },
  aqua_affinity: { zh: "水下速掘", max: 1, for: "head", weight: 2 },
  thorns: { zh: "荆棘", max: 3, for: "chest", weight: 1 },
  depth_strider: { zh: "深海探索者", max: 3, for: "feet", weight: 2 },
  sharpness: { zh: "锋利", max: 5, for: "weapon", weight: 10 },
  smite: { zh: "亡灵杀手", max: 5, for: "weapon", weight: 5 },
  bane_of_arthropods: { zh: "节肢杀手", max: 5, for: "weapon", weight: 5 },
  knockback: { zh: "击退", max: 2, for: "sword", weight: 5 },
  fire_aspect: { zh: "火焰附加", max: 2, for: "sword", weight: 2 },
  looting: { zh: "抢夺", max: 3, for: "sword", weight: 2 },
  sweeping: { zh: "横扫之刃", max: 3, for: "sword", weight: 2 },
  efficiency: { zh: "效率", max: 5, for: "digger", weight: 10 },
  silk_touch: { zh: "精准采集", max: 1, for: "digger", weight: 1 },
  fortune: { zh: "时运", max: 3, for: "digger", weight: 2 },
  unbreaking: { zh: "耐久", max: 3, for: "breakable", weight: 5 },
  power: { zh: "力量", max: 5, for: "bow", weight: 10 },
  punch: { zh: "冲击", max: 2, for: "bow", weight: 2 },
  flame: { zh: "火矢", max: 1, for: "bow", weight: 2 },
  infinity: { zh: "无限", max: 1, for: "bow", weight: 1 },
  mending: { zh: "经验修补", max: 1, for: "breakable", weight: 2 }
};
const ENCH_CONFLICT = [["protection", "fire_protection", "blast_protection", "projectile_protection"], ["sharpness", "smite", "bane_of_arthropods"], ["silk_touch", "fortune"], ["infinity", "mending"]];
function enchLv(stack, id) {
  return stack && stack.ench ? stack.ench[id] || 0 : 0;
}
function enchApplies(itemName, enchId) {
  const it = ITEMS[itemName], e = ENCHANTS[enchId];
  if (!it || !e) return false;
  if (itemName === "book" || itemName === "enchanted_book") return true;
  const tool = it.tool, ar = it.armor;
  switch (e.for) {
    case "armor":
      return !!ar;
    case "feet":
    case "head":
    case "chest":
      return !!ar && ar.slot === e.for;
    case "weapon":
      return !!tool && (tool.type === "sword" || tool.type === "axe");
    case "sword":
      return !!tool && tool.type === "sword";
    case "digger":
      return !!tool && ["pickaxe", "axe", "shovel", "hoe"].includes(tool.type);
    case "bow":
      return itemName === "bow";
    case "breakable":
      return !!it.durability;
  }
  return false;
}
function enchText(stack) {
  if (!stack || !stack.ench) return "";
  return Object.keys(stack.ench).map((k) => (ENCHANTS[k] ? ENCHANTS[k].zh : k) + " " + (ROMAN[stack.ench[k]] || stack.ench[k])).join("，");
}
const ARMOR_SLOTS = ["head", "chest", "legs", "feet"];
const ARMOR_ZH = { head: "头盔", chest: "胸甲", legs: "护腿", feet: "靴子" };
function defineArmor() {
  const mats = {
    leather: [[1, 3, 2, 1], 0, 5, "皮革", "leather", "leather"],
    chainmail: [[2, 5, 4, 1], 0, 15, "锁链", "chain", null],
    iron: [[2, 6, 5, 2], 0, 15, "铁", "iron", "iron_ingot"],
    golden: [[2, 5, 3, 1], 0, 7, "金", "gold", "gold_ingot"],
    diamond: [[3, 8, 6, 3], 2, 33, "钻石", "diamond", "diamond"],
    netherite: [[3, 8, 6, 3], 3, 37, "下界合金", "netherite", null]
  };
  const pieceName = { head: "helmet", chest: "chestplate", legs: "leggings", feet: "boots" };
  const dur = { head: 11, chest: 16, legs: 15, feet: 13 };
  const patterns = { head: ["XXX", "X X"], chest: ["X X", "XXX", "XXX"], legs: ["XXX", "X X", "X X"], feet: ["X X", "X X"] };
  ARMOR_SLOTS.forEach((slot, si) => {
    for (const m in mats) {
      const [pts, tough, dm, zh, pk, mat] = mats[m];
      const name = m + "_" + pieceName[slot];
      defItem(name, zh + ARMOR_ZH[slot], { armor: { slot, points: pts[si], tough }, durability: dur[slot] * dm, icon: "mcl_armor_inv_" + pieceName[slot] + "_" + pk, material: m });
      if (mat) shaped(patterns[slot], { X: mat }, name);
    }
  });
}
function armorReduce(dmg, points, tough) {
  const eff = Math.min(20, Math.max(points / 5, points - 4 * dmg / (tough + 8)));
  return dmg * (1 - eff / 25);
}
;
"use strict";
const TS = 16;
const TEX = {};
const TEX_IMG = [];
let ATLAS = null;
class Pix {
  constructor(name) {
    this.d = new Uint8ClampedArray(TS * TS * 4);
    this.r = mulberry32(hashString(name));
  }
  set(x, y, c, a) {
    if (x < 0 || y < 0 || x >= TS || y >= TS) return;
    const i = (y * TS + x) * 4;
    this.d[i] = c[0];
    this.d[i + 1] = c[1];
    this.d[i + 2] = c[2];
    this.d[i + 3] = a === void 0 ? c[3] === void 0 ? 255 : c[3] : a;
  }
  get(x, y) {
    const i = (y * TS + x) * 4;
    return [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]];
  }
  fill(c, v) {
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) this.set(x, y, vary(c, v || 0, this.r));
    return this;
  }
  rect(x0, y0, w, h, c, v) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.set(x, y, vary(c, v || 0, this.r));
  }
  speck(c, n, size, v) {
    for (let i = 0; i < n; i++) {
      const x = Math.floor(this.r() * TS), y = Math.floor(this.r() * TS);
      for (let k = 0; k < size; k++) this.set(x + k % 2, y + (k > 1 ? 1 : 0), vary(c, v || 0.1, this.r));
    }
  }
  copy(o) {
    this.d.set(o.d);
    return this;
  }
}
function vary(c, v, r) {
  if (!v) return c;
  const f = 1 + (r() - 0.5) * 2 * v;
  return [c[0] * f, c[1] * f, c[2] * f, c[3]];
}
const shade = (c, f) => [c[0] * f, c[1] * f, c[2] * f, c[3]];
const TEX_ANIM = [];
function defTex(name, fn) {
  const p = new Pix(name);
  fn(p, p.r);
  TEX[name] = TEX_IMG.length;
  const ps = typeof PACK_MAP !== "undefined" ? resolvePackSpec(PACK_MAP[name]) : null;
  if (ps) {
    TEX_IMG.push(ps.frames[0]);
    if (ps.frames.length > 1) TEX_ANIM.push({ idx: TEX[name], frames: ps.frames, speed: ps.speed || 1 });
  } else TEX_IMG.push(p.d);
  return p;
}
function ensureTex(name) {
  if (TEX[name] !== void 0) return TEX[name];
  if (ATLAS) console.warn("图集已生成，无法再加入纹理", name);
  TEX[name] = TEX_IMG.length;
  const mapped = PACK_MAP[name] && typeof PACK_MAP[name] === "object" ? resolvePackSpec(PACK_MAP[name]) : null;
  if (mapped) {
    TEX_IMG.push(mapped.frames[0]);
    if (mapped.frames.length > 1) TEX_ANIM.push({ idx: TEX[name], frames: mapped.frames, speed: mapped.speed || 1 });
  } else if (PACK_IMG[name]) {
    const n = packFrameCount(name);
    const frames = [];
    for (let i = 0; i < n; i++) frames.push(packFrame(name, i));
    TEX_IMG.push(frames[0]);
    if (n > 1 && /anim|portal|fire|flame|lava|water|magma|prismarine|sea_lantern/.test(name)) TEX_ANIM.push({ idx: TEX[name], frames, speed: 2 });
  } else {
    const d = sxSurface(name);
    TEX_IMG.push(d);
  }
  return TEX[name];
}
function collectBlockTextures() {
  for (const d of BLOCKS) {
    if (!d.tex) continue;
    for (const k in d.tex) if (typeof d.tex[k] === "string") ensureTex(d.tex[k]);
    if (d.texNames) d.texNames.forEach(ensureTex);
  }
}
function stoneLike(p, base, v) {
  p.fill(base, v || 0.08);
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(p.r() * 15), y = Math.floor(p.r() * 16), len = 1 + Math.floor(p.r() * 3);
    for (let k = 0; k < len; k++) p.set(x + k, y, shade(base, 0.82 + p.r() * 0.06));
  }
  for (let i = 0; i < 6; i++) p.set(Math.floor(p.r() * 16), Math.floor(p.r() * 16), shade(base, 1.12));
}
function cellular(p, base, edge, cells, v) {
  const pts = [];
  for (let i = 0; i < cells; i++) pts.push([p.r() * 16, p.r() * 16, 0.8 + p.r() * 0.35]);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    let d1 = 1e9, d2 = 1e9, best = 0;
    for (let i = 0; i < pts.length; i++) {
      for (let ox = -16; ox <= 16; ox += 16) for (let oy = -16; oy <= 16; oy += 16) {
        const dx = x + 0.5 - pts[i][0] - ox, dy = y + 0.5 - pts[i][1] - oy, d = dx * dx + dy * dy;
        if (d < d1) {
          d2 = d1;
          d1 = d;
          best = i;
        } else if (d < d2) d2 = d;
      }
    }
    if (Math.sqrt(d2) - Math.sqrt(d1) < 1) p.set(x, y, vary(edge, 0.08, p.r));
    else p.set(x, y, vary(shade(base, pts[best][2]), v || 0.07, p.r));
  }
}
function oreTex(p, baseFn, oreC, n) {
  baseFn(p);
  for (let i = 0; i < n; i++) {
    const cx = 2 + Math.floor(p.r() * 12), cy = 2 + Math.floor(p.r() * 12);
    const pts = [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]];
    const cnt = 3 + Math.floor(p.r() * 3);
    for (let k = 0; k < cnt; k++) {
      const q = pts[k];
      p.set(cx + q[0], cy + q[1], vary(k === 0 ? shade(oreC, 1.15) : oreC, 0.1, p.r));
    }
    p.set(cx + 1, cy + 2, shade(oreC, 0.6));
  }
}
function logSide(p, bark, dark) {
  for (let x = 0; x < TS; x++) {
    const f = 0.85 + p.r() * 0.3;
    for (let y = 0; y < TS; y++) p.set(x, y, vary(shade(bark, f), 0.05, p.r));
  }
  for (let i = 0; i < 10; i++) {
    const x = Math.floor(p.r() * 16), y = Math.floor(p.r() * 14), l = 2 + Math.floor(p.r() * 4);
    for (let k = 0; k < l; k++) p.set(x, y + k, dark);
  }
}
function logTop(p, bark, inner) {
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const dx = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    if (dx > 6.6) p.set(x, y, vary(bark, 0.08, p.r));
    else {
      const ring = Math.floor(dx) % 2 === 0;
      p.set(x, y, vary(ring ? inner : shade(inner, 0.86), 0.04, p.r));
    }
  }
}
function planks(p, c) {
  for (let y = 0; y < TS; y++) {
    const row = Math.floor(y / 4);
    for (let x = 0; x < TS; x++) {
      let col = vary(c, 0.05, p.r);
      if (y % 4 === 3) col = shade(c, 0.65);
      const seam = row % 2 === 0 ? 4 : 11;
      if (x === seam && y % 4 !== 3) col = shade(c, 0.72);
      if (p.r() < 0.06) col = shade(c, 0.88);
      p.set(x, y, col);
    }
  }
}
function leaves(p, c, holes) {
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const r = p.r();
    if (r < (holes || 0.16)) p.set(x, y, [0, 0, 0], 0);
    else p.set(x, y, shade(c, 0.7 + p.r() * 0.45));
  }
}
function wool(p, c) {
  p.fill(c, 0.04);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    if ((x + y * 3) % 5 === 0) p.set(x, y, shade(c, 0.9));
    if ((x * 2 + y) % 7 === 0) p.set(x, y, shade(c, 1.07));
  }
}
function metalBlock(p, c) {
  p.fill(c, 0.03);
  for (let i = 0; i < 16; i++) {
    p.set(i, 0, shade(c, 1.25));
    p.set(0, i, shade(c, 1.2));
    p.set(i, 15, shade(c, 0.7));
    p.set(15, i, shade(c, 0.75));
  }
  for (let i = 2; i < 14; i++) p.set(i, 13 - i % 3, shade(c, 1.1));
}
function bricksPattern(p, c, mortar, bw, bh) {
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const row = Math.floor(y / bh), off = row % 2 ? bw / 2 : 0;
    const mx = (x + off) % bw === 0, my = y % bh === 0;
    p.set(x, y, mx || my ? vary(mortar, 0.06, p.r) : vary(c, 0.09, p.r));
  }
}
const FONT3 = { T: ["111", "010", "010", "010", "010"], N: ["101", "111", "111", "111", "101"] };
function text3(p, s, x0, y0, c) {
  for (let i = 0; i < s.length; i++) {
    const g = FONT3[s[i]];
    for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (g[y][x] === "1") p.set(x0 + i * 4 + x, y0 + y, c);
  }
}
function plant(p, stemC, fn) {
  p.fill([0, 0, 0], 0);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) p.set(x, y, [0, 0, 0], 0);
  fn(p);
}
function flower(p, petal, center, stem) {
  plant(p, stem, () => {
    for (let y = 8; y < 16; y++) p.set(7, y, stem || [60, 120, 40]);
    p.set(6, 12, [70, 140, 50]);
    p.set(8, 11, [70, 140, 50]);
    p.set(5, 13, [60, 130, 45]);
    p.set(9, 12, [60, 130, 45]);
    const pts = [[7, 4], [6, 5], [8, 5], [5, 6], [9, 6], [6, 7], [8, 7], [7, 8], [6, 6], [8, 6], [7, 5], [7, 7]];
    pts.forEach((q) => p.set(q[0], q[1], vary(petal, 0.1, p.r)));
    p.set(7, 6, center);
  });
}
function buildTextures() {
  const STONE = [125, 125, 125], DIRT = [134, 96, 67], DEEP = [80, 80, 86];
  defTex("stone", (p) => stoneLike(p, STONE));
  defTex("cobblestone", (p) => cellular(p, [128, 128, 128], [80, 80, 80], 11));
  defTex("mossy_cobblestone", (p) => {
    cellular(p, [128, 128, 128], [80, 80, 80], 11);
    p.speck([80, 120, 50], 30, 2);
  });
  defTex("dirt", (p) => {
    p.fill(DIRT, 0.1);
    p.speck([108, 76, 52], 18, 2);
    p.speck([150, 112, 80], 10, 1);
  });
  defTex("grass_top", (p) => {
    p.fill([150, 150, 150], 0.16);
    p.speck([120, 120, 120], 20, 1);
  });
  defTex("grass_side", (p) => {
    p.fill(DIRT, 0.1);
    p.speck([108, 76, 52], 14, 2);
    for (let x = 0; x < 16; x++) {
      const h = 3 + Math.floor(p.r() * 3);
      for (let y = 0; y < h; y++) p.set(x, y, vary([95, 159, 53], 0.12, p.r));
    }
  });
  defTex("snow", (p) => {
    p.fill([240, 250, 252], 0.03);
    p.speck([220, 232, 240], 10, 1);
  });
  defTex("grass_snow_side", (p) => {
    p.fill(DIRT, 0.1);
    for (let x = 0; x < 16; x++) {
      const h = 3 + Math.floor(p.r() * 3);
      for (let y = 0; y < h; y++) p.set(x, y, vary([240, 250, 252], 0.03, p.r));
    }
  });
  defTex("sand", (p) => {
    p.fill([219, 207, 163], 0.06);
    p.speck([200, 186, 140], 20, 1);
  });
  defTex("red_sand", (p) => {
    p.fill([190, 102, 33], 0.07);
    p.speck([170, 90, 30], 20, 1);
  });
  defTex("gravel", (p) => cellular(p, [130, 124, 122], [100, 94, 92], 18, 0.15));
  defTex("clay", (p) => {
    p.fill([160, 166, 179], 0.05);
    p.speck([145, 150, 162], 14, 2);
  });
  defTex("sandstone_top", (p) => p.fill([218, 205, 160], 0.04));
  defTex("sandstone_side", (p) => {
    p.fill([216, 202, 156], 0.04);
    for (let x = 0; x < 16; x++) {
      p.set(x, 3, [200, 186, 140]);
      p.set(x, 10, [196, 180, 135]);
      p.set(x, 15, [190, 175, 130]);
    }
  });
  defTex("bedrock", (p) => cellular(p, [90, 90, 90], [40, 40, 40], 14, 0.25));
  defTex("obsidian", (p) => {
    p.fill([20, 16, 32], 0.15);
    p.speck([60, 40, 90], 12, 2);
  });
  defTex("deepslate", (p) => {
    p.fill(DEEP, 0.07);
    for (let y = 0; y < 16; y += 3) for (let x = 0; x < 16; x++) if (p.r() < 0.5) p.set(x, y, shade(DEEP, 0.8));
  });
  defTex("deepslate_top", (p) => {
    p.fill(DEEP, 0.07);
    p.speck([64, 64, 70], 20, 1);
  });
  defTex("cobbled_deepslate", (p) => cellular(p, [80, 80, 86], [50, 50, 55], 12));
  defTex("water", (p) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, vary([46, 92, 210], 0.08, p.r), 175);
    for (let i = 0; i < 6; i++) {
      const y = Math.floor(p.r() * 16), x = Math.floor(p.r() * 12);
      for (let k = 0; k < 4; k++) p.set(x + k, y, [80, 130, 230], 185);
    }
  });
  defTex("lava", (p) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = Math.sin(x * 0.9 + p.r()) + Math.cos(y * 0.7 + p.r() * 2);
      p.set(x, y, n > 0.6 ? [255, 210, 80] : n > -0.4 ? [234, 120, 20] : [200, 70, 10]);
    }
  });
  defTex("ice", (p) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, vary([140, 180, 252], 0.05, p.r), 200);
    for (let i = 0; i < 5; i++) {
      const x = Math.floor(p.r() * 14);
      for (let k = 0; k < 3; k++) p.set(x + k, 2 + i * 3 - k, [220, 235, 255], 220);
    }
  });
  defTex("packed_ice", (p) => {
    p.fill([150, 185, 245], 0.05);
    p.speck([190, 215, 255], 12, 2);
  });
  defTex("glass", (p) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, [255, 255, 255], 0);
    for (let i = 0; i < 16; i++) {
      p.set(i, 0, [220, 240, 245]);
      p.set(i, 15, [190, 220, 230]);
      p.set(0, i, [220, 240, 245]);
      p.set(15, i, [190, 220, 230]);
    }
    for (let k = 0; k < 4; k++) {
      p.set(3 + k, 5 - k, [240, 250, 255], 200);
      p.set(9 + k, 12 - k, [240, 250, 255], 200);
    }
  });
  defTex("magma", (p) => {
    cellular(p, [140, 50, 20], [255, 140, 30], 9, 0.15);
  });
  const woods = {
    oak: { bark: [109, 85, 50], dark: [80, 62, 36], inner: [176, 142, 88], plank: [162, 130, 78] },
    birch: { bark: [216, 215, 210], dark: [50, 50, 46], inner: [200, 184, 130], plank: [196, 179, 123] },
    spruce: { bark: [62, 42, 22], dark: [44, 28, 14], inner: [120, 88, 52], plank: [115, 85, 49] },
    cherry: { bark: [54, 33, 44], dark: [36, 20, 28], inner: [226, 170, 164], plank: [226, 178, 172] },
    pale_oak: { bark: [170, 160, 152], dark: [120, 112, 106], inner: [236, 230, 226], plank: [230, 224, 220] },
    poplar: { bark: [176, 168, 150], dark: [90, 84, 72], inner: [214, 192, 140], plank: [212, 186, 136] }
  };
  for (const k in woods) {
    const w = woods[k];
    defTex(k + "_log", (p) => logSide(p, w.bark, w.dark));
    defTex(k + "_log_top", (p) => logTop(p, w.bark, w.inner));
    defTex(k + "_planks", (p) => planks(p, w.plank));
  }
  defTex("oak_leaves", (p) => leaves(p, [150, 150, 150]));
  defTex("birch_leaves", (p) => leaves(p, [118, 158, 78]));
  defTex("spruce_leaves", (p) => leaves(p, [60, 96, 60], 0.1));
  defTex("cherry_leaves", (p) => leaves(p, [236, 168, 204]));
  defTex("pale_oak_leaves", (p) => leaves(p, [140, 150, 130]));
  defTex("poplar_leaves_red", (p) => leaves(p, [186, 52, 40]));
  defTex("poplar_leaves_yellow", (p) => leaves(p, [226, 186, 54]));
  defTex("poplar_leaves_orange", (p) => leaves(p, [224, 122, 40]));
  const ores = { coal: [30, 30, 30], iron: [216, 175, 147], copper: [224, 128, 90], gold: [250, 220, 70], redstone: [220, 20, 20], lapis: [30, 70, 190], diamond: [90, 236, 220], emerald: [30, 200, 90] };
  for (const k in ores) {
    defTex(k + "_ore", (p) => oreTex(p, (q) => stoneLike(q, STONE), ores[k], 4));
    defTex("deepslate_" + k + "_ore", (p) => oreTex(p, (q) => q.fill(DEEP, 0.07), ores[k], 4));
  }
  const metals = { iron_block: [220, 220, 220], gold_block: [250, 214, 60], diamond_block: [100, 230, 225], copper_block: [192, 108, 80], emerald_block: [40, 200, 100], coal_block: [24, 24, 24], redstone_block: [176, 24, 14], lapis_block: [30, 64, 160] };
  for (const k in metals) defTex(k, (p) => metalBlock(p, metals[k]));
  defTex("crafting_table_top", (p) => {
    planks(p, [162, 130, 78]);
    for (let i = 0; i < 16; i++) {
      p.set(i, 0, [80, 55, 30]);
      p.set(0, i, [80, 55, 30]);
      p.set(i, 15, [80, 55, 30]);
      p.set(15, i, [80, 55, 30]);
      p.set(i, 5, [110, 80, 45]);
      p.set(i, 10, [110, 80, 45]);
      p.set(5, i, [110, 80, 45]);
      p.set(10, i, [110, 80, 45]);
    }
  });
  defTex("crafting_table_side", (p) => {
    planks(p, [162, 130, 78]);
    p.rect(0, 0, 16, 3, [110, 80, 45]);
    p.rect(3, 6, 2, 8, [100, 100, 100]);
    p.rect(2, 5, 4, 2, [140, 140, 140]);
    p.rect(10, 6, 1, 8, [110, 80, 45]);
    p.rect(9, 5, 4, 2, [150, 150, 150]);
  });
  defTex("crafting_table_front", (p) => {
    planks(p, [162, 130, 78]);
    p.rect(0, 0, 16, 3, [110, 80, 45]);
    p.rect(4, 6, 8, 2, [120, 120, 120]);
    p.rect(7, 8, 2, 7, [110, 80, 45]);
  });
  const furnaceBase = (p) => stoneLike(p, [110, 110, 110]);
  defTex("furnace_side", (p) => {
    furnaceBase(p);
    p.rect(0, 0, 16, 2, [90, 90, 90]);
  });
  defTex("furnace_top", (p) => furnaceBase(p));
  defTex("furnace_front", (p) => {
    furnaceBase(p);
    p.rect(3, 3, 10, 4, [70, 70, 70]);
    p.rect(3, 9, 10, 5, [25, 25, 25]);
    p.rect(3, 8, 10, 1, [90, 90, 90]);
  });
  defTex("furnace_front_lit", (p) => {
    furnaceBase(p);
    p.rect(3, 3, 10, 4, [70, 70, 70]);
    p.rect(3, 9, 10, 5, [25, 25, 25]);
    p.rect(4, 11, 8, 3, [255, 160, 40], 0.2);
    p.rect(5, 10, 6, 1, [255, 220, 90]);
  });
  const chestC = [160, 110, 40];
  defTex("chest_side", (p) => {
    p.fill(chestC, 0.06);
    p.rect(0, 0, 16, 1, [70, 45, 15]);
    p.rect(0, 15, 16, 1, [70, 45, 15]);
    p.rect(0, 0, 1, 16, [70, 45, 15]);
    p.rect(15, 0, 1, 16, [70, 45, 15]);
    p.rect(0, 6, 16, 1, [70, 45, 15]);
  });
  defTex("chest_front", (p) => {
    p.fill(chestC, 0.06);
    p.rect(0, 0, 16, 1, [70, 45, 15]);
    p.rect(0, 15, 16, 1, [70, 45, 15]);
    p.rect(0, 0, 1, 16, [70, 45, 15]);
    p.rect(15, 0, 1, 16, [70, 45, 15]);
    p.rect(0, 6, 16, 1, [70, 45, 15]);
    p.rect(7, 4, 2, 4, [200, 200, 200]);
  });
  defTex("chest_top", (p) => {
    p.fill(chestC, 0.06);
    p.rect(0, 0, 16, 1, [70, 45, 15]);
    p.rect(0, 15, 16, 1, [70, 45, 15]);
    p.rect(0, 0, 1, 16, [70, 45, 15]);
    p.rect(15, 0, 1, 16, [70, 45, 15]);
  });
  defTex("tnt_side", (p) => {
    p.fill([200, 40, 30], 0.08);
    for (let x = 0; x < 16; x += 4) p.rect(x, 0, 1, 16, [150, 30, 20]);
    p.rect(0, 5, 16, 6, [235, 235, 235]);
    text3(p, "TNT", 2, 6, [30, 30, 30]);
  });
  defTex("tnt_top", (p) => {
    p.fill([200, 40, 30], 0.08);
    p.rect(5, 5, 6, 6, [180, 180, 180]);
    p.rect(7, 7, 2, 2, [40, 40, 40]);
  });
  defTex("tnt_bottom", (p) => p.fill([200, 40, 30], 0.08));
  defTex("bookshelf", (p) => {
    planks(p, [162, 130, 78]);
    const colors = [[150, 40, 40], [40, 80, 150], [50, 120, 50], [180, 150, 60], [110, 50, 120]];
    for (const y0 of [1, 9]) for (let x = 1; x < 15; x++) {
      const c = colors[Math.floor(p.r() * 5)];
      const h = 5 + Math.floor(p.r() * 2);
      for (let y = 0; y < h; y++) p.set(x, y0 + 6 - h + y, shade(c, 0.9 + p.r() * 0.2));
    }
  });
  defTex("bricks", (p) => bricksPattern(p, [150, 70, 54], [180, 170, 160], 8, 4));
  defTex("stone_bricks", (p) => {
    bricksPattern(p, [122, 122, 122], [80, 80, 80], 8, 8);
  });
  defTex("mossy_stone_bricks", (p) => {
    bricksPattern(p, [122, 122, 122], [80, 80, 80], 8, 8);
    p.speck([80, 120, 50], 26, 2);
  });
  defTex("glowstone", (p) => cellular(p, [230, 190, 110], [140, 100, 50], 10, 0.2));
  defTex("moss_block", (p) => {
    p.fill([90, 120, 46], 0.12);
    p.speck([70, 100, 36], 20, 2);
  });
  defTex("pumpkin_side", (p) => {
    p.fill([216, 128, 30], 0.06);
    for (let x = 0; x < 16; x += 4) p.rect(x, 0, 1, 16, [180, 100, 20]);
  });
  defTex("pumpkin_top", (p) => {
    p.fill([216, 128, 30], 0.06);
    p.rect(7, 6, 2, 3, [90, 110, 40]);
  });
  defTex("melon_side", (p) => {
    p.fill([110, 150, 30], 0.08);
    for (let x = 1; x < 16; x += 3) p.rect(x, 0, 1, 16, [170, 190, 60]);
  });
  defTex("melon_top", (p) => {
    p.fill([110, 150, 30], 0.08);
    p.rect(7, 7, 2, 2, [80, 100, 30]);
  });
  defTex("hay_side", (p) => {
    p.fill([200, 170, 40], 0.1);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x + Math.floor(p.r() * 2)) % 3 === 0) p.set(x, y, [170, 140, 30]);
    p.rect(0, 4, 16, 1, [110, 80, 30]);
    p.rect(0, 11, 16, 1, [110, 80, 30]);
  });
  defTex("hay_top", (p) => {
    p.fill([200, 170, 40], 0.12);
    p.speck([160, 130, 30], 30, 1);
  });
  defTex("farmland", (p) => {
    p.fill([96, 64, 40], 0.1);
    for (let y = 1; y < 16; y += 4) p.rect(0, y, 16, 1, [70, 46, 28]);
  });
  defTex("bed_top", (p) => {
    p.fill([180, 30, 30], 0.05);
    p.rect(0, 0, 16, 6, [235, 235, 235]);
    p.rect(0, 6, 16, 1, [140, 20, 20]);
  });
  defTex("bed_side", (p) => {
    p.fill([162, 130, 78], 0.05);
    p.rect(0, 0, 16, 9, [180, 30, 30]);
    p.rect(0, 0, 4, 9, [235, 235, 235]);
  });
  defTex("straw_bed_top", (p) => {
    p.fill([214, 186, 90], 0.12);
    for (let y = 0; y < 16; y += 2) for (let x = 0; x < 16; x++) if (p.r() < 0.4) p.set(x, y, [180, 150, 60]);
  });
  defTex("cushion", (p) => {
    p.fill([170, 60, 50], 0.04);
    for (let i = 2; i < 14; i++) {
      p.set(i, 2, [200, 90, 70]);
      p.set(i, 13, [130, 40, 30]);
      p.set(2, i, [200, 90, 70]);
      p.set(13, i, [130, 40, 30]);
    }
    p.rect(7, 7, 2, 2, [230, 200, 120]);
  });
  const woolColors = { white: [233, 236, 236], orange: [240, 118, 19], magenta: [189, 68, 179], light_blue: [58, 175, 217], yellow: [248, 197, 39], lime: [112, 185, 25], pink: [237, 141, 172], gray: [62, 68, 71], light_gray: [142, 142, 134], cyan: [21, 137, 145], purple: [121, 42, 172], blue: [53, 57, 157], brown: [114, 71, 40], green: [84, 109, 27], red: [161, 39, 34], black: [20, 21, 25] };
  for (const k in woolColors) defTex(k + "_wool", (p) => wool(p, woolColors[k]));
  defTex("terracotta", (p) => p.fill([152, 94, 67], 0.05));
  defTex("short_grass", (p) => plant(p, 0, () => {
    for (let i = 0; i < 9; i++) {
      const x = 1 + Math.floor(p.r() * 14), h = 5 + Math.floor(p.r() * 9);
      for (let y = 16 - h; y < 16; y++) p.set(x + (y < 10 && p.r() < 0.3 ? 1 : 0), y, shade([160, 160, 160], 0.7 + p.r() * 0.5));
    }
  }));
  defTex("fern", (p) => plant(p, 0, () => {
    for (let y = 3; y < 16; y++) {
      p.set(7, y, [140, 140, 140]);
      const w = Math.floor((16 - y) / 3);
      for (let k = 1; k <= w; k++) if (y % 2) {
        p.set(7 - k, y - 1, [150, 150, 150]);
        p.set(7 + k, y - 1, [130, 130, 130]);
      }
    }
  }));
  defTex("dandelion", (p) => flower(p, [250, 220, 30], [240, 180, 20]));
  defTex("poppy", (p) => flower(p, [220, 30, 30], [40, 20, 20]));
  defTex("cornflower", (p) => flower(p, [70, 100, 230], [40, 60, 160]));
  defTex("allium", (p) => flower(p, [180, 100, 220], [150, 70, 190]));
  defTex("orange_tulip", (p) => flower(p, [240, 120, 30], [200, 90, 20]));
  defTex("oxeye_daisy", (p) => flower(p, [240, 240, 240], [240, 200, 40]));
  defTex("dead_bush", (p) => plant(p, 0, () => {
    const c = [120, 80, 40];
    for (let y = 8; y < 16; y++) p.set(7, y, c);
    for (let k = 0; k < 5; k++) {
      p.set(7 - k, 8 - k, c);
      p.set(7 + k, 9 - k, c);
      p.set(5 + k, 5 - Math.floor(k / 2), c);
    }
  }));
  const sap = (leaf, stem) => (p) => plant(p, 0, () => {
    for (let y = 10; y < 16; y++) p.set(7, y, stem);
    for (let y = 2; y < 11; y++) for (let x = 3; x < 12; x++) if (Math.abs(x - 7) + Math.abs(y - 6) < 5 && p.r() < 0.75) p.set(x, y, shade(leaf, 0.8 + p.r() * 0.4));
  });
  defTex("oak_sapling", sap([70, 140, 40], [100, 70, 40]));
  defTex("birch_sapling", sap([118, 158, 78], [210, 210, 200]));
  defTex("spruce_sapling", sap([50, 90, 50], [70, 50, 25]));
  defTex("cherry_sapling", sap([236, 168, 204], [70, 40, 50]));
  defTex("poplar_sapling", sap([224, 140, 40], [176, 168, 150]));
  defTex("red_mushroom", (p) => plant(p, 0, () => {
    p.rect(7, 10, 2, 6, [220, 210, 190]);
    p.rect(4, 6, 8, 4, [200, 30, 30]);
    p.rect(5, 5, 6, 1, [200, 30, 30]);
    p.set(5, 7, [255, 255, 255]);
    p.set(9, 6, [255, 255, 255]);
    p.set(10, 8, [255, 255, 255]);
  }));
  defTex("brown_mushroom", (p) => plant(p, 0, () => {
    p.rect(7, 11, 2, 5, [220, 210, 190]);
    p.rect(4, 8, 8, 3, [150, 110, 80]);
    p.rect(5, 7, 6, 1, [160, 120, 90]);
  }));
  defTex("sugar_cane", (p) => plant(p, 0, () => {
    for (const x of [3, 8, 12]) for (let y = 0; y < 16; y++) p.set(x, y, y % 5 === 0 ? [150, 200, 100] : [110, 170, 70]);
    p.set(4, 4, [90, 150, 60]);
    p.set(9, 9, [90, 150, 60]);
  }));
  defTex("cactus_side", (p) => {
    p.fill([88, 132, 40], 0.06);
    for (let x = 1; x < 16; x += 4) p.rect(x, 0, 1, 16, [60, 100, 30]);
    for (let i = 0; i < 8; i++) p.set(Math.floor(p.r() * 16), Math.floor(p.r() * 16), [230, 230, 180]);
  });
  defTex("cactus_top", (p) => {
    p.fill([100, 150, 50], 0.06);
    p.rect(4, 4, 8, 8, [120, 170, 70]);
  });
  for (let s = 0; s < 4; s++) defTex("wheat_" + s, (p) => plant(p, 0, () => {
    const h = 4 + s * 3;
    const c = s === 3 ? [200, 170, 60] : [90, 160, 40];
    for (const x of [2, 5, 8, 11, 14]) {
      for (let y = 16 - h; y < 16; y++) p.set(x, y, shade(c, 0.85 + p.r() * 0.3));
      if (s === 3) {
        p.set(x - 1, 16 - h + 1, [180, 150, 50]);
        p.set(x + 1, 16 - h + 2, [180, 150, 50]);
      }
    }
  }));
  defTex("torch", (p) => plant(p, 0, () => {
    p.rect(7, 6, 2, 10, [110, 80, 40]);
    p.rect(7, 6, 2, 2, [255, 230, 120]);
    p.set(7, 5, [255, 200, 60]);
    p.set(8, 5, [255, 160, 40]);
  }));
  defTex("campfire", (p) => plant(p, 0, () => {
    p.rect(1, 13, 14, 2, [100, 70, 40]);
    p.rect(3, 11, 10, 2, [80, 55, 30]);
    for (let x = 4; x < 12; x++) {
      const h = 3 + Math.floor(p.r() * 7);
      for (let y = 11 - h; y < 11; y++) p.set(x, y, y < 11 - h / 2 ? [255, 220, 90] : [250, 130, 30]);
    }
  }));
  const SUL = [212, 196, 70], CIN = [170, 40, 36];
  defTex("sulfur", (p) => {
    p.fill(SUL, 0.08);
    for (let y = 0; y < 16; y += 4) for (let x = 0; x < 16; x++) if (p.r() < 0.6) p.set(x, y + Math.floor(p.r() * 2), shade(SUL, 0.85));
    p.speck([235, 222, 110], 10, 1);
  });
  defTex("cinnabar", (p) => {
    p.fill(CIN, 0.1);
    p.speck([210, 70, 60], 16, 2);
    p.speck([110, 24, 24], 10, 1);
  });
  defTex("potent_sulfur", (p) => {
    cellular(p, [230, 214, 80], [160, 140, 30], 8, 0.1);
    p.speck([250, 240, 160], 8, 1);
  });
  defTex("polished_sulfur", (p) => {
    p.fill(SUL, 0.03);
    for (let i = 0; i < 16; i++) {
      p.set(i, 0, shade(SUL, 1.12));
      p.set(0, i, shade(SUL, 1.1));
      p.set(i, 15, shade(SUL, 0.78));
      p.set(15, i, shade(SUL, 0.8));
    }
  });
  defTex("sulfur_bricks", (p) => bricksPattern(p, SUL, shade(SUL, 0.7), 8, 4));
  defTex("polished_cinnabar", (p) => {
    p.fill(CIN, 0.03);
    for (let i = 0; i < 16; i++) {
      p.set(i, 0, shade(CIN, 1.2));
      p.set(0, i, shade(CIN, 1.15));
      p.set(i, 15, shade(CIN, 0.7));
      p.set(15, i, shade(CIN, 0.72));
    }
  });
  defTex("cinnabar_bricks", (p) => bricksPattern(p, CIN, shade(CIN, 0.65), 8, 4));
  defTex("sulfur_spike", (p) => plant(p, 0, () => {
    for (let y = 0; y < 16; y++) {
      const w = Math.max(0, Math.floor(y / 3));
      for (let x = 8 - w / 2 - 1; x <= 8 + w / 2; x++) p.set(Math.floor(x), y, vary(SUL, 0.1, p.r));
    }
  }));
  defTex("red_shrub", (p) => plant(p, 0, () => {
    for (let i = 0; i < 70; i++) {
      const x = 1 + Math.floor(p.r() * 14), y = 5 + Math.floor(p.r() * 11);
      p.set(x, y, shade([176, 40, 34], 0.75 + p.r() * 0.5));
    }
    for (let y = 12; y < 16; y++) p.set(7, y, [90, 50, 30]);
  }));
  defTex("shelf_mushroom", (p) => plant(p, 0, () => {
    p.rect(2, 7, 12, 2, [196, 140, 80]);
    p.rect(3, 6, 10, 1, [220, 170, 100]);
    p.rect(4, 10, 8, 2, [180, 120, 70]);
    p.rect(5, 9, 6, 1, [210, 160, 90]);
  }));
  defTex("creaking_heart", (p) => {
    logSide(p, [170, 160, 152], [120, 112, 106]);
    p.rect(5, 5, 6, 6, [60, 50, 45]);
    p.rect(6, 7, 1, 2, [255, 150, 40]);
    p.rect(9, 7, 1, 2, [255, 150, 40]);
  });
  for (let s = 0; s < 10; s++) defTex("destroy_" + s, (p) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, [0, 0, 0], 0);
    const r = mulberry32(777);
    const lines = 2 + s * 2;
    for (let i = 0; i < lines; i++) {
      let x = 8 + Math.floor((r() - 0.5) * (4 + s)), y = 8 + Math.floor((r() - 0.5) * (4 + s));
      const len = 3 + Math.floor(r() * (2 + s));
      for (let k = 0; k < len; k++) {
        p.set(x, y, [20, 20, 20], 170);
        x += Math.floor(r() * 3) - 1;
        y += Math.floor(r() * 3) - 1;
      }
    }
  });
}
function buildAtlas() {
  const n = TEX_IMG.length, cols = 32, rows = Math.pow(2, Math.ceil(Math.log2(Math.ceil(n / cols))));
  const cv = document.createElement("canvas");
  cv.width = cols * TS;
  cv.height = rows * TS;
  const ctx = cv.getContext("2d");
  for (let i = 0; i < n; i++) {
    const img = new ImageData(new Uint8ClampedArray(TEX_IMG[i]), TS, TS);
    ctx.putImageData(img, i % cols * TS, Math.floor(i / cols) * TS);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.generateMipmaps = true;
  ATLAS = { canvas: cv, ctx, cols, rows, texture: tex, frame: -1 };
}
function animateAtlas(t) {
  if (!ATLAS || !TEX_ANIM.length) return;
  const f = Math.floor(t * 8);
  if (f === ATLAS.frame) return;
  ATLAS.frame = f;
  for (const a of TEX_ANIM) {
    const k = Math.floor(f / a.speed) % a.frames.length;
    if (a.cur === k) continue;
    a.cur = k;
    ATLAS.ctx.putImageData(new ImageData(new Uint8ClampedArray(a.frames[k]), TS, TS), a.idx % ATLAS.cols * TS, Math.floor(a.idx / ATLAS.cols) * TS);
    ATLAS.texture.needsUpdate = true;
  }
}
function tileUV(idx, px0, py0, px1, py1) {
  const c = idx % ATLAS.cols, r = Math.floor(idx / ATLAS.cols);
  if (px0 === void 0) {
    px0 = 0;
    py0 = 0;
    px1 = 16;
    py1 = 16;
  }
  const e = 5e-4;
  return {
    u0: (c * TS + px0) / (ATLAS.cols * TS) + e,
    u1: (c * TS + px1) / (ATLAS.cols * TS) - e,
    v1: 1 - (r * TS + py0) / (ATLAS.rows * TS) - e,
    v0: 1 - (r * TS + py1) / (ATLAS.rows * TS) + e
  };
}
;
"use strict";
const BLOCKS = [];
const B = {};
const ITEMS = {};
const ITEM_ORDER = [];
function defBlock(name, zh, o) {
  const d = Object.assign({
    id: BLOCKS.length,
    name,
    zh,
    shape: "cube",
    solid: true,
    opaque: true,
    render: "opaque",
    hard: 1,
    tool: null,
    tier: 0,
    emit: 0,
    atten: 0,
    drop: name,
    tint: null,
    gravity: false,
    replaceable: false,
    blast: 3
  }, o);
  if (d.shape === "cross" || d.shape === "torch") {
    if (o.solid === void 0) d.solid = false;
    d.opaque = false;
    d.render = "cutout";
  }
  if (d.shape === "slab" || d.shape === "stairs") d.opaque = false;
  if (d.shape === "liquid") {
    d.solid = false;
    d.opaque = false;
    d.render = "blend";
    d.replaceable = true;
  }
  if (typeof d.tex === "string") d.tex = { all: d.tex };
  BLOCKS.push(d);
  B[name] = d.id;
  if (name !== "air" && !o.noItem) defItem(name, zh, { block: d.id });
  return d;
}
function defItem(name, zh, o) {
  const it = Object.assign({ name, zh, stack: 64 }, o || {});
  if (it.tool || it.durability) it.stack = 1;
  ITEMS[name] = it;
  ITEM_ORDER.push(name);
  return it;
}
function texOf(def, face, meta) {
  const t = def.tex;
  if (def.texFn) return def.texFn(face, meta);
  if (t.front) {
    const fdir = [4, 1, 5, 0][meta & 3];
    if (face === fdir) return TEX[t.front];
  }
  if (face === 2 && t.top) return TEX[t.top];
  if (face === 3 && (t.bottom || t.top)) return TEX[t.bottom || t.top];
  return TEX[t.side || t.all];
}
function initBlocks() {
  defBlock("air", "空气", { shape: "air", solid: false, opaque: false, render: "none", hard: 0, replaceable: true, drop: null });
  defBlock("stone", "石头", { tex: "stone", hard: 1.5, tool: "pickaxe", tier: 1, drop: "cobblestone", blast: 6 });
  defBlock("grass_block", "草方块", { tex: { top: "grass_top", bottom: "dirt", side: "grass_side" }, hard: 0.6, tool: "shovel", drop: "dirt", tint: "grass" });
  defBlock("dirt", "泥土", { tex: "dirt", hard: 0.5, tool: "shovel" });
  defBlock("snowy_grass", "雪地草方块", { tex: { top: "snow", bottom: "dirt", side: "grass_snow_side" }, hard: 0.6, tool: "shovel", drop: "dirt" });
  defBlock("cobblestone", "圆石", { tex: "cobblestone", hard: 2, tool: "pickaxe", tier: 1, blast: 6 });
  defBlock("mossy_cobblestone", "苔石", { tex: "mossy_cobblestone", hard: 2, tool: "pickaxe", tier: 1, blast: 6 });
  defBlock("bedrock", "基岩", { tex: "bedrock", hard: -1, blast: 1e9, drop: null });
  defBlock("sand", "沙子", { tex: "sand", hard: 0.5, tool: "shovel", gravity: true });
  defBlock("red_sand", "红沙", { tex: "red_sand", hard: 0.5, tool: "shovel", gravity: true });
  defBlock("gravel", "沙砾", { tex: "gravel", hard: 0.6, tool: "shovel", gravity: true, drop: () => Math.random() < 0.1 ? ["flint", 1] : ["gravel", 1] });
  defBlock("clay", "黏土块", { tex: "clay", hard: 0.6, tool: "shovel", drop: () => ["clay_ball", 4] });
  defBlock("sandstone", "砂岩", { tex: { top: "sandstone_top", bottom: "sandstone_top", side: "sandstone_side" }, hard: 0.8, tool: "pickaxe", tier: 1 });
  defBlock("water", "水", { shape: "liquid", tex: "water", hard: 100, atten: 2, drop: null, noItem: true });
  defBlock("lava", "熔岩", { shape: "liquid", tex: "lava", hard: 100, emit: 15, drop: null, noItem: true, render: "opaqueLiquid" });
  BLOCKS[B.lava].render = "opaque";
  defBlock("ice", "冰", { tex: "ice", hard: 0.5, tool: "pickaxe", opaque: false, render: "blend", atten: 1, drop: null, slip: 0.98 });
  defBlock("packed_ice", "浮冰", { tex: "packed_ice", hard: 0.5, tool: "pickaxe", drop: null, slip: 0.98 });
  defBlock("snow_block", "雪块", { tex: "snow", hard: 0.2, tool: "shovel" });
  defBlock("obsidian", "黑曜石", { tex: "obsidian", hard: 50, tool: "pickaxe", tier: 4, blast: 1200 });
  defBlock("deepslate", "深板岩", { tex: { top: "deepslate_top", side: "deepslate" }, hard: 3, tool: "pickaxe", tier: 1, drop: "cobbled_deepslate", blast: 6 });
  defBlock("cobbled_deepslate", "深板岩圆石", { tex: "cobbled_deepslate", hard: 3.5, tool: "pickaxe", tier: 1, blast: 6 });
  defBlock("magma_block", "岩浆块", { tex: "magma", hard: 0.5, tool: "pickaxe", tier: 1, emit: 3 });
  defBlock("glass", "玻璃", { tex: "glass", hard: 0.3, opaque: false, render: "cutout", drop: null });
  const woods = { oak: "橡木", birch: "白桦", spruce: "云杉", cherry: "樱花", pale_oak: "苍白橡木", poplar: "杨木" };
  for (const w in woods) {
    defBlock(w + "_log", woods[w] + "原木", { tex: { top: w + "_log_top", side: w + "_log" }, hard: 2, tool: "axe", fuel: 300 });
    defBlock(w + "_planks", woods[w] + "木板", { tex: w + "_planks", hard: 2, tool: "axe", fuel: 300 });
  }
  const leaf = (name, zh, tex, sap, extra) => defBlock(name, zh, Object.assign({
    tex,
    hard: 0.2,
    tool: "hoe",
    opaque: false,
    render: "cutout",
    atten: 1,
    leaves: true,
    drop: () => {
      const r = Math.random();
      if (r < 0.05) return [sap, 1];
      if (r < 0.07) return ["stick", 1];
      if (name === "oak_leaves" && r < 0.075) return ["apple", 1];
      return null;
    }
  }, extra || {}));
  leaf("oak_leaves", "橡树树叶", "oak_leaves", "oak_sapling", { tint: "foliage" });
  leaf("birch_leaves", "白桦树叶", "birch_leaves", "birch_sapling");
  leaf("spruce_leaves", "云杉树叶", "spruce_leaves", "spruce_sapling");
  leaf("cherry_leaves", "樱花树叶", "cherry_leaves", "cherry_sapling");
  leaf("pale_oak_leaves", "苍白橡树树叶", "pale_oak_leaves", "oak_sapling");
  leaf("poplar_leaves_red", "杨树树叶（红）", "poplar_leaves_red", "poplar_sapling");
  leaf("poplar_leaves_yellow", "杨树树叶（黄）", "poplar_leaves_yellow", "poplar_sapling");
  leaf("poplar_leaves_orange", "杨树树叶（橙）", "poplar_leaves_orange", "poplar_sapling");
  const oreDrops = {
    coal: () => ["coal", 1],
    iron: () => ["raw_iron", 1],
    copper: () => ["raw_copper", 2 + Math.floor(Math.random() * 4)],
    gold: () => ["raw_gold", 1],
    redstone: () => ["redstone", 4 + Math.floor(Math.random() * 2)],
    lapis: () => ["lapis_lazuli", 4 + Math.floor(Math.random() * 5)],
    diamond: () => ["diamond", 1],
    emerald: () => ["emerald", 1]
  };
  const oreTier = { coal: 1, iron: 2, copper: 2, gold: 3, redstone: 3, lapis: 2, diamond: 3, emerald: 3 };
  const oreXp = { coal: 1, redstone: 2, lapis: 3, diamond: 5, emerald: 5 };
  const oreZh = { coal: "煤矿石", iron: "铁矿石", copper: "铜矿石", gold: "金矿石", redstone: "红石矿石", lapis: "青金石矿石", diamond: "钻石矿石", emerald: "绿宝石矿石" };
  for (const k in oreDrops) {
    defBlock(k + "_ore", oreZh[k], { tex: k + "_ore", hard: 3, tool: "pickaxe", tier: oreTier[k], drop: oreDrops[k], xp: oreXp[k] || 0, emit: k === "redstone" ? 0 : 0 });
    defBlock("deepslate_" + k + "_ore", "深层" + oreZh[k], { tex: "deepslate_" + k + "_ore", hard: 4.5, tool: "pickaxe", tier: oreTier[k], drop: oreDrops[k], xp: oreXp[k] || 0 });
  }
  const metalZh = { iron_block: "铁块", gold_block: "金块", diamond_block: "钻石块", copper_block: "铜块", emerald_block: "绿宝石块", coal_block: "煤炭块", redstone_block: "红石块", lapis_block: "青金石块" };
  for (const k in metalZh) defBlock(k, metalZh[k], { tex: k, hard: 5, tool: "pickaxe", tier: k === "diamond_block" || k === "gold_block" || k === "emerald_block" ? 3 : 2, blast: 6, fuel: k === "coal_block" ? 16e3 : 0, emit: 0 });
  defBlock("crafting_table", "Workbench", { tex: { top: "crafting_table_top", bottom: "oak_planks", side: "crafting_table_side", front: "crafting_table_front" }, hard: 2.5, tool: "axe", interact: "crafting", fuel: 300 });
  defBlock("furnace", "Furnace", { tex: { top: "furnace_top", side: "furnace_side", front: "furnace_front" }, hard: 3.5, tool: "pickaxe", tier: 1, interact: "furnace" });
  defBlock("lit_furnace", "燃烧中的Furnace", { tex: { top: "furnace_top", side: "furnace_side", front: "furnace_front_lit" }, hard: 3.5, tool: "pickaxe", tier: 1, interact: "furnace", emit: 13, drop: "furnace", noItem: true });
  defBlock("chest", "Chest", {
    tex: { top: "chest_top", side: "chest_side", front: "chest_front" },
    hard: 2.5,
    tool: "axe",
    interact: "chest",
    fuel: 300,
    shape: "boxes",
    opaque: false,
    be: "chest",
    boxes: () => [[1 / 16, 0, 1 / 16, 15 / 16, 14 / 16, 15 / 16]]
  });
  defBlock("tnt", "TNT", { tex: { top: "tnt_top", bottom: "tnt_bottom", side: "tnt_side" }, hard: 0, interact: "tnt" });
  defBlock("bookshelf", "书架", { tex: { top: "oak_planks", side: "bookshelf" }, hard: 1.5, tool: "axe", drop: () => ["book", 3], fuel: 300 });
  defBlock("bricks", "红砖块", { tex: "bricks", hard: 2, tool: "pickaxe", tier: 1, blast: 6 });
  defBlock("stone_bricks", "石砖", { tex: "stone_bricks", hard: 1.5, tool: "pickaxe", tier: 1, blast: 6 });
  defBlock("mossy_stone_bricks", "苔石砖", { tex: "mossy_stone_bricks", hard: 1.5, tool: "pickaxe", tier: 1, blast: 6 });
  defBlock("glowstone", "荧石", { tex: "glowstone", hard: 0.3, emit: 15, drop: () => ["glowstone_dust", 2 + Math.floor(Math.random() * 3)] });
  defBlock("moss_block", "苔藓块", { tex: "moss_block", hard: 0.1, tool: "hoe" });
  defBlock("pumpkin", "南瓜", { tex: { top: "pumpkin_top", side: "pumpkin_side" }, hard: 1, tool: "axe" });
  defBlock("melon", "西瓜", { tex: { top: "melon_top", side: "melon_side" }, hard: 1, tool: "axe", drop: () => ["melon_slice", 3 + Math.floor(Math.random() * 5)] });
  defBlock("hay_block", "干草块", { tex: { top: "hay_top", side: "hay_side" }, hard: 0.5, tool: "hoe" });
  defBlock("farmland", "耕地", { tex: { top: "farmland", side: "dirt", bottom: "dirt" }, hard: 0.6, tool: "shovel", drop: "dirt", shape: "farmland", opaque: false });
  defBlock("terracotta", "陶瓦", { tex: "terracotta", hard: 1.25, tool: "pickaxe", tier: 1 });
  const woolZh = { white: "白色", orange: "橙色", magenta: "品红色", light_blue: "淡蓝色", yellow: "黄色", lime: "黄绿色", pink: "粉红色", gray: "灰色", light_gray: "淡灰色", cyan: "青色", purple: "紫色", blue: "蓝色", brown: "棕色", green: "绿色", red: "红色", black: "黑色" };
  for (const k in woolZh) defBlock(k + "_wool", woolZh[k] + "羊毛", { tex: k + "_wool", hard: 0.8, tool: "shears", fuel: 100 });
  const slabs = { oak: ["oak_planks", "橡木", "axe"], stone: ["stone", "石头", "pickaxe"], cobblestone: ["cobblestone", "圆石", "pickaxe"], stone_brick: ["stone_bricks", "石砖", "pickaxe"], sulfur: ["sulfur", "硫磺", "pickaxe"], cinnabar: ["cinnabar", "朱砂", "pickaxe"], white_wool: ["white_wool", "白色羊毛", "shears"], sandstone: ["sandstone_side", "砂岩", "pickaxe"] };
  for (const k in slabs) {
    const [t, zh, tool] = slabs[k];
    defBlock(k + "_slab", zh + "台阶", { tex: t, shape: "slab", hard: 2, tool, tier: tool === "pickaxe" ? 1 : 0 });
    defBlock(k + "_stairs", zh + "楼梯", { tex: t, shape: "stairs", hard: 2, tool, tier: tool === "pickaxe" ? 1 : 0 });
  }
  const cross = (name, zh, tex, extra) => defBlock(name, zh, Object.assign({ shape: "cross", tex, hard: 0, replaceable: false, plant: true }, extra || {}));
  cross("short_grass", "矮草丛", "short_grass", { tint: "grass", replaceable: true, drop: () => Math.random() < 0.125 ? ["wheat_seeds", 1] : null });
  cross("fern", "蕨", "fern", { tint: "grass", replaceable: true, drop: () => Math.random() < 0.125 ? ["wheat_seeds", 1] : null });
  cross("dandelion", "蒲公英", "dandelion");
  cross("poppy", "虞美人", "poppy");
  cross("cornflower", "矢车菊", "cornflower");
  cross("allium", "绒球葱", "allium");
  cross("orange_tulip", "橙色郁金香", "orange_tulip");
  cross("oxeye_daisy", "滨菊", "oxeye_daisy");
  cross("dead_bush", "枯萎的灌木", "dead_bush", { replaceable: true, drop: () => ["stick", 1 + Math.floor(Math.random() * 2)] });
  for (const s of ["oak", "birch", "spruce", "cherry", "poplar"]) cross(s + "_sapling", { oak: "橡树", birch: "白桦", spruce: "云杉", cherry: "樱花", poplar: "杨树" }[s] + "树苗", s + "_sapling", { sapling: s });
  cross("red_mushroom", "红色蘑菇", "red_mushroom");
  cross("brown_mushroom", "棕色蘑菇", "brown_mushroom");
  cross("sugar_cane", "甘蔗", "sugar_cane");
  defBlock("cactus", "仙人掌", { tex: { top: "cactus_top", side: "cactus_side" }, hard: 0.4, opaque: false, render: "cutout", shape: "cactus" });
  cross("wheat", "小麦", "wheat_0", { noItem: true, crop: true, texFn: (f, m) => TEX["wheat_" + Math.min(3, m >> 1)], drop: (m) => m >= 7 ? [["wheat", 1], ["wheat_seeds", 1 + Math.floor(Math.random() * 3)]] : ["wheat_seeds", 1] });
  defBlock("torch", "火把", { shape: "torch", tex: "torch", hard: 0, emit: 14 });
  cross("campfire", "营火", "campfire", { emit: 15, hard: 2, tool: "axe", solid: true, drop: () => ["charcoal", 2] });
  defBlock("red_bed", "红色的床", { tex: { top: "bed_top", side: "bed_side", bottom: "oak_planks" }, shape: "bed", hard: 0.2, interact: "bed" });
  defBlock("straw_bed", "稻草床", { tex: { top: "straw_bed_top", side: "hay_side", bottom: "oak_planks" }, shape: "bed", hard: 0.2, interact: "bed" });
  defBlock("cushion", "靠垫", { tex: "cushion", shape: "cushion", hard: 0.2, tool: "shears" });
  defBlock("sulfur", "硫磺", { tex: "sulfur", hard: 1.5, tool: "pickaxe", tier: 1 });
  defBlock("cinnabar", "朱砂", { tex: "cinnabar", hard: 1.5, tool: "pickaxe", tier: 1 });
  defBlock("potent_sulfur", "强效硫磺", { tex: "potent_sulfur", hard: 1.5, tool: "pickaxe", tier: 1 });
  defBlock("polished_sulfur", "磨制硫磺", { tex: "polished_sulfur", hard: 1.5, tool: "pickaxe", tier: 1 });
  defBlock("sulfur_bricks", "硫磺砖", { tex: "sulfur_bricks", hard: 1.5, tool: "pickaxe", tier: 1 });
  defBlock("polished_cinnabar", "磨制朱砂", { tex: "polished_cinnabar", hard: 1.5, tool: "pickaxe", tier: 1 });
  defBlock("cinnabar_bricks", "朱砂砖", { tex: "cinnabar_bricks", hard: 1.5, tool: "pickaxe", tier: 1 });
  cross("sulfur_spike", "硫磺尖刺", "sulfur_spike", { hard: 1.5, tool: "pickaxe", solid: false, spike: true });
  cross("red_shrub", "红灌木", "red_shrub", { replaceable: true });
  cross("shelf_mushroom", "层架菌", "shelf_mushroom", { bounce: true });
  defBlock("creaking_heart", "嘎枝之心", { tex: { top: "pale_oak_log_top", side: "creaking_heart" }, hard: 10, tool: "axe" });
  const I = (name, zh, o) => defItem(name, zh, o);
  I("stick", "木棍", { fuel: 100 });
  I("coal", "煤炭", { fuel: 1600 });
  I("charcoal", "木炭", { fuel: 1600 });
  I("raw_iron", "粗铁");
  I("raw_gold", "粗金");
  I("raw_copper", "粗铜");
  I("iron_ingot", "铁锭");
  I("gold_ingot", "金锭");
  I("copper_ingot", "铜锭");
  I("diamond", "钻石");
  I("emerald", "绿宝石");
  I("redstone", "红石粉");
  I("lapis_lazuli", "青金石");
  I("flint", "燧石");
  I("clay_ball", "黏土球");
  I("brick", "红砖");
  I("glowstone_dust", "荧石粉");
  I("book", "书");
  I("paper", "纸");
  I("string", "线");
  I("feather", "羽毛");
  I("leather", "皮革");
  I("gunpowder", "火药");
  I("bone", "骨头");
  I("bone_meal", "骨粉");
  I("slime_ball", "黏液球");
  I("wheat", "小麦");
  I("wheat_seeds", "小麦种子");
  I("arrow", "箭");
  I("apple", "苹果", { food: [4, 2.4] });
  I("bread", "面包", { food: [5, 6] });
  I("melon_slice", "西瓜片", { food: [2, 1.2] });
  I("porkchop", "生猪排", { food: [3, 1.8] });
  I("cooked_porkchop", "熟猪排", { food: [8, 12.8] });
  I("beef", "生牛肉", { food: [3, 1.8] });
  I("cooked_beef", "牛排", { food: [8, 12.8] });
  I("chicken", "生鸡肉", { food: [2, 1.2] });
  I("cooked_chicken", "熟鸡肉", { food: [6, 7.2] });
  I("mutton", "生羊肉", { food: [2, 1.2] });
  I("cooked_mutton", "熟羊肉", { food: [6, 9.6] });
  I("rotten_flesh", "腐肉", { food: [4, 0.8] });
  I("mushroom_stew", "蘑菇煲", { food: [6, 7.2], stack: 1 });
  I("shelf_mushroom_stew", "层架菌炖菜", { food: [8, 9], stack: 1 });
  I("bucket", "铁桶", { stack: 16 });
  I("water_bucket", "水桶", { stack: 1 });
  I("lava_bucket", "熔岩桶", { stack: 1, fuel: 2e4 });
  I("flint_and_steel", "打火石", { durability: 64 });
  I("shears", "剪刀", { durability: 238, tool: { type: "shears", tier: 2, speed: 5, dmg: 1 } });
  I("bow", "弓", { durability: 384 });
  const tiers = { wooden: ["木", 1, 2, 59, 0], stone: ["石", 2, 4, 131, 1], iron: ["铁", 3, 6, 250, 2], golden: ["金", 1, 12, 32, 0], diamond: ["钻石", 4, 8, 1561, 3] };
  const kinds = { pickaxe: ["镐", 2], axe: ["斧", 7], shovel: ["锹", 2.5], hoe: ["锄", 1], sword: ["剑", 4] };
  for (const t in tiers) for (const k in kinds) {
    const [tz, tier, speed, dur, dmgAdd] = tiers[t];
    I(t + "_" + k, tz + kinds[k][0], { tool: { type: k, tier, speed, dmg: kinds[k][1] + dmgAdd + (k === "sword" || k === "axe" ? 0 : 0) }, durability: dur, fuel: t === "wooden" ? 200 : 0 });
  }
  const eggs = { pig: "猪", cow: "牛", sheep: "绵羊", chicken: "鸡", fox: "狐狸", zombie: "僵尸", skeleton: "骷髅", creeper: "苦力怕", spider: "蜘蛛", sulfur_cube: "硫磺立方", creaking: "嘎枝" };
  for (const k in eggs) I(k + "_spawn_egg", eggs[k] + "Eggs", { spawnEgg: k, creativeOnly: true });
  defineArmor();
}
const isLiquid = (id) => id === B.water || id === B.lava;
;
"use strict";
const RECIPES = [];
const SMELT = {};
function tagMatch(tag, name) {
  if (!tag) return !name;
  if (!name) return false;
  if (tag[0] !== "#") return tag === name;
  const t = tag.slice(1);
  if (t === "planks") return name.endsWith("_planks");
  if (t === "log") return name.endsWith("_log");
  if (t === "wool") return name.endsWith("_wool");
  if (t === "stone_mat") return name === "cobblestone" || name === "cobbled_deepslate";
  if (t === "coals") return name === "coal" || name === "charcoal";
  return false;
}
function shaped(pattern, key, out, n) {
  RECIPES.push({ type: "shaped", pattern, key, out, n: n || 1 });
}
function shapeless(ings, out, n) {
  RECIPES.push({ type: "shapeless", ings, out, n: n || 1 });
}
function initRecipes() {
  for (const w of ["oak", "birch", "spruce", "cherry", "pale_oak", "poplar"]) shapeless([w + "_log"], w + "_planks", 4);
  shaped(["P", "P"], { P: "#planks" }, "stick", 4);
  shaped(["PP", "PP"], { P: "#planks" }, "crafting_table");
  shaped(["CCC", "C C", "CCC"], { C: "#stone_mat" }, "furnace");
  shaped(["PPP", "P P", "PPP"], { P: "#planks" }, "chest");
  shaped(["C", "S"], { C: "#coals", S: "stick" }, "torch", 4);
  const mats = { wooden: "#planks", stone: "#stone_mat", iron: "iron_ingot", golden: "gold_ingot", diamond: "diamond" };
  for (const t in mats) {
    const X = mats[t];
    shaped(["XXX", " S ", " S "], { X, S: "stick" }, t + "_pickaxe");
    shaped(["XX", "XS", " S"], { X, S: "stick" }, t + "_axe");
    shaped(["X", "S", "S"], { X, S: "stick" }, t + "_shovel");
    shaped(["XX", " S", " S"], { X, S: "stick" }, t + "_hoe");
    shaped(["X", "X", "S"], { X, S: "stick" }, t + "_sword");
  }
  shaped(["GSG", "SGS", "GSG"], { G: "gunpowder", S: "sand" }, "tnt");
  shaped(["PPP", "BBB", "PPP"], { P: "#planks", B: "book" }, "bookshelf");
  shapeless(["paper", "paper", "paper", "leather"], "book");
  shaped(["SSS"], { S: "sugar_cane" }, "paper", 3);
  shaped(["WWW"], { W: "wheat" }, "bread");
  shaped(["WWW", "WWW", "WWW"], { W: "wheat" }, "hay_block");
  shapeless(["hay_block"], "wheat", 9);
  shaped(["BB", "BB"], { B: "brick" }, "bricks");
  shaped(["SS", "SS"], { S: "stone" }, "stone_bricks", 4);
  shaped(["SS", "SS"], { S: "sand" }, "sandstone");
  shapeless(["cobblestone", "moss_block"], "mossy_cobblestone");
  shapeless(["stone_bricks", "moss_block"], "mossy_stone_bricks");
  const blocks9 = { iron_block: "iron_ingot", gold_block: "gold_ingot", diamond_block: "diamond", copper_block: "copper_ingot", emerald_block: "emerald", coal_block: "coal", redstone_block: "redstone", lapis_block: "lapis_lazuli" };
  for (const b in blocks9) {
    shaped(["XXX", "XXX", "XXX"], { X: blocks9[b] }, b);
    shapeless([b], blocks9[b], 9);
  }
  shaped(["X X", " X "], { X: "iron_ingot" }, "bucket");
  shapeless(["iron_ingot", "flint"], "flint_and_steel");
  shaped([" X", "X "], { X: "iron_ingot" }, "shears");
  shaped(["WWW", "PPP"], { W: "#wool", P: "#planks" }, "red_bed");
  shaped(["WWW", "PPP"], { W: "wheat", P: "#planks" }, "straw_bed");
  shapeless(["white_wool", "white_wool", "feather"], "cushion", 2);
  const slabSrc = { oak: "#planks", stone: "stone", cobblestone: "cobblestone", stone_brick: "stone_bricks", sulfur: "sulfur", cinnabar: "cinnabar", white_wool: "white_wool", sandstone: "sandstone" };
  for (const k in slabSrc) {
    shaped(["XXX"], { X: slabSrc[k] }, k + "_slab", 6);
    shaped(["X  ", "XX ", "XXX"], { X: slabSrc[k] }, k + "_stairs", 4);
  }
  shaped(["XX", "XX"], { X: "sulfur" }, "polished_sulfur", 4);
  shaped(["XX", "XX"], { X: "polished_sulfur" }, "sulfur_bricks", 4);
  shaped(["XX", "XX"], { X: "cinnabar" }, "polished_cinnabar", 4);
  shaped(["XX", "XX"], { X: "polished_cinnabar" }, "cinnabar_bricks", 4);
  shapeless(["red_mushroom", "brown_mushroom"], "mushroom_stew");
  shapeless(["shelf_mushroom", "shelf_mushroom", "brown_mushroom"], "shelf_mushroom_stew");
  shapeless(["bone"], "bone_meal", 3);
  shaped(["SS", "SS"], { S: "string" }, "white_wool");
  shaped(["GG", "GG"], { G: "glowstone_dust" }, "glowstone");
  shaped([" TS", "T S", " TS"], { T: "stick", S: "string" }, "bow");
  shaped(["F", "S", "E"], { F: "flint", S: "stick", E: "feather" }, "arrow", 4);
  shaped([" S ", "SCS", "LLL"], { S: "stick", C: "#coals", L: "#log" }, "campfire");
  shaped(["CC", "CC"], { C: "clay_ball" }, "clay");
  shaped(["MMM", "MMM", "MMM"], { M: "melon_slice" }, "melon");
  const s = (a, b) => {
    SMELT[a] = b;
  };
  s("cobblestone", "stone");
  s("cobbled_deepslate", "deepslate");
  s("sand", "glass");
  s("red_sand", "glass");
  s("raw_iron", "iron_ingot");
  s("raw_gold", "gold_ingot");
  s("raw_copper", "copper_ingot");
  s("iron_ore", "iron_ingot");
  s("gold_ore", "gold_ingot");
  s("copper_ore", "copper_ingot");
  s("clay_ball", "brick");
  s("clay", "terracotta");
  s("porkchop", "cooked_porkchop");
  s("beef", "cooked_beef");
  s("chicken", "cooked_chicken");
  s("mutton", "cooked_mutton");
  for (const w of ["oak", "birch", "spruce", "cherry", "pale_oak", "poplar"]) s(w + "_log", "charcoal");
  s("cactus", "green_wool");
  s("sulfur", "polished_sulfur");
}
function matchRecipe(grid, w) {
  let minX = w, minY = w, maxX = -1, maxY = -1;
  const items = [];
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const v = grid[y * w + x];
    if (v) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      items.push(v);
    }
  }
  if (maxX < 0) return null;
  const gw = maxX - minX + 1, gh = maxY - minY + 1;
  const at = (x, y) => grid[(y + minY) * w + x + minX];
  for (const r of RECIPES) {
    if (r.type === "shapeless") {
      if (r.ings.length !== items.length) continue;
      const left = items.slice();
      let ok = true;
      for (const ing of r.ings) {
        const i = left.findIndex((n) => tagMatch(ing, n));
        if (i < 0) {
          ok = false;
          break;
        }
        left.splice(i, 1);
      }
      if (ok) return r;
    } else {
      const ph = r.pattern.length, pw = r.pattern[0].length;
      if (ph !== gh || pw !== gw) continue;
      for (const mirror of [false, true]) {
        let ok = true;
        for (let y = 0; y < ph && ok; y++) for (let x = 0; x < pw && ok; x++) {
          const ch = r.pattern[y][mirror ? pw - 1 - x : x];
          const tag = ch === " " ? null : r.key[ch];
          if (!tagMatch(tag, at(x, y))) ok = false;
        }
        if (ok) return r;
      }
    }
  }
  return null;
}
function fuelValue(name) {
  if (!name) return 0;
  const it = ITEMS[name];
  if (!it) return 0;
  if (it.fuel) return it.fuel;
  if (it.block !== void 0 && BLOCKS[it.block].fuel) return BLOCKS[it.block].fuel;
  return 0;
}
;
"use strict";
const CS = 16, CH = 384, SEA = 127;
const Y_OFF = { overworld: 64, nether: 0, end: 0 };
const dispY = (w, y) => y - (Y_OFF[w && w.dim || "overworld"] || 0);
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const idx3 = (x, y, z) => y << 8 | z << 4 | x;
const ckey = (cx, cz) => cx + "," + cz;
const DIM_GEN = {};
const DIM_INFO = {
  overworld: { zh: "主世界", sky: true, ambient: 0.025 },
  nether: { zh: "下界", sky: false, fog: 3804168, ambient: 0.16, fogNear: 0.15, fogFar: 0.75, entityLight: 0.4 },
  end: { zh: "末地", sky: false, fog: 1380382, ambient: 0.13, fogNear: 0.5, fogFar: 1 }
};
const FEATURES = [];
const BIOMES = {
  ocean: { zh: "海洋", grass: [142, 185, 113], foliage: [113, 167, 77] },
  frozen_ocean: { zh: "冻洋", grass: [128, 180, 151], foliage: [96, 161, 123], snowy: true },
  beach: { zh: "沙滩", grass: [145, 189, 89], foliage: [119, 171, 47] },
  snowy_beach: { zh: "积雪的沙滩", grass: [128, 180, 151], foliage: [96, 161, 123], snowy: true },
  plains: { zh: "平原", grass: [145, 189, 89], foliage: [119, 171, 47] },
  forest: { zh: "森林", grass: [121, 192, 90], foliage: [89, 174, 48] },
  birch_forest: { zh: "桦木森林", grass: [136, 187, 103], foliage: [107, 169, 65] },
  taiga: { zh: "针叶林", grass: [134, 183, 131], foliage: [104, 164, 100] },
  snowy_taiga: { zh: "积雪的针叶林", grass: [128, 180, 151], foliage: [96, 161, 123], snowy: true },
  snowy_plains: { zh: "雪原", grass: [128, 180, 151], foliage: [96, 161, 123], snowy: true },
  desert: { zh: "沙漠", grass: [191, 183, 85], foliage: [174, 164, 42] },
  stony_peaks: { zh: "裸岩山峰", grass: [138, 182, 113], foliage: [110, 160, 80] },
  snowy_peaks: { zh: "尖峭山峰", grass: [128, 180, 151], foliage: [96, 161, 123], snowy: true },
  cherry_grove: { zh: "樱花树林", grass: [182, 219, 97], foliage: [182, 219, 97] },
  pale_garden: { zh: "苍白之园", grass: [119, 130, 114], foliage: [135, 141, 118] },
  dappled_forest: { zh: "斑驳森林", grass: [176, 172, 84], foliage: [170, 150, 70] }
};
class Chunk {
  get meta() {
    var _a;
    return (_a = this._meta) != null ? _a : this._meta = new Uint8Array(CS * CS * CH);
  }
  constructor(cx, cz) {
    this.cx = cx;
    this.cz = cz;
    this.blocks = new Uint16Array(CS * CS * CH);
    this._meta = sxFeatures.has("memory") ? null : new Uint8Array(CS * CS * CH);
    this.light = new Uint8Array(CS * CS * CH);
    this.biome = new Array(CS * CS);
    this.meshes = null;
    this.dirty = true;
    this.modified = false;
    this.lit = false;
  }
}
class World {
  constructor(seed, saved, tiles, dim) {
    this.seed = seed | 0;
    this.sxRecent = sxFeatures.has("lookup") ? new Array(1024) : null;
    this.dim = dim || "overworld";
    this.hasSky = this.dim === "overworld";
    this.chunks = /* @__PURE__ */ new Map();
    this.saved = saved || /* @__PURE__ */ new Map();
    this.tiles = tiles || /* @__PURE__ */ new Map();
    this.nCont = new Noise(seed + 1);
    this.nMount = new Noise(seed + 2);
    this.nDetail = new Noise(seed + 3);
    this.nTemp = new Noise(seed + 4);
    this.nHum = new Noise(seed + 5);
    this.nCave1 = new Noise(seed + 6);
    this.nCave2 = new Noise(seed + 7);
    this.nCave3 = new Noise(seed + 8);
    this.nPale = new Noise(seed + 9);
    this.nSulfur = new Noise(seed + 10);
    this.nRiver = new Noise(seed + 11);
    this.nMisc = new Noise(seed + 12);
    this._last = null;
    this.scheduled = /* @__PURE__ */ new Map();
    this.tick = 0;
    this.hooks = { fallingBlock: null, dropItem: null, ignite: null, removed: null };
  }
  // ---------------- 区块访问 ----------------
  getChunk(cx, cz) {
    var _a;
    const l = this._last;
    if (l && l.cx === cx && l.cz === cz) return l;
    const index = (cx & 31) << 5 | cz & 31;
    const hit = (_a = this.sxRecent) == null ? void 0 : _a[index];
    if (hit && hit.cx === cx && hit.cz === cz) return this._last = hit;
    const c = this.chunks.get(ckey(cx, cz));
    if (c) {
      this._last = c;
      if (this.sxRecent) this.sxRecent[index] = c;
    }
    return c;
  }
  getBlock(x, y, z) {
    if (y < 0) return B.bedrock;
    if (y >= CH) return 0;
    const c = this.getChunk(x >> 4, z >> 4);
    return c ? c.blocks[idx3(x & 15, y, z & 15)] : 0;
  }
  getMeta(x, y, z) {
    var _a;
    if (y < 0 || y >= CH) return 0;
    const c = this.getChunk(x >> 4, z >> 4);
    return ((_a = c == null ? void 0 : c._meta) == null ? void 0 : _a[idx3(x & 15, y, z & 15)]) || 0;
  }
  setMeta(x, y, z, m) {
    const c = this.getChunk(x >> 4, z >> 4);
    if (!c) return;
    c.meta[idx3(x & 15, y, z & 15)] = m;
    c.modified = true;
    this.markDirty(x, y, z);
  }
  isLoaded(x, z) {
    return !!this.getChunk(x >> 4, z >> 4);
  }
  skyLight(x, y, z) {
    if (y >= CH) return this.hasSky ? 15 : 0;
    if (y < 0) return 0;
    const c = this.getChunk(x >> 4, z >> 4);
    return c ? c.light[idx3(x & 15, y, z & 15)] >> 4 : this.hasSky ? 15 : 0;
  }
  blockLight(x, y, z) {
    if (y >= CH || y < 0) return 0;
    const c = this.getChunk(x >> 4, z >> 4);
    return c ? c.light[idx3(x & 15, y, z & 15)] & 15 : 0;
  }
  markDirty(x, y, z) {
    const cx = x >> 4, cz = z >> 4, lx = x & 15, lz = z & 15;
    const c = this.getChunk(cx, cz);
    if (c) c.dirty = true;
    const m = (dx, dz) => {
      const n = this.getChunk(cx + dx, cz + dz);
      if (n) n.dirty = true;
    };
    if (lx === 0) m(-1, 0);
    if (lx === 15) m(1, 0);
    if (lz === 0) m(0, -1);
    if (lz === 15) m(0, 1);
    if (lx === 0 && lz === 0) m(-1, -1);
    if (lx === 15 && lz === 0) m(1, -1);
    if (lx === 0 && lz === 15) m(-1, 1);
    if (lx === 15 && lz === 15) m(1, 1);
  }
  // ---------------- 地形函数 ----------------
  columnInfo(x, z) {
    if (this.dim === "overworld" && typeof VWG !== "undefined" && VWG.ok && vwgInit(this.seed)) return vwgColumn(x, z);
    const r = this.columnInfoOld(x, z);
    r.h += 64;
    r.vbiome = r.biome;
    return r;
  }
  columnInfoOld(x, z) {
    let c = this.nCont.fbm2(x / 700, z / 700, 4) * 1.5;
    const d = this.nDetail.fbm2(x / 90, z / 90, 4);
    const mRaw = this.nMount.fbm2(x / 420, z / 420, 3);
    const mf = smoothstep(0.12, 0.5, mRaw);
    const ridge = 1 - Math.abs(this.nMount.n2(x / 130 + 50, z / 130 - 50));
    const a = smoothstep(-0.22, -0.05, c);
    let h;
    if (c < -0.22) h = 62 + (c + 0.22) * 90;
    else h = 62 + (c + 0.22) * 16 + a * (d * 9 + 2.5) + mf * a * (16 + 46 * ridge * ridge);
    const rv = Math.abs(this.nRiver.fbm2(x / 520, z / 520, 2));
    if (rv < 0.045 && c > -0.22 && mf < 0.6) h = lerp(h, 58.5, smoothstep(0.045, 0.012, rv) * (1 - mf));
    h = Math.floor(clamp(h, 26, 122));
    const t = this.nTemp.fbm2(x / 900, z / 900, 2) * 1.6 - (h > 90 ? (h - 90) / 40 : 0);
    const w = this.nHum.fbm2(x / 800 + 100, z / 800, 2) * 1.6;
    const pale = this.nPale.fbm2(x / 400, z / 400, 2) * 1.6;
    let biome;
    if (c < -0.22 && h < SEA) biome = t < -0.45 ? "frozen_ocean" : "ocean";
    else if (h >= 96 && mf > 0.3) biome = t < 0.25 ? "snowy_peaks" : "stony_peaks";
    else if (c < -0.13 && h <= 66) biome = t < -0.45 ? "snowy_beach" : "beach";
    else if (pale > 0.58 && t > -0.3 && t < 0.45) biome = "pale_garden";
    else if (t > 0.42) biome = w < 0.15 ? "desert" : "plains";
    else if (t < -0.45) biome = w > 0.15 ? "snowy_taiga" : "snowy_plains";
    else if (t < -0.2) biome = "taiga";
    else if (h > 74 && w > -0.05 && t > -0.05) biome = "cherry_grove";
    else if (w > 0.2 && t < 0.12) biome = "dappled_forest";
    else if (w > 0.45) biome = "birch_forest";
    else if (w > 0) biome = "forest";
    else biome = "plains";
    return { h, biome, t, w, mf };
  }
  biomeAt(x, z) {
    if (this.dim === "overworld" && typeof VWG !== "undefined" && VWG.ok && vwgInit(this.seed)) {
      const c = this.getChunk(Math.floor(x) >> 4, Math.floor(z) >> 4);
      return c ? c.biome[(Math.floor(z) & 15) * 16 + (Math.floor(x) & 15)] : vwgColumn(Math.floor(x), Math.floor(z)).vbiome;
    }
    if (this.dim !== "overworld") {
      const c = this.getChunk(Math.floor(x) >> 4, Math.floor(z) >> 4);
      return c ? c.biome[(Math.floor(z) & 15) * 16 + (Math.floor(x) & 15)] : this.dim;
    }
    return this.columnInfo(Math.floor(x), Math.floor(z)).biome;
  }
  inSulfurRegion(x, z) {
    return this.nSulfur.fbm2(x / 260, z / 260, 2) > 0.38;
  }
  // ---------------- 区块生成 ----------------
  generateChunk(cx, cz, sync) {
    if (this.dim === "overworld" && typeof VWG !== "undefined" && VWG.ok && vwgInit(this.seed)) return this.generateVanilla(cx, cz, sync);
    const key = ckey(cx, cz);
    const ch = new Chunk(cx, cz);
    const sv = this.saved.get(key);
    if (this.dim !== "overworld") {
      if (sv) {
        ch.blocks.set(sv.b);
        ch.meta.set(sv.m);
        ch.modified = true;
        if (DIM_GEN[this.dim]) DIM_GEN[this.dim](this, ch, true);
      } else if (DIM_GEN[this.dim]) DIM_GEN[this.dim](this, ch, false);
      else ch.biome.fill(this.dim);
      this.chunks.set(key, ch);
      if (this.sxRecent) this.sxRecent[(cx & 31) << 5 | cz & 31] = ch;
      this._last = null;
      this.initLight(ch);
      return ch;
    }
    const cols = new Array(18 * 18);
    for (let z = -1; z <= 16; z++) for (let x = -1; x <= 16; x++) cols[(z + 1) * 18 + x + 1] = this.columnInfo(cx * 16 + x, cz * 16 + z);
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) ch.biome[z * 16 + x] = cols[(z + 1) * 18 + x + 1].biome;
    if (sv) {
      ch.blocks.set(sv.b);
      ch.meta.set(sv.m);
      ch.modified = true;
    } else {
      this.genTerrain(ch, cols);
      this.genCaves(ch, cols);
      this.genOres(ch);
      this.genDecor(ch, cols);
      this.genTrees(ch);
      this.genStructures(ch, cols);
      for (const f of FEATURES) if (f.genChunk) f.genChunk(this, ch, cols);
    }
    this.chunks.set(key, ch);
    if (this.sxRecent) this.sxRecent[(cx & 31) << 5 | cz & 31] = ch;
    this._last = null;
    this.initLight(ch);
    return ch;
  }
  genTerrain(ch, cols) {
    const bx = ch.cx * 16, bz = ch.cz * 16, b = ch.blocks, seed = this.seed;
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const ci = cols[(z + 1) * 18 + x + 1], h = ci.h, bio = ci.biome;
      const wx = bx + x, wz = bz + z;
      let steep = 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) steep = Math.max(steep, Math.abs(cols[(z + 1 + dz) * 18 + x + 1 + dx].h - h));
      const deepTop = 14 + Math.floor(rand3(seed, wx, 3, wz) * 4);
      let top, fill, fillDepth = 3 + Math.floor(rand3(seed, wx, 5, wz) * 2);
      const under = h < SEA;
      if (bio === "desert" || bio === "beach" || bio === "snowy_beach") {
        top = B.sand;
        fill = B.sand;
        fillDepth = 4;
      } else if (bio === "stony_peaks") {
        top = B.stone;
        fill = B.stone;
      } else if (bio === "snowy_peaks") {
        top = steep > 3 ? B.stone : B.snow_block;
        fill = B.stone;
      } else if (BIOMES[bio].snowy) {
        top = B.snowy_grass;
        fill = B.dirt;
      } else {
        top = B.grass_block;
        fill = B.dirt;
      }
      if (steep >= 4 && top === B.grass_block && h > 80) {
        top = B.stone;
        fill = B.stone;
      }
      if (bio === "pale_garden" && rand3(seed, wx, 9, wz) < 0.25) top = B.moss_block;
      if (under) {
        const g = this.nMisc.n2(wx / 20, wz / 20);
        top = h < SEA - 12 ? B.gravel : g > 0.4 ? B.gravel : g < -0.5 ? B.clay : bio === "ocean" || bio === "frozen_ocean" || g > 0 ? B.sand : B.dirt;
        fill = top === B.clay ? B.clay : top === B.gravel ? B.gravel : B.sand;
        if (bio !== "ocean" && bio !== "frozen_ocean" && h >= SEA - 6 && g <= 0.4 && g >= -0.5) {
          top = B.sand;
          fill = B.dirt;
        }
      }
      for (let y = 0; y < CH; y++) {
        let id = 0;
        if (y === 0) id = B.bedrock;
        else if (y <= 3 && rand3(seed, wx, y, wz) < (4 - y) / 4) id = B.bedrock;
        else if (y < h - fillDepth) id = y < deepTop ? B.deepslate : B.stone;
        else if (y < h) id = fill;
        else if (y === h) id = top;
        else if (y <= SEA) id = y === SEA && (bio === "frozen_ocean" || BIOMES[bio].snowy && under) ? B.ice : B.water;
        b[idx3(x, y, z)] = id;
      }
      if (bio === "desert") {
        for (let y = h - 7; y < h - 4; y++) if (y > 0) b[idx3(x, y, z)] = B.sandstone;
      }
    }
  }
  genCaves(ch, cols) {
    const bx = ch.cx * 16, bz = ch.cz * 16, b = ch.blocks, n1 = this.nCave1, n2 = this.nCave2, n3 = this.nCave3;
    const SX = 5, SY = 33, cheese = new Float32Array(SX * SX * SY), spag = new Float32Array(SX * SX * SY);
    const sulfurCol = [];
    for (let gz = 0; gz < SX; gz++) for (let gx = 0; gx < SX; gx++) for (let gy = 0; gy < SY; gy++) {
      const wx = bx + gx * 4, wy = gy * 4, wz = bz + gz * 4, i = (gz * SX + gx) * SY + gy;
      cheese[i] = n1.n3(wx / 56, wy / 30, wz / 56);
      spag[i] = Math.abs(n2.n3(wx / 44, wy / 24, wz / 44)) + Math.abs(n3.n3(wx / 44, wy / 24, wz / 44));
    }
    const samp = (arr, x, y, z) => {
      const i = ((z >> 2) * SX + (x >> 2)) * SY + (y >> 2), j = i + SX * SY;
      const tx = (x & 3) * 0.25, ty = (y & 3) * 0.25, tz = (z & 3) * 0.25;
      const upper = Math.min(1, 32 - (y >> 2)), k = i + upper, m = j + upper;
      return lerp(
        lerp(lerp(arr[i], arr[i + SY], tx), lerp(arr[j], arr[j + SY], tx), tz),
        lerp(lerp(arr[k], arr[k + SY], tx), lerp(arr[m], arr[m + SY], tx), tz),
        ty
      );
    };
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const ci = cols[(z + 1) * 18 + x + 1], h = ci.h, wx = bx + x, wz = bz + z;
      const sulfur = this.inSulfurRegion(wx, wz);
      sulfurCol.push(sulfur);
      const wet = h < SEA + 3;
      const maxY = wet ? h - 7 : h;
      for (let y = 5; y <= maxY; y++) {
        const i = idx3(x, y, z), id = b[i];
        if (id === B.bedrock || id === B.water) continue;
        const nearTop = Math.max(0, y - (h - 10));
        let thr = 0.6 + nearTop * 0.06;
        if (sulfur && y > 12 && y < 58) thr = 0.42;
        const cv = samp(cheese, x, y, z), sv = samp(spag, x, y, z);
        if (cv > thr || sv < 0.075 - nearTop * 4e-3) b[i] = y <= 10 ? B.lava : 0;
      }
      if (sulfur) {
        for (let y = 10; y < Math.min(60, h - 6); y++) {
          const i = idx3(x, y, z), id = b[i];
          if (id !== B.stone && id !== B.deepslate) continue;
          const band = (Math.floor((y + this.nMisc.n2(wx / 12, wz / 12) * 3) / 2) % 4 + 4) % 4;
          b[i] = band === 0 ? B.cinnabar : B.sulfur;
        }
      }
    }
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      if (!sulfurCol[z * 16 + x]) continue;
      const wx = bx + x, wz = bz + z;
      for (let y = 12; y < 58; y++) {
        const i = idx3(x, y, z);
        if (b[i] !== 0) continue;
        const below = b[idx3(x, y - 1, z)], above = y < CH - 1 ? b[idx3(x, y + 1, z)] : 0;
        const r = rand3(this.seed, wx, y, wz);
        if ((below === B.sulfur || below === B.cinnabar || below === B.stone) && y < 30 && this.nMisc.n3(wx / 9, y / 9, wz / 9) > 0.35) {
          b[idx3(x, y - 1, z)] = B.potent_sulfur;
          b[i] = B.water;
        } else if ((below === B.sulfur || below === B.cinnabar) && r < 0.07) b[i] = B.sulfur_spike;
        else if ((above === B.sulfur || above === B.cinnabar) && r > 0.93) b[i] = B.sulfur_spike;
      }
    }
  }
  genOres(ch) {
    const r = mulberry32(hash3(this.seed, ch.cx, 999, ch.cz)), b = ch.blocks;
    const bio = ch.biome[8 * 16 + 8];
    const ores = [
      ["coal", 18, 5, 120, 9],
      ["iron", 12, 5, 72, 6],
      ["copper", 8, 20, 80, 8],
      ["gold", 3, 5, 32, 6],
      ["redstone", 5, 5, 16, 6],
      ["lapis", 2, 5, 30, 5],
      ["diamond", 2, 5, 16, 5]
    ];
    if (bio === "stony_peaks" || bio === "snowy_peaks") ores.push(["emerald", 6, 30, 120, 1]);
    for (const [k, count, y0, y1, size] of ores) {
      for (let n = 0; n < count; n++) {
        let x = Math.floor(r() * 16), y = y0 + Math.floor(r() * (y1 - y0)), z = Math.floor(r() * 16);
        for (let s = 0; s < size; s++) {
          if (x >= 0 && x < 16 && z >= 0 && z < 16 && y > 0 && y < CH) {
            const i = idx3(x, y, z);
            if (b[i] === B.stone) b[i] = B[k + "_ore"];
            else if (b[i] === B.deepslate) b[i] = B["deepslate_" + k + "_ore"];
          }
          const d = Math.floor(r() * 6);
          x += DIRS[d][0];
          y += DIRS[d][1];
          z += DIRS[d][2];
        }
      }
    }
    for (let n = 0; n < 6; n++) {
      const id = n % 2 ? B.gravel : B.dirt;
      let x = Math.floor(r() * 16), y = 10 + Math.floor(r() * 60), z = Math.floor(r() * 16);
      for (let s = 0; s < 20; s++) {
        if (x >= 0 && x < 16 && z >= 0 && z < 16 && b[idx3(x, y, z)] === B.stone) b[idx3(x, y, z)] = id;
        const d = Math.floor(r() * 6);
        x += DIRS[d][0];
        y += DIRS[d][1];
        z += DIRS[d][2];
      }
    }
  }
  surfaceY(ch, x, z) {
    for (let y = CH - 1; y > 0; y--) {
      const id = ch.blocks[idx3(x, y, z)];
      if (id !== 0) return y;
    }
    return 0;
  }
  genDecor(ch, cols) {
    const b = ch.blocks, seed = this.seed, bx = ch.cx * 16, bz = ch.cz * 16;
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const ci = cols[(z + 1) * 18 + x + 1], bio = ci.biome, wx = bx + x, wz = bz + z;
      const y = ci.h;
      if (y + 1 >= CH) continue;
      const g = b[idx3(x, y, z)], above = idx3(x, y + 1, z);
      if (b[above] !== 0) continue;
      const r = rand3(seed, wx, 77, wz), r2 = rand3(seed, wx, 78, wz);
      const flowerN = this.nMisc.n2(wx / 30, wz / 30);
      if (g === B.grass_block || g === B.moss_block) {
        if (bio === "plains") {
          if (r < 0.28) b[above] = B.short_grass;
          else if (r < 0.31 + Math.max(0, flowerN) * 0.08) b[above] = [B.dandelion, B.poppy, B.oxeye_daisy, B.cornflower][Math.floor(r2 * 4)];
          else if (r > 0.9995) b[above] = B.pumpkin;
        } else if (bio === "forest" || bio === "birch_forest") {
          if (r < 0.2) b[above] = B.short_grass;
          else if (r < 0.23) b[above] = [B.dandelion, B.poppy, B.allium, B.orange_tulip][Math.floor(r2 * 4)];
          else if (r < 0.232) b[above] = r2 < 0.5 ? B.red_mushroom : B.brown_mushroom;
        } else if (bio === "taiga") {
          if (r < 0.18) b[above] = B.fern;
          else if (r < 0.24) b[above] = B.short_grass;
          else if (r < 0.245) b[above] = B.brown_mushroom;
        } else if (bio === "cherry_grove") {
          if (r < 0.2) b[above] = B.short_grass;
          else if (r < 0.24) b[above] = [B.allium, B.oxeye_daisy, B.dandelion][Math.floor(r2 * 3)];
        } else if (bio === "pale_garden") {
          if (r < 0.08) b[above] = B.short_grass;
          else if (r < 0.085) b[above] = B.brown_mushroom;
        } else if (bio === "dappled_forest") {
          if (r < 0.14) b[above] = B.short_grass;
          else if (r < 0.2) b[above] = B.red_shrub;
          else if (r < 0.22) b[above] = B.fern;
          else if (r < 0.23) b[above] = B.brown_mushroom;
        } else if (r < 0.15) b[above] = B.short_grass;
        if (y === SEA && r2 > 0.9 && b[above] === 0 || y === SEA && r2 > 0.9 && b[above] === B.short_grass) {
          let wet = false;
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, nz = z + dz;
            if (nx >= 0 && nx < 16 && nz >= 0 && nz < 16 && b[idx3(nx, y, nz)] === B.water) wet = true;
          }
          if (wet) {
            const hh = 1 + Math.floor(r * 30) % 3;
            for (let k = 1; k <= hh; k++) b[idx3(x, y + k, z)] = B.sugar_cane;
          }
        }
      } else if (g === B.sand && bio === "desert") {
        if (r < 6e-3 && x > 0 && x < 15 && z > 0 && z < 15) {
          const hh = 1 + Math.floor(r2 * 3);
          for (let k = 1; k <= hh; k++) b[idx3(x, y + k, z)] = B.cactus;
        } else if (r < 0.014) b[above] = B.dead_bush;
      } else if (g === B.sand && y === SEA && r2 > 0.92) {
        let wet = false;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, nz = z + dz;
          if (nx >= 0 && nx < 16 && nz >= 0 && nz < 16 && b[idx3(nx, y, nz)] === B.water) wet = true;
        }
        if (wet) {
          const hh = 1 + Math.floor(r * 30) % 3;
          for (let k = 1; k <= hh; k++) b[idx3(x, y + k, z)] = B.sugar_cane;
        }
      }
    }
  }
  treeCount(bio, r) {
    switch (bio) {
      case "forest":
        return 7 + Math.floor(r * 3);
      case "birch_forest":
        return 7;
      case "taiga":
        return 7;
      case "snowy_taiga":
        return 5;
      case "cherry_grove":
        return 3;
      case "pale_garden":
        return 7;
      case "dappled_forest":
        return 6;
      case "plains":
        return r < 0.15 ? 1 : 0;
      case "snowy_plains":
        return r < 0.08 ? 1 : 0;
      default:
        return 0;
    }
  }
  genTrees(ch) {
    for (let ncx = ch.cx - 1; ncx <= ch.cx + 1; ncx++) for (let ncz = ch.cz - 1; ncz <= ch.cz + 1; ncz++) {
      const r = mulberry32(hash3(this.seed, ncx, 4242, ncz));
      const cinfo = this.columnInfo(ncx * 16 + 8, ncz * 16 + 8);
      const n = this.treeCount(cinfo.biome, r());
      for (let i = 0; i < n; i++) {
        const lx = Math.floor(r() * 16), lz = Math.floor(r() * 16), rr = r(), seedT = Math.floor(r() * 1e9);
        const wx = ncx * 16 + lx, wz = ncz * 16 + lz;
        const info = this.columnInfo(wx, wz);
        if (info.h < SEA || info.h > CH - 24) continue;
        const bio = info.biome;
        if (bio === "desert" || bio === "beach" || bio === "ocean" || bio === "stony_peaks" || bio === "snowy_peaks" || bio === "snowy_beach" || bio === "frozen_ocean") continue;
        if (ncx === ch.cx && ncz === ch.cz) {
          const gid = ch.blocks[idx3(lx, info.h, lz)];
          if (gid !== B.grass_block && gid !== B.snowy_grass && gid !== B.moss_block && gid !== B.dirt) continue;
        }
        let type = "oak";
        if (bio === "birch_forest") type = "birch";
        else if (bio === "forest") type = rr < 0.2 ? "birch" : "oak";
        else if (bio === "taiga" || bio === "snowy_taiga" || bio === "snowy_plains") type = "spruce";
        else if (bio === "cherry_grove") type = "cherry";
        else if (bio === "pale_garden") type = "pale_oak";
        else if (bio === "dappled_forest") type = rr < 0.7 ? "poplar" : "oak";
        this.placeTree(ch, type, wx, info.h + 1, wz, mulberry32(seedT));
      }
    }
  }
  // 只在目标区块 ch 内落方块（跨区块的树由各区块分别画出自己那一部分）
  placeTree(ch, type, x0, y0, z0, r, force, planted = false) {
    const bx = ch.cx * 16, bz = ch.cz * 16;
    const set = (x, y, z, id, leaf) => {
      const lx = x - bx, lz = z - bz;
      if (lx < 0 || lx > 15 || lz < 0 || lz > 15 || y < 1 || y >= CH) return;
      const i = idx3(lx, y, lz), cur = ch.blocks[i];
      if (leaf) {
        if (cur === 0 || BLOCKS[cur].replaceable && cur !== B.water) ch.blocks[i] = id;
      } else if (cur === 0 || BLOCKS[cur].leaves || BLOCKS[cur].replaceable || BLOCKS[cur].sapling || force) ch.blocks[i] = id;
    };
    const setDirt = (x, y, z) => {
      const lx = x - bx, lz = z - bz;
      if (lx >= 0 && lx < 16 && lz >= 0 && lz < 16 && y > 0) {
        const i = idx3(lx, y, lz);
        if (ch.blocks[i] === B.grass_block || ch.blocks[i] === B.snowy_grass || ch.blocks[i] === B.moss_block) ch.blocks[i] = B.dirt;
      }
    };
    const blob2 = (cx, cy, cz, rx, ry, rz, id, chance) => {
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) for (let z = -rz; z <= rz; z++) {
        const d = x * x / (rx * rx + 0.3) + y * y / (ry * ry + 0.3) + z * z / (rz * rz + 0.3);
        if (d <= 1 && r() < (chance || 0.95)) set(cx + x, cy + y, cz + z, id, true);
      }
    };
    setDirt(x0, y0 - 1, z0);
    if (type === "oak" && (planted || this.sxOakVersion === 1)) {
      const clear = r() < 0.82 ? 2 : 3, clipped = x0 + z0 & 1 ? 3 : 1;
      for (let y = 0; y < clear + 3; y++) set(x0, y0 + y, z0, B.oak_log);
      for (let layer = 0; layer < 4; layer++) {
        const radius = layer < 2 ? 2 : 1;
        const omit = Math.floor(4 * r());
        for (let dx = -radius; dx <= radius; dx++) for (let dz = -radius; dz <= radius; dz++) {
          if (!dx && !dz && layer < 3) continue;
          if (Math.abs(dx) === radius && Math.abs(dz) === radius) {
            const corner = (dx > 0 ? 1 : 0) + (dz > 0 ? 2 : 0);
            if (layer === 3 || layer < 2 && (corner === clipped || corner === (clipped ^ 3)) || corner === omit || layer === 2 && (corner === (omit ^ 3) || r() < 0.72) || r() < 0.24) continue;
          }
          set(x0 + dx, y0 + clear + layer, z0 + dz, B.oak_leaves, true);
        }
      }
    } else if (type === "oak" || type === "birch") {
      const hgt = (type === "birch" ? 5 : 4) + Math.floor(r() * 3), L = B[type + "_leaves"];
      for (let y = 0; y < hgt; y++) set(x0, y0 + y, z0, B[type + "_log"]);
      const top = y0 + hgt;
      for (let y = top - 3; y <= top; y++) {
        const rad = y >= top - 1 ? 1 : 2;
        for (let x = -rad; x <= rad; x++) for (let z = -rad; z <= rad; z++) {
          if (Math.abs(x) === rad && Math.abs(z) === rad && (y === top || r() < 0.5)) continue;
          if (x === 0 && z === 0 && y < top) continue;
          set(x0 + x, y, z0 + z, L, true);
        }
      }
    } else if (type === "spruce") {
      const hgt = 6 + Math.floor(r() * 4), L = B.spruce_leaves;
      for (let y = 0; y < hgt; y++) set(x0, y0 + y, z0, B.spruce_log);
      let rad = 0;
      for (let y = y0 + hgt + 1; y >= y0 + 2; y--) {
        for (let x = -rad; x <= rad; x++) for (let z = -rad; z <= rad; z++) {
          if (Math.abs(x) + Math.abs(z) > rad + (rad > 1 ? 1 : 0)) continue;
          if (x === 0 && z === 0 && y < y0 + hgt) continue;
          set(x0 + x, y, z0 + z, L, true);
        }
        rad = rad >= 3 || rad >= 2 && r() < 0.5 ? 1 : rad + 1;
      }
    } else if (type === "cherry") {
      const hgt = 4 + Math.floor(r() * 2);
      for (let y = 0; y < hgt; y++) set(x0, y0 + y, z0, B.cherry_log);
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const d = dirs[Math.floor(r() * 4)];
      const bxE = x0 + d[0] * 2, bzE = z0 + d[1] * 2;
      set(x0 + d[0], y0 + hgt - 1, z0 + d[1], B.cherry_log);
      set(bxE, y0 + hgt, bzE, B.cherry_log);
      blob2(x0, y0 + hgt + 1, z0, 3, 2, 3, B.cherry_leaves, 0.9);
      blob2(bxE, y0 + hgt + 2, bzE, 2, 1, 2, B.cherry_leaves, 0.9);
      for (let i = 0; i < 6; i++) {
        const hx = x0 + Math.floor(r() * 7) - 3, hz = z0 + Math.floor(r() * 7) - 3;
        set(hx, y0 + hgt - 1, hz, B.cherry_leaves, true);
      }
    } else if (type === "pale_oak") {
      const hgt = 6 + Math.floor(r() * 3);
      const heart = r() < 0.12 ? Math.floor(r() * 3) + 2 : -1;
      for (let y = 0; y < hgt; y++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        set(x0 + dx, y0 + y, z0 + dz, y === heart && dx === 0 && dz === 0 ? B.creaking_heart : B.pale_oak_log, false);
      }
      for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) setDirt(x0 + dx, y0 - 1, z0 + dz);
      blob2(x0, y0 + hgt, z0, 4, 2, 4, B.pale_oak_leaves, 0.92);
      for (let i = 0; i < 10; i++) {
        const hx = x0 + Math.floor(r() * 9) - 4, hz = z0 + Math.floor(r() * 9) - 4;
        const len = 1 + Math.floor(r() * 3);
        for (let k = 0; k < len; k++) set(hx, y0 + hgt - 2 - k, hz, B.pale_oak_leaves, true);
      }
    } else if (type === "poplar") {
      const hgt = 7 + Math.floor(r() * 4);
      const L = [B.poplar_leaves_red, B.poplar_leaves_yellow, B.poplar_leaves_orange][Math.floor(r() * 3)];
      for (let y = 0; y < hgt; y++) set(x0, y0 + y, z0, B.poplar_log);
      const top = y0 + hgt + 1, bottom = y0 + 3;
      for (let y = bottom; y <= top; y++) {
        const t = (y - bottom) / (top - bottom);
        const rad = t > 0.85 ? 0 : t > 0.2 && t < 0.7 ? 2 : 1;
        for (let x = -rad; x <= rad; x++) for (let z = -rad; z <= rad; z++) {
          if (rad === 2 && Math.abs(x) === 2 && Math.abs(z) >= 1) continue;
          if (rad === 2 && Math.abs(z) === 2 && Math.abs(x) >= 1) continue;
          if (x === 0 && z === 0 && y < y0 + hgt) continue;
          if (rad > 0 && r() < 0.08) continue;
          set(x0 + x, y, z0 + z, L, true);
        }
      }
      if (r() < 0.6) {
        const d = DIRS[Math.floor(r() * 4) < 2 ? Math.floor(r() * 2) : 4 + Math.floor(r() * 2)];
        set(x0 + d[0], y0 + 1 + Math.floor(r() * 2), z0 + d[2], B.shelf_mushroom, true);
      }
    }
  }
  genStructures(ch, cols) {
    const ci = cols[(8 + 1) * 18 + 8 + 1];
    const r = mulberry32(hash3(this.seed, ch.cx, 31337, ch.cz));
    if (ci.biome !== "dappled_forest" || r() > 0.06 || ci.h < SEA) return;
    const y = ci.h + 1, b = ch.blocks;
    for (let x = 4; x <= 12; x++) for (let z = 4; z <= 12; z++) {
      if ((x - 8) * (x - 8) + (z - 8) * (z - 8) > 18) continue;
      for (let yy = y; yy < y + 6; yy++) if (b[idx3(x, yy, z)] !== B.poplar_log) b[idx3(x, yy, z)] = 0;
      b[idx3(x, y - 1, z)] = r() < 0.3 ? B.coarse_dirt || B.dirt : B.grass_block;
    }
    b[idx3(8, y, 8)] = B.campfire;
    b[idx3(10, y, 7)] = B.straw_bed;
    b[idx3(10, y, 8)] = B.straw_bed;
    b[idx3(6, y, 9)] = B.cushion;
    b[idx3(7, y, 11)] = B.cushion;
    b[idx3(6, y, 6)] = B.oak_log;
    b[idx3(11, y, 10)] = B.oak_log;
    b[idx3(9, y, 5)] = B.chest;
    ch.meta[idx3(9, y, 5)] = 0;
    const wx = ch.cx * 16 + 9, wz = ch.cz * 16 + 5;
    const loot = ["bread", "apple", "string", "stick", "coal", "iron_ingot", "wheat_seeds", "feather", "leather", "shelf_mushroom", "poplar_sapling", "cooked_mutton"];
    const items = new Array(27).fill(null);
    for (let i = 0; i < 6; i++) {
      const n = loot[Math.floor(r() * loot.length)];
      items[Math.floor(r() * 27)] = { id: n, n: 1 + Math.floor(r() * 4) };
    }
    const k = wx + "," + y + "," + wz;
    if (!this.tiles.has(k)) this.tiles.set(k, { type: "chest", items });
  }
  // ---------------- 光照 ----------------
  initLight(ch) {
    const b = ch.blocks, L = ch.light;
    let maxTop = 0;
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      let l = this.hasSky ? 15 : 0;
      for (let y = CH - 1; y >= 0; y--) {
        const i = idx3(x, y, z), d = BLOCKS[b[i]];
        if (d.opaque) {
          l = 0;
        } else if (d.atten) l = Math.max(0, l - d.atten);
        if (l < 15 && y > maxTop) maxTop = y;
        L[i] = l << 4 | d.emit;
        if (l === 0 && d.opaque) {
          for (let yy = y - 1; yy >= 0; yy--) {
            const j = idx3(x, yy, z);
            L[j] = BLOCKS[b[j]].emit;
          }
          break;
        }
      }
    }
    const skyQ = [], blkQ = [];
    const bx = ch.cx * 16, bz = ch.cz * 16;
    for (let y = 0; y <= Math.min(CH - 1, maxTop + 1); y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const i = idx3(x, y, z), s = L[i] >> 4;
      if (L[i] & 15) blkQ.push(bx + x, y, bz + z);
      if (s < 2) continue;
      let need = false;
      if (x > 0 && L[i - 1] >> 4 < s - 1 && !BLOCKS[b[i - 1]].opaque) need = true;
      else if (x < 15 && L[i + 1] >> 4 < s - 1 && !BLOCKS[b[i + 1]].opaque) need = true;
      else if (z > 0 && L[i - 16] >> 4 < s - 1 && !BLOCKS[b[i - 16]].opaque) need = true;
      else if (z < 15 && L[i + 16] >> 4 < s - 1 && !BLOCKS[b[i + 16]].opaque) need = true;
      else if (x === 0 || x === 15 || z === 0 || z === 15) need = true;
      if (need) skyQ.push(bx + x, y, bz + z);
    }
    const nb = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dx, dz] of nb) {
      const n = this.getChunk(ch.cx + dx, ch.cz + dz);
      if (!n) continue;
      let high = n.blocks.length - 1;
      while (high >= 0 && n.blocks[high] === 0) high--;
      const edgeEnd = Math.min(CH, Math.max(maxTop, high >> 8) + 2);
      for (let y = 0; y < edgeEnd; y++) for (let k = 0; k < 16; k++) {
        const lx = dx === -1 ? 15 : dx === 1 ? 0 : k, lz = dz === -1 ? 15 : dz === 1 ? 0 : k;
        const v = n.light[idx3(lx, y, lz)];
        const wx = n.cx * 16 + lx, wz = n.cz * 16 + lz;
        if (v >> 4 > 1) skyQ.push(wx, y, wz);
        if ((v & 15) > 1) blkQ.push(wx, y, wz);
      }
      n.dirty = true;
    }
    this.lightAdd(skyQ, 1);
    this.lightAdd(blkQ, 0);
    ch.lit = true;
    ch.dirty = true;
  }
  getL(x, y, z, sky) {
    const c = this.getChunk(x >> 4, z >> 4);
    if (!c) return 0;
    const v = c.light[idx3(x & 15, y, z & 15)];
    return sky ? v >> 4 : v & 15;
  }
  setL(c, i, sky, v) {
    c.light[i] = sky ? c.light[i] & 15 | v << 4 : c.light[i] & 240 | v;
  }
  lightAdd(q, sky) {
    let p = 0;
    while (p < q.length) {
      const x = q[p++], y = q[p++], z = q[p++];
      const c0 = this.getChunk(x >> 4, z >> 4);
      if (!c0) continue;
      const v0 = c0.light[idx3(x & 15, y, z & 15)], L = sky ? v0 >> 4 : v0 & 15;
      if (L <= 1) continue;
      for (let d = 0; d < 6; d++) {
        const nx = x + DIRS[d][0], ny = y + DIRS[d][1], nz = z + DIRS[d][2];
        if (ny < 0 || ny >= CH) continue;
        const c = this.getChunk(nx >> 4, nz >> 4);
        if (!c) continue;
        const i = idx3(nx & 15, ny, nz & 15), def = BLOCKS[c.blocks[i]];
        if (def.opaque) continue;
        let nl = L - 1 - def.atten;
        if (sky && d === 3 && L === 15 && def.atten === 0) nl = 15;
        const cur = sky ? c.light[i] >> 4 : c.light[i] & 15;
        if (cur < nl) {
          this.setL(c, i, sky, nl);
          c.dirty = true;
          this.markDirty(nx, ny, nz);
          q.push(nx, ny, nz);
        }
      }
    }
    if (q.length > 2e5) q.length = 0;
  }
  lightRemove(x, y, z, sky, addQ) {
    const c0 = this.getChunk(x >> 4, z >> 4);
    if (!c0) return;
    const i0 = idx3(x & 15, y, z & 15);
    const old = sky ? c0.light[i0] >> 4 : c0.light[i0] & 15;
    if (old === 0) return;
    this.setL(c0, i0, sky, 0);
    const rq = [x, y, z, old], readd = [];
    let p = 0;
    while (p < rq.length) {
      const cx = rq[p++], cy = rq[p++], cz = rq[p++], L = rq[p++];
      for (let d = 0; d < 6; d++) {
        const nx = cx + DIRS[d][0], ny = cy + DIRS[d][1], nz = cz + DIRS[d][2];
        if (ny < 0 || ny >= CH) continue;
        const c = this.getChunk(nx >> 4, nz >> 4);
        if (!c) continue;
        const i = idx3(nx & 15, ny, nz & 15);
        const nl = sky ? c.light[i] >> 4 : c.light[i] & 15;
        if (nl === 0) continue;
        if (nl < L || sky && d === 3 && L === 15 && nl === 15) {
          this.setL(c, i, sky, 0);
          c.dirty = true;
          this.markDirty(nx, ny, nz);
          rq.push(nx, ny, nz, nl);
          if (!sky && BLOCKS[c.blocks[i]].emit) readd.push(nx, ny, nz);
        } else addQ.push(nx, ny, nz);
      }
    }
    for (let k = 0; k < readd.length; k += 3) {
      const c = this.getChunk(readd[k] >> 4, readd[k + 2] >> 4), i = idx3(readd[k] & 15, readd[k + 1], readd[k + 2] & 15);
      this.setL(c, i, false, BLOCKS[c.blocks[i]].emit);
      addQ.push(readd[k], readd[k + 1], readd[k + 2]);
    }
  }
  updateLight(x, y, z) {
    const c = this.getChunk(x >> 4, z >> 4);
    if (!c) return;
    const i = idx3(x & 15, y, z & 15), def = BLOCKS[c.blocks[i]];
    for (const sky of [1, 0]) {
      const addQ = [];
      this.lightRemove(x, y, z, sky, addQ);
      if (!sky && def.emit) {
        this.setL(c, i, 0, def.emit);
        addQ.push(x, y, z);
      }
      for (let d = 0; d < 6; d++) {
        const nx = x + DIRS[d][0], ny = y + DIRS[d][1], nz = z + DIRS[d][2];
        if (ny < 0) continue;
        if (ny >= CH) {
          if (sky && !def.opaque && this.hasSky) {
            this.setL(c, i, 1, 15);
            addQ.push(x, y, z);
          }
          continue;
        }
        if (this.getL(nx, ny, nz, sky) > 0) addQ.push(nx, ny, nz);
      }
      this.lightAdd(addQ, sky);
    }
    this.markDirty(x, y, z);
  }
  // ---------------- 方块修改 ----------------
  setBlock(x, y, z, id, meta, opts) {
    if (y < 0 || y >= CH) return false;
    const c = this.getChunk(x >> 4, z >> 4);
    if (!c) return false;
    const i = idx3(x & 15, y, z & 15), old = c.blocks[i];
    c.blocks[i] = id;
    c.meta[i] = meta || 0;
    c.modified = true;
    c.dirty = true;
    this.markDirty(x, y, z);
    const od = BLOCKS[old], nd = BLOCKS[id];
    if (od.opaque !== nd.opaque || od.emit !== nd.emit || od.atten !== nd.atten) this.updateLight(x, y, z);
    if (old !== id) {
      const k = x + "," + y + "," + z;
      if (this.tiles.has(k) && !(opts && opts.keepTile)) {
        const t = this.tiles.get(k);
        if (this.hooks.removed) this.hooks.removed(x, y, z, t);
        this.tiles.delete(k);
      }
    }
    if (!(opts && opts.noUpdate)) {
      this.blockUpdate(x, y, z);
      for (const d of DIRS) this.blockUpdate(x + d[0], y + d[1], z + d[2]);
    }
    return true;
  }
  schedule(x, y, z, delay) {
    const k = x + "," + y + "," + z;
    const t = this.tick + delay;
    if (!this.scheduled.has(k) || this.scheduled.get(k) > t) this.scheduled.set(k, t);
  }
  // 邻居变化时的即时规则
  blockUpdate(x, y, z) {
    if (y < 0 || y >= CH) return;
    const id = this.getBlock(x, y, z);
    if (!id) return;
    const d = BLOCKS[id];
    for (const f of FEATURES) if (f.blockUpdate && f.blockUpdate(this, x, y, z, id)) return;
    if (isLiquid(id)) {
      this.schedule(x, y, z, id === B.water ? 5 : 30);
      return;
    }
    const below = this.getBlock(x, y - 1, z), bd = BLOCKS[below];
    if (d.gravity && (below === 0 || isLiquid(below) || bd.replaceable && !bd.solid)) {
      this.schedule(x, y, z, 2);
      return;
    }
    if (d.shape === "cross" || d.shape === "torch" || id === B.cactus) {
      let ok = true;
      if (d.spike) ok = true;
      else if (id === B.shelf_mushroom) ok = true;
      else if (id === B.sugar_cane) ok = below === B.sugar_cane || below === B.grass_block || below === B.dirt || below === B.sand;
      else if (id === B.cactus) ok = below === B.cactus || below === B.sand || below === B.red_sand;
      else if (id === B.dead_bush) ok = below === B.sand || below === B.red_sand || below === B.dirt || below === B.terracotta;
      else if (d.crop) ok = below === B.farmland;
      else if (id === B.torch && this.getMeta(x, y, z) & 7) ok = this.torchWallSolid(x, y, z);
      else if (id === B.torch && this.getMeta(x, y, z) & 7) ok = this.torchWallSolid(x, y, z);
      else if (id === B.torch || id === B.campfire) ok = bd.solid;
      else ok = below === B.grass_block || below === B.dirt || below === B.farmland || below === B.moss_block || below === B.snowy_grass || below === B.mycelium;
      if (!ok) this.schedule(x, y, z, 1);
    }
    if (id === B.farmland) {
      const a = BLOCKS[this.getBlock(x, y + 1, z)];
      if (a.opaque) this.setBlock(x, y, z, B.dirt);
    }
  }
  runScheduled() {
    if (!this.scheduled.size) return;
    const due = [];
    for (const [k, t] of this.scheduled) if (t <= this.tick) due.push(k);
    for (const k of due) {
      this.scheduled.delete(k);
      const [x, y, z] = k.split(",").map(Number);
      if (!this.isLoaded(x, z)) continue;
      this.scheduledTick(x, y, z);
    }
  }
  scheduledTick(x, y, z) {
    const id = this.getBlock(x, y, z), d = BLOCKS[id];
    for (const f of FEATURES) if (f.scheduledTick && f.scheduledTick(this, x, y, z, id)) return;
    if (isLiquid(id)) {
      this.liquidTick(x, y, z, id);
      return;
    }
    const below = this.getBlock(x, y - 1, z), bd = BLOCKS[below];
    if (d.gravity && (below === 0 || isLiquid(below) || bd.replaceable && !bd.solid)) {
      this.setBlock(x, y, z, 0);
      if (this.hooks.fallingBlock) this.hooks.fallingBlock(x, y, z, id);
      return;
    }
    if (d.shape === "cross" || d.shape === "torch" || id === B.cactus) {
      this.blockUpdateCheckSupport(x, y, z, id);
    }
  }
  blockUpdateCheckSupport(x, y, z, id) {
    const d = BLOCKS[id], below = this.getBlock(x, y - 1, z), bd = BLOCKS[below];
    let ok;
    if (d.spike || id === B.shelf_mushroom) ok = true;
    else if (id === B.sugar_cane) ok = below === B.sugar_cane || below === B.grass_block || below === B.dirt || below === B.sand;
    else if (id === B.cactus) ok = below === B.cactus || below === B.sand || below === B.red_sand;
    else if (id === B.dead_bush) ok = below === B.sand || below === B.red_sand || below === B.dirt || below === B.terracotta;
    else if (d.crop) ok = below === B.farmland;
    else if (id === B.torch && this.getMeta(x, y, z) & 7) ok = this.torchWallSolid(x, y, z);
    else if (id === B.torch || id === B.campfire) ok = bd.solid;
    else ok = below === B.grass_block || below === B.dirt || below === B.farmland || below === B.moss_block || below === B.snowy_grass;
    if (!ok) this.breakBlock(x, y, z, true);
  }
  // 墙上火把所贴的方块是否还在
  torchWallSolid(x, y, z) {
    const m = this.getMeta(x, y, z) & 7, d = [[-1, 0], [1, 0], [0, -1], [0, 1]][m - 1];
    const id = this.getBlock(x + d[0], y, z + d[1]);
    return !!id && BLOCKS[id].solid && BLOCKS[id].shape === "cube";
  }
  breakBlock(x, y, z, drop, toolTier) {
    const id = this.getBlock(x, y, z), meta = this.getMeta(x, y, z);
    if (!id) return;
    this.setBlock(x, y, z, 0);
    if (drop && this.hooks.dropItem) {
      for (const [n, c] of blockDrops(id, meta)) this.hooks.dropItem(x + 0.5, y + 0.4, z + 0.5, n, c);
    }
  }
  // 简化版 Minecraft 流体规则
  liquidTick(x, y, z, id) {
    const water = id === B.water;
    const meta = this.getMeta(x, y, z), lvl = meta & 7, falling = meta & 8;
    const drop = water ? 1 : 2, maxL = water ? 7 : 6;
    const other = water ? B.lava : B.water;
    if (!water) {
      for (const dd of DIRS) {
        if (dd[1] === -1) continue;
        if (this.getBlock(x + dd[0], y + dd[1], z + dd[2]) === B.water) {
          this.setBlock(x, y, z, lvl === 0 && !falling ? B.obsidian : B.cobblestone);
          if (this.hooks.sound) this.hooks.sound("fizz", x, y, z);
          return;
        }
      }
    }
    if (lvl !== 0 || falling) {
      let best = 99;
      const up = this.getBlock(x, y + 1, z);
      if (up === id) best = -1;
      let sources = 0;
      for (let d = 0; d < 6; d++) {
        if (d === 2 || d === 3) continue;
        const nx = x + DIRS[d][0], nz = z + DIRS[d][2];
        if (this.getBlock(nx, y, nz) === id) {
          const m = this.getMeta(nx, y, nz);
          const l = m & 8 ? 0 : m & 7;
          if ((m & 7) === 0 && !(m & 8)) sources++;
          best = Math.min(best, l);
        }
      }
      if (water && sources >= 2) {
        const bl = this.getBlock(x, y - 1, z);
        if (BLOCKS[bl].solid || bl === id && (this.getMeta(x, y - 1, z) & 7) === 0) {
          this.setBlock(x, y, z, id, 0);
          return;
        }
      }
      let nm;
      if (best === -1) nm = 8 | 1;
      else if (best + drop > maxL || best === 99) {
        this.setBlock(x, y, z, 0);
        return;
      } else nm = best + drop;
      if (nm !== meta) {
        this.setBlock(x, y, z, id, nm);
        return;
      }
    }
    const below = this.getBlock(x, y - 1, z);
    if (y > 0 && this.canFlowInto(below, id)) {
      if (below === other) {
        this.setBlock(x, y - 1, z, water ? B.stone : B.stone);
        return;
      }
      this.flowInto(x, y - 1, z, id, 8 | Math.max(1, lvl));
      if (lvl !== 0) return;
    }
    if (below === id && lvl !== 0) return;
    const next = (falling ? 0 : lvl) + drop;
    if (next > maxL) return;
    for (let d = 0; d < 6; d++) {
      if (d === 2 || d === 3) continue;
      const nx = x + DIRS[d][0], nz = z + DIRS[d][2];
      const n = this.getBlock(nx, y, nz);
      if (n === id) continue;
      if (this.canFlowInto(n, id)) {
        if (n === other) {
          this.setBlock(nx, y, nz, water ? this.getMeta(nx, y, nz) === 0 ? B.obsidian : B.cobblestone : B.cobblestone);
          continue;
        }
        this.flowInto(nx, y, nz, id, next);
      }
    }
  }
  canFlowInto(n, id) {
    if (n === 0) return true;
    if (n === id) return false;
    if (isLiquid(n)) return true;
    const d = BLOCKS[n];
    return !d.solid && (d.replaceable || d.plant || d.shape === "torch") && !d.spike;
  }
  flowInto(x, y, z, id, meta) {
    const n = this.getBlock(x, y, z);
    if (n === id) {
      const m = this.getMeta(x, y, z);
      if ((m & 7) <= (meta & 7) && !(meta & 8)) return;
    }
    if (n && !isLiquid(n) && this.hooks.dropItem) for (const [nm, c] of blockDrops(n, 0)) this.hooks.dropItem(x + 0.5, y + 0.4, z + 0.5, nm, c);
    this.setBlock(x, y, z, id, meta);
  }
  // ---------------- 随机刻 ----------------
  randomTicks(px2, pz, rad) {
    const pcx = Math.floor(px2) >> 4, pcz = Math.floor(pz) >> 4;
    for (let cx = pcx - rad; cx <= pcx + rad; cx++) for (let cz = pcz - rad; cz <= pcz + rad; cz++) {
      const c = this.getChunk(cx, cz);
      if (!c) continue;
      for (let n = 0; n < 36; n++) {
        const x = Math.floor(Math.random() * 16), y = Math.floor(Math.random() * (CH - 1)) + 1, z = Math.floor(Math.random() * 16);
        const id = c.blocks[idx3(x, y, z)];
        if (id) this.randomTick(cx * 16 + x, y, cz * 16 + z, id);
      }
    }
  }
  randomTick(x, y, z, id) {
    const d = BLOCKS[id];
    for (const f of FEATURES) if (f.randomTick && f.randomTick(this, x, y, z, id)) return;
    const light = Math.max(this.skyLight(x, y + 1, z), this.blockLight(x, y + 1, z));
    if (id === B.grass_block) {
      if (BLOCKS[this.getBlock(x, y + 1, z)].opaque) {
        this.setBlock(x, y, z, B.dirt);
        return;
      }
      if (light >= 9) for (let k = 0; k < 2; k++) {
        const nx = x + Math.floor(Math.random() * 3) - 1, ny = y + Math.floor(Math.random() * 5) - 3, nz = z + Math.floor(Math.random() * 3) - 1;
        if (this.getBlock(nx, ny, nz) === B.dirt && !BLOCKS[this.getBlock(nx, ny + 1, nz)].opaque && this.skyLight(nx, ny + 1, nz) >= 4) this.setBlock(nx, ny, nz, B.grass_block);
      }
    } else if (d.crop) {
      const m = this.getMeta(x, y, z);
      if (m < 7 && light >= 9 && Math.random() < 0.35) this.setMeta(x, y, z, m + 1);
    } else if (d.sapling) {
      if (light >= 9 && Math.random() < 0.15) this.growTree(x, y, z, d.sapling);
    } else if (id === B.sugar_cane || id === B.cactus) {
      if (this.getBlock(x, y + 1, z) === 0) {
        let h = 1;
        while (this.getBlock(x, y - h, z) === id) h++;
        if (h < 3 && Math.random() < 0.3) this.setBlock(x, y + 1, z, id);
      }
    } else if (id === B.ice && this.blockLight(x, y + 1, z) > 11) {
      this.setBlock(x, y, z, B.water);
    }
  }
  growTree(x, y, z, type) {
    const cx = x >> 4, cz = z >> 4;
    this.setBlock(x, y, z, 0, 0, { noUpdate: true });
    const seedT = Math.floor(Math.random() * 1e9);
    const touched = [];
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const c = this.getChunk(cx + dx, cz + dz);
      if (!c) continue;
      const before = c.blocks.slice();
      this.placeTree(c, type, x, y, z, mulberry32(seedT), false, true);
      for (let i = 0; i < before.length; i++) if (before[i] !== c.blocks[i]) {
        const nb = c.blocks[i];
        c.blocks[i] = before[i];
        touched.push([c.cx * 16 + (i & 15), i >> 8, c.cz * 16 + (i >> 4 & 15), nb]);
      }
    }
    for (const [tx, ty, tz, nb] of touched) this.setBlock(tx, ty, tz, nb, 0, { noUpdate: true });
  }
}
function blockDrops(id, meta) {
  const d = BLOCKS[id];
  let r = d.drop;
  if (typeof r === "function") r = r(meta);
  if (!r) return [];
  if (typeof r === "string") return [[r, 1]];
  if (Array.isArray(r[0])) return r.filter(Boolean);
  return [r];
}
;
"use strict";
const FACE_CORNERS = [
  [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
  // +X
  [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
  // -X
  [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]],
  // +Y
  [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
  // -Y
  [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
  // +Z
  [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]
  // -Z
];
const FACE_SHADE = [0.62, 0.62, 1, 0.52, 0.8, 0.8];
const FACE_UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
let OPQ = null, SHAPE = null;
function initMesherTables() {
  OPQ = new Uint8Array(65536);
  SHAPE = [];
  for (const d of BLOCKS) {
    OPQ[d.id] = d.opaque ? 1 : 0;
    SHAPE[d.id] = d.shape;
  }
}
function shapeBoxes(id, meta, nb) {
  const s = SHAPE[id];
  switch (s) {
    case "boxes":
      return BLOCKS[id].boxes(meta, nb || NB_NONE, id);
    case "slab":
      return meta & 1 ? [[0, 0.5, 0, 1, 1, 1]] : [[0, 0, 0, 1, 0.5, 1]];
    case "stairs": {
      const top = [[0, 0.5, 0.5, 1, 1, 1], [0, 0.5, 0, 0.5, 1, 1], [0, 0.5, 0, 1, 1, 0.5], [0.5, 0.5, 0, 1, 1, 1]][meta & 3];
      return [[0, 0, 0, 1, 0.5, 1], top];
    }
    case "bed":
      return [[0, 0, 0, 1, 9 / 16, 1]];
    case "cushion":
      return [[1 / 16, 0, 1 / 16, 15 / 16, 5 / 16, 15 / 16]];
    case "farmland":
      return [[0, 0, 0, 1, 15 / 16, 1]];
    case "cactus":
      return [[1 / 16, 0, 1 / 16, 15 / 16, 1, 15 / 16]];
    case "torch": {
      const m = meta & 7;
      if (!m) return [[7 / 16, 0, 7 / 16, 9 / 16, 10 / 16, 9 / 16]];
      const c = [[1.5 / 16, 8 / 16], [14.5 / 16, 8 / 16], [8 / 16, 1.5 / 16], [8 / 16, 14.5 / 16]][m - 1];
      return [[c[0] - 1 / 16, 3 / 16, c[1] - 1 / 16, c[0] + 1 / 16, 13 / 16, c[1] + 1 / 16]];
    }
    case "cross":
      return id === B.campfire ? [[0, 0, 0, 1, 7 / 16, 1]] : [[0.15, 0, 0.15, 0.85, 0.8, 0.85]];
    case "liquid":
      return [[0, 0, 0, 1, 0.9, 1]];
    case "air":
      return [];
    default:
      return [[0, 0, 0, 1, 1, 1]];
  }
}
const NB_NONE = () => 0;
function collisionBoxes(id, meta, nb) {
  const d = BLOCKS[id];
  if (d.collide) return d.collide(meta, nb || NB_NONE, id);
  if (!d.solid) return null;
  return shapeBoxes(id, meta, nb);
}
function worldNB(world, x, y, z) {
  return (dx, dy, dz) => world.getBlock(x + dx, y + dy, z + dz);
}
class MeshBuf {
  constructor(capacity = 512) {
    this.n = 0;
    this.capacity = capacity;
    this.pos = new Float32Array(capacity * 3);
    this.uv = new Uint16Array(capacity * 2);
    this.light = new Uint8Array(capacity * 2);
    this.ao = new Uint8Array(capacity);
    this.tint = new Uint8Array(capacity * 3);
    this.idx = new Uint32Array(capacity * 1.5);
  }
  grow() {
    for (const k of ["pos", "uv", "light", "ao", "tint", "idx"]) {
      const a = this[k], b = new a.constructor(a.length * 2);
      b.set(a);
      this[k] = b;
    }
    this.capacity *= 2;
  }
  quad(p, uv, li, ao, tint, flip) {
    const n = this.n;
    if (n + 4 > this.capacity) this.grow();
    const r = clamped(tint[0], 200, 255), g = clamped(tint[1], 200, 255), b = clamped(tint[2], 200, 255);
    for (let k2 = 0; k2 < 4; k2++) {
      const a = (n + k2) * 3, d = (n + k2) * 2;
      this.pos[a] = p[k2 * 3] - 8;
      this.pos[a + 1] = p[k2 * 3 + 1];
      this.pos[a + 2] = p[k2 * 3 + 2] - 8;
      this.uv[d] = clamped(uv[k2 * 2], 65535, 65535);
      this.uv[d + 1] = clamped(uv[k2 * 2 + 1], 65535, 65535);
      this.light[d] = clamped(li[k2 * 2], 255, 255);
      this.light[d + 1] = clamped(li[k2 * 2 + 1], 255, 255);
      this.ao[n + k2] = clamped(ao[k2], 255, 255);
      this.tint[a] = r;
      this.tint[a + 1] = g;
      this.tint[a + 2] = b;
    }
    const off = n * 1.5, k = flip ? 1 : 0;
    this.idx[off] = n + k;
    this.idx[off + 1] = n + 1 + k;
    this.idx[off + 2] = n + 2 + k;
    this.idx[off + 3] = n + k;
    this.idx[off + 4] = n + 2 + k;
    this.idx[off + 5] = n + (flip ? 0 : 3);
    this.n += 4;
  }
  geometry() {
    const n = this.n;
    if (!n) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute("uv", new THREE.BufferAttribute(this.uv.slice(0, n * 2), 2, true));
    g.setAttribute("aLight", new THREE.BufferAttribute(this.light.slice(0, n * 2), 2, true));
    g.setAttribute("aAO", new THREE.BufferAttribute(this.ao.slice(0, n), 1, true));
    g.setAttribute("aTint", new THREE.BufferAttribute(this.tint.slice(0, n * 3), 3, true));
    const i = this.idx.subarray(0, n * 1.5);
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? i.slice() : new Uint16Array(i), 1));
    g.computeBoundingSphere();
    return g;
  }
}
function clamped(value, scale, limit) {
  return Math.min(limit, Math.max(0, Math.round(value * scale)));
}
const sxScratch = { opaque: new MeshBuf(8192), cutout: new MeshBuf(2048), liquid: new MeshBuf(2048), blend: new MeshBuf() };
const PW = 18, PH = CH + 2;
const padB = new Uint16Array(PW * PW * PH), padL = new Uint8Array(PW * PW * PH), padM = new Uint8Array(PW * PW * PH);
const pidx = (x, y, z) => ((y + 1) * PW + (z + 1)) * PW + (x + 1);
const WHITE = [1, 1, 1];
const sxOakColour = [76, 182, 68];
function neighborsReady(world, cx, cz) {
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (!world.getChunk(cx + dx, cz + dz)) return false;
  return true;
}
function buildChunkMesh(world, ch) {
  var _a, _b, _c, _d, _e;
  const cx = ch.cx, cz = ch.cz;
  let last = ch.blocks.length - 1;
  while (last >= 0 && ch.blocks[last] === 0) last--;
  const top = (last >> 8) + 1, padded = Math.min(CH, top + 1);
  for (let z = -1; z <= 16; z++) for (let x = -1; x <= 16; x++) {
    const c = world.getChunk(cx + (x < 0 ? -1 : x > 15 ? 1 : 0), cz + (z < 0 ? -1 : z > 15 ? 1 : 0));
    const lx = x & 15, lz = z & 15;
    let p = pidx(x, -1, z);
    padB[p] = B.bedrock;
    padL[p] = 0;
    padM[p] = 0;
    for (let y = 0; y < padded; y++) {
      p = pidx(x, y, z);
      const i = idx3(lx, y, lz);
      padB[p] = c.blocks[i];
      padL[p] = c.light[i];
      padM[p] = ((_a = c._meta) == null ? void 0 : _a[i]) || 0;
    }
    p = pidx(x, CH, z);
    padB[p] = 0;
    padL[p] = world.hasSky ? 240 : 0;
    padM[p] = 0;
  }
  const bufs = sxScratch;
  for (const b of Object.values(bufs)) b.n = 0;
  const P = new Float32Array(12), UV = new Float32Array(8), LI = new Float32Array(8), AO = new Float32Array(4);
  const SY = PW * PW, SZ = PW;
  const strideOf = [1, -1, SY, -SY, SZ, -SZ];
  ch.bes = [];
  for (let y = 0; y < top; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const p = pidx(x, y, z), id = padB[p];
    if (!id) continue;
    const def = BLOCKS[id], shape = def.shape, meta = padM[p];
    if (def.be) {
      ch.bes.push([ch.cx * 16 + x, y, ch.cz * 16 + z, id, meta]);
      continue;
    }
    if (shape === "cube" && OPQ[padB[p - 1]] && OPQ[padB[p + 1]] && OPQ[padB[p - SY]] && OPQ[padB[p + SY]] && OPQ[padB[p - SZ]] && OPQ[padB[p + SZ]]) continue;
    if (shape === "liquid" && padB[p + SY] === id && padB[p - SY] === id && padB[p + 1] === id && padB[p - 1] === id && padB[p + SZ] === id && padB[p - SZ] === id) continue;
    const buf = bufs[def.render] || bufs.opaque;
    const biome = BIOMES[ch.biome[z * 16 + x]] || BIOMES.plains;
    let tint = WHITE;
    if (def.tint === "foliage") {
      const oak = def.name === "oak_leaves" && PACK_IMG.sxblock_oak_leaves;
      tint = biome.foliage.map((v, i) => oak ? (v * 0.42 + sxOakColour[i] * 0.58) / 255 : v / 255 * 1.15);
    } else if (def.tint === "grass") tint = biome.grass.map((v) => v / 255 * (PACK_IMG.sxblock_grass_top ? 1.19 : 1.12));
    if (shape === "cube") {
      let crown = false;
      if (def.leaves) {
        let near = 0;
        for (let i = 0; i < 6; i++) if (BLOCKS[padB[p + strideOf[i]]].leaves) near++;
        crown = near >= 4;
      }
      for (let f = 0; f < 6; f++) {
        const np = p + strideOf[f], nid = padB[np];
        if (OPQ[nid]) continue;
        if (def.leaves && BLOCKS[nid].leaves) {
          if (f & 1) continue;
        } else if (nid === id) continue;
        if (!def.opaque && nid && BLOCKS[nid].render === def.render && def.render === "blend" && BLOCKS[nid].shape !== "liquid") continue;
        const t = texOf(def, f, meta);
        const tile = crown ? (_b = sxCanopy[t]) != null ? _b : t : t;
        const uv = ATLAS.sxTiles ? (_d = (_c = ATLAS.sxTiles)[tile]) != null ? _d : _c[tile] = tileUV(tile) : tileUV(tile);
        const faceTint = id === B.ice ? [0.98, 1, 1] : def.tint === "grass" && f !== 2 ? WHITE : tint;
        let shade2 = 1;
        if (def.leaves) {
          if (BLOCKS[nid].leaves) shade2 = 0.55;
          else if (f !== 2 && ((_e = BLOCKS[padB[np + SY]]) == null ? void 0 : _e.leaves)) shade2 = 0.88;
        } else if (BLOCKS[nid].leaves) shade2 = 0.72;
        const fc = FACE_CORNERS[f];
        const nAxis = f >> 1;
        const ua = nAxis === 0 ? 1 : 0, va = nAxis === 2 ? 1 : 2;
        for (let k = 0; k < 4; k++) {
          const c = fc[k];
          P[k * 3] = x + c[0];
          P[k * 3 + 1] = y + c[1];
          P[k * 3 + 2] = z + c[2];
          UV[k * 2] = FACE_UV[k][0] ? uv.u1 : uv.u0;
          UV[k * 2 + 1] = FACE_UV[k][1] ? uv.v1 : uv.v0;
          const su = c[ua] ? 1 : -1, sv = c[va] ? 1 : -1;
          const iu = su * (ua === 1 ? SY : 1), iv = sv * (va === 1 ? SY : SZ);
          const p1 = np + iu, p2 = np + iv, p3 = p1 + iv;
          const s1 = OPQ[padB[p1]], s2 = OPQ[padB[p2]], s3 = OPQ[padB[p3]];
          const occ = s1 && s2 ? 3 : s1 + s2 + s3;
          let leafAO = 1;
          if (def.leaves) {
            const a = BLOCKS[padB[p1]].leaves ? 1 : 0, b = BLOCKS[padB[p2]].leaves ? 1 : 0;
            leafAO -= 0.12 * (a + b) + 0.08 * (a && b || BLOCKS[padB[p3]].leaves ? 1 : 0);
          }
          AO[k] = (1 - occ * 0.165) * FACE_SHADE[f] * shade2 * leafAO;
          let sl = padL[np] >> 4, bl = padL[np] & 15, cnt = 1;
          if (!s1) {
            sl += padL[p1] >> 4;
            bl += padL[p1] & 15;
            cnt++;
          }
          if (!s2) {
            sl += padL[p2] >> 4;
            bl += padL[p2] & 15;
            cnt++;
          }
          if (!s3 && !(s1 && s2)) {
            sl += padL[p3] >> 4;
            bl += padL[p3] & 15;
            cnt++;
          }
          LI[k * 2] = sl / cnt / 15;
          LI[k * 2 + 1] = bl / cnt / 15;
        }
        const flip = AO[0] + AO[2] < AO[1] + AO[3];
        buf.quad(P, UV, LI, AO, faceTint, flip);
      }
    } else if (shape === "cross") {
      const t = texOf(def, 0, meta), uv = tileUV(t);
      const sl = (padL[p] >> 4) / 15, bl = Math.max(padL[p] & 15, def.emit) / 15;
      const jit = def.plant && !def.crop && id !== B.sugar_cane && !def.noOffset;
      const ox = jit ? (rand3(7, x + cx * 16, y, z + cz * 16) - 0.5) * 0.3 : 0;
      const oz = jit ? (rand3(9, x + cx * 16, y, z + cz * 16) - 0.5) * 0.3 : 0;
      const h = id === B.campfire ? 0.9 : 1;
      const quads = [[[0.15, 0, 0.15], [0.85, 0, 0.85]], [[0.85, 0, 0.15], [0.15, 0, 0.85]]];
      for (const [a, b] of quads) {
        P.set([x + a[0] + ox, y, z + a[2] + oz, x + b[0] + ox, y, z + b[2] + oz, x + b[0] + ox, y + h, z + b[2] + oz, x + a[0] + ox, y + h, z + a[2] + oz]);
        UV.set([uv.u0, uv.v0, uv.u1, uv.v0, uv.u1, uv.v1, uv.u0, uv.v1]);
        for (let k = 0; k < 4; k++) {
          LI[k * 2] = sl;
          LI[k * 2 + 1] = bl;
          AO[k] = 0.9;
        }
        buf.quad(P, UV, LI, AO, tint, false);
      }
    } else if (shape === "liquid") {
      emitLiquid(bufs.liquid, x, y, z, p, id, def, P, UV, LI, AO);
    } else {
      const nb = (dx, dy, dz) => padB[p + dx + dy * SY + dz * SZ];
      const boxes = shapeBoxes(id, meta, nb);
      for (const bx of boxes) emitBox(buf, x, y, z, p, def, meta, bx, P, UV, LI, AO, tint);
    }
  }
  return bufs;
}
function emitBox(buf, x, y, z, p, def, meta, b, P, UV, LI, AO, tint) {
  const [x0, y0, z0, x1, y1, z1] = b;
  const ext = b[6];
  if (ext && ext.tint) tint = ext.tint;
  const strideOf = [1, -1, PW * PW, -PW * PW, PW, -PW];
  for (let f = 0; f < 6; f++) {
    const atEdge = f === 0 && x1 === 1 || f === 1 && x0 === 0 || f === 2 && y1 === 1 || f === 3 && y0 === 0 || f === 4 && z1 === 1 || f === 5 && z0 === 0;
    const np = p + strideOf[f];
    if (atEdge && OPQ[padB[np]] && !(ext && ext.noCull)) continue;
    if (ext && ext.faces && !ext.faces[f]) continue;
    const t = ext && ext.tex ? ext.tex(f) : texOf(def, f, meta);
    if (t < 0) continue;
    let px0, px1, py0, py1;
    if (f < 2) {
      px0 = z0 * 16;
      px1 = z1 * 16;
      py0 = (1 - y1) * 16;
      py1 = (1 - y0) * 16;
    } else if (f < 4) {
      px0 = x0 * 16;
      px1 = x1 * 16;
      py0 = z0 * 16;
      py1 = z1 * 16;
    } else {
      px0 = x0 * 16;
      px1 = x1 * 16;
      py0 = (1 - y1) * 16;
      py1 = (1 - y0) * 16;
    }
    if (def.shape === "torch") {
      if (f >= 2 && f < 4) {
        px0 = 7;
        px1 = 9;
        py0 = 6;
        py1 = 8;
      } else {
        px0 = 7;
        px1 = 9;
        py0 = 6;
        py1 = 16;
      }
    }
    if (ext && ext.uv) {
      const u = ext.uv(f);
      if (u) {
        px0 = u[0];
        py0 = u[1];
        px1 = u[2];
        py1 = u[3];
      }
    }
    const uv = tileUV(t, px0, py0, px1, py1);
    const lp = atEdge && !OPQ[padB[np]] ? np : p;
    const sl = Math.max(padL[lp] >> 4, padL[p] >> 4) / 15, bl = Math.max(padL[lp] & 15, padL[p] & 15, def.emit) / 15;
    const fc = FACE_CORNERS[f];
    for (let k = 0; k < 4; k++) {
      const c = fc[k];
      P[k * 3] = x + (c[0] ? x1 : x0);
      P[k * 3 + 1] = y + (c[1] ? y1 : y0);
      P[k * 3 + 2] = z + (c[2] ? z1 : z0);
      UV[k * 2] = FACE_UV[k][0] ? uv.u1 : uv.u0;
      UV[k * 2 + 1] = FACE_UV[k][1] ? uv.v1 : uv.v0;
      LI[k * 2] = sl;
      LI[k * 2 + 1] = bl;
      AO[k] = FACE_SHADE[f];
    }
    buf.quad(P, UV, LI, AO, tint, false);
  }
}
function liquidHeightAt(p, id) {
  if (padB[p] !== id) return -1;
  if (padB[p + PW * PW] === id) return 1;
  const m = padM[p];
  if (m & 8) return 0.92;
  const l = m & 7;
  return l === 0 ? 0.89 : Math.max(0.12, (8 - l) / 9);
}
function emitLiquid(buf, x, y, z, p, id, def, P, UV, LI, AO) {
  const SY = PW * PW;
  const above = padB[p + SY] === id;
  const ch = (dx, dz) => {
    if (above) return 1;
    let s = 0, n = 0;
    for (const [ox, oz] of [[0, 0], [dx, 0], [0, dz], [dx, dz]]) {
      const q = p + ox + oz * PW;
      if (padB[q + SY] === id) return 1;
      const h = liquidHeightAt(q, id);
      if (h >= 0) {
        s += h;
        n++;
      } else if (!OPQ[padB[q]]) {
        n += 0.25;
      }
    }
    return n ? s / n : 0.89;
  };
  const h00 = ch(-1, -1), h10 = ch(1, -1), h11 = ch(1, 1), h01 = ch(-1, 1);
  const uv = tileUV(texOf(def, 2, 0));
  const strideOf = [1, -1, SY, -SY, PW, -PW];
  for (let f = 0; f < 6; f++) {
    const np = p + strideOf[f], nid = padB[np];
    if (nid === id) continue;
    if (f !== 2 && OPQ[nid]) continue;
    if (f === 2 && above) continue;
    const sl = (padL[np] >> 4) / 15, bl = Math.max(padL[np] & 15, def.emit) / 15;
    const fc = FACE_CORNERS[f];
    for (let k = 0; k < 4; k++) {
      const c = fc[k];
      let hy = c[1];
      if (c[1] === 1) hy = c[0] ? c[2] ? h11 : h10 : c[2] ? h01 : h00;
      P[k * 3] = x + c[0];
      P[k * 3 + 1] = y + hy;
      P[k * 3 + 2] = z + c[2];
      UV[k * 2] = FACE_UV[k][0] ? uv.u1 : uv.u0;
      UV[k * 2 + 1] = f === 2 || f === 3 ? FACE_UV[k][1] ? uv.v1 : uv.v0 : uv.v0 + (uv.v1 - uv.v0) * hy;
      LI[k * 2] = sl;
      LI[k * 2 + 1] = bl;
      AO[k] = FACE_SHADE[f];
    }
    buf.quad(P, UV, LI, AO, id === B.water ? [0, 1, 1] : WHITE, false);
    for (let k = 0; k < 2; k++) {
      const a = k, b = 3 - k;
      for (let j = 0; j < 3; j++) {
        const t2 = P[a * 3 + j];
        P[a * 3 + j] = P[b * 3 + j];
        P[b * 3 + j] = t2;
      }
      for (let j = 0; j < 2; j++) {
        let t2 = UV[a * 2 + j];
        UV[a * 2 + j] = UV[b * 2 + j];
        UV[b * 2 + j] = t2;
        t2 = LI[a * 2 + j];
        LI[a * 2 + j] = LI[b * 2 + j];
        LI[b * 2 + j] = t2;
      }
      const t = AO[a];
      AO[a] = AO[b];
      AO[b] = t;
    }
    buf.quad(P, UV, LI, AO, id === B.water ? [0, 1, 1] : WHITE, false);
  }
}
;
"use strict";
const GRAVITY = 32, TERMINAL = 78;
let PARTICLE_LEVEL = 0;
function gatherBoxes(world, x0, y0, z0, x1, y1, z1) {
  const out = [];
  for (let x = Math.floor(x0); x <= Math.floor(x1); x++)
    for (let z = Math.floor(z0); z <= Math.floor(z1); z++) {
      if (!world.isLoaded(x, z)) {
        out.push([x, -64, z, x + 1, 512, z + 1]);
        continue;
      }
      for (let y = Math.floor(y0) - 1; y <= Math.floor(y1); y++) {
        if (y < 0) {
          out.push([x, y, z, x + 1, y + 1, z + 1]);
          continue;
        }
        const id = world.getBlock(x, y, z);
        if (!id) continue;
        if (y < Math.floor(y0) && !BLOCKS[id].tall) continue;
        const bx = collisionBoxes(id, world.getMeta(x, y, z), worldNB(world, x, y, z));
        if (!bx) continue;
        for (const b of bx) out.push([x + b[0], y + b[1], z + b[2], x + b[3], y + b[4], z + b[5]]);
      }
    }
  return out;
}
function sweep(world, e, dx, dy, dz) {
  const w = e.w, p = e.pos;
  const boxes = gatherBoxes(
    world,
    Math.min(p.x - w, p.x - w + dx) - 0.01,
    Math.min(p.y, p.y + dy) - 0.01,
    Math.min(p.z - w, p.z - w + dz) - 0.01,
    Math.max(p.x + w, p.x + w + dx) + 0.01,
    Math.max(p.y + e.h, p.y + e.h + dy) + 0.01,
    Math.max(p.z + w, p.z + w + dz) + 0.01
  );
  const E = 1e-6;
  let minX = p.x - w, maxX = p.x + w, minY = p.y, maxY = p.y + e.h, minZ = p.z - w, maxZ = p.z + w;
  const ody = dy, odx = dx, odz = dz;
  for (const b of boxes) {
    if (b[3] <= minX + E || b[0] >= maxX - E || b[5] <= minZ + E || b[2] >= maxZ - E) continue;
    if (dy > 0 && b[1] >= maxY - E) dy = Math.min(dy, b[1] - maxY);
    else if (dy < 0 && b[4] <= minY + E) dy = Math.max(dy, b[4] - minY);
  }
  minY += dy;
  maxY += dy;
  for (const b of boxes) {
    if (b[4] <= minY + E || b[1] >= maxY - E || b[5] <= minZ + E || b[2] >= maxZ - E) continue;
    if (dx > 0 && b[0] >= maxX - E) dx = Math.min(dx, b[0] - maxX);
    else if (dx < 0 && b[3] <= minX + E) dx = Math.max(dx, b[3] - minX);
  }
  minX += dx;
  maxX += dx;
  for (const b of boxes) {
    if (b[4] <= minY + E || b[1] >= maxY - E || b[3] <= minX + E || b[0] >= maxX - E) continue;
    if (dz > 0 && b[2] >= maxZ - E) dz = Math.min(dz, b[2] - maxZ);
    else if (dz < 0 && b[5] <= minZ + E) dz = Math.max(dz, b[5] - minZ);
  }
  return { dx, dy, dz, hx: dx !== odx, hy: dy !== ody, hz: dz !== odz };
}
function boxFree(world, x, y, z, w, h) {
  const bs = gatherBoxes(world, x - w, y, z - w, x + w, y + h, z + w);
  for (const b of bs) if (b[3] > x - w && b[0] < x + w && b[4] > y && b[1] < y + h && b[5] > z - w && b[2] < z + w) return false;
  return true;
}
class Entity {
  constructor(game2, x, y, z) {
    this.game = game2;
    this.world = game2.world;
    this.pos = new THREE.Vector3(x, y, z);
    this.vel = new THREE.Vector3();
    this.w = 0.3;
    this.h = 1.8;
    this.onGround = false;
    this.inWater = false;
    this.inLava = false;
    this.yaw = 0;
    this.dead = false;
    this.age = 0;
    this.fallDist = 0;
    this.hurtTime = 0;
    this.stepH = 0.6;
    this.mesh = null;
    this.horizHit = false;
    this.fire = 0;
  }
  // 移动 + 碰撞 + 台阶自动跨越
  move(dx, dy, dz) {
    const world = this.world;
    let r = sweep(world, this, dx, dy, dz);
    if ((r.hx || r.hz) && (this.onGround || dy < 0 && r.hy) && this.stepH > 0) {
      const save = this.pos.clone();
      const up = sweep(world, this, 0, this.stepH, 0);
      this.pos.y += up.dy;
      const r2 = sweep(world, this, dx, 0, dz);
      this.pos.x += r2.dx;
      this.pos.z += r2.dz;
      const dn = sweep(world, this, 0, -this.stepH - 0.01 + Math.min(0, dy), 0);
      this.pos.y += dn.dy;
      if (r2.dx * r2.dx + r2.dz * r2.dz > r.dx * r.dx + r.dz * r.dz + 1e-6 && dn.hy) {
        this.horizHit = r2.hx || r2.hz;
        this.onGround = true;
        this.vel.y = 0;
        return;
      }
      this.pos.copy(save);
    }
    this.pos.x += r.dx;
    this.pos.y += r.dy;
    this.pos.z += r.dz;
    this.horizHit = r.hx || r.hz;
    if (r.hx) this.vel.x = 0;
    if (r.hz) this.vel.z = 0;
    if (r.hy) {
      this.onGround = dy < 0;
      this.vel.y = 0;
    } else this.onGround = false;
  }
  checkFluids() {
    const w = this.world;
    const fx = Math.floor(this.pos.x), fz = Math.floor(this.pos.z);
    const feet = w.getBlock(fx, Math.floor(this.pos.y + 0.1), fz), mid = w.getBlock(fx, Math.floor(this.pos.y + this.h * 0.5), fz);
    this.inWater = feet === B.water || mid === B.water;
    this.inLava = feet === B.lava || mid === B.lava;
    this.eyeInWater = w.getBlock(fx, Math.floor(this.pos.y + this.h * 0.9), fz) === B.water;
    const g = this.game;
    if (this.inWater && !this.wasInWater && this.vel.y < -4 && g && g.particles) {
      const n = Math.min(40, Math.floor(-this.vel.y * 2));
      for (let i = 0; i < n; i++) g.particles.add(this.pos.x + (Math.random() - 0.5) * this.w * 3, this.pos.y + 0.5 + Math.random() * 0.4, this.pos.z + (Math.random() - 0.5) * this.w * 3, (Math.random() - 0.5) * 3, 2 + Math.random() * 3, (Math.random() - 0.5) * 3, Math.random() < 0.5 ? [200, 220, 255] : [90, 140, 230], 0.6 + Math.random() * 0.4, 12);
      g.audio.sfx("splash", this.pos, Math.min(1, -this.vel.y / 14), 0.8 + Math.random() * 0.4);
    }
    this.wasInWater = this.inWater;
    if (this.eyeInWater && g && g.particles && Math.random() < 0.08) {
      g.particles.add(this.pos.x + (Math.random() - 0.5) * 0.4, this.pos.y + this.h * 0.9, this.pos.z + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.3, 1.2, (Math.random() - 0.5) * 0.3, [210, 230, 255], 1.2 + Math.random(), -1.5);
    }
    this.sub = 0;
    if (this.inWater || this.inLava) {
      const id = this.inWater ? B.water : B.lava;
      let y = Math.floor(this.pos.y + 0.1);
      if (w.getBlock(fx, y, fz) !== id) y++;
      while (w.getBlock(fx, y + 1, fz) === id && y < this.pos.y + this.h + 2) y++;
      const m = w.getMeta(fx, y, fz), top = m & 8 ? 1 : (m & 7) === 0 ? 0.89 : Math.max(0.12, (8 - (m & 7)) / 9);
      this.sub = Math.max(0, y + top - this.pos.y);
    }
  }
  // 在液体中漂浮：把身体浸没深度稳定在 want（格）附近，避免在水面上下抽动
  swimFloat(want, dt) {
    if (!this.sub) return;
    const target = clamp((this.sub - want) * 3, -1.2, 2.4);
    this.vel.y += (target - this.vel.y) * Math.min(1, dt * 6);
  }
  physics(dt, drag) {
    this.checkFluids();
    if (this.inWater || this.inLava) {
      this.vel.y -= GRAVITY * 0.18 * dt;
      const d = Math.pow(this.inLava ? 0.02 : 0.08, dt);
      this.vel.x *= d;
      this.vel.z *= d;
      this.vel.y *= Math.pow(0.2, dt);
      this.fallDist = 0;
    } else {
      this.vel.y = Math.max(this.vel.y - GRAVITY * dt, -TERMINAL);
    }
    const prevY = this.pos.y, wasGround = this.onGround;
    this.move(this.vel.x * dt, this.vel.y * dt, this.vel.z * dt);
    if (!this.onGround && this.pos.y < prevY) this.fallDist += prevY - this.pos.y;
    if (this.onGround && !wasGround) {
      this.onLand(this.fallDist);
      this.fallDist = 0;
    }
    if (this.onGround) this.fallDist = 0;
    const steering = this.steering;
    this.steering = false;
    if (this.onGround && drag !== false && !steering) {
      const below = this.world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y - 0.05), Math.floor(this.pos.z));
      const slip = BLOCKS[below].slip ? 0.6 : 1e-4;
      const f = Math.pow(slip, dt);
      this.vel.x *= f;
      this.vel.z *= f;
    }
    if (this.pos.y < -40) this.hurt(1e3, "void");
  }
  onLand(dist) {
    const d = Math.floor(dist - 3);
    if (d > 0 && !this.inWater) {
      const below = this.world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y - 0.2), Math.floor(this.pos.z));
      if (below === B.hay_block || BLOCKS[below].shape === "bed") this.hurt(Math.floor(d * 0.2), "fall");
      else this.hurt(d, "fall");
    }
  }
  hurt() {
  }
  lightAt() {
    const w = this.world, x = Math.floor(this.pos.x), y = Math.floor(this.pos.y + 0.5), z = Math.floor(this.pos.z);
    const sl = Math.max(0, w.skyLight(x, y, z) - this.game.skyDarken), bl = w.blockLight(x, y, z);
    const info = DIM_INFO[w.dim];
    return Math.max(Math.pow(0.82, 15 - sl), Math.pow(0.82, 15 - bl), info && info.entityLight || 0.06);
  }
  dispose() {
    if (this.mesh) {
      this.game.scene.remove(this.mesh);
    }
  }
}
const SKIN_CACHE = /* @__PURE__ */ new Map();
function skinTex(key, base, draw) {
  if (SKIN_CACHE.has(key)) return SKIN_CACHE.get(key);
  const cv = document.createElement("canvas");
  cv.width = 8;
  cv.height = 8;
  const ctx = cv.getContext("2d"), r = mulberry32(hashString(key));
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const f = 0.88 + r() * 0.24;
    ctx.fillStyle = `rgb(${base[0] * f | 0},${base[1] * f | 0},${base[2] * f | 0})`;
    ctx.fillRect(x, y, 1, 1);
  }
  if (draw) draw(ctx, r);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  SKIN_CACHE.set(key, t);
  return t;
}
const px = (v) => v / 16;
function part(mats, w, h, d, base, key, faceDraw, opts) {
  const g = new THREE.BoxGeometry(px(w), px(h), px(d));
  const m = [];
  for (let f = 0; f < 6; f++) {
    const isFace = f === 4 && faceDraw;
    const mat = new THREE.MeshBasicMaterial({ map: skinTex(key + (isFace ? "_face" : ""), base, isFace ? faceDraw : null), transparent: !!(opts && opts.alpha), opacity: opts && opts.alpha ? opts.alpha : 1, depthWrite: !(opts && opts.alpha) });
    m.push(mat);
    mats.push(mat);
  }
  return new THREE.Mesh(g, m);
}
function pivot(mesh, x, y, z, oy) {
  const g = new THREE.Group();
  g.position.set(px(x), px(y), px(z));
  mesh.position.y = px(oy);
  g.add(mesh);
  return g;
}
const eyes = (c, y) => (ctx) => {
  ctx.fillStyle = c || "#1a1a1a";
  ctx.fillRect(1, y || 3, 2, 1);
  ctx.fillRect(5, y || 3, 2, 1);
};
const MODELS = {};
function buildMob(type, small) {
  if (MODELS[type]) {
    const m = MODELS[type](small);
    if (m) return m;
  }
  const root = new THREE.Group(), mats = [], P = {};
  const add = (o) => {
    root.add(o);
    return o;
  };
  const quad = (o) => {
    const { body, legH, head, color, headColor, legColor, faceDraw, bodyColor } = o;
    const bd = add(part(mats, body[0], body[1], body[2], bodyColor || color, type + "_body"));
    bd.position.set(0, px(legH + body[1] / 2), 0);
    P.body = bd;
    P.legs = [];
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const lg = pivot(part(mats, 4, legH, 4, legColor || color, type + "_leg"), sx * (body[0] / 2 - 2), legH, sz * (body[2] / 2 - 2.5), -legH / 2);
      add(lg);
      P.legs.push(lg);
    }
    const hd = pivot(part(mats, head[0], head[1], head[2], headColor || color, type + "_head", faceDraw), 0, legH + body[1] - 1, body[2] / 2, head[1] / 2 - 1);
    hd.children[0].position.z = px(head[2] / 2);
    add(hd);
    P.head = hd;
    return hd;
  };
  const humanoid = (o) => {
    const { head, body, limb, skin, shirt, pants, faceDraw, armsForward, tall } = o;
    const H = tall || 12;
    const bd = add(part(mats, body[0], body[1], body[2], shirt, type + "_body"));
    bd.position.set(0, px(H + body[1] / 2), 0);
    P.body = bd;
    const hd = pivot(part(mats, head, head, head, skin, type + "_head", faceDraw), 0, H + body[1], 0, head / 2);
    add(hd);
    P.head = hd;
    P.legs = [];
    P.arms = [];
    for (const s of [-1, 1]) {
      const lg = pivot(part(mats, limb, H, limb, pants, type + "_leg"), s * limb / 2, H, 0, -H / 2);
      add(lg);
      P.legs.push(lg);
      const ar = pivot(part(mats, limb, body[1], limb, o.armColor || skin, type + "_arm"), s * (body[0] / 2 + limb / 2), H + body[1] - 1, 0, -body[1] / 2 + 1);
      add(ar);
      P.arms.push(ar);
      if (armsForward) ar.rotation.x = -Math.PI / 2;
    }
  };
  switch (type) {
    case "pig": {
      const hd = quad({ body: [10, 8, 16], legH: 6, head: [8, 8, 8], color: [240, 160, 160], faceDraw: eyes("#222", 2) });
      const sn = part(mats, 4, 3, 1, [230, 130, 140], "pig_snout");
      sn.position.set(0, px(-1), px(8.5));
      hd.children[0].add(sn);
      sn.position.set(0, px(-1), px(4.5));
      break;
    }
    case "cow": {
      const spots = (ctx, r) => {
        ctx.fillStyle = "#eee";
        for (let i = 0; i < 6; i++) ctx.fillRect(r() * 8 | 0, r() * 8 | 0, 2, 2);
      };
      SKIN_CACHE.delete("cow_body");
      quad({ body: [12, 10, 18], legH: 12, head: [8, 8, 6], color: [80, 56, 40], faceDraw: (ctx) => {
        eyes("#111", 3)(ctx);
        ctx.fillStyle = "#ccc";
        ctx.fillRect(2, 5, 4, 3);
      } });
      P.body.material.forEach((m) => {
        m.map = skinTex("cow_spotted", [80, 56, 40], spots);
      });
      break;
    }
    case "sheep": {
      quad({ body: [12, 10, 16], legH: 12, head: [6, 6, 8], color: [234, 234, 230], headColor: [210, 190, 170], legColor: [210, 190, 170], faceDraw: eyes("#222", 2) });
      break;
    }
    case "chicken": {
      const bd = add(part(mats, 6, 6, 8, [240, 240, 240], "chicken_body"));
      bd.position.set(0, px(8), 0);
      P.body = bd;
      P.legs = [];
      for (const s of [-1, 1]) {
        const lg = pivot(part(mats, 1, 5, 1, [240, 180, 40], "chicken_leg"), s * 1.5, 5, 0, -2.5);
        add(lg);
        P.legs.push(lg);
      }
      const hd = pivot(part(mats, 4, 6, 3, [240, 240, 240], "chicken_head", eyes("#111", 1)), 0, 9, 4, 3);
      add(hd);
      P.head = hd;
      hd.children[0].position.z = px(1.5);
      const bk = part(mats, 4, 2, 2, [240, 170, 40], "chicken_beak");
      bk.position.set(0, px(0.5), px(2.5));
      hd.children[0].add(bk);
      const wt = part(mats, 2, 2, 2, [220, 30, 30], "chicken_wattle");
      wt.position.set(0, px(-1.5), px(2));
      hd.children[0].add(wt);
      break;
    }
    case "fox": {
      quad({ body: [6, 6, 12], legH: 6, head: [8, 6, 6], color: [226, 132, 52], legColor: [50, 36, 30], faceDraw: (ctx) => {
        eyes("#111", 3)(ctx);
        ctx.fillStyle = "#f4f0e8";
        ctx.fillRect(0, 5, 8, 3);
      } });
      const tail = part(mats, 4, 4, 9, [226, 132, 52], "fox_tail");
      tail.position.set(0, px(10), px(-9));
      tail.rotation.x = 0.4;
      add(tail);
      break;
    }
    case "zombie":
      humanoid({ head: 8, body: [8, 12, 4], limb: 4, skin: [90, 140, 80], shirt: [50, 130, 150], pants: [60, 60, 150], faceDraw: eyes("#1a2a10", 4), armsForward: true });
      break;
    case "skeleton":
      humanoid({ head: 8, body: [8, 12, 4], limb: 2, skin: [200, 200, 196], shirt: [190, 190, 186], pants: [190, 190, 186], faceDraw: (ctx) => {
        eyes("#222", 3)(ctx);
        ctx.fillStyle = "#333";
        ctx.fillRect(2, 6, 4, 1);
      }, armsForward: true });
      break;
    case "steve":
      humanoid({ head: 8, body: [8, 12, 4], limb: 4, skin: [200, 150, 120], shirt: [40, 170, 180], pants: [60, 60, 160], armColor: [40, 170, 180], faceDraw: (ctx) => {
        ctx.fillStyle = "#4a2f1a";
        ctx.fillRect(0, 0, 8, 2);
        ctx.fillStyle = "#fff";
        ctx.fillRect(1, 4, 2, 1);
        ctx.fillRect(5, 4, 2, 1);
        ctx.fillStyle = "#3a5aa0";
        ctx.fillRect(2, 4, 1, 1);
        ctx.fillRect(5, 4, 1, 1);
        ctx.fillStyle = "#8a5a40";
        ctx.fillRect(3, 6, 2, 1);
      } });
      break;
    case "creaking":
      humanoid({ head: 8, body: [8, 16, 5], limb: 3, skin: [96, 84, 74], shirt: [86, 76, 66], pants: [80, 70, 60], tall: 20, faceDraw: (ctx) => {
        ctx.fillStyle = "#ff9a28";
        ctx.fillRect(1, 3, 2, 2);
        ctx.fillRect(5, 3, 2, 2);
      } });
      break;
    case "creeper": {
      const camo = [90, 176, 80];
      const bd = add(part(mats, 8, 12, 4, camo, "creeper_body"));
      bd.position.set(0, px(6 + 6), 0);
      P.body = bd;
      const hd = pivot(part(mats, 8, 8, 8, camo, "creeper_head", (ctx) => {
        ctx.fillStyle = "#111";
        ctx.fillRect(1, 2, 2, 2);
        ctx.fillRect(5, 2, 2, 2);
        ctx.fillRect(3, 4, 2, 3);
        ctx.fillRect(2, 5, 1, 3);
        ctx.fillRect(5, 5, 1, 3);
      }), 0, 18, 0, 4);
      add(hd);
      P.head = hd;
      P.legs = [];
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const lg = pivot(part(mats, 4, 6, 4, camo, "creeper_leg"), sx * 2, 6, sz * 4, -3);
        add(lg);
        P.legs.push(lg);
      }
      break;
    }
    case "spider": {
      const dark = [52, 44, 40];
      const bd = add(part(mats, 10, 8, 12, dark, "spider_body"));
      bd.position.set(0, px(6), px(-6));
      P.body = bd;
      const hd = pivot(part(mats, 8, 8, 8, dark, "spider_head", (ctx) => {
        ctx.fillStyle = "#d00";
        ctx.fillRect(1, 3, 2, 1);
        ctx.fillRect(5, 3, 2, 1);
        ctx.fillRect(2, 2, 1, 1);
        ctx.fillRect(5, 2, 1, 1);
      }), 0, 6, 0, 0);
      add(hd);
      P.head = hd;
      hd.children[0].position.z = px(4);
      P.legs = [];
      for (let i = 0; i < 8; i++) {
        const s = i < 4 ? -1 : 1;
        const lg = new THREE.Group();
        lg.position.set(px(s * 4), px(6), px(-2 - i % 4 * 2.5));
        const m = part(mats, 16, 2, 2, dark, "spider_leg");
        m.position.x = px(s * 8);
        lg.add(m);
        lg.rotation.z = s * 0.5;
        lg.rotation.y = s * (i % 4 - 1.5) * 0.35;
        add(lg);
        P.legs.push(lg);
      }
      break;
    }
    case "sulfur_cube": {
      const s = small ? 8 : 16;
      const outer = add(part(mats, s, s, s, [232, 214, 80], "sulfur_cube_outer", null, { alpha: 0.65 }));
      outer.position.y = px(s / 2);
      const face = add(part(mats, s * 0.6, s * 0.6, s * 0.6, [200, 180, 60], "sulfur_cube_core", (ctx) => {
        ctx.fillStyle = "#3a2a00";
        ctx.fillRect(1, 2, 2, 2);
        ctx.fillRect(5, 2, 2, 2);
        ctx.fillRect(3, 5, 2, 1);
      }));
      face.position.y = px(s / 2);
      P.body = outer;
      P.core = face;
      P.legs = [];
      break;
    }
  }
  if (small && type !== "sulfur_cube") root.scale.setScalar(0.55);
  return { root, mats, P };
}
const MOB_DEFS = {
  pig: { zh: "猪", hp: 10, w: 0.45, h: 0.9, speed: 2.2, drops: () => [["porkchop", 1 + rnd(3)]], food: "wheat", xp: 2 },
  cow: { zh: "牛", hp: 10, w: 0.45, h: 1.4, speed: 2, drops: () => [["beef", 1 + rnd(3)], ["leather", rnd(3)]], food: "wheat", xp: 2 },
  sheep: { zh: "绵羊", hp: 8, w: 0.45, h: 1.3, speed: 2.2, drops: (m) => [["mutton", 1 + rnd(2)], m.sheared ? null : ["white_wool", 1]], food: "wheat", xp: 2 },
  chicken: { zh: "鸡", hp: 4, w: 0.2, h: 0.7, speed: 2, drops: () => [["chicken", 1], ["feather", rnd(3)]], food: "wheat_seeds", xp: 1 },
  fox: { zh: "狐狸", hp: 10, w: 0.35, h: 0.7, speed: 3, drops: () => [], xp: 2 },
  zombie: { zh: "僵尸", hp: 20, w: 0.3, h: 1.95, speed: 2.6, hostile: true, dmg: 3, burns: true, undead: true, drops: () => [["rotten_flesh", rnd(3)]], xp: 5 },
  skeleton: { zh: "骷髅", hp: 20, w: 0.3, h: 1.99, speed: 2.8, hostile: true, dmg: 2, burns: true, ranged: true, undead: true, drops: () => [["bone", rnd(3)], ["arrow", rnd(3)]], xp: 5 },
  creeper: { zh: "苦力怕", hp: 20, w: 0.3, h: 1.7, speed: 2.6, hostile: true, creeper: true, drops: () => [["gunpowder", rnd(3)]], xp: 5 },
  spider: { zh: "蜘蛛", hp: 16, w: 0.7, h: 0.9, speed: 3.6, hostile: true, dmg: 2, neutralDay: true, arthropod: true, drops: () => [["string", rnd(3)]], xp: 5 },
  sulfur_cube: { zh: "硫磺立方", hp: 8, w: 0.5, h: 1, speed: 2.4, hopper: true, drops: (m) => m.small ? [["slime_ball", rnd(2)]] : [], xp: 1 },
  creaking: { zh: "嘎枝", hp: 1, w: 0.45, h: 2.7, speed: 4.5, hostile: true, dmg: 3, creaking: true, drops: () => [], xp: 0 }
};
function rnd(n) {
  return Math.floor(Math.random() * (n + 1));
}
class Mob extends Entity {
  constructor(game2, type, x, y, z, opts) {
    super(game2, x, y, z);
    this.type = type;
    this.def = MOB_DEFS[type];
    this.small = !!(opts && opts.small);
    this.w = this.def.w * (this.small ? 0.5 : 1);
    this.h = this.def.h * (this.small ? 0.5 : 1);
    this.health = this.small && type === "sulfur_cube" ? 4 : this.def.hp;
    this.yaw = Math.random() * Math.PI * 2;
    this.wanderT = 0;
    this.moveDir = null;
    this.attackCd = 0;
    this.fuse = 0;
    this.walkPhase = 0;
    this.flee = 0;
    this.love = 0;
    this.breedCd = 0;
    this.growT = this.small && type !== "sulfur_cube" ? 300 : 0;
    this.sheared = false;
    this.absorbed = null;
    this.heart = opts && opts.heart;
    const m = buildMob(type, this.small);
    this.model = m;
    this.mesh = m.root;
    game2.scene.add(this.mesh);
    this.persistent = !this.def.hostile;
  }
  get eyeY() {
    return this.pos.y + this.h * 0.85;
  }
  // 原版：音高在 0.8-1.2 间随机，幼体再升高约 50%
  pitch() {
    return (0.8 + Math.random() * 0.4) * (this.small && this.type !== "sulfur_cube" ? 1.5 : 1);
  }
  hurt(dmg, src, attacker) {
    if (this.dead || this.dying || dmg <= 0) return false;
    if (this.type === "creaking" && this.heart) {
      this.hurtTime = 0.3;
      this.game.audio.play("wood_hit");
      return false;
    }
    if (this.hurtTime > 0 && src !== "fire" && src !== "void" && src !== "poison" && src !== "wither") return false;
    if ((src === "fire" || src === "lava") && (this.def.fireImmune || effLv(this, "fire_resistance"))) return false;
    const res = effLv(this, "resistance");
    if (res) dmg *= Math.max(0, 1 - 0.2 * res);
    for (const f of FEATURES) if (f.damageTaken) dmg = f.damageTaken(this.game, this, dmg, src, attacker);
    if (dmg <= 0) return false;
    this.lastAttacker = attacker;
    this.health -= dmg;
    this.hurtTime = 0.5;
    if (this.health > 0 && !this.game.audio.sfx(this.type + ".hurt", this.pos, 1, this.pitch())) this.game.audio.play(this.def.hostile ? "mob_hurt" : "animal_hurt", this.pos);
    if (attacker) {
      const dx = this.pos.x - attacker.pos.x, dz = this.pos.z - attacker.pos.z, l = Math.hypot(dx, dz) || 1;
      this.vel.x += dx / l * 7;
      this.vel.z += dz / l * 7;
      this.vel.y = 5;
      if (!this.def.hostile) this.flee = 4;
      if (this.def.neutralDay) this.angry = true;
    }
    if (this.health <= 0) this.die(attacker);
    return true;
  }
  die(killer) {
    this.dying = true;
    this.deathT = 0;
    this.health = 0;
    const g = this.game;
    if (!g.audio.sfx(this.type + ".death", this.pos, 1, this.pitch())) g.audio.sfx(this.type + ".hurt", this.pos, 1, this.pitch() * 0.8);
    const lt = killer && killer.isPlayer ? this.lootLvl || 0 : 0;
    for (const d of this.def.drops(this)) if (d && d[1] > 0) g.dropItem(this.pos.x, this.pos.y + 0.5, this.pos.z, d[0], d[1] + (lt ? rnd(lt) : 0));
    if (this.def.onDeath) this.def.onDeath(this, killer);
    if (this.type === "sulfur_cube" && !this.small) {
      for (let i = 0; i < 2; i++) g.spawnMob("sulfur_cube", this.pos.x + (i - 0.5) * 0.6, this.pos.y + 0.3, this.pos.z, { small: true });
      if (this.absorbed) g.dropItem(this.pos.x, this.pos.y + 0.5, this.pos.z, this.absorbed, 1);
    }
    if (killer && killer.isPlayer) {
      killer.addXp(this.def.xp);
      g.stats.kills = (g.stats.kills || 0) + 1;
    }
  }
  // 死亡动画：倒地角度 = min(1, sqrt(t/1s * 1.6)) * 90°（与原版 LivingEntityRenderer 一致）
  updateDying(dt) {
    const g = this.game;
    this.deathT += dt;
    this.physics(dt);
    const f = Math.min(1, Math.sqrt(Math.max(0, this.deathT - 0.05) * 1.6));
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.order = "YXZ";
    this.mesh.rotation.y = this.yaw;
    this.mesh.rotation.x = 0;
    this.mesh.rotation.z = -f * Math.PI / 2;
    const b = this.lightAt();
    for (const m of this.model.mats) m.color.setRGB(Math.min(1, b * 2), b * 0.4, b * 0.4);
    if (this.deathT >= 1) {
      this.dead = true;
      for (let i = 0; i < 20; i++) g.particles.spawn(
        "poof",
        this.pos.x + (Math.random() - 0.5) * this.w * 2,
        this.pos.y + Math.random() * this.h,
        this.pos.z + (Math.random() - 0.5) * this.w * 2,
        (Math.random() - 0.5) * 0.4,
        0.2 + Math.random() * 0.4,
        (Math.random() - 0.5) * 0.4,
        { life: 0.4 + Math.random() * 0.5, size: 0.25 + Math.random() * 0.2 }
      );
    }
  }
  update(dt) {
    const g = this.game, pl = g.player, def = this.def;
    if (this.dying) {
      this.updateDying(dt);
      return;
    }
    this.age += dt;
    if (this.hurtTime > 0) this.hurtTime -= dt;
    if (this.attackCd > 0) this.attackCd -= dt;
    this.sayT = (this.sayT === void 0 ? 4 + Math.random() * 10 : this.sayT) - dt;
    if (this.sayT <= 0) {
      this.sayT = 8 + Math.random() * 16;
      if (this.pos.distanceTo(pl.pos) < 20) g.audio.sfx(this.type + ".say", this.pos, 0.7, this.pitch());
    }
    if (this.flee > 0) this.flee -= dt;
    if (this.breedCd > 0) this.breedCd -= dt;
    if (this.love > 0) {
      this.love -= dt;
      if (Math.random() < dt * 2) g.particles.spawn("heart", this.pos.x + (Math.random() - 0.5) * this.w * 2, this.pos.y + this.h * 0.6 + Math.random() * 0.5, this.pos.z + (Math.random() - 0.5) * this.w * 2, 0, 0.6, 0, { life: 1, size: 0.2 });
    }
    if (this.growT > 0) {
      this.growT -= dt;
      if (this.growT <= 0) {
        this.small = false;
        this.w = def.w;
        this.h = def.h;
        this.mesh.scale.setScalar(1);
      }
    }
    const dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z, dy = pl.pos.y - this.pos.y, dist = Math.hypot(dx, dz, dy);
    if (def.burns && g.isDay() && !g.isRaining() && !this.inWater && this.world.skyLight(Math.floor(this.pos.x), Math.floor(this.pos.y + this.h), Math.floor(this.pos.z)) >= 15) this.fire = 2;
    tickEffects(this, dt);
    if (this.inLava && !def.fireImmune) {
      this.fire = 5;
      this.hurt(4, "lava");
    }
    if (this.inWater) this.fire = 0;
    if (def.fireImmune) this.fire = 0;
    if (this.fire > 0) {
      this.fire -= dt;
      this.fireTick = (this.fireTick || 0) + dt;
      if (this.fireTick > 1) {
        this.fireTick = 0;
        this.hurtTime = 0;
        this.hurt(1, "fire");
      }
    }
    if (def.creaking) {
      const hb = this.heart && this.world.getBlock(this.heart[0], this.heart[1], this.heart[2]);
      if (this.heart && (hb !== B.creaking_heart || g.isDay())) {
        this.dead = true;
        g.particles.burst(this.pos.x, this.pos.y + 1.3, this.pos.z, [120, 100, 80], 30, 3);
        return;
      }
    }
    if (def.ai) {
      if (def.ai(this, dt, g) !== false) {
        this.animate(dt, Math.hypot(this.vel.x, this.vel.z));
        return;
      }
    }
    let speed = 0, tx = 0, tz = 0, jump = false;
    const target = def.hostile && pl.alive && pl.mode === "survival" && dist < (def.creaking ? 32 : 16) * (effLv(pl, "invisibility") ? 0.3 : 1) && (!def.neutralDay || this.angry || !g.isDay());
    if (target) {
      tx = dx;
      tz = dz;
      speed = def.speed;
      if (def.creaking) {
        const look = pl.lookDir(), inv = 1 / (dist || 1);
        const dot = -(dx * look.x + dy * look.y + dz * look.z) * inv;
        if (dot > 0.55 && g.lineOfSight(pl.eye(), new THREE.Vector3(this.pos.x, this.pos.y + 2.2, this.pos.z))) {
          speed = 0;
          this.frozen = true;
        } else this.frozen = false;
      }
      if (def.ranged) {
        if (dist < 6) {
          tx = -dx;
          tz = -dz;
          speed = def.speed * 0.7;
        } else if (dist < 13) {
          this.strafeT = (this.strafeT || 0) - dt;
          if (this.strafeT <= 0) {
            this.strafeT = 1 + Math.random() * 2;
            this.strafeDir = Math.random() < 0.5 ? 1 : -1;
          }
          tx = -dz * this.strafeDir;
          tz = dx * this.strafeDir;
          speed = def.speed * 0.35;
        }
        const see = dist < 16 && g.lineOfSight(new THREE.Vector3(this.pos.x, this.eyeY, this.pos.z), pl.eye());
        if (see && this.attackCd <= 0) {
          this.drawT = (this.drawT || 0) + dt;
          this.aiming = true;
        } else {
          this.drawT = 0;
          this.aiming = false;
        }
        if (this.drawT >= 1) {
          this.drawT = 0;
          this.aiming = false;
          this.attackCd = 1 + Math.random() * 1.2;
          g.shootArrow(this, pl);
        }
        this.faceTarget = Math.atan2(dx, dz);
      } else if (def.creeper) {
        if (dist < 3.2) {
          this.fuse += dt;
          speed = 0;
          if (this.fuse > 0.05 && !this.hissed) {
            this.hissed = true;
            g.audio.play("fuse", this.pos);
          }
        } else {
          this.fuse = Math.max(0, this.fuse - dt);
          this.hissed = false;
        }
        if (this.fuse >= 1.5) {
          this.dead = true;
          g.explode(this.pos.x, this.pos.y + 0.8, this.pos.z, 3);
          return;
        }
      } else if (dist < 1.6 + this.w && Math.abs(dy) < 1.8 && this.attackCd <= 0 && !this.frozen) {
        this.attackCd = 1;
        pl.hurt(def.dmg, "mob", this);
      }
    } else if (this.flee > 0) {
      tx = -dx;
      tz = -dz;
      speed = def.speed * 1.6;
    } else if (def.food && pl.holding() === def.food && dist < 8 && dist > 2) {
      tx = dx;
      tz = dz;
      speed = def.speed * 0.7;
    } else if (this.love > 0) {
      const mate = g.mobs.find((m) => m !== this && m.type === this.type && m.love > 0 && !m.dead);
      if (mate) {
        tx = mate.pos.x - this.pos.x;
        tz = mate.pos.z - this.pos.z;
        speed = def.speed * 0.6;
        if (Math.hypot(tx, tz) < 1.2) {
          this.love = mate.love = 0;
          this.breedCd = mate.breedCd = 300;
          g.spawnMob(this.type, this.pos.x, this.pos.y + 0.2, this.pos.z, { small: true });
          pl.addXp(3);
          for (let i = 0; i < 7; i++) g.particles.spawn("heart", this.pos.x + (Math.random() - 0.5), this.pos.y + this.h * 0.6 + Math.random() * 0.5, this.pos.z + (Math.random() - 0.5), 0, 0.6, 0, { life: 1, size: 0.2 });
        }
      }
    } else {
      this.wanderT -= dt;
      if (this.wanderT <= 0) {
        this.wanderT = 2 + Math.random() * 6;
        this.moveDir = Math.random() < 0.4 ? null : Math.random() * Math.PI * 2;
      }
      if (this.moveDir !== null) {
        tx = Math.sin(this.moveDir);
        tz = Math.cos(this.moveDir);
        speed = def.speed * 0.45;
      }
    }
    if (def.hopper) {
      const ab = this.absorbed ? ITEMS[this.absorbed] : null;
      let hop = 7, sp = speed;
      if (ab && ab.block !== void 0) {
        const bd = BLOCKS[ab.block];
        if (bd.tool === "axe") hop = 11;
        else if (bd.slip) sp *= 2.2;
        else if (bd.tool === "pickaxe") {
          hop = 5;
          sp *= 0.6;
        } else if (bd.tool === "shovel") hop = 6;
      }
      if (this.onGround && speed > 0 && Math.random() < dt * 1.2) {
        const l = Math.hypot(tx, tz) || 1;
        this.vel.x = tx / l * sp * 1.4;
        this.vel.z = tz / l * sp * 1.4;
        this.vel.y = hop * (this.small ? 0.8 : 1);
        this.yaw = Math.atan2(tx, tz);
      }
      if (this.onGround && !(ab && BLOCKS[ab.block] && BLOCKS[ab.block].slip)) {
        this.vel.x *= Math.pow(1e-3, dt);
        this.vel.z *= Math.pow(1e-3, dt);
      }
      if (target && dist < 1.4 && this.attackCd <= 0 && false) pl.hurt(1);
      this.physics(dt, false);
    } else {
      if (speed > 0) {
        const l = Math.hypot(tx, tz) || 1;
        if (this.faceTarget === void 0) {
          const desiredYaw = Math.atan2(tx, tz);
          let dyaw = desiredYaw - this.yaw;
          while (dyaw > Math.PI) dyaw -= Math.PI * 2;
          while (dyaw < -Math.PI) dyaw += Math.PI * 2;
          this.yaw += dyaw * Math.min(1, dt * 8);
        }
        const ax = tx / l * speed, az = tz / l * speed;
        const k = this.onGround ? Math.min(1, dt * 10) : Math.min(1, dt * 6);
        this.steering = true;
        this.vel.x += (ax - this.vel.x) * k;
        this.vel.z += (az - this.vel.z) * k;
        if (this.horizHit && this.onGround) {
          jump = true;
          const js = Math.max(speed, 2.2);
          this.vel.x = tx / l * js;
          this.vel.z = tz / l * js;
        }
        if (!def.hostile && this.onGround) {
          const ax2 = Math.floor(this.pos.x + tx / l * 0.8), az2 = Math.floor(this.pos.z + tz / l * 0.8), ay = Math.floor(this.pos.y);
          const w = this.world;
          if (!BLOCKS[w.getBlock(ax2, ay - 1, az2)].solid && !BLOCKS[w.getBlock(ax2, ay - 2, az2)].solid && !BLOCKS[w.getBlock(ax2, ay - 3, az2)].solid) {
            this.vel.x = 0;
            this.vel.z = 0;
            this.wanderT = 0;
          }
          if (w.getBlock(ax2, ay, az2) === B.lava || w.getBlock(ax2, ay - 1, az2) === B.lava) {
            this.vel.x = 0;
            this.vel.z = 0;
            this.wanderT = 0;
          }
        }
      }
      if (jump) this.vel.y = 8.4;
      if (this.faceTarget !== void 0) {
        let d = this.faceTarget - this.yaw;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        this.yaw += d * Math.min(1, dt * 12);
        this.faceTarget = void 0;
      }
      if (this.inWater) this.swimFloat(this.h * 0.6 + Math.sin(this.age * 2.2 + this.pos.x) * 0.06, dt);
      this.physics(dt);
    }
    if (this.type === "sheep" && this.sheared && Math.random() < dt / 60) {
      const bx = Math.floor(this.pos.x), by = Math.floor(this.pos.y - 0.5), bz = Math.floor(this.pos.z);
      if (this.world.getBlock(bx, by, bz) === B.grass_block) {
        this.world.setBlock(bx, by, bz, B.dirt);
        this.setSheared(false);
      }
    }
    this.animate(dt, Math.hypot(this.vel.x, this.vel.z));
  }
  // 朝 (tx, tz) 方向移动（供自定义 AI 使用），返回是否需要跳
  steer(tx, tz, speed, dt) {
    const l = Math.hypot(tx, tz) || 1;
    if (speed > 0) {
      const desiredYaw = Math.atan2(tx, tz);
      let dyaw = desiredYaw - this.yaw;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      this.yaw += dyaw * Math.min(1, dt * 8);
    }
    const ax = tx / l * speed, az = tz / l * speed;
    if (speed > 0) this.steering = true;
    const k = this.onGround ? Math.min(1, dt * 10) : Math.min(1, dt * 6);
    this.vel.x += (ax - this.vel.x) * k;
    this.vel.z += (az - this.vel.z) * k;
    if (this.horizHit && this.onGround && speed > 0) {
      this.vel.y = 8.4;
      const js = Math.max(speed, 2.2);
      this.vel.x = tx / l * js;
      this.vel.z = tz / l * js;
    }
    if (this.inWater) this.swimFloat(this.h * 0.6 + Math.sin(this.age * 2.2 + this.pos.x) * 0.06, dt);
  }
  distTo(e) {
    return Math.hypot(e.pos.x - this.pos.x, e.pos.y - this.pos.y, e.pos.z - this.pos.z);
  }
  setSheared(v) {
    this.sheared = v;
    if (this.model.P.wool) {
      this.model.P.wool.forEach((m) => {
        m.visible = !v;
      });
      return;
    }
    const t = v ? skinTex("sheep_sheared", [210, 190, 170]) : skinTex("sheep_body", [234, 234, 230]);
    this.model.P.body.material.forEach((m) => {
      m.map = t;
    });
    this.model.P.body.scale.setScalar(v ? 0.85 : 1);
  }
  animate(dt, sp) {
    const P = this.model.P;
    this.walkPhase += dt * sp * 4.5;
    const sw = Math.sin(this.walkPhase) * Math.min(1, sp / 2) * 0.8;
    if (P.legs) P.legs.forEach((l, i) => {
      if (this.type === "spider") l.rotation.x = Math.sin(this.walkPhase * 1.5 + i) * 0.3 * Math.min(1, sp);
      else l.rotation.x = (i % 2 ? sw : -sw) * ((i >> 1) % 2 ? -1 : 1);
    });
    if (P.arms && !["zombie", "skeleton"].includes(this.type)) P.arms.forEach((a, i) => {
      a.rotation.x = i % 2 ? sw : -sw;
    });
    if (P.arms && this.type === "skeleton") P.arms.forEach((a, i) => {
      a.rotation.x = -Math.PI / 2 + (this.aiming ? -0.15 : 0.25);
      a.rotation.y = this.aiming ? i ? 0.25 : -0.4 : 0;
    });
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.yaw;
    if (this.type === "creeper") {
      const s = 1 + Math.min(this.fuse / 1.5, 1) * 0.25 + (this.fuse > 0 ? Math.sin(this.fuse * 30) * 0.03 : 0);
      this.mesh.scale.set(s, 1 + (s - 1) * 0.5, s);
    }
    if (this.type === "sulfur_cube" && P.core) {
      const sq = this.onGround ? 1 : 1.1;
      P.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    }
    if (this.type === "creaking" && this.hurtTime > 0) this.mesh.position.x += Math.sin(this.age * 60) * 0.05;
    const b = this.lightAt();
    const flash = this.hurtTime > 0.2 || this.type === "creeper" && this.fuse > 0 && Math.floor(this.fuse * 8) % 2;
    for (const m of this.model.mats) {
      if (flash) m.color.setRGB(Math.min(1, b * 2), b * 0.4, b * 0.4);
      else if (this.fire > 0) m.color.setRGB(b * 1.5, b * 0.9, b * 0.4);
      else m.color.setRGB(b, b, b);
    }
    if (this.model.tick) this.model.tick(dt, this, sp);
  }
  setAbsorbed(name) {
    this.absorbed = name;
    if (this.absorbMesh) {
      this.model.P.body.remove(this.absorbMesh);
      this.absorbMesh = null;
    }
    const it = ITEMS[name];
    if (it && it.block !== void 0) {
      const m = makeBlockMesh(it.block, 0.42 * (this.small ? 0.5 : 1));
      m.position.y = -0.05;
      this.model.P.body.add(m);
      this.absorbMesh = m;
      this.model.mats.push(m.material);
      if (this.model.P.core) this.model.P.core.visible = false;
    }
  }
}
const BLOCK_GEO_CACHE = /* @__PURE__ */ new Map();
function blockGeometry(id) {
  if (BLOCK_GEO_CACHE.has(id)) return BLOCK_GEO_CACHE.get(id);
  const def = BLOCKS[id];
  const g = new THREE.BoxGeometry(1, 1, 1);
  const uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) {
    const t = tileUV(texOf(def, f, 0));
    const coords = [[t.u0, t.v1], [t.u1, t.v1], [t.u0, t.v0], [t.u1, t.v0]];
    for (let k = 0; k < 4; k++) uv.setXY(f * 4 + k, coords[k][0], coords[k][1]);
  }
  const shades = [];
  for (let f = 0; f < 6; f++) {
    const k = [0.79, 0.82, 1, 0.6, 0.93, 0.87][f], leaf = def.tint === "foliage", green = def.tint === "grass" && f === 2;
    for (let v = 0; v < 4; v++) shades.push(...leaf || green ? [0.61 * k, 0.9 * k, 0.39 * k] : [k, k, k]);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  BLOCK_GEO_CACHE.set(id, g);
  return g;
}
function makeBlockMesh(id, size) {
  const def = BLOCKS[id];
  if (def.shape === "cross" || def.shape === "torch") {
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(size * 1.3, size * 1.3), new THREE.MeshBasicMaterial({ map: iconTexture(def.name), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }));
    return sp;
  }
  const m = new THREE.Mesh(blockGeometry(id), new THREE.MeshBasicMaterial({ map: ATLAS.texture, transparent: def.render !== "opaque", alphaTest: 0.3, vertexColors: true }));
  m.scale.setScalar(size);
  return m;
}
class ItemEntity extends Entity {
  constructor(game2, x, y, z, name, count) {
    super(game2, x, y, z);
    this.name = name;
    this.count = count;
    this.w = 0.125;
    this.h = 0.25;
    this.pickup = 0.6;
    this.stepH = 0;
    this.vel.set((Math.random() - 0.5) * 3, 4, (Math.random() - 0.5) * 3);
    const it = ITEMS[name];
    if (it && it.block !== void 0 && BLOCKS[it.block].shape !== "cross" && BLOCKS[it.block].shape !== "torch") this.mesh = makeBlockMesh(it.block, 0.25);
    else {
      this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: iconTexture(name), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }));
      this.flat = true;
    }
    game2.scene.add(this.mesh);
  }
  update(dt) {
    this.age += dt;
    this.pickup -= dt;
    if (this.age > 300) {
      this.dead = true;
      return;
    }
    const pl = this.game.player;
    const d = this.pos.distanceTo(new THREE.Vector3(pl.pos.x, pl.pos.y + 0.6, pl.pos.z));
    if (this.pickup <= 0 && pl.alive && d < 1.8) {
      if (d < 0.9) {
        const left = pl.inventory.add(this.name, this.count, this.dmg, this.ench);
        if (left < this.count) {
          this.game.audio.play("pop");
          this.game.ui.refresh();
        }
        this.count = left;
        if (left <= 0) {
          this.dead = true;
          return;
        }
      } else {
        this.vel.x += (pl.pos.x - this.pos.x) * dt * 30;
        this.vel.z += (pl.pos.z - this.pos.z) * dt * 30;
        this.vel.y += (pl.pos.y + 0.5 - this.pos.y) * dt * 30;
      }
    }
    if (this.inWater) this.vel.y += 40 * dt;
    this.physics(dt);
    if (this.onGround) {
      this.vel.x *= Math.pow(0.02, dt);
      this.vel.z *= Math.pow(0.02, dt);
    }
    this.mesh.position.set(this.pos.x, this.pos.y + 0.15 + Math.sin(this.age * 2.5) * 0.06, this.pos.z);
    this.mesh.rotation.y = this.age * 1.5;
    const b = this.lightAt();
    this.mesh.material.color && (this.mesh.material.color.setScalar ? null : null);
    if (!BLOCKS[ITEMS[this.name] && ITEMS[this.name].block] || !BLOCKS[ITEMS[this.name].block].tint) this.mesh.material.color.setRGB(b, b, b);
  }
}
class FallingBlock extends Entity {
  constructor(game2, x, y, z, id) {
    super(game2, x + 0.5, y, z + 0.5);
    this.id = id;
    this.w = 0.49;
    this.h = 0.98;
    this.stepH = 0;
    this.mesh = makeBlockMesh(id, 1);
    game2.scene.add(this.mesh);
  }
  update(dt) {
    this.age += dt;
    this.physics(dt, false);
    this.mesh.position.set(this.pos.x, this.pos.y + 0.49, this.pos.z);
    const b = this.lightAt();
    this.mesh.material.color.setRGB(b, b, b);
    if (this.onGround || this.age > 20) {
      this.dead = true;
      const x = Math.floor(this.pos.x), y = Math.floor(this.pos.y + 0.5), z = Math.floor(this.pos.z);
      const cur = this.world.getBlock(x, y, z);
      if (cur === 0 || BLOCKS[cur].replaceable) this.world.setBlock(x, y, z, this.id);
      else this.game.dropItem(this.pos.x, this.pos.y + 0.5, this.pos.z, BLOCKS[this.id].name, 1);
    }
  }
}
class PrimedTNT extends Entity {
  constructor(game2, x, y, z, fuse) {
    super(game2, x + 0.5, y, z + 0.5);
    this.w = 0.49;
    this.h = 0.98;
    this.fuse = fuse || 4;
    this.stepH = 0;
    this.vel.set((Math.random() - 0.5) * 1, 4, (Math.random() - 0.5) * 1);
    this.mesh = makeBlockMesh(B.tnt, 1);
    game2.scene.add(this.mesh);
    game2.audio.play("fuse", this.pos);
  }
  update(dt) {
    this.fuse -= dt;
    this.physics(dt);
    this.mesh.position.set(this.pos.x, this.pos.y + 0.49, this.pos.z);
    const flash = Math.floor(this.fuse * 5) % 2 === 0;
    const b = this.lightAt();
    this.mesh.material.color.setRGB(flash ? 1.6 : b, flash ? 1.6 : b, flash ? 1.6 : b);
    this.mesh.scale.setScalar(1 + (this.fuse < 0.5 ? (0.5 - this.fuse) * 0.3 : 0));
    if (this.fuse <= 0) {
      this.dead = true;
      this.game.explode(this.pos.x, this.pos.y + 0.5, this.pos.z, 4);
    }
  }
}
let ARROW_GEO = null;
function makeArrowMesh() {
  const tex = typeof packTexture === "function" ? packTexture("mcl_bows_arrow") : null;
  if (!tex) return new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.5), new THREE.MeshBasicMaterial({ color: 9071168 }));
  if (!ARROW_GEO) {
    const plane = () => {
      const g = new THREE.PlaneGeometry(0.5, 5 / 32);
      const uv = g.attributes.uv, v0 = 1 - 10 / 64, v1 = 1;
      uv.setXY(0, 0, v1);
      uv.setXY(1, 0.5, v1);
      uv.setXY(2, 0, v0);
      uv.setXY(3, 0.5, v0);
      g.rotateY(-Math.PI / 2);
      return g;
    };
    const a = plane(), b = plane();
    b.rotateZ(Math.PI / 2);
    ARROW_GEO = [a, b];
  }
  const grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  for (const g of ARROW_GEO) grp.add(new THREE.Mesh(g, mat));
  grp.material = mat;
  return grp;
}
class Arrow extends Entity {
  constructor(game2, x, y, z, vx, vy, vz, owner, dmg) {
    super(game2, x, y, z);
    this.vel.set(vx, vy, vz);
    this.owner = owner;
    this.w = 0.1;
    this.h = 0.1;
    this.dmg = dmg || 3;
    this.stuck = false;
    this.stepH = 0;
    this.mesh = makeArrowMesh();
    game2.scene.add(this.mesh);
  }
  update(dt) {
    this.age += dt;
    if (this.age > 30) {
      this.dead = true;
      return;
    }
    if (!this.stuck) {
      this.vel.y -= 20 * dt;
      const steps = 4;
      for (let s = 0; s < steps; s++) {
        const nx = this.pos.x + this.vel.x * dt / steps, ny = this.pos.y + this.vel.y * dt / steps, nz = this.pos.z + this.vel.z * dt / steps;
        const id = this.world.getBlock(Math.floor(nx), Math.floor(ny), Math.floor(nz));
        if (id && BLOCKS[id].solid) {
          this.stuck = true;
          this.game.audio.play("arrow_hit", this.pos);
          const l = this.vel.length() || 1, bx = this.pos.x - this.vel.x / l * 0.4, by = this.pos.y - this.vel.y / l * 0.4, bz = this.pos.z - this.vel.z / l * 0.4;
          const w = this.world, sl = Math.max(0, w.skyLight(Math.floor(bx), Math.floor(by), Math.floor(bz)) - this.game.skyDarken), bl = w.blockLight(Math.floor(bx), Math.floor(by), Math.floor(bz));
          if (this.mesh.material) this.mesh.material.color.setScalar(Math.max(Math.pow(0.82, 15 - sl), Math.pow(0.82, 15 - bl), 0.08));
          break;
        }
        this.pos.set(nx, ny, nz);
        const targets = this.owner && this.owner.isPlayer ? this.game.mobs : [this.game.player];
        for (const t of targets) {
          if (t === this.owner || t.dead || t.isPlayer && !t.alive) continue;
          if (Math.abs(t.pos.x - nx) < t.w + 0.1 && Math.abs(t.pos.z - nz) < t.w + 0.1 && ny > t.pos.y && ny < t.pos.y + t.h) {
            const sp = this.vel.length();
            if (t.hurt(Math.ceil(this.dmg * sp / 25), "arrow", this.owner)) {
              if (this.punch) {
                const l = Math.hypot(this.vel.x, this.vel.z) || 1;
                t.vel.x += this.vel.x / l * 6 * this.punch;
                t.vel.z += this.vel.z / l * 6 * this.punch;
              }
              if (this.flame) t.fire = 5;
            }
            this.dead = true;
            return;
          }
        }
      }
      this.mesh.position.copy(this.pos);
      this.mesh.lookAt(this.pos.x + this.vel.x, this.pos.y + this.vel.y, this.pos.z + this.vel.z);
      if (this.mesh.material) this.mesh.material.color.setScalar(this.lightAt());
    } else if (this.owner && this.owner.isPlayer) {
      const pl = this.game.player;
      if (pl.pos.distanceTo(this.pos) < 1.5 && this.age > 0.5) {
        if (pl.mode === "survival" && pl.inventory.add("arrow", 1) === 0) this.game.audio.play("pop");
        this.dead = true;
      }
    }
  }
}
const PT_SETS = {
  generic: { tex: ["generic_0", "generic_1", "generic_2", "generic_3", "generic_4", "generic_5", "generic_6", "generic_7"] },
  poof: { tex: ["generic_7", "generic_6", "generic_5", "generic_4", "generic_3", "generic_2", "generic_1", "generic_0"], anim: true },
  smoke: { tex: ["generic_7", "generic_6", "generic_5", "generic_4", "generic_3", "generic_2", "generic_1", "generic_0"], anim: true },
  portal: { tex: ["generic_0", "generic_1", "generic_2", "generic_3", "generic_4", "generic_5", "generic_6", "generic_7"] },
  flame: { tex: ["flame"], glow: true },
  soul_flame: { tex: ["soul_fire_flame"], glow: true },
  lava: { tex: ["lava"], glow: true },
  heart: { tex: ["heart"] },
  angry: { tex: ["angry"] },
  happy: { tex: ["glint"] },
  crit: { tex: ["critical_hit"] },
  magic_crit: { tex: ["enchanted_hit"] },
  note: { tex: ["note"] },
  damage: { tex: ["damage"] },
  splash: { tex: ["splash_0", "splash_1", "splash_2", "splash_3"] },
  bubble: { tex: ["bubble"] },
  explosion: { tex: Array.from({ length: 16 }, (_, i) => "explosion_" + i), anim: true, glow: true },
  big_smoke: { tex: Array.from({ length: 12 }, (_, i) => "big_smoke_" + i), anim: true },
  effect: { tex: ["effect_7", "effect_6", "effect_5", "effect_4", "effect_3", "effect_2", "effect_1", "effect_0"], anim: true },
  end_rod: { tex: ["glitter_7", "glitter_6", "glitter_5", "glitter_4", "glitter_3", "glitter_2", "glitter_1", "glitter_0"], anim: true, glow: true },
  drip: { tex: ["drip_hang"] },
  cherry: { tex: Array.from({ length: 12 }, (_, i) => "cherry_" + i) },
  enchant: { tex: "abcdefghijklmnopqrstuvwxyz".split("").map((c) => "sga_" + c), glow: true }
};
class ParticleLayer {
  constructor(scene, max, tex) {
    this.max = max;
    this.n = 0;
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 4);
    this.size = new Float32Array(max);
    this.rect = new Float32Array(max * 4);
    this.glow = new Float32Array(max);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.max0 = new Float32Array(max);
    this.grav = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.set = new Array(max);
    this.fade = new Uint8Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(this.col, 4));
    g.setAttribute("aSize", new THREE.BufferAttribute(this.size, 1));
    g.setAttribute("aRect", new THREE.BufferAttribute(this.rect, 4));
    g.setAttribute("aGlow", new THREE.BufferAttribute(this.glow, 1));
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, uBright: { value: 1 }, uScale: { value: 500 } },
      vertexShader: "uniform float uScale; attribute vec4 aColor; attribute float aSize; attribute vec4 aRect; attribute float aGlow; varying vec4 vColor; varying vec4 vRect; varying float vGlow;void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale / max(0.05, -mv.z); vColor = aColor; vRect = aRect; vGlow = aGlow; }",
      fragmentShader: "uniform sampler2D map; uniform float uBright; varying vec4 vColor; varying vec4 vRect; varying float vGlow;void main(){ vec2 uv = vRect.xy + vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y) * vRect.zw; vec4 t = texture2D(map, uv); float a = t.a * vColor.a; if (a < 0.1) discard; gl_FragColor = vec4(t.rgb * vColor.rgb * mix(uBright, 1.0, vGlow), a); }",
      transparent: true,
      depthWrite: false
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 4;
    scene.add(this.points);
  }
  alloc() {
    if (this.n >= this.max) return -1;
    if (PARTICLE_LEVEL && Math.random() < (PARTICLE_LEVEL === 1 ? 0.5 : 0.85)) return -1;
    return this.n++;
  }
  copy(i, j) {
    const c3 = (a) => {
      a[i * 3] = a[j * 3];
      a[i * 3 + 1] = a[j * 3 + 1];
      a[i * 3 + 2] = a[j * 3 + 2];
    };
    const c4 = (a) => {
      for (let k = 0; k < 4; k++) a[i * 4 + k] = a[j * 4 + k];
    };
    c3(this.pos);
    c3(this.vel);
    c4(this.col);
    c4(this.rect);
    this.size[i] = this.size[j];
    this.glow[i] = this.glow[j];
    this.life[i] = this.life[j];
    this.max0[i] = this.max0[j];
    this.grav[i] = this.grav[j];
    this.drag[i] = this.drag[j];
    this.set[i] = this.set[j];
    this.fade[i] = this.fade[j];
  }
  update(dt, world, rectOf) {
    for (let i = 0; i < this.n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        const j = --this.n;
        if (i !== j) this.copy(i, j);
        i--;
        continue;
      }
      const k = i * 3;
      this.vel[k + 1] -= this.grav[i] * dt;
      const d = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[k] *= d;
      this.vel[k + 1] *= d;
      this.vel[k + 2] *= d;
      let nx = this.pos[k] + this.vel[k] * dt, ny = this.pos[k + 1] + this.vel[k + 1] * dt, nz = this.pos[k + 2] + this.vel[k + 2] * dt;
      if (this.vel[k + 1] < 0 && world) {
        const id = world.getBlock(Math.floor(nx), Math.floor(ny), Math.floor(nz));
        if (id && BLOCKS[id].solid) {
          ny = Math.floor(ny) + 1.001;
          this.vel[k + 1] = 0;
          this.vel[k] *= 0.7;
          this.vel[k + 2] *= 0.7;
        }
      }
      this.pos[k] = nx;
      this.pos[k + 1] = ny;
      this.pos[k + 2] = nz;
      const s = this.set[i];
      if (s && s.anim && rectOf) {
        const t = 1 - this.life[i] / this.max0[i], f = Math.min(s.tex.length - 1, Math.floor(t * s.tex.length));
        const r = rectOf(s.tex[f]);
        if (r) this.rect.set(r, i * 4);
      }
      if (this.fade[i]) this.col[i * 4 + 3] = Math.min(1, this.life[i] / this.max0[i] * 2);
    }
    const g = this.geo;
    g.setDrawRange(0, this.n);
    for (const a of ["position", "aColor", "aSize", "aRect", "aGlow"]) g.attributes[a].needsUpdate = true;
  }
}
class Particles {
  constructor(scene) {
    this.scene = scene;
    this.rects = {};
    this.sprites = new ParticleLayer(scene, 3e3, this.buildAtlas(false));
    this.blocks = new ParticleLayer(scene, 2e3, ATLAS.texture);
    this.real = false;
  }
  // 把原版 particle/ 贴图拼成一张图集；素材缺失时用程序方块占位
  buildAtlas(real) {
    const names = /* @__PURE__ */ new Set();
    for (const k in PT_SETS) for (const t2 of PT_SETS[k].tex) names.add(t2);
    const list = [...names], C = 32, cols = 16, rows = Math.ceil(list.length / cols);
    const cv = document.createElement("canvas");
    cv.width = C * cols;
    cv.height = C * rows;
    const ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    list.forEach((n, i) => {
      const x = i % cols * C, y = Math.floor(i / cols) * C;
      const src = real && PACK_IMG["vp_" + n] ? packCanvas("vp_" + n) : null;
      let w = 8, h = 8;
      if (src) {
        w = src.width;
        h = Math.min(src.height, src.width);
        ctx.drawImage(src, 0, 0, w, h, x, y, w, h);
      } else {
        const m = /_(\d+)$/.exec(n), s = m ? Math.max(2, 8 - +m[1]) : 6;
        ctx.fillStyle = "#fff";
        ctx.fillRect(x + (8 - s) / 2, y + (8 - s) / 2, s, s);
      }
      this.rects[n] = [x / cv.width, 1 - (y + h) / cv.height, w / cv.width, h / cv.height];
    });
    const t = new THREE.CanvasTexture(cv);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    return t;
  }
  rectOf(n) {
    return this.rects[n];
  }
  // 通用接口：type 见 PT_SETS；o = { color:[r,g,b], alpha, life(秒), size(格), grav, drag, glow, fade }
  spawn(type, x, y, z, vx, vy, vz, o) {
    o = o || {};
    const s = PT_SETS[type] || PT_SETS.generic, L = this.sprites, i = L.alloc();
    if (i < 0) return;
    L.pos[i * 3] = x;
    L.pos[i * 3 + 1] = y;
    L.pos[i * 3 + 2] = z;
    L.vel[i * 3] = vx || 0;
    L.vel[i * 3 + 1] = vy || 0;
    L.vel[i * 3 + 2] = vz || 0;
    const c = o.color || [255, 255, 255];
    L.col.set([c[0] / 255, c[1] / 255, c[2] / 255, o.alpha === void 0 ? 1 : o.alpha], i * 4);
    L.size[i] = o.size || 0.2 + Math.random() * 0.2;
    L.glow[i] = (o.glow !== void 0 ? o.glow : s.glow) ? 1 : 0;
    L.life[i] = L.max0[i] = o.life || 1;
    L.grav[i] = o.grav === void 0 ? 0 : o.grav;
    L.drag[i] = o.drag === void 0 ? 1.2 : o.drag;
    L.set[i] = s;
    L.fade[i] = o.fade ? 1 : 0;
    const tex = s.anim ? s.tex[0] : s.tex[Math.floor(Math.random() * s.tex.length)];
    L.rect.set(this.rects[tex] || [0, 0, 0, 0], i * 4);
  }
  // 兼容旧接口：有颜色的小粒子（原版 generic 精灵染色）
  add(x, y, z, vx, vy, vz, c, life, grav) {
    this.spawn("generic", x, y, z, vx, vy, vz, { color: c, life, grav: grav === void 0 ? 12 : grav, size: 0.12 + Math.random() * 0.1, drag: 0.3 });
  }
  burst(x, y, z, c, n, spread) {
    for (let i = 0; i < n; i++) this.add(
      x + (Math.random() - 0.5) * 0.5,
      y + (Math.random() - 0.5) * 0.5,
      z + (Math.random() - 0.5) * 0.5,
      (Math.random() - 0.5) * spread * 2,
      Math.random() * spread * 2,
      (Math.random() - 0.5) * spread * 2,
      c,
      0.4 + Math.random() * 0.6
    );
  }
  // 方块碎屑：从方块贴图上随机截 4x4 像素（原版 TerrainParticle）
  blockCrumb(id, x, y, z, vx, vy, vz, face) {
    const def = BLOCKS[id];
    if (!def || !def.tex && !def.texFn) return;
    const L = this.blocks, i = L.alloc();
    if (i < 0) return;
    const t = texOf(def, face === void 0 ? 4 : face, 0);
    const px2 = Math.floor(Math.random() * 12), py = Math.floor(Math.random() * 12);
    const uv = tileUV(t, px2, py, px2 + 4, py + 4);
    L.rect.set([uv.u0, Math.min(uv.v0, uv.v1), uv.u1 - uv.u0, Math.abs(uv.v1 - uv.v0)], i * 4);
    L.pos[i * 3] = x;
    L.pos[i * 3 + 1] = y;
    L.pos[i * 3 + 2] = z;
    L.vel[i * 3] = vx;
    L.vel[i * 3 + 1] = vy;
    L.vel[i * 3 + 2] = vz;
    const tint = def.tint ? [0.55, 0.8, 0.4] : [1, 1, 1], sh2 = 0.6 + Math.random() * 0.4;
    L.col.set([tint[0] * sh2, tint[1] * sh2, tint[2] * sh2, 1], i * 4);
    L.size[i] = 0.1 + Math.random() * 0.1;
    L.glow[i] = def.emit > 10 ? 1 : 0;
    L.life[i] = L.max0[i] = 0.4 + Math.random() * 0.8;
    L.grav[i] = 16;
    L.drag[i] = 0.4;
    L.set[i] = null;
    L.fade[i] = 0;
  }
  // 原版：方块破坏时 4x4x4 个碎屑
  blockBreak(x, y, z, id) {
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) {
      if (Math.random() < 0.45) continue;
      const ox = (a + 0.5) / 4, oy = (b + 0.5) / 4, oz = (c + 0.5) / 4;
      this.blockCrumb(id, x + ox, y + oy, z + oz, (ox - 0.5) * 3 + (Math.random() - 0.5), (oy - 0.5) * 3 + Math.random() * 2, (oz - 0.5) * 3 + (Math.random() - 0.5));
    }
  }
  // 挖掘中：被敲击的那个面上冒出碎屑
  blockHit(x, y, z, id, face) {
    const n = DIRS[face] || [0, 1, 0];
    const px2 = x + (n[0] ? n[0] > 0 ? 1.05 : -0.05 : Math.random()), py = y + (n[1] ? n[1] > 0 ? 1.05 : -0.05 : Math.random()), pz = z + (n[2] ? n[2] > 0 ? 1.05 : -0.05 : Math.random());
    this.blockCrumb(id, px2, py, pz, n[0] * 0.8 + (Math.random() - 0.5) * 0.6, n[1] * 0.8 + Math.random() * 0.8, n[2] * 0.8 + (Math.random() - 0.5) * 0.6, face);
  }
  update(dt, brightness) {
    if (!this.real && PACK_READY && PACK_IMG.vp_generic_0) {
      this.real = true;
      this.sprites.mat.uniforms.map.value = this.buildAtlas(true);
    }
    const g = typeof game !== "undefined" ? game : null;
    const scale = window.innerHeight * Math.min(window.devicePixelRatio, 2) / (2 * Math.tan((g && g.camera.fov || 70) * Math.PI / 360));
    const w = g && g.world;
    this.sprites.update(dt, w, (n) => this.rects[n]);
    this.blocks.update(dt, w, null);
    for (const L of [this.sprites, this.blocks]) {
      L.mat.uniforms.uBright.value = brightness;
      L.mat.uniforms.uScale.value = scale;
    }
  }
}
;
"use strict";
class Inventory {
  constructor(size) {
    this.slots = new Array(size || 36).fill(null);
  }
  maxStack(name) {
    const it = ITEMS[name];
    return it ? it.stack : 64;
  }
  add(name, count, dmg, ench) {
    const ms = this.maxStack(name);
    if (ench) {
      for (let i = 0; i < this.slots.length; i++) if (!this.slots[i]) {
        this.slots[i] = { id: name, n: count, dmg, ench };
        return 0;
      }
      return count;
    }
    if (ms > 1) for (let i = 0; i < this.slots.length && count > 0; i++) {
      const s = this.slots[i];
      if (s && s.id === name && s.n < ms) {
        const k = Math.min(ms - s.n, count);
        s.n += k;
        count -= k;
      }
    }
    for (let i = 0; i < this.slots.length && count > 0; i++) {
      if (!this.slots[i]) {
        const k = Math.min(ms, count);
        this.slots[i] = { id: name, n: k };
        if (dmg) this.slots[i].dmg = dmg;
        count -= k;
      }
    }
    return count;
  }
  count(name) {
    return this.slots.reduce((a, s) => a + (s && s.id === name ? s.n : 0), 0);
  }
  removeOne(name) {
    for (let i = this.slots.length - 1; i >= 0; i--) {
      const s = this.slots[i];
      if (s && s.id === name) {
        if (--s.n <= 0) this.slots[i] = null;
        return true;
      }
    }
    return false;
  }
  toJSON() {
    return this.slots;
  }
}
function raycastBlocks(world, o, d, maxDist, liquids) {
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
  const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
  const tdx = Math.abs(1 / d.x), tdy = Math.abs(1 / d.y), tdz = Math.abs(1 / d.z);
  let tmx = sx > 0 ? (x + 1 - o.x) * tdx : (o.x - x) * tdx;
  let tmy = sy > 0 ? (y + 1 - o.y) * tdy : (o.y - y) * tdy;
  let tmz = sz > 0 ? (z + 1 - o.z) * tdz : (o.z - z) * tdz;
  if (!isFinite(tmx)) tmx = Infinity;
  if (!isFinite(tmy)) tmy = Infinity;
  if (!isFinite(tmz)) tmz = Infinity;
  for (let i = 0; i < 200; i++) {
    const id = world.getBlock(x, y, z);
    if (id && (liquids ? isLiquid(id) ? (world.getMeta(x, y, z) & 7) === 0 && !(world.getMeta(x, y, z) & 8) : true : !isLiquid(id))) {
      const boxes = shapeBoxes(id, world.getMeta(x, y, z), worldNB(world, x, y, z));
      let best = null;
      for (const b of boxes) {
        const h = rayBox(o, d, x + b[0], y + b[1], z + b[2], x + b[3], y + b[4], z + b[5]);
        if (h && (!best || h.t < best.t)) best = h;
      }
      if (best && best.t <= maxDist) return { x, y, z, id, t: best.t, n: best.n, p: best.p };
    }
    const tmin = Math.min(tmx, tmy, tmz);
    if (tmin > maxDist) return null;
    if (tmx === tmin) {
      x += sx;
      tmx += tdx;
    } else if (tmy === tmin) {
      y += sy;
      tmy += tdy;
    } else {
      z += sz;
      tmz += tdz;
    }
  }
  return null;
}
function rayBox(o, d, x0, y0, z0, x1, y1, z1) {
  let tmin = -Infinity, tmax = Infinity, n = null;
  const ax = [[o.x, d.x, x0, x1, [-1, 0, 0], [1, 0, 0]], [o.y, d.y, y0, y1, [0, -1, 0], [0, 1, 0]], [o.z, d.z, z0, z1, [0, 0, -1], [0, 0, 1]]];
  for (const [oo, dd, a, b, na, nb] of ax) {
    if (Math.abs(dd) < 1e-9) {
      if (oo < a || oo > b) return null;
      continue;
    }
    let t1 = (a - oo) / dd, t2 = (b - oo) / dd, n1 = na, n2 = nb;
    if (t1 > t2) {
      [t1, t2] = [t2, t1];
      [n1, n2] = [n2, n1];
    }
    if (t1 > tmin) {
      tmin = t1;
      n = n1;
    }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  if (tmax < 0) return null;
  const t = Math.max(0, tmin);
  return { t, n: n || [0, 1, 0], p: [o.x + d.x * t, o.y + d.y * t, o.z + d.z * t] };
}
class Player extends Entity {
  constructor(game2, x, y, z) {
    super(game2, x, y, z);
    this.isPlayer = true;
    this.w = 0.3;
    this.h = 1.8;
    this.pitch = 0;
    this.mode = "survival";
    this.flying = false;
    this.health = 20;
    this.food = 20;
    this.sat = 5;
    this.exh = 0;
    this.air = 15;
    this.xp = 0;
    this.level = 0;
    this.inventory = new Inventory(36);
    this.sel = 0;
    this.alive = true;
    this.spawn = [x, y, z];
    this.mining = null;
    this.mineProg = 0;
    this.mineCd = 0;
    this.useCd = 0;
    this.attackCd = 0;
    this.regenT = 0;
    this.starveT = 0;
    this.drownT = 0;
    this.lavaT = 0;
    this.cactusT = 0;
    this.sprinting = false;
    this.sneaking = false;
    this.lastW = 0;
    this.lastSpace = 0;
    this.bob = 0;
    this.swing = 0;
    this.eatT = 0;
    this.bowT = 0;
    this.stepDist = 0;
    this.armor = [null, null, null, null];
    this.effects = {};
    this.absorb = 0;
  }
  // 落地：按摔落高度播放脚下方块的声音（原版行为），摔伤时另有摔落音效
  onLand(dist) {
    const below = this.world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y - 0.2), Math.floor(this.pos.z));
    if (dist > 0.4 && !this.inWater && this.mode !== "spectator") {
      const m = this.game.audio.material(below);
      this.game.audio.sfx("step." + m, null, Math.min(1, 0.35 + dist * 0.12), 0.75 + Math.random() * 0.1) || this.game.audio.stepSound(below);
      if (dist > 3.5 && this.mode === "survival") this.game.audio.sfx("fall", null, Math.min(1, dist / 10));
      if (below && dist > 1.5) {
        const n = Math.min(60, Math.floor(dist * 6));
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, r = Math.random() * 0.5;
          this.game.particles.blockCrumb(below, this.pos.x + Math.cos(a) * r, this.pos.y + 0.05, this.pos.z + Math.sin(a) * r, Math.cos(a) * 2, 1.5 + Math.random() * 2, Math.sin(a) * 2);
        }
      }
    }
    super.onLand(dist);
  }
  maxHealth() {
    return 20;
  }
  onClimbable() {
    const w = this.world;
    for (let y = Math.floor(this.pos.y); y <= Math.floor(this.pos.y + 1); y++)
      for (const [dx, dz] of [[0, 0], [0.32, 0], [-0.32, 0], [0, 0.32], [0, -0.32]]) {
        const id = w.getBlock(Math.floor(this.pos.x + dx), y, Math.floor(this.pos.z + dz));
        if (id && BLOCKS[id].climbable) return true;
      }
    return false;
  }
  armorPoints() {
    let p = 0, t = 0;
    for (const s of this.armor) if (s && ITEMS[s.id] && ITEMS[s.id].armor) {
      p += ITEMS[s.id].armor.points;
      t += ITEMS[s.id].armor.tough;
    }
    return [p, t];
  }
  armorEnch(id) {
    let n = 0;
    for (const s of this.armor) n += enchLv(s, id);
    return n;
  }
  eye() {
    return new THREE.Vector3(this.pos.x, this.pos.y + (this.sneaking ? 1.27 : 1.62), this.pos.z);
  }
  lookDir() {
    const cp = Math.cos(this.pitch);
    return new THREE.Vector3(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp);
  }
  held() {
    return this.inventory.slots[this.sel];
  }
  holding() {
    const h = this.held();
    return h ? h.id : null;
  }
  addXp(n) {
    this.xp += n;
    for (; ; ) {
      const need = this.level < 16 ? 2 * this.level + 7 : this.level < 31 ? 5 * this.level - 38 : 9 * this.level - 158;
      if (this.xp < need) break;
      this.xp -= need;
      this.level++;
      this.game.audio.play("levelup");
    }
    if (n > 0) this.game.audio.play("xp");
  }
  hurt(dmg, src, attacker) {
    if (!this.alive || this.mode !== "survival" || dmg <= 0) return false;
    if (this.hurtTime > 0 && src !== "void" && src !== "starve" && src !== "drown" && src !== "poison" && src !== "wither") return false;
    const fireSrc = src === "lava" || src === "fire";
    if (fireSrc && effLv(this, "fire_resistance")) return false;
    if (src === "fall" && effLv(this, "slow_falling")) return false;
    const bypass = ["void", "starve", "drown", "magic", "poison", "wither"].includes(src);
    if (!bypass) {
      const [pts, tough] = this.armorPoints();
      if (pts) {
        dmg = armorReduce(dmg, pts, tough);
        for (let i = 0; i < 4; i++) this.damageArmor(i, 1);
      }
      let epf = this.armorEnch("protection");
      if (fireSrc) epf += 2 * this.armorEnch("fire_protection");
      if (src === "explosion") epf += 2 * this.armorEnch("blast_protection");
      if (src === "arrow") epf += 2 * this.armorEnch("projectile_protection");
      if (src === "fall") epf += 3 * enchLv(this.armor[3], "feather_falling");
      dmg *= 1 - Math.min(20, epf) * 0.04;
      const th = this.armorEnch("thorns");
      if (th && attacker && attacker.hurt && Math.random() < 0.15 * th) attacker.hurt(1 + rnd(3), "thorns", this);
    }
    const res = effLv(this, "resistance");
    if (res && src !== "void") dmg *= Math.max(0, 1 - 0.2 * res);
    for (const f of FEATURES) if (f.damageTaken) dmg = f.damageTaken(this.game, this, dmg, src, attacker);
    const diff = this.game.rules.difficulty || "normal";
    if (attacker && attacker.def) dmg = diff === "peaceful" ? 0 : diff === "easy" ? Math.min(dmg / 2 + 1, dmg) : diff === "hard" ? dmg * 1.5 : dmg;
    if (dmg <= 0) return false;
    this.game.stats.damage = (this.game.stats.damage || 0) + dmg;
    if (this.absorb > 0) {
      const a = Math.min(this.absorb, dmg);
      this.absorb -= a;
      dmg -= a;
    }
    this.health -= dmg;
    this.hurtTime = 0.5;
    this.exh += 0.1;
    this.game.audio.play("hurt");
    this.game.ui.flashDamage();
    if (attacker) {
      const dx = this.pos.x - attacker.pos.x, dz = this.pos.z - attacker.pos.z, l = Math.hypot(dx, dz) || 1;
      this.vel.x += dx / l * 6;
      this.vel.z += dz / l * 6;
      this.vel.y = 5;
    }
    if (this.health <= 0) this.die(src, attacker);
    return true;
  }
  damageArmor(i, n) {
    const s = this.armor[i];
    if (!s || this.mode !== "survival") return;
    const it = ITEMS[s.id];
    if (!it.durability) return;
    const ub = enchLv(s, "unbreaking");
    if (ub && Math.random() > 1 / (ub + 1)) return;
    s.dmg = (s.dmg || 0) + n;
    if (s.dmg >= it.durability) {
      this.armor[i] = null;
      this.game.audio.play("break_tool");
      this.game.ui.refresh();
    }
  }
  die(src, attacker) {
    this.health = 0;
    this.alive = false;
    clearEffects(this);
    const msg = { fall: "从高处摔了下来", lava: "试图在熔岩里游泳", drown: "淹死了", starve: "饿死了", explosion: "被炸死了", void: "掉出了这个世界", cactus: "被戳死了", arrow: "被射杀" }[src] || (attacker ? "被" + attacker.def.zh + "杀死了" : "死了");
    if (!this.game.rules.keepInventory) {
      for (let i = 0; i < 36; i++) {
        const s = this.inventory.slots[i];
        if (s) {
          this.game.dropItem(this.pos.x, this.pos.y + 1, this.pos.z, s.id, s.n, s.dmg, s.ench);
          this.inventory.slots[i] = null;
        }
      }
      for (let i = 0; i < 4; i++) {
        const s = this.armor[i];
        if (s) {
          this.game.dropItem(this.pos.x, this.pos.y + 1, this.pos.z, s.id, s.n, s.dmg, s.ench);
          this.armor[i] = null;
        }
      }
      this.xp = 0;
      this.level = 0;
    }
    this.game.ui.showDeath("玩家" + msg);
  }
  respawn() {
    this.alive = true;
    this.health = 20;
    this.food = 20;
    this.sat = 5;
    this.air = 15;
    this.fire = 0;
    clearEffects(this);
    this.pos.set(this.spawn[0], this.spawn[1], this.spawn[2]);
    this.vel.set(0, 0, 0);
    this.fallDist = 0;
  }
  update(dt) {
    const g = this.game, inp = g.input, world = this.world;
    if (this.hurtTime > 0) this.hurtTime -= dt;
    if (!this.alive) return;
    tickEffects(this, dt);
    const playing = g.state === "playing";
    const key = (k) => playing && inp.keys.has(k);
    let fw = 0, st = 0;
    if (key("KeyW")) fw += 1;
    if (key("KeyS")) fw -= 1;
    if (key("KeyA")) st -= 1;
    if (key("KeyD")) st += 1;
    this.sneaking = (g.settings.toggleSneak ? !!this.sneakToggled && playing : key("ShiftLeft")) && !this.flying;
    if (key("ControlLeft") && fw > 0) this.sprinting = true;
    if (fw <= 0 || this.sneaking || this.food <= 6 && this.mode === "survival" || this.horizHit && !this.flying) this.sprinting = false;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    let mx = -sin * fw + cos * st, mz = -cos * fw - sin * st;
    const ml = Math.hypot(mx, mz);
    if (ml > 0) {
      mx /= ml;
      mz /= ml;
    }
    if (this.mode === "spectator") this.flying = true;
    let moved = false;
    for (const f of FEATURES) if (f.playerMove && f.playerMove(g, this, dt, { fw, st, mx, mz, jump: key("Space"), sneak: key("ShiftLeft") })) {
      moved = true;
      break;
    }
    if (moved) {
      this.fallDist = 0;
      this.checkFluids();
    } else if (this.flying) {
      const sp = this.sprinting ? 21.6 : 10.9;
      const k = Math.min(1, dt * 10);
      this.vel.x += (mx * sp - this.vel.x) * k;
      this.vel.z += (mz * sp - this.vel.z) * k;
      let vy = 0;
      if (key("Space")) vy += 7.5;
      if (key("ShiftLeft")) vy -= 7.5;
      this.vel.y += (vy - this.vel.y) * k;
      if (this.mode === "spectator") {
        this.pos.addScaledVector(this.vel, dt);
      } else {
        this.move(this.vel.x * dt, this.vel.y * dt, this.vel.z * dt);
        if (this.onGround && this.mode === "creative") this.flying = false;
      }
      this.fallDist = 0;
      this.checkFluids();
    } else {
      this.checkFluids();
      let sp = this.sneaking ? 1.31 : this.sprinting ? 5.61 : 4.317;
      sp *= (1 + 0.2 * effLv(this, "speed")) * Math.max(0.1, 1 - 0.15 * effLv(this, "slowness"));
      if (this.inWater) sp *= 0.5 + 0.17 * Math.min(3, enchLv(this.armor[3], "depth_strider"));
      if (this.inLava) sp *= 0.3;
      const k = this.onGround ? Math.min(1, dt * 18) : this.inWater ? Math.min(1, dt * 6) : Math.min(1, dt * 3.5);
      this.vel.x += (mx * sp - this.vel.x) * k;
      this.vel.z += (mz * sp - this.vel.z) * k;
      if (key("Space")) {
        if (this.inWater || this.inLava) {
          if (this.sub > 1.75) this.vel.y = Math.min(this.vel.y + 30 * dt, 3.2);
          else this.swimFloat(1.1 + Math.sin(performance.now() / 700) * 0.06, dt);
          if (this.horizHit && this.sub < 1.6) this.vel.y = Math.max(this.vel.y, 5.5);
        } else if (this.onGround && this.jumpCd <= 0) {
          this.vel.y = 9 + 1.6 * effLv(this, "jump_boost");
          this.jumpCd = 0.25;
          g.stats.jumps = (g.stats.jumps || 0) + 1;
          g.audio.stepSound(world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y - 0.1), Math.floor(this.pos.z)));
          if (this.sprinting) {
            this.vel.x -= sin * 2;
            this.vel.z -= cos * 2;
            this.exh += 0.2;
          } else this.exh += 0.05;
          const under = world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y), Math.floor(this.pos.z));
          if (under === B.shelf_mushroom) this.vel.y = 13;
        }
      }
      this.jumpCd = (this.jumpCd || 0) - dt;
      if (this.inWater) {
        for (let d = 1; d < 8; d++) {
          const id = world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y) - d, Math.floor(this.pos.z));
          if (id === B.potent_sulfur) {
            this.vel.y = Math.min(this.vel.y + 40 * dt, 7);
            break;
          }
          if (id !== B.water) break;
        }
      }
      const ox = this.pos.x, oz = this.pos.z;
      if (this.sneaking && this.onGround) {
        const tryX = this.pos.x + this.vel.x * dt, tryZ = this.pos.z + this.vel.z * dt;
        if (boxFree(world, tryX, this.pos.y - 0.6, this.pos.z, this.w, 0.55)) this.vel.x = 0;
        if (boxFree(world, this.pos.x, this.pos.y - 0.6, tryZ, this.w, 0.55)) this.vel.z = 0;
      }
      if (this.onClimbable()) {
        this.fallDist = 0;
        if (fw !== 0 || st !== 0 || this.horizHit || key("Space")) this.vel.y = Math.max(this.vel.y, 2.4);
        else if (this.sneaking) this.vel.y = Math.max(this.vel.y, 0);
        else this.vel.y = Math.max(this.vel.y, -2.4);
      }
      this.physics(dt, false);
      const moved2 = Math.hypot(this.pos.x - ox, this.pos.z - oz);
      if (this.inWater && !this.onGround) {
        this.swimDist = (this.swimDist || 0) + moved2 + Math.abs(this.vel.y) * dt * 0.5;
        if (this.swimDist > 1.4) {
          this.swimDist = 0;
          g.audio.stepSound(0, true);
        }
      } else if (this.onGround) {
        this.stepDist += moved2;
        if (this.stepDist > 1.8) {
          this.stepDist = 0;
          g.audio.stepSound(world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y - 0.1), Math.floor(this.pos.z)), this.inWater);
        }
      }
      if (this.sprinting) this.exh += moved2 * 0.1;
      g.stats.distance = (g.stats.distance || 0) + moved2;
      if (g.settings.autoJump && this.onGround && this.horizHit && fw > 0 && !this.sneaking && this.jumpCd <= 0) {
        const ax = Math.floor(this.pos.x - Math.sin(this.yaw) * 0.6), az = Math.floor(this.pos.z - Math.cos(this.yaw) * 0.6), ay = Math.floor(this.pos.y);
        if (BLOCKS[world.getBlock(ax, ay, az)].solid && !BLOCKS[world.getBlock(ax, ay + 1, az)].solid && !BLOCKS[world.getBlock(ax, ay + 2, az)].solid) {
          this.vel.y = 9;
          this.jumpCd = 0.3;
        }
      }
      this.bob += moved2 * 2.2;
    }
    if (this.mode === "survival") {
      if (this.inLava) {
        this.fire = 8;
        this.lavaT -= dt;
        if (this.lavaT <= 0) {
          this.lavaT = 0.5;
          this.hurtTime = 0;
          this.hurt(4, "lava");
        }
      }
      if (this.inWater) this.fire = 0;
      if (this.fire > 0) {
        this.fire -= dt;
        this.fireT = (this.fireT || 0) - dt;
        if (this.fireT <= 0) {
          this.fireT = 1;
          this.hurtTime = 0;
          this.hurt(1, "lava");
        }
      }
      if (this.eyeInWater && !effLv(this, "water_breathing")) {
        const rs = enchLv(this.armor[0], "respiration");
        if (!rs || Math.random() < 1 / (rs + 1)) this.air -= dt;
        if (this.air <= 0) {
          this.air = 0;
          this.drownT -= dt;
          if (this.drownT <= 0) {
            this.drownT = 1;
            this.hurtTime = 0;
            this.hurt(2, "drown");
          }
        }
      } else this.air = Math.min(15, this.air + dt * 5);
      this.cactusT -= dt;
      if (this.cactusT <= 0) {
        const bs = gatherBoxes(world, this.pos.x - this.w - 0.05, this.pos.y, this.pos.z - this.w - 0.05, this.pos.x + this.w + 0.05, this.pos.y + this.h, this.pos.z + this.w + 0.05);
        for (let x = Math.floor(this.pos.x - 0.4); x <= Math.floor(this.pos.x + 0.4); x++) for (let z = Math.floor(this.pos.z - 0.4); z <= Math.floor(this.pos.z + 0.4); z++) for (let y = Math.floor(this.pos.y); y <= Math.floor(this.pos.y + 1.7); y++) {
          if (world.getBlock(x, y, z) === B.cactus) {
            this.cactusT = 0.5;
            this.hurt(1, "cactus");
          }
        }
      }
      if (g.rules.difficulty === "peaceful") {
        this.food = 20;
        this.exh = 0;
        this.peaceT = (this.peaceT || 0) + dt;
        if (this.peaceT > 2 && this.health < 20) {
          this.peaceT = 0;
          this.health = Math.min(20, this.health + 1);
        }
      }
      if (this.exh >= 4) {
        this.exh -= 4;
        if (this.sat > 0) this.sat = Math.max(0, this.sat - 1);
        else this.food = Math.max(0, this.food - 1);
      }
      this.regenT += dt;
      if (this.food >= 18 && this.health < 20 && this.regenT > (this.sat > 0 && this.food >= 20 ? 0.5 : 4)) {
        this.regenT = 0;
        this.health = Math.min(20, this.health + 1);
        this.exh += 6;
      }
      if (this.food <= 0) {
        this.starveT += dt;
        if (this.starveT > 4) {
          this.starveT = 0;
          if (this.health > 1) {
            this.hurtTime = 0;
            this.hurt(1, "starve");
          }
        }
      }
    } else {
      this.air = 15;
      this.fire = 0;
    }
    this.mineCd -= dt;
    this.useCd -= dt;
    this.attackCd -= dt;
    if (this.swing > 0) this.swing = Math.max(0, this.swing - dt * 3.5);
    if (playing && this.mode !== "spectator") this.interact(dt);
    else {
      this.mining = null;
      this.mineProg = 0;
    }
  }
  target() {
    const eye = this.eye(), dir = this.lookDir(), reach = this.mode === "creative" ? 5 : 4.5;
    const hit = raycastBlocks(this.world, eye, dir, reach, false);
    let mob = null, mt = hit ? hit.t : reach;
    for (const m of this.game.mobs) {
      if (m.dead) continue;
      const h = rayBox(eye, dir, m.pos.x - m.w, m.pos.y, m.pos.z - m.w, m.pos.x + m.w, m.pos.y + m.h, m.pos.z + m.w);
      if (h && h.t < mt) {
        mt = h.t;
        mob = m;
      }
    }
    return { block: mob ? null : hit, mob };
  }
  interact(dt) {
    const g = this.game, inp = g.input, world = this.world;
    const tg = this.target();
    g.highlight(tg.block);
    if (inp.mouse[0] || inp.mouseClicked[0]) {
      if (tg.mob) {
        if (inp.mouseClicked[0] && this.attackCd <= 0) this.attack(tg.mob);
        this.mining = null;
        this.mineProg = 0;
      } else if (tg.block) {
        const b = tg.block;
        if (!this.mining || this.mining.x !== b.x || this.mining.y !== b.y || this.mining.z !== b.z) {
          this.mining = { x: b.x, y: b.y, z: b.z };
          this.mineProg = 0;
        }
        if (this.mineCd <= 0) {
          this.swing = 1;
          const t = this.breakTime(b.id);
          this.mineProg += dt / t;
          this.mineSoundT = (this.mineSoundT || 0) - dt;
          if (this.mineSoundT <= 0) {
            this.mineSoundT = 0.25;
            g.audio.digSound(b.id, 0.4);
          }
          this.hitPartT = (this.hitPartT || 0) - dt;
          if (this.hitPartT <= 0) {
            this.hitPartT = 0.05;
            const n = b.n || [0, 1, 0];
            g.particles.blockHit(b.x, b.y, b.z, b.id, DIRS.findIndex((d) => d[0] === n[0] && d[1] === n[1] && d[2] === n[2]));
          }
          if (this.mineProg >= 1) this.finishBreak(b);
        }
      } else {
        this.mining = null;
        this.mineProg = 0;
        if (inp.mouseClicked[0]) this.swing = 1;
      }
    } else {
      this.mining = null;
      this.mineProg = 0;
    }
    g.setCrack(this.mining, this.mineProg);
    const held = this.held(), it = held ? ITEMS[held.id] : null;
    if (inp.mouse[2] || inp.mouseClicked[2]) {
      const interactable = tg.block && !this.sneaking && (BLOCKS[tg.block.id].interact || BLOCKS[tg.block.id].useable);
      if (it && it.food && !interactable && !(it.canUse && tg.block && it.canUse(this, tg.block)) && (this.food < 20 && this.mode !== "creative" || it.alwaysEat)) {
        this.eatT += dt;
        this.swing = 0.3;
        if (Math.floor(this.eatT * 5) !== Math.floor((this.eatT - dt) * 5)) g.audio.play(it.drink ? "drink" : "eat");
        if (this.eatT >= (it.eatTime || 1.6)) {
          this.eatT = 0;
          this.eat(held);
        }
        return;
      }
      if (held && held.id === "bow") {
        this.bowT += dt;
        return;
      }
      if (inp.mouseClicked[2]) {
        this.useCd = 0.25;
        this.use(tg, true);
      } else if (this.useCd <= 0) {
        this.useCd = 0.2;
        if (it && it.block !== void 0) this.use(tg, false);
      }
    } else {
      this.eatT = 0;
      if (this.bowT > 0) {
        this.shootBow();
        this.bowT = 0;
      }
    }
  }
  breakTime(id) {
    const def = BLOCKS[id];
    if (this.mode === "creative") return 0.01;
    if (def.hard < 0) return Infinity;
    if (def.hard === 0) return 0.05;
    const h = this.held(), tool = h && ITEMS[h.id] ? ITEMS[h.id].tool : null;
    let speed = 1;
    const eff = tool && (tool.type === def.tool || tool.type === "shears" && def.leaves || tool.type === "sword" && def.leaves);
    if (eff) {
      speed = tool.speed;
      const e = enchLv(h, "efficiency");
      if (e) speed += e * e + 1;
    }
    speed *= 1 + 0.2 * effLv(this, "haste");
    const fat = effLv(this, "mining_fatigue");
    if (fat) speed *= Math.pow(0.3, Math.min(4, fat));
    for (const f of FEATURES) if (f.breakSpeed) speed = f.breakSpeed(this.game, this, id, speed);
    const can = this.canHarvest(def, tool);
    let t = def.hard * (can ? 1.5 : 5) / speed;
    if (this.eyeInWater && !enchLv(this.armor[0], "aqua_affinity")) t *= 5;
    if (!this.onGround && !this.flying && !this.inWater) t *= 5;
    return t;
  }
  canHarvest(def, tool) {
    return !def.tier || tool && tool.type === def.tool && tool.tier >= def.tier;
  }
  finishBreak(b) {
    const g = this.game, world = this.world, def = BLOCKS[b.id];
    const h = this.held(), tool = h && ITEMS[h.id] ? ITEMS[h.id].tool : null;
    g.particles.blockBreak(b.x, b.y, b.z, b.id);
    g.audio.digSound(b.id, 1);
    this.mining = null;
    this.mineProg = 0;
    this.mineCd = this.mode === "creative" ? 0.2 : 0.05;
    g.stats.mined = (g.stats.mined || 0) + 1;
    if (this.mode === "creative") {
      world.setBlock(b.x, b.y, b.z, 0);
      return;
    }
    const meta = world.getMeta(b.x, b.y, b.z);
    world.setBlock(b.x, b.y, b.z, 0);
    for (const f of FEATURES) if (f.onBreak) f.onBreak(g, b.x, b.y, b.z, b.id, meta, this);
    if (this.canHarvest(def, tool)) {
      let drops = blockDrops(b.id, meta);
      if (tool && tool.type === "shears" && (def.leaves || b.id === B.short_grass || b.id === B.fern)) drops = [[def.name, 1]];
      if (enchLv(h, "silk_touch") && ITEMS[def.name] && !def.noSilk) drops = [[def.name, 1]];
      else if (enchLv(h, "fortune") && def.xp) {
        const fo = enchLv(h, "fortune");
        drops = drops.map(([n, c]) => [n, c * (1 + Math.max(0, rnd(fo + 1) - 1))]);
      }
      for (const f of FEATURES) if (f.drops) drops = f.drops(g, this, b.id, meta, drops);
      for (const [n, c] of drops) if (c > 0) g.dropItem(b.x + 0.5, b.y + 0.3, b.z + 0.5, n, c);
      if (def.xp) this.addXp(def.xp);
    }
    this.exh += 5e-3;
    if (tool && def.hard > 0) this.damageHeld(1);
  }
  damageHeld(n) {
    const h = this.held();
    if (!h || this.mode !== "survival") return;
    const it = ITEMS[h.id];
    if (!it.durability) return;
    const ub = enchLv(h, "unbreaking");
    if (ub && Math.random() > 1 / (ub + 1)) return;
    h.dmg = (h.dmg || 0) + n;
    if (h.dmg >= it.durability) {
      this.inventory.slots[this.sel] = null;
      this.game.audio.play("break_tool");
    }
    this.game.ui.refresh();
  }
  attack(mob) {
    const h = this.held(), tool = h && ITEMS[h.id] ? ITEMS[h.id].tool : null;
    let dmg = tool ? tool.dmg : 1;
    dmg += 3 * effLv(this, "strength") - 4 * effLv(this, "weakness");
    const sh2 = enchLv(h, "sharpness");
    if (sh2) dmg += 0.5 * sh2 + 0.5;
    if (mob.def.undead) dmg += 2.5 * enchLv(h, "smite");
    if (mob.def.arthropod) dmg += 2.5 * enchLv(h, "bane_of_arthropods");
    for (const f of FEATURES) if (f.attack) dmg = f.attack(this.game, this, mob, dmg);
    mob.lootLvl = enchLv(h, "looting");
    const crit = this.vel.y < -1 && !this.onGround && !this.inWater;
    if (crit) dmg *= 1.5;
    const P = this.game.particles, cy = mob.pos.y + mob.h * 0.5;
    const ring = (type, n) => {
      for (let i = 0; i < n; i++) {
        const vx = Math.random() * 2 - 1, vy = Math.random() * 2 - 1, vz = Math.random() * 2 - 1;
        P.spawn(type, mob.pos.x + vx * mob.w, cy + vy * mob.h * 0.4, mob.pos.z + vz * mob.w, vx * 3, vy * 3 + 1, vz * 3, { life: 0.4 + Math.random() * 0.3, grav: 6, size: 0.15 + Math.random() * 0.1 });
      }
    };
    if (crit) ring("crit", 16);
    if (sh2 || enchLv(h, "smite") || enchLv(h, "bane_of_arthropods")) ring("magic_crit", 12);
    this.swing = 1;
    this.attackCd = tool && tool.type === "sword" ? 0.3 : tool && tool.type === "axe" ? 0.6 : 0.25;
    if (mob.hurt(Math.ceil(dmg), "player", this)) {
      const kb = enchLv(h, "knockback") + (this.sprinting ? 1 : 0);
      if (kb) {
        mob.vel.x -= Math.sin(this.yaw) * 4 * kb;
        mob.vel.z -= Math.cos(this.yaw) * 4 * kb;
        this.sprinting = false;
      }
      const fa = enchLv(h, "fire_aspect");
      if (fa) mob.fire = 4 * fa;
      this.exh += 0.1;
      if (tool) this.damageHeld(tool.type === "sword" ? 1 : 2);
    }
    this.game.audio.play("attack");
  }
  eat(held) {
    const it = ITEMS[held.id];
    this.food = Math.min(20, this.food + it.food[0]);
    this.sat = Math.min(this.food, this.sat + it.food[1]);
    if (held.id === "rotten_flesh" && Math.random() < 0.8) applyEffect(this, "hunger", 30, 0);
    this.game.audio.play(it.drink ? "drink" : "burp");
    const back = it.onEat ? it.onEat(this, held, this.game) : null;
    if (this.mode === "survival") {
      held.n--;
      if (held.n <= 0) this.inventory.slots[this.sel] = back ? { id: back, n: 1 } : null;
      else if (back && this.inventory.add(back, 1)) this.game.dropItem(this.pos.x, this.pos.y + 1, this.pos.z, back, 1);
    }
    this.game.ui.refresh();
  }
  shootBow() {
    const g = this.game;
    if (this.bowT < 0.15) return;
    const bow = this.held();
    if (this.mode === "survival" && !enchLv(bow, "infinity") && !this.inventory.removeOne("arrow")) return;
    if (this.mode === "survival" && enchLv(bow, "infinity") && !this.inventory.count("arrow")) return;
    const p = Math.min(1, this.bowT / 1);
    const e = this.eye(), d = this.lookDir();
    const ar = new Arrow(g, e.x + d.x * 0.5, e.y + d.y * 0.5, e.z + d.z * 0.5, d.x * 50 * p, d.y * 50 * p, d.z * 50 * p, this, (6 * p + 1) * (1 + 0.25 * enchLv(bow, "power")));
    ar.punch = enchLv(bow, "punch");
    ar.flame = enchLv(bow, "flame");
    g.entities.push(ar);
    g.audio.play("bow");
    this.damageHeld(1);
    g.ui.refresh();
  }
  consume(n) {
    if (this.mode !== "survival") return;
    const h = this.held();
    if (!h) return;
    h.n -= n || 1;
    if (h.n <= 0) this.inventory.slots[this.sel] = null;
    this.game.ui.refresh();
  }
  use(tg, fresh) {
    if (fresh === void 0) fresh = true;
    const g = this.game, world = this.world, held = this.held(), it = held ? ITEMS[held.id] : null;
    this.swing = 0.6;
    if (!fresh) {
      if (!tg.block || !it || it.block === void 0) return;
      for (const f of FEATURES) if (f.useItem && f.useItem(g, this, tg.block, held)) return;
      this.placeHeld(tg.block, held, it);
      return;
    }
    if (tg.mob) {
      const m = tg.mob;
      for (const f of FEATURES) if (f.useMob && f.useMob(g, this, m, held)) return;
      if (it && it.spawnEgg) {
        g.spawnMob(it.spawnEgg, m.pos.x, m.pos.y, m.pos.z, { small: true });
        this.consume();
        return;
      }
      if (held && held.id === "shears" && m.type === "sheep" && !m.sheared && !m.small) {
        m.setSheared(true);
        g.dropItem(m.pos.x, m.pos.y + 1, m.pos.z, "white_wool", 1 + rnd(2));
        g.audio.play("shear");
        this.damageHeld(1);
        return;
      }
      if (held && m.def.food === held.id && !m.small && m.breedCd <= 0 && m.love <= 0) {
        m.love = 30;
        this.consume();
        for (let i = 0; i < 7; i++) g.particles.spawn("heart", m.pos.x + (Math.random() - 0.5) * m.w * 2, m.pos.y + m.h * 0.6 + Math.random() * 0.5, m.pos.z + (Math.random() - 0.5) * m.w * 2, 0, 0.6, 0, { life: 1, size: 0.2, drag: 1 });
        return;
      }
      if (m.type === "sulfur_cube" && held && it.block !== void 0 && !m.absorbed) {
        m.setAbsorbed(held.id);
        this.consume();
        g.audio.play("slime");
        return;
      }
      if (m.type === "sulfur_cube" && held && held.id === "flint_and_steel" && m.absorbed === "tnt") {
        m.dead = true;
        g.explode(m.pos.x, m.pos.y + 0.5, m.pos.z, 3);
        this.damageHeld(1);
        return;
      }
      if (m.type === "sulfur_cube" && !held && m.absorbed) {
        g.dropItem(m.pos.x, m.pos.y + 1, m.pos.z, m.absorbed, 1);
        m.setAbsorbed(null);
        m.model.P.core.visible = true;
        return;
      }
      return;
    }
    const b = tg.block;
    if (b && !this.sneaking) {
      for (const f of FEATURES) if (f.useBlock && f.useBlock(g, this, b, held)) return;
      const def = BLOCKS[b.id];
      if (def.interact === "crafting") {
        g.ui.openScreen("crafting");
        return;
      }
      if (def.interact === "furnace") {
        g.ui.openScreen("furnace", [b.x, b.y, b.z]);
        return;
      }
      if (def.interact === "chest") {
        g.ui.openScreen("chest", [b.x, b.y, b.z]);
        g.audio.play("chest");
        return;
      }
      if (def.interact === "bed") {
        g.trySleep(b);
        return;
      }
      if (def.interact === "tnt" && held && (held.id === "flint_and_steel" || held.id === "fire_charge")) {
        world.setBlock(b.x, b.y, b.z, 0);
        g.entities.push(new PrimedTNT(g, b.x, b.y, b.z));
        if (held.id === "fire_charge") this.consume();
        else this.damageHeld(1);
        return;
      }
    }
    for (const f of FEATURES) if (f.useItem && f.useItem(g, this, b, held)) return;
    if (it && it.armor) {
      const i = ARMOR_SLOTS.indexOf(it.armor.slot);
      const old = this.armor[i];
      this.armor[i] = held;
      this.inventory.slots[this.sel] = old || null;
      g.audio.play("armor");
      g.ui.refresh();
      return;
    }
    if (!held) return;
    if (held.id === "bucket") {
      const lh = raycastBlocks(world, this.eye(), this.lookDir(), 5, true);
      if (lh && isLiquid(lh.id)) {
        world.setBlock(lh.x, lh.y, lh.z, 0);
        const full = lh.id === B.water ? "water_bucket" : "lava_bucket";
        if (this.mode === "survival") {
          if (held.n > 1) {
            held.n--;
            if (this.inventory.add(full, 1)) g.dropItem(this.pos.x, this.pos.y + 1, this.pos.z, full, 1);
          } else this.inventory.slots[this.sel] = { id: full, n: 1 };
        }
        g.audio.play("bucket");
        g.ui.refresh();
      }
      return;
    }
    if (!b) return;
    const tgtRepl = BLOCKS[b.id].replaceable && !isLiquid(b.id);
    const px2 = tgtRepl ? b.x : b.x + b.n[0], py = tgtRepl ? b.y : b.y + b.n[1], pz = tgtRepl ? b.z : b.z + b.n[2];
    if (held.id === "water_bucket" || held.id === "lava_bucket") {
      const cur = world.getBlock(px2, py, pz);
      if (cur === 0 || BLOCKS[cur].replaceable) {
        world.setBlock(px2, py, pz, held.id === "water_bucket" ? B.water : B.lava, 0);
        if (this.mode === "survival") this.inventory.slots[this.sel] = { id: "bucket", n: 1 };
        g.audio.play("bucket");
        g.ui.refresh();
      }
      return;
    }
    if (held.id === "flint_and_steel") {
      if (b.id === B.tnt) {
        world.setBlock(b.x, b.y, b.z, 0);
        g.entities.push(new PrimedTNT(g, b.x, b.y, b.z));
        this.damageHeld(1);
      }
      return;
    }
    if (held.id === "bone_meal") {
      const def = BLOCKS[b.id];
      let used = false;
      if (def.sapling) {
        world.growTree(b.x, b.y, b.z, def.sapling);
        used = true;
      } else if (def.crop) {
        world.setMeta(b.x, b.y, b.z, Math.min(7, world.getMeta(b.x, b.y, b.z) + 2 + rnd(3)));
        used = true;
      } else if (b.id === B.grass_block) {
        for (let i = 0; i < 20; i++) {
          const x = b.x + rnd(6) - 3, z = b.z + rnd(6) - 3;
          if (world.getBlock(x, b.y, z) === B.grass_block && world.getBlock(x, b.y + 1, z) === 0) world.setBlock(x, b.y + 1, z, Math.random() < 0.85 ? B.short_grass : [B.dandelion, B.poppy][rnd(1)]);
        }
        used = true;
      }
      if (used) {
        for (let i = 0; i < 15; i++) g.particles.spawn("happy", b.x + Math.random(), b.y + Math.random() * 1.2, b.z + Math.random(), 0, 0.3, 0, { life: 1 + Math.random(), size: 0.18, drag: 2 });
        this.consume();
      }
      return;
    }
    if (it.tool && it.tool.type === "hoe" && (b.id === B.grass_block || b.id === B.dirt) && world.getBlock(b.x, b.y + 1, b.z) === 0) {
      world.setBlock(b.x, b.y, b.z, B.farmland);
      g.audio.digSound(B.dirt, 1);
      this.damageHeld(1);
      return;
    }
    if (held.id === "wheat_seeds") {
      if (b.id === B.farmland && b.n[1] === 1 && world.getBlock(b.x, b.y + 1, b.z) === 0) {
        world.setBlock(b.x, b.y + 1, b.z, B.wheat, 0);
        this.consume();
        g.audio.digSound(B.grass_block, 1);
      }
      return;
    }
    if (it.spawnEgg) {
      g.spawnMob(it.spawnEgg, px2 + 0.5, py, pz + 0.5);
      this.consume();
      return;
    }
    if (it.block === void 0) return;
    this.placeHeld(b, held, it);
  }
  // 放置手中的方块（按住右键时会重复调用）
  placeHeld(b, held, it) {
    const g = this.game, world = this.world;
    const tgtRepl = BLOCKS[b.id].replaceable && !isLiquid(b.id);
    const px2 = tgtRepl ? b.x : b.x + b.n[0], py = tgtRepl ? b.y : b.y + b.n[1], pz = tgtRepl ? b.z : b.z + b.n[2];
    const id = it.block, def = BLOCKS[id];
    if (py < 0 || py >= CH) return;
    let slabMeta = 0;
    if (def.shape === "slab") {
      const full = slabFullBlock(def.name);
      const hitM = world.getMeta(b.x, b.y, b.z) & 1;
      if (b.id === id && full !== void 0 && (b.n[1] === 1 && !hitM || b.n[1] === -1 && hitM)) {
        world.setBlock(b.x, b.y, b.z, full);
        g.audio.placeSound(full);
        this.consume();
        return;
      }
      if (world.getBlock(px2, py, pz) === id && full !== void 0) {
        world.setBlock(px2, py, pz, full);
        g.audio.placeSound(full);
        this.consume();
        return;
      }
      const fy = b.p ? b.p[1] - Math.floor(b.p[1]) : 0;
      slabMeta = b.n[1] === -1 || b.n[1] === 0 && fy > 0.5 ? 1 : 0;
    }
    let torchMeta = 0;
    if (id === B.torch) {
      if (b.n[1] === -1) return;
      if (b.n[1] === 0) {
        if (!BLOCKS[b.id].solid || BLOCKS[b.id].shape !== "cube") return;
        torchMeta = b.n[0] === 1 ? 1 : b.n[0] === -1 ? 2 : b.n[2] === 1 ? 3 : 4;
      }
    }
    const cur = world.getBlock(px2, py, pz);
    if (cur && !BLOCKS[cur].replaceable) return;
    if (def.shape === "cross" || def.shape === "torch" || id === B.cactus || id === B.sugar_cane) {
      const below = world.getBlock(px2, py - 1, pz);
      if (id === B.torch && torchMeta) {
      } else if (id === B.torch || id === B.campfire) {
        if (!BLOCKS[below].solid) return;
      } else if (def.spike || id === B.shelf_mushroom) {
      } else if (id === B.cactus) {
        if (below !== B.sand && below !== B.cactus && below !== B.red_sand) return;
      } else if (id === B.sugar_cane) {
        if (![B.sugar_cane, B.grass_block, B.dirt, B.sand].includes(below)) return;
      } else if (id === B.dead_bush) {
        if (![B.sand, B.red_sand, B.dirt, B.terracotta].includes(below)) return;
      } else if (![B.grass_block, B.dirt, B.farmland, B.moss_block, B.snowy_grass].includes(below)) return;
    }
    if (def.solid) {
      const bxs = collisionBoxes(id, 0, worldNB(world, px2, py, pz)) || [];
      for (const e of [this, ...g.mobs]) {
        if (e.dead) continue;
        for (const bb of bxs) if (px2 + bb[3] > e.pos.x - e.w && px2 + bb[0] < e.pos.x + e.w && py + bb[4] > e.pos.y && py + bb[1] < e.pos.y + e.h && pz + bb[5] > e.pos.z - e.w && pz + bb[2] < e.pos.z + e.w) return;
      }
    }
    const yawDir = (Math.round(-this.yaw / (Math.PI / 2)) % 4 + 4) % 4;
    let meta = 0;
    if (BLOCKS[id].tex && BLOCKS[id].tex.front) meta = yawDir;
    if (def.shape === "stairs") meta = [2, 3, 0, 1][yawDir];
    if (def.shape === "slab") meta = slabMeta;
    if (id === B.torch) meta = torchMeta;
    world.setBlock(px2, py, pz, id, meta);
    g.stats.placed = (g.stats.placed || 0) + 1;
    g.audio.placeSound(id);
    this.consume();
  }
}
function slabFullBlock(name) {
  const base = name.replace(/_slab$/, "");
  for (const n of [base, base + "s", base + "_planks", base + "_block"]) if (B[n] !== void 0 && BLOCKS[B[n]].shape === "cube") return B[n];
  return void 0;
}
;
"use strict";
const ICON_URL = /* @__PURE__ */ new Map(), ICON_CANVAS = /* @__PURE__ */ new Map(), ICON_TEX = /* @__PURE__ */ new Map(), TILE_CANVAS = /* @__PURE__ */ new Map();
const IS = 48;
function tileCanvas(idx, tint) {
  const k = idx + (tint ? ":" + tint.join(",") : "");
  if (TILE_CANVAS.has(k)) return TILE_CANVAS.get(k);
  const cv = document.createElement("canvas");
  cv.width = 16;
  cv.height = 16;
  const src = TEX_IMG[idx], d = new Uint8ClampedArray(src);
  if (tint) for (let i = 0; i < d.length; i += 4) {
    d[i] *= tint[0];
    d[i + 1] *= tint[1];
    d[i + 2] *= tint[2];
  }
  cv.getContext("2d").putImageData(new ImageData(d, 16, 16), 0, 0);
  TILE_CANVAS.set(k, cv);
  return cv;
}
function drawIsoBlock(ctx, def) {
  ctx.imageSmoothingEnabled = false;
  const tint = def.tint ? def.tint === "grass" ? [0.57, 0.74, 0.35] : [0.47, 0.67, 0.19] : null;
  const hf = def.shape === "slab" ? 0.5 : def.shape === "bed" ? 0.56 : def.shape === "cushion" ? 0.32 : def.shape === "farmland" ? 0.94 : 1;
  const top = tileCanvas(texOf(def, 2, 0), tint);
  const sideTint = def.tint === "grass" ? null : tint;
  const left = tileCanvas(texOf(def, 4, 0), sideTint), right = tileCanvas(texOf(def, 0, 0), sideTint);
  const s = 21 / 16, v = 10 / 16, dv = 22 / 16, off = 22 * (1 - hf);
  const face = (img, a, b, c, d, e, f, dark, h) => {
    ctx.save();
    ctx.setTransform(a, b, c, d, e, f);
    ctx.drawImage(img, 0, 16 - 16 * h, 16, 16 * h, 0, 0, 16, 16 * h);
    if (dark) {
      ctx.fillStyle = `rgba(0,0,0,${dark})`;
      ctx.fillRect(0, 0, 16, 16 * h);
    }
    ctx.restore();
  };
  face(left, s, v, 0, dv, 3, 13 + off, 0.22, hf);
  face(right, s, -v, 0, dv, 24, 23 + off, 0.4, hf);
  ctx.save();
  ctx.setTransform(s, v, -s, v, 24, 3 + off);
  ctx.drawImage(top, 0, 0);
  ctx.restore();
}
function drawStairsIcon(ctx, def) {
  drawIsoBlock(ctx, Object.assign({}, def, { shape: "slab" }));
  ctx.save();
  ctx.translate(-5, -2);
  ctx.scale(1, 1);
  const half = Object.assign({}, def, { shape: "slab" });
  ctx.globalAlpha = 1;
  ctx.translate(0, -12);
  ctx.scale(0.999, 1);
  drawIsoBlock(ctx, half);
  ctx.restore();
}
const TOOL_MAT = { wooden: [168, 126, 72], stone: [136, 136, 136], iron: [224, 224, 224], golden: [250, 222, 80], diamond: [96, 232, 222] };
const STICK = [120, 86, 44], STICK_D = [86, 60, 30];
function px16(fn) {
  const cv = document.createElement("canvas");
  cv.width = 16;
  cv.height = 16;
  const ctx = cv.getContext("2d");
  const set = (x, y, c, a) => {
    if (x < 0 || y < 0 || x > 15 || y > 15) return;
    ctx.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a === void 0 ? 1 : a})`;
    ctx.fillRect(x, y, 1, 1);
  };
  fn(set, ctx);
  return cv;
}
const sh = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
function handle(set, len) {
  for (let i = 0; i < len; i++) {
    set(2 + i, 13 - i, i % 2 ? STICK : STICK_D);
    set(1 + i, 13 - i, sh(STICK_D, 0.8));
  }
}
function toolIcon(kind, c) {
  return px16((set) => {
    if (kind === "sword") {
      for (let i = 0; i < 9; i++) {
        set(5 + i, 10 - i, c);
        set(6 + i, 10 - i, sh(c, 0.75));
        set(5 + i, 9 - i, sh(c, 1.15));
      }
      set(3, 9, [80, 60, 30]);
      set(4, 10, [80, 60, 30]);
      set(5, 11, [80, 60, 30]);
      set(6, 12, [80, 60, 30]);
      set(4, 9, sh(c, 0.6));
      set(6, 11, sh(c, 0.6));
      for (let i = 0; i < 3; i++) set(2 + i, 13 - i, STICK);
      set(1, 14, sh(STICK, 0.7));
      return;
    }
    handle(set, kind === "shovel" ? 9 : 10);
    if (kind === "pickaxe") {
      const pts = [[5, 2], [6, 1], [7, 1], [8, 1], [9, 2], [10, 2], [11, 3], [12, 4], [13, 5], [13, 6], [14, 7], [14, 8], [14, 9]];
      pts.forEach(([x, y], i) => {
        set(x, y, c);
        set(x - (i > 6 ? 1 : 0), y + (i > 6 ? 0 : 1), sh(c, 0.7));
      });
    } else if (kind === "axe") {
      for (let y = 1; y < 7; y++) for (let x = 8; x < 13; x++) if (x - 8 + (6 - y) < 8 && !(x + y === 15)) set(x, y, (x + y) % 3 ? c : sh(c, 0.75));
      set(12, 1, sh(c, 1.15));
      set(13, 2, sh(c, 0.8));
    } else if (kind === "shovel") {
      for (let y = 1; y < 6; y++) for (let x = 10; x < 15; x++) if (Math.abs(x - 12 + (y - 3)) < 3 && Math.abs(x - 12 - (y - 3)) < 4) set(x, y, x * y % 4 ? c : sh(c, 0.75));
    } else if (kind === "hoe") {
      [[8, 2], [9, 2], [10, 2], [11, 3], [12, 3], [12, 4]].forEach(([x, y]) => {
        set(x, y, c);
        set(x, y + 1, sh(c, 0.7));
      });
    }
  });
}
function blob(set, cx, cy, r, c, var_, seed) {
  const rr = mulberry32(seed || 5);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - cx, y - cy);
    if (d < r + (rr() - 0.5) * 0.8) set(x, y, sh(c, 0.82 + rr() * (var_ || 0.3) + (y < cy ? 0.12 : 0)));
  }
}
function itemIcon(name) {
  const m = name.match(/^(wooden|stone|iron|golden|diamond)_(pickaxe|axe|shovel|hoe|sword)$/);
  if (m) return toolIcon(m[2], TOOL_MAT[m[1]]);
  const ingot = (c) => px16((set) => {
    for (let y = 6; y < 11; y++) for (let x = 3 + (10 - y); x < 13 - (y - 6) + 1; x++) set(x, y, y === 6 ? sh(c, 1.2) : y === 10 ? sh(c, 0.7) : c);
  });
  const gem = (c) => px16((set) => {
    for (let y = 2; y < 14; y++) {
      const w = y < 6 ? (y - 1) * 1.5 : (14 - y) * 0.8;
      for (let x = Math.round(8 - w); x <= Math.round(7 + w); x++) set(x, y, y < 6 ? sh(c, 1.25) : x < 8 ? c : sh(c, 0.75));
    }
  });
  const dust = (c, n) => px16((set) => {
    const r = mulberry32(hashString(name));
    for (let i = 0; i < (n || 26); i++) {
      const x = 3 + Math.floor(r() * 10), y = 4 + Math.floor(r() * 9);
      set(x, y, sh(c, 0.7 + r() * 0.5));
    }
  });
  const meat = (c, cooked) => px16((set) => {
    blob(set, 8, 8, 5, c, 0.3, 3);
    for (let i = 0; i < 4; i++) set(12 + (i >> 1), 3 + i, [240, 236, 220]);
    if (!cooked) {
      set(6, 7, [255, 240, 240]);
      set(8, 9, [255, 240, 240]);
    }
  });
  const egg = (a, b) => px16((set) => {
    for (let y = 2; y < 15; y++) for (let x = 3; x < 13; x++) {
      const dx = (x - 7.5) / 4.6, dy = (y - 8.8) / (y < 8 ? 6.5 : 5.5);
      if (dx * dx + dy * dy < 1) set(x, y, (x * 7 + y * 3) % 5 === 0 ? b : a);
    }
  });
  switch (name) {
    case "stick":
      return px16((set) => handle(set, 12));
    case "coal":
      return px16((set) => blob(set, 8, 8, 5, [40, 40, 40], 0.5));
    case "charcoal":
      return px16((set) => blob(set, 8, 8, 5, [60, 48, 38], 0.5));
    case "raw_iron":
      return px16((set) => blob(set, 8, 8, 5, [200, 160, 130], 0.4));
    case "raw_gold":
      return px16((set) => blob(set, 8, 8, 5, [236, 190, 50], 0.4));
    case "raw_copper":
      return px16((set) => blob(set, 8, 8, 5, [200, 110, 70], 0.4));
    case "iron_ingot":
      return ingot([220, 220, 220]);
    case "gold_ingot":
      return ingot([250, 214, 60]);
    case "copper_ingot":
      return ingot([214, 120, 80]);
    case "brick":
      return ingot([170, 80, 60]);
    case "diamond":
      return gem([96, 232, 222]);
    case "emerald":
      return gem([40, 210, 100]);
    case "lapis_lazuli":
      return gem([40, 80, 200]);
    case "redstone":
      return dust([220, 20, 20]);
    case "glowstone_dust":
      return dust([250, 220, 120]);
    case "gunpowder":
      return dust([90, 90, 90]);
    case "bone_meal":
      return dust([240, 240, 230]);
    case "flint":
      return px16((set) => {
        for (let y = 3; y < 13; y++) for (let x = 5; x < 12; x++) if (Math.abs(x - 8) < (y < 8 ? y - 2 : 13 - y) * 0.7) set(x, y, x < 8 ? [70, 70, 74] : [40, 40, 44]);
      });
    case "clay_ball":
      return px16((set) => blob(set, 8, 8, 4.5, [160, 166, 179], 0.2));
    case "slime_ball":
      return px16((set) => blob(set, 8, 8, 4.5, [110, 200, 90], 0.3));
    case "apple":
      return px16((set) => {
        blob(set, 8, 9, 5, [220, 30, 30], 0.3);
        set(8, 3, [90, 60, 30]);
        set(8, 4, [90, 60, 30]);
        set(9, 3, [60, 160, 40]);
        set(10, 3, [60, 160, 40]);
        set(6, 7, [255, 200, 200]);
      });
    case "bread":
      return px16((set) => {
        for (let y = 6; y < 12; y++) for (let x = 2; x < 14; x++) if (Math.abs(x - 8) + Math.abs(y - 9) * 2 < 9) set(x, y, y < 8 ? [200, 140, 60] : [170, 110, 40]);
        [4, 7, 10].forEach((x) => set(x, 7, [230, 190, 110]));
      });
    case "melon_slice":
      return px16((set) => {
        for (let y = 4; y < 13; y++) for (let x = 3; x < 14; x++) {
          const d = Math.hypot(x - 8, y - 4);
          if (d < 9 && y >= 4) set(x, y, d > 7.5 ? [80, 140, 40] : d > 6.6 ? [230, 230, 170] : [230, 60, 60]);
        }
        set(7, 7, [30, 30, 30]);
        set(10, 8, [30, 30, 30]);
      });
    case "porkchop":
      return meat([240, 140, 140]);
    case "cooked_porkchop":
      return meat([190, 120, 70], true);
    case "beef":
      return meat([200, 50, 50]);
    case "cooked_beef":
      return meat([120, 70, 40], true);
    case "chicken":
      return meat([240, 200, 180]);
    case "cooked_chicken":
      return meat([200, 140, 70], true);
    case "mutton":
      return meat([210, 70, 70]);
    case "cooked_mutton":
      return meat([150, 90, 50], true);
    case "rotten_flesh":
      return meat([120, 110, 60]);
    case "mushroom_stew":
    case "shelf_mushroom_stew":
      return px16((set) => {
        for (let y = 7; y < 13; y++) for (let x = 2; x < 14; x++) if (Math.abs(x - 7.5) < 6 - (y - 7) * 0.6) set(x, y, [120, 80, 40]);
        for (let x = 3; x < 13; x++) set(x, 7, name === "mushroom_stew" ? [190, 140, 100] : [210, 150, 80]);
      });
    case "bucket":
    case "water_bucket":
    case "lava_bucket":
      return px16((set) => {
        for (let y = 4; y < 14; y++) for (let x = 3; x < 13; x++) {
          const w = 5 - (y - 4) * 0.25;
          if (Math.abs(x - 7.5) < w) set(x, y, Math.abs(x - 7.5) > w - 1 || y === 13 ? [150, 150, 150] : [210, 210, 210]);
        }
        if (name !== "bucket") for (let x = 4; x < 12; x++) {
          set(x, 5, name === "water_bucket" ? [50, 90, 220] : [240, 120, 20]);
          set(x, 6, name === "water_bucket" ? [70, 110, 230] : [250, 170, 40]);
        }
      });
    case "flint_and_steel":
      return px16((set) => {
        for (let i = 0; i < 6; i++) {
          set(3 + i, 12 - i, [200, 200, 200]);
          set(4 + i, 12 - i, [150, 150, 150]);
        }
        for (let y = 3; y < 8; y++) for (let x = 9; x < 13; x++) set(x, y, [60, 60, 64]);
      });
    case "shears":
      return px16((set) => {
        for (let i = 0; i < 7; i++) {
          set(4 + i, 11 - i, [210, 210, 210]);
          set(5 + i, 12 - i + 0, [170, 170, 170]);
        }
        for (let y = 10; y < 14; y++) {
          set(2, y, [140, 40, 40]);
          set(5, y + 0, [140, 40, 40]);
        }
      });
    case "bow":
      return px16((set) => {
        for (let i = 0; i < 12; i++) {
          const t = i / 11, x = 3 + Math.round(10 * t), y = 13 - Math.round(10 * t);
          set(x - Math.round(Math.sin(t * Math.PI) * 3), y - Math.round(Math.sin(t * Math.PI) * 3), [120, 86, 44]);
          set(x, y, [230, 230, 230]);
        }
      });
    case "arrow":
      return px16((set) => {
        for (let i = 0; i < 10; i++) set(3 + i, 12 - i, [120, 86, 44]);
        set(13, 2, [100, 100, 100]);
        set(12, 2, [100, 100, 100]);
        set(13, 3, [100, 100, 100]);
        set(2, 12, [240, 240, 240]);
        set(3, 13, [240, 240, 240]);
        set(2, 13, [240, 240, 240]);
      });
    case "string":
      return px16((set) => {
        for (let i = 0; i < 12; i++) set(2 + i, 8 + Math.round(Math.sin(i * 0.9) * 2), [235, 235, 235]);
      });
    case "feather":
      return px16((set) => {
        for (let i = 0; i < 11; i++) {
          set(3 + i, 13 - i, [200, 200, 200]);
          set(4 + i, 13 - i, [250, 250, 250]);
          if (i > 2) set(4 + i, 12 - i, [240, 240, 240]);
        }
      });
    case "leather":
      return px16((set) => {
        for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) if (!((x === 3 || x === 12) && (y === 3 || y === 12))) set(x, y, (x + y) % 4 ? [150, 90, 50] : [130, 76, 40]);
      });
    case "paper":
      return px16((set) => {
        for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) set(x, y, y % 3 === 0 && x > 4 && x < 11 ? [200, 200, 190] : [245, 245, 235]);
      });
    case "book":
      return px16((set) => {
        for (let y = 2; y < 14; y++) for (let x = 3; x < 13; x++) set(x, y, x > 10 ? [240, 240, 230] : [130, 60, 40]);
        for (let x = 5; x < 9; x++) set(x, 5, [220, 190, 80]);
      });
    case "bone":
      return px16((set) => {
        for (let i = 0; i < 9; i++) {
          set(4 + i, 11 - i, [240, 238, 220]);
          set(4 + i, 12 - i, [210, 206, 190]);
        }
        [[3, 11], [3, 12], [4, 13], [12, 2], [13, 3], [13, 2]].forEach(([x, y]) => set(x, y, [240, 238, 220]));
      });
    case "wheat":
      return px16((set) => {
        for (const x of [5, 8, 11]) {
          for (let y = 6; y < 15; y++) set(x - (y > 11 ? 0 : 0), y, [170, 150, 60]);
          for (let y = 2; y < 7; y++) {
            set(x, y, [220, 190, 80]);
            set(x + (y % 2 ? 1 : -1), y, [200, 170, 60]);
          }
        }
      });
    case "wheat_seeds":
      return px16((set) => {
        [[5, 6], [8, 5], [10, 8], [6, 10], [9, 11], [12, 11], [4, 12]].forEach(([x, y]) => {
          set(x, y, [80, 170, 50]);
          set(x + 1, y, [60, 130, 40]);
        });
      });
  }
  if (name.endsWith("_spawn_egg")) {
    const cols = { pig: [[240, 160, 160], [200, 110, 110]], cow: [[70, 50, 40], [220, 220, 220]], sheep: [[230, 230, 230], [240, 190, 190]], chicken: [[230, 230, 230], [220, 40, 40]], fox: [[220, 130, 60], [240, 230, 220]], zombie: [[40, 160, 160], [90, 140, 80]], skeleton: [[200, 200, 200], [80, 80, 80]], creeper: [[90, 176, 80], [20, 20, 20]], spider: [[52, 44, 40], [200, 20, 20]], sulfur_cube: [[230, 210, 80], [170, 40, 36]], creaking: [[96, 84, 74], [255, 150, 40]] };
    const c = cols[name.replace("_spawn_egg", "")] || [[200, 200, 200], [100, 100, 100]];
    return egg(c[0], c[1]);
  }
  return px16((set) => blob(set, 8, 8, 4, [200, 100, 200]));
}
function iconCanvas(name) {
  if (ICON_CANVAS.has(name)) return ICON_CANVAS.get(name);
  const cv = document.createElement("canvas");
  cv.width = IS;
  cv.height = IS;
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const it = ITEMS[name];
  const vi = "vi_" + name;
  const pk = PACK_READY && (PACK_IMG[vi] && vi || it && it.icon || ICON_MAP[name]);
  if (pk && PACK_IMG[pk]) {
    const fr = packFrame(pk, 0), c16 = document.createElement("canvas");
    c16.width = c16.height = 16;
    c16.getContext("2d").putImageData(new ImageData(fr, 16, 16), 0, 0);
    ctx.drawImage(c16, 0, 0, IS, IS);
  } else if (it && it.block !== void 0) {
    const def = BLOCKS[it.block];
    if (def.shape === "cross" || def.shape === "torch") {
      const tint = def.tint ? [0.57, 0.74, 0.35] : null;
      ctx.drawImage(tileCanvas(texOf(def, 0, 7), tint), 0, 0, IS, IS);
    } else if (def.shape === "stairs") drawStairsIcon(ctx, def);
    else drawIsoBlock(ctx, def);
  } else {
    ctx.drawImage(itemIcon(name), 0, 0, IS, IS);
  }
  ICON_CANVAS.set(name, cv);
  return cv;
}
function iconURL(name) {
  if (!ICON_URL.has(name)) ICON_URL.set(name, iconCanvas(name).toDataURL());
  return ICON_URL.get(name);
}
function iconTexture(name) {
  if (ICON_TEX.has(name)) return ICON_TEX.get(name);
  const t = new THREE.CanvasTexture(iconCanvas(name));
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  ICON_TEX.set(name, t);
  return t;
}
function hudIcons() {
  const mk = (fn) => {
    const cv = px16(fn);
    const big = document.createElement("canvas");
    big.width = 18;
    big.height = 18;
    const c = big.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.drawImage(cv, 0, 0, 9, 9, 0, 0, 18, 18);
    return big.toDataURL();
  };
  const heartShape = [".XX.XX..", "XXXXXXX.", "XXXXXXX.", ".XXXXX..", "..XXX...", "...X...."];
  const heart = (fill, half) => mk((set) => {
    heartShape.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === "X") {
        const edge = y === 0 || x === 0 || x === 6 || heartShape[y + 1] === void 0 || heartShape[y + 1][x] !== "X" || row[x - 1] !== "X" || row[x + 1] !== "X";
        const filled = fill && (!half || x < 4);
        set(x + 1, y + 1, edge ? [20, 20, 20] : filled ? y === 1 && x === 2 ? [255, 200, 200] : [220, 20, 20] : [60, 20, 20]);
      }
    }));
  });
  const drumShape = ["....XX..", "...XXXX.", "..XXXXX.", ".XXXXX..", "X.XX....", ".X......", "X......."];
  const drum = (fill, half) => mk((set) => {
    drumShape.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === "X") {
        const bone = y >= 4;
        const filled = fill && (!half || x > 3);
        set(x + 1, y + 1, bone ? [230, 220, 200] : filled ? [190, 110, 50] : [60, 40, 30]);
      }
    }));
  });
  const bubble = mk((set) => {
    for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
      const d = Math.hypot(x - 3, y - 3);
      if (d < 3.5) set(x + 1, y + 1, d > 2.5 ? [40, 90, 200] : x === 2 && y === 2 ? [255, 255, 255] : [140, 190, 255]);
    }
  });
  const res = { heartFull: heart(true), heartHalf: heart(true, true), heartEmpty: heart(false), drumFull: drum(true), drumHalf: drum(true, true), drumEmpty: drum(false), bubble };
  const shirt = (fill, half) => mk((set) => {
    const sh2 = ["XX.XX", "XXXXX", ".XXX.", ".XXX.", ".XXX."];
    sh2.forEach((r, y) => [...r].forEach((c, x) => {
      if (c === "X") set(x + 2, y + 2, fill && (!half || x < 2) ? [220, 220, 230] : [60, 60, 70]);
    }));
  });
  Object.assign(res, { armorFull: shirt(true), armorHalf: shirt(true, true), armorEmpty: shirt(false) });
  const packHud = (full, bg, half) => {
    if (!PACK_READY || !PACK_IMG[full] || !PACK_IMG[bg]) return null;
    const c = document.createElement("canvas");
    c.width = c.height = 18;
    const x = c.getContext("2d");
    x.imageSmoothingEnabled = false;
    const toC = (n) => {
      const fr = packFrame(n, 0), t = document.createElement("canvas");
      t.width = t.height = 16;
      t.getContext("2d").putImageData(new ImageData(fr, 16, 16), 0, 0);
      return t;
    };
    x.drawImage(toC(bg), 0, 0, 18, 18);
    if (half === 1) x.drawImage(toC(full), 0, 0, 16, 16, 0, 0, 18, 18);
    else if (half === 0.5) x.drawImage(toC(full), 0, 0, 8, 16, 0, 0, 9, 18);
    return c.toDataURL();
  };
  const sets = [["heart", "hudbars_icon_health", "hudbars_bgicon_health"], ["drum", "hbhunger_icon", "hbhunger_bgicon"], ["armor", "hbarmor_icon", "hbarmor_bgicon"]];
  for (const [k, f, b] of sets) {
    const full = packHud(f, b, 1);
    if (!full) continue;
    res[k + "Full"] = full;
    res[k + "Half"] = packHud(f, b, 0.5);
    res[k + "Empty"] = packHud(f, b, 0);
  }
  if (PACK_READY && PACK_IMG.hudbars_icon_breath) {
    const fr = packFrame("hudbars_icon_breath", 0), t = document.createElement("canvas");
    t.width = t.height = 16;
    t.getContext("2d").putImageData(new ImageData(fr, 16, 16), 0, 0);
    const c = document.createElement("canvas");
    c.width = c.height = 18;
    const x = c.getContext("2d");
    x.imageSmoothingEnabled = false;
    x.drawImage(t, 0, 0, 18, 18);
    res.bubble = c.toDataURL();
  }
  sxPackHud(res);
  return res;
}
;
"use strict";
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const SCREENS = {};
const COMMANDS = {};
const sameStack = (a, b) => a && b && a.id === b.id && !a.ench && !b.ench && !a.dmg && !b.dmg;
class UI {
  constructor(game2) {
    this.g = game2;
    this.screen = null;
    this.cursor = null;
    this.craft = new Array(9).fill(null);
    this.craftW = 2;
    this.chatLines = [];
    this.nameT = 0;
    this.lastSel = -1;
    this.creativeFilter = "";
    this.creativeScroll = 0;
    this.mx = 0;
    this.my = 0;
  }
  init() {
    this.icons = hudIcons();
    this.el = {
      hud: $("#hud"),
      hotbar: $("#hotbar"),
      hearts: $("#hearts"),
      food: $("#food"),
      air: $("#air"),
      xp: $("#xpfill"),
      xpl: $("#xplevel"),
      armor: $("#armor"),
      effects: $("#effects"),
      name: $("#itemname"),
      debug: $("#debug"),
      chatlog: $("#chatlog"),
      chatin: $("#chatinput"),
      screen: $("#screen"),
      cursor: $("#cursor"),
      tip: $("#tooltip"),
      flash: $("#dmgflash"),
      water: $("#waterov"),
      fade: $("#fade"),
      menu: $("#menu"),
      crosshair: $("#crosshair"),
      vignette: $("#vignette")
    };
    document.addEventListener("mousemove", (e) => {
      this.mx = e.clientX;
      this.my = e.clientY;
      this.el.cursor.style.transform = `translate(${e.clientX - 24}px, ${e.clientY - 24}px)`;
      this.el.tip.style.transform = `translate(${e.clientX + 16}px, ${e.clientY - 30}px)`;
    });
    this.el.screen.addEventListener("mousedown", (e) => {
      const s = e.target.closest(".slot");
      if (!s) return;
      e.preventDefault();
      this.slotClick(s.dataset.c, +s.dataset.i, e.button, e.shiftKey);
    });
    this.el.screen.addEventListener("contextmenu", (e) => e.preventDefault());
    this.el.screen.addEventListener("mouseover", (e) => {
      const s = e.target.closest(".slot");
      const st = s ? this.getSlot(s.dataset.c, +s.dataset.i) : null;
      if (st && !this.cursor) {
        this.el.tip.textContent = this.itemLabel(st);
        this.el.tip.style.display = "block";
      } else this.el.tip.style.display = "none";
    });
    this.el.screen.addEventListener("mouseleave", () => {
      this.el.tip.style.display = "none";
    });
    this.el.chatin.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        const v = this.el.chatin.value.trim();
        this.closeChat();
        if (v) this.sendChat(v);
      } else if (e.key === "Escape") this.closeChat();
    });
  }
  itemLabel(st) {
    const it = ITEMS[st.id];
    if (!it) return st.id;
    let s = st.name || it.zh;
    if (st.ench) s += "\n" + enchText(st);
    if (it.armor) s += `
护甲值 +${it.armor.points}` + (it.armor.tough ? `  盔甲韧性 +${it.armor.tough}` : "");
    if (it.tool && it.tool.dmg) s += `
攻击伤害 ${it.tool.dmg}`;
    if (it.durability) s += `
耐久 ${it.durability - (st.dmg || 0)}/${it.durability}`;
    if (it.food && it.food[0]) s += `
饥饿值 +${it.food[0]}`;
    if (it.desc) s += "\n" + it.desc;
    return s;
  }
  // ---------------- HUD ----------------
  slotHTML(c, i, st, extra) {
    let inner = "";
    if (st) {
      inner = `<img src="${iconURL(st.id)}" draggable="false">${st.ench || ITEMS[st.id] && ITEMS[st.id].glint ? '<b class="glint"></b>' : ""}`;
      if (st.n > 1 && !(c === "hb" && this.g.player.mode === "creative")) inner += `<span class="cnt">${st.n}</span>`;
      const it = ITEMS[st.id];
      if (it && it.durability && st.dmg) {
        const f = 1 - st.dmg / it.durability;
        inner += `<span class="dur"><i style="width:${f * 100}%;background:hsl(${f * 120},90%,45%)"></i></span>`;
      }
    }
    return `<div class="slot ${extra || ""}" data-c="${c}" data-i="${i}">${inner}</div>`;
  }
  refresh() {
    const p = this.g.player;
    if (!p) return;
    let h = "";
    for (let i = 0; i < 9; i++) h += this.slotHTML("hb", i, p.inventory.slots[i], i === p.sel ? "sel" : "");
    this.el.hotbar.innerHTML = h;
    if (this.screen) this.renderScreen();
    this.el.cursor.innerHTML = this.cursor ? `<img src="${iconURL(this.cursor.id)}">${this.cursor.n > 1 ? `<span class="cnt">${this.cursor.n}</span>` : ""}` : "";
  }
  update(dt) {
    const g = this.g, p = g.player;
    if (!p) return;
    if (p.sel !== this.lastSel) {
      this.lastSel = p.sel;
      this.refresh();
      const st = p.held();
      if (st) {
        this.el.name.textContent = ITEMS[st.id].zh;
        this.nameT = 2;
      }
    }
    this.nameT -= dt;
    this.el.name.style.opacity = Math.max(0, Math.min(1, this.nameT));
    const surv = p.mode === "survival";
    this.el.hearts.style.display = this.el.food.style.display = this.el.air.style.display = this.el.armor.style.display = surv ? "" : "none";
    this.renderEffects();
    $("#xpbar").style.display = surv ? "" : "none";
    if (surv) {
      const apts = p.armorPoints()[0];
      const pois = effLv(p, "poison") ? "p" : effLv(p, "wither") ? "w" : "";
      const key = `${Math.ceil(p.health)}|${p.food}|${p.air >= 14.99 ? "full" : Math.ceil(p.air / 1.5)}|${p.hurtTime > 0}|${apts}|${Math.ceil(p.absorb || 0)}|${pois}`;
      if (key !== this.barKey) {
        this.barKey = key;
        let hh = "", fh = "", ah = "";
        const hp = Math.ceil(p.health);
        for (let i = 0; i < 10; i++) hh += `<i style="background-image:url(${hp >= (i + 1) * 2 ? this.icons.heartFull : hp === i * 2 + 1 ? this.icons.heartHalf : this.icons.heartEmpty})" class="${hp <= 4 ? "shake" : ""} ${pois}"></i>`;
        const ab = Math.ceil(p.absorb || 0);
        for (let i = 0; i < Math.ceil(ab / 2); i++) hh += `<i class="gold" style="background-image:url(${ab >= (i + 1) * 2 ? this.icons.heartFull : this.icons.heartHalf})"></i>`;
        let ah2 = "";
        if (apts > 0) for (let i = 0; i < 10; i++) ah2 += `<i style="background-image:url(${apts >= (i + 1) * 2 ? this.icons.armorFull : apts === i * 2 + 1 ? this.icons.armorHalf : this.icons.armorEmpty})"></i>`;
        this.el.armor.innerHTML = ah2;
        for (let i = 0; i < 10; i++) fh += `<i style="background-image:url(${p.food >= (i + 1) * 2 ? this.icons.drumFull : p.food === i * 2 + 1 ? this.icons.drumHalf : this.icons.drumEmpty})"></i>`;
        if (p.air < 14.99) {
          const b = Math.ceil(p.air / 1.5);
          for (let i = 0; i < b; i++) ah += `<i style="background-image:url(${this.icons.bubble})"></i>`;
        }
        this.el.hearts.innerHTML = hh;
        this.el.food.innerHTML = fh;
        this.el.air.innerHTML = ah;
      }
      const need = p.level < 16 ? 2 * p.level + 7 : p.level < 31 ? 5 * p.level - 38 : 9 * p.level - 158;
      this.el.xp.style.width = p.xp / need * 100 + "%";
      if (!sxFeatures.has("hud") || this.sxLevel !== p.level) {
        this.el.xpl.textContent = p.level > 0 ? p.level : "";
        this.sxLevel = p.level;
      }
    }
    this.el.water.style.display = p.eyeInWater ? "block" : "none";
    this.el.water.style.background = g.world.getBlock(Math.floor(p.pos.x), Math.floor(p.eye().y), Math.floor(p.pos.z)) === B.lava ? "rgba(220,80,0,.85)" : "";
    if (p.eyeInWater) {
      const tex = this.el.water.firstElementChild;
      if (tex && !tex.dataset.ok && PACK_READY && PACK_IMG.misc_underwater) {
        tex.style.backgroundImage = `url(${packCanvas("misc_underwater").toDataURL()})`;
        tex.dataset.ok = 1;
      }
      if (tex) tex.style.backgroundPosition = `${p.yaw * 180 / Math.PI / 64 * 25}vw ${-p.pitch * 180 / Math.PI / 64 * 25}vh`;
    }
    const now = performance.now();
    const chatHTML = this.chatLines.filter((l) => g.state === "chat" || now - l.t < 1e4).slice(-10).map((l) => `<div>${esc(l.s)}</div>`).join("");
    if (!sxFeatures.has("hud") || this.sxChat !== chatHTML) {
      this.el.chatlog.innerHTML = chatHTML;
      this.sxChat = chatHTML;
    }
    if (this.screen === "furnace") this.updateFurnaceBars();
    if (SCREENS[this.screen] && SCREENS[this.screen].update) SCREENS[this.screen].update(this, dt);
    if (g.showDebug) this.renderDebug();
    else this.el.debug.style.display = "none";
  }
  renderDebug() {
    const g = this.g, p = g.player, w = g.world;
    const bx = Math.floor(p.pos.x), by = Math.floor(p.pos.y), bz = Math.floor(p.pos.z);
    const facing = ["北 (-Z)", "西 (-X)", "南 (+Z)", "东 (+X)"][(Math.round(p.yaw / (Math.PI / 2)) % 4 + 4) % 4];
    const bio = w.getChunk(bx >> 4, bz >> 4) ? w.getChunk(bx >> 4, bz >> 4).biome[(bz & 15) * 16 + (bx & 15)] : "-";
    const tg = p.target();
    this.el.debug.style.display = "block";
    this.el.debug.innerHTML = [
      `WebCraft（参考 Java 版 26.3 Wilderness Bound）`,
      `${g.fps} fps  区块: ${g.chunksRendered}/${w.chunks.size}  实体: ${g.mobs.length + g.entities.length}`,
      `XYZ: ${p.pos.x.toFixed(3)} / ${dispY(g.world, p.pos.y).toFixed(3)} / ${p.pos.z.toFixed(3)}`,
      `方块: ${bx} ${dispY(w, by)} ${bz}  区块: ${bx >> 4} ${bz >> 4}`,
      `朝向: ${facing}`,
      `生物群系: ${BIOMES[bio] ? BIOMES[bio].zh + " (" + bio + ")" : bio}`,
      `光照: 天空 ${w.skyLight(bx, by + 1, bz)}  方块 ${w.blockLight(bx, by + 1, bz)}`,
      `时间: 第 ${Math.floor(g.time / 24e3) + 1} 天 ${fmtTime(g.time % 24e3)}  模式: ${p.mode}`,
      `种子: ${w.seed}`,
      tg.block ? `目标方块: ${BLOCKS[tg.block.id].zh} (${BLOCKS[tg.block.id].name}) @ ${tg.block.x} ${tg.block.y} ${tg.block.z}` : tg.mob ? `目标生物: ${tg.mob.def.zh}  生命 ${tg.mob.health}` : ""
    ].map(esc).join("<br>");
  }
  renderEffects() {
    const p = this.g.player, ef = p.effects || {};
    const ids = Object.keys(ef);
    const key = ids.map((id) => id + ef[id].level + Math.ceil(ef[id].t)).join("|");
    if (key === this.efKey) return;
    this.efKey = key;
    this.el.effects.innerHTML = ids.map((id) => {
      const e = EFFECTS[id], t = Math.ceil(ef[id].t), icon = e.icon && PACK_READY && window.PACK_TEX[e.icon];
      return `<div class="eff ${e.good ? "" : "bad"}">${icon ? `<img src="${icon}">` : `<span style="background:rgb(${e.color.join(",")})"></span>`}<div><b>${e.zh} ${ROMAN[ef[id].level + 1] || ""}</b><small>${t > 3600 ? "**:**" : Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0")}</small></div></div>`;
    }).join("");
  }
  // 首领血条：bossBar('末影龙', 0.5)；bossBar(null) 隐藏
  bossBar(name, frac) {
    const el = document.getElementById("bossbar");
    if (!name) {
      el.style.display = "none";
      return;
    }
    el.style.display = "block";
    el.innerHTML = `${esc(name)}<div class="bar"><i style="width:${Math.max(0, Math.min(1, frac)) * 100}%"></i></div>`;
  }
  flashDamage() {
    this.el.flash.style.opacity = 0.45;
    setTimeout(() => {
      this.el.flash.style.opacity = 0;
    }, 120);
  }
  chat(s) {
    this.chatLines.push({ s, t: performance.now() });
    if (this.chatLines.length > 100) this.chatLines.shift();
  }
  // ---------------- 聊天与命令 ----------------
  openChat(prefix) {
    const g = this.g;
    g.state = "chat";
    document.exitPointerLock && document.exitPointerLock();
    this.el.chatin.style.display = "block";
    this.el.chatin.value = prefix || "";
    setTimeout(() => this.el.chatin.focus(), 0);
  }
  closeChat() {
    this.el.chatin.style.display = "none";
    this.el.chatin.blur();
    this.g.state = "playing";
    this.g.lockPointer();
  }
  sendChat(v) {
    if (v[0] !== "/") {
      this.chat("<玩家> " + v);
      return;
    }
    const a = v.slice(1).split(/\s+/), g = this.g, p = g.player, cmd = a[0];
    if (g.rules && g.rules.cheats === false && !["help", "seed", "locatevillage", "locatestronghold", "locatefortress"].includes(cmd)) {
      this.chat("这个世界没有开启作弊，不能使用该命令");
      return;
    }
    const ok = (s) => this.chat(s), bad = (s) => this.chat("错误：" + s);
    switch (cmd) {
      case "help":
        ok("可用命令：/time set <day|noon|night|midnight|数字>  /gamemode <survival|creative|spectator>  /tp x y z  /give <物品> [数量]  /summon <生物>  /locate biome <群系>  /kill  /seed  /spawnpoint  /clear  /gamerule keepInventory <true|false>  /weather <clear|rain|thunder>  /effect <效果> [秒] [等级]  /enchant <附魔> [等级]  /xp <数量>  /dim <overworld|nether|end>" + (Object.keys(COMMANDS).length ? "  /" + Object.keys(COMMANDS).join("  /") : ""));
        break;
      case "time": {
        const m = { day: 1e3, noon: 6e3, night: 13e3, midnight: 18e3, sunrise: 23e3, sunset: 12e3 };
        const v2 = a[1] === "set" ? a[2] : a[1] === "add" ? null : a[1];
        if (a[1] === "add") {
          g.time += +a[2] || 0;
          ok("时间已增加");
          break;
        }
        const t = m[v2] !== void 0 ? m[v2] : +v2;
        if (isNaN(t)) {
          bad("无效的时间");
          break;
        }
        g.time = Math.floor(g.time / 24e3) * 24e3 + t;
        ok("时间已设为 " + t);
        break;
      }
      case "gamemode":
      case "gm": {
        const m = { survival: "survival", s: "survival", 0: "survival", creative: "creative", c: "creative", 1: "creative", spectator: "spectator", sp: "spectator", 3: "spectator" }[a[1]];
        if (!m) {
          bad("未知的游戏模式");
          break;
        }
        g.setMode(m);
        ok("已将游戏模式切换为 " + { survival: "生存模式", creative: "创造模式", spectator: "旁观模式" }[m]);
        break;
      }
      case "tp": {
        const r = (s, base) => s && s[0] === "~" ? base + (+s.slice(1) || 0) : +s;
        const off = Y_OFF[g.world.dim] || 0;
        const x = r(a[1], p.pos.x), y = a[2] && a[2][0] === "~" ? r(a[2], p.pos.y) : r(a[2], 0) + off, z = r(a[3], p.pos.z);
        if ([x, y, z].some(isNaN)) {
          bad("坐标无效");
          break;
        }
        p.pos.set(x, y, z);
        p.vel.set(0, 0, 0);
        ok(`已传送到 ${x.toFixed(1)} ${(y - off).toFixed(1)} ${z.toFixed(1)}`);
        break;
      }
      case "give": {
        const n = (a[1] || "").replace("minecraft:", "");
        if (!ITEMS[n]) {
          bad("未知物品 " + n);
          break;
        }
        const c = Math.min(6400, +a[2] || 1);
        const left = p.inventory.add(n, c);
        if (left) g.dropItem(p.pos.x, p.pos.y + 1, p.pos.z, n, left);
        this.refresh();
        ok(`已将 ${c} 个 [${ITEMS[n].zh}] 给予玩家`);
        break;
      }
      case "summon": {
        const t = (a[1] || "").replace("minecraft:", "");
        if (!MOB_DEFS[t]) {
          bad("未知生物 " + t + "，可用：" + Object.keys(MOB_DEFS).join(", "));
          break;
        }
        const d = p.lookDir();
        g.spawnMob(t, p.pos.x + d.x * 3, p.pos.y + 0.5, p.pos.z + d.z * 3, t === "creaking" ? { heart: g.findNearby(B.creaking_heart, 16) } : null);
        ok("已召唤新的 " + MOB_DEFS[t].zh);
        break;
      }
      case "locate": {
        if (a[1] === "structure") {
          if (COMMANDS["locate" + a[2]]) COMMANDS["locate" + a[2]](a, this, g);
          else bad("未知结构");
          break;
        }
        const target = a[1] === "biome" ? a[2] : a[1];
        if (!BIOMES[target]) {
          bad("未知群系，可用：" + Object.keys(BIOMES).join(", "));
          break;
        }
        const r = g.locateBiome(target);
        if (r) ok(`最近的 ${BIOMES[target].zh} 位于 [${r[0]}, ~, ${r[1]}]（距离 ${r[2]} 格）`);
        else bad("附近 4000 格内未找到");
        break;
      }
      case "kill":
        p.mode = "survival";
        p.hurtTime = 0;
        p.hurt(1e3, "void");
        break;
      case "seed":
        ok("种子：[" + g.world.seed + "]");
        break;
      case "spawnpoint":
        p.spawn = [p.pos.x, p.pos.y, p.pos.z];
        ok("已设置出生点");
        break;
      case "clear":
        p.inventory.slots.fill(null);
        this.refresh();
        ok("已清空Inventory");
        break;
      case "gamerule":
        if (a[1] === "keepInventory") {
          g.rules.keepInventory = a[2] === "true";
          ok("游戏规则 keepInventory 已设为 " + g.rules.keepInventory);
        } else bad("未知规则");
        break;
      case "weather": {
        const k = { clear: "clear", rain: "rain", thunder: "thunder" }[a[1]];
        if (!k) {
          bad("用法：/weather <clear|rain|thunder> [秒]");
          break;
        }
        g.setWeather(k, a[2] ? +a[2] * 20 : void 0);
        ok("天气已设为 " + { clear: "晴天", rain: "雨天", thunder: "雷暴" }[k]);
        break;
      }
      case "effect": {
        if (a[1] === "clear") {
          clearEffects(p);
          ok("已清除所有效果");
          break;
        }
        const id = a[1] === "give" ? a[2] : a[1];
        const off = a[1] === "give" ? 3 : 2;
        if (!EFFECTS[id]) {
          bad("未知效果，可用：" + Object.keys(EFFECTS).join(", "));
          break;
        }
        applyEffect(p, id, +a[off] || 30, Math.max(0, (+a[off + 1] || 1) - 1));
        ok("已给予效果 " + EFFECTS[id].zh);
        break;
      }
      case "enchant": {
        const st = p.held(), id = a[1], lv = +a[2] || 1;
        if (!st) {
          bad("手上没有物品");
          break;
        }
        if (!ENCHANTS[id]) {
          bad("未知附魔，可用：" + Object.keys(ENCHANTS).join(", "));
          break;
        }
        st.ench = Object.assign({}, st.ench || {}, { [id]: lv });
        this.refresh();
        ok(`已附魔：${ENCHANTS[id].zh} ${ROMAN[lv] || lv}`);
        break;
      }
      case "xp":
        p.addXp(+a[1] || 0);
        ok("已给予经验");
        break;
      case "dim":
      case "dimension": {
        if (!DIM_INFO[a[1]]) {
          bad("可用维度：" + Object.keys(DIM_INFO).join(", "));
          break;
        }
        const y = a[1] === "end" ? 70 : a[1] === "nether" ? 70 : p.pos.y;
        g.changeDimension(a[1], a[1] === "end" ? 100.5 : p.pos.x, y, a[1] === "end" ? 0.5 : p.pos.z);
        break;
      }
      default:
        if (COMMANDS[cmd]) {
          try {
            COMMANDS[cmd](a, this, g);
          } catch (e) {
            bad(e.message);
          }
        } else bad("未知的命令，输入 /help 查看帮助");
    }
  }
  // ---------------- 容器界面 ----------------
  getSlot(c, i) {
    const p = this.g.player;
    switch (c) {
      case "inv":
      case "hb":
        return p.inventory.slots[i];
      case "craft":
        return this.craft[i];
      case "out": {
        const r = this.craftResult();
        return r ? { id: r.out, n: r.n } : null;
      }
      case "chest":
      case "furnace":
        return this.tile.items[i];
      case "cre": {
        const n = this.creativeList()[i];
        return n ? { id: n, n: 1 } : null;
      }
      case "armor":
        return p.armor[i];
    }
    const sc = this.feat(c);
    if (sc) return sc.get(this)[i];
    return null;
  }
  feat(c) {
    const S = SCREENS[this.screen];
    return S && S.containers && S.containers[c];
  }
  setSlot(c, i, v) {
    const p = this.g.player;
    if (c === "inv" || c === "hb") p.inventory.slots[i] = v;
    else if (c === "craft") this.craft[i] = v;
    else if (c === "chest" || c === "furnace") this.tile.items[i] = v;
    else if (c === "armor") p.armor[i] = v;
    else {
      const sc = this.feat(c);
      if (sc) sc.get(this)[i] = v;
    }
  }
  // 槽位是否接受该物品
  accepts(c, i, st) {
    if (!st) return true;
    if (c === "armor") {
      const it = ITEMS[st.id];
      return !!(it && it.armor && it.armor.slot === ARMOR_SLOTS[i]);
    }
    const sc = this.feat(c);
    if (sc && sc.accept) return sc.accept(this, i, st);
    return true;
  }
  craftResult() {
    const w = this.craftW, grid = [];
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const s = this.craft[y * 3 + x];
      grid.push(s ? s.id : null);
    }
    return matchRecipe(grid, w);
  }
  consumeCraft() {
    for (let y = 0; y < this.craftW; y++) for (let x = 0; x < this.craftW; x++) {
      const i = y * 3 + x, s = this.craft[i];
      if (!s) continue;
      if (--s.n <= 0) this.craft[i] = null;
      if (s.id === "water_bucket" || s.id === "lava_bucket") this.craft[i] = { id: "bucket", n: 1 };
    }
  }
  slotClick(c, i, btn, shift) {
    const g = this.g, p = g.player;
    g.audio.play("click");
    if (c === "cre") {
      const n = this.creativeList()[i];
      if ((sxTouch || tvInput || usingPad) && n && p.mode === "creative") {
        p.inventory.slots[p.sel] = { id: n, n: ITEMS[n].stack };
        this.closeScreen();
        return;
      }
      if (this.cursor) {
        this.cursor = null;
      } else if (n) {
        if (shift) p.inventory.add(n, ITEMS[n].stack);
        else this.cursor = { id: n, n: btn === 2 ? 1 : ITEMS[n].stack };
      }
      this.refresh();
      return;
    }
    if (c === "trash") {
      this.cursor = null;
      this.refresh();
      return;
    }
    const fc = this.feat(c);
    if (fc && (fc.output || fc.take)) {
      const got = fc.take ? fc.take(this, i, shift) : null;
      if (got) {
        if (shift) {
          const left = p.inventory.add(got.id, got.n, got.dmg, got.ench);
          if (left) g.dropItem(p.pos.x, p.pos.y + 1, p.pos.z, got.id, left, got.dmg, got.ench);
        } else if (!this.cursor) this.cursor = got;
        else if (sameStack(this.cursor, got) && this.cursor.n + got.n <= ITEMS[got.id].stack) this.cursor.n += got.n;
        else {
          const left = p.inventory.add(got.id, got.n, got.dmg, got.ench);
          if (left) g.dropItem(p.pos.x, p.pos.y + 1, p.pos.z, got.id, left, got.dmg, got.ench);
        }
      }
      this.refresh();
      return;
    }
    if (this.cursor && !this.accepts(c, i, this.cursor)) return;
    if (c === "out") {
      const r = this.craftResult();
      if (!r) return;
      if (shift) {
        for (let k = 0; k < 64; k++) {
          const rr = this.craftResult();
          if (!rr || rr !== r) break;
          const left = p.inventory.add(r.out, r.n);
          this.consumeCraft();
          if (left) {
            g.dropItem(p.pos.x, p.pos.y + 1, p.pos.z, r.out, left);
            break;
          }
        }
      } else {
        const ms2 = ITEMS[r.out].stack;
        if (!this.cursor) this.cursor = { id: r.out, n: r.n };
        else if (this.cursor.id === r.out && this.cursor.n + r.n <= ms2) this.cursor.n += r.n;
        else return;
        this.consumeCraft();
      }
      g.stats.crafted = (g.stats.crafted || 0) + r.n;
      this.refresh();
      return;
    }
    if (c === "furnace" && i === 2) {
      const s = this.tile.items[2];
      if (!s) return;
      if (shift) {
        const left = p.inventory.add(s.id, s.n);
        this.tile.items[2] = left ? { id: s.id, n: left } : null;
      } else if (!this.cursor) {
        this.cursor = s;
        this.tile.items[2] = null;
      } else if (this.cursor.id === s.id && this.cursor.n + s.n <= ITEMS[s.id].stack) {
        this.cursor.n += s.n;
        this.tile.items[2] = null;
      }
      if (this.tile.xp) {
        p.addXp(Math.floor(this.tile.xp));
        this.tile.xp = 0;
      }
      this.refresh();
      return;
    }
    const st = this.getSlot(c, i);
    if (shift && st) {
      this.quickMove(c, i, st);
      this.refresh();
      return;
    }
    const ms = st ? ITEMS[st.id].stack : 64;
    if (btn === 0) {
      if (!this.cursor) {
        if (st) {
          this.cursor = st;
          this.setSlot(c, i, null);
        }
      } else if (!st) {
        this.setSlot(c, i, this.cursor);
        this.cursor = null;
      } else if (sameStack(st, this.cursor) && ms > 1) {
        const k = Math.min(ms - st.n, this.cursor.n);
        st.n += k;
        this.cursor.n -= k;
        if (this.cursor.n <= 0) this.cursor = null;
      } else {
        this.setSlot(c, i, this.cursor);
        this.cursor = st;
      }
    } else if (btn === 2) {
      if (!this.cursor) {
        if (st) {
          const k = Math.ceil(st.n / 2);
          this.cursor = { id: st.id, n: k, dmg: st.dmg };
          st.n -= k;
          if (st.n <= 0) this.setSlot(c, i, null);
        }
      } else if (!st) {
        this.setSlot(c, i, { id: this.cursor.id, n: 1, dmg: this.cursor.dmg, ench: this.cursor.ench });
        if (--this.cursor.n <= 0) this.cursor = null;
      } else if (sameStack(st, this.cursor) && st.n < ms) {
        st.n++;
        if (--this.cursor.n <= 0) this.cursor = null;
      } else {
        this.setSlot(c, i, this.cursor);
        this.cursor = st;
      }
    }
    this.refresh();
  }
  quickMove(c, i, st) {
    const p = this.g.player, inv = p.inventory;
    const moveInto = (arr, from, to, acc) => {
      const ms = ITEMS[st.id].stack;
      for (let k = from; k < to && st.n > 0; k++) if (sameStack(arr[k], st) && arr[k].n < ms && (!acc || acc(k))) {
        const m = Math.min(ms - arr[k].n, st.n);
        arr[k].n += m;
        st.n -= m;
      }
      for (let k = from; k < to && st.n > 0; k++) if (!arr[k] && (!acc || acc(k))) {
        arr[k] = { id: st.id, n: st.n, dmg: st.dmg, ench: st.ench };
        st.n = 0;
      }
    };
    const it = ITEMS[st.id];
    if ((c === "inv" || c === "hb") && it && it.armor && this.screen === "inventory" && !p.armor[ARMOR_SLOTS.indexOf(it.armor.slot)]) {
      p.armor[ARMOR_SLOTS.indexOf(it.armor.slot)] = Object.assign({}, st);
      st.n = 0;
      this.setSlot(c, i, null);
      return;
    }
    const S = SCREENS[this.screen];
    if ((c === "inv" || c === "hb") && S && S.containers) {
      for (const cn in S.containers) {
        const ct = S.containers[cn];
        if (ct.quick && !ct.output && st.n > 0) {
          const arr = ct.get(this);
          moveInto(arr, 0, arr.length, (k) => !ct.accept || ct.accept(this, k, st));
        }
      }
      if (st.n <= 0) {
        this.setSlot(c, i, null);
        return;
      }
    }
    if (c === "inv" || c === "hb") {
      if (this.screen === "chest") moveInto(this.tile.items, 0, 27);
      else if (this.screen === "furnace") {
        if (SMELT[st.id]) moveInto(this.tile.items, 0, 1);
        else if (fuelValue(st.id)) moveInto(this.tile.items, 1, 2);
      }
      if (st.n > 0) {
        if (i < 9) moveInto(inv.slots, 9, 36);
        else moveInto(inv.slots, 0, 9);
      }
    } else moveInto(inv.slots, 0, 36);
    if (st.n <= 0) this.setSlot(c, i, null);
  }
  openScreen(name, arg) {
    const g = this.g;
    this.screen = name;
    g.state = "screen";
    document.exitPointerLock && document.exitPointerLock();
    this.craftW = name === "crafting" ? 3 : 2;
    if (name === "furnace" || name === "chest") {
      const k = arg.join(",");
      if (!g.world.tiles.has(k)) g.world.tiles.set(k, name === "chest" ? { type: "chest", items: new Array(27).fill(null) } : { type: "furnace", items: [null, null, null], burn: 0, burnMax: 0, cook: 0, xp: 0 });
      this.tile = g.world.tiles.get(k);
      this.tilePos = arg;
      g.world.getChunk(arg[0] >> 4, arg[2] >> 4).modified = true;
    }
    if (name === "inventory" && g.player.mode === "creative") this.screen = "creative";
    if (SCREENS[name] && SCREENS[name].open) SCREENS[name].open(this, arg);
    this.screenArg = arg;
    this.palKey = null;
    this.el.screen.innerHTML = "";
    this.el.screen.style.display = "flex";
    this.el.crosshair.style.display = "none";
    this.renderScreen();
  }
  closeScreen() {
    const g = this.g, p = g.player;
    if (SCREENS[this.screen] && SCREENS[this.screen].close) SCREENS[this.screen].close(this);
    for (let i = 0; i < 9; i++) if (this.craft[i]) {
      const s = this.craft[i];
      const left = p.inventory.add(s.id, s.n, s.dmg);
      if (left) g.dropItem(p.pos.x, p.pos.y + 1.2, p.pos.z, s.id, left);
      this.craft[i] = null;
    }
    if (this.cursor) {
      const s = this.cursor;
      const left = p.inventory.add(s.id, s.n, s.dmg, s.ench);
      if (left) g.dropItem(p.pos.x, p.pos.y + 1.2, p.pos.z, s.id, left, s.dmg, s.ench);
      this.cursor = null;
    }
    this.screen = null;
    this.tile = null;
    this.el.screen.style.display = "none";
    this.el.screen.innerHTML = "";
    this.el.tip.style.display = "none";
    this.el.crosshair.style.display = "";
    g.state = "playing";
    g.lockPointer();
    this.refresh();
  }
  invGrid() {
    const p = this.g.player;
    let h = '<div class="grid9">';
    for (let i = 9; i < 36; i++) h += this.slotHTML("inv", i, p.inventory.slots[i]);
    h += '</div><div class="grid9 hbrow">';
    for (let i = 0; i < 9; i++) h += this.slotHTML("inv", i, p.inventory.slots[i]);
    return h + "</div>";
  }
  craftGrid() {
    let h = `<div class="craftwrap"><div class="cgrid w${this.craftW}">`;
    for (let y = 0; y < this.craftW; y++) for (let x = 0; x < this.craftW; x++) h += this.slotHTML("craft", y * 3 + x, this.craft[y * 3 + x]);
    const r = this.craftResult();
    h += `</div><div class="arrow"></div>${this.slotHTML("out", 0, r ? { id: r.out, n: r.n } : null, "big")}</div>`;
    return h;
  }
  // 创造模式「生存Inventory」标签：盔甲 + 完整背包 + 垃圾桶
  creInvFull() {
    const p = this.g.player;
    let ar = '<div class="armorcol">';
    for (let i = 0; i < 4; i++) ar += this.slotHTML("armor", i, p.armor[i], p.armor[i] ? "" : "empty-" + ARMOR_SLOTS[i]);
    return `<div class="invtop">${ar}<div class="playerview" id="pview"></div></div><div class="invtrash"><div>${this.invGrid()}</div><div class="slot trash" data-c="trash" data-i="0"></div></div>`;
  }
  creativeList() {
    const tab = this.creTab || "building";
    if (tab === "search") return creativeSearch(this.creativeFilter);
    if (tab === "inventory") return [];
    return creativeIndex()[tab] || [];
  }
  // 只重绘物品格（不重建搜索框，保证输入法组字不被打断）
  updatePalette() {
    const pal = this.el.screen.querySelector("#crepal");
    if (!pal) return;
    const list = this.creativeList();
    pal.innerHTML = list.map((n, i) => this.slotHTML("cre", i, { id: n, n: 1 })).join("") || '<div class="cempty">没有找到物品</div>';
    pal.scrollTop = 0;
  }
  renderScreen() {
    const s = this.screen, el = this.el.screen;
    let h = "";
    if (SCREENS[s]) h = `<div class="panel ${SCREENS[s].wide ? "wide" : ""}"><div class="ptitle">${esc(SCREENS[s].title || "")}</div>${SCREENS[s].render(this, this.screenArg)}${SCREENS[s].noInv ? "" : `<div class="ptitle">Inventory</div>${this.invGrid()}`}</div>`;
    else if (s === "inventory") {
      const p = this.g.player;
      let ar = '<div class="armorcol">';
      for (let i = 0; i < 4; i++) ar += this.slotHTML("armor", i, p.armor[i], p.armor[i] ? "" : "empty-" + ARMOR_SLOTS[i]);
      ar += "</div>";
      h = `<div class="panel"><div class="invtop">${ar}<div class="playerview" id="pview"></div><div><div class="ptitle">Crafting</div>${this.craftGrid()}</div></div><div class="ptitle">Inventory</div>${this.invGrid()}</div>`;
    } else if (s === "crafting") h = `<div class="panel"><div class="ptitle">Workbench</div>${this.craftGrid()}<div class="ptitle">Inventory</div>${this.invGrid()}</div>`;
    else if (s === "chest") {
      h = '<div class="panel"><div class="ptitle">Chest</div><div class="grid9">';
      for (let i = 0; i < 27; i++) h += this.slotHTML("chest", i, this.tile.items[i]);
      h += `</div><div class="ptitle">Inventory</div>${this.invGrid()}</div>`;
    } else if (s === "furnace") {
      const t = this.tile;
      h = `<div class="panel"><div class="ptitle">Furnace</div><div class="furnace"><div class="fcol">${this.slotHTML("furnace", 0, t.items[0])}<div class="flame"><i id="fflame"></i></div>${this.slotHTML("furnace", 1, t.items[1])}</div><div class="farrow"><i id="fprog"></i></div>${this.slotHTML("furnace", 2, t.items[2], "big")}</div><div class="ptitle">Inventory</div>${this.invGrid()}</div>`;
    } else if (s === "creative") {
      const tab = this.creTab || "building", T = CREATIVE_TABS.find((t) => t.id === tab);
      const p = this.g.player;
      const hot = `<div class="grid9">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => this.slotHTML("inv", i, p.inventory.slots[i])).join("")}</div><div class="slot trash" data-c="trash" data-i="0" title="拖到这里删除"></div>`;
      const ci = el.querySelector("#creinv");
      if (ci && this.palKey === tab) {
        if (tab === "inventory") {
          const iv = el.querySelector("#creinvfull");
          if (iv) iv.innerHTML = this.creInvFull();
        } else ci.innerHTML = hot;
        return;
      }
      this.palKey = tab;
      const tabsHTML = (arr) => arr.map((t) => `<div class="ctab ${t.id === tab ? "on" : ""}" data-tab="${t.id}" title="${esc(t.zh)}"><img src="${iconURL(ITEMS[t.icon] ? t.icon : "stone")}" draggable="false"></div>`).join("");
      let body;
      if (T.inv) body = `<div id="creinvfull">${this.creInvFull()}</div>`;
      else body = `<div class="grid9 cre" id="crepal"></div><div class="invtrash" id="creinv">${hot}</div>`;
      h = `<div class="creative"><div class="ctabs">${tabsHTML(CREATIVE_TABS.slice(0, 6))}</div>
        <div class="panel cpanel"><div class="ptitle">${esc(T.zh)}${T.search ? `<input id="cresearch" placeholder="输入物品名称（支持中文）" autocomplete="off">` : ""}</div>${body}</div>
        <div class="ctabs bottom">${tabsHTML(CREATIVE_TABS.slice(6))}</div></div>`;
    }
    const prevScroll = el.querySelector(".cre") ? el.querySelector(".cre").scrollTop : 0;
    const hadFocus = document.activeElement && document.activeElement.id === "cresearch";
    el.innerHTML = h;
    const cre = el.querySelector(".cre");
    if (cre) cre.scrollTop = prevScroll;
    if (s === "creative") {
      this.updatePalette();
      el.querySelectorAll(".ctab").forEach((t) => t.onmousedown = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.g.audio.play("click");
        this.creTab = t.dataset.tab;
        this.palKey = null;
        this.renderScreen();
      });
    }
    const si = el.querySelector("#cresearch");
    if (si) {
      si.value = this.creativeFilter;
      let composing = false;
      si.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Escape") this.closeScreen();
      });
      si.addEventListener("compositionstart", () => {
        composing = true;
      });
      si.addEventListener("compositionend", () => {
        composing = false;
        this.creativeFilter = si.value;
        this.updatePalette();
      });
      si.addEventListener("input", (e) => {
        if (composing || e.isComposing) return;
        this.creativeFilter = si.value;
        this.updatePalette();
      });
      setTimeout(() => {
        si.focus();
        si.setSelectionRange(si.value.length, si.value.length);
      }, 0);
    }
    if (s === "furnace") this.updateFurnaceBars();
    if (SCREENS[s] && SCREENS[s].after) SCREENS[s].after(this);
  }
  updateFurnaceBars() {
    const t = this.tile;
    if (!t) return;
    const f = $("#fflame"), pr = $("#fprog");
    if (f) f.style.height = (t.burnMax ? t.burn / t.burnMax * 100 : 0) + "%";
    if (pr) pr.style.width = t.cook / 200 * 100 + "%";
    if (t._dirtyUI) {
      t._dirtyUI = false;
      this.renderScreen();
    }
  }
  // ---------------- 菜单 ----------------
  menu(html) {
    this.el.menu.innerHTML = html;
    this.el.menu.style.display = html ? "flex" : "none";
  }
  btn(id, text, cls) {
    return `<button class="mcbtn ${cls || ""}" id="${id}">${text}</button>`;
  }
  bind(map) {
    for (const k in map) {
      const e = document.getElementById(k);
      if (e) e.onclick = () => {
        this.g.audio.init();
        this.g.audio.play("click");
        map[k]();
      };
    }
  }
  // 原版风格两列按钮行
  row(...btns) {
    return `<div class="mcrow">${btns.join("")}</div>`;
  }
  hbtn(id, text, dis) {
    return `<button class="mcbtn half" id="${id}" ${dis ? "disabled" : ""}>${text}</button>`;
  }
  // 循环切换按钮：标签：值
  cyc(id, label, val) {
    return `<button class="mcbtn half" id="${id}">${esc(label)}：${esc(val)}</button>`;
  }
  slider(id, label, min, max, step, val, fmt) {
    return `<div class="mcslider half"><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><span id="${id}-v">${esc(label)}：${esc(fmt(val))}</span></div>`;
  }
  wireSlider(id, label, key, fmt, after) {
    const s = this.g.settings, e = document.getElementById(id);
    if (!e) return;
    e.oninput = () => {
      s[key] = +e.value;
      document.getElementById(id + "-v").textContent = label + "：" + fmt(+e.value);
      this.g.applySettings();
      if (after) after();
    };
  }
  screenBox(title, inner, cls) {
    return `<div class="mcscreen ${cls || ""}"><h2 class="mctitle">${esc(title)}</h2>${inner}</div>`;
  }
  showDeath(msg) {
    this.g.state = "dead";
    document.exitPointerLock && document.exitPointerLock();
    if (this.g.stats) this.g.stats.deaths = (this.g.stats.deaths || 0) + 1;
    this.menu(`<div class="mcscreen death"><h1>Try again</h1><p>Score · <b>${this.g.player.level * 7 + this.g.player.xp}</b></p>${this.btn("d-re", "Respawn")}${this.btn("d-title", "Save and return")}</div>`);
    const btns = this.el.menu.querySelectorAll(".mcbtn");
    btns.forEach((b) => b.disabled = true);
    setTimeout(() => btns.forEach((b) => b.disabled = false), 1e3);
    this.bind({ "d-re": () => {
      this.g.player.respawn();
      this.menu("");
      this.g.state = "playing";
      this.g.lockPointer();
      this.refresh();
    }, "d-title": () => {
      this.g.player.respawn();
      sxLeave();
    } });
  }
  loadingEarly(text, pct) {
    const m = document.getElementById("menu");
    m.innerHTML = `<div class="box loading"><h2>${esc(text)}</h2><div class="pbar"><i style="width:${pct}%"></i></div></div>`;
    m.style.display = "flex";
  }
  loading(text, pct) {
    this.menu(`<div class="box loading"><h2>${esc(text)}</h2><div class="pbar"><i style="width:${pct}%"></i></div></div>`);
  }
}
;
"use strict";
const COLORS16 = ["white", "orange", "magenta", "light_blue", "yellow", "lime", "pink", "gray", "light_gray", "cyan", "purple", "blue", "brown", "green", "red", "black"];
const COLOR_RE = new RegExp("^(" + COLORS16.join("|") + ")_");
const CREATIVE_TABS = [
  { id: "building", zh: "Building", icon: "bricks" },
  { id: "colored", zh: "Colors", icon: "cyan_wool" },
  { id: "natural", zh: "Nature", icon: "grass_block" },
  { id: "functional", zh: "Utility", icon: "crafting_table" },
  { id: "redstone", zh: "Circuits", icon: "redstone" },
  { id: "tools", zh: "Tools", icon: "diamond_pickaxe" },
  { id: "combat", zh: "Combat", icon: "diamond_sword" },
  { id: "food", zh: "Food", icon: "apple" },
  { id: "ingredients", zh: "Materials", icon: "iron_ingot" },
  { id: "spawn_eggs", zh: "Eggs", icon: "zombie_spawn_egg" },
  { id: "search", zh: "Search", icon: "compass", search: true },
  { id: "inventory", zh: "Inventory", icon: "chest", inv: true }
];
const RE_REDSTONE = /redstone|lever|_button$|pressure_plate|repeater|comparator|piston|observer|note_block|daylight_detector|dispenser|dropper|hopper|^tnt$|_door$|_trapdoor$|_fence_gate$|rail$|^target$|lamp|tripwire|lectern|sculk_sensor|lightning_rod|minecart/;
const RE_FUNCTIONAL = /crafting_table|furnace|smoker|chest|barrel|smithing|stonecutter|loom|cartography|fletching|grindstone|anvil|enchanting_table|brewing_stand|cauldron|composter|bell|_bed$|campfire|torch|lantern|ladder|spawner|jukebox|end_portal_frame|ender_chest|bookshelf|beehive|respawn_anchor|lodestone|scaffolding|chain$|cushion|sign$|flower_pot|conduit|beacon|creaking_heart/;
const RE_NATURAL = /_ore$|_log$|leaves|sapling|grass|^dirt$|coarse_dirt|podzol|^sand$|red_sand|gravel|snow|ice$|^ice|netherrack|soul_sand|soul_soil|basalt|^blackstone$|^end_stone$|obsidian|bedrock|^clay$|mycelium|moss|nylium|_stem$|fungus|roots|wart_block|shroomlight|amethyst|calcite|^tuff$|^stone$|^deepslate$|magma|^glowstone$|sulfur|cinnabar|cactus|sugar_cane|pumpkin$|^melon$|mushroom|dead_bush|fern|dandelion|poppy|cornflower|allium|tulip|daisy|shrub|vine|lily|bee_nest|chorus|ancient_debris|^dripstone|pointed|coral|kelp|seagrass|sponge|bone_block|hay_block|^cobweb|sweet_berry|^andesite$|^diorite$|^granite$|wheat_seeds|beetroot_seeds|melon_seeds|pumpkin_seeds|^carrot$|^potato$|nether_wart$|spike/;
const RE_TOOLS = /_pickaxe$|_shovel$|_hoe$|_axe$|shears|flint_and_steel|fishing_rod|bucket|compass|clock|_boat$|minecart|ender_pearl|eye_of_ender|enchanted_book|saddle|name_tag|music_disc|experience_bottle|bone_meal|spyglass|lead$|map$|carrot_on_a_stick|bundle|snowball/;
const RE_COMBAT = /_sword$|_axe$|_helmet$|_chestplate$|_leggings$|_boots$|^bow$|crossbow|arrow|shield|trident|totem|end_crystal|^tnt$|snowball|^egg$|wind_charge|splash_potion|lingering_potion|mace/;
function itemCategories(name) {
  const it = ITEMS[name];
  if (!it) return [];
  const cats = [];
  const isBlock = it.block !== void 0;
  const def = isBlock ? BLOCKS[it.block] : null;
  if (it.spawnEgg) return ["spawn_eggs"];
  if (/potion|^milk_bucket$|golden_apple/.test(name) || it.food && !isBlock) cats.push("food");
  if (isBlock && def.name === "cake") cats.push("food");
  if (RE_REDSTONE.test(name)) cats.push("redstone");
  if (RE_TOOLS.test(name)) cats.push("tools");
  if (RE_COMBAT.test(name) || it.armor) cats.push("combat");
  if (isBlock) {
    const plantish = def.plant || def.leaves || def.sapling;
    if (COLOR_RE.test(name) && !plantish && !/mushroom|_bed$|red_sand|_tulip|_dye$/.test(name)) cats.push("colored");
    if (RE_FUNCTIONAL.test(name) || def.interact) cats.push("functional");
    if (plantish || RE_NATURAL.test(name)) cats.push("natural");
    if (!cats.length || !cats.includes("natural") && !cats.includes("colored") && !cats.includes("functional") && !cats.includes("redstone")) cats.push("building");
  } else if (!cats.length) cats.push(RE_NATURAL.test(name) ? "natural" : "ingredients");
  return [...new Set(cats)];
}
let CREATIVE_INDEX = null;
function creativeIndex() {
  if (CREATIVE_INDEX) return CREATIVE_INDEX;
  CREATIVE_INDEX = {};
  for (const t of CREATIVE_TABS) CREATIVE_INDEX[t.id] = [];
  for (const n of ITEM_ORDER) {
    const it = ITEMS[n];
    if (!it || it.hidden) continue;
    for (const c of itemCategories(n)) CREATIVE_INDEX[c].push(n);
  }
  return CREATIVE_INDEX;
}
function creativeSearch(q) {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return ITEM_ORDER.filter((n) => ITEMS[n] && !ITEMS[n].hidden);
  return ITEM_ORDER.filter((n) => {
    const it = ITEMS[n];
    if (!it || it.hidden) return false;
    const hay = (n + " " + it.zh).toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
;
"use strict";
const HUD = {
  colors: null,
  // 方块 id -> [r,g,b]
  tiles: /* @__PURE__ */ new Map(),
  // "dim:cx,cz" -> {meshes, cave, data(Uint8ClampedArray 16*16*4)}
  mapT: 0,
  big: null
  // 大地图状态 {zoom, ox, oz, drag}
};
function hudBlockColors() {
  const cols = new Array(BLOCKS.length);
  for (const d of BLOCKS) {
    if (!d.tex || d.shape === "air") {
      cols[d.id] = null;
      continue;
    }
    let idx;
    try {
      idx = texOf(d, 2, 0);
    } catch (e) {
      idx = void 0;
    }
    const img = idx !== void 0 ? TEX_IMG[idx] : null;
    if (!img) {
      cols[d.id] = [128, 128, 128];
      continue;
    }
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < img.length; i += 4) if (img[i + 3] > 100) {
      r += img[i];
      g += img[i + 1];
      b += img[i + 2];
      n++;
    }
    cols[d.id] = n ? [r / n, g / n, b / n] : [128, 128, 128];
  }
  HUD.colors = cols;
}
function hudSkip(id) {
  if (!id) return true;
  const d = BLOCKS[id];
  return d.shape === "torch" || d.shape === "cross" && !/flower|poppy|dandelion|cornflower|allium|tulip|daisy|sapling|mushroom/.test(d.name) && d.replaceable || d.name === "nether_portal" || d.name === "fire";
}
function hudChunkTile(w, c, cave, topY) {
  const data = new Uint8ClampedArray(16 * 16 * 4), hs = new Int16Array(16 * 16);
  const cols = HUD.colors;
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    let y = cave ? Math.min(CH - 1, topY) : CH - 1, id = 0;
    if (cave) {
      while (y > 0 && c.blocks[idx3(x, y, z)] && !hudSkip(c.blocks[idx3(x, y, z)])) y--;
      while (y > 0 && hudSkip(c.blocks[idx3(x, y, z)])) y--;
    } else {
      while (y > 0 && hudSkip(c.blocks[idx3(x, y, z)])) y--;
    }
    id = c.blocks[idx3(x, y, z)];
    let col = cols[id] || [0, 0, 0];
    const d = BLOCKS[id];
    const bio = BIOMES[c.biome[z * 16 + x]];
    if (d && d.tint && bio) {
      const t = d.tint === "grass" ? bio.grass : bio.foliage;
      col = [col[0] * t[0] / 160, col[1] * t[1] / 160, col[2] * t[2] / 160];
    }
    if (id === B.water) {
      let dep = 0;
      while (y - dep > 0 && c.blocks[idx3(x, y - dep, z)] === B.water && dep < 12) dep++;
      const f = 1 - Math.min(0.5, dep * 0.04);
      col = [50 * f, 90 * f, 220 * f];
    }
    hs[z * 16 + x] = y;
    const i = (z * 16 + x) * 4;
    data[i] = col[0];
    data[i + 1] = col[1];
    data[i + 2] = col[2];
    data[i + 3] = 255;
  }
  for (let z = 15; z >= 1; z--) for (let x = 0; x < 16; x++) {
    const dh = hs[z * 16 + x] - hs[(z - 1) * 16 + x], f = dh > 0 ? 1.12 : dh < 0 ? 0.82 : 1;
    const i = (z * 16 + x) * 4;
    data[i] *= f;
    data[i + 1] *= f;
    data[i + 2] *= f;
  }
  return data;
}
function hudGetTile(w, c, cave, topY) {
  const k = w.dim + ":" + c.cx + "," + c.cz;
  let t = HUD.tiles.get(k);
  const band = cave ? Math.floor(topY / 8) : -1;
  if (!t || t.meshes !== c.meshes || t.band !== band) {
    t = { meshes: c.meshes, band, data: hudChunkTile(w, c, cave, topY) };
    HUD.tiles.set(k, t);
    if (HUD.tiles.size > 4e3) HUD.tiles.delete(HUD.tiles.keys().next().value);
  }
  return t.data;
}
function hudPaint(game2, img, x0, z0, size, scale) {
  const w = game2.world, p = game2.player, d = img.data;
  const cave = w.dim !== "overworld" || w.skyLight(Math.floor(p.pos.x), Math.floor(p.pos.y + 1.6), Math.floor(p.pos.z)) < 4;
  const topY = Math.floor(p.pos.y) + 2;
  d.fill(0);
  const blocks = size / scale;
  for (let cz = Math.floor(z0 / 16); cz <= Math.floor((z0 + blocks) / 16); cz++) for (let cx = Math.floor(x0 / 16); cx <= Math.floor((x0 + blocks) / 16); cx++) {
    const c = w.getChunk(cx, cz);
    if (!c || !c.lit) continue;
    const t = hudGetTile(w, c, cave, topY);
    for (let lz = 0; lz < 16; lz++) for (let lx = 0; lx < 16; lx++) {
      const bx = cx * 16 + lx - x0, bz = cz * 16 + lz - z0;
      if (bx < 0 || bz < 0 || bx >= blocks || bz >= blocks) continue;
      const si = (lz * 16 + lx) * 4;
      for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) {
        const px2 = Math.floor(bx * scale) + sx, pz = Math.floor(bz * scale) + sy;
        if (px2 >= size || pz >= size) continue;
        const di = (pz * size + px2) * 4;
        d[di] = t[si];
        d[di + 1] = t[si + 1];
        d[di + 2] = t[si + 2];
        d[di + 3] = 255;
      }
    }
  }
  return cave;
}
const DIR_ZH = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
function hudFacing(yaw) {
  let a = -yaw * 180 / Math.PI % 360;
  if (a < 0) a += 360;
  return DIR_ZH[Math.round(a / 45) % 8];
}
function hudUpdate(game2, dt) {
  const s = game2.settings, p = game2.player, el = document.getElementById("minimapwrap");
  if (!el) return;
  const show = game2.state !== "title" && p && s.minimap;
  el.style.display = show || s.coords ? "" : "none";
  document.getElementById("fpsbox").style.display = s.showFps ? "" : "none";
  if (s.showFps) document.getElementById("fpsbox").textContent = game2.fps + " FPS";
  if (!p || game2.state === "title") return;
  if (!HUD.colors) hudBlockColors();
  const info = document.getElementById("mapinfo");
  info.style.display = s.coords ? "" : "none";
  if (s.coords) {
    const bio = game2.world.biomeAt(p.pos.x, p.pos.z);
    const dimZh = DIM_INFO[game2.world.dim] ? DIM_INFO[game2.world.dim].zh : "";
    const t = game2.time % 24e3;
    info.innerHTML = `<div>XYZ: ${Math.floor(p.pos.x)} / ${dispY(game2.world, Math.floor(p.pos.y))} / ${Math.floor(p.pos.z)}</div><div>朝向：${hudFacing(p.yaw)}　${esc(dimZh)}</div><div>${esc(BIOMES[bio] ? BIOMES[bio].zh : bio || "")}</div><div>第 ${Math.floor(game2.time / 24e3) + 1} 天 ${fmtTime(t)}</div>`;
  }
  const cv = document.getElementById("minimap");
  cv.style.display = s.minimap ? "" : "none";
  if (!s.minimap) return;
  HUD.mapT -= dt;
  const size = { small: 112, medium: 144, large: 192 }[s.minimapSize] || 144;
  if (cv.width !== size) {
    cv.width = cv.height = size;
    cv.style.width = cv.style.height = size + "px";
    HUD.mapT = 0;
  }
  if (HUD.mapT > 0) return;
  HUD.mapT = 0.2;
  const scale = s.minimapZoom || 1;
  const ctx = cv.getContext("2d");
  if (!HUD.off || HUD.off.width !== size) {
    HUD.off = document.createElement("canvas");
    HUD.off.width = HUD.off.height = size;
    HUD.offImg = HUD.off.getContext("2d").createImageData(size, size);
  }
  const half = size / scale / 2;
  const x0 = Math.floor(p.pos.x - half), z0 = Math.floor(p.pos.z - half);
  const cave = hudPaint(game2, HUD.offImg, x0, z0, size, scale);
  HUD.off.getContext("2d").putImageData(HUD.offImg, 0, 0);
  ctx.save();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(size / 2, size / 2);
  const rot = s.minimapRotate ? p.yaw : 0;
  ctx.rotate(rot);
  const fx = (p.pos.x - x0 - half) * scale, fz = (p.pos.z - z0 - half) * scale;
  ctx.drawImage(HUD.off, -size / 2 - fx, -size / 2 - fz);
  if (s.minimapMobs) {
    for (const m of game2.mobs) {
      if (m.dead) continue;
      const mx = (m.pos.x - p.pos.x) * scale, mz = (m.pos.z - p.pos.z) * scale;
      if (Math.abs(mx) > size / 2 || Math.abs(mz) > size / 2) continue;
      ctx.fillStyle = m.def.hostile ? "#ff3030" : m.type === "villager" ? "#40ff60" : "#ffffff";
      ctx.fillRect(mx - 1.5, mz - 1.5, 3, 3);
    }
  }
  ctx.restore();
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(s.minimapRotate ? 0 : -p.yaw);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(5, 6);
  ctx.lineTo(0, 3);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "rgba(0,0,0,.8)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(200,200,200,.7)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 3.5, 0, Math.PI * 2);
  ctx.stroke();
  const na = -Math.PI / 2 + rot, nr = size / 2 - 9;
  ctx.font = "bold 12px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#000";
  ctx.fillRect(size / 2 + Math.cos(na) * nr - 7, size / 2 + Math.sin(na) * nr - 7, 14, 14);
  ctx.fillStyle = "#ff5050";
  ctx.fillText("N", size / 2 + Math.cos(na) * nr, size / 2 + Math.sin(na) * nr + 1);
  if (cave) {
    ctx.fillStyle = "rgba(0,0,0,.6)";
    ctx.fillRect(size / 2 - 22, size - 18, 44, 14);
    ctx.fillStyle = "#ccc";
    ctx.font = "11px sans-serif";
    ctx.fillText("Cave", size / 2, size - 11);
  }
}
function openBigMap(game2) {
  if (!HUD.colors) hudBlockColors();
  HUD.big = { zoom: 2, ox: game2.player.pos.x, oz: game2.player.pos.z, drag: null };
  game2.state = "map";
  document.exitPointerLock && document.exitPointerLock();
  const el = document.getElementById("bigmap");
  el.style.display = "flex";
  const cv = document.getElementById("bigmapcv");
  cv.onwheel = (e) => {
    e.preventDefault();
    HUD.big.zoom = clamp(HUD.big.zoom * (e.deltaY > 0 ? 0.8 : 1.25), 0.5, 8);
    drawBigMap(game2);
  };
  cv.onmousedown = (e) => {
    HUD.big.drag = [e.clientX, e.clientY, HUD.big.ox, HUD.big.oz];
  };
  window.addEventListener("mouseup", () => {
    if (HUD.big) HUD.big.drag = null;
  });
  cv.onmousemove = (e) => {
    const b = HUD.big;
    if (!b) return;
    if (b.drag) {
      b.ox = b.drag[2] - (e.clientX - b.drag[0]) / b.zoom;
      b.oz = b.drag[3] - (e.clientY - b.drag[1]) / b.zoom;
      drawBigMap(game2);
    }
    const r = cv.getBoundingClientRect();
    const wx = Math.floor(b.ox + (e.clientX - r.left - cv.width / 2) / b.zoom), wz = Math.floor(b.oz + (e.clientY - r.top - cv.height / 2) / b.zoom);
    document.getElementById("bigmapinfo").textContent = `X ${wx}  Z ${wz} · Scroll to zoom · Drag to move · M to close`;
  };
  document.getElementById("bigmapcenter").onclick = () => {
    HUD.big.ox = game2.player.pos.x;
    HUD.big.oz = game2.player.pos.z;
    drawBigMap(game2);
  };
  drawBigMap(game2);
}
function closeBigMap(game2) {
  document.getElementById("bigmap").style.display = "none";
  HUD.big = null;
  game2.state = "playing";
  game2.lockPointer();
}
function drawBigMap(game2) {
  const b = HUD.big;
  if (!b) return;
  const cv = document.getElementById("bigmapcv");
  const W = Math.min(innerWidth - 80, 1100), H = Math.min(innerHeight - 140, 760);
  if (cv.width !== W || cv.height !== H) {
    cv.width = W;
    cv.height = H;
  }
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#1b1b1b";
  ctx.fillRect(0, 0, W, H);
  const w = game2.world, p = game2.player;
  const cave = w.dim !== "overworld";
  const topY = Math.floor(p.pos.y) + 2;
  const bw = W / b.zoom, bh = H / b.zoom, x0 = b.ox - bw / 2, z0 = b.oz - bh / 2;
  const tmp = HUD.bigTmp || (HUD.bigTmp = document.createElement("canvas"));
  tmp.width = tmp.height = 16;
  const tctx = tmp.getContext("2d"), timg = tctx.createImageData(16, 16);
  ctx.imageSmoothingEnabled = false;
  for (const c of w.chunks.values()) {
    if (!c.lit) continue;
    const sx = (c.cx * 16 - x0) * b.zoom, sz = (c.cz * 16 - z0) * b.zoom;
    if (sx > W || sz > H || sx + 16 * b.zoom < 0 || sz + 16 * b.zoom < 0) continue;
    timg.data.set(hudGetTile(w, c, cave, topY));
    tctx.putImageData(timg, 0, 0);
    ctx.drawImage(tmp, sx, sz, 16 * b.zoom + 0.5, 16 * b.zoom + 0.5);
  }
  for (const m of game2.mobs) {
    if (m.dead) continue;
    ctx.fillStyle = m.def.hostile ? "#ff3030" : m.type === "villager" ? "#40ff60" : "#fff";
    ctx.fillRect((m.pos.x - x0) * b.zoom - 2, (m.pos.z - z0) * b.zoom - 2, 4, 4);
  }
  ctx.save();
  ctx.translate((p.pos.x - x0) * b.zoom, (p.pos.z - z0) * b.zoom);
  ctx.rotate(-p.yaw);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(7, 8);
  ctx.lineTo(0, 4);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  if (p.spawn && (!p.spawnDim || p.spawnDim === w.dim)) {
    ctx.fillStyle = "#ffd030";
    ctx.fillRect((p.spawn[0] - x0) * b.zoom - 3, (p.spawn[2] - z0) * b.zoom - 3, 6, 6);
  }
  ctx.fillStyle = "#ddd";
  ctx.font = "12px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`${DIM_INFO[w.dim] ? DIM_INFO[w.dim].zh : ""} · ${b.zoom.toFixed(1)}x · Loaded terrain`, 10, 18);
}
const PVIEW = { renderer: null, scene: null, cam: null, model: null };
function updatePlayerPreview(game2, mx, my) {
  const box = document.getElementById("pview");
  if (!box) return;
  if (!PVIEW.renderer) {
    PVIEW.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
    PVIEW.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    PVIEW.scene = new THREE.Scene();
    PVIEW.cam = new THREE.PerspectiveCamera(30, 100 / 160, 0.1, 20);
    PVIEW.cam.position.set(0, 1.05, 4.2);
    PVIEW.cam.lookAt(0, 0.95, 0);
  }
  if (!PVIEW.model && typeof buildMob === "function") {
    PVIEW.model = buildMob("steve");
    PVIEW.scene.add(PVIEW.model.root);
  }
  const cv = PVIEW.renderer.domElement;
  if (cv.parentNode !== box) {
    box.innerHTML = "";
    box.appendChild(cv);
    PVIEW.renderer.setSize(box.clientWidth || 100, box.clientHeight || 160);
  }
  const r = box.getBoundingClientRect();
  const dx = (mx - (r.left + r.width / 2)) / 200, dy = (my - (r.top + r.height * 0.25)) / 200;
  const m = PVIEW.model;
  if (m) {
    m.root.rotation.y = clamp(dx, -1, 1) * 0.6;
    if (m.P.head) {
      m.P.head.rotation.y = clamp(dx, -1, 1) * 0.5;
      m.P.head.rotation.x = clamp(dy, -1, 1) * 0.5;
    }
    for (const mat of m.mats) mat.color.setRGB(1, 1, 1);
  }
  PVIEW.renderer.render(PVIEW.scene, PVIEW.cam);
}
function drawBigMapThrottled(game2, dt) {
  HUD.bigT = (HUD.bigT || 0) - dt;
  if (HUD.bigT > 0) return;
  HUD.bigT = 0.25;
  drawBigMap(game2);
}
;
"use strict";
const VERT = sxWorldVertex, FRAG = sxWorldFragment;
const HAND_DISPLAY = {
  generated: [[0, -90, 25], [1.13, 3.2, 1.13], 0.68],
  handheld: [[0, -90, 25], [1.13, 3.2, 1.13], 0.68],
  rod: [[0, 90, 25], [0, 1.6, 0.8], 0.68],
  block: [[0, 45, 0], [0, 0, 0], 0.365]
};
const HAND_HANDHELD = /_(sword|pickaxe|axe|shovel|hoe|spear)$|^(stick|blaze_rod|breeze_rod|bone|fishing_rod|carrot_on_a_stick|warped_fungus_on_a_stick|trident|mace|bamboo)$/;
const EXTRUDE_CACHE = /* @__PURE__ */ new Map();
function extrudedItemMesh(name) {
  let geo = EXTRUDE_CACHE.get(name);
  if (!geo) {
    const cv = iconCanvas(name), N = 16, k = cv.width / N;
    const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
    const op = (x, y) => x >= 0 && y >= 0 && x < N && y < N && d[(Math.floor(y * k + k / 2) * cv.width + Math.floor(x * k + k / 2)) * 4 + 3] > 127;
    const pos = [], uv = [], idx = [], t = 0.5 / 16;
    const quad = (pts, u, v) => {
      const n = pos.length / 3;
      for (let i = 0; i < 4; i++) {
        pos.push(...pts[i]);
        uv.push(u[i], v[i]);
      }
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    quad([[-0.5, -0.5, t], [0.5, -0.5, t], [0.5, 0.5, t], [-0.5, 0.5, t]], [0, 1, 1, 0], [0, 0, 1, 1]);
    quad([[0.5, -0.5, -t], [-0.5, -0.5, -t], [-0.5, 0.5, -t], [0.5, 0.5, -t]], [1, 0, 0, 1], [0, 0, 1, 1]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!op(x, y)) continue;
      const x0 = x / N - 0.5, x1 = (x + 1) / N - 0.5, y0 = 0.5 - (y + 1) / N, y1 = 0.5 - y / N;
      const u = (x + 0.5) / N, v = 1 - (y + 0.5) / N, U = [u, u, u, u], V = [v, v, v, v];
      if (!op(x - 1, y)) quad([[x0, y0, -t], [x0, y0, t], [x0, y1, t], [x0, y1, -t]], U, V);
      if (!op(x + 1, y)) quad([[x1, y0, t], [x1, y0, -t], [x1, y1, -t], [x1, y1, t]], U, V);
      if (!op(x, y - 1)) quad([[x0, y1, t], [x1, y1, t], [x1, y1, -t], [x0, y1, -t]], U, V);
      if (!op(x, y + 1)) quad([[x0, y0, -t], [x1, y0, -t], [x1, y0, t], [x0, y0, t]], U, V);
    }
    geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    EXTRUDE_CACHE.set(name, geo);
  }
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: iconTexture(name), transparent: true, alphaTest: 0.3 }));
}
class Game {
  constructor() {
    this.settings = Object.assign({ renderDist: 6, fov: 70, sens: 0.5, gamma: 0.5, vol: 0.6, music: 0.35, bob: true, clouds: true, minimap: true, minimapSize: "medium", minimapZoom: 1, minimapRotate: false, minimapMobs: true, coords: true, showFps: false, guiScale: 1, particles: 0, autoJump: false, invertY: false, toggleSneak: false, weatherVol: 1 }, this.loadSettings());
    this.stats = {};
    this.input = { keys: /* @__PURE__ */ new Set(), mouse: [false, false, false], mouseClicked: [false, false, false] };
    this.state = "title";
    this.time = 1e3;
    this.tickAcc = 0;
    this.fps = 0;
    this.frames = 0;
    this.fpsT = 0;
    this.mobs = [];
    this.entities = [];
    this.rules = { keepInventory: false };
    this.showDebug = false;
    this.thirdPerson = false;
    this.skyDarken = 0;
    this.chunksRendered = 0;
    this.audio = new SoundSystem();
    this.ui = new UI(this);
  }
  loadSettings() {
    try {
      return JSON.parse(localStorage.getItem("webcraft.settings") || "{}");
    } catch (e) {
      return {};
    }
  }
  saveSettings() {
    try {
      localStorage.setItem("webcraft.settings", JSON.stringify(this.settings));
    } catch (e) {
    }
  }
  async init() {
    this.ui.loadingEarly("Preparing blocks", 0);
    await loadPackImages((f) => this.ui.loadingEarly("Preparing blocks", Math.round(f * 100)));
    initBlocks();
    for (const f of FEATURES) if (f.blocks) f.blocks();
    for (const f of FEATURES) if (f.items) f.items();
    initRecipes();
    for (const f of FEATURES) if (f.recipes) f.recipes();
    sxInstallRecipes();
    buildTextures();
    for (const f of FEATURES) if (f.textures) f.textures();
    collectBlockTextures();
    for (const d of BLOCKS) if (d.shape !== "cube" && d.opaque) d.opaque = false;
    sxDenseLeaves();
    buildAtlas();
    if (sxFeatures.has("terrain")) ATLAS.sxTiles = [];
    initMesherTables();
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: sxQuality.name !== sxTiers.fast.name, powerPreference: "high-performance", preserveDrawingBuffer: false });
    r.setPixelRatio(sxRatio());
    r.setSize(innerWidth, innerHeight);
    r.autoClear = false;
    this.displayCanvas = r.domElement;
    if (sxJob.compat) {
      const output = document.createElement("canvas"), ctx = output.getContext("2d", { alpha: false });
      if (ctx) {
        output.style.cssText = "width:100vw;height:100vh";
        this.displayCanvas = output;
        this.present = () => {
          const src = r.domElement;
          if (output.width !== src.width || output.height !== src.height) {
            output.width = src.width;
            output.height = src.height;
          }
          ctx.drawImage(src, 0, 0);
        };
      }
    }
    document.getElementById("game").appendChild(this.displayCanvas);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, innerWidth / innerHeight, 0.05, 1200);
    this.camera.rotation.order = "YXZ";
    this.scene.fog = new THREE.Fog(10274047, 60, 100);
    this.uni = { map: { value: ATLAS.texture }, uSkyDarken: { value: 0 }, uFogColor: { value: new THREE.Color(10274047) }, uFogNear: { value: 60 }, uFogFar: { value: 100 }, uGamma: { value: 0.5 }, uAmbient: { value: 0.025 } };
    sxLighting(this);
    const mk = (alphaTest, opacity, opts) => new THREE.ShaderMaterial(Object.assign({ extensions: { derivatives: true }, vertexShader: VERT, fragmentShader: FRAG, uniforms: Object.assign({}, this.uni, { uAlphaTest: { value: alphaTest }, uOpacity: { value: opacity } }) }, opts || {}));
    this.mat = {
      opaque: mk(0, 1),
      cutout: mk(0.5, 1, { side: THREE.DoubleSide }),
      // 液体先画且不写深度；冰/玻璃后画并写深度，保证冰盖在水面之上（跨区块也不会错序）
      liquid: mk(0.01, 1, { defines: { SX_LIQUID: 1 }, transparent: true, depthWrite: false }),
      blend: mk(0.01, 1, { defines: { SX_BLEND: 1 }, transparent: true })
    };
    for (const k in this.mat) for (const u in this.uni) this.mat[k].uniforms[u] = this.uni[u];
    this._flatPos = new THREE.Vector3();
    this.buildSky();
    sxBuildSky(this);
    this.buildWeather();
    this.buildHand();
    const eg = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    this.selBox = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0, transparent: true, opacity: 0.55 }));
    this.selBox.visible = false;
    this.scene.add(this.selBox);
    this.crackGeo = new THREE.BoxGeometry(1.004, 1.004, 1.004);
    this.crack = new THREE.Mesh(this.crackGeo, new THREE.MeshBasicMaterial({ map: ATLAS.texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    this.crack.visible = false;
    this.crack.renderOrder = 2;
    this.scene.add(this.crack);
    this.crackStage = -1;
    this.particles = new Particles(this.scene);
    this.ui.init();
    this.bindInput();
    addEventListener("resize", () => {
      sxResize(this);
      this.renderer.setSize(innerWidth, innerHeight);
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.updateProjectionMatrix();
      this.handCam.aspect = this.camera.aspect;
      this.handCam.updateProjectionMatrix();
    });
    addEventListener("beforeunload", () => {
      if (this.worldMeta && this.state !== "title") this.save();
    });
    this.applySettings();
    await sxEnter(this);
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }
  // ---------------- 天空 ----------------
  buildSky() {
    const sq = (c1, c2, size) => {
      const cv2 = document.createElement("canvas");
      cv2.width = cv2.height = 32;
      const x = cv2.getContext("2d");
      x.fillStyle = c2;
      x.fillRect(0, 0, 32, 32);
      x.fillStyle = c1;
      x.fillRect(4, 4, 24, 24);
      const t = new THREE.CanvasTexture(cv2);
      t.magFilter = THREE.NearestFilter;
      return new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    };
    this.sun = sq("#fffbe0", "rgba(255,230,120,0.4)", 60);
    this.moon = sq("#dfe6f0", "rgba(160,170,200,0.25)", 40);
    this.sun.renderOrder = this.moon.renderOrder = -1;
    this.scene.add(this.sun);
    this.scene.add(this.moon);
    const sp = [], r = mulberry32(42);
    for (let i = 0; i < 1500; i++) {
      const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      sp.push(s * Math.cos(th) * 500, u * 500, s * Math.sin(th) * 500);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 16777215, size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
    this.scene.add(this.stars);
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const cx = cv.getContext("2d"), n = new Noise(7);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const v = n.n2(x / 9, y / 9) + n.n2(x / 4, y / 4) * 0.3;
      if (v > 0.49) {
        cx.fillStyle = "rgba(255,255,255,0.85)";
        cx.fillRect(x, y, 1, 1);
      }
    }
    const ct = new THREE.CanvasTexture(cv);
    ct.magFilter = THREE.NearestFilter;
    ct.minFilter = THREE.NearestFilter;
    ct.wrapS = ct.wrapT = THREE.RepeatWrapping;
    ct.repeat.set(1.7, 1.7);
    this.clouds = new THREE.Mesh(new THREE.PlaneGeometry(1536, 1536), new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, opacity: 0.92 }));
    this.clouds.rotation.x = -Math.PI / 2;
    this.clouds.position.y = 192 + 64;
    this.scene.add(this.clouds);
  }
  isDay() {
    const t = this.time % 24e3;
    return t < 12300 || t > 23700;
  }
  isRaining() {
    return this.weather && this.weather.rain && this.world && this.world.dim === "overworld";
  }
  updateSky() {
    const info = DIM_INFO[this.world.dim] || DIM_INFO.overworld;
    const t = this.time % 24e3 / 24e3, th = t * Math.PI * 2, s = Math.sin(th);
    const day = clamp(s * 2.5 + 0.55, 0, 1);
    const p = this.player, cam = this.camera.position, wl = this.weather.level, tl = this.weather.thunderLevel;
    const rd = Math.min(this.settings.renderDist * 16, Math.max(32, Math.sqrt(Math.max(1, this.chunksRendered) / Math.PI) * 16));
    let fogC, near = rd * (sxStyle === "classic" ? 0.71 : 0.57), far = rd * 0.96, dusk = 0;
    if (info.sky) {
      this.skyDarken = Math.min(12, (1 - day) * 11 + wl * 3 + tl * 2);
      const dayC = new THREE.Color(sxStyle === "classic" ? 12703999 : 12246009), nightC = new THREE.Color(1779785), duskC = new THREE.Color(16756614);
      fogC = nightC.clone().lerp(dayC, day);
      dusk = Math.max(0, 1 - Math.abs(s) * (s > 0 ? 2.45 : 5)) * 0.6 * (1 - wl);
      fogC.lerp(duskC, dusk * (day > 0.1 ? 1 : day * 10));
      const g = (fogC.r + fogC.g + fogC.b) / 3;
      fogC.lerp(new THREE.Color(g, g, g), wl * 0.7).multiplyScalar(1 - wl * 0.3 - tl * 0.3);
      if (wl > 0) {
        near *= 1 - wl * 0.4;
        far *= 1 - wl * 0.25;
      }
    } else {
      this.skyDarken = 0;
      fogC = new THREE.Color(info.fog);
      near = rd * (info.fogNear || 0.5);
      far = rd * (info.fogFar || 1);
    }
    if (this.flash > 0) fogC.lerp(new THREE.Color(16777215), Math.min(1, this.flash) * 0.6);
    const eyeId = this.world.getBlock(Math.floor(cam.x), Math.floor(cam.y), Math.floor(cam.z));
    if (eyeId === B.water) {
      fogC = new THREE.Color(666218).multiplyScalar(0.3 + 0.7 * day);
      near = 1;
      far = 28;
    } else if (eyeId === B.lava) {
      fogC = new THREE.Color(12599296);
      near = 0;
      far = effLv(p, "fire_resistance") ? 8 : 2.5;
    }
    if (effLv(p, "blindness")) {
      fogC = new THREE.Color(0);
      near = 1;
      far = 7;
    }
    const nv = effLv(p, "night_vision");
    this.renderer.setClearColor(fogC);
    this.uni.uFogColor.value.copy(fogC);
    this.uni.uFogNear.value = near;
    this.uni.uFogFar.value = far;
    this.uni.uSkyDarken.value = nv ? 0 : this.skyDarken;
    this.uni.uGamma.value = nv ? 1 : this.settings.gamma;
    this.uni.uAmbient.value = (info.ambient || 0.025) + (nv ? 0.6 : 0) + (this.flash > 0 ? this.flash * 0.3 : 0);
    this.scene.fog.color.copy(fogC);
    this.scene.fog.near = near;
    this.scene.fog.far = far;
    const showSky = info.sky && eyeId !== B.water;
    this.sun.visible = this.moon.visible = showSky;
    this.stars.visible = showSky;
    const dir = new THREE.Vector3(Math.cos(th), Math.sin(th), 0.15).normalize();
    this.sun.position.copy(cam).addScaledVector(dir, 400);
    this.sun.lookAt(cam);
    this.moon.position.copy(cam).addScaledVector(dir, -400);
    this.moon.lookAt(cam);
    this.sun.material.opacity = this.moon.material.opacity = 1 - wl;
    this.stars.position.copy(cam);
    this.stars.rotation.z = th;
    this.stars.material.opacity = Math.max(0, 1 - day * 1.6) * (1 - wl);
    this.clouds.visible = this.settings.clouds && info.sky;
    this.clouds.position.x = cam.x;
    this.clouds.position.z = cam.z;
    const span = 1536 / this.clouds.material.map.repeat.x;
    this.clouds.material.map.offset.set((cam.x + this.time * 0.03) / span + 2 / 3, -cam.z / span);
    const cb = (0.25 + day * 0.75) * (1 - wl * 0.45);
    this.clouds.material.color.setRGB(cb, cb, cb * (1 + dusk * 0.1));
    sxWeatherLight(this, showSky && !effLv(p, "blindness") && eyeId !== B.lava, day, dusk, dir, wl, tl);
    if (info.update) info.update(this);
  }
  // ---------------- 天气：雨、雪、雷暴 ----------------
  buildWeather() {
    this.weather = { rain: false, thunder: false, timer: 12e3 + Math.floor(Math.random() * 6e4), level: 0, thunderLevel: 0, boltT: 10 };
    const R = this.precipR = 10, N = (2 * R + 1) * (2 * R + 1);
    const mk = (texName, fallback) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 12), 3));
      g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(N * 8), 2));
      g.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array(N * 4), 1));
      const idx = new Uint16Array(N * 6);
      for (let i = 0; i < N; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      const src = typeof packCanvas === "function" && PACK_READY && packCanvas(texName) || fallback();
      const t = new THREE.CanvasTexture(src);
      t.magFilter = t.minFilter = THREE.NearestFilter;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      const mat = new THREE.ShaderMaterial({
        uniforms: { map: { value: t }, uBright: { value: 1 } },
        vertexShader: "attribute float aAlpha; varying vec2 vUv; varying float vA; void main(){ vUv = uv; vA = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "uniform sampler2D map; uniform float uBright; varying vec2 vUv; varying float vA; void main(){ vec4 c = texture2D(map, vUv); float a = c.a * vA; if (a < 0.01) discard; gl_FragColor = vec4(c.rgb * uBright, a); }",
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const m = new THREE.Mesh(g, mat);
      m.frustumCulled = false;
      m.renderOrder = 3;
      this.scene.add(m);
      m.userData.tex = texName;
      m.userData.real = !!(typeof packCanvas === "function" && PACK_READY && packCanvas(texName));
      return m;
    };
    const procTex = (snow) => () => {
      const cv = document.createElement("canvas");
      cv.width = 64;
      cv.height = 256;
      const c = cv.getContext("2d"), r = mulberry32(snow ? 77 : 33);
      for (let i = 0; i < (snow ? 160 : 70); i++) {
        const x = Math.floor(r() * 64), y = Math.floor(r() * 256);
        if (snow) {
          c.fillStyle = `rgba(255,255,255,${0.7 + r() * 0.3})`;
          const s = r() < 0.3 ? 2 : 1;
          c.fillRect(x, y, s, s);
        } else {
          c.fillStyle = "rgba(150,170,230,0.75)";
          c.fillRect(x, y, 1, 6 + Math.floor(r() * 10));
        }
      }
      return cv;
    };
    this.rainMesh = mk("weather_rain", procTex(false));
    this.snowMesh = mk("weather_snow", procTex(true));
    this.flash = 0;
    this.bolts = [];
  }
  tickWeather() {
    const W = this.weather;
    if (--W.timer > 0) return;
    if (W.rain) {
      W.rain = false;
      W.thunder = false;
      W.timer = 12e3 + Math.floor(Math.random() * 15e4);
    } else {
      W.rain = true;
      W.thunder = Math.random() < 0.25;
      W.timer = 12e3 + Math.floor(Math.random() * 12e3);
    }
  }
  setWeather(kind, ticks) {
    const W = this.weather;
    W.rain = kind !== "clear";
    W.thunder = kind === "thunder";
    W.timer = ticks || 6e3 + Math.floor(Math.random() * 12e3);
  }
  updateWeather(dt) {
    const W = this.weather, p = this.player, w = this.world, cam = this.camera.position;
    const over = w.dim === "overworld";
    W.level += ((W.rain && over ? 1 : 0) - W.level) * Math.min(1, dt * 0.3);
    W.thunderLevel += ((W.thunder && over ? 1 : 0) - W.thunderLevel) * Math.min(1, dt * 0.3);
    if (W.level < 0.01 && !(W.rain && over)) W.level = 0;
    const exposed = this.updatePrecip(dt, W.level);
    const bio = BIOMES[w.biomeAt(cam.x, cam.z)];
    const cold = bio && bio.snowy, dry = w.biomeAt(cam.x, cam.z) === "desert";
    const wv = this.settings.weatherVol === void 0 ? 1 : this.settings.weatherVol;
    const rainOn = !cold && !dry && W.level > 0.05;
    if (window.VANILLA_SND && window.VANILLA_SND.rain) this.audio.rainTick(dt, rainOn ? W.level * 0.32 * wv : 0, exposed < 8);
    else this.audio.loop("rain", rainOn ? W.level * (exposed > 12 ? 0.5 : 0.15) * wv : 0);
    if (this.flash > 0) this.flash -= dt * 3;
    for (const bl of this.bolts) {
      bl.t -= dt;
      if (bl.t <= 0) {
        this.scene.remove(bl.mesh);
        bl.mesh.geometry.dispose();
      }
    }
    this.bolts = this.bolts.filter((bl) => bl.t > 0);
    if (W.thunderLevel > 0.5) {
      W.boltT -= dt;
      if (W.boltT <= 0) {
        W.boltT = 6 + Math.random() * 20;
        this.lightning(cam.x + (Math.random() - 0.5) * 120, cam.z + (Math.random() - 0.5) * 120);
      }
    }
  }
  // 按原版 LevelRenderer.renderSnowAndRain 生成降水面片；返回玩家附近露天下雨的列数（用于雨声）
  updatePrecip(dt, level) {
    const w = this.world, cam = this.camera.position, R = this.precipR;
    this.precipTicks = (this.precipTicks || 0) + dt * 20;
    const ticks = this.precipTicks, tk = Math.floor(ticks), part2 = ticks - tk;
    const cx = Math.floor(cam.x), cy = Math.floor(cam.y), cz = Math.floor(cam.z);
    const meshes = [this.rainMesh, this.snowMesh], n = [0, 0];
    let exposed = 0;
    if (level > 0) for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const d2 = dx * dx + dz * dz;
      if (d2 > R * R) continue;
      const x = cx + dx, z = cz + dz;
      if (!w.isLoaded(x, z)) continue;
      const bn = w.biomeAt(x, z), bio = BIOMES[bn];
      if (bn === "desert" || bio && bio.dry) continue;
      const kind = bio && bio.snowy ? 1 : 0;
      const top = this.rainTop(w, x, z);
      const y0 = Math.max(cy - R, top), y1 = Math.max(cy + R, top);
      if (y0 === y1) continue;
      if (!kind && Math.abs(dx) < 6 && Math.abs(dz) < 6 && top <= cy + 2) exposed++;
      const seed = x * x * 3121 + x * 45238971 ^ z * z * 418711 + z * 13761 | 0;
      const r = mulberry32(seed);
      const gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
      let u0 = 0, vOff;
      if (!kind) vOff = -((tk + x * x * 3121 + x * 45238971 + z * z * 418711 + z * 13761 & 31) + part2) / 32 * (3 + r());
      else {
        vOff = -((tk & 511) + part2) / 512;
        u0 = r() + ticks * 0.01 * gauss();
        vOff += r() + ticks * gauss() * 1e-3;
      }
      const len = Math.hypot(dx, dz);
      let sx = len ? -dz / len : 1, sz = len ? dx / len : 0;
      sx *= 0.5;
      sz *= 0.5;
      const a = ((1 - d2 / (R * R)) * 0.5 + 0.5) * level * (kind ? 1 : 0.85);
      const m = meshes[kind], i = n[kind]++;
      const P = m.geometry.attributes.position.array, U = m.geometry.attributes.uv.array, A = m.geometry.attributes.aAlpha.array;
      const px2 = x + 0.5, pz = z + 0.5;
      P.set([px2 - sx, y1, pz - sz, px2 + sx, y1, pz + sz, px2 + sx, y0, pz + sz, px2 - sx, y0, pz - sz], i * 12);
      const vt = -(y0 * 0.25 + vOff), vb = -(y1 * 0.25 + vOff);
      U.set([u0, vt, u0 + 1, vt, u0 + 1, vb, u0, vb], i * 8);
      A.set([a, a, a, a], i * 4);
    }
    if (PACK_READY) {
      for (const m of meshes) if (!m.userData.real) {
        m.userData.real = true;
        const src = packCanvas(m.userData.tex);
        if (src) {
          const t = new THREE.CanvasTexture(src);
          t.magFilter = t.minFilter = THREE.NearestFilter;
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          m.material.uniforms.map.value = t;
        }
      }
    }
    meshes.forEach((m, k) => {
      const g = m.geometry;
      g.setDrawRange(0, n[k] * 6);
      m.visible = n[k] > 0;
      g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = g.attributes.aAlpha.needsUpdate = true;
    });
    const b = Math.max(0.25, this.player.lightAt());
    this.rainMesh.material.uniforms.uBright.value = b;
    this.snowMesh.material.uniforms.uBright.value = Math.min(1, b * 1.1 + 0.1);
    if (n[0] && PARTICLE_LEVEL < 2 && Math.random() < dt * 40 * level) {
      const dx = Math.floor(Math.random() * 21) - 10, dz = Math.floor(Math.random() * 21) - 10, x = cx + dx, z = cz + dz;
      const bio = BIOMES[w.biomeAt(x, z)];
      if (!(bio && bio.snowy) && w.isLoaded(x, z)) {
        const top = this.rainTop(w, x, z);
        if (Math.abs(top - cam.y) < 12) this.particles.add(x + Math.random(), top + 0.05, z + Math.random(), 0, 0.6, 0, [120, 150, 220], 0.25, 3);
      }
    }
    return exposed;
  }
  // 降水高度：该列最上面一个会挡雨的方块（有碰撞的方块、液体、树叶）的顶面；台阶/楼梯屋顶也能挡雨
  rainTop(w, x, z) {
    const c = w.getChunk(x >> 4, z >> 4);
    if (!c) return CH;
    let cache = c.rainTop;
    if (!cache || c.rainMeshes !== c.meshes) {
      cache = c.rainTop = new Int16Array(256);
      c.rainMeshes = c.meshes;
      for (let lz = 0; lz < 16; lz++) for (let lx = 0; lx < 16; lx++) {
        let y = CH - 1;
        for (; y >= 0; y--) {
          const id = c.blocks[idx3(lx, y, lz)];
          if (!id) continue;
          const d = BLOCKS[id];
          if (d.solid || d.shape === "liquid" || d.leaves || d.shape === "slab" || d.shape === "stairs") break;
        }
        cache[lz * 16 + lx] = y + 1;
      }
    }
    return cache[(z & 15) * 16 + (x & 15)];
  }
  lightning(x, z) {
    x = Math.floor(x);
    z = Math.floor(z);
    if (!this.world.isLoaded(x, z)) return;
    const y = this.surfaceAt(x, z);
    if (y < 0) return;
    const pts = [];
    let cx = x + 0.5, cz = z + 0.5;
    for (let yy = CH + 10; yy > y; yy -= 4) {
      const nx = cx + (Math.random() - 0.5) * 3, nz = cz + (Math.random() - 0.5) * 3;
      pts.push(cx, yy, cz, nx, yy - 4, nz);
      cx = nx;
      cz = nz;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 15265535, fog: false }));
    this.scene.add(mesh);
    this.bolts.push({ mesh, t: 0.35 });
    this.flash = 1;
    const pos = new THREE.Vector3(x, y, z), d = pos.distanceTo(this.player.pos);
    setTimeout(() => this.audio.sfx("thunder", null, Math.max(0.2, 1 - d / 200) * (this.settings.weatherVol === void 0 ? 1 : this.settings.weatherVol)), Math.min(3e3, d * 10));
    for (const e of [this.player, ...this.mobs]) if (!e.dead && e.pos.distanceTo(pos) < 3) {
      e.hurtTime = 0;
      e.hurt(5, "lightning");
      e.fire = 8;
    }
    for (const f of FEATURES) if (f.lightning) f.lightning(this, x, y, z);
  }
  // ---------------- 手持物品（第一人称） ----------------
  buildHand() {
    this.handScene = new THREE.Scene();
    this.handCam = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.01, 10);
    this.handGroup = new THREE.Group();
    this.handScene.add(this.handGroup);
    this.handHeld = void 0;
  }
  updateHand(dt) {
    const p = this.player, st = p.held(), id = st ? st.id : null;
    if (id !== this.handHeld) {
      this.handHeld = id;
      if (this.handPrev !== void 0) this.equip = 1;
      this.handPrev = id;
      while (this.handGroup.children.length) this.handGroup.remove(this.handGroup.children[0]);
      let m, disp = null;
      const it = id && ITEMS[id];
      if (!it) {
        m = typeof mcFirstPersonArm === "function" ? mcFirstPersonArm() : null;
        if (!m) {
          m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.5), new THREE.MeshBasicMaterial({ map: skinTex("steve_arm", [200, 150, 120]) }));
          m.position.set(0.55, -0.52, -1);
          m.rotation.set(0.3, -0.3, 0.1);
        }
        this.handBare = true;
      } else {
        this.handBare = false;
        const def = it.block !== void 0 ? BLOCKS[it.block] : null;
        if (def && def.shape !== "cross" && def.shape !== "torch") {
          m = makeBlockMesh(it.block, 1);
          disp = HAND_DISPLAY.block;
        } else {
          m = extrudedItemMesh(id);
          disp = HAND_HANDHELD.test(id) ? id === "fishing_rod" || /_on_a_stick$/.test(id) ? HAND_DISPLAY.rod : HAND_DISPLAY.handheld : HAND_DISPLAY.generated;
        }
      }
      if (disp) {
        const g = new THREE.Group();
        g.position.set(disp[1][0] / 16, disp[1][1] / 16, disp[1][2] / 16);
        g.rotation.set(disp[0][0] * Math.PI / 180, -disp[0][1] * Math.PI / 180, disp[0][2] * Math.PI / 180, "XYZ");
        g.scale.setScalar(disp[2]);
        g.add(m);
        this.handGroup.add(g);
      } else this.handGroup.add(m);
      this.handMesh = m;
    }
    const b = p.lightAt();
    this.handMesh.material.color.setRGB(b, b, b);
    this.equip = Math.max(0, (this.equip || 0) - dt * 6);
    const bob = this.settings.bob ? p.bob : 0;
    const bx = Math.sin(bob) * 0.03, by = -Math.abs(Math.cos(bob)) * 0.03;
    const eat = p.eatT > 0 ? Math.sin(p.eatT * 20) * 0.03 + 0.05 : 0;
    const swing = p.swing > 0 ? 1 - p.swing : 0;
    if (this.handBare) {
      const a = Math.sin(swing * Math.PI);
      this.handGroup.matrixAutoUpdate = true;
      this.handGroup.position.set(bx - a * 0.25, by + a * 0.15, -a * 0.15);
      this.handGroup.rotation.set(-a * 0.6, a * 0.3, -a * 0.2);
      return;
    }
    const sq = Math.sqrt(swing), PI = Math.PI, D = PI / 180;
    const M = this.handMat || (this.handMat = new THREE.Matrix4()), T = this.handTmp || (this.handTmp = new THREE.Matrix4());
    M.makeTranslation(bx - 0.4 * Math.sin(sq * PI), by + 0.2 * Math.sin(sq * 2 * PI) - eat, -0.2 * Math.sin(swing * PI) + (p.bowT > 0 ? Math.min(p.bowT, 1) * 0.15 : 0));
    M.multiply(T.makeTranslation(0.555, -0.51 - this.equip * 0.6, -0.81));
    const f = Math.sin(swing * swing * PI), f1 = Math.sin(sq * PI);
    M.multiply(T.makeRotationY((45 + f * -20) * D));
    M.multiply(T.makeRotationZ(f1 * -20 * D));
    M.multiply(T.makeRotationX(f1 * -80 * D));
    M.multiply(T.makeRotationY(-45 * D));
    this.handGroup.matrixAutoUpdate = false;
    this.handGroup.matrix.copy(M);
    this.handGroup.matrixWorldNeedsUpdate = true;
  }
  // ---------------- 输入 ----------------
  lockPointer() {
    if (sxTouch || tvInput || usingPad || !sxPlaying) return;
    const c = this.displayCanvas;
    if (document.pointerLockElement !== c && c.requestPointerLock) {
      try {
        const r = c.requestPointerLock();
        if (r && r.catch) r.catch(() => {
        });
      } catch (e) {
      }
    }
  }
  bindInput() {
    const c = this.displayCanvas, inp = this.input;
    c.addEventListener("mousedown", (e) => {
      this.audio.init();
      if (this.state === "playing" && document.pointerLockElement !== c) {
        this.lockPointer();
        return;
      }
      if (this.state !== "playing") return;
      inp.mouse[e.button] = true;
      inp.mouseClicked[e.button] = true;
      if (e.button === 1) this.pickBlock();
    });
    addEventListener("mouseup", (e) => {
      inp.mouse[e.button] = false;
    });
    c.addEventListener("contextmenu", (e) => e.preventDefault());
    addEventListener("mousemove", (e) => {
      if (this.state !== "playing" || document.pointerLockElement !== c || !this.player) return;
      const s = this.settings.sens * 35e-4 * sxZoomFactor(this);
      this.player.yaw -= e.movementX * s;
      this.player.pitch = clamp(this.player.pitch - e.movementY * s * (this.settings.invertY ? -1 : 1), -Math.PI / 2 + 1e-3, Math.PI / 2 - 1e-3);
    });
    addEventListener("wheel", (e) => {
      if (this.state !== "playing" || !this.player) return;
      this.player.sel = (this.player.sel + (e.deltaY > 0 ? 1 : 8)) % 9;
    }, { passive: true });
    document.addEventListener("pointerlockchange", () => {
      if (document.pointerLockElement !== c && this.state === "playing") this.pause();
      if (document.pointerLockElement !== c) {
        inp.keys.clear();
        inp.mouse.fill(false);
      }
    });
    addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
      const k = e.code, p = this.player;
      if (["F1", "F2", "F3", "F5", "Tab", "Space"].includes(k) || e.ctrlKey && k === "KeyW") e.preventDefault();
      if (this.state === "playing") {
        if (!e.repeat) inp.keys.add(k);
        if (/^Digit[1-9]$/.test(k)) p.sel = +k.slice(5) - 1;
        else if (k === "ArrowLeft" || k === "ArrowRight") {
          p.sel = (p.sel + (k === "ArrowRight" ? 1 : 8)) % 9;
          e.preventDefault();
        } else if (k === "KeyE") this.ui.openScreen("inventory");
        else if (k === "Escape") sxPause();
        else if (k === "KeyT") {
          e.preventDefault();
          this.ui.openChat("");
        } else if (k === "Slash") {
          e.preventDefault();
          this.ui.openChat("/");
        } else if (k === "KeyQ") this.dropHeld(e.ctrlKey);
        else if (k === "F3") this.showDebug = !this.showDebug;
        else if (k === "F2") this.screenshot = true;
        else if (k === "F5") this.thirdPerson = !this.thirdPerson;
        else if (k === "KeyM" && !e.repeat) openBigMap(this);
        else if (k === "ShiftLeft" && !e.repeat && this.settings.toggleSneak) p.sneakToggled = !p.sneakToggled;
        else if (k === "KeyW" && !e.repeat) {
          const now = performance.now();
          if (now - p.lastW < 280) p.sprinting = true;
          p.lastW = now;
        } else if (k === "Space" && !e.repeat && p.mode === "creative") {
          const now = performance.now();
          if (now - p.lastSpace < 300) {
            p.flying = !p.flying;
            p.vel.y = 0;
          }
          p.lastSpace = now;
        }
      } else if (this.state === "screen") {
        if (k === "KeyE" || k === "Escape") this.ui.closeScreen();
      } else if (this.state === "paused") {
        if (k === "Escape") this.resume();
      } else if (this.state === "map") {
        if (k === "KeyM" || k === "Escape") closeBigMap(this);
      }
    });
    addEventListener("keyup", (e) => {
      inp.keys.delete(e.code);
    });
    addEventListener("blur", () => {
      inp.keys.clear();
      inp.mouse.fill(false);
    });
  }
  pickBlock() {
    const tg = this.player.target();
    if (!tg.block) return;
    const name = BLOCKS[tg.block.id].name, p = this.player;
    if (!ITEMS[name]) return;
    const inv = p.inventory.slots;
    for (let i = 0; i < 9; i++) if (inv[i] && inv[i].id === name) {
      p.sel = i;
      return;
    }
    if (p.mode === "creative") {
      inv[p.sel] = { id: name, n: 64 };
      this.ui.refresh();
    }
  }
  dropHeld(all) {
    const p = this.player, st = p.held();
    if (!st) return;
    const n = all ? st.n : 1;
    const e = p.eye(), d = p.lookDir();
    const ent = this.dropItem(e.x + d.x * 0.3, e.y - 0.3, e.z + d.z * 0.3, st.id, n, st.dmg, st.ench);
    ent.vel.set(d.x * 6, d.y * 6 + 2, d.z * 6);
    ent.pickup = 1.5;
    st.n -= n;
    if (st.n <= 0) p.inventory.slots[p.sel] = null;
    this.ui.refresh();
  }
  reportError(key, err) {
    this.errSeen = this.errSeen || /* @__PURE__ */ new Set();
    if (this.errSeen.has(key)) return;
    this.errSeen.add(key);
    console.error("[WebCraft] " + key + " 更新出错，已跳过：", err);
  }
  pause() {
    if (this.state !== "playing") return;
    this.state = "paused";
    this.ui.showPause();
    this.save();
  }
  resume() {
    this.ui.menu("");
    this.state = "playing";
    this.lockPointer();
  }
  applySettings() {
    const s = this.settings;
    this.camera.fov = s.fov;
    this.camera.updateProjectionMatrix();
    this.audio.setVolume(s.vol);
    this.audio.weatherVol = s.weatherVol === void 0 ? 1 : s.weatherVol;
    document.documentElement.style.setProperty("--gui", s.guiScale || 1);
    PARTICLE_LEVEL = s.particles || 0;
    this.saveSettings();
  }
  // ---------------- 世界生命周期 ----------------
  disposeWorld() {
    if (!this.world) return;
    for (const w of Object.values(this.dims || {})) for (const c of w.chunks.values()) this.disposeChunkMesh(c);
    for (const m of this.mobs) m.dispose();
    for (const e of this.entities) e.dispose();
    this.mobs = [];
    this.entities = [];
    this.world = null;
    this.player = null;
    this.dims = {};
    if (this.playerModel) {
      this.scene.remove(this.playerModel.root);
      this.playerModel = null;
    }
  }
  attachHooks(w) {
    w.hooks.fallingBlock = (x, y, z, id) => this.entities.push(new FallingBlock(this, x, y, z, id));
    w.hooks.dropItem = (x, y, z, n, c) => this.dropItem(x, y, z, n, c);
    w.hooks.sound = (n, x, y, z) => this.audio.play(n, new THREE.Vector3(x, y, z));
    w.hooks.removed = (x, y, z, t) => {
      if (t.items) {
        for (const s of t.items) if (s) this.dropItem(x + 0.5, y + 0.5, z + 0.5, s.id, s.n, s.dmg, s.ench);
      }
    };
  }
  // savedDims: {dim: Map(key -> {b,m})}；tilesDims: {dim: Map}
  setupWorld(seed, savedDims, tilesDims) {
    this.disposeWorld();
    this.seed = seed;
    this.savedDims = savedDims || {};
    this.tilesDims = tilesDims || {};
    this.dims = {};
    this.world = this.getDim("overworld");
  }
  getDim(dim) {
    if (!this.dims[dim]) {
      const w = new World(this.seed, this.savedDims[dim] || (this.savedDims[dim] = /* @__PURE__ */ new Map()), this.tilesDims[dim] || (this.tilesDims[dim] = /* @__PURE__ */ new Map()), dim);
      this.attachHooks(w);
      this.dims[dim] = w;
    }
    return this.dims[dim];
  }
  // 区块存档键：主世界保持旧格式 "cx,cz"，其他维度加前缀 "nether:cx,cz"
  dimKey(dim, k) {
    return dim === "overworld" ? k : dim + ":" + k;
  }
  // 把一个维度里修改过的区块写入内存存档与 IndexedDB；unload=true 时同时卸载全部区块
  flushDim(w, unload) {
    var _a;
    const list = [];
    for (const c of w.chunks.values()) {
      if (c.modified) {
        const k = ckey(c.cx, c.cz), b = c.blocks.slice(), m = c.meta.slice();
        const bi = c.biome.slice();
        w.saved.set(k, { b, m, bi });
        list.push({ k: this.dimKey(w.dim, k), b, m, bi });
      }
      if (unload) this.disposeChunkMesh(c);
    }
    if (unload) {
      w.chunks.clear();
      (_a = w.sxRecent) == null ? void 0 : _a.fill(null);
      w._last = null;
      w.scheduled.clear();
    }
    if (this.worldMeta && list.length) return SaveDB.putChunks(this.worldMeta.id, list);
  }
  // 切换维度（传送门）
  changeDimension(dim, x, y, z) {
    const p = this.player;
    if (this.world.dim !== dim) {
      this.flushDim(this.world, true);
      for (const m of this.mobs) m.dispose();
      for (const e of this.entities) e.dispose();
      this.mobs = [];
      this.entities = [];
      this.world = this.getDim(dim);
      p.world = this.world;
      this.ui.chat("进入了" + (DIM_INFO[dim] ? DIM_INFO[dim].zh : dim));
    }
    p.pos.set(x, y, z);
    p.vel.set(0, 0, 0);
    p.fallDist = 0;
    this.audio.play("portal");
    this.ui.refresh();
  }
  startTitle() {
    this.state = "title";
    this.setupWorld(20260915);
    this.titleAngle = 0;
    const sp = this.findSpawn("dappled_forest");
    this.titlePos = new THREE.Vector3(sp[0], sp[1] + 24, sp[2]);
    this.player = new Player(this, sp[0], sp[1] + 24, sp[2]);
    this.player.mode = "spectator";
    this.time = 1500;
    this.worldMeta = null;
    document.getElementById("hud").style.display = "none";
    this.ui.showTitle();
  }
  findSpawn(biome) {
    const w = this.world;
    let x = 0, z = 0;
    if (biome) {
      const r = this.locateBiome(biome, 0, 0);
      if (r) {
        x = r[0];
        z = r[1];
      }
    }
    for (let i = 0; i < 400; i++) {
      const info = w.columnInfo(x, z);
      if (info.h >= SEA && info.h < SEA + 50 && !info.biome.includes("ocean") && (!biome || info.biome === biome || info.vbiome === biome || i > 200)) return [x + 0.5, info.h + 1, z + 0.5];
      const a = i * 2.4, r = 8 + i * 6;
      x = Math.round(Math.cos(a) * r) + (biome ? x : 0);
      z = Math.round(Math.sin(a) * r) + (biome ? z : 0);
    }
    return [0.5, SEA + 17, 0.5];
  }
  locateBiome(target, ox, oz) {
    const w = this.world;
    if (ox === void 0) {
      ox = Math.floor(this.player.pos.x);
      oz = Math.floor(this.player.pos.z);
    }
    if (w.dim === "overworld" && typeof VWG !== "undefined" && VWG.ok && vwgInit(w.seed)) return vwgLocate(target, ox, oz);
    for (let r = 0; r <= 4e3; r += 32) {
      const n = Math.max(1, Math.floor(2 * Math.PI * r / 32));
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, x = Math.round(ox + Math.cos(a) * r), z = Math.round(oz + Math.sin(a) * r);
        if (w.columnInfo(x, z).biome === target) return [x, z, Math.round(r)];
      }
    }
    return null;
  }
  async createWorld(name, seed, mode, biome, opts) {
    const id = sxJob.id;
    this.ui.loading("Building terrain", 5);
    await new Promise((r) => setTimeout(r, 30));
    this.setupWorld(seed);
    this.world.sxOakVersion = 1;
    const valley = sxMeadow();
    const sp = valley ? [valley.x + 0.5, this.world.columnInfo(valley.x, valley.z).h + 1, valley.z + 0.5] : this.findSpawn(biome || null);
    const meta = { id, ver: WORLD_VER, name, seed, sxOakVersion: 1, time: 1e3, rules: { keepInventory: false, difficulty: opts && opts.difficulty || "normal", cheats: !opts || opts.cheats !== false }, lastPlayed: Date.now(), tiles: [], player: null, stats: {} };
    this.stats = meta.stats;
    this.player = new Player(this, sp[0], sp[1] + 1, sp[2]);
    this.player.spawn = [sp[0], sp[1] + 1, sp[2]];
    this.player.mode = mode;
    this.time = 1e3;
    this.rules = meta.rules;
    this.worldMeta = meta;
    await this.enterWorld(true);
  }
  async loadWorld(id) {
    this.ui.loading("Opening world", 5);
    const meta = await SaveDB.getWorld(id);
    if (!meta) {
      this.ui.showWorlds();
      return;
    }
    const saved = await SaveDB.getChunks(id);
    const savedDims = { overworld: /* @__PURE__ */ new Map() };
    for (const [k, v] of saved) {
      const i = k.indexOf(":");
      if (i < 0) savedDims.overworld.set(k, v);
      else {
        const d = k.slice(0, i);
        (savedDims[d] || (savedDims[d] = /* @__PURE__ */ new Map())).set(k.slice(i + 1), v);
      }
    }
    const tilesDims = { overworld: new Map(meta.tiles || []) };
    for (const d in meta.dimTiles || {}) tilesDims[d] = new Map(meta.dimTiles[d]);
    this.setupWorld(meta.seed, savedDims, tilesDims);
    this.world.sxOakVersion = meta.sxOakVersion || 0;
    const p = meta.player;
    if (p.dim && p.dim !== "overworld") this.world = this.getDim(p.dim);
    this.player = new Player(this, p.pos[0], p.pos[1], p.pos[2]);
    Object.assign(this.player, { yaw: p.yaw, pitch: p.pitch, mode: p.mode, health: p.health, food: p.food, sat: p.sat, xp: p.xp, level: p.level, sel: p.sel || 0, spawn: p.spawn, flying: !!p.flying, absorb: p.absorb || 0 });
    this.player.inventory.slots = p.inv.map((s) => s ? Object.assign({}, s) : null);
    if (p.armor) this.player.armor = p.armor.map((s) => s ? Object.assign({}, s) : null);
    if (p.effects) this.player.effects = p.effects;
    if (p.spawnDim) this.player.spawnDim = p.spawnDim;
    this.time = meta.time;
    this.rules = meta.rules || { keepInventory: false };
    if (!this.rules.difficulty) this.rules.difficulty = "normal";
    this.stats = meta.stats || {};
    if (meta.weather) Object.assign(this.weather, meta.weather);
    this.worldMeta = meta;
    for (const f of FEATURES) if (f.load) f.load(this, (meta.feat || {})[f.name]);
    await this.enterWorld(false);
  }
  async enterWorld(fresh) {
    const p = this.player;
    this.state = "loading";
    const cx = Math.floor(p.pos.x) >> 4, cz = Math.floor(p.pos.z) >> 4;
    const R = sxSmall ? 1 : 2, list = [];
    for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) list.push([cx + dx, cz + dz]);
    for (let tries = 0; tries < 2e3; tries++) {
      let done = 0;
      if (typeof vwgTick === "function" && this.world.dim === "overworld") vwgTick(cx, cz, R + 4);
      for (const [x, z] of list) if (this.world.getChunk(x, z) || this.world.generateChunk(x, z)) done++;
      this.ui.loading(fresh ? "Building terrain" : "Opening world", 10 + done / list.length * 85);
      if (done === list.length) break;
      await new Promise((r) => setTimeout(r, 30));
    }
    if (fresh) {
      const ground = /* @__PURE__ */ new Set([B.grass_block, B.snowy_grass, B.sand, B.dirt, B.stone, B.moss_block, B.gravel, B.snow_block, B.red_sand]);
      const bx = Math.floor(p.pos.x), bz = Math.floor(p.pos.z);
      let best = null;
      for (let r = 0; r <= 24 && !best; r++) for (let dx = -r; dx <= r && !best; dx++) for (let dz = -r; dz <= r; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = bx + dx, z = bz + dz;
        let y = CH - 2;
        while (y > 1 && this.world.getBlock(x, y, z) === 0) y--;
        if (ground.has(this.world.getBlock(x, y, z)) && !this.world.getBlock(x, y + 1, z) && !this.world.getBlock(x, y + 2, z)) {
          best = [x + 0.5, y + 1, z + 0.5];
          break;
        }
      }
      if (!best) {
        let y = CH - 2;
        while (y > 1 && !BLOCKS[this.world.getBlock(bx, y, bz)].solid) y--;
        best = [bx + 0.5, y + 1, bz + 0.5];
      }
      p.pos.set(best[0], best[1], best[2]);
      p.spawn = best.slice();
      if (p.mode === "survival") {
      }
      sxOpenView(this, p);
      if (p.mode === "creative") sxFill(p);
      this.save();
    }
    document.getElementById("hud").style.display = "";
    this.ui.menu("");
    this.state = "playing";
    this.ui.refresh();
    this.lockPointer();
  }
  playerJSON() {
    const p = this.player;
    return { pos: [p.pos.x, p.pos.y, p.pos.z], yaw: p.yaw, pitch: p.pitch, mode: p.mode, health: p.health, food: p.food, sat: p.sat, xp: p.xp, level: p.level, inv: p.inventory.slots, sel: p.sel, spawn: p.spawn, flying: p.flying, armor: p.armor, effects: p.effects, absorb: p.absorb, dim: this.world.dim, spawnDim: p.spawnDim };
  }
  save() {
    const next = () => this.doSave();
    return this.queuedSave = (this.queuedSave || Promise.resolve()).then(next, next);
  }
  async doSave() {
    if (!this.worldMeta || !this.world) return;
    const dimTiles = {};
    for (const d in this.tilesDims) if (d !== "overworld") dimTiles[d] = [...this.tilesDims[d].entries()];
    const feat = {};
    for (const f of FEATURES) if (f.save) feat[f.name] = f.save(this);
    const W = this.weather;
    const meta = Object.assign(this.worldMeta, { stats: this.stats, time: this.time, rules: this.rules, lastPlayed: Date.now(), tiles: [...this.tilesDims.overworld.entries()], dimTiles, player: this.playerJSON(), feat, weather: { rain: W.rain, thunder: W.thunder, timer: W.timer } });
    SaveDB.nextMeta = meta;
    for (const w of Object.values(this.dims)) await this.flushDim(w, false);
    await SaveDB.commit();
  }
  async quitToTitle() {
    this.ui.loading("Saving world", 50);
    if (this.ui.screen) this.ui.closeScreen();
    await this.save();
    document.exitPointerLock && document.exitPointerLock();
    sxLeave();
  }
  setMode(m) {
    const p = this.player;
    p.mode = m;
    if (m === "survival") {
      p.flying = false;
    }
    if (m === "spectator") p.flying = true;
    this.ui.barKey = null;
    this.ui.refresh();
  }
  // ---------------- 区块调度 ----------------
  disposeChunkMesh(c) {
    if (!c.meshes) return;
    for (const m of c.meshes) if (m) {
      this.scene.remove(m);
      m.geometry.dispose();
    }
    c.meshes = null;
    c.dirty = true;
  }
  updateChunks(budgetMs) {
    var _a;
    const w = this.world, p = this.player, rd = this.state === "title" ? 4 : this.settings.renderDist;
    const pcx = Math.floor(p.pos.x) >> 4, pcz = Math.floor(p.pos.z) >> 4;
    const t0 = performance.now();
    const need = [];
    for (let dx = -rd - 1; dx <= rd + 1; dx++) for (let dz = -rd - 1; dz <= rd + 1; dz++) {
      if (dx * dx + dz * dz > (rd + 1.5) * (rd + 1.5)) continue;
      if (!w.getChunk(pcx + dx, pcz + dz)) need.push([pcx + dx, pcz + dz, dx * dx + dz * dz]);
    }
    need.sort((a, b) => a[2] - b[2]);
    if (w.dim === "overworld" && typeof vwgTick === "function" && VWG.ok) vwgTick(pcx, pcz, rd + 4);
    for (const [cx, cz] of need) {
      w.generateChunk(cx, cz);
      if (performance.now() - t0 > budgetMs * 0.6) break;
    }
    const dirty = [];
    for (const c of w.chunks.values()) {
      const dx = c.cx - pcx, dz = c.cz - pcz;
      if (dx * dx + dz * dz > (rd + 0.5) * (rd + 0.5)) {
        if (c.meshes) this.disposeChunkMesh(c);
        continue;
      }
      if (c.dirty) dirty.push([c, dx * dx + dz * dz]);
    }
    dirty.sort((a, b) => (a[0].meshes ? 1 : 0) - (b[0].meshes ? 1 : 0) || a[1] - b[1]);
    for (const [c] of dirty) {
      if (performance.now() - t0 > budgetMs && c.meshes) break;
      if (!neighborsReady(w, c.cx, c.cz)) continue;
      const bufs = buildChunkMesh(w, c);
      this.disposeChunkMesh(c);
      c.meshes = [];
      for (const k of ["opaque", "cutout", "liquid", "blend"]) {
        const g = bufs[k].geometry();
        if (!g) continue;
        const m = new THREE.Mesh(g, this.mat[k]);
        m.position.set(c.cx * 16 + 8, 0, c.cz * 16 + 8);
        if (k === "liquid") m.renderOrder = 1;
        else if (k === "blend") m.renderOrder = 2;
        m.matrixAutoUpdate = false;
        m.updateMatrix();
        if (k === "opaque" || k === "cutout") {
          m.layers.enable(4);
          if (!this.lightPos || m.position.distanceToSquared(this._flatPos.set(this.player.pos.x, 0, this.player.pos.z)) < 2304) this.needsLight = true;
        }
        this.scene.add(m);
        c.meshes.push(m);
      }
      c.dirty = false;
      if (performance.now() - t0 > budgetMs * 1.5) break;
    }
    const unload = [];
    for (const c of w.chunks.values()) {
      const dx = c.cx - pcx, dz = c.cz - pcz;
      if (dx * dx + dz * dz > (rd + 2.25) * (rd + 2.25)) unload.push(c);
    }
    if (unload.length) {
      const list = [];
      for (const c of unload) {
        this.disposeChunkMesh(c);
        if (c.modified) {
          const k = ckey(c.cx, c.cz), b = c.blocks, m = c.meta;
          const bi = c.biome.slice();
          w.saved.set(k, { b, m, bi });
          list.push({ k: this.dimKey(w.dim, k), b, m, bi });
        }
        w.chunks.delete(ckey(c.cx, c.cz));
        if (w.sxRecent) w.sxRecent[(c.cx & 31) << 5 | c.cz & 31] = null;
      }
      w._last = null;
      if (this.worldMeta && list.length) SaveDB.putChunks(this.worldMeta.id, list);
      for (const m of this.mobs) if (!w.isLoaded(Math.floor(m.pos.x), Math.floor(m.pos.z))) {
        m.dead = true;
      }
    }
    let n = 0;
    for (const c of w.chunks.values()) if (c.meshes) n++;
    this.hasLake = false;
    for (const c of w.chunks.values()) if (((_a = c.meshes) == null ? void 0 : _a.some((mesh) => mesh.material === this.mat.liquid)) && Math.abs(c.cx - pcx) < 5 && Math.abs(c.cz - pcz) < 5) {
      this.hasLake = true;
      break;
    }
    this.chunksRendered = n;
    this._stillBuilding = need.length || dirty.length;
  }
  // ---------------- 游戏刻（20 TPS） ----------------
  tick() {
    const w = this.world, p = this.player;
    this.time++;
    w.tick++;
    w.runScheduled();
    w.randomTicks(p.pos.x, p.pos.z, Math.min(4, this.settings.renderDist));
    this.tickWeather();
    this.tickFurnaces();
    if (w.tick % 20 === 0 && this.player.alive) this.spawnTick();
    for (const f of FEATURES) if (f.tick) f.tick(this);
  }
  tickFurnaces() {
    const w = this.world;
    for (const [k, t] of w.tiles) {
      if (t.type !== "furnace") continue;
      const [x, y, z] = k.split(",").map(Number);
      if (!w.isLoaded(x, z)) continue;
      const [inp, fuel, out] = t.items;
      const res = inp ? SMELT[inp.id] : null;
      const can = res && (!out || out.id === res && out.n < ITEMS[res].stack);
      const wasLit = t.burn > 0;
      if (t.burn > 0) t.burn--;
      if (t.burn <= 0 && can && fuel && fuelValue(fuel.id)) {
        t.burn = t.burnMax = fuelValue(fuel.id);
        if (fuel.id === "lava_bucket") t.items[1] = { id: "bucket", n: 1 };
        else if (--fuel.n <= 0) t.items[1] = null;
        t._dirtyUI = true;
      }
      if (t.burn > 0 && can) {
        t.cook++;
        if (t.cook >= 200) {
          t.cook = 0;
          if (--inp.n <= 0) t.items[0] = null;
          if (t.items[2]) t.items[2].n++;
          else t.items[2] = { id: res, n: 1 };
          t.xp = (t.xp || 0) + 0.35;
          t._dirtyUI = true;
        }
      } else t.cook = Math.max(0, t.cook - 2);
      const lit = t.burn > 0, id = w.getBlock(x, y, z);
      if (lit !== wasLit || lit && id === B.furnace || !lit && id === B.lit_furnace) {
        if (id === B.furnace || id === B.lit_furnace) w.setBlock(x, y, z, lit ? B.lit_furnace : B.furnace, w.getMeta(x, y, z), { keepTile: true, noUpdate: true });
      }
    }
  }
  spawnTick() {
    const w = this.world, p = this.player;
    const hostile = this.mobs.filter((m) => m.def.hostile).length, passive = this.mobs.length - hostile;
    for (const m of this.mobs) {
      const d = m.pos.distanceTo(p.pos);
      if (m.def.hostile && !m.def.noDespawn && (this.rules.difficulty === "peaceful" || d > 96 || d > 40 && Math.random() < 0.02)) {
        m.dead = true;
        m.silent = true;
      }
    }
    for (const f of FEATURES) if (f.spawn) f.spawn(this);
    if (w.dim !== "overworld") return;
    if (hostile < 18 && this.rules.difficulty !== "peaceful") {
      for (let a = 0; a < 6; a++) {
        const ang = Math.random() * Math.PI * 2, r = 24 + Math.random() * 30;
        const x = Math.floor(p.pos.x + Math.cos(ang) * r), z = Math.floor(p.pos.z + Math.sin(ang) * r);
        if (!w.isLoaded(x, z)) continue;
        const sy = this.surfaceAt(x, z);
        const y = Math.random() < 0.5 ? sy : 5 + Math.floor(Math.random() * Math.max(10, (sy > 0 ? sy : SEA) - 5));
        if (y < 1 || y >= CH - 2) continue;
        if (w.getBlock(x, y, z) !== 0 || w.getBlock(x, y + 1, z) !== 0 || !BLOCKS[w.getBlock(x, y - 1, z)].solid || !BLOCKS[w.getBlock(x, y - 1, z)].opaque) continue;
        if (w.blockLight(x, y, z) > 0 || w.skyLight(x, y, z) - this.skyDarken > 4) continue;
        let type;
        const under = w.getBlock(x, y - 1, z);
        if ((under === B.sulfur || under === B.cinnabar || !VWG.ok && w.inSulfurRegion(x, z) && y < 58 + 64) && w.skyLight(x, y, z) === 0 && Math.random() < 0.6) type = "sulfur_cube";
        else {
          const r2 = Math.random();
          type = r2 < 0.35 ? "zombie" : r2 < 0.62 ? "skeleton" : r2 < 0.85 ? "creeper" : "spider";
        }
        this.spawnMob(type, x + 0.5, y, z + 0.5);
        break;
      }
    }
    if (passive < 14 && Math.random() < 0.3) {
      const ang = Math.random() * Math.PI * 2, r = 20 + Math.random() * 28;
      const x = Math.floor(p.pos.x + Math.cos(ang) * r), z = Math.floor(p.pos.z + Math.sin(ang) * r);
      if (w.isLoaded(x, z)) {
        const y = this.surfaceAt(x, z);
        if (w.getBlock(x, y - 1, z) === B.grass_block || w.getBlock(x, y - 1, z) === B.snowy_grass) {
          const bio = w.biomeAt(x, z);
          const opts = bio === "taiga" || bio === "snowy_taiga" || bio === "snowy_plains" ? ["fox", "sheep", "chicken"] : bio === "dappled_forest" ? ["fox", "sheep", "chicken", "cow", "pig"] : bio === "pale_garden" ? [] : ["pig", "cow", "sheep", "chicken"];
          if (opts.length) {
            const t = opts[Math.floor(Math.random() * opts.length)];
            const n = 2 + Math.floor(Math.random() * 3);
            for (let i = 0; i < n; i++) this.spawnMob(t, x + 0.5 + Math.random() * 2 - 1, y, z + 0.5 + Math.random() * 2 - 1);
          }
        }
      }
    }
    if (!this.isDay() && w.tick % 100 === 0) {
      const heart = this.findNearby(B.creaking_heart, 20);
      if (heart && !this.mobs.some((m) => m.type === "creaking")) {
        for (let a = 0; a < 10; a++) {
          const x = heart[0] + Math.floor(Math.random() * 13) - 6, z = heart[2] + Math.floor(Math.random() * 13) - 6, y = this.surfaceAt(x, z);
          if (Math.abs(y - heart[1]) < 10 && w.getBlock(x, y + 1, z) === 0) {
            this.spawnMob("creaking", x + 0.5, y, z + 0.5, { heart });
            this.ui.chat("你听到了树枝嘎吱作响的声音……");
            break;
          }
        }
      }
    }
  }
  surfaceAt(x, z) {
    const w = this.world;
    for (let y = CH - 2; y > 0; y--) {
      const id = w.getBlock(x, y, z);
      if (id && BLOCKS[id].solid) return y + 1;
      if (isLiquid(id)) return -1;
    }
    return -1;
  }
  findNearby(id, r) {
    const w = this.world, p = this.player, px2 = Math.floor(p.pos.x), py = Math.floor(p.pos.y), pz = Math.floor(p.pos.z);
    for (let y = py - 8; y <= py + 12; y++) for (let x = px2 - r; x <= px2 + r; x++) for (let z = pz - r; z <= pz + r; z++) if (w.getBlock(x, y, z) === id) return [x, y, z];
    return null;
  }
  // ---------------- 公共动作 ----------------
  dropItem(x, y, z, name, count, dmg, ench) {
    if (!ITEMS[name] || count <= 0) return null;
    const e = new ItemEntity(this, x, y, z, name, count);
    if (dmg) e.dmg = dmg;
    if (ench) e.ench = ench;
    this.entities.push(e);
    return e;
  }
  spawnMob(type, x, y, z, opts) {
    const m = new Mob(this, type, x, y, z, opts);
    this.mobs.push(m);
    return m;
  }
  shootArrow(from, to) {
    const sx = from.pos.x, sy = from.eyeY, sz = from.pos.z;
    const tx = to.pos.x, ty = to.pos.y + 1.2, tz = to.pos.z;
    const dx = tx - sx, dz = tz - sz, dh = Math.hypot(dx, dz), sp = 24;
    const t = dh / sp;
    const vy = (ty - sy) / t + 10 * t;
    const err = 0.08;
    this.entities.push(new Arrow(this, sx, sy, sz, dx / dh * sp + (Math.random() - 0.5) * sp * err, vy, dz / dh * sp + (Math.random() - 0.5) * sp * err, from, 3));
    this.audio.play("bow", from.pos);
  }
  lineOfSight(a, b) {
    const d = b.clone().sub(a), len = d.length();
    d.normalize();
    const h = raycastBlocks(this.world, a, d, len, false);
    return !h || !BLOCKS[h.id].opaque;
  }
  explode(x, y, z, power) {
    const w = this.world, r = power;
    this.audio.play("explode", new THREE.Vector3(x, y, z));
    for (let i = 0; i < 16; i++) this.particles.spawn("explosion", x + (Math.random() - 0.5) * r * 1.2, y + (Math.random() - 0.5) * r * 1.2, z + (Math.random() - 0.5) * r * 1.2, 0, 0, 0, { life: 0.3 + Math.random() * 0.3, size: 1.2 + Math.random() * 1.2, drag: 0 });
    for (let i = 0; i < 40; i++) this.particles.spawn("smoke", x + (Math.random() - 0.5) * r, y + (Math.random() - 0.5) * r, z + (Math.random() - 0.5) * r, (Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4, { color: Math.random() < 0.5 ? [240, 240, 240] : [120, 120, 120], life: 0.8 + Math.random(), size: 0.4 + Math.random() * 0.3, grav: -1 });
    const toBreak = [];
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) {
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > r * (0.75 + Math.random() * 0.5)) continue;
      const bx = Math.floor(x + dx), by = Math.floor(y + dy), bz = Math.floor(z + dz);
      const id = w.getBlock(bx, by, bz);
      if (!id || isLiquid(id) || BLOCKS[id].blast > 100) continue;
      toBreak.push([bx, by, bz, id]);
    }
    for (const [bx, by, bz, id] of toBreak) {
      if (w.getBlock(bx, by, bz) !== id) continue;
      if (id === B.tnt) {
        w.setBlock(bx, by, bz, 0);
        const t = new PrimedTNT(this, bx, by, bz, 0.5 + Math.random());
        this.entities.push(t);
        continue;
      }
      const meta = w.getMeta(bx, by, bz);
      w.setBlock(bx, by, bz, 0);
      if (Math.random() < 1 / power) for (const [n, c] of blockDrops(id, meta)) this.dropItem(bx + 0.5, by + 0.5, bz + 0.5, n, c);
    }
    const hit = (e) => {
      const ex = e.pos.x - x, ey = e.pos.y + e.h / 2 - y, ez = e.pos.z - z, d = Math.hypot(ex, ey, ez);
      if (d > power * 2) return;
      const imp = 1 - d / (power * 2);
      const dmg = Math.floor((imp * imp + imp) / 2 * 7 * power * 2 + 1);
      if (e.isPlayer) {
        e.hurtTime = 0;
        e.hurt(dmg, "explosion");
      } else {
        e.hurtTime = 0;
        e.hurt(dmg, "explosion");
      }
      const l = d || 1;
      e.vel.x += ex / l * imp * 18;
      e.vel.y += ey / l * imp * 12 + 4 * imp;
      e.vel.z += ez / l * imp * 18;
    };
    hit(this.player);
    for (const m of this.mobs) if (!m.dead) hit(m);
    for (const e of this.entities) if (e instanceof ItemEntity) {
      const d = e.pos.distanceTo(new THREE.Vector3(x, y, z));
      if (d < power) e.vel.y += 6;
    }
  }
  trySleep(b) {
    const p = this.player;
    p.spawn = [b.x + 0.5, b.y + 1, b.z + 0.5];
    if (this.isDay()) {
      this.ui.chat("你只能在夜间或雷暴中入睡（已设置Respawn点）");
      return;
    }
    if (this.mobs.some((m) => m.def.hostile && m.pos.distanceTo(p.pos) < 10)) {
      this.ui.chat("Enemies nearby. Find safety first.");
      return;
    }
    const f = this.ui.el.fade;
    f.style.opacity = 1;
    setTimeout(() => {
      this.time = Math.ceil(this.time / 24e3) * 24e3 + 0;
      this.ui.chat("早上好！（已设置Respawn点）");
      f.style.opacity = 0;
    }, 1200);
  }
  highlight(b) {
    if (!b) {
      this.selBox.visible = false;
      return;
    }
    const bx = shapeBoxes(b.id, this.world.getMeta(b.x, b.y, b.z), worldNB(this.world, b.x, b.y, b.z));
    let x0 = 1, y0 = 1, z0 = 1, x1 = 0, y1 = 0, z1 = 0;
    for (const q of bx) {
      x0 = Math.min(x0, q[0]);
      y0 = Math.min(y0, q[1]);
      z0 = Math.min(z0, q[2]);
      x1 = Math.max(x1, q[3]);
      y1 = Math.max(y1, q[4]);
      z1 = Math.max(z1, q[5]);
    }
    this.selBox.visible = true;
    this.selBox.position.set(b.x + (x0 + x1) / 2, b.y + (y0 + y1) / 2, b.z + (z0 + z1) / 2);
    this.selBox.scale.set(x1 - x0 + 4e-3, y1 - y0 + 4e-3, z1 - z0 + 4e-3);
  }
  setCrack(m, prog) {
    if (!m || prog <= 0) {
      this.crack.visible = false;
      this.crackStage = -1;
      return;
    }
    const st = Math.min(9, Math.floor(prog * 10));
    this.crack.visible = true;
    this.crack.position.set(m.x + 0.5, m.y + 0.5, m.z + 0.5);
    if (st !== this.crackStage) {
      this.crackStage = st;
      const t = tileUV(TEX["destroy_" + st]), uv = this.crackGeo.attributes.uv;
      for (let f = 0; f < 6; f++) {
        const c = [[t.u0, t.v1], [t.u1, t.v1], [t.u0, t.v0], [t.u1, t.v0]];
        for (let k = 0; k < 4; k++) uv.setXY(f * 4 + k, c[k][0], c[k][1]);
      }
      uv.needsUpdate = true;
    }
  }
  // ---------------- 主循环 ----------------
  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const spacing = this.state === "paused" ? 150 : (sxJob.tv || sxJob.compat) && sxJob.graphics === "fast" ? 1e3 / 30 : sxTouch ? 1e3 / 60 : 0;
    if (spacing) {
      if (now < (this.nextDraw || 0) - 0.7) return;
      this.nextDraw = Math.max((this.nextDraw || now) + spacing, now + spacing * 0.45);
    } else this.nextDraw = 0;
    let dt = (now - this.last) / 1e3;
    this.last = now;
    if (dt > 0.1) dt = 0.1;
    this.frames++;
    this.fpsT += dt;
    if (this.fpsT >= 1) {
      this.fps = this.frames;
      this.frames = 0;
      this.fpsT = 0;
    }
    if (!this.world) return;
    const p = this.player;
    if (this.state === "title" || this.state === "loading" && !this.worldMeta) {
      this.titleAngle += dt * 0.05;
      this.camera.position.copy(this.titlePos);
      this.camera.rotation.set(-0.15, this.titleAngle, 0);
      p.pos.copy(this.titlePos);
      this.updateChunks(10);
      animateAtlas(now / 1e3);
      this.updateSky();
      this.renderer.clear();
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.state === "loading") return;
    const active = this.state === "playing" || this.state === "screen" || this.state === "chat" || this.state === "dead";
    const chunkReady = this.world.getChunk(Math.floor(p.pos.x) >> 4, Math.floor(p.pos.z) >> 4) && this.world.getChunk(Math.floor(p.pos.x) >> 4, Math.floor(p.pos.z) >> 4).meshes;
    if (active) {
      this.tickAcc += dt;
      let n = 0;
      while (this.tickAcc >= 0.05 && n < 5) {
        this.tickAcc -= 0.05;
        this.tick();
        n++;
      }
      if (n >= 5) this.tickAcc = 0;
      if (chunkReady) p.update(dt);
      for (const m of this.mobs) if (!m.dead) {
        try {
          m.update(dt);
        } catch (err) {
          this.reportError("mob:" + m.type, err);
        }
      }
      for (const e of this.entities) if (!e.dead) {
        try {
          e.update(dt);
        } catch (err) {
          this.reportError("entity:" + e.constructor.name, err);
          e.dead = true;
        }
      }
      this.mobs = this.mobs.filter((m) => {
        if (m.dead) m.dispose();
        return !m.dead;
      });
      this.entities = this.entities.filter((e) => {
        if (e.dead) e.dispose();
        return !e.dead;
      });
    }
    if (!this._nextScan || this._nextScan < now || this.player.pos.distanceToSquared(this._scanPos) > 1.5) {
      this.updateChunks(this.state === "playing" ? 5 : 10);
      this._nextScan = now + (this._stillBuilding ? 0 : 42);
      this._scanPos = this.player.pos.clone();
    }
    animateAtlas(now / 1e3);
    for (const f of FEATURES) if (f.frame) f.frame(this, dt);
    const eye = p.eye();
    const bobOn = this.settings.bob && p.onGround && !p.flying;
    this.camera.position.set(eye.x, eye.y + (bobOn ? Math.abs(Math.cos(p.bob)) * 0.06 - 0.03 : 0), eye.z);
    this.camera.rotation.set(p.pitch, p.yaw, bobOn ? Math.sin(p.bob) * 6e-3 : 0);
    if (p.hurtTime > 0.3) this.camera.rotation.z += (p.hurtTime - 0.3) * 0.2;
    if (p.eyeInWater) {
      const t = now / 1e3;
      this.camera.rotation.z += Math.sin(t * 1.3) * 6e-3;
      this.camera.rotation.x += Math.sin(t * 0.9) * 4e-3;
    }
    if (this.thirdPerson) {
      const d = p.lookDir();
      const back = raycastBlocks(this.world, eye, d.clone().negate(), 4, false);
      const dist = back ? Math.max(0.5, back.t - 0.3) : 4;
      this.camera.position.addScaledVector(d, -dist);
      if (!this.playerModel) {
        this.playerModel = buildMob("steve");
        this.scene.add(this.playerModel.root);
      }
      this.playerModel.root.visible = true;
      this.playerModel.root.position.copy(p.pos);
      this.playerModel.root.rotation.y = p.yaw + Math.PI;
      this.playerModel.P.head.rotation.x = -p.pitch;
      const sw = Math.sin(p.bob) * 0.7 * Math.min(1, Math.hypot(p.vel.x, p.vel.z) / 3);
      this.playerModel.P.legs.forEach((l, i) => {
        l.rotation.x = i ? sw : -sw;
      });
      this.playerModel.P.arms.forEach((a, i) => {
        a.rotation.x = (i ? sw : -sw) - (i === 1 ? Math.sin((1 - p.swing) * Math.PI) * 1.2 : 0);
      });
      const b = p.lightAt();
      this.playerModel.mats.forEach((m) => m.color.setRGB(b, b, b));
    } else if (this.playerModel) this.playerModel.root.visible = false;
    const targetFov = this.settings.fov * sxZoomFactor(this) * (p.sprinting ? 1.12 : 1) * (p.bowT > 0 ? 1 - Math.min(p.bowT, 1) * 0.15 : 1);
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 10);
      this.camera.updateProjectionMatrix();
    }
    this.audio.listener = this.camera.position;
    this.updateWeather(dt);
    this.updateSky();
    this.particles.update(dt, p.lightAt());
    this.ui.update(dt);
    hudUpdate(this, dt);
    if (this.state === "map") drawBigMapThrottled(this, dt);
    if (this.state === "screen" && document.getElementById("pview")) updatePlayerPreview(this, this.ui.mx, this.ui.my);
    if (this.state === "playing") this.stats.playTime = (this.stats.playTime || 0) + dt;
    for (let i = 0; i < 3; i++) this.input.mouseClicked[i] = false;
    sxModFrame(this, now);
    sxCast(this, now);
    sxMirror(this, now);
    if (ATLAS.sxTiles) sxCullTerrain(this);
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    if (!this.thirdPerson && this.state !== "dead" && p.mode !== "spectator") {
      this.updateHand(dt);
      this.renderer.clearDepth();
      this.renderer.render(this.handScene, this.handCam);
    }
    if (this.present) this.present();
    if (this.screenshot) {
      this.screenshot = false;
      const a = document.createElement("a");
      a.download = "webcraft-" + (/* @__PURE__ */ new Date()).toISOString().replace(/[:.]/g, "-") + ".png";
      a.href = this.renderer.domElement.toDataURL("image/png");
      a.click();
      this.ui.chat("Screenshot saved " + a.download);
    }
    this.autoSaveT = (this.autoSaveT || 0) + dt;
    if (this.autoSaveT > 25 && this.state === "playing") {
      this.autoSaveT = 0;
      this.save();
    }
  }
}
const game = new Game();
;
"use strict";
const MG_POTIONS = {
  water: { zh: "水瓶", color: [56, 93, 198] },
  awkward: { zh: "粗制的药水", color: [56, 93, 198] },
  mundane: { zh: "平凡的药水", color: [56, 93, 198] },
  thick: { zh: "浓稠的药水", color: [56, 93, 198] },
  swiftness: { zh: "迅捷药水", eff: "speed", t: [180, 480, 90], lv: 1 },
  slowness: { zh: "迟缓药水", eff: "slowness", t: [90, 240, 20], lv: 3 },
  leaping: { zh: "跳跃药水", eff: "jump_boost", t: [180, 480, 90], lv: 1 },
  fire_resistance: { zh: "抗火药水", eff: "fire_resistance", t: [180, 480, null] },
  healing: { zh: "治疗药水", eff: "instant_health", t: [0, null, 0], lv: 1 },
  harming: { zh: "伤害药水", eff: "instant_damage", t: [0, null, 0], lv: 1 },
  poison: { zh: "剧毒药水", eff: "poison", t: [45, 90, 21.6], lv: 1 },
  regeneration: { zh: "再生药水", eff: "regeneration", t: [45, 90, 22], lv: 1 },
  strength: { zh: "力量药水", eff: "strength", t: [180, 480, 90], lv: 1 },
  weakness: { zh: "虚弱药水", eff: "weakness", t: [90, 240, null] },
  night_vision: { zh: "夜视药水", eff: "night_vision", t: [180, 480, null] },
  invisibility: { zh: "隐身药水", eff: "invisibility", t: [180, 480, null] },
  water_breathing: { zh: "水肺药水", eff: "water_breathing", t: [180, 480, null] },
  slow_falling: { zh: "缓降药水", eff: "slow_falling", t: [90, 240, null] }
};
const MG_FORMS = { drink: "", splash: "喷溅型", lingering: "滞留型" };
const MG_PI = {};
const MG_VARIANTS = ["", "long", "strong"];
function mgPotionName(type, v, form) {
  if (type === "water") return form === "drink" ? "water_bottle" : form + "_water_bottle";
  const base = (form === "drink" ? "potion_" : form + "_potion_") + type;
  return v ? base + "_" + v : base;
}
function mgHasVariant(type, v) {
  if (!v) return true;
  const P = MG_POTIONS[type];
  return !!(P.t && P.t[v === "long" ? 1 : 2] !== null && P.t[v === "long" ? 1 : 2] !== void 0);
}
function mgPotionEffects(name) {
  const info = MG_PI[name];
  if (!info) return [];
  const P = MG_POTIONS[info.type];
  if (!P.eff) return [];
  const vi = info.v === "long" ? 1 : info.v === "strong" ? 2 : 0;
  let t = P.t[vi];
  if (info.form === "lingering") t /= 4;
  return [{ id: P.eff, t, lv: info.v === "strong" ? P.lv : 0 }];
}
function mgPotionColor(name) {
  const info = MG_PI[name];
  if (!info) return [56, 93, 198];
  const P = MG_POTIONS[info.type];
  return P.color || EFFECTS[P.eff].color;
}
const mgFmtTime = (s) => {
  s = Math.round(s);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};
function mgPotionDesc(name) {
  const ef = mgPotionEffects(name);
  if (!ef.length) return "无效果";
  return ef.map((e) => EFFECTS[e.id].zh + (e.lv ? " " + ROMAN[e.lv + 1] : "") + (EFFECTS[e.id].instant ? "" : " (" + mgFmtTime(e.t) + ")")).join("\n");
}
const MG_AWKWARD_BASE = { sugar: "swiftness", rabbit_foot: "leaping", glistering_melon_slice: "healing", spider_eye: "poison", pufferfish: "water_breathing", magma_cream: "fire_resistance", golden_carrot: "night_vision", blaze_powder: "strength", ghast_tear: "regeneration", phantom_membrane: "slow_falling" };
const MG_MUNDANE_SRC = ["sugar", "rabbit_foot", "glistering_melon_slice", "spider_eye", "magma_cream", "blaze_powder", "ghast_tear", "redstone"];
const MG_INGREDIENTS = /* @__PURE__ */ new Set(["nether_wart", "redstone", "glowstone_dust", "gunpowder", "dragon_breath", "fermented_spider_eye", ...Object.keys(MG_AWKWARD_BASE)]);
function mgBrew(bottle, ing) {
  const info = MG_PI[bottle];
  if (!info) return null;
  const { type, v, form } = info;
  const out = (t, vv) => mgHasVariant(t, vv) ? mgPotionName(t, vv, form) : mgPotionName(t, "", form);
  switch (ing) {
    case "gunpowder":
      return form === "drink" ? mgPotionName(type, v, "splash") : null;
    case "dragon_breath":
      return form === "splash" ? mgPotionName(type, v, "lingering") : null;
    case "nether_wart":
      return type === "water" ? out("awkward") : null;
    case "redstone":
      if (type === "water") return out("mundane");
      return v !== "long" && MG_POTIONS[type].eff && mgHasVariant(type, "long") ? out(type, "long") : null;
    case "glowstone_dust":
      if (type === "water") return out("thick");
      return v !== "strong" && MG_POTIONS[type].eff && mgHasVariant(type, "strong") ? out(type, "strong") : null;
    case "fermented_spider_eye": {
      const conv = { water: "weakness", swiftness: "slowness", leaping: "slowness", healing: "harming", poison: "harming", night_vision: "invisibility" }[type];
      if (!conv) return null;
      if (type === "poison" || type === "healing") return out(conv, v === "strong" ? "strong" : "");
      if (type === "water") return out(conv);
      return out(conv, v === "long" ? "long" : "");
    }
  }
  if (type === "awkward" && MG_AWKWARD_BASE[ing]) return out(MG_AWKWARD_BASE[ing]);
  if (type === "water" && MG_MUNDANE_SRC.includes(ing)) return out("mundane");
  return null;
}
const mgIsBottle = (n) => !!MG_PI[n];
function mgGive(game2, st) {
  if (!st) return;
  const p = game2.player, ms = ITEMS[st.id] ? ITEMS[st.id].stack : 64;
  if (!st.ench && !st.name && !st.dmg && !st.rc && ms > 1) {
    const left = p.inventory.add(st.id, st.n);
    if (left) game2.dropItem(p.pos.x, p.pos.y + 1, p.pos.z, st.id, left);
    return;
  }
  const i = p.inventory.slots.indexOf(null);
  if (i >= 0) p.inventory.slots[i] = st;
  else game2.dropItem(p.pos.x, p.pos.y + 1, p.pos.z, st.id, st.n, st.dmg, st.ench);
}
function mgSwapHeld(game2, player, back) {
  if (player.mode !== "survival") {
    if (back && !player.inventory.count(back)) player.inventory.add(back, 1);
    game2.ui.refresh();
    return;
  }
  const h = player.held();
  if (h.n > 1) {
    h.n--;
    if (back && player.inventory.add(back, 1)) game2.dropItem(player.pos.x, player.pos.y + 1, player.pos.z, back, 1);
  } else player.inventory.slots[player.sel] = back ? { id: back, n: 1 } : null;
  game2.ui.refresh();
}
function mgApplyPotion(ent, name, f) {
  if (f === void 0) f = 1;
  for (const e of mgPotionEffects(name)) {
    if (EFFECTS[e.id].instant) {
      if (f >= 0.999) {
        applyEffect(ent, e.id, 0, e.lv);
        continue;
      }
      const amt = (4 << e.lv) * f, undead = ent.def && ent.def.undead;
      if (e.id === "instant_health" !== !!undead) {
        const mx = ent.isPlayer ? ent.maxHealth() : ent.def.hp;
        ent.health = Math.min(mx, ent.health + Math.max(1, Math.round(amt)));
      } else {
        ent.hurtTime = 0;
        ent.hurt(Math.max(1, Math.round(amt * 1.5)), "magic");
      }
    } else {
      const t = e.t * f;
      if (t >= 1) applyEffect(ent, e.id, t, e.lv);
    }
  }
}
function mgDrinkPotion(player, stack) {
  mgApplyPotion(player, stack.id, 1);
  return "glass_bottle";
}
class MgThrown extends Entity {
  constructor(game2, owner, name) {
    const e = owner.eye(), d = owner.lookDir();
    super(game2, e.x + d.x * 0.4, e.y + d.y * 0.4 - 0.1, e.z + d.z * 0.4);
    this.name = name;
    this.owner = owner;
    this.w = 0.12;
    this.h = 0.12;
    this.stepH = 0;
    const exp = name === "experience_bottle", sp = exp ? 14 : 10;
    this.grav = exp ? 28 : 20;
    this.vel.set(d.x * sp + owner.vel.x * 0.5, d.y * sp + 2.5, d.z * sp + owner.vel.z * 0.5);
    this.mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(name), transparent: true, alphaTest: 0.3 }));
    this.mesh.scale.set(0.4, 0.4, 0.4);
    this.mesh.position.copy(this.pos);
    game2.scene.add(this.mesh);
  }
  update(dt) {
    this.age += dt;
    if (this.age > 20) {
      this.dead = true;
      return;
    }
    this.vel.y -= this.grav * dt;
    const g = this.game, steps = 4;
    for (let s = 0; s < steps; s++) {
      const nx = this.pos.x + this.vel.x * dt / steps, ny = this.pos.y + this.vel.y * dt / steps, nz = this.pos.z + this.vel.z * dt / steps;
      const id = this.world.getBlock(Math.floor(nx), Math.floor(ny), Math.floor(nz));
      if (id && BLOCKS[id].solid) {
        this.shatter(null);
        return;
      }
      this.pos.set(nx, ny, nz);
      const targets = [...g.mobs, g.player];
      for (const t of targets) {
        if (t.dead || t.isPlayer && (!t.alive || this.age < 0.25)) continue;
        if (Math.abs(t.pos.x - nx) < t.w + 0.15 && Math.abs(t.pos.z - nz) < t.w + 0.15 && ny > t.pos.y - 0.1 && ny < t.pos.y + t.h + 0.1) {
          this.shatter(t);
          return;
        }
      }
    }
    this.mesh.position.copy(this.pos);
    const b = this.lightAt();
    this.mesh.material.color.setRGB(b, b, b);
  }
  shatter(direct) {
    this.dead = true;
    mgShatter(this.game, this.pos.clone(), this.name, direct);
  }
}
function mgShatter(game2, pos, name, direct) {
  game2.audio.play("potion.break", pos);
  if (name === "experience_bottle") {
    game2.particles.burst(pos.x, pos.y, pos.z, [120, 160, 255], 24, 1.5);
    let xp = 3 + Math.floor(Math.random() * 9);
    while (xp > 0) {
      const v = Math.min(xp, 1 + Math.floor(Math.random() * 4));
      xp -= v;
      game2.entities.push(new MgXpOrb(game2, pos.x, pos.y + 0.2, pos.z, v));
    }
    return;
  }
  const c = mgPotionColor(name), info = MG_PI[name];
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 3;
    game2.particles.add(pos.x, pos.y + 0.1, pos.z, Math.cos(a) * s, 1 + Math.random() * 3, Math.sin(a) * s, i % 4 ? c : [230, 230, 255], 0.6 + Math.random() * 0.6, 8);
  }
  if (!info) return;
  if (info.form === "lingering") {
    game2.entities.push(new MgCloud(game2, pos.x, pos.y, pos.z, name));
    return;
  }
  for (const t of [game2.player, ...game2.mobs]) {
    if (t.dead || t.isPlayer && !t.alive) continue;
    const d = Math.hypot(t.pos.x - pos.x, t.pos.y + t.h / 2 - pos.y, t.pos.z - pos.z);
    if (d >= 4 && t !== direct) continue;
    const f = t === direct ? 1 : 1 - d / 4;
    if (info.type === "water") {
      t.fire = 0;
      continue;
    }
    mgApplyPotion(t, name, f);
  }
}
class MgCloud extends Entity {
  constructor(game2, x, y, z, name) {
    super(game2, x, y, z);
    this.name = name;
    this.r = 3;
    this.life = 30;
    this.cool = /* @__PURE__ */ new Map();
    this.color = mgPotionColor(name);
    this.pt = 0;
  }
  update(dt) {
    this.age += dt;
    this.r -= dt * 0.1;
    if (this.age > this.life || this.r < 0.5) {
      this.dead = true;
      return;
    }
    const g = this.game;
    this.pt += dt;
    while (this.pt > 0.02) {
      this.pt -= 0.02;
      const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * this.r;
      g.particles.add(this.pos.x + Math.cos(a) * rr, this.pos.y + 0.1 + Math.random() * 0.3, this.pos.z + Math.sin(a) * rr, 0, 0.3, 0, this.color, 0.8, 0);
    }
    if (MG_PI[this.name].type === "water") return;
    for (const t of [g.player, ...g.mobs]) {
      if (t.dead || t.isPlayer && !t.alive) continue;
      if (Math.hypot(t.pos.x - this.pos.x, t.pos.z - this.pos.z) > this.r || Math.abs(t.pos.y - this.pos.y) > 1.5) continue;
      if ((this.cool.get(t) || 0) > this.age) continue;
      this.cool.set(t, this.age + 1);
      mgApplyPotion(t, this.name, 1);
      this.r -= 0.25;
    }
  }
}
class MgXpOrb extends Entity {
  constructor(game2, x, y, z, v) {
    super(game2, x, y, z);
    this.v = v;
    this.w = 0.12;
    this.h = 0.25;
    this.stepH = 0;
    this.vel.set((Math.random() - 0.5) * 3, 3 + Math.random() * 2, (Math.random() - 0.5) * 3);
    this.mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: mgOrbTexture(), transparent: true, alphaTest: 0.2 }));
    const s = 0.18 + Math.min(v, 10) * 0.02;
    this.mesh.scale.set(s, s, s);
    game2.scene.add(this.mesh);
  }
  update(dt) {
    this.age += dt;
    if (this.age > 300) {
      this.dead = true;
      return;
    }
    const pl = this.game.player, dx = pl.pos.x - this.pos.x, dy = pl.pos.y + 0.8 - this.pos.y, dz = pl.pos.z - this.pos.z, d = Math.hypot(dx, dy, dz);
    if (pl.alive && this.age > 0.4 && d < 8) {
      if (d < 1) {
        pl.addXp(this.v);
        this.dead = true;
        return;
      }
      const k = (1 - d / 8) * 30 * dt;
      this.vel.x += dx / d * k;
      this.vel.y += dy / d * k;
      this.vel.z += dz / d * k;
    }
    this.physics(dt);
    if (this.onGround) {
      this.vel.x *= Math.pow(0.05, dt);
      this.vel.z *= Math.pow(0.05, dt);
    }
    this.mesh.position.set(this.pos.x, this.pos.y + 0.15, this.pos.z);
    const pulse = 0.75 + 0.25 * Math.sin(this.age * 8);
    this.mesh.material.color.setRGB(pulse, 1, pulse * 0.5);
  }
}
let MG_ORB_TEX = null;
function mgOrbTexture() {
  if (MG_ORB_TEX) return MG_ORB_TEX;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 16;
  const ctx = cv.getContext("2d");
  if (PACK_READY && PACK_IMG.mcl_experience_orb) {
    const im = PACK_IMG.mcl_experience_orb, fs = im.w, c = document.createElement("canvas");
    c.width = fs;
    c.height = fs;
    c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(im.data.slice(0, fs * fs * 4)), fs, fs), 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(c, 0, 0, 16, 16);
  } else {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d < 5) {
        ctx.fillStyle = d < 3 ? "#e8ff70" : "#7ad21e";
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  MG_ORB_TEX = new THREE.CanvasTexture(cv);
  MG_ORB_TEX.magFilter = THREE.NearestFilter;
  MG_ORB_TEX.minFilter = THREE.NearestFilter;
  return MG_ORB_TEX;
}
function mgBottleIcon(form, color) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = IS;
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const bn = form === "drink" ? "mcl_potions_potion_bottle" : form === "splash" ? "mcl_potions_splash_bottle" : "mcl_potions_lingering_bottle";
  const on = form === "drink" ? "mcl_potions_potion_overlay" : "mcl_potions_splash_overlay";
  const bb = PACK_READY && PACK_IMG[bn], ob = PACK_READY && PACK_IMG[on];
  const sm = document.createElement("canvas");
  if (bb) {
    const w = bb.w, h = bb.h;
    sm.width = w;
    sm.height = h;
    const out = new Uint8ClampedArray(w * h * 4);
    if (color && ob && ob.w === w && ob.h === h) {
      for (let i = 0; i < out.length; i += 4) {
        if (!ob.data[i + 3]) continue;
        out[i] = ob.data[i] * color[0] / 255;
        out[i + 1] = ob.data[i + 1] * color[1] / 255;
        out[i + 2] = ob.data[i + 2] * color[2] / 255;
        out[i + 3] = ob.data[i + 3];
      }
    }
    for (let i = 0; i < out.length; i += 4) {
      const a = bb.data[i + 3] / 255;
      if (!a) continue;
      for (let k = 0; k < 3; k++) out[i + k] = out[i + k] * (1 - a) + bb.data[i + k] * a;
      out[i + 3] = Math.max(out[i + 3], bb.data[i + 3]);
    }
    sm.getContext("2d").putImageData(new ImageData(out, w, h), 0, 0);
    const s = IS / Math.max(w, h);
    ctx.drawImage(sm, (IS - w * s) / 2, (IS - h * s) / 2, w * s, h * s);
  } else {
    sm.width = sm.height = 16;
    const c = sm.getContext("2d");
    const px2 = (x, y, col) => {
      c.fillStyle = `rgb(${col.map((v) => v | 0).join(",")})`;
      c.fillRect(x, y, 1, 1);
    };
    for (let y = 6; y < 15; y++) for (let x = 3; x < 13; x++) {
      const d = Math.hypot(x - 7.5, (y - 10.5) * 1.1);
      if (d < 4.8) px2(x, y, d > 3.8 ? [200, 210, 240] : color || [200, 210, 240]);
    }
    for (let y = 2; y < 6; y++) {
      px2(7, y, [200, 210, 240]);
      px2(8, y, [200, 210, 240]);
    }
    px2(7, 1, [140, 90, 50]);
    px2(8, 1, [140, 90, 50]);
    ctx.drawImage(sm, 0, 0, IS, IS);
  }
  return cv;
}
const MG_P = 1 / 16;
function mgCauldronBoxes(meta) {
  const p = MG_P, T = (n) => TEX[n];
  const wall = (inner) => ({ tex: (f) => f === 2 ? T("mcl_cauldrons_cauldron_top") : f === 3 ? T("mcl_cauldrons_cauldron_bottom") : f === inner ? T("mcl_cauldrons_cauldron_inner") : T("mcl_cauldrons_cauldron_side") });
  const b = [
    [0, 0, 0, 1, 1, 2 * p, wall(4)],
    [0, 0, 14 * p, 1, 1, 1, wall(5)],
    [0, 0, 2 * p, 2 * p, 1, 14 * p, wall(0)],
    [14 * p, 0, 2 * p, 1, 1, 14 * p, wall(1)],
    [2 * p, 3 * p, 2 * p, 14 * p, 4 * p, 14 * p, { tex: (f) => f === 3 ? T("mcl_cauldrons_cauldron_bottom") : T("mcl_cauldrons_cauldron_inner") }]
  ];
  const lv = meta & 3;
  if (lv) {
    const h = (6 + 3 * lv) * p;
    b.push([2 * p, h, 2 * p, 14 * p, h, 14 * p, { tex: (f) => TEX.water, faces: [false, false, true, false, false, false] }]);
  }
  return b;
}
function mgBrewingBoxes() {
  const p = MG_P, T = (n) => TEX[n];
  const base = { tex: () => T("mcl_brewing_base") };
  const plane = { tex: (f) => T("mcl_brewing_side"), noCull: true };
  return [
    [9 * p, 0, 5 * p, 15 * p, 2 * p, 11 * p, base],
    [2 * p, 0, 1 * p, 8 * p, 2 * p, 7 * p, base],
    [2 * p, 0, 9 * p, 8 * p, 2 * p, 15 * p, base],
    [7 * p, 0, 7 * p, 9 * p, 14 * p, 9 * p, { tex: (f) => f === 2 || f === 3 ? T("mcl_brewing_top") : T("mcl_brewing_side"), uv: (f) => f < 2 || f > 3 ? [7, 2, 9, 16] : [7, 7, 9, 9] }],
    [0, 0, 0.5, 1, 1, 0.5, Object.assign({ faces: [false, false, false, false, true, true] }, plane)],
    [0.5, 0, 0, 0.5, 1, 1, Object.assign({ faces: [true, true, false, false, false, false] }, plane)]
  ];
}
const MG_BREW_TIME = 400;
function mgBrewTile(world, pos) {
  const k = pos.join(",");
  let t = world.tiles.get(k);
  if (!t || t.type !== "brewing_stand") {
    t = { type: "brewing_stand", items: [null, null, null, null, null], fuel: 0, brew: 0 };
    world.tiles.set(k, t);
  }
  return t;
}
function mgTickBrewing(game2, t, x, y, z) {
  const it = t.items, ing = it[3], fuel = it[4];
  if (t.fuel <= 0 && fuel && fuel.id === "blaze_powder") {
    t.fuel = 20;
    if (--fuel.n <= 0) it[4] = null;
    t._dirtyUI = true;
  }
  const can = !!ing && [0, 1, 2].some((i) => it[i] && mgBrew(it[i].id, ing.id));
  if (t.brew > 0) {
    if (!can || ing.id !== t.ingId) {
      t.brew = 0;
      t._dirtyUI = true;
      return;
    }
    if (--t.brew === 0) {
      for (let i = 0; i < 3; i++) {
        const r = it[i] && mgBrew(it[i].id, ing.id);
        if (r) it[i] = { id: r, n: 1 };
      }
      if (--ing.n <= 0) it[3] = null;
      game2.audio.play("brew", new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5));
      t._dirtyUI = true;
    }
  } else if (can && t.fuel > 0) {
    t.fuel--;
    t.brew = MG_BREW_TIME;
    t.ingId = ing.id;
    t._dirtyUI = true;
  }
}
SCREENS.brewing = {
  title: "Brewing",
  open(ui, arg) {
    ui.mgTile = mgBrewTile(ui.g.world, arg);
    ui.mgPos = arg;
  },
  close(ui) {
    ui.mgTile = null;
  },
  render(ui) {
    const t = ui.mgTile, it = t.items;
    let bub = "";
    for (let i = 0; i < 5; i++) bub += `<i style="left:${2 + i * 5 % 14}px;animation-delay:${-i * 0.37}s"></i>`;
    return `<div class="mg-brew">
      <div class="mg-bfuel">${ui.slotHTML("brew", 4, it[4], "mg-fuelslot")}<div class="mg-fuelbar"><i id="mg-fuel"></i></div></div>
      <div class="mg-bubbles ${t.brew > 0 ? "on" : ""}">${bub}</div>
      <div class="mg-bing">${ui.slotHTML("brew", 3, it[3])}</div>
      <div class="mg-barrow"><i id="mg-prog"></i></div>
      <div class="mg-bb0">${ui.slotHTML("brew", 0, it[0], "mg-bottle")}</div>
      <div class="mg-bb1">${ui.slotHTML("brew", 1, it[1], "mg-bottle")}</div>
      <div class="mg-bb2">${ui.slotHTML("brew", 2, it[2], "mg-bottle")}</div>
      <div class="mg-btube"></div>
    </div>`;
  },
  after(ui) {
    SCREENS.brewing.bars(ui);
  },
  bars(ui) {
    const t = ui.mgTile;
    if (!t) return;
    const f = document.getElementById("mg-fuel"), pr = document.getElementById("mg-prog");
    if (f) f.style.width = t.fuel / 20 * 100 + "%";
    if (pr) pr.style.height = (t.brew > 0 ? (MG_BREW_TIME - t.brew) / MG_BREW_TIME * 100 : 0) + "%";
  },
  update(ui) {
    const t = ui.mgTile;
    if (!t) return;
    if (t._dirtyUI) {
      t._dirtyUI = false;
      ui.renderScreen();
    } else SCREENS.brewing.bars(ui);
  },
  containers: {
    brew: {
      get: (ui) => ui.mgTile.items,
      accept: (ui, i, st) => i < 3 ? mgIsBottle(st.id) : i === 3 ? MG_INGREDIENTS.has(st.id) : st.id === "blaze_powder",
      quick: true
    }
  }
};
const MG_STYLE = `
.mg-brew { position: relative; width: 300px; height: 150px; margin: 4px auto; }
.mg-brew > div { position: absolute; }
.mg-bfuel { left: 0; top: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; }
.mg-fuelbar { width: 36px; height: 8px; background: #3a3a3a; border: 1px solid #222; }
.mg-fuelbar i { display: block; height: 100%; background: #e8a020; }
.mg-bing { left: 128px; top: 0; }
.mg-bubbles { left: 98px; top: 6px; width: 18px; height: 34px; overflow: hidden; }
.mg-bubbles i { position: absolute; bottom: -4px; width: 4px; height: 4px; border: 1px solid #cfe7ff; border-radius: 50%; opacity: 0; }
.mg-bubbles.on i { animation: mgbub 1.8s linear infinite; }
@keyframes mgbub { 0% { bottom: -4px; opacity: 0; } 15% { opacity: 1; } 100% { bottom: 34px; opacity: 0; } }
.mg-barrow { left: 178px; top: 4px; width: 10px; height: 40px; background: #555; border: 1px solid #222; }
.mg-barrow i { display: block; width: 100%; height: 0; background: #fff; }
.mg-btube { left: 102px; top: 52px; width: 96px; height: 18px; border: 3px solid #555; border-bottom: none; pointer-events: none; }
.mg-bb0 { left: 74px; top: 66px; } .mg-bb1 { left: 128px; top: 80px; } .mg-bb2 { left: 182px; top: 66px; }
.slot.mg-bottle:empty::before { content: ''; position: absolute; inset: 8px; opacity: .3; background: var(--mg-bottle) center/contain no-repeat; }
.slot.mg-lapis:empty::before { content: ''; position: absolute; inset: 8px; opacity: .3; background: var(--mg-lapis) center/contain no-repeat; }
.mg-ench { display: flex; gap: 14px; align-items: flex-start; margin: 4px 0 8px; }
.mg-enchslots { display: flex; gap: 6px; padding-top: 30px; }
.mg-opts { display: flex; flex-direction: column; gap: 3px; flex: 1; }
.mg-opt { position: relative; height: 38px; background: #6b5f52; border: 2px solid; border-color: #9a8b7a #3c342b #3c342b #9a8b7a; color: #685e4a; font-size: 12px; padding: 3px 34px 3px 30px; cursor: pointer; overflow: hidden; line-height: 15px; user-select: none; }
.mg-opt.ok { background: #8a7d6c; color: #e6dfb4; }
.mg-opt.ok:hover { background: #a29380; color: #ffff80; }
.mg-opt.off { background: #4e4840; color: #6e6658; cursor: default; }
.mg-opt .lp { position: absolute; left: 4px; top: 6px; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; font-weight: 700; color: #7fff3f; text-shadow: 1px 1px 0 #000; }
.mg-opt.off .lp, .mg-opt.no .lp { color: #555; text-shadow: none; }
.mg-opt .lv { position: absolute; right: 5px; bottom: 3px; font-weight: 700; color: #80ff20; text-shadow: 1px 1px 0 #253c10; }
.mg-opt.no .lv { color: #c04030; text-shadow: none; }
.mg-opt .gl { font-family: serif; letter-spacing: 1px; opacity: .85; }
.mg-anvil { display: flex; align-items: center; gap: 10px; margin: 4px 0; }
#mg-name { width: 100%; box-sizing: border-box; background: #000; color: #fff; border: 2px solid #a0a0a0; padding: 4px 6px; font: inherit; font-size: 13px; }
#mg-name:disabled { background: #333; color: #777; }
.mg-plus { font-size: 22px; font-weight: 700; color: #444; }
.mg-cost { min-height: 18px; font-size: 13px; font-weight: 700; color: #80ff20; text-shadow: 1px 1px 0 #253c10; text-align: right; }
.mg-cost.bad { color: #ff6060; text-shadow: 1px 1px 0 #3c1010; }
.mg-grind { display: grid; grid-template-columns: 48px 40px 60px; grid-template-rows: 48px 48px; align-items: center; justify-items: center; margin: 6px auto; width: 160px; }
.mg-grind .x { font-size: 24px; color: #a02020; font-weight: 700; }
`;
function mgInjectStyle() {
  if (document.getElementById("mg-style")) return;
  const s = document.createElement("style");
  s.id = "mg-style";
  s.textContent = MG_STYLE;
  document.head.appendChild(s);
}
FEATURES.push({
  name: "magic_brewing",
  blocks() {
    defBlock("brewing_stand", "Brewing", { shape: "boxes", boxes: mgBrewingBoxes, tex: { all: "mcl_brewing_base" }, texNames: ["mcl_brewing_base", "mcl_brewing_side", "mcl_brewing_top"], solid: true, opaque: false, render: "cutout", hard: 0.5, tool: "pickaxe", emit: 1, sound: "metal" });
    defBlock("cauldron", "炼药锅", { shape: "boxes", boxes: mgCauldronBoxes, tex: { all: "mcl_cauldrons_cauldron_side" }, texNames: ["mcl_cauldrons_cauldron_side", "mcl_cauldrons_cauldron_top", "mcl_cauldrons_cauldron_inner", "mcl_cauldrons_cauldron_bottom"], solid: true, opaque: false, render: "cutout", hard: 2, tool: "pickaxe", tier: 1, drop: "cauldron", sound: "metal" });
  },
  items() {
    const I = (n, zh, o) => defItem(n, zh, o);
    I("glass_bottle", "玻璃瓶", { icon: "mcl_potions_potion_bottle" });
    for (const type in MG_POTIONS) for (const v of MG_VARIANTS) {
      if (!mgHasVariant(type, v)) continue;
      for (const form in MG_FORMS) {
        const name = mgPotionName(type, v, form);
        MG_PI[name] = { type, v, form };
        const zh = MG_FORMS[form] + MG_POTIONS[type].zh;
        const o = { stack: 1, potion: true };
        if (form === "drink") Object.assign(o, { food: [0, 0], alwaysEat: true, drink: true, eatTime: 1.6, onEat: mgDrinkPotion });
        I(name, zh, o);
      }
    }
    for (const n in MG_PI) ITEMS[n].desc = mgPotionDesc(n);
    I("experience_bottle", "附魔之瓶", { icon: "mcl_experience_bottle", glint: true });
    I("golden_apple", "金苹果", {
      icon: "mcl_core_apple_golden",
      food: [4, 9.6],
      alwaysEat: true,
      onEat(p) {
        applyEffect(p, "regeneration", 5, 1);
        applyEffect(p, "absorption", 120, 0);
        return null;
      }
    });
    I("enchanted_golden_apple", "附魔金苹果", {
      icon: "mcl_core_apple_golden",
      glint: true,
      food: [4, 9.6],
      alwaysEat: true,
      onEat(p) {
        applyEffect(p, "regeneration", 20, 1);
        applyEffect(p, "absorption", 120, 3);
        applyEffect(p, "resistance", 300, 0);
        applyEffect(p, "fire_resistance", 300, 0);
        return null;
      }
    });
    I("milk_bucket", "奶桶", { icon: "mcl_mobitems_bucket_milk", stack: 1, food: [0, 0], alwaysEat: true, drink: true, onEat(p) {
      clearEffects(p);
      return "bucket";
    } });
    I("spider_eye", "蜘蛛眼", { icon: "mcl_mobitems_spider_eye", food: [2, 3.2], onEat(p) {
      applyEffect(p, "poison", 5, 0);
      return null;
    } });
    I("fermented_spider_eye", "发酵蛛眼", { icon: "mcl_potions_spider_eye_fermented" });
    I("glistering_melon_slice", "闪烁的西瓜片", { icon: "mcl_potions_melon_speckled" });
    I("golden_carrot", "金胡萝卜", { icon: "farming_carrot_gold", food: [6, 14.4] });
    I("rabbit_foot", "兔子脚", { icon: "mcl_mobitems_rabbit_foot" });
    if (!ITEMS.sugar) I("sugar", "糖", { icon: "mcl_core_sugar" });
    ITEMS.cauldron.icon = "mcl_cauldrons_cauldron";
    ITEMS.brewing_stand.icon = "mcl_brewing_side";
    if (MOB_DEFS.spider) {
      const old = MOB_DEFS.spider.drops;
      MOB_DEFS.spider.drops = (m) => {
        const d = old(m).slice();
        if (m.lastAttacker && m.lastAttacker.isPlayer) d.push(["spider_eye", rnd(1)]);
        return d;
      };
    }
    Object.assign(SND_MAP, { drink: "mcl_potions_drinking", "potion.break": "mcl_potions_breaking_glass", "bottle.fill": "mcl_potions_bottle_fill", "bottle.pour": "mcl_potions_bottle_pour", "potion.throw": "mcl_throwing_throw", "cow.milk": "mobs_mc_cow_milk" });
  },
  recipes() {
    shaped(["G G", " G "], { G: "glass" }, "glass_bottle", 3);
    shaped([" B ", "CCC"], { B: "blaze_rod", C: "#stone_mat" }, "brewing_stand");
    shaped(["I I", "I I", "III"], { I: "iron_ingot" }, "cauldron");
    shaped(["GGG", "GAG", "GGG"], { G: "gold_ingot", A: "apple" }, "golden_apple");
    shaped(["NNN", "NMN", "NNN"], { N: "gold_nugget", M: "melon_slice" }, "glistering_melon_slice");
    shaped(["NNN", "NCN", "NNN"], { N: "gold_nugget", C: "carrot" }, "golden_carrot");
    shapeless(["spider_eye", "brown_mushroom", "sugar"], "fermented_spider_eye");
    if (!RECIPES.some((r) => r.out === "sugar")) shapeless(["sugar_cane"], "sugar");
  },
  textures() {
    mgInjectStyle();
    for (const n in MG_PI) {
      const info = MG_PI[n];
      ICON_CANVAS.set(n, mgBottleIcon(info.form, mgPotionColor(n)));
    }
    document.documentElement.style.setProperty("--mg-bottle", `url(${mgBottleIcon("drink", null).toDataURL()})`);
    if (PACK_READY && PACK_IMG.mcl_core_lapis) document.documentElement.style.setProperty("--mg-lapis", `url(${window.PACK_TEX.mcl_core_lapis})`);
  },
  tick(game2) {
    const w = game2.world;
    for (const [k, t] of w.tiles) {
      if (t.type !== "brewing_stand") continue;
      const [x, y, z] = k.split(",").map(Number);
      if (!w.isLoaded(x, z)) continue;
      mgTickBrewing(game2, t, x, y, z);
    }
  },
  useBlock(game2, player, hit, held) {
    const w = game2.world;
    if (hit.id === B.brewing_stand) {
      game2.ui.openScreen("brewing", [hit.x, hit.y, hit.z]);
      return true;
    }
    if (hit.id === B.cauldron) {
      const lv = w.getMeta(hit.x, hit.y, hit.z) & 3, pos = new THREE.Vector3(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
      if (!held) return false;
      const set = (l) => w.setMeta(hit.x, hit.y, hit.z, l);
      if (held.id === "water_bucket") {
        set(3);
        if (player.mode === "survival") player.inventory.slots[player.sel] = { id: "bucket", n: 1 };
        game2.audio.play("bucket", pos);
        game2.ui.refresh();
        return true;
      }
      if (held.id === "bucket" && lv === 3) {
        set(0);
        mgSwapHeld(game2, player, "water_bucket");
        game2.audio.play("bucket", pos);
        return true;
      }
      if (held.id === "glass_bottle" && lv > 0) {
        set(lv - 1);
        mgSwapHeld(game2, player, "water_bottle");
        game2.audio.play("bottle.fill", pos);
        return true;
      }
      if (held.id === "water_bottle" && lv < 3) {
        set(lv + 1);
        mgSwapHeld(game2, player, "glass_bottle");
        game2.audio.play("bottle.pour", pos);
        return true;
      }
      return false;
    }
    return false;
  },
  useItem(game2, player, hit, held) {
    if (!held) return false;
    const info = MG_PI[held.id];
    if (held.id === "experience_bottle" || info && info.form !== "drink") return mgThrow(game2, player, held);
    if (held.id === "glass_bottle") {
      const lh = raycastBlocks(game2.world, player.eye(), player.lookDir(), 5, true);
      if (lh && lh.id === B.water) {
        mgSwapHeld(game2, player, "water_bottle");
        game2.audio.play("bottle.fill", new THREE.Vector3(lh.x + 0.5, lh.y + 0.5, lh.z + 0.5));
        return true;
      }
    }
    return false;
  },
  useMob(game2, player, mob, held) {
    if (!held) return false;
    const info = MG_PI[held.id];
    if (held.id === "experience_bottle" || info && info.form !== "drink") return mgThrow(game2, player, held);
    if (held.id === "bucket" && mob.type === "cow" && !mob.small) {
      mgSwapHeld(game2, player, "milk_bucket");
      if (!game2.audio.sfx("cow.milk", mob.pos)) game2.audio.play("bucket", mob.pos);
      return true;
    }
    return false;
  }
});
function mgThrow(game2, player, held) {
  if (player.throwCd && performance.now() < player.throwCd) return true;
  player.throwCd = performance.now() + 250;
  game2.entities.push(new MgThrown(game2, player, held.id));
  game2.audio.play("potion.throw", player.pos);
  player.swing = 1;
  player.consume(1);
  return true;
}
;
"use strict";
const MG_ENCH_COST = {
  protection: [1, 11, 11],
  fire_protection: [10, 8, 8],
  feather_falling: [5, 6, 6],
  blast_protection: [5, 8, 8],
  projectile_protection: [3, 6, 6],
  respiration: [10, 10, 30],
  aqua_affinity: [1, 0, 40],
  thorns: [10, 20, 50],
  depth_strider: [10, 10, 15],
  sharpness: [1, 11, 20],
  smite: [5, 8, 20],
  bane_of_arthropods: [5, 8, 20],
  knockback: [5, 20, 50],
  fire_aspect: [10, 20, 50],
  looting: [15, 9, 50],
  sweeping: [5, 9, 15],
  efficiency: [1, 10, 50],
  silk_touch: [15, 0, 50],
  fortune: [15, 9, 50],
  unbreaking: [5, 8, 50],
  power: [1, 10, 15],
  punch: [12, 20, 25],
  flame: [20, 0, 30],
  infinity: [20, 0, 30],
  mending: [25, 25, 50]
};
const MG_TREASURE = /* @__PURE__ */ new Set(["mending"]);
function mgEnchMin(id, lv) {
  const c = MG_ENCH_COST[id] || [1, 10, 50];
  return c[0] + (lv - 1) * c[1];
}
function mgEnchMax(id, lv) {
  const c = MG_ENCH_COST[id] || [1, 10, 50];
  return mgEnchMin(id, lv) + c[2];
}
function mgConflict(a, b) {
  if (a === b) return false;
  return ENCH_CONFLICT.some((g) => g.includes(a) && g.includes(b));
}
function mgEnchantability(name) {
  const it = ITEMS[name];
  if (!it) return 0;
  if (name === "book" || name === "bow" || name === "crossbow" || name === "fishing_rod" || name === "trident") return 1;
  if (it.armor) return { leather: 15, chainmail: 12, iron: 9, golden: 25, diamond: 10, netherite: 15, turtle: 9 }[it.material] || 9;
  if (it.tool && ["sword", "pickaxe", "axe", "shovel", "hoe"].includes(it.tool.type)) {
    const m = name.split("_")[0];
    return { wooden: 15, stone: 5, iron: 14, golden: 22, diamond: 10, netherite: 15 }[m] || 10;
  }
  if (it.tool && it.tool.type === "mace") return 15;
  return 0;
}
function mgCanEnchant(st) {
  return !!st && !st.ench && mgEnchantability(st.id) > 0;
}
function mgCountShelves(world, x, y, z) {
  let n = 0;
  for (let dy = 0; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    if (Math.abs(dx) < 2 && Math.abs(dz) < 2) continue;
    if (world.getBlock(x + dx, y + dy, z + dz) !== B.bookshelf) continue;
    const mid = world.getBlock(x + Math.trunc(dx / 2), y + dy, z + Math.trunc(dz / 2));
    if (mid === 0 || BLOCKS[mid] && BLOCKS[mid].replaceable && !isLiquid(mid)) n++;
  }
  return Math.min(15, n);
}
const mgRand = (r, n) => Math.floor(r() * n);
function mgPickEnchants(name, level, seed) {
  const r = mulberry32(seed), e = mgEnchantability(name);
  let L = level + 1 + mgRand(r, Math.floor(e / 4) + 1) + mgRand(r, Math.floor(e / 4) + 1);
  L = Math.max(1, Math.round(L * (1 + (r() + r() - 1) * 0.15)));
  const avail = [];
  for (const id in ENCHANTS) {
    if (MG_TREASURE.has(id) || ENCHANTS[id].treasure || ENCHANTS[id].curse) continue;
    if (!enchApplies(name, id)) continue;
    for (let lv = ENCHANTS[id].max; lv >= 1; lv--) if (L >= mgEnchMin(id, lv) && L <= mgEnchMax(id, lv)) {
      avail.push({ id, lv, w: ENCHANTS[id].weight || 1 });
      break;
    }
  }
  const pick = (list) => {
    let tot = 0;
    for (const a of list) tot += a.w;
    let k = r() * tot;
    for (const a of list) {
      k -= a.w;
      if (k < 0) return a;
    }
    return list[list.length - 1];
  };
  const out = [];
  let pool = avail.slice();
  if (pool.length) {
    out.push(pick(pool));
    while (mgRand(r, 50) <= L) {
      const last = out[out.length - 1];
      pool = pool.filter((a) => a.id !== last.id && !mgConflict(a.id, last.id));
      if (!pool.length) break;
      out.push(pick(pool));
      L = Math.floor(L / 2);
    }
  }
  if (name === "book" && out.length > 1) out.splice(mgRand(r, out.length), 1);
  return out;
}
function mgEnchOptions(st, shelves, seed) {
  if (!mgCanEnchant(st)) return [null, null, null];
  const r = mulberry32(seed);
  const base = mgRand(r, 8) + 1 + (shelves >> 1) + mgRand(r, shelves + 1);
  const costs = [Math.max(Math.floor(base / 3), 1), Math.floor(base * 2 / 3) + 1, Math.max(base, shelves * 2)];
  return costs.map((c, i) => {
    if (c < i + 1) return null;
    const list = mgPickEnchants(st.id, c, seed + i + 1);
    if (!list.length) return null;
    const clue = list[mulberry32(seed * 31 + i)() * list.length | 0];
    return { cost: c, list, clue };
  });
}
function mgSeed(p) {
  if (!p.mgEnchSeed) p.mgEnchSeed = Math.random() * 2147483647 | 0 || 1;
  return p.mgEnchSeed;
}
const MG_GLYPHS = "ᔑʖᓵ↸ᒷ⎓⊣⍑╎⋮ꖌꖎᒲリ𝙹!¡ᑑ∷ᓭℸ⚍⍊∴̇/||⨅";
function mgGlyphText(seed) {
  const r = mulberry32(seed), g = [...MG_GLYPHS];
  let s = "";
  const n = 3 + mgRand(r, 3);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 2 + mgRand(r, 4); k++) s += g[mgRand(r, g.length)];
    s += " ";
  }
  return s;
}
function mgEnchantState(ui) {
  const p = ui.g.player, st = ui.mgSlots[0], pos = ui.mgPos;
  const shelves = mgCountShelves(ui.g.world, pos[0], pos[1], pos[2]);
  const seed = mgSeed(p);
  const key = [seed, st && st.id, st && !!st.ench, shelves].join("|");
  if (ui.mgOptKey !== key) {
    ui.mgOptKey = key;
    ui.mgOpts = mgEnchOptions(st, shelves, seed);
  }
  return { shelves, opts: ui.mgOpts };
}
function mgDoEnchant(ui, i) {
  const g = ui.g, p = g.player, st = ui.mgSlots[0], lap = ui.mgSlots[1];
  const { opts } = mgEnchantState(ui), o = opts[i];
  if (!o || !st) return false;
  const surv = p.mode === "survival";
  if (surv && (p.level < o.cost || !lap || lap.n < i + 1)) return false;
  const ench = {};
  for (const e of o.list) ench[e.id] = e.lv;
  if (st.id === "book") ui.mgSlots[0] = { id: "enchanted_book", n: 1, ench };
  else st.ench = ench;
  if (surv) {
    p.level = Math.max(0, p.level - (i + 1));
    lap.n -= i + 1;
    if (lap.n <= 0) ui.mgSlots[1] = null;
  }
  p.mgEnchSeed = 0;
  mgSeed(p);
  g.audio.play("enchant", p.pos);
  const pos = ui.mgPos;
  g.particles.burst(pos[0] + 0.5, pos[1] + 1, pos[2] + 0.5, [180, 120, 255], 20, 1.2);
  ui.refresh();
  return true;
}
SCREENS.enchanting = {
  title: "附魔",
  open(ui, arg) {
    ui.mgSlots = [null, null];
    ui.mgPos = arg;
    ui.mgOptKey = null;
  },
  close(ui) {
    mgReturnSlots(ui);
  },
  render(ui) {
    const p = ui.g.player, { opts } = mgEnchantState(ui), lap = ui.mgSlots[1], surv = p.mode === "survival";
    let h = `<div class="mg-ench"><div class="mg-enchslots">${ui.slotHTML("ench", 0, ui.mgSlots[0])}${ui.slotHTML("ench", 1, ui.mgSlots[1], lap ? "" : "mg-lapis")}</div><div class="mg-opts">`;
    opts.forEach((o, i) => {
      if (!o) {
        h += '<div class="mg-opt off"></div>';
        return;
      }
      const ok = !surv || p.level >= o.cost && lap && lap.n >= i + 1;
      const clue = ENCHANTS[o.clue.id].zh + " " + (ROMAN[o.clue.lv] || o.clue.lv);
      h += `<div class="mg-opt ${ok ? "ok" : "no"}" data-mgopt="${i}" title="${esc(clue)} . . . ？
青金石 ${i + 1} 个，消耗 ${i + 1} 级经验"><span class="lp">${i + 1}</span><span class="gl">${esc(mgGlyphText(ui.g.player.mgEnchSeed + i))}</span><br><span>${esc(clue)} . . . ？</span><span class="lv">${o.cost}</span></div>`;
    });
    return h + "</div></div>";
  },
  after(ui) {
    ui.el.screen.querySelectorAll("[data-mgopt]").forEach((el) => {
      el.addEventListener("mousedown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        mgDoEnchant(ui, +el.dataset.mgopt);
      });
    });
  },
  update(ui) {
    const st = ui.mgSlots[0];
    if (st && st.n > 1) {
      const extra = { id: st.id, n: st.n - 1 };
      st.n = 1;
      if (!ui.cursor) ui.cursor = extra;
      else mgGive(ui.g, extra);
      ui.refresh();
    }
  },
  containers: {
    ench: {
      get: (ui) => ui.mgSlots,
      accept: (ui, i, st) => i === 0 ? mgCanEnchant(st) : st.id === "lapis_lazuli",
      quick: true
    }
  }
};
function mgReturnSlots(ui) {
  if (ui.mgSlots) {
    for (const s of ui.mgSlots) if (s) mgGive(ui.g, s);
  }
  ui.mgSlots = null;
  if (ui.cursor) {
    mgGive(ui.g, ui.cursor);
    ui.cursor = null;
  }
}
const MG_ANVILS = ["anvil", "chipped_anvil", "damaged_anvil"];
function mgRepairMat(name) {
  const it = ITEMS[name];
  if (!it || !it.durability) return null;
  const m = it.armor ? it.material : name.split("_")[0];
  return { wooden: "#planks", stone: "#stone_mat", iron: "iron_ingot", golden: "gold_ingot", diamond: "diamond", netherite: "netherite_ingot", leather: "leather", chainmail: "iron_ingot", turtle: "turtle_scute" }[m] || null;
}
function mgEnchMult(id, fromBook) {
  const w = ENCHANTS[id] ? ENCHANTS[id].weight || 1 : 1;
  const m = w >= 10 ? 1 : w >= 5 ? 2 : w >= 2 ? 4 : 8;
  return fromBook ? Math.max(1, m >> 1) : m;
}
function mgAnvilResult(ui) {
  const [L, R] = ui.mgSlots || [];
  if (!L) return null;
  const p = ui.g.player, itL = ITEMS[L.id];
  const out = Object.assign({}, L, { n: 1, ench: L.ench ? Object.assign({}, L.ench) : void 0 });
  let cost = 0, mat = 0, renameOnly = !R;
  if (R) {
    const isBook = R.id === "enchanted_book" && R.ench;
    const matName = mgRepairMat(L.id);
    if (matName && tagMatch(matName, R.id) && L.dmg > 0) {
      let dmg = L.dmg;
      const per = Math.floor(itL.durability / 4);
      while (dmg > 0 && mat < R.n) {
        dmg = Math.max(0, dmg - per);
        mat++;
        cost++;
      }
      out.dmg = dmg || void 0;
    } else if ((R.id === L.id || isBook) && (L.id !== "enchanted_book" || isBook)) {
      if (itL.durability && !isBook && R.id === L.id && (L.dmg || 0) > 0) {
        const max = itL.durability, rem = max - (L.dmg || 0) + (max - (R.dmg || 0)) + Math.floor(max * 0.12);
        out.dmg = Math.max(0, max - rem) || void 0;
        cost += 2;
      }
      let any = false, bad = false;
      const res = out.ench || {};
      for (const id in R.ench || {}) {
        if (L.id !== "enchanted_book" && !enchApplies(L.id, id)) {
          bad = true;
          continue;
        }
        if (Object.keys(res).some((k) => mgConflict(k, id))) {
          cost += 1;
          bad = true;
          continue;
        }
        const a = res[id] || 0, b = R.ench[id], max = ENCHANTS[id] ? ENCHANTS[id].max : 5;
        const lv = a === b ? Math.min(a + 1, max) : Math.max(a, b);
        res[id] = lv;
        any = true;
        cost += lv * mgEnchMult(id, isBook);
      }
      if (Object.keys(res).length) out.ench = res;
      if (bad && !any && !cost) return null;
      if (!any && !cost) return null;
    } else return null;
  }
  const curName = L.name || (itL ? itL.zh : L.id), want = (ui.mgName || "").trim();
  if (want && want !== curName) {
    out.name = want;
    cost += 1;
  } else if (!want && L.name) {
    delete out.name;
    cost += 1;
  } else if (renameOnly) return null;
  if (cost <= 0) return null;
  let total = cost + (L.rc || 0) + (R ? R.rc || 0 : 0);
  if (renameOnly && total >= 40) total = 39;
  out.rc = Math.max(L.rc || 0, R ? R.rc || 0 : 0) * 2 + 1;
  if (!out.ench || !Object.keys(out.ench).length) delete out.ench;
  if (!out.dmg) delete out.dmg;
  return { out, cost: total, mat, tooExpensive: total >= 40 && p.mode !== "creative" };
}
function mgAnvilTake(ui, i, shift) {
  const g = ui.g, p = g.player, r = mgAnvilResult(ui);
  if (!r || r.tooExpensive) return null;
  if (!shift && ui.cursor) return null;
  const surv = p.mode === "survival";
  if (surv && p.level < r.cost) return null;
  if (surv) p.level -= r.cost;
  const R = ui.mgSlots[1];
  ui.mgSlots[0] = null;
  if (R) {
    if (r.mat) {
      R.n -= r.mat;
      if (R.n <= 0) ui.mgSlots[1] = null;
    } else ui.mgSlots[1] = null;
  }
  ui.mgName = "";
  ui.mgLastL = null;
  const pos = ui.mgPos, w = g.world, id = w.getBlock(pos[0], pos[1], pos[2]), k = MG_ANVILS.indexOf(BLOCKS[id] ? BLOCKS[id].name : "");
  const v = new THREE.Vector3(pos[0] + 0.5, pos[1] + 0.5, pos[2] + 0.5);
  if (surv && k >= 0 && Math.random() < 0.12) {
    if (k === 2) {
      w.setBlock(pos[0], pos[1], pos[2], 0);
      g.audio.play("anvil.break", v);
    } else w.setBlock(pos[0], pos[1], pos[2], B[MG_ANVILS[k + 1]], w.getMeta(pos[0], pos[1], pos[2]));
  }
  g.audio.play("anvil.use", v);
  if (shift) {
    mgGive(g, r.out);
    return null;
  }
  return r.out;
}
SCREENS.anvil = {
  title: "修复和命名",
  open(ui, arg) {
    ui.mgSlots = [null, null];
    ui.mgPos = arg;
    ui.mgName = "";
    ui.mgLastL = null;
  },
  close(ui) {
    mgReturnSlots(ui);
  },
  render(ui) {
    const L = ui.mgSlots[0];
    if (L !== ui.mgLastL) {
      ui.mgLastL = L;
      ui.mgName = L ? L.name || ITEMS[L.id].zh : "";
    }
    const r = mgAnvilResult(ui), p = ui.g.player;
    let cost = "";
    if (r) cost = r.tooExpensive ? '<div class="mg-cost bad">过于昂贵！</div>' : `<div class="mg-cost ${p.mode === "survival" && p.level < r.cost ? "bad" : ""}">经验等级花费：${r.cost}</div>`;
    else cost = '<div class="mg-cost"></div>';
    return `<input id="mg-name" maxlength="50" placeholder="${L ? "" : "放入物品后可改名"}" value="${esc(ui.mgName || "")}" ${L ? "" : "disabled"}>
      <div class="mg-anvil">${ui.slotHTML("anvil", 0, L)}<span class="mg-plus">+</span>${ui.slotHTML("anvil", 1, ui.mgSlots[1])}<div class="arrow"></div>${ui.slotHTML("anvilout", 0, r && !r.tooExpensive ? r.out : null, "big")}</div>${cost}`;
  },
  after(ui) {
    const inp = document.getElementById("mg-name");
    if (!inp) return;
    inp.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Escape" || e.key === "Enter") inp.blur();
    });
    inp.addEventListener("input", () => {
      ui.mgName = inp.value;
      ui.mgRefocus = inp.selectionStart;
      ui.renderScreen();
    });
    if (ui.mgRefocus !== void 0 && ui.mgRefocus !== null) {
      inp.focus();
      inp.setSelectionRange(ui.mgRefocus, ui.mgRefocus);
      ui.mgRefocus = null;
    }
  },
  containers: {
    anvil: { get: (ui) => ui.mgSlots, quick: true },
    anvilout: { get: (ui) => {
      const r = mgAnvilResult(ui);
      return [r && !r.tooExpensive ? r.out : null];
    }, output: true, take: mgAnvilTake }
  }
};
function mgGrindResult(ui) {
  const [a, b] = ui.mgSlots || [];
  let out = null, src = [];
  if (a && b) {
    const it = ITEMS[a.id];
    if (a.id !== b.id || !it.durability) return null;
    const max = it.durability, rem = max - (a.dmg || 0) + (max - (b.dmg || 0)) + Math.floor(max * 0.05);
    out = { id: a.id, n: 1 };
    const d = Math.max(0, max - rem);
    if (d) out.dmg = d;
    if (a.name) out.name = a.name;
    src = [a, b];
  } else {
    const s = a || b;
    if (!s || !s.ench) return null;
    out = { id: s.id === "enchanted_book" ? "book" : s.id, n: 1 };
    if (s.dmg) out.dmg = s.dmg;
    if (s.name) out.name = s.name;
    src = [s];
  }
  let xp = 0;
  for (const s of src) for (const id in s.ench || {}) xp += mgEnchMin(id, s.ench[id]);
  return { out, xp };
}
function mgGrindTake(ui, i, shift) {
  const g = ui.g, r = mgGrindResult(ui);
  if (!r) return null;
  if (!shift && ui.cursor) return null;
  ui.mgSlots[0] = ui.mgSlots[1] = null;
  if (r.xp > 0) {
    const j = Math.ceil(r.xp / 2);
    g.player.addXp(j + Math.floor(Math.random() * j));
  }
  const pos = ui.mgPos;
  g.audio.play("grindstone.use", new THREE.Vector3(pos[0] + 0.5, pos[1] + 0.5, pos[2] + 0.5));
  if (shift) {
    mgGive(g, r.out);
    return null;
  }
  return r.out;
}
SCREENS.grindstone = {
  title: "修复和祛魔",
  open(ui, arg) {
    ui.mgSlots = [null, null];
    ui.mgPos = arg;
  },
  close(ui) {
    mgReturnSlots(ui);
  },
  render(ui) {
    const r = mgGrindResult(ui);
    return `<div class="mg-grind"><div>${ui.slotHTML("grind", 0, ui.mgSlots[0])}</div><div style="grid-row:span 2" class="arrow"></div><div style="grid-row:span 2">${ui.slotHTML("grindout", 0, r ? r.out : null, "big")}</div><div>${ui.slotHTML("grind", 1, ui.mgSlots[1])}</div></div>`;
  },
  containers: {
    grind: { get: (ui) => ui.mgSlots, accept: (ui, i, st) => !!(ITEMS[st.id] && (ITEMS[st.id].durability || st.ench)), quick: true },
    grindout: { get: (ui) => {
      const r = mgGrindResult(ui);
      return [r ? r.out : null];
    }, output: true, take: mgGrindTake }
  }
};
function mgAnvilBoxes(meta, nb, id) {
  const p = MG_P, def = BLOCKS[id], top = def.anvilTop;
  const T = { tex: (f) => f === 2 ? TEX[top] : TEX.mcl_anvils_anvil_base };
  const Tb = { tex: (f) => TEX.mcl_anvils_anvil_base };
  const raw = [[2, 0, 2, 14, 4, 14, Tb], [4, 4, 3, 12, 5, 13, Tb], [6, 5, 4, 10, 10, 12, Tb], [3, 10, 0, 13, 16, 16, T]];
  return raw.map(([a, b, c, d, e, f, x]) => !(meta & 1) ? [c * p, b * p, a * p, f * p, e * p, d * p, x] : [a * p, b * p, c * p, d * p, e * p, f * p, x]);
}
function mgGrindBoxes(meta) {
  const p = MG_P;
  const wheel = { tex: (f) => f === 2 || f === 3 ? TEX.grindstone_top : f < 2 ? TEX.grindstone_side : TEX.grindstone_front, uv: (f) => f < 2 ? [2, 0, 14, 12] : f < 4 ? [4, 2, 12, 14] : [4, 0, 12, 12] };
  const leg = { tex: () => TEX.spruce_planks };
  const raw = [[4, 4, 2, 12, 16, 14, wheel], [2, 0, 6, 4, 12, 10, leg], [12, 0, 6, 14, 12, 10, leg], [2, 7, 5, 4, 13, 11, leg], [12, 7, 5, 14, 13, 11, leg]];
  return raw.map(([a, b, c, d, e, f, x]) => meta & 1 ? [c * p, b * p, a * p, f * p, e * p, d * p, x] : [a * p, b * p, c * p, d * p, e * p, f * p, x]);
}
const MG_BOOKS = /* @__PURE__ */ new Map();
function mgBookMesh() {
  const g = new THREE.Group();
  const cover = new THREE.MeshBasicMaterial({ color: 7027486 }), page = new THREE.MeshBasicMaterial({ color: 15788752 });
  const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.4), cover), r = l.clone();
  const pl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.36), page), pr = pl.clone();
  const L = new THREE.Group(), R = new THREE.Group();
  l.position.x = -0.15;
  pl.position.set(-0.14, 0.035, 0);
  L.add(l, pl);
  r.position.x = 0.15;
  pr.position.set(0.14, 0.035, 0);
  R.add(r, pr);
  g.add(L, R);
  g.userData = { L, R, mats: [cover, page] };
  return g;
}
function mgUpdateBooks(game2, dt) {
  const p = game2.player, w = game2.world;
  game2.mgBookScan = (game2.mgBookScan || 0) - dt;
  if (game2.mgBookScan <= 0) {
    game2.mgBookScan = 1;
    const seen = /* @__PURE__ */ new Set(), px2 = Math.floor(p.pos.x), py = Math.floor(p.pos.y), pz = Math.floor(p.pos.z);
    for (let x = px2 - 10; x <= px2 + 10; x++) for (let z = pz - 10; z <= pz + 10; z++) for (let y = py - 5; y <= py + 5; y++) {
      if (w.getBlock(x, y, z) !== B.enchanting_table) continue;
      const k = x + "," + y + "," + z;
      seen.add(k);
      if (!MG_BOOKS.has(k)) {
        const m = mgBookMesh();
        m.position.set(x + 0.5, y + 1.1, z + 0.5);
        game2.scene.add(m);
        MG_BOOKS.set(k, { m, y, t: Math.random() * 6, w });
      }
    }
    for (const [k, b] of MG_BOOKS) if (!seen.has(k) || b.w !== w) {
      game2.scene.remove(b.m);
      MG_BOOKS.delete(k);
    }
  }
  for (const b of MG_BOOKS.values()) {
    b.t += dt;
    const m = b.m, d = Math.hypot(p.pos.x - m.position.x, p.pos.z - m.position.z), near = d < 3;
    m.position.y = b.y + 1.15 + 0.05 * Math.sin(b.t * 2);
    const yawT = near ? Math.atan2(p.pos.x - m.position.x, p.pos.z - m.position.z) : b.t * 0.6;
    m.rotation.y = yawT + Math.PI / 2;
    const open = near ? 1.1 : 0.15;
    const u = m.userData;
    u.open = (u.open || 0) + (open - (u.open || 0)) * Math.min(1, dt * 4);
    u.L.rotation.z = u.open * 0.5;
    u.R.rotation.z = -u.open * 0.5;
    m.rotation.x = -0.3;
    const lt = Math.max(0.35, Math.min(1, (w.skyLight(Math.floor(m.position.x), Math.floor(m.position.y), Math.floor(m.position.z)) - game2.skyDarken) / 15 + 0.3));
    u.mats[0].color.setRGB(0.42 * lt, 0.23 * lt, 0.12 * lt);
    u.mats[1].color.setRGB(0.94 * lt, 0.92 * lt, 0.82 * lt);
  }
}
FEATURES.push({
  name: "magic_ench",
  blocks() {
    defBlock("enchanting_table", "附魔台", { shape: "boxes", boxes: () => [[0, 0, 0, 1, 0.75, 1]], tex: { top: "mcl_enchanting_table_top", side: "mcl_enchanting_table_side", bottom: "mcl_enchanting_table_bottom" }, solid: true, opaque: false, hard: 5, tool: "pickaxe", tier: 1, emit: 7, blast: 1200 });
    const zh = ["Anvil", "开裂的Anvil", "损坏的Anvil"];
    MG_ANVILS.forEach((n, i) => defBlock(n, zh[i], { shape: "boxes", boxes: mgAnvilBoxes, anvilTop: "mcl_anvils_anvil_top_damaged_" + i, tex: { all: "mcl_anvils_anvil_base", front: "mcl_anvils_anvil_base" }, texNames: ["mcl_anvils_anvil_base", "mcl_anvils_anvil_top_damaged_" + i], solid: true, opaque: false, hard: 5, tool: "pickaxe", tier: 1, blast: 1200, gravity: true, sound: "metal" }));
    defBlock("grindstone", "砂轮", { shape: "boxes", boxes: mgGrindBoxes, tex: { all: "grindstone_side", front: "grindstone_front" }, texNames: ["grindstone_side", "grindstone_top", "grindstone_front"], solid: true, opaque: false, hard: 2, tool: "pickaxe", tier: 1, sound: "stone" });
  },
  items() {
    defItem("enchanted_book", "附魔书", { icon: "mcl_enchanting_book_enchanted", stack: 1, glint: true, desc: "可在Anvil上为物品附魔" });
    Object.assign(SND_MAP, { "anvil.use": "default_place_node_metal", "anvil.break": "default_dig_metal", "grindstone.use": "default_dig_cracky" });
  },
  recipes() {
    shaped([" B ", "DOD", "OOO"], { B: "book", D: "diamond", O: "obsidian" }, "enchanting_table");
    shaped(["BBB", " I ", "III"], { B: "iron_block", I: "iron_ingot" }, "anvil");
    shaped(["SPS", "L L"], { S: "stick", P: "stone_slab", L: "#planks" }, "grindstone");
  },
  useBlock(game2, player, hit) {
    const def = BLOCKS[hit.id];
    if (hit.id === B.enchanting_table) {
      game2.ui.openScreen("enchanting", [hit.x, hit.y, hit.z]);
      return true;
    }
    if (MG_ANVILS.includes(def.name)) {
      game2.ui.openScreen("anvil", [hit.x, hit.y, hit.z]);
      return true;
    }
    if (hit.id === B.grindstone) {
      game2.ui.openScreen("grindstone", [hit.x, hit.y, hit.z]);
      return true;
    }
    return false;
  },
  frame(game2, dt) {
    if (game2.state === "playing" || game2.state === "screen") mgUpdateBooks(game2, dt);
  },
  save(game2) {
    return { seed: game2.player ? game2.player.mgEnchSeed || 0 : 0 };
  },
  load(game2, d) {
    if (d && d.seed && game2.player) game2.player.mgEnchSeed = d.seed;
  }
});
;
"use strict";
const END = {
  state: null,
  metaId: null,
  defaults() {
    return { killed: false, everKilled: false, hp: 200, crystals: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], pending: false, placed: [], respawnT: 0 };
  }
};
const END_S = 62;
const DIRV = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const STAIR_UP = [2, 3, 0, 1];
const CHEST_FACE = { "0,1": 0, "-1,0": 1, "0,-1": 2, "1,0": 3 };
const dirIndex = (vx, vz) => DIRV.findIndex((v) => v[0] === vx && v[1] === vz);
const SH_CACHE = /* @__PURE__ */ new Map();
function strongholdList(seed) {
  if (SH_CACHE.has(seed)) return SH_CACHE.get(seed);
  const r = mulberry32(hash3(seed, 7771, 31, 1717)), list = [];
  const ring = (n, d0, d1) => {
    const base = r() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = base + i * Math.PI * 2 / n + (r() - 0.5) * 0.6, d = d0 + r() * (d1 - d0);
      list.push({ x: Math.round(Math.cos(a) * d), z: Math.round(Math.sin(a) * d), y: 24 + Math.floor(r() * 10), layout: null });
    }
  };
  ring(3, 640, 1150);
  ring(6, 1450, 1950);
  SH_CACHE.set(seed, list);
  return list;
}
function mkPiece(kind, ox, oy, oz, d, f0, f1, u0, u1, y0, y1, gen, extra) {
  const [dx, dz] = DIRV[d], ux = -dz, uz = dx;
  const xs = [ox + f0 * dx + u0 * ux, ox + f1 * dx + u1 * ux], zs = [oz + f0 * dz + u0 * uz, oz + f1 * dz + u1 * uz];
  return Object.assign({
    kind,
    ox,
    oy,
    oz,
    d,
    dx,
    dz,
    ux,
    uz,
    f0,
    f1,
    u0,
    u1,
    y0,
    y1,
    gen,
    minX: Math.min(xs[0], xs[1]) - 1,
    maxX: Math.max(xs[0], xs[1]) + 1,
    minZ: Math.min(zs[0], zs[1]) - 1,
    maxZ: Math.max(zs[0], zs[1]) + 1
  }, extra || {});
}
const BRICK = -1;
function shellAndCarve(pc, put, cf0, cf1, cu, cy0, cy1) {
  for (let f = pc.f0; f <= pc.f1; f++) for (let u = pc.u0; u <= pc.u1; u++) for (let y = pc.y0; y <= pc.y1; y++) put(f, y, u, BRICK, 0, 0);
  for (let f = cf0; f <= cf1; f++) for (let u = -cu; u <= cu; u++) for (let y = cy0; y <= cy1; y++) put(f, y, u, 0, 0, 1);
}
function genCorridor(pc, put) {
  shellAndCarve(pc, put, pc.f0 - 1, pc.f1 + 1, 1, 1, 3);
  if (pc.chest) put(pc.chest, 1, 1, B.chest, CHEST_FACE[-pc.ux + "," + -pc.uz], 2, "corridor");
}
function genRoom(pc, put) {
  shellAndCarve(pc, put, pc.f0 + 1, pc.f1 - 1, pc.u1 - 1, pc.y0 + 1, pc.y1 - 1);
}
function genHub(pc, put) {
  genRoom(pc, put);
  for (let y = 1; y <= 5; y++) put(0, y, 0, BRICK, 0, 2);
  for (const [f, u] of [[-3, -3], [-3, 3], [3, -3], [3, 3]]) put(f, 1, u, B.torch, 0, 2);
}
function genStairs(pc, put) {
  for (let f = pc.f0; f <= pc.f1; f++) for (let u = -2; u <= 2; u++) for (let y = -4; y <= 4; y++) put(f, y, u, BRICK, 0, 0);
  const back = (pc.d + 2) % 4;
  for (let g = 0; g <= 6; g++) {
    const f = pc.f0 + g, k = Math.min(g, 4);
    for (let u = -1; u <= 1; u++) {
      for (let y = g < 4 ? 1 - k : -3; y <= 3; y++) put(f, y, u, 0, 0, 1);
      if (g < 4) put(f, -k, u, B.stone_brick_stairs, STAIR_UP[back], 2);
    }
  }
  for (let u = -1; u <= 1; u++) for (let y = -3; y <= -1; y++) put(pc.f1 + 1, y, u, 0, 0, 1);
}
function genLibrary(pc, put) {
  genRoom(pc, put);
  const F = pc.f0;
  for (let g = 1; g <= 13; g++) for (let y = 1; y <= 4; y++) for (const u of [-4, 4]) put(F + g, y, u, g % 4 === 0 ? B.oak_planks : B.bookshelf, 0, 2);
  for (let g = 3; g <= 11; g++) if (g !== 7) for (let y = 1; y <= 3; y++) for (const u of [-2, 2]) put(F + g, y, u, B.bookshelf, 0, 2);
  for (let u = -3; u <= 3; u++) for (let y = 1; y <= 4; y++) if (u !== 0 || y > 1) put(F + 13, y, u, B.bookshelf, 0, 2);
  put(F + 13, 1, 0, B.chest, CHEST_FACE[-pc.dx + "," + -pc.dz], 2, "library");
  for (const g of [3, 11]) for (const u of [-2, 2]) put(F + g, 4, u, B.torch, 0, 2);
}
function genPrison(pc, put) {
  genRoom(pc, put);
  const F = pc.f0, bars = B.iron_bars;
  for (let g = 1; g <= 9; g++) for (let y = 1; y <= 3; y++) for (const u of [-1, 1]) {
    const door = (g === 2 || g === 6) && y <= 2;
    if (!door) put(F + g, y, u, bars !== void 0 ? bars : y === 2 && g % 2 ? 0 : BRICK, 0, 2);
  }
  for (const g of [4, 8]) for (let y = 1; y <= 3; y++) for (const u of [-3, -2, 2, 3]) put(F + g, y, u, BRICK, 0, 2);
  put(F + 1, 1, 0, B.torch, 0, 2);
}
function genStore(pc, put) {
  genRoom(pc, put);
  put(pc.f0 + 7, 1, 0, B.chest, CHEST_FACE[-pc.dx + "," + -pc.dz], 2, "corridor");
  put(pc.f0 + 4, 1, -3, B.torch, 0, 2);
  put(pc.f0 + 4, 1, 3, B.torch, 0, 2);
  for (let y = 1; y <= 4; y++) {
    put(pc.f0 + 4, y, 0, BRICK, 0, 2);
  }
}
function genPortalRoom(pc, put, seed) {
  genRoom(pc, put);
  const F = pc.f0;
  const fwd = pc.d, back = (pc.d + 2) % 4, uPos = dirIndex(pc.ux, pc.uz), uNeg = (uPos + 2) % 4;
  for (let u = -1; u <= 1; u++) {
    put(F + 4, 1, u, B.stone_brick_stairs, STAIR_UP[fwd], 2);
    put(F + 5, 1, u, BRICK, 0, 2);
    put(F + 5, 2, u, B.stone_brick_stairs, STAIR_UP[fwd], 2);
  }
  for (let g = 6; g <= 12; g++) for (let u = -3; u <= 3; u++) for (let y = 1; y <= 2; y++) put(F + g, y, u, BRICK, 0, 2);
  for (let g = 8; g <= 10; g++) for (let u = -1; u <= 1; u++) put(F + g, 2, u, B.lava, 0, 3);
  const frame = (g, u, face) => put(F + g, 3, u, B.end_portal_frame, face, 3, "frame");
  for (let u = -1; u <= 1; u++) {
    frame(7, u, fwd);
    frame(11, u, back);
  }
  for (let g = 8; g <= 10; g++) {
    frame(g, -2, uPos);
    frame(g, 2, uNeg);
  }
  for (const [g, u] of [[2, -3], [2, 3], [13, -3], [13, 3]]) put(F + g, 1, u, B.torch, 0, 2);
}
function strongholdLayout(sh2, seed) {
  if (sh2.layout) return sh2.layout;
  const r = mulberry32(hash3(seed, sh2.x, 9191, sh2.z));
  const X = sh2.x, Y = sh2.y, Z = sh2.z, P = [];
  P.push(mkPiece("hub", X, Y, Z, 2, -5, 5, -5, 5, 0, 6, genHub));
  const dirs = [0, 1, 2, 3], kinds = ["portal", "library", "prison", "store"];
  for (let i = 3; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  let portal = null;
  for (let i = 0; i < 4; i++) {
    const d = dirs[i], kind = kinds[i], L = 6 + Math.floor(r() * 10);
    const chest = r() < 0.5 ? 6 + Math.floor(L / 2) : 0;
    P.push(mkPiece("corridor", X, Y, Z, d, 6, 5 + L, -2, 2, 0, 4, genCorridor, { chest }));
    let f = 6 + L;
    if (kind === "portal") {
      P.push(mkPiece("stairs", X, Y, Z, d, f, f + 6, -2, 2, -4, 4, genStairs));
      f += 7;
      const pc = mkPiece("portal", X, Y - 4, Z, d, f, f + 15, -5, 5, 0, 7, genPortalRoom);
      P.push(pc);
      portal = [X + (f + 9) * pc.dx, Y - 4 + 3, Z + (f + 9) * pc.dz];
    } else if (kind === "library") P.push(mkPiece("library", X, Y, Z, d, f, f + 14, -5, 5, 0, 6, genLibrary));
    else if (kind === "prison") P.push(mkPiece("prison", X, Y, Z, d, f, f + 10, -4, 4, 0, 5, genPrison));
    else P.push(mkPiece("store", X, Y, Z, d, f, f + 8, -4, 4, 0, 5, genStore));
  }
  sh2.layout = { pieces: P, portal };
  sh2.portal = portal;
  return sh2.layout;
}
function strongholdPortals(seed) {
  return strongholdList(seed).map((sh2) => strongholdLayout(sh2, seed).portal);
}
function nearestStronghold(seed, x, z) {
  let best = null, bd = Infinity;
  for (const p of strongholdPortals(seed)) {
    const d = Math.hypot(p[0] - x, p[2] - z);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best ? { pos: best, dist: Math.round(bd) } : null;
}
const SH_LOOT = {
  corridor: ["ender_pearl", "ender_pearl", "bread", "apple", "iron_ingot", "gold_ingot", "redstone", "coal", "diamond", "iron_pickaxe", "iron_sword"],
  library: ["book", "book", "paper", "paper", "apple", "enchanted_book", "book"]
};
function shLoot(kind, seed, x, y, z) {
  const r = mulberry32(hash3(seed, x, y * 7 + 3, z)), items = new Array(27).fill(null);
  const pool = SH_LOOT[kind].filter((n) => ITEMS[n]);
  for (let i = 0; i < 6 && pool.length; i++) {
    const n = pool[Math.floor(r() * pool.length)], max = ITEMS[n].stack > 1 ? 3 : 1;
    items[Math.floor(r() * 27)] = { id: n, n: 1 + Math.floor(r() * max) };
  }
  return items;
}
function genStrongholdChunk(world, ch) {
  const bx = ch.cx * 16, bz = ch.cz * 16, seed = world.seed;
  for (const sh2 of strongholdList(seed)) {
    if (Math.abs(sh2.x - bx - 8) > 100 || Math.abs(sh2.z - bz - 8) > 100) continue;
    const L = strongholdLayout(sh2, seed), ops = [];
    for (const pc of L.pieces) {
      if (pc.maxX < bx || pc.minX > bx + 15 || pc.maxZ < bz || pc.minZ > bz + 15) continue;
      pc.gen(pc, (f, y, u, id, meta, prio, tag) => {
        const wx = pc.ox + f * pc.dx + u * pc.ux, wz = pc.oz + f * pc.dz + u * pc.uz, wy = pc.oy + y;
        if (wx < bx || wx > bx + 15 || wz < bz || wz > bz + 15 || wy < 1 || wy >= CH - 1) return;
        ops.push([prio, wx, wy, wz, id, meta, tag]);
      }, seed);
    }
    if (!ops.length) continue;
    ops.sort((a, b) => a[0] - b[0]);
    for (const [, wx, wy, wz, id0, meta0, tag] of ops) {
      let id = id0, meta = meta0 || 0;
      if (id === BRICK) {
        const r = rand3(seed ^ 20817, wx, wy, wz);
        id = r < 0.15 ? B.mossy_stone_bricks : r < 0.3 && B.cracked_stone_bricks !== void 0 ? B.cracked_stone_bricks : B.stone_bricks;
      }
      if (tag === "frame" && rand3(seed ^ 32382, wx, wy, wz) < 0.1) meta |= 4;
      const i = idx3(wx - bx, wy, wz - bz);
      ch.blocks[i] = id;
      ch.meta[i] = meta;
      if (tag === "corridor" || tag === "library") {
        const k = wx + "," + wy + "," + wz;
        if (!world.tiles.has(k)) world.tiles.set(k, { type: "chest", items: shLoot(tag, seed, wx, wy, wz) });
      }
    }
  }
}
const END_NOISE = /* @__PURE__ */ new Map();
function endNoise(seed) {
  if (!END_NOISE.has(seed)) END_NOISE.set(seed, new Noise(seed + 777));
  return END_NOISE.get(seed);
}
function endIsland(nz, wx, wz) {
  const r = Math.hypot(wx + 0.5, wz + 0.5);
  const R = 89 + nz.n2(wx / 45, wz / 45) * 7 + nz.n2(wx / 17, wz / 17) * 2;
  if (r >= R) return null;
  const f = r / R;
  let top = 61 + nz.n2(wx / 30 + 40, wz / 30) * 2 - f * f * f * 5;
  top = Math.round(lerp(END_S, top, smoothstep(6, 14, r)));
  const depth = 2 + 18 * Math.sqrt(1 - f * f) * (0.8 + 0.2 * nz.n2(wx / 9, wz / 9));
  return [Math.round(top - depth), top];
}
const PILLAR_CACHE = /* @__PURE__ */ new Map();
function pillarList(seed) {
  if (PILLAR_CACHE.has(seed)) return PILLAR_CACHE.get(seed);
  const r = mulberry32(hash3(seed, 4040, 1, 4040)), perm = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = 9; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  const list = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * 2 * i / 10, k = perm[i];
    list.push({ x: Math.floor(Math.cos(a) * 43), z: Math.floor(Math.sin(a) * 43), r: 2 + Math.floor(k / 3), h: 76 + k * 3, caged: k === 1 || k === 2 });
  }
  PILLAR_CACHE.set(seed, list);
  return list;
}
function chorusTree(ch, lx, y, lz, r) {
  const b = ch.blocks, m = ch.meta;
  const set = (x, yy, z, id, meta) => {
    if (x < 0 || x > 15 || z < 0 || z > 15 || yy < 1 || yy >= CH - 1) return false;
    const i = idx3(x, yy, z);
    if (b[i]) return false;
    b[i] = id;
    m[i] = meta || 0;
    return true;
  };
  const h = 2 + Math.floor(r() * 3);
  for (let k = 0; k < h; k++) set(lx, y + k, lz, B.chorus_plant);
  set(lx, y + h, lz, B.chorus_flower, 5);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (r() > 0.45) continue;
    const by = y + 1 + Math.floor(r() * (h - 1));
    if (!set(lx + dx, by, lz + dz, B.chorus_plant)) continue;
    const up = 1 + Math.floor(r() * 2);
    for (let k = 1; k <= up; k++) set(lx + dx, by + k, lz + dz, B.chorus_plant);
    set(lx + dx, by + up + 1, lz + dz, B.chorus_flower, 5);
  }
}
DIM_GEN.end = (world, ch, fromSave) => {
  ch.biome.fill("end");
  if (fromSave) return;
  const nz = endNoise(world.seed), b = ch.blocks, bx = ch.cx * 16, bz = ch.cz * 16, seed = world.seed;
  const ES = B.end_stone, OB = B.obsidian, BR = B.bedrock;
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const wx = bx + x, wz = bz + z, isl = endIsland(nz, wx, wz);
    if (!isl) continue;
    for (let y = Math.max(1, isl[0]); y <= isl[1]; y++) b[idx3(x, y, z)] = ES;
  }
  const CELL = 56;
  for (let gx = Math.floor((bx - 16) / CELL); gx <= Math.floor((bx + 31) / CELL); gx++) for (let gz = Math.floor((bz - 16) / CELL); gz <= Math.floor((bz + 31) / CELL); gz++) {
    const r = mulberry32(hash3(seed, gx, 4321, gz));
    if (r() > 0.45) continue;
    const icx = gx * CELL + 8 + Math.floor(r() * 40), icz = gz * CELL + 8 + Math.floor(r() * 40);
    if (Math.hypot(icx, icz) < 220) continue;
    const rad = 4 + r() * 9, iy = 48 + Math.floor(r() * 14);
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const d = Math.hypot(bx + x - icx, bz + z - icz);
      if (d >= rad) continue;
      const t = d / rad, top = iy + Math.round(1 - t * t * 2), bot = iy - Math.round((1 - t * t) * rad * 0.7);
      for (let y = bot; y <= top; y++) b[idx3(x, y, z)] = ES;
    }
    const lx = icx - bx, lz = icz - bz;
    if (lx >= 0 && lx < 16 && lz >= 0 && lz < 16 && r() < 0.8) {
      let y = CH - 2;
      while (y > 1 && b[idx3(lx, y, lz)] !== ES) y--;
      if (y > 1) chorusTree(ch, lx, y + 1, lz, r);
    }
  }
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const wx = bx + x, wz = bz + z, rr = Math.hypot(wx, wz);
    if (rr < 75 || rand3(seed ^ 49344, wx, 5, wz) > 25e-4) continue;
    const isl = endIsland(nz, wx, wz);
    if (!isl) continue;
    chorusTree(ch, x, isl[1] + 1, z, mulberry32(hash3(seed, wx, 77, wz)));
  }
  for (const p of pillarList(seed)) {
    if (p.x + p.r + 3 < bx || p.x - p.r - 3 > bx + 15 || p.z + p.r + 3 < bz || p.z - p.r - 3 > bz + 15) continue;
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const dx = bx + x - p.x, dz = bz + z - p.z;
      if (dx * dx + dz * dz <= p.r * p.r + p.r * 0.6) for (let y = 40; y <= p.h; y++) b[idx3(x, y, z)] = OB;
      if (dx === 0 && dz === 0) b[idx3(x, p.h + 1, z)] = BR;
      if (p.caged && B.iron_bars !== void 0 && Math.abs(dx) <= 2 && Math.abs(dz) <= 2) {
        for (let y = p.h + 1; y <= p.h + 4; y++) {
          const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
          if (edge || y === p.h + 4) {
            const i = idx3(x, y, z);
            if (!b[i]) b[i] = B.iron_bars;
          }
        }
      }
    }
  }
  if (bx <= 3 && bx + 15 >= -3 && bz <= 3 && bz + 15 >= -3) {
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const wx = bx + x, wz = bz + z, d2 = wx * wx + wz * wz;
      if (d2 > 12.25) continue;
      b[idx3(x, END_S - 1, z)] = BR;
      for (let y = END_S; y <= END_S + 8; y++) b[idx3(x, y, z)] = 0;
      if (d2 > 6.25) {
        b[idx3(x, END_S, z)] = BR;
        b[idx3(x, END_S + 1, z)] = BR;
      }
      if (wx === 0 && wz === 0) for (let y = END_S; y <= END_S + 3; y++) b[idx3(x, y, z)] = BR;
    }
  }
};
function exitPortalCells() {
  const out = [];
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) {
    const d2 = x * x + z * z;
    if (d2 <= 6.25 && d2 > 0) out.push([x, z]);
  }
  return out;
}
;
"use strict";
function endBurst(g, x, y, z, n) {
  for (let i = 0; i < n; i++) g.particles.add(
    x + (Math.random() - 0.5) * 0.8,
    y + Math.random() * 2,
    z + (Math.random() - 0.5) * 0.8,
    (Math.random() - 0.5) * 2,
    (Math.random() - 0.5) * 2,
    (Math.random() - 0.5) * 2,
    Math.random() < 0.5 ? [200, 80, 255] : [120, 40, 180],
    0.6 + Math.random() * 0.6,
    0
  );
}
function endFindSpot(w, e, cx, cy, cz, range) {
  for (let i = 0; i < 24; i++) {
    const x = Math.floor(cx + (Math.random() * 2 - 1) * range), z = Math.floor(cz + (Math.random() * 2 - 1) * range);
    const y0 = Math.floor(cy + (Math.random() * 2 - 1) * Math.min(range, 16));
    if (!w.isLoaded(x, z)) continue;
    for (let y = Math.min(CH - 4, y0 + 8); y >= Math.max(1, y0 - 16); y--) {
      const below = w.getBlock(x, y - 1, z);
      if (!BLOCKS[below].solid || isLiquid(below)) continue;
      if (isLiquid(w.getBlock(x, y, z)) || isLiquid(w.getBlock(x, y + 1, z))) break;
      if (!boxFree(w, x + 0.5, y, z + 0.5, e.w, e.h)) continue;
      return [x + 0.5, y, z + 0.5];
    }
  }
  return null;
}
function endTeleport(e, g, cx, cy, cz, range, sound) {
  const s = endFindSpot(e.world, e, cx, cy, cz, range);
  if (!s) return false;
  endBurst(g, e.pos.x, e.pos.y, e.pos.z, 24);
  g.audio.play(sound || "enderman.tp", e.pos.clone());
  e.pos.set(s[0], s[1], s[2]);
  e.vel.set(0, 0, 0);
  e.fallDist = 0;
  endBurst(g, s[0], s[1], s[2], 24);
  return true;
}
function endBox(mats, w, h, d, base, key, faceDraw, opts) {
  return part(mats, w * 16, h * 16, d * 16, base, key, faceDraw, opts);
}
const END_MODELS = {
  enderman() {
    const root = new THREE.Group(), mats = [], P = { legs: [], arms: [] }, black = [24, 20, 28], legH = 28;
    const body = part(mats, 8, 12, 4, black, "enderman_body");
    body.position.set(0, px(legH + 6), 0);
    root.add(body);
    P.body = body;
    const head = pivot(part(mats, 8, 8, 8, black, "enderman_head", (ctx) => {
      ctx.fillStyle = "#e07cff";
      ctx.fillRect(0, 4, 3, 1);
      ctx.fillRect(5, 4, 3, 1);
      ctx.fillStyle = "#b040e0";
      ctx.fillRect(1, 4, 1, 1);
      ctx.fillRect(6, 4, 1, 1);
    }), 0, legH + 12, 0, 4);
    root.add(head);
    P.head = head;
    for (const s of [-1, 1]) {
      const lg = pivot(part(mats, 2, legH, 2, black, "enderman_leg"), s * 2, legH, 0, -legH / 2);
      root.add(lg);
      P.legs.push(lg);
      const ar = pivot(part(mats, 2, 28, 2, black, "enderman_arm"), s * 5, legH + 11, 0, -13);
      root.add(ar);
      P.arms.push(ar);
    }
    return { root, mats, P };
  },
  endermite() {
    const root = new THREE.Group(), mats = [], c = [80, 70, 96];
    const segs = [[4, 3, 2, 2.5], [6, 4, 5, -1], [3, 3, 1, -4.5]];
    for (const [w, h, d, z] of segs) {
      const m = part(mats, w, h, d, c, "endermite_" + w);
      m.position.set(0, px(h / 2), px(z));
      root.add(m);
    }
    return { root, mats, P: { legs: [], body: root.children[1] } };
  },
  end_crystal() {
    const root = new THREE.Group();
    const cv = document.createElement("canvas");
    cv.width = cv.height = 8;
    const x = cv.getContext("2d"), r = mulberry32(99);
    for (let i = 0; i < 64; i++) {
      const v = 0.75 + r() * 0.5;
      x.fillStyle = `rgb(${220 * v | 0},${120 * v | 0},${230 * v | 0})`;
      x.fillRect(i % 8, i >> 3, 1, 1);
    }
    x.fillStyle = "#ffe0ff";
    x.fillRect(3, 3, 2, 2);
    const t = new THREE.CanvasTexture(cv);
    t.magFilter = THREE.NearestFilter;
    const spin = new THREE.Group();
    spin.position.y = 1.25;
    root.add(spin);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ map: t }));
    const glass = new THREE.MeshBasicMaterial({ color: 15784191, transparent: true, opacity: 0.22, depthWrite: false });
    const edge = new THREE.LineBasicMaterial({ color: 16777215, transparent: true, opacity: 0.85 });
    const shell = (s) => {
      const g = new THREE.Group(), bg = new THREE.BoxGeometry(s, s, s);
      g.add(new THREE.Mesh(bg, glass));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(bg), edge));
      return g;
    };
    const f1 = shell(0.75), f2 = shell(0.95);
    spin.add(core);
    spin.add(f1);
    spin.add(f2);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 1.5), new THREE.MeshBasicMaterial({ color: 3815994 }));
    base.position.y = 0.175;
    root.add(base);
    return { root, mats: [], P: { legs: [], spin, core, f1, f2, base } };
  },
  ender_dragon() {
    const root = new THREE.Group(), mats = [], P = { legs: [], neck: [], tail: [], wings: [], tips: [] };
    const dark = [34, 30, 38], gray = [60, 56, 66];
    const add = (o, x, y, z, par) => {
      o.position.set(x, y, z);
      (par || root).add(o);
      return o;
    };
    P.body = add(endBox(mats, 2.6, 2, 5, dark, "dragon_body"), 0, 2.2, 0);
    for (let i = 0; i < 4; i++) P.neck.push(add(endBox(mats, 0.9, 0.9, 1, dark, "dragon_neck"), 0, 2.6 + i * 0.12, 3 + i * 0.95));
    const head = new THREE.Group();
    add(head, 0, 3.05, 7);
    P.head = head;
    add(endBox(mats, 1.6, 1.2, 1.6, dark, "dragon_head"), 0, 0, 0, head);
    add(endBox(mats, 1.1, 0.6, 1.5, gray, "dragon_snout"), 0, -0.15, 1.5, head);
    const jaw = new THREE.Group();
    add(jaw, 0, -0.5, 0.8, head);
    P.jaw = jaw;
    add(endBox(mats, 1, 0.3, 1.5, gray, "dragon_jaw"), 0, 0, 0.7, jaw);
    const eyeM = new THREE.MeshBasicMaterial({ color: 13656319 });
    for (const s of [-1, 1]) add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.3), eyeM), s * 0.81, 0.2, 0.4, head);
    let tz = -2.5;
    for (let i = 0; i < 9; i++) {
      const s = 0.85 - i * 0.04;
      tz -= s * 1.05;
      P.tail.push(add(endBox(mats, s, s, s, dark, "dragon_tail"), 0, 2.3, tz));
    }
    const memb = new THREE.MeshBasicMaterial({ color: 3156024, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
    mats.push(memb);
    for (const s of [-1, 1]) {
      const wing = new THREE.Group();
      add(wing, s * 1.3, 2.9, 0.6);
      P.wings.push(wing);
      add(endBox(mats, 4.5, 0.35, 0.35, gray, "dragon_bone"), s * 2.25, 0, 0, wing);
      add(new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.05, 3.6), memb), s * 2.25, 0, -1.8, wing);
      const tip = new THREE.Group();
      add(tip, s * 4.5, 0, 0, wing);
      P.tips.push(tip);
      add(endBox(mats, 4, 0.3, 0.3, gray, "dragon_bone"), s * 2, 0, 0, tip);
      add(new THREE.Mesh(new THREE.BoxGeometry(4, 0.05, 3.2), memb), s * 2, 0, -1.6, tip);
    }
    for (const [sx, sz] of [[-1, 1.6], [1, 1.6], [-1, -1.6], [1, -1.6]]) add(endBox(mats, 0.5, 1.1, 0.5, dark, "dragon_leg"), sx * 1, 0.9, sz);
    return { root, mats, P };
  }
};
function endSprite(name, size) {
  return new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: iconTexture(name), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }));
}
class ThrownPearl extends Entity {
  constructor(game2, owner) {
    const e = owner.eye(), d = owner.lookDir();
    super(game2, e.x + d.x * 0.4, e.y + d.y * 0.4 - 0.1, e.z + d.z * 0.4);
    this.owner = owner;
    this.w = 0.1;
    this.h = 0.1;
    this.vel.set(d.x * 28, d.y * 28 + 2, d.z * 28);
    this.mesh = endSprite("ender_pearl", 0.35);
    game2.scene.add(this.mesh);
  }
  update(dt) {
    this.age += dt;
    if (this.age > 20 || this.pos.y < -20) {
      this.dead = true;
      return;
    }
    this.vel.y -= 14 * dt;
    const steps = 4, w = this.world;
    for (let s = 0; s < steps; s++) {
      const nx = this.pos.x + this.vel.x * dt / steps, ny = this.pos.y + this.vel.y * dt / steps, nz = this.pos.z + this.vel.z * dt / steps;
      const id = w.getBlock(Math.floor(nx), Math.floor(ny), Math.floor(nz));
      let hit = id && BLOCKS[id].solid;
      if (!hit) {
        for (const m of this.game.mobs) if (!m.dead && Math.abs(m.pos.x - nx) < m.w + 0.1 && Math.abs(m.pos.z - nz) < m.w + 0.1 && ny > m.pos.y && ny < m.pos.y + m.h) {
          hit = true;
          break;
        }
      }
      if (hit) {
        this.land(Math.floor(ny) !== Math.floor(this.pos.y) && this.vel.y < 0 && id && BLOCKS[id].solid ? Math.floor(ny) + 1 : this.pos.y);
        return;
      }
      this.pos.set(nx, ny, nz);
    }
    if (Math.random() < 0.5) this.game.particles.add(this.pos.x, this.pos.y, this.pos.z, 0, 0, 0, [150, 60, 210], 0.4, 0);
    this.mesh.position.copy(this.pos);
    this.mesh.quaternion.copy(this.game.camera.quaternion);
  }
  land(y) {
    this.dead = true;
    const g = this.game, p = this.owner, w = this.world;
    if (!p.alive || p.world !== w) return;
    let x = this.pos.x, z = this.pos.z;
    for (let k = 0; k < 4 && !boxFree(w, x, y, z, p.w, p.h); k++) y = Math.floor(y) + 1;
    endBurst(g, p.pos.x, p.pos.y, p.pos.z, 16);
    p.pos.set(x, y, z);
    p.vel.set(0, 0, 0);
    p.fallDist = 0;
    endBurst(g, x, y, z, 24);
    g.audio.play("pearl.tp", p.pos.clone());
    if (p.mode === "survival") {
      p.hurtTime = 0;
      p.hurt(5, "fall");
    }
    if (Math.random() < 0.05 && MOB_DEFS.endermite) g.spawnMob("endermite", x, y, z);
  }
}
class EyeOfEnder extends Entity {
  constructor(game2, owner, target) {
    const e = owner.eye();
    super(game2, e.x, e.y - 0.2, e.z);
    const dx = target[0] + 0.5 - e.x, dz = target[2] + 0.5 - e.z, d = Math.hypot(dx, dz) || 1;
    this.dir = [dx / d, dz / d];
    this.reach = Math.min(12, d);
    this.mesh = endSprite("eye_of_ender", 0.4);
    game2.scene.add(this.mesh);
  }
  update(dt) {
    this.age += dt;
    const g = this.game, t = this.age;
    if (t < 1.6) {
      const sp = this.reach / 1.6;
      this.pos.x += this.dir[0] * sp * dt;
      this.pos.z += this.dir[1] * sp * dt;
      this.pos.y += (t < 1 ? 3.2 : 0.6) * dt;
    } else if (t < 2.4) this.pos.y += Math.sin(t * 12) * 0.01;
    else {
      this.vel.y -= 20 * dt;
      this.pos.y += this.vel.y * dt;
      const id = this.world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y), Math.floor(this.pos.z));
      if (id && BLOCKS[id].solid || t > 5) {
        this.dead = true;
        if (Math.random() < 0.2) {
          g.particles.burst(this.pos.x, this.pos.y + 0.3, this.pos.z, [60, 160, 90], 16, 2);
          g.audio.play("dig.glass", this.pos.clone());
        } else {
          const it = g.dropItem(this.pos.x, this.pos.y + 0.6, this.pos.z, "eye_of_ender", 1);
          if (it) it.vel.set(0, 2, 0);
        }
        return;
      }
    }
    g.particles.add(this.pos.x, this.pos.y, this.pos.z, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, [170, 70, 230], 0.6, 0);
    this.mesh.position.copy(this.pos);
    this.mesh.quaternion.copy(g.camera.quaternion);
  }
}
class BreathCloud extends Entity {
  constructor(game2, x, y, z, life) {
    super(game2, x, y, z);
    this.life = life || 8;
    this.rad = 3;
    this.dmgT = 0;
  }
  update(dt) {
    this.age += dt;
    this.dmgT -= dt;
    if (this.age > this.life) {
      this.dead = true;
      return;
    }
    const g = this.game, p = g.player;
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * this.rad;
      g.particles.add(this.pos.x + Math.cos(a) * r, this.pos.y + Math.random() * 0.6, this.pos.z + Math.sin(a) * r, 0, 0.4 + Math.random() * 0.5, 0, Math.random() < 0.5 ? [190, 60, 230] : [230, 120, 255], 0.8, -0.2);
    }
    if (this.dmgT <= 0 && p.alive && Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z) < this.rad && Math.abs(p.pos.y - this.pos.y) < 2.5) {
      this.dmgT = 1;
      p.hurtTime = 0;
      p.hurt(3, "magic");
    }
  }
}
class DragonFireball extends Entity {
  constructor(game2, x, y, z, tx, ty, tz) {
    super(game2, x, y, z);
    const d = new THREE.Vector3(tx - x, ty - y, tz - z).normalize();
    this.vel.copy(d.multiplyScalar(16));
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: packTexture("mobs_mc_dragon_fireball") || null, color: packTexture("mobs_mc_dragon_fireball") ? 16777215 : 11550944, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide }));
    game2.scene.add(this.mesh);
  }
  update(dt) {
    this.age += dt;
    const g = this.game, p = g.player;
    this.pos.addScaledVector(this.vel, dt);
    const id = this.world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y), Math.floor(this.pos.z));
    const hitP = p.alive && Math.hypot(p.pos.x - this.pos.x, p.pos.y + 0.9 - this.pos.y, p.pos.z - this.pos.z) < 1.3;
    if (id && BLOCKS[id].solid || hitP || this.age > 8 || this.pos.y < 0) {
      this.dead = true;
      let y = Math.floor(this.pos.y);
      for (let k = 0; k < 12 && y > 1 && !BLOCKS[this.world.getBlock(Math.floor(this.pos.x), y - 1, Math.floor(this.pos.z))].solid; k++) y--;
      g.entities.push(new BreathCloud(g, this.pos.x, y, this.pos.z, 10));
      g.particles.burst(this.pos.x, this.pos.y, this.pos.z, [200, 80, 255], 30, 3);
      g.audio.play("explode", this.pos.clone());
      if (hitP) {
        p.hurtTime = 0;
        p.hurt(4, "magic");
      }
      return;
    }
    g.particles.add(this.pos.x, this.pos.y, this.pos.z, 0, 0, 0, [170, 60, 220], 0.5, 0);
    this.mesh.position.copy(this.pos);
    this.mesh.quaternion.copy(g.camera.quaternion);
  }
}
class DragonDeathFx extends Entity {
  constructor(game2, x, y, z, yaw, first) {
    super(game2, x, y, z);
    this.first = first;
    this.xpLeft = first ? 12e3 : 500;
    this.xpAcc = 0;
    this.dur = 6;
    const g = new THREE.Group();
    this.model = buildMob("ender_dragon");
    this.model.root.rotation.y = yaw;
    g.add(this.model.root);
    this.rays = new THREE.Group();
    this.rays.position.y = 2.2;
    g.add(this.rays);
    const geo = new THREE.BoxGeometry(0.25, 0.25, 1);
    geo.translate(0, 0, 0.5);
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 2 ? 15773951 : 16777215, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.lookAt(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5));
      m.userData.len = 6 + Math.random() * 10;
      this.rays.add(m);
    }
    this.mesh = g;
    game2.scene.add(g);
  }
  update(dt) {
    this.age += dt;
    const g = this.game, t = this.age / this.dur, p = g.player;
    this.pos.y += dt * 1;
    this.mesh.position.set(this.pos.x + (Math.random() - 0.5) * 0.3 * t, this.pos.y, this.pos.z + (Math.random() - 0.5) * 0.3 * t);
    this.rays.rotation.y += dt * 0.6;
    this.rays.rotation.x += dt * 0.25;
    for (const r of this.rays.children) {
      r.scale.set(1 + t * 4, 1 + t * 4, r.userData.len * Math.min(1, t * 1.6));
      r.material.opacity = 0.75 * (1 - t * 0.6);
    }
    const b = 0.3 + 0.7 * (1 - t);
    for (const m of this.model.mats) m.color.setRGB(b, b, b);
    for (let i = 0; i < 4; i++) g.particles.add(this.pos.x + (Math.random() - 0.5) * 6, this.pos.y + 2 + (Math.random() - 0.5) * 3, this.pos.z + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, Math.random() * 6, (Math.random() - 0.5) * 6, [240, 200, 255], 0.8, 0);
    if (p.alive && g.world.dim === "end") {
      this.xpAcc += this.xpLeft * dt / Math.max(0.1, this.dur - this.age + dt);
      if (this.xpAcc >= 1 && Math.floor(this.age * 4) !== Math.floor((this.age - dt) * 4)) {
        const n = Math.floor(this.xpAcc);
        this.xpAcc -= n;
        this.xpLeft -= n;
        p.addXp(n);
      }
    }
    if (this.age >= this.dur) {
      this.dead = true;
      if (this.xpLeft > 0 && p.alive) p.addXp(Math.floor(this.xpLeft));
      g.particles.burst(this.pos.x, this.pos.y + 2, this.pos.z, [255, 230, 255], 60, 6);
      endFinishDragon(g);
    }
  }
}
MOB_DEFS.enderman = {
  zh: "末影人",
  hp: 40,
  w: 0.3,
  h: 2.9,
  speed: 3,
  hostile: true,
  dmg: 7,
  xp: 5,
  drops: (m) => [["ender_pearl", Math.random() < 0.5 + 0.1 * (m.lootLvl || 0) ? 1 : 0], m.carry ? [BLOCKS[m.carry].name, 1] : null],
  ai: (m, dt, g) => endermanAI(m, dt, g)
};
MOB_DEFS.endermite = { zh: "末影螨", hp: 8, w: 0.2, h: 0.3, speed: 3.2, hostile: true, dmg: 2, arthropod: true, drops: () => [], xp: 3 };
MOB_DEFS.ender_dragon = {
  zh: "末影龙",
  hp: 200,
  w: 2.5,
  h: 3,
  speed: 14,
  hostile: true,
  noDespawn: true,
  fireImmune: true,
  dmg: 10,
  xp: 0,
  drops: () => [],
  ai: (m, dt, g) => dragonAI(m, dt, g),
  onDeath: (m) => {
    const g = m.game, st = END.state;
    if (m.world.dim !== "end" || !st || st.killed) return;
    st.killed = true;
    st.pending = true;
    st.hp = 200;
    const first = !st.everKilled;
    st.everKilled = true;
    g.entities.push(new DragonDeathFx(g, m.pos.x, m.pos.y, m.pos.z, m.yaw, first));
    g.audio.sfx("mobs_mc_wither_spawn", null, 1, 0.7);
    g.ui.chat("末影龙已被击败！");
  }
};
MOB_DEFS.end_crystal = {
  zh: "末地水晶",
  hp: 1,
  w: 1,
  h: 2,
  speed: 0,
  noDespawn: true,
  fireImmune: true,
  xp: 0,
  drops: () => [],
  ai: (m, dt) => {
    const P = m.model.P;
    if (P.spin) {
      P.spin.position.y = 1.25 + Math.sin(m.age * 2) * 0.25;
      P.f1.rotation.set(m.age * 1.3, m.age * 1.7, 0);
      P.f2.rotation.set(-m.age, 0, m.age * 1.1);
      P.core.rotation.y = m.age * 2;
    }
    if (P.base) P.base.visible = !!m.showBase;
    m.vel.set(0, 0, 0);
    return true;
  },
  onDeath: (m, killer) => {
    const g = m.game, st = END.state;
    if (st) {
      if (m.pillar !== void 0) st.crystals[m.pillar] = 0;
      if (m.placedId) st.placed = st.placed.filter((c) => c.id !== m.placedId);
    }
    if (m.silentDeath) return;
    const dragon = g.mobs.find((d) => d.type === "ender_dragon" && !d.dead && d.link === m);
    g.explode(m.pos.x, m.pos.y + 1, m.pos.z, 6);
    if (dragon) {
      dragon.link = null;
      dragon.hurtTime = 0;
      dragon.hurt(10, "explosion", killer && killer.isPlayer ? killer : null);
    }
  }
};
const ENDER_PICKABLE = ["grass_block", "dirt", "sand", "red_sand", "gravel", "clay", "pumpkin", "melon", "dandelion", "poppy", "red_mushroom", "brown_mushroom", "cactus", "moss_block", "mycelium", "netherrack"];
function endermanAI(m, dt, g) {
  const pl = g.player, w = m.world;
  m.tpCd = (m.tpCd || 0) - dt;
  m.wetT = (m.wetT || 0) - dt;
  const dx = pl.pos.x - m.pos.x, dy = pl.pos.y - m.pos.y, dz = pl.pos.z - m.pos.z, dist = Math.hypot(dx, dy, dz);
  const wet = m.inWater || g.isRaining() && w.skyLight(Math.floor(m.pos.x), Math.floor(m.pos.y + m.h), Math.floor(m.pos.z)) >= 15;
  if (wet && m.wetT <= 0) {
    m.wetT = 1;
    m.hurtTime = 0;
    m.hurt(1, "water");
    if (!m.dead) endTeleport(m, g, m.pos.x, m.pos.y, m.pos.z, 32);
    return true;
  }
  if (m.tpPending) {
    m.tpPending = false;
    endTeleport(m, g, m.pos.x, m.pos.y, m.pos.z, 32);
  }
  const target = pl.alive && pl.mode === "survival";
  if (!m.angry && target && dist < 64 && !(pl.armor[0] && pl.armor[0].id === "carved_pumpkin")) {
    const e = pl.eye(), head = new THREE.Vector3(m.pos.x, m.pos.y + m.h - 0.25, m.pos.z), v = head.clone().sub(e), d = v.length();
    if (v.normalize().dot(pl.lookDir()) > 1 - 0.025 / d && g.lineOfSight(e, head)) {
      m.angry = true;
      m.angerT = 30;
      m.stareT = 0.6;
      g.audio.sfx("enderman.say", m.pos, 1, 0.6);
    }
  }
  if (m.angry) {
    m.angerT -= dt;
    if (m.angerT <= 0 || !target || dist > 64) m.angry = false;
  }
  if (m.stareT > 0) m.stareT -= dt;
  m.attacking = !!(m.angry && target);
  if (m.attacking) {
    m.angerT = Math.max(m.angerT, dist < 16 ? 30 : m.angerT);
    if (m.stareT > 0) m.steer(dx, dz, 0, dt);
    else m.steer(dx, dz, 4.6, dt);
    if (dist < 1.6 + m.w && Math.abs(dy) < 2.6 && m.attackCd <= 0) {
      m.attackCd = 1;
      pl.hurt(m.def.dmg, "mob", m);
    }
    if (dist > 12 && m.tpCd <= 0 && Math.random() < dt * 0.8) {
      m.tpCd = 3;
      endTeleport(m, g, pl.pos.x, pl.pos.y, pl.pos.z, 8);
    }
  } else {
    m.wanderT -= dt;
    if (m.wanderT <= 0) {
      m.wanderT = 2 + Math.random() * 6;
      m.moveDir = Math.random() < 0.5 ? null : Math.random() * Math.PI * 2;
    }
    if (m.moveDir !== null && m.moveDir !== void 0) m.steer(Math.sin(m.moveDir), Math.cos(m.moveDir), 1.4, dt);
    else m.steer(0, 0, 0, dt);
    if (m.tpCd <= 0 && Math.random() < dt * 0.02) {
      m.tpCd = 5;
      endTeleport(m, g, m.pos.x, m.pos.y, m.pos.z, 32);
    }
    if (Math.random() < dt * 0.05) endermanCarry(m, g);
  }
  m.physics(dt);
  if (m.carry && !m.carryMesh) {
    const cm = makeBlockMesh(m.carry, 0.42);
    cm.position.set(0, 1.85, 0.45);
    m.mesh.add(cm);
    m.carryMesh = cm;
    m.model.mats.push(cm.material);
  }
  if (!m.carry && m.carryMesh) {
    m.mesh.remove(m.carryMesh);
    m.model.mats = m.model.mats.filter((x) => x !== m.carryMesh.material);
    m.carryMesh = null;
  }
  if (m.model.P.arms && m.carry) m.model.P.arms.forEach((a) => {
    a.rotation.x = -0.9;
  });
  m.screaming = !!m.attacking;
  return true;
}
function endermanCarry(m, g) {
  const w = m.world, x = Math.floor(m.pos.x + Math.sin(m.yaw)), z = Math.floor(m.pos.z + Math.cos(m.yaw)), y = Math.floor(m.pos.y);
  if (!m.carry) {
    for (const yy of [y, y - 1]) {
      const id = w.getBlock(x, yy, z);
      if (id && ENDER_PICKABLE.includes(BLOCKS[id].name) && ITEMS[BLOCKS[id].name]) {
        w.setBlock(x, yy, z, 0);
        m.carry = id;
        return;
      }
    }
  } else if (w.getBlock(x, y, z) === 0 && BLOCKS[w.getBlock(x, y - 1, z)].solid && Math.random() < 0.3) {
    w.setBlock(x, y, z, m.carry);
    m.carry = 0;
  }
}
function dragonAI(m, dt, g) {
  const pl = g.player, w = m.world, S = END_S;
  if (!m.inited) {
    m.inited = true;
    m.phase = "circle";
    m.phaseT = 6 + Math.random() * 6;
    m.ang = Math.atan2(m.pos.z, m.pos.x);
    m.hitCd = 0;
    m.healT = 0;
    m.linkT = 0;
    m.spin = Math.random() < 0.5 ? 1 : -1;
    m.mesh.rotation.order = "YXZ";
    m.breathT = 0;
  }
  m.phaseT -= dt;
  m.hitCd -= dt;
  m.linkT -= dt;
  const canTarget = w.dim === "end" && pl.alive && pl.mode === "survival" && m.distTo(pl) < 160;
  const R = 58;
  let tx, ty, tz, sp = 14, hold = false;
  const circlePt = () => {
    m.ang += m.spin * dt * 14 / R;
    tx = Math.cos(m.ang + m.spin * 0.5) * R;
    tz = Math.sin(m.ang + m.spin * 0.5) * R;
    ty = 86 + Math.sin(m.age * 0.4) * 8;
  };
  switch (m.phase) {
    case "circle":
      circlePt();
      if (m.phaseT <= 0) {
        m.phaseT = 10 + Math.random() * 6;
        if (canTarget) {
          const r = Math.random();
          m.phase = r < 0.4 ? "charge" : r < 0.8 ? "strafe" : "perch";
          m.phaseT = m.phase === "charge" ? 7 : m.phase === "strafe" ? 8 : 20;
        }
      }
      break;
    case "strafe": {
      circlePt();
      const head = new THREE.Vector3(m.pos.x + Math.sin(m.yaw) * 7, m.pos.y + 3, m.pos.z + Math.cos(m.yaw) * 7);
      if (canTarget && m.distTo(pl) < 90 && g.lineOfSight(head, pl.eye())) {
        g.entities.push(new DragonFireball(g, head.x, head.y, head.z, pl.pos.x, pl.pos.y + 1, pl.pos.z));
        g.audio.sfx("dragon.shoot", m.pos);
        m.jawT = 0.6;
        m.phase = "circle";
        m.phaseT = 8 + Math.random() * 8;
      } else if (m.phaseT <= 0) {
        m.phase = "circle";
        m.phaseT = 6;
      }
      break;
    }
    case "charge":
      tx = pl.pos.x;
      ty = pl.pos.y + 0.5;
      tz = pl.pos.z;
      sp = 22;
      if (!canTarget || m.phaseT <= 0) {
        m.phase = "climb";
        m.phaseT = 3;
      }
      break;
    case "climb":
      tx = m.pos.x * 1.4 + Math.sin(m.yaw) * 10;
      tz = m.pos.z * 1.4 + Math.cos(m.yaw) * 10;
      ty = 96;
      sp = 16;
      if (m.phaseT <= 0) {
        m.phase = "circle";
        m.phaseT = 8 + Math.random() * 8;
        m.ang = Math.atan2(m.pos.z, m.pos.x);
      }
      break;
    case "perch": {
      const a = Math.atan2(pl.pos.z, pl.pos.x);
      tx = 0.5 + Math.cos(a) * 4;
      tz = 0.5 + Math.sin(a) * 4;
      ty = S + 3;
      sp = 12;
      if (Math.hypot(tx - m.pos.x, ty - m.pos.y, tz - m.pos.z) < 2) {
        m.phase = "perching";
        m.phaseT = 9;
        m.breathT = 1.5;
      } else if (m.phaseT <= 0 || !canTarget) {
        m.phase = "climb";
        m.phaseT = 3;
      }
      break;
    }
    case "perching": {
      hold = true;
      tx = m.pos.x;
      ty = m.pos.y;
      tz = m.pos.z;
      const want = Math.atan2(pl.pos.x - m.pos.x, pl.pos.z - m.pos.z);
      let dy = want - m.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      m.yaw += dy * Math.min(1, dt * 2);
      m.breathT -= dt;
      if (m.breathT <= 0 && canTarget) {
        m.breathT = 3;
        m.jawT = 1;
        const fx = m.pos.x + Math.sin(m.yaw) * 7, fz = m.pos.z + Math.cos(m.yaw) * 7;
        let y = Math.floor(m.pos.y + 2);
        while (y > 1 && !BLOCKS[w.getBlock(Math.floor(fx), y - 1, Math.floor(fz))].solid) y--;
        g.entities.push(new BreathCloud(g, fx, y, fz, 6));
        g.audio.sfx("dragon.say", m.pos);
      }
      if (m.phaseT <= 0 || !canTarget) {
        m.phase = "climb";
        m.phaseT = 3;
      }
      break;
    }
  }
  if (!w.isLoaded(Math.floor(tx), Math.floor(tz)) || !w.isLoaded(Math.floor(m.pos.x), Math.floor(m.pos.z))) {
    tx = (tx + pl.pos.x) / 2;
    tz = (tz + pl.pos.z) / 2;
  }
  if (hold) {
    m.vel.multiplyScalar(Math.pow(0.05, dt));
  } else {
    const v = new THREE.Vector3(tx - m.pos.x, ty - m.pos.y, tz - m.pos.z), d = v.length();
    if (d > 0.01) v.multiplyScalar(sp / d * Math.min(1, d / 3 + 0.3));
    m.vel.lerp(v, Math.min(1, dt * (m.phase === "charge" ? 2.2 : 1.4)));
  }
  m.pos.addScaledVector(m.vel, dt);
  if (m.pos.y < 30) m.pos.y = 30;
  if (m.pos.y > CH + 20) m.pos.y = CH + 20;
  const hs = Math.hypot(m.vel.x, m.vel.z);
  if (hs > 0.6 && !hold) {
    const want = Math.atan2(m.vel.x, m.vel.z);
    let dy = want - m.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    m.yaw += dy * Math.min(1, dt * 3);
  }
  m.mesh.rotation.x = clamp(-Math.atan2(m.vel.y, hs + 0.01) * 0.6, -0.7, 0.7);
  if (canTarget && m.hitCd <= 0) {
    const c = new THREE.Vector3(m.pos.x, m.pos.y + 1.6, m.pos.z), pc = new THREE.Vector3(pl.pos.x, pl.pos.y + 0.9, pl.pos.z);
    const head = new THREE.Vector3(m.pos.x + Math.sin(m.yaw) * 6, m.pos.y + 3, m.pos.z + Math.cos(m.yaw) * 6);
    if (c.distanceTo(pc) < 3.6 || head.distanceTo(pc) < 2.2) {
      m.hitCd = 1;
      const dmg = m.phase === "charge" ? m.def.dmg : 5;
      pl.hurtTime = 0;
      pl.hurt(dmg, "mob", m);
      const kx = pl.pos.x - m.pos.x, kz = pl.pos.z - m.pos.z, kl = Math.hypot(kx, kz) || 1;
      pl.vel.x += kx / kl * 14;
      pl.vel.z += kz / kl * 14;
      pl.vel.y = 9;
      if (m.phase === "charge") {
        m.phase = "climb";
        m.phaseT = 3;
      }
    }
  }
  if (m.linkT <= 0) {
    m.linkT = 0.25;
    let best = null, bd = 32;
    for (const c of g.mobs) if (c.type === "end_crystal" && !c.dead) {
      const d = c.distTo(m);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    m.link = best;
  }
  if (m.link && m.link.dead) m.link = null;
  if (m.link) {
    m.healT += dt;
    if (m.healT >= 0.5) {
      m.healT = 0;
      m.health = Math.min(m.def.hp, m.health + 1);
    }
  }
  const P = m.model.P, flap = Math.sin(m.age * (m.phase === "charge" ? 5 : 3));
  if (P.wings && P.wings.length === 2) {
    P.wings[0].rotation.z = flap * 0.55;
    P.wings[1].rotation.z = -flap * 0.55;
  }
  if (P.tips && P.tips.length === 2) {
    P.tips[0].rotation.z = flap * 0.4;
    P.tips[1].rotation.z = -flap * 0.4;
  }
  if (P.tail) P.tail.forEach((t, i) => {
    t.position.x = Math.sin(m.age * 2 - i * 0.6) * 0.12 * i;
  });
  m.jawT = (m.jawT || 0) - dt;
  if (P.jaw) P.jaw.rotation.x = m.jawT > 0 ? 0.5 : 0.05;
  if (w.dim === "end" && END.state && m.fight) END.state.hp = m.health;
  return true;
}
;
"use strict";
Object.assign(DIM_INFO.end, {
  fog: 1511202,
  ambient: 0.3,
  fogNear: 0.6,
  fogFar: 1.05,
  entityLight: 0.42,
  update(game2) {
    endSkyUpdate(game2);
  }
});
Object.assign(SND_MAP, {
  "ender_dragon.say": "mobs_mc_ender_dragon_attack",
  "ender_dragon.hurt": "mobs_mc_ender_dragon_attack",
  "endermite.say": "mobs_mc_endermite_random",
  "endermite.hurt": "mobs_mc_endermite_hurt",
  "endermite.death": "mobs_mc_endermite_death",
  "pearl.tp": "mcl_end_teleport",
  "enderman.tp2": "mobs_mc_enderman_teleport_dst"
});
const END_TEX = {
  frameTop: "mcl_portals_endframe_top",
  frameSide: "mcl_portals_endframe_side",
  frameBottom: "mcl_portals_endframe_bottom",
  frameEye: "mcl_portals_endframe_eye",
  portal: "mcl_portals_end_portal",
  rod: "mcl_end_end_rod",
  egg: "mcl_end_dragon_egg",
  chorusPlant: "mcl_end_chorus_plant",
  chorusFlower: "mcl_end_chorus_flower",
  chorusDead: "mcl_end_chorus_flower_dead"
};
const EGG_BOXES = [[6, 15, 6, 10, 16, 10], [5, 14, 5, 11, 15, 11], [4, 13, 4, 12, 14, 12], [3, 11, 3, 13, 13, 13], [2, 8, 2, 14, 11, 14], [1, 3, 1, 15, 8, 15], [2, 1, 2, 14, 3, 14], [3, 0, 3, 13, 1, 13]].map((b) => b.map((v) => v / 16));
function chorusIsPart(id) {
  return id === B.chorus_plant || id === B.chorus_flower;
}
function chorusPlantBoxes(meta, nb) {
  const out = [[0.25, 0.25, 0.25, 0.75, 0.75, 0.75]];
  if (chorusIsPart(nb(1, 0, 0))) out.push([0.75, 0.25, 0.25, 1, 0.75, 0.75]);
  if (chorusIsPart(nb(-1, 0, 0))) out.push([0, 0.25, 0.25, 0.25, 0.75, 0.75]);
  if (chorusIsPart(nb(0, 1, 0))) out.push([0.25, 0.75, 0.25, 0.75, 1, 0.75]);
  const dn = nb(0, -1, 0);
  if (chorusIsPart(dn) || dn === B.end_stone) out.push([0.25, 0, 0.25, 0.75, 0.25, 0.75]);
  if (chorusIsPart(nb(0, 0, 1))) out.push([0.25, 0.25, 0.75, 0.75, 0.75, 1]);
  if (chorusIsPart(nb(0, 0, -1))) out.push([0.25, 0.25, 0, 0.75, 0.75, 0.25]);
  return out;
}
function chorusSupported(w, x, y, z, id) {
  const dn = w.getBlock(x, y - 1, z);
  if (dn === B.chorus_plant || dn === B.end_stone) return true;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (w.getBlock(x + dx, y, z + dz) === B.chorus_plant) return true;
  return false;
}
function endState() {
  if (!END.state) END.state = END.defaults();
  return END.state;
}
function endEnsureChunk(w, x, z) {
  if (!w.getChunk(x >> 4, z >> 4)) w.generateChunk(x >> 4, z >> 4);
}
function endBuildPlatform(g) {
  const w = g.world;
  for (let x = 96; x <= 104; x += 4) for (let z = -4; z <= 4; z += 4) endEnsureChunk(w, x, z);
  for (let x = 98; x <= 102; x++) for (let z = -2; z <= 2; z++) {
    w.setBlock(x, 48, z, B.obsidian, 0, { noUpdate: true });
    for (let y = 49; y <= 51; y++) if (w.getBlock(x, y, z)) w.setBlock(x, y, z, 0, 0, { noUpdate: true });
  }
}
function endSetExitPortal(w, on, egg) {
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) if (!w.isLoaded(x, z)) return false;
  for (const [x, z] of exitPortalCells()) {
    const cur = w.getBlock(x, END_S, z);
    if (on && (cur === 0 || cur === B.end_portal)) w.setBlock(x, END_S, z, B.end_portal, 0, { noUpdate: true });
    else if (!on && cur === B.end_portal) w.setBlock(x, END_S, z, 0, 0, { noUpdate: true });
  }
  if (egg && w.getBlock(0, END_S + 4, 0) === 0) w.setBlock(0, END_S + 4, 0, B.dragon_egg, 0, { noUpdate: true });
  return true;
}
function endFinishDragon(g) {
  const st = endState(), w = g.world;
  if (w.dim !== "end") return;
  if (endSetExitPortal(w, true, !st.eggPlaced)) {
    st.pending = false;
    st.eggPlaced = true;
    g.audio.play("end_portal");
    g.ui.chat("返回传送门已开启。");
  }
}
function endEggTeleport(g, x, y, z) {
  const w = g.world;
  for (let i = 0; i < 64; i++) {
    const nx = x + Math.floor(Math.random() * 31) - 15, ny = y + Math.floor(Math.random() * 15) - 7, nz = z + Math.floor(Math.random() * 31) - 15;
    if (ny < 1 || ny >= CH - 1 || !w.isLoaded(nx, nz) || w.getBlock(nx, ny, nz) !== 0) continue;
    w.setBlock(x, y, z, 0);
    w.setBlock(nx, ny, nz, B.dragon_egg);
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      g.particles.add(lerp(x, nx, t) + 0.5, lerp(y, ny, t) + 0.5, lerp(z, nz, t) + 0.5, 0, 0, 0, [150, 50, 200], 1, 0);
    }
    return true;
  }
  return false;
}
function endCheckFrameRing(w, x, y, z) {
  for (let cx = x - 2; cx <= x + 2; cx++) for (let cz = z - 2; cz <= z + 2; cz++) {
    let ok = true;
    for (let dx = -2; dx <= 2 && ok; dx++) for (let dz = -2; dz <= 2 && ok; dz++) {
      const ring = Math.abs(dx) === 2 !== (Math.abs(dz) === 2);
      if (!ring) continue;
      const id = w.getBlock(cx + dx, y, cz + dz);
      if (id !== B.end_portal_frame || !(w.getMeta(cx + dx, y, cz + dz) & 4)) ok = false;
    }
    if (ok) return [cx, cz];
  }
  return null;
}
let END_SKY = null;
function endSkyUpdate(g) {
  if (!END_SKY) {
    const t = packTexture("mcl_playerplus_end_sky");
    let mat;
    if (t) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(4, 4);
      mat = new THREE.MeshBasicMaterial({ map: t, color: 9071272, side: THREE.BackSide, fog: false, depthWrite: false });
    } else mat = new THREE.MeshBasicMaterial({ color: 1313822, side: THREE.BackSide, fog: false, depthWrite: false });
    END_SKY = new THREE.Mesh(new THREE.BoxGeometry(800, 800, 800), mat);
    END_SKY.renderOrder = -2;
    END_SKY.frustumCulled = false;
    g.scene.add(END_SKY);
  }
  END_SKY.visible = true;
  END_SKY.position.copy(g.camera.position);
}
let END_BEAM = null;
function endBeamUpdate(g, dragon) {
  if (!END_BEAM) {
    const geo = new THREE.BoxGeometry(0.18, 0.18, 1);
    geo.translate(0, 0, 0.5);
    END_BEAM = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 16748799, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    END_BEAM.frustumCulled = false;
    g.scene.add(END_BEAM);
  }
  const c = dragon && dragon.link && !dragon.link.dead ? dragon.link : null;
  END_BEAM.visible = !!c;
  if (!c) return;
  const a = new THREE.Vector3(c.pos.x, c.pos.y + 1.25 + (c.model.P.spin ? c.model.P.spin.position.y - 1.25 : 0), c.pos.z);
  const b = new THREE.Vector3(dragon.pos.x, dragon.pos.y + 2.2, dragon.pos.z);
  END_BEAM.position.copy(a);
  END_BEAM.lookAt(b);
  const k = 1 + Math.sin(performance.now() / 80) * 0.3;
  END_BEAM.scale.set(k, k, a.distanceTo(b));
}
function endThrowEye(g, p) {
  const sh2 = nearestStronghold(g.world.seed, p.pos.x, p.pos.z);
  if (!sh2) return false;
  g.entities.push(new EyeOfEnder(g, p, sh2.pos));
  g.audio.play("bow", p.pos.clone());
  p.consume(1);
  return true;
}
function endCheckRespawn(g) {
  const st = endState(), w = g.world;
  if (!st.killed || st.respawnT > 0) return;
  const near = g.mobs.filter((m) => m.type === "end_crystal" && !m.dead && m.placedId && Math.abs(m.pos.y - (END_S + 1)) < 2.5 && Math.hypot(m.pos.x - 0.5, m.pos.z - 0.5) < 5);
  if (near.length < 4) return;
  st.respawnT = 5;
  g.ui.chat("末影龙正在复活……");
  for (const m of near) {
    m.silentDeath = true;
    m.health = 0;
    m.die(null);
  }
  endSetExitPortal(w, false, false);
}
const END_FEATURE = {
  name: "end",
  blocks() {
    const pick = { tool: "pickaxe", tier: 1 };
    defBlock("end_stone", "末地石", Object.assign({ tex: "mcl_end_end_stone", hard: 3, blast: 9 }, pick));
    defBlock("end_stone_bricks", "末地石砖", Object.assign({ tex: "mcl_end_end_bricks", hard: 3, blast: 9 }, pick));
    defBlock("purpur_block", "紫珀块", Object.assign({ tex: "mcl_end_purpur_block", hard: 1.5, blast: 6 }, pick));
    defBlock("purpur_pillar", "紫珀柱", Object.assign({ tex: { top: "mcl_end_purpur_pillar_top", side: "mcl_end_purpur_pillar" }, hard: 1.5, blast: 6 }, pick));
    if (B.cracked_stone_bricks === void 0) defBlock("cracked_stone_bricks", "裂纹石砖", Object.assign({ tex: "mcl_core_stonebrick_cracked", hard: 1.5, blast: 6 }, pick));
    defBlock("end_rod", "末地烛", {
      tex: END_TEX.rod,
      shape: "boxes",
      opaque: false,
      render: "cutout",
      hard: 0,
      emit: 14,
      sound: "wood",
      boxes: () => [
        [6 / 16, 0, 6 / 16, 10 / 16, 1 / 16, 10 / 16, { uv: (f) => f === 2 || f === 3 ? [2, 2, 6, 6] : [2, 6, 6, 7] }],
        [7 / 16, 1 / 16, 7 / 16, 9 / 16, 1, 9 / 16, { uv: (f) => f === 2 || f === 3 ? [2, 0, 4, 2] : [0, 0, 2, 15] }]
      ]
    });
    defBlock("dragon_egg", "龙蛋", {
      tex: END_TEX.egg,
      shape: "boxes",
      opaque: false,
      render: "cutout",
      hard: 3,
      emit: 1,
      gravity: true,
      blast: 1e9,
      boxes: () => EGG_BOXES,
      collide: () => [[1 / 16, 0, 1 / 16, 15 / 16, 1, 15 / 16]]
    });
    defBlock("end_portal_frame", "末地传送门框架", {
      tex: END_TEX.frameTop,
      shape: "boxes",
      opaque: false,
      render: "cutout",
      hard: -1,
      blast: 1e9,
      emit: 1,
      drop: null,
      texNames: [END_TEX.frameTop, END_TEX.frameSide, END_TEX.frameBottom, END_TEX.frameEye],
      texFn: (f) => TEX[f === 2 ? END_TEX.frameTop : f === 3 ? END_TEX.frameBottom : END_TEX.frameSide],
      boxes: (meta) => {
        const out = [[0, 0, 0, 1, 13 / 16, 1]];
        if (meta & 4) out.push([4 / 16, 13 / 16, 4 / 16, 12 / 16, 1, 12 / 16, { tex: () => TEX[END_TEX.frameEye], uv: (f) => f === 2 || f === 3 ? [4, 4, 12, 12] : [4, 0, 12, 3] }]);
        return out;
      },
      collide: (meta) => [[0, 0, 0, 1, meta & 4 ? 1 : 13 / 16, 1]]
    });
    defBlock("end_portal", "末地传送门", {
      tex: END_TEX.portal,
      shape: "boxes",
      solid: false,
      opaque: false,
      render: "opaque",
      hard: -1,
      blast: 1e9,
      emit: 15,
      drop: null,
      noItem: true,
      boxes: () => [[0, 0, 0, 1, 12 / 16, 1, { faces: [false, false, true, true, false, false], noCull: true }]]
    });
    defBlock("chorus_plant", "紫颂植物", {
      tex: END_TEX.chorusPlant,
      shape: "boxes",
      opaque: false,
      render: "cutout",
      hard: 0.4,
      tool: "axe",
      sound: "wood",
      drop: () => Math.random() < 0.5 ? ["chorus_fruit", 1] : null,
      boxes: (meta, nb) => chorusPlantBoxes(meta, nb)
    });
    defBlock("chorus_flower", "紫颂花", {
      tex: END_TEX.chorusFlower,
      shape: "boxes",
      opaque: false,
      render: "cutout",
      hard: 0.4,
      tool: "axe",
      sound: "wood",
      texNames: [END_TEX.chorusFlower, END_TEX.chorusDead],
      texFn: (f, m) => TEX[m >= 5 ? END_TEX.chorusDead : END_TEX.chorusFlower],
      boxes: () => [[1 / 16, 0, 1 / 16, 15 / 16, 14 / 16, 15 / 16]]
    });
    if (!MODELS.enderman) MODELS.enderman = END_MODELS.enderman;
    if (!MODELS.endermite) MODELS.endermite = END_MODELS.endermite;
    if (!MODELS.ender_dragon) MODELS.ender_dragon = END_MODELS.ender_dragon;
    if (!MODELS.end_crystal) MODELS.end_crystal = END_MODELS.end_crystal;
  },
  items() {
    defItem("eye_of_ender", "末影之眼", { icon: "mcl_end_ender_eye", desc: "右键扔出，指向最近的要塞" });
    defItem("ender_pearl", "末影珍珠", { icon: "mcl_throwing_ender_pearl", stack: 16 });
    defItem("chorus_fruit", "紫颂果", { icon: "mcl_end_chorus_fruit", food: [4, 2.4], alwaysEat: true, onEat: (p, st, g) => {
      endTeleport(p, g, p.pos.x, p.pos.y, p.pos.z, 8, "pearl.tp");
      return null;
    } });
    defItem("popped_chorus_fruit", "爆裂紫颂果", { icon: "mcl_end_chorus_fruit_popped" });
    defItem("end_crystal", "末地水晶", { icon: "mcl_end_crystal_item", desc: "只能放在黑曜石或基岩上" });
    defItem("enderman_spawn_egg", "末影人Eggs", { spawnEgg: "enderman", creativeOnly: true, icon: "mobs_mc_spawn_icon_enderman" });
    defItem("endermite_spawn_egg", "末影螨Eggs", { spawnEgg: "endermite", creativeOnly: true, icon: "mobs_mc_spawn_icon_endermite" });
  },
  recipes() {
    shapeless(["ender_pearl", "blaze_powder"], "eye_of_ender");
    shaped(["SS", "SS"], { S: "end_stone" }, "end_stone_bricks", 4);
    shaped(["CC", "CC"], { C: "popped_chorus_fruit" }, "purpur_block", 4);
    shaped(["P", "P"], { P: "purpur_block" }, "purpur_pillar", 2);
    shaped(["B", "P"], { B: "blaze_rod", P: "popped_chorus_fruit" }, "end_rod", 4);
    shaped(["GGG", "GEG", "GTG"], { G: "glass", E: "eye_of_ender", T: "ghast_tear" }, "end_crystal");
    SMELT.chorus_fruit = "popped_chorus_fruit";
    if (!SMELT.stone_bricks) SMELT.stone_bricks = "cracked_stone_bricks";
  },
  textures() {
    for (const k in END_TEX) ensureTex(END_TEX[k]);
    if (typeof ICON_CANVAS !== "undefined" && !ICON_CANVAS.has("end_rod")) {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 48;
      const x = cv.getContext("2d");
      x.scale(1.5, 1.5);
      for (let i = 0; i < 22; i++) {
        x.fillStyle = i % 5 ? "#fbe9df" : "#f3d2c4";
        x.fillRect(6 + i, 25 - i, 3, 3);
      }
      x.fillStyle = "#6a4a78";
      x.fillRect(3, 25, 6, 4);
      ICON_CANVAS.set("end_rod", cv);
    }
  },
  genChunk(world, ch) {
    genStrongholdChunk(world, ch);
  },
  // 方块支撑：紫颂植物失去支撑即断裂
  blockUpdate(w, x, y, z, id) {
    if (id !== B.chorus_plant && id !== B.chorus_flower) return false;
    if (!chorusSupported(w, x, y, z, id)) w.schedule(x, y, z, 1);
    return true;
  },
  scheduledTick(w, x, y, z, id) {
    if (id !== B.chorus_plant && id !== B.chorus_flower) return false;
    if (!chorusSupported(w, x, y, z, id)) w.breakBlock(x, y, z, true);
    return true;
  },
  randomTick(w, x, y, z, id) {
    if (id !== B.chorus_flower) return false;
    const age = w.getMeta(x, y, z);
    if (age >= 5 || Math.random() > 0.15) return true;
    let h = 0;
    while (w.getBlock(x, y - 1 - h, z) === B.chorus_plant) h++;
    if (w.getBlock(x, y + 1, z) === 0 && w.getBlock(x, y + 2, z) === 0 && h < 4 && Math.random() < 0.7) {
      w.setBlock(x, y, z, B.chorus_plant);
      w.setBlock(x, y + 1, z, B.chorus_flower, age);
    } else {
      let grew = false;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (Math.random() < 0.5 || w.getBlock(x + dx, y, z + dz) || w.getBlock(x + dx, y - 1, z + dz)) continue;
        if (!grew) w.setBlock(x, y, z, B.chorus_plant);
        w.setBlock(x + dx, y, z + dz, B.chorus_flower, age + 1);
        grew = true;
      }
      if (!grew) w.setMeta(x, y, z, 5);
    }
    return true;
  },
  useBlock(g, p, hit, held) {
    const w = g.world;
    if (hit.id === B.end_portal_frame && held && held.id === "eye_of_ender") {
      const m = w.getMeta(hit.x, hit.y, hit.z);
      if (m & 4) return true;
      w.setMeta(hit.x, hit.y, hit.z, m | 4);
      w.markDirty(hit.x, hit.y, hit.z);
      p.consume(1);
      g.audio.play("place.stone", new THREE.Vector3(hit.x, hit.y, hit.z));
      endBurst(g, hit.x + 0.5, hit.y + 0.8, hit.z + 0.5, 10);
      const c = endCheckFrameRing(w, hit.x, hit.y, hit.z);
      if (c) {
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) w.setBlock(c[0] + dx, hit.y, c[1] + dz, B.end_portal, 0, { noUpdate: true });
        g.audio.sfx("end_portal", null, 1);
        g.ui.chat("末地传送门已开启。");
      }
      return true;
    }
    if (hit.id === B.dragon_egg) {
      endEggTeleport(g, hit.x, hit.y, hit.z);
      return true;
    }
    return false;
  },
  useItem(g, p, hit, held) {
    if (!held) return false;
    if (hit && !p.sneaking && BLOCKS[hit.id].interact) return false;
    const now = performance.now();
    if (held.id === "ender_pearl") {
      if (now - (END.pearlT || 0) < 1e3) return true;
      END.pearlT = now;
      g.entities.push(new ThrownPearl(g, p));
      g.audio.play("bow", p.pos.clone());
      p.consume(1);
      return true;
    }
    if (held.id === "eye_of_ender") {
      if (g.world.dim !== "overworld") return false;
      if (now - (END.eyeT || 0) < 600) return true;
      END.eyeT = now;
      endThrowEye(g, p);
      return true;
    }
    if (held.id === "end_crystal" && hit && hit.n[1] === 1 && (hit.id === B.obsidian || hit.id === B.bedrock)) {
      const w = g.world;
      if (w.getBlock(hit.x, hit.y + 1, hit.z) || w.getBlock(hit.x, hit.y + 2, hit.z)) return true;
      if (g.mobs.some((m2) => m2.type === "end_crystal" && !m2.dead && Math.abs(m2.pos.x - hit.x - 0.5) < 1 && Math.abs(m2.pos.z - hit.z - 0.5) < 1)) return true;
      const id = "c" + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
      const c = { id, dim: w.dim, x: hit.x + 0.5, y: hit.y + 1, z: hit.z + 0.5 };
      endState().placed.push(c);
      const m = g.spawnMob("end_crystal", c.x, c.y, c.z);
      m.placedId = id;
      m.showBase = true;
      p.consume(1);
      endCheckRespawn(g);
      return true;
    }
    return false;
  },
  // 龙蛋：左键敲击也会传送
  breakSpeed(g, p, id, speed) {
    if (id === B.dragon_egg && p.mode !== "creative" && p.mining) {
      endEggTeleport(g, p.mining.x, p.mining.y, p.mining.z);
      p.mining = null;
      return 0;
    }
    return speed;
  },
  damageTaken(g, e, dmg, src, attacker) {
    if (e.type === "enderman") {
      if (src === "arrow") {
        e.tpPending = true;
        return 0;
      }
      if (attacker && attacker.isPlayer) {
        e.angry = true;
        e.angerT = 30;
      }
      if (dmg > 0 && Math.random() < 0.35) e.tpPending = true;
    }
    if (e.type === "ender_dragon" && (src === "fall" || src === "void" || src === "fire" || src === "lava")) return 0;
    return dmg;
  },
  spawn(g) {
    const w = g.world, p = g.player;
    const count = g.mobs.filter((m) => m.type === "enderman" && !m.dead).length;
    if (w.dim === "overworld") {
      if (count >= 3 || Math.random() > 0.08) return;
      const a = Math.random() * Math.PI * 2, r = 24 + Math.random() * 30;
      const x = Math.floor(p.pos.x + Math.cos(a) * r), z = Math.floor(p.pos.z + Math.sin(a) * r);
      if (!w.isLoaded(x, z)) return;
      const y = Math.random() < 0.6 ? g.surfaceAt(x, z) : 8 + Math.floor(Math.random() * 50);
      if (y < 1 || y >= CH - 4) return;
      if (w.getBlock(x, y, z) || w.getBlock(x, y + 1, z) || w.getBlock(x, y + 2, z) || !BLOCKS[w.getBlock(x, y - 1, z)].opaque) return;
      if (w.blockLight(x, y, z) > 0 || w.skyLight(x, y, z) - g.skyDarken > 4) return;
      g.spawnMob("enderman", x + 0.5, y, z + 0.5);
    } else if (w.dim === "end") {
      if (count >= 12) return;
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2, r = 16 + Math.random() * 40;
        const x = Math.floor(p.pos.x + Math.cos(a) * r), z = Math.floor(p.pos.z + Math.sin(a) * r);
        if (!w.isLoaded(x, z)) continue;
        const y = g.surfaceAt(x, z);
        if (y < 2 || y >= CH - 4 || w.getBlock(x, y - 1, z) !== B.end_stone) continue;
        if (w.getBlock(x, y, z) || w.getBlock(x, y + 1, z) || w.getBlock(x, y + 2, z)) continue;
        g.spawnMob("enderman", x + 0.5, y, z + 0.5);
        break;
      }
    }
  },
  tick(g) {
    const w = g.world, p = g.player;
    if (!g.worldMeta) return;
    if (END.metaId !== g.worldMeta.id) {
      END.state = END.defaults();
      END.metaId = g.worldMeta.id;
      END.lastDim = "overworld";
    }
    const st = endState();
    END.portalCd = (END.portalCd || 0) - 1;
    if (END.lastDim !== w.dim) {
      const from = END.lastDim;
      END.lastDim = w.dim;
      if (w.dim === "end" && from && Math.abs(p.pos.x - 100.5) < 4 && Math.abs(p.pos.z - 0.5) < 4) {
        endBuildPlatform(g);
        p.pos.set(100.5, 49, 0.5);
        p.vel.set(0, 0, 0);
      }
    }
    if (w.dim === "end" && p.alive && END.wasDead) {
      END.wasDead = false;
      const s = p.spawn;
      g.changeDimension("overworld", s[0], s[1], s[2]);
      return;
    }
    END.wasDead = !p.alive && w.dim === "end";
    if (p.alive && END.portalCd <= 0 && endTouchingPortal(p)) {
      END.portalCd = 60;
      if (w.dim === "end") {
        const s = p.spawn;
        g.changeDimension("overworld", s[0], s[1], s[2]);
        END.lastDim = "overworld";
      } else {
        g.changeDimension("end", 100.5, 49, 0.5);
        endBuildPlatform(g);
        END.lastDim = "end";
      }
      return;
    }
    if (w.dim !== "end" || w.tick % 10) return;
    const pil = pillarList(w.seed);
    for (let i = 0; i < 10; i++) {
      if (!st.crystals[i]) continue;
      const q = pil[i];
      if (!w.isLoaded(q.x, q.z) || g.mobs.some((m2) => m2.type === "end_crystal" && m2.pillar === i && !m2.dead)) continue;
      const m = g.spawnMob("end_crystal", q.x + 0.5, q.h + 2, q.z + 0.5);
      m.pillar = i;
      m.showBase = false;
    }
    for (const c of st.placed) {
      if (c.dim !== w.dim || !w.isLoaded(Math.floor(c.x), Math.floor(c.z)) || g.mobs.some((m2) => m2.placedId === c.id && !m2.dead)) continue;
      const m = g.spawnMob("end_crystal", c.x, c.y, c.z);
      m.placedId = c.id;
      m.showBase = true;
    }
    const fx = g.entities.some((e) => e instanceof DragonDeathFx);
    if (st.respawnT > 0) {
      st.respawnT -= 0.5;
      if (st.respawnT <= 0) {
        st.respawnT = 0;
        st.killed = false;
        st.hp = 200;
        st.crystals = st.crystals.map(() => 1);
        g.ui.chat("末影龙复活了！");
      }
    }
    if (!st.killed && !st.respawnT && !fx && w.isLoaded(0, 0) && !g.mobs.some((m) => m.type === "ender_dragon" && m.fight && !m.dead)) {
      const d = g.spawnMob("ender_dragon", 0.5, 88, 0.5);
      d.fight = true;
      d.health = Math.max(1, st.hp);
    }
    if (st.pending && !fx) endFinishDragon(g);
    if (st.killed && !st.pending && w.isLoaded(0, 0) && w.getBlock(1, END_S, 0) === 0 && !st.respawnT) endSetExitPortal(w, true, false);
  },
  frame(g) {
    const inEnd = g.world && g.world.dim === "end";
    if (END_SKY && !inEnd) END_SKY.visible = false;
    const dragon = inEnd ? g.mobs.find((m) => m.type === "ender_dragon" && m.fight && !m.dead) : null;
    if (END_BEAM || dragon) endBeamUpdate(g, dragon);
    const key = dragon ? Math.ceil(dragon.health) : null;
    if (key !== END.barKey) {
      END.barKey = key;
      if (dragon) {
        g.ui.bossBar("末影龙", dragon.health / dragon.def.hp);
        END.barShown = true;
      } else if (END.barShown) {
        g.ui.bossBar(null);
        END.barShown = false;
      }
    }
  },
  save() {
    return END.state;
  },
  load(g, json) {
    END.state = Object.assign(END.defaults(), json || {});
    END.metaId = g.worldMeta && g.worldMeta.id;
    END.lastDim = null;
  }
};
FEATURES.push(END_FEATURE);
function endTouchingPortal(p) {
  const w = p.world;
  for (const x of [Math.floor(p.pos.x - p.w), Math.floor(p.pos.x + p.w)]) for (const z of [Math.floor(p.pos.z - p.w), Math.floor(p.pos.z + p.w)])
    for (const y of [Math.floor(p.pos.y), Math.floor(p.pos.y + 0.6)]) if (w.getBlock(x, y, z) === B.end_portal && p.pos.y < y + 0.8) return true;
  return false;
}
COMMANDS.locatestronghold = (a, ui, g) => {
  if (g.world.dim !== "overworld") {
    ui.chat("错误：要塞只存在于主世界");
    return;
  }
  const r = nearestStronghold(g.world.seed, g.player.pos.x, g.player.pos.z);
  ui.chat(`最近的要塞（末地传送门房间）位于 [${r.pos[0]}, ${r.pos[1]}, ${r.pos[2]}]（距离 ${r.dist} 格）`);
};
COMMANDS.enddragon = (a, ui, g) => {
  const st = endState(), d = g.mobs.find((m) => m.type === "ender_dragon" && m.fight && !m.dead);
  ui.chat(`末影龙：${st.killed ? "已被击败" : d ? "生命 " + Math.ceil(d.health) + "/200" : "未加载"}；剩余末地水晶 ${st.crystals.filter(Boolean).length}/10`);
};
;
"use strict";
(() => {
  const V = window.VILLAGE = window.VILLAGE || {};
  V.JOBS = {
    farmer: "composter",
    librarian: "lectern",
    armorer: "blast_furnace",
    weaponsmith: "grindstone",
    toolsmith: "smithing_table",
    butcher: "smoker",
    leatherworker: "cauldron",
    cleric: "brewing_stand",
    shepherd: "loom",
    fletcher: "fletching_table",
    cartographer: "cartography_table",
    mason: "stonecutter",
    fisherman: "barrel"
  };
  V.PROF_ZH = {
    farmer: "农民",
    librarian: "图书管理员",
    armorer: "盔甲匠",
    weaponsmith: "武器匠",
    toolsmith: "工具匠",
    butcher: "屠夫",
    leatherworker: "皮匠",
    cleric: "牧师",
    shepherd: "牧羊人",
    fletcher: "制箭师",
    cartographer: "制图师",
    mason: "石匠",
    fisherman: "渔夫",
    nitwit: "傻子",
    none: "无业村民"
  };
  V.jobOfBlock = (id) => {
    for (const p in V.JOBS) if (B[V.JOBS[p]] !== void 0 && B[V.JOBS[p]] === id) return p;
    return null;
  };
  const view = (getArr, idx) => ({ get 0() {
    return getArr()[idx];
  }, set 0(v) {
    getArr()[idx] = v;
  }, length: 1 });
  V.view = view;
  const T16 = (v) => v / 16;
  const tex = (n) => TEX[n];
  const PATH_BOX = [[0, 0, 0, 1, 15 / 16, 1]];
  const compCache = [];
  function composterBoxes(m) {
    if (compCache[m]) return compCache[m];
    const t = 2 / 16, side = (f) => f === 2 ? tex("mcl_composter_top") : f === 3 ? tex("mcl_composter_bottom") : tex("mcl_composter_side");
    const bx = [
      [0, 0, 0, 1, 1, t, { tex: side }],
      [0, 0, 1 - t, 1, 1, 1, { tex: side }],
      [0, 0, t, t, 1, 1 - t, { tex: side }],
      [1 - t, 0, t, 1, 1, 1 - t, { tex: side }],
      [t, 0, t, 1 - t, t, 1 - t, { tex: (f) => f === 2 ? tex("mcl_composter_bottom") : -1 }]
    ];
    if (m > 0) {
      const h = Math.min(15, 1 + 2 * Math.min(m, 7)) / 16;
      bx.push([t, t, t, 1 - t, h, 1 - t, { tex: (f) => f === 2 ? tex(m >= 8 ? "mcl_composter_ready" : "mcl_composter_compost") : -1 }]);
    }
    return compCache[m] = bx;
  }
  let lecternB = null, bellB = null, cutterB = null;
  function lecternBoxes() {
    if (lecternB) return lecternB;
    const pl = () => tex("oak_planks");
    return lecternB = [
      [0, 0, 0, 1, T16(2), 1, { tex: pl }],
      [T16(4), T16(2), T16(4), T16(12), T16(13), T16(12), { tex: (f) => f >= 2 && f < 4 ? pl() : tex("v_lectern_side") }],
      [0, T16(13), 0, 1, 1, 1]
    ];
  }
  function bellBoxes() {
    if (bellB) return bellB;
    const wood = () => tex("spruce_planks"), gold = () => tex("mcl_bells_bell_top");
    return bellB = [
      [0, 0, T16(6), T16(2), 1, T16(10), { tex: wood }],
      [T16(14), 0, T16(6), 1, 1, T16(10), { tex: wood }],
      [T16(2), T16(13), T16(7), T16(14), T16(15), T16(9), { tex: wood }],
      [T16(5), T16(5), T16(5), T16(11), T16(13), T16(11), { tex: gold }],
      [T16(4), T16(3), T16(4), T16(12), T16(5), T16(12), { tex: gold }]
    ];
  }
  function cutterBoxes() {
    if (cutterB) return cutterB;
    return cutterB = [[0, 0, 0, 1, T16(9), 1], [T16(1), T16(9), T16(7.5), T16(15), 1, T16(8.5), { tex: (f) => f >= 4 ? tex("mcl_stonecutter_saw") : -1, uv: () => [1, 0, 15, 7], noCull: true }]];
  }
  const COMPOST = {
    wheat_seeds: 0.3,
    short_grass: 0.3,
    fern: 0.3,
    kelp: 0.3,
    sweet_berries: 0.3,
    beetroot_seeds: 0.3,
    melon_seeds: 0.3,
    pumpkin_seeds: 0.3,
    sugar_cane: 0.5,
    cactus: 0.5,
    melon_slice: 0.5,
    red_shrub: 0.5,
    wheat: 0.65,
    apple: 0.65,
    carrot: 0.65,
    potato: 0.65,
    beetroot: 0.65,
    pumpkin: 0.65,
    melon: 0.65,
    red_mushroom: 0.65,
    brown_mushroom: 0.65,
    shelf_mushroom: 0.65,
    bread: 0.85,
    hay_block: 0.85,
    baked_potato: 0.85,
    cookie: 0.85,
    pumpkin_pie: 1
  };
  V.compostChance = (name) => {
    if (COMPOST[name] !== void 0) return COMPOST[name];
    const it = ITEMS[name];
    if (!it || it.block === void 0) return 0;
    const d = BLOCKS[it.block];
    if (d.leaves || d.sapling) return 0.3;
    if (d.plant) return 0.65;
    return 0;
  };
  const CUTS = {
    stone: [["stone_bricks", 1], ["stone_brick_slab", 2], ["stone_brick_stairs", 1], ["stone_slab", 2], ["stone_stairs", 1], ["chiseled_stone_bricks", 1], ["stone_brick_wall", 1]],
    stone_bricks: [["stone_brick_slab", 2], ["stone_brick_stairs", 1], ["stone_brick_wall", 1], ["chiseled_stone_bricks", 1]],
    cobblestone: [["cobblestone_slab", 2], ["cobblestone_stairs", 1], ["cobblestone_wall", 1]],
    mossy_cobblestone: [["mossy_cobblestone_slab", 2], ["mossy_cobblestone_stairs", 1], ["mossy_cobblestone_wall", 1]],
    sandstone: [["sandstone_slab", 2], ["sandstone_stairs", 1], ["sandstone_wall", 1], ["cut_sandstone", 1], ["chiseled_sandstone", 1]],
    bricks: [["brick_slab", 2], ["brick_stairs", 1], ["brick_wall", 1]],
    cobbled_deepslate: [["polished_deepslate", 1], ["deepslate_bricks", 1], ["deepslate_tiles", 1], ["cobbled_deepslate_slab", 2], ["cobbled_deepslate_stairs", 1]],
    sulfur: [["polished_sulfur", 1], ["sulfur_bricks", 1], ["sulfur_slab", 2], ["sulfur_stairs", 1]],
    polished_sulfur: [["sulfur_bricks", 1]],
    cinnabar: [["polished_cinnabar", 1], ["cinnabar_bricks", 1], ["cinnabar_slab", 2], ["cinnabar_stairs", 1]],
    polished_cinnabar: [["cinnabar_bricks", 1]]
  };
  V.cutOptions = (name) => (CUTS[name] || []).filter(([n]) => ITEMS[n]).map(([n, c]) => ({ id: n, n: c }));
  const smeltFilter = {
    smoker: (inp) => {
      if (sxExtraHeat.smoker.has(inp)) return true;
      const r = SMELT[inp];
      return !!(r && ITEMS[r] && ITEMS[r].food);
    },
    blast_furnace: (inp) => {
      if (sxExtraHeat.blast_furnace.has(inp)) return true;
      const r = SMELT[inp];
      return !!r && (/_ore$|^raw_|^ancient_debris$/.test(inp) || /_ingot$|_nugget$|^netherite_scrap$/.test(r));
    }
  };
  V.smeltFilter = smeltFilter;
  function newFurnaceTile(type) {
    return { type, items: [null, null, null], burn: 0, burnMax: 0, cook: 0, xp: 0 };
  }
  function getTile(g, pos, make) {
    const k = pos.join(",");
    if (!g.world.tiles.has(k) && make) g.world.tiles.set(k, make());
    const c = g.world.getChunk(pos[0] >> 4, pos[2] >> 4);
    if (c) c.modified = true;
    return g.world.tiles.get(k);
  }
  V.getTile = getTile;
  function tickVFurnaces(g) {
    const w = g.world;
    for (const [k, t] of w.tiles) {
      if (t.type !== "smoker" && t.type !== "blast_furnace") continue;
      const [x, y, z] = k.split(",").map(Number);
      if (!w.isLoaded(x, z)) continue;
      const [inp, fuel, out] = t.items;
      const res = inp && smeltFilter[t.type](inp.id) ? sxExtraHeat[t.type].get(inp.id) || SMELT[inp.id] : null;
      const can = res && (!out || out.id === res && out.n < ITEMS[res].stack);
      const wasLit = t.burn > 0;
      if (t.burn > 0) t.burn = Math.max(0, t.burn - 2);
      if (t.burn <= 0 && can && fuel && fuelValue(fuel.id)) {
        t.burn = t.burnMax = fuelValue(fuel.id);
        if (fuel.id === "lava_bucket") t.items[1] = { id: "bucket", n: 1 };
        else if (--fuel.n <= 0) t.items[1] = null;
        t._dirtyUI = true;
      }
      if (t.burn > 0 && can) {
        t.cook++;
        if (t.cook >= 100) {
          t.cook = 0;
          if (--inp.n <= 0) t.items[0] = null;
          if (t.items[2]) t.items[2].n++;
          else t.items[2] = { id: res, n: 1 };
          t.xp = (t.xp || 0) + (t.type === "blast_furnace" ? 0.7 : 0.35);
          t._dirtyUI = true;
        }
      } else t.cook = Math.max(0, t.cook - 2);
      const lit = t.burn > 0, id = w.getBlock(x, y, z);
      const off = B[t.type], on = B["lit_" + t.type];
      if (lit !== wasLit || lit && id === off || !lit && id === on) {
        if (id === off || id === on) w.setBlock(x, y, z, lit ? on : off, w.getMeta(x, y, z), { keepTile: true, noUpdate: true });
      }
    }
  }
  function furnaceScreen(type, zh) {
    return {
      title: zh,
      open(ui, pos) {
        ui.vtile = getTile(ui.g, pos, () => newFurnaceTile(type));
        ui.vpos = pos;
      },
      close(ui) {
        ui.vtile = null;
      },
      render(ui) {
        const t = ui.vtile;
        return `<div class="furnace"><div class="fcol">${ui.slotHTML("vf_in", 0, t.items[0])}<div class="flame"><i id="vflame"></i></div>${ui.slotHTML("vf_fuel", 0, t.items[1])}</div><div class="farrow"><i id="vprog"></i></div>${ui.slotHTML("vf_out", 0, t.items[2], "big")}</div><div class="vhint">${type === "smoker" ? "只能烹饪食物，速度是Furnace的两倍" : "只能冶炼矿石与金属，速度是Furnace的两倍"}</div>`;
      },
      after(ui) {
        this.update(ui);
      },
      update(ui) {
        const t = ui.vtile;
        if (!t) return;
        const f = document.getElementById("vflame"), p = document.getElementById("vprog");
        if (f) f.style.height = (t.burnMax ? t.burn / t.burnMax * 100 : 0) + "%";
        if (p) p.style.width = t.cook / 100 * 100 + "%";
        if (t._dirtyUI) {
          t._dirtyUI = false;
          ui.renderScreen();
        }
      },
      containers: {
        vf_in: { get: (ui) => view(() => ui.vtile.items, 0), accept: (ui, i, st) => smeltFilter[type](st.id), quick: true },
        vf_fuel: { get: (ui) => view(() => ui.vtile.items, 1), accept: (ui, i, st) => fuelValue(st.id) > 0, quick: true },
        vf_out: {
          get: (ui) => view(() => ui.vtile.items, 2),
          output: true,
          take(ui) {
            const t = ui.vtile, s = t.items[2];
            if (!s) return null;
            t.items[2] = null;
            if (t.xp >= 1) {
              ui.g.player.addXp(Math.floor(t.xp));
              t.xp -= Math.floor(t.xp);
            }
            return s;
          }
        }
      }
    };
  }
  SCREENS.smoker = furnaceScreen("smoker", "烟熏炉");
  SCREENS.blast_furnace = furnaceScreen("blast_furnace", "高炉");
  SCREENS.barrel = {
    title: "木桶",
    open(ui, pos) {
      ui.vtile = getTile(ui.g, pos, () => ({ type: "barrel", items: new Array(27).fill(null) }));
      ui.g.audio.sfx("mcl_barrels_default_barrel_open", null);
    },
    close(ui) {
      ui.vtile = null;
      ui.g.audio.sfx("mcl_barrels_default_barrel_close", null);
    },
    render(ui) {
      let h = '<div class="grid9">';
      for (let i = 0; i < 27; i++) h += ui.slotHTML("barrel", i, ui.vtile.items[i]);
      return h + "</div>";
    },
    containers: { barrel: { get: (ui) => ui.vtile.items, quick: true } }
  };
  V.upgradeOf = (name) => {
    if (!/^diamond_/.test(name)) return null;
    const out = name.replace(/^diamond_/, "netherite_");
    return ITEMS[out] ? out : null;
  };
  function smithResult(ui) {
    const [base, add] = ui.smIn;
    if (!base || !add || add.id !== "netherite_ingot") return null;
    const out = V.upgradeOf(base.id);
    if (!out) return null;
    const r = { id: out, n: 1 };
    if (base.dmg) r.dmg = base.dmg;
    if (base.ench) r.ench = Object.assign({}, base.ench);
    if (base.name) r.name = base.name;
    return r;
  }
  V.smithResult = smithResult;
  const giveBack = (ui, arr) => {
    const p = ui.g.player;
    for (let i = 0; i < arr.length; i++) if (arr[i]) {
      const s = arr[i];
      const left = p.inventory.add(s.id, s.n, s.dmg, s.ench);
      if (left) ui.g.dropItem(p.pos.x, p.pos.y + 1, p.pos.z, s.id, left, s.dmg, s.ench);
      arr[i] = null;
    }
  };
  SCREENS.smithing = {
    title: "锻造台",
    open(ui) {
      ui.smIn = [null, null];
    },
    close(ui) {
      giveBack(ui, ui.smIn);
    },
    render(ui) {
      const r = smithResult(ui);
      return `<div class="vrow">${ui.slotHTML("sm_in", 0, ui.smIn[0])}<span class="vplus">+</span>${ui.slotHTML("sm_in", 1, ui.smIn[1])}<div class="arrow"></div>${ui.slotHTML("sm_out", 0, r, "big")}</div><div class="vhint">放入钻石装备与下界合金锭，升级为下界合金装备（保留附魔与耐久）</div>`;
    },
    containers: {
      sm_in: { get: (ui) => ui.smIn, accept: (ui, i, st) => i === 0 ? !!V.upgradeOf(st.id) : st.id === "netherite_ingot", quick: true },
      sm_out: {
        get: (ui) => [smithResult(ui)],
        output: true,
        take(ui) {
          const r = smithResult(ui);
          if (!r) return null;
          ui.smIn[0] = null;
          if (--ui.smIn[1].n <= 0) ui.smIn[1] = null;
          ui.g.audio.sfx("mcl_anvils_anvil_use", null) || ui.g.audio.play("anvil");
          return r;
        }
      }
    }
  };
  SCREENS.stonecutter = {
    title: "切石机",
    open(ui) {
      ui.scIn = [null];
      ui.scSel = -1;
    },
    close(ui) {
      giveBack(ui, ui.scIn);
    },
    render(ui) {
      const opts = ui.scIn[0] ? V.cutOptions(ui.scIn[0].id) : [];
      if (ui.scSel >= opts.length) ui.scSel = -1;
      let h = `<div class="vrow">${ui.slotHTML("sc_in", 0, ui.scIn[0])}<div class="vopts">`;
      opts.forEach((o, i) => {
        h += ui.slotHTML("sc_opt", i, o, i === ui.scSel ? "vsel" : "");
      });
      if (!opts.length) h += `<span class="vhint">${ui.scIn[0] ? "这种材料无法切割" : "放入石材"}</span>`;
      h += `</div><div class="arrow"></div>${ui.slotHTML("sc_out", 0, ui.scSel >= 0 ? opts[ui.scSel] : null, "big")}</div>`;
      return h;
    },
    containers: {
      sc_in: { get: (ui) => ui.scIn, accept: (ui, i, st) => V.cutOptions(st.id).length > 0, quick: true },
      sc_opt: { get: (ui) => ui.scIn[0] ? V.cutOptions(ui.scIn[0].id) : [], take(ui, i) {
        ui.scSel = i;
        return null;
      } },
      sc_out: {
        get: (ui) => {
          const o = ui.scIn[0] ? V.cutOptions(ui.scIn[0].id) : [];
          return [ui.scSel >= 0 ? o[ui.scSel] : null];
        },
        output: true,
        take(ui) {
          if (!ui.scIn[0] || ui.scSel < 0) return null;
          const o = V.cutOptions(ui.scIn[0].id)[ui.scSel];
          if (!o) return null;
          if (--ui.scIn[0].n <= 0) {
            ui.scIn[0] = null;
            ui.scSel = -1;
          }
          ui.g.audio.play("dig.stone");
          return { id: o.id, n: o.n };
        }
      }
    }
  };
  const ghosts = /* @__PURE__ */ new Map();
  function tickSpawners(g) {
    const w = g.world, p = g.player;
    if (!p || !p.alive) return;
    for (const [k, t] of w.tiles) {
      if (t.type !== "spawner" || !t.mob || !MOB_DEFS[t.mob]) continue;
      const [x, y, z] = k.split(",").map(Number);
      if (Math.abs(x - p.pos.x) > 16 || Math.abs(z - p.pos.z) > 16 || Math.abs(y - p.pos.y) > 16) continue;
      if (Math.hypot(x + 0.5 - p.pos.x, y + 0.5 - p.pos.y, z + 0.5 - p.pos.z) > 16) continue;
      if (w.getBlock(x, y, z) !== B.monster_spawner) continue;
      if (t.delay === void 0) t.delay = 200 + Math.floor(Math.random() * 600);
      if (--t.delay > 0) continue;
      t.delay = 200 + Math.floor(Math.random() * 600);
      const near = g.mobs.filter((m) => !m.dead && m.type === t.mob && Math.abs(m.pos.x - x) < 9 && Math.abs(m.pos.z - z) < 9 && Math.abs(m.pos.y - y) < 5).length;
      if (near >= 6) continue;
      const n = 1 + Math.floor(Math.random() * 4);
      let made = 0;
      for (let a = 0; a < 16 && made < n && near + made < 6; a++) {
        const sx = x + Math.floor(Math.random() * 9) - 4, sy = y + Math.floor(Math.random() * 3) - 1, sz = z + Math.floor(Math.random() * 9) - 4;
        if (w.getBlock(sx, sy, sz) || w.getBlock(sx, sy + 1, sz) || !BLOCKS[w.getBlock(sx, sy - 1, sz)].solid) continue;
        g.spawnMob(t.mob, sx + 0.5, sy, sz + 0.5);
        g.particles.burst(sx + 0.5, sy + 0.8, sz + 0.5, [80, 80, 80], 12, 1);
        made++;
      }
      if (made) g.particles.burst(x + 0.5, y + 0.5, z + 0.5, [255, 160, 40], 10, 1);
    }
  }
  V.tickSpawners = tickSpawners;
  function frameSpawners(g, dt) {
    const w = g.world, p = g.player;
    if (!p || !g.scene) return;
    const seen = /* @__PURE__ */ new Set();
    for (const [k, t] of w.tiles) {
      if (t.type !== "spawner" || !t.mob) continue;
      const [x, y, z] = k.split(",").map(Number);
      if (Math.abs(x - p.pos.x) > 24 || Math.abs(z - p.pos.z) > 24 || Math.abs(y - p.pos.y) > 24) continue;
      if (w.getBlock(x, y, z) !== B.monster_spawner) continue;
      seen.add(k);
      let gh = ghosts.get(k);
      if (gh && gh.mob !== t.mob) {
        g.scene.remove(gh.m.root);
        gh = null;
        ghosts.delete(k);
      }
      if (!gh) {
        try {
          const m = buildMob(t.mob);
          const box = new THREE.Box3().setFromObject(m.root), hgt = Math.max(0.5, box.max.y - box.min.y);
          m.root.scale.setScalar(Math.min(0.45, 0.55 / hgt));
          g.scene.add(m.root);
          gh = { m, mob: t.mob };
          ghosts.set(k, gh);
        } catch (e) {
          continue;
        }
      }
      gh.m.root.position.set(x + 0.5, y + 0.15, z + 0.5);
      gh.m.root.rotation.y += dt * (t.delay !== void 0 && t.delay < 40 ? 6 : 1.5);
      const b = Math.max(0.35, Math.pow(0.82, 15 - Math.max(w.blockLight(x, y + 1, z), w.skyLight(x, y + 1, z) - g.skyDarken)));
      for (const mt of gh.m.mats) mt.color.setRGB(b, b, b);
      if (Math.random() < dt * 4) g.particles.add(x + Math.random(), y + Math.random(), z + Math.random(), 0, 0.5, 0, Math.random() < 0.5 ? [255, 140, 30] : [60, 60, 60], 0.6, -0.5);
    }
    for (const [k, gh] of ghosts) if (!seen.has(k)) {
      g.scene.remove(gh.m.root);
      ghosts.delete(k);
    }
  }
  function injectCSS() {
    if (document.getElementById("village-css")) return;
    const st = document.createElement("style");
    st.id = "village-css";
    st.textContent = `
.vrow { display: flex; align-items: center; gap: 10px; margin: 6px 0 8px; }
.vplus { font-size: 22px; font-weight: 700; color: #555; }
.vhint { font-size: 12px; color: #555; margin: 2px 0 6px; }
.vopts { display: grid; grid-template-columns: repeat(4, 40px); min-width: 160px; min-height: 40px; max-height: 124px; overflow-y: auto; background: #8b8b8b; align-items: center; }
.slot.vsel { outline: 3px solid #fff; outline-offset: -3px; }
.vtrade { display: flex; gap: 14px; }
.vt-list { width: 230px; max-height: 250px; overflow-y: auto; background: #8b8b8b; border: 2px solid; border-color: var(--slot-lo) var(--slot-hi) var(--slot-hi) var(--slot-lo); }
.vt-row { display: flex; align-items: center; gap: 2px; padding: 2px 4px; cursor: pointer; border-bottom: 1px solid #777; color: #fff; text-shadow: 1px 1px 0 #333; font-size: 13px; }
.vt-row:hover { background: #a0a0c8; }
.vt-row.sel { background: #b6b6e8; }
.vt-row.out { opacity: .45; }
.vt-row img { width: 26px; height: 26px; image-rendering: pixelated; }
.vt-row .vc { min-width: 18px; font-weight: 700; }
.vt-row .va { margin: 0 6px; color: #333; text-shadow: none; }
.vt-row .vx { margin-left: auto; font-size: 11px; color: #ff6060; }
.vt-row .vglint { box-shadow: 0 0 6px #c08aff; border-radius: 4px; }
.vt-right { display: flex; flex-direction: column; gap: 8px; }
.vt-lvl { font-size: 13px; }
.vt-xp { width: 200px; height: 6px; background: #333; } .vt-xp i { display: block; height: 100%; background: #6fda4a; }
`;
    document.head.appendChild(st);
  }
  function useBlock(g, p, hit, held) {
    const w = g.world, id = hit.id, pos = [hit.x, hit.y, hit.z];
    if (id === B.composter) {
      const m = w.getMeta(hit.x, hit.y, hit.z);
      if (m >= 8) {
        w.setMeta(hit.x, hit.y, hit.z, 0);
        g.dropItem(hit.x + 0.5, hit.y + 1.1, hit.z + 0.5, "bone_meal", 1);
        g.audio.play("dig.grass");
        return true;
      }
      if (m === 7 || !held) return true;
      const ch = V.compostChance(held.id);
      if (!ch) return true;
      p.consume(1);
      if (Math.random() < ch) {
        const nm = m + 1;
        w.setMeta(hit.x, hit.y, hit.z, nm);
        if (nm === 7) w.schedule(hit.x, hit.y, hit.z, 20);
        g.particles.burst(hit.x + 0.5, hit.y + 1, hit.z + 0.5, [120, 200, 80], 8, 0.6);
      }
      g.audio.play("dig.grass");
      return true;
    }
    if (id === B.smithing_table) {
      g.ui.openScreen("smithing", pos);
      return true;
    }
    if (id === B.stonecutter) {
      g.ui.openScreen("stonecutter", pos);
      return true;
    }
    if (id === B.barrel) {
      g.ui.openScreen("barrel", pos);
      return true;
    }
    if (id === B.smoker || id === B.lit_smoker) {
      g.ui.openScreen("smoker", pos);
      return true;
    }
    if (id === B.blast_furnace || id === B.lit_blast_furnace) {
      g.ui.openScreen("blast_furnace", pos);
      return true;
    }
    if (id === B.bell) {
      V.ringBell(g, hit.x, hit.y, hit.z);
      p.swing = 1;
      return true;
    }
    if (id === B.cartography_table) {
      g.ui.chat("制图台：本作暂无地图物品，可作为制图师的工作站点");
      return true;
    }
    if (id === B.loom) {
      g.ui.chat("织布机：本作暂无旗帜，可作为牧羊人的工作站点");
      return true;
    }
    if (id === B.monster_spawner && held && ITEMS[held.id] && ITEMS[held.id].spawnEgg) {
      const t = getTile(g, pos, () => ({ type: "spawner", mob: null, delay: 200 }));
      t.mob = ITEMS[held.id].spawnEgg;
      t.delay = 40;
      if (p.mode !== "creative") p.consume(1);
      g.ui.chat("刷怪笼已设置为：" + (MOB_DEFS[t.mob] ? MOB_DEFS[t.mob].zh : t.mob));
      return true;
    }
    return false;
  }
  V.ringBell = (g, x, y, z) => {
    if (!g.audio.sfx("bell", new THREE.Vector3(x, y, z))) g.audio.play("click");
    g.particles.burst(x + 0.5, y + 0.6, z + 0.5, [250, 220, 90], 8, 0.8);
    let n = 0;
    for (const m of g.mobs) if (!m.dead && m.type === "villager" && Math.hypot(m.pos.x - x, m.pos.z - z) < 48) {
      m.alarm = 30;
      m.alarmAt = [x + 0.5, y, z + 0.5];
      n++;
    }
    return n;
  };
  function useItem(g, p, hit, held) {
    if (!hit || !held) return false;
    const it = ITEMS[held.id], w = g.world;
    if (!it || !it.tool) return false;
    const above = w.getBlock(hit.x, hit.y + 1, hit.z);
    if (it.tool.type === "shovel" && (hit.id === B.grass_block || hit.id === B.dirt || hit.id === B.snowy_grass || B.coarse_dirt !== void 0 && hit.id === B.coarse_dirt || B.podzol !== void 0 && hit.id === B.podzol || B.mycelium !== void 0 && hit.id === B.mycelium) && hit.n[1] !== -1 && (above === 0 || BLOCKS[above].replaceable && !isLiquid(above))) {
      if (above) w.setBlock(hit.x, hit.y + 1, hit.z, 0);
      w.setBlock(hit.x, hit.y, hit.z, B.grass_path);
      g.audio.digSound(B.grass_block, 1);
      p.swing = 1;
      p.damageHeld(1);
      return true;
    }
    if (it.tool.type === "hoe" && hit.id === B.grass_path && above === 0) {
      w.setBlock(hit.x, hit.y, hit.z, B.farmland);
      g.audio.digSound(B.dirt, 1);
      p.damageHeld(1);
      return true;
    }
    return false;
  }
  FEATURES.push({
    name: "village",
    blocks() {
      const wood = { hard: 2.5, tool: "axe", fuel: 300, sound: "wood" };
      defBlock("grass_path", "土径", { tex: { top: "mcl_core_grass_path_top", side: "mcl_core_grass_path_side", bottom: "dirt" }, shape: "boxes", opaque: false, boxes: () => PATH_BOX, hard: 0.65, tool: "shovel", drop: "dirt", sound: "grass" });
      defBlock("composter", "堆肥桶", Object.assign({}, wood, { hard: 0.6, tex: { top: "mcl_composter_top", side: "mcl_composter_side", bottom: "mcl_composter_bottom" }, texNames: ["mcl_composter_compost", "mcl_composter_ready"], shape: "boxes", opaque: false, render: "cutout", boxes: (m) => composterBoxes(m), drop: "composter" }));
      defBlock("lectern", "讲台", Object.assign({}, wood, { tex: { top: "v_lectern_top", side: "v_lectern_side", bottom: "oak_planks" }, texNames: ["oak_planks"], shape: "boxes", opaque: false, render: "cutout", boxes: () => lecternBoxes() }));
      defBlock("smithing_table", "锻造台", Object.assign({}, wood, { tex: { top: "mcl_smithing_table_top", bottom: "mcl_smithing_table_bottom", side: "mcl_smithing_table_side", front: "mcl_smithing_table_front" } }));
      defBlock("barrel", "木桶", Object.assign({}, wood, { tex: { top: "mcl_barrels_barrel_top", bottom: "mcl_barrels_barrel_bottom", side: "mcl_barrels_barrel_side" } }));
      defBlock("stonecutter", "切石机", { tex: { top: "mcl_stonecutter_top", bottom: "mcl_stonecutter_bottom", side: "mcl_stonecutter_side" }, texNames: ["mcl_stonecutter_saw"], shape: "boxes", opaque: false, render: "cutout", boxes: () => cutterBoxes(), collide: () => [[0, 0, 0, 1, 9 / 16, 1]], hard: 3.5, tool: "pickaxe", tier: 1, sound: "stone" });
      defBlock("cartography_table", "制图台", Object.assign({}, wood, { tex: { top: "mcl_cartography_table_top", side: "mcl_cartography_table_side1", front: "mcl_cartography_table_side3", bottom: "oak_planks" } }));
      defBlock("fletching_table", "制箭台", Object.assign({}, wood, { tex: { top: "fletching_table_top", side: "fletching_table_side", front: "fletching_table_front", bottom: "fletching_table_bottom" } }));
      defBlock("loom", "织布机", Object.assign({}, wood, { tex: { top: "loom_top", side: "loom_side", front: "loom_front", bottom: "loom_bottom" } }));
      const stoneJob = { hard: 3.5, tool: "pickaxe", tier: 1, sound: "stone" };
      defBlock("smoker", "烟熏炉", Object.assign({}, stoneJob, { tex: { top: "smoker_top", bottom: "smoker_bottom", side: "smoker_side", front: "smoker_front" } }));
      defBlock("lit_smoker", "燃烧中的烟熏炉", Object.assign({}, stoneJob, { tex: { top: "smoker_top", bottom: "smoker_bottom", side: "smoker_side", front: "smoker_front_on" }, emit: 13, drop: "smoker", noItem: true }));
      defBlock("blast_furnace", "高炉", Object.assign({}, stoneJob, { tex: { top: "blast_furnace_top", side: "blast_furnace_side", front: "blast_furnace_front" } }));
      defBlock("lit_blast_furnace", "燃烧中的高炉", Object.assign({}, stoneJob, { tex: { top: "blast_furnace_top", side: "blast_furnace_side", front: "blast_furnace_front_on" }, emit: 13, drop: "blast_furnace", noItem: true }));
      defBlock("bell", "钟", { tex: { top: "mcl_bells_bell_top", side: "mcl_bells_bell_top", bottom: "mcl_bells_bell_bottom" }, texNames: ["spruce_planks"], shape: "boxes", opaque: false, render: "cutout", boxes: () => bellBoxes(), hard: 5, tool: "pickaxe", sound: "metal" });
      defBlock("monster_spawner", "刷怪笼", { tex: "mob_spawner", opaque: false, render: "cutout", hard: 5, tool: "pickaxe", tier: 1, drop: null, xp: 20, sound: "metal", noSilk: true });
    },
    items() {
      const icon = { bell: "mcl_bells_bell" };
      for (const k in icon) if (ITEMS[k] && PACK_IMG[icon[k]]) ITEMS[k].icon = icon[k];
      const kinds = { sword: ["剑", 8, "default_tool_netheritesword"], pickaxe: ["镐", 6, "default_tool_netheritepick"], axe: ["斧", 10, "default_tool_netheriteaxe"], shovel: ["锹", 6.5, "default_tool_netheriteshovel"], hoe: ["锄", 1, "farming_tool_netheritehoe"] };
      for (const k in kinds) {
        const n = "netherite_" + k;
        if (ITEMS[n]) continue;
        defItem(n, "下界合金" + kinds[k][0], { tool: { type: k, tier: 4, speed: 9, dmg: kinds[k][1] }, durability: 2031, icon: kinds[k][2], fireproof: true });
      }
      SND_MAP.bell = "mcl_bells_bell_stroke";
      injectCSS();
    },
    recipes() {
      const has = (n) => !!ITEMS[n];
      const slab = has("oak_slab") ? "oak_slab" : "#planks";
      shaped(["P P", "P P", "PPP"], { P: slab }, "composter");
      shaped(["SSS", " B ", " S "], { S: slab, B: "bookshelf" }, "lectern");
      shaped(["II", "PP", "PP"], { I: "iron_ingot", P: "#planks" }, "smithing_table");
      shaped(["PSP", "P P", "PSP"], { P: "#planks", S: slab }, "barrel");
      shaped([" I ", "SSS"], { I: "iron_ingot", S: "stone" }, "stonecutter");
      shaped(["AA", "PP", "PP"], { A: "paper", P: "#planks" }, "cartography_table");
      shaped(["FF", "PP", "PP"], { F: "flint", P: "#planks" }, "fletching_table");
      shaped(["SS", "PP"], { S: "string", P: "#planks" }, "loom");
      shaped([" L ", "LFL", " L "], { L: "#log", F: "furnace" }, "smoker");
      shaped(["III", "IFI", "SSS"], { I: "iron_ingot", F: "furnace", S: "stone" }, "blast_furnace");
    },
    textures() {
      defTex("v_lectern_top", (p) => {
        planks(p, [162, 130, 78]);
        p.rect(2, 3, 12, 10, [236, 228, 200]);
        p.rect(7, 3, 2, 10, [190, 170, 130]);
        for (let y = 5; y < 12; y += 2) {
          p.rect(3, y, 3, 1, [120, 110, 100]);
          p.rect(10, y, 3, 1, [120, 110, 100]);
        }
      });
      defTex("v_lectern_side", (p) => {
        planks(p, [150, 118, 70]);
        p.rect(0, 0, 16, 2, [110, 84, 50]);
        p.rect(0, 14, 16, 2, [110, 84, 50]);
      });
    },
    useBlock,
    useItem,
    scheduledTick(w, x, y, z, id) {
      if (id === B.composter) {
        if (w.getMeta(x, y, z) === 7) {
          w.setMeta(x, y, z, 8);
          if (w.hooks.sound) w.hooks.sound("dig.grass", x, y, z);
        }
        return true;
      }
      return false;
    },
    blockUpdate(w, x, y, z, id) {
      if (id === B.grass_path) {
        const a = BLOCKS[w.getBlock(x, y + 1, z)];
        if (a.solid && a.opaque) {
          w.setBlock(x, y, z, B.dirt, 0, { noUpdate: true });
          return true;
        }
      }
      return false;
    },
    tick(g) {
      tickVFurnaces(g);
      tickSpawners(g);
    },
    frame(g, dt) {
      if (g.state !== "title") frameSpawners(g, dt);
    }
  });
})();
;
"use strict";
(() => {
  const V = window.VILLAGE = window.VILLAGE || {};
  const REGION = 512;
  const STYLE_OF = { plains: "plains", desert: "desert", taiga: "taiga", snowy_plains: "snowy", savanna: "savanna" };
  const FRONT = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const nameId = (n) => typeof n === "number" ? n : B[n];
  const has = (n) => B[n] !== void 0;
  function materials(style) {
    const stairsOf = (w) => has(w + "_stairs") ? w + "_stairs" : "oak_stairs";
    if (style === "desert") return { log: "sandstone", wall: "sandstone", floor: "sandstone", found: "sandstone", roof: "sandstone", stairs: "sandstone_stairs", slab: "sandstone_slab", fence: null, flat: true, top: "sand", wood: "oak" };
    if (style === "taiga" || style === "snowy") return { log: "spruce_log", wall: "spruce_planks", floor: "spruce_planks", found: "cobblestone", roof: "spruce_planks", stairs: stairsOf("spruce"), slab: has("spruce_slab") ? "spruce_slab" : "oak_slab", fence: has("spruce_fence") ? "spruce_fence" : has("oak_fence") ? "oak_fence" : null, flat: false, snow: style === "snowy", top: style === "snowy" ? "snowy_grass" : "grass_block", wood: "spruce" };
    return { log: "oak_log", wall: "oak_planks", floor: "oak_planks", found: "cobblestone", roof: "oak_planks", stairs: "oak_stairs", slab: "oak_slab", fence: has("oak_fence") ? "oak_fence" : null, flat: false, top: "grass_block", wood: "oak" };
  }
  function lootChest(r, table, rolls) {
    const items = new Array(27).fill(null);
    const pool = table.filter((e) => ITEMS[e[0]]);
    if (!pool.length) return items;
    const tw = pool.reduce((a, e) => a + e[3], 0);
    for (let i = 0; i < rolls; i++) {
      let x = r() * tw, e = pool[0];
      for (const q of pool) {
        x -= q[3];
        if (x <= 0) {
          e = q;
          break;
        }
      }
      const st = { id: e[0], n: e[1] + Math.floor(r() * (e[2] - e[1] + 1)) };
      if (e[0] === "enchanted_book" && typeof ENCHANTS !== "undefined") {
        const ks = Object.keys(ENCHANTS);
        const k = ks[Math.floor(r() * ks.length)];
        st.ench = { [k]: 1 + Math.floor(r() * ENCHANTS[k].max) };
      }
      let slot = Math.floor(r() * 27);
      for (let k = 0; k < 27 && items[slot]; k++) slot = (slot + 1) % 27;
      items[slot] = st;
    }
    return items;
  }
  const LOOT_HOUSE = [["bread", 1, 4, 10], ["apple", 1, 5, 8], ["wheat", 2, 7, 8], ["wheat_seeds", 2, 6, 6], ["emerald", 1, 2, 2], ["oak_sapling", 1, 2, 4], ["paper", 1, 3, 3], ["feather", 1, 2, 3], ["iron_ingot", 1, 2, 2], ["potato", 1, 5, 5], ["carrot", 1, 5, 5]];
  const LOOT_SMITH = [["iron_ingot", 1, 5, 10], ["bread", 1, 3, 15], ["apple", 1, 3, 15], ["gold_ingot", 1, 3, 5], ["iron_pickaxe", 1, 1, 5], ["iron_sword", 1, 1, 5], ["iron_helmet", 1, 1, 5], ["iron_chestplate", 1, 1, 5], ["obsidian", 3, 7, 5], ["oak_sapling", 3, 7, 5], ["diamond", 1, 3, 3], ["emerald", 1, 2, 4]];
  const LOOT_BUTCHER = [["porkchop", 1, 3, 6], ["beef", 1, 3, 6], ["mutton", 1, 3, 6], ["emerald", 1, 1, 1], ["wheat", 1, 3, 6], ["coal", 1, 3, 3]];
  const LOOT_DUNGEON = [["bread", 1, 1, 20], ["wheat", 1, 4, 20], ["iron_ingot", 1, 4, 10], ["gold_ingot", 1, 4, 5], ["bucket", 1, 1, 10], ["redstone", 1, 4, 15], ["coal", 1, 4, 15], ["string", 1, 4, 20], ["gunpowder", 1, 4, 20], ["bone", 1, 8, 20], ["rotten_flesh", 1, 8, 20], ["golden_apple", 1, 1, 15], ["enchanted_golden_apple", 1, 1, 2], ["saddle", 1, 1, 20], ["name_tag", 1, 1, 20], ["enchanted_book", 1, 1, 10], ["music_disc_13", 1, 1, 4], ["music_disc_cat", 1, 1, 4], ["diamond", 1, 1, 2]];
  function shell(L, w, d, H, M, opts) {
    opts = opts || {};
    const wall = opts.wall || M.wall, corner = opts.corner || M.log;
    for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) {
      const edge = x === 0 || z === 0 || x === w - 1 || z === d - 1;
      L(x, 0, z, edge ? M.found : opts.floor || M.floor);
      if (!edge) continue;
      const cor = (x === 0 || x === w - 1) && (z === 0 || z === d - 1);
      for (let y = 1; y <= H; y++) L(x, y, z, cor ? corner : wall);
    }
    const glass = has("glass_pane") ? "glass_pane" : "glass";
    if (H >= 3) {
      for (const z of [Math.floor(d / 2)]) {
        L(0, 2, z, glass);
        L(w - 1, 2, z, glass);
      }
      if (w >= 7) {
        L(1, 2, 0, glass);
        L(w - 2, 2, 0, glass);
      }
      if (w >= 5) L(Math.floor(w / 2), 2, d - 1, glass);
    }
    const dx = Math.floor(w / 2);
    const door = M.log && String(M.log).startsWith("spruce") && has("spruce_door") ? "spruce_door" : has("oak_door") ? "oak_door" : null;
    if (door) {
      L(dx, 1, 0, door, 0);
      L(dx, 2, 0, door, 8);
    } else {
      L(dx, 1, 0, 0);
      L(dx, 2, 0, 0);
    }
    roof(L, w, d, H, M);
  }
  function roof(L, w, d, H, M) {
    if (M.flat) {
      for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) L(x, H + 1, z, M.roof);
      for (let x = 0; x < w; x++) {
        L(x, H + 2, 0, M.slab);
        L(x, H + 2, d - 1, M.slab);
      }
      for (let z = 1; z < d - 1; z++) {
        L(0, H + 2, z, M.slab);
        L(w - 1, H + 2, z, M.slab);
      }
      return;
    }
    for (let k = 0; ; k++) {
      const z1 = -1 + k, z2 = d - k, y = H + 1 + k;
      for (let x = -1; x <= w; x++) {
        if (z1 < z2) {
          L(x, y, z1, M.stairs, 0);
          L(x, y, z2, M.stairs, 2);
        } else if (z1 === z2) L(x, y, z1, M.slab || M.roof);
      }
      if (z1 >= z2 - 1) {
        if (z1 === z2 - 1 && M.snow) for (let x = -1; x <= w; x++) {
          L(x, y + 1, z1, "snow_block");
          L(x, y + 1, z2, "snow_block");
        }
        break;
      }
      for (let z = z1 + 1; z < z2; z++) {
        L(0, y, z, M.wall);
        L(w - 1, y, z, M.wall);
      }
      if (M.snow && k === 0) {
      }
    }
  }
  const roofH = (d, flat) => flat ? 2 : Math.ceil((d + 2) / 2) + 1;
  const TEMPLATES = {
    small: { w: 5, d: 5, H: 3, weight: 5, build(L, M, ctx) {
      shell(L, 5, 5, 3, M);
      ctx.bed(1, 1, 3);
      if (ctx.job) ctx.jobAt(3, 1, 3, ctx.job, 2);
      L(1, 1, 1, "torch");
    } },
    medium: { w: 7, d: 6, H: 3, weight: 4, build(L, M, ctx) {
      shell(L, 7, 6, 3, M);
      ctx.bed(1, 1, 4);
      ctx.bed(2, 1, 4);
      if (ctx.job) ctx.jobAt(5, 1, 4, ctx.job, 2);
      L(5, 1, 1, "crafting_table");
      ctx.chest(1, 1, 1, LOOT_HOUSE, 0);
      L(4, 1, 4, "torch");
    } },
    library: { w: 7, d: 7, H: 4, weight: 2, job: "lectern", build(L, M, ctx) {
      shell(L, 7, 7, 4, M);
      for (let x = 1; x <= 5; x++) for (let y = 1; y <= 2; y++) L(x, y, 5, "bookshelf");
      for (let z = 2; z <= 4; z++) {
        L(1, 1, z, "bookshelf");
        L(5, 1, z, "bookshelf");
      }
      ctx.jobAt(3, 1, 3, "lectern", 0);
      ctx.bed(4, 1, 1);
      L(2, 1, 1, "torch");
    } },
    smithy: { w: 9, d: 7, H: 4, weight: 2, build(L, M, ctx) {
      const st = M.flat ? M : Object.assign({}, M, { wall: "cobblestone", floor: "cobblestone", corner: M.log });
      shell(L, 9, 7, 4, st, { wall: M.flat ? M.wall : "cobblestone", floor: M.flat ? M.floor : "stone" });
      L(1, 1, 5, "furnace", 2);
      L(2, 1, 5, "furnace", 2);
      ctx.chest(3, 1, 5, LOOT_SMITH, 2);
      const j1 = has("grindstone") ? "grindstone" : "smithing_table";
      ctx.jobAt(7, 1, 5, j1, 2);
      ctx.jobAt(7, 1, 3, "blast_furnace", 1);
      if (j1 !== "smithing_table") ctx.jobAt(7, 1, 1, "smithing_table", 1);
      if (has("anvil")) L(5, 1, 5, "anvil");
      ctx.bed(1, 1, 1);
      ctx.bed(1, 1, 2);
      if (j1 !== "smithing_table") ctx.bed(1, 1, 3);
      L(4, 1, 3, "torch");
    } },
    butcher: { w: 7, d: 6, H: 3, weight: 2, build(L, M, ctx) {
      shell(L, 7, 6, 3, M, { floor: M.flat ? M.floor : "stone" });
      ctx.jobAt(5, 1, 4, "smoker", 2);
      ctx.chest(4, 1, 4, LOOT_BUTCHER, 2);
      L(1, 1, 1, "hay_block");
      ctx.bed(1, 1, 4);
      L(5, 1, 1, "torch");
    } },
    temple: { w: 5, d: 5, H: 6, weight: 1, need: "brewing_stand", build(L, M, ctx) {
      shell(L, 5, 5, 6, M, { wall: M.flat ? M.wall : "cobblestone", corner: M.flat ? M.log : "cobblestone" });
      ctx.jobAt(2, 1, 3, "brewing_stand", 0);
      ctx.bed(1, 1, 1);
      L(3, 1, 1, "torch");
    } },
    farm: { w: 9, d: 7, H: 0, weight: 3, farm: true, build(L, M, ctx) {
      const crops = [B.wheat].concat(BLOCKS.filter((b) => b.crop && b.name !== "wheat").map((b) => b.id));
      const crop = crops[Math.floor(ctx.r() * crops.length)];
      for (let x = 0; x < 9; x++) for (let z = 0; z < 7; z++) {
        const edge = x === 0 || z === 0 || x === 8 || z === 6;
        for (let y = 1; y <= 4; y++) L(x, y, z, 0);
        if (edge) {
          L(x, 0, z, M.flat ? "sandstone" : M.log);
          continue;
        }
        if (z === 3) {
          L(x, 0, z, "water");
          L(x, -1, z, M.found);
          continue;
        }
        L(x, 0, z, "farmland");
        L(x, -1, z, "dirt");
        L(x, 1, z, crop, Math.floor(ctx.r() * 8));
      }
      ctx.jobAt(4, 1, 0, "composter", 0);
      if (!M.flat) L(0, 1, 0, "hay_block");
    } }
  };
  const planCache = /* @__PURE__ */ new Map();
  function rectsHit(a, b, m) {
    return a.x0 - m <= b.x1 && a.x1 + m >= b.x0 && a.z0 - m <= b.z1 && a.z1 + m >= b.z0;
  }
  function regionPlan(world, rx, rz) {
    const key = world.seed + ":" + rx + "," + rz;
    if (planCache.has(key)) return planCache.get(key);
    let plan = null;
    try {
      plan = makePlan(world, rx, rz);
    } catch (e) {
      console.error(e);
    }
    if (planCache.size > 64) planCache.delete(planCache.keys().next().value);
    planCache.set(key, plan);
    return plan;
  }
  V.regionPlan = regionPlan;
  function makePlan(world, rx, rz) {
    const r = mulberry32(hash3(world.seed, rx, 7331, rz));
    if (r() > 0.4) return null;
    let cx, cz, info, style;
    for (let a = 0; a < 4 && !style; a++) {
      cx = rx * REGION + 64 + Math.floor(r() * (REGION - 128));
      cz = rz * REGION + 64 + Math.floor(r() * (REGION - 128));
      info = world.columnInfo(cx, cz);
      const s = STYLE_OF[info.biome];
      if (!s || info.h < SEA + 1 || info.h > SEA + 37 || info.mf > 0.35) continue;
      let ok = true;
      for (let i = 0; i < 8 && ok; i++) {
        const ang = i * Math.PI / 4;
        const h = world.columnInfo(cx + Math.round(Math.cos(ang) * 14), cz + Math.round(Math.sin(ang) * 14)).h;
        if (Math.abs(h - info.h) > 6 || h < SEA) ok = false;
      }
      if (ok) style = s;
    }
    if (!style) return null;
    const M = materials(style);
    const ch = (x, z) => world.columnInfo(x, z).h;
    const plan = { id: rx + "," + rz, rx, rz, cx, cz, y: info.h, style, biome: info.biome, M, roads: [], houses: [], elems: [], beds: [], jobs: [], lamps: [], occ: [] };
    const occ = plan.occ;
    const plaza = { x0: cx - 4, z0: cz - 4, x1: cx + 4, z1: cz + 4 };
    plan.roads.push(plaza);
    occ.push(plaza);
    plan.bell = [cx - 3, info.h + 1, cz - 3];
    plan.center = [cx + 0.5, info.h + 1, cz + 0.5];
    const segs = [];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dz] of dirs) {
      if (segs.length >= 2 && r() < 0.15) continue;
      const len = 22 + Math.floor(r() * 22);
      segs.push({ ox: cx + dx * 5, oz: cz + dz * 5, dx, dz, len });
    }
    for (const s of segs.slice()) {
      if (r() < 0.65) {
        const t = 10 + Math.floor(r() * Math.max(1, s.len - 16)), side = r() < 0.5 ? -1 : 1;
        const px2 = -s.dz * side, pz = s.dx * side;
        segs.push({ ox: s.ox + s.dx * t + px2 * 2, oz: s.oz + s.dz * t + pz * 2, dx: px2, dz: pz, len: 12 + Math.floor(r() * 14) });
      }
    }
    const segRect = (s) => {
      const ex = s.ox + s.dx * (s.len - 1), ez = s.oz + s.dz * (s.len - 1), px2 = Math.abs(s.dz), pz = Math.abs(s.dx);
      return { x0: Math.min(s.ox, ex) - px2, x1: Math.max(s.ox, ex) + px2, z0: Math.min(s.oz, ez) - pz, z1: Math.max(s.oz, ez) + pz };
    };
    for (const s of segs) {
      let L = 0;
      for (; L < s.len; L++) {
        const h = ch(s.ox + s.dx * L, s.oz + s.dz * L);
        if (Math.abs(h - info.h) > 12) break;
      }
      s.len = L;
      if (s.len < 6) {
        s.len = 0;
        continue;
      }
      const rc = segRect(s);
      plan.roads.push(rc);
      occ.push(rc);
    }
    const jobPool = ["loom", "fletching_table", "cartography_table", "stonecutter", "barrel", "cauldron", "composter", "lectern", "smoker", "smithing_table"].filter(has);
    for (let i = jobPool.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [jobPool[i], jobPool[j]] = [jobPool[j], jobPool[i]];
    }
    let jobIdx = 0;
    const tw = Object.values(TEMPLATES).filter((t) => !t.need || has(t.need));
    const pickT = () => {
      let sum = 0;
      for (const t of tw) sum += t.weight;
      let x = r() * sum;
      for (const t of tw) {
        x -= t.weight;
        if (x <= 0) return t;
      }
      return tw[0];
    };
    const counts = {};
    for (const s of segs) {
      if (!s.len) continue;
      const px2 = -s.dz, pz = s.dx;
      for (const side of [-1, 1]) {
        let t = 1 + Math.floor(r() * 3);
        while (t < s.len - 3 && plan.houses.length < 16) {
          let T = pickT();
          const name = Object.keys(TEMPLATES).find((k) => TEMPLATES[k] === T);
          if ((name === "smithy" || name === "library" || name === "temple") && counts[name] >= 1) T = TEMPLATES.small;
          const tname = Object.keys(TEMPLATES).find((k) => TEMPLATES[k] === T);
          const fv = [-side * px2, -side * pz];
          const f = FRONT.findIndex((v) => v[0] === fv[0] && v[1] === fv[1]);
          const W = f % 2 ? T.d : T.w, D = f % 2 ? T.w : T.d;
          const along = s.dx ? W : D, depth = s.dx ? D : W;
          const a0 = t, a1 = t + along - 1, b0 = side * 3, b1 = side * (2 + depth);
          const xs = [s.ox + s.dx * a0 + px2 * b0, s.ox + s.dx * a1 + px2 * b1], zs = [s.oz + s.dz * a0 + pz * b0, s.oz + s.dz * a1 + pz * b1];
          const rc = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
          let ok = a1 < s.len && !occ.some((o) => rectsHit(o, rc, 1));
          let base = 0;
          if (ok) {
            const hs = [ch(rc.x0, rc.z0), ch(rc.x1, rc.z0), ch(rc.x0, rc.z1), ch(rc.x1, rc.z1), ch(rc.x0 + rc.x1 >> 1, rc.z0 + rc.z1 >> 1)];
            const lo = Math.min(...hs), hi = Math.max(...hs);
            if (lo < SEA || hi - lo > 5) ok = false;
            base = Math.round(hs.reduce((a, b) => a + b, 0) / hs.length);
          }
          if (!ok) {
            t += 1;
            continue;
          }
          counts[tname] = (counts[tname] || 0) + 1;
          const h = { t: tname, T, f, rc, base, seed: Math.floor(r() * 1e9) };
          if (!T.job && tname !== "smithy" && tname !== "butcher" && tname !== "farm" && tname !== "temple") h.job = r() < 0.85 ? jobPool[jobIdx++ % jobPool.length] : null;
          if (!T.farm) {
            const dl = Math.floor(T.w / 2);
            const lw = toWorldFn(h)(dl, 0, -1);
            h.door = [lw[0], lw[2]];
            h.doorIn = toWorldFn(h)(dl, 0, 1);
            plan.elems.push({ kind: "doorpath", x: lw[0], z: lw[2], y: base, rc: { x0: lw[0], x1: lw[0], z0: lw[2], z1: lw[2] } });
          }
          plan.houses.push(h);
          occ.push(rc);
          t += along + 1 + Math.floor(r() * 3);
        }
      }
    }
    for (const s of segs) {
      if (!s.len) continue;
      const px2 = -s.dz, pz = s.dx;
      for (let t = 4; t < s.len; t += 9 + Math.floor(r() * 4)) {
        const side = r() < 0.5 ? -1 : 1;
        const x = s.ox + s.dx * t + px2 * side * 2, z = s.oz + s.dz * t + pz * side * 2;
        const rc = { x0: x, x1: x, z0: z, z1: z };
        if (occ.some((o) => rectsHit(o, rc, 0)) || plan.elems.some((e) => e.kind === "doorpath" && Math.abs(e.x - x) <= 1 && Math.abs(e.z - z) <= 1)) continue;
        const y = ch(x, z);
        if (y < SEA) continue;
        plan.lamps.push([x, y, z]);
        plan.elems.push({ kind: "lamp", x, z, y, rc });
      }
    }
    for (const h of plan.houses) {
      const ctx = fakeCtx(h, plan);
      h.T.build(ctx.L, plan.M, ctx);
    }
    let bb = { x0: plaza.x0, x1: plaza.x1, z0: plaza.z0, z1: plaza.z1 };
    for (const o of occ.concat(plan.elems.map((e) => e.rc))) bb = { x0: Math.min(bb.x0, o.x0), x1: Math.max(bb.x1, o.x1), z0: Math.min(bb.z0, o.z0), z1: Math.max(bb.z1, o.z1) };
    plan.bbox = { x0: bb.x0 - 3, x1: bb.x1 + 3, z0: bb.z0 - 3, z1: bb.z1 + 3 };
    plan.golem = [cx + 3, info.h + 1, cz + 6];
    return plan;
  }
  function toWorldFn(h) {
    const T = h.T, f = h.f, rc = h.rc;
    const rot = (x, z) => {
      for (let k = 0; k < f; k++) {
        const t = x;
        x = -z;
        z = t;
      }
      return [x, z];
    };
    const cs = [rot(0, 0), rot(T.w - 1, 0), rot(0, T.d - 1), rot(T.w - 1, T.d - 1)];
    const mx = Math.min(...cs.map((c) => c[0])), mz = Math.min(...cs.map((c) => c[1]));
    return (lx, ly, lz) => {
      const [x, z] = rot(lx, lz);
      return [rc.x0 + x - mx, h.base + ly, rc.z0 + z - mz];
    };
  }
  const rotMeta = (m, f) => m & ~3 | m + f & 3;
  function fakeCtx(h, plan) {
    const tw = toWorldFn(h);
    h.beds = [];
    h.jobs = [];
    const ctx = {
      r: mulberry32(h.seed),
      job: h.job,
      L: () => {
      },
      bed: (x, y, z) => {
        const p = tw(x, y, z);
        h.beds.push(p);
        plan.beds.push(p);
      },
      jobAt: (x, y, z, name) => {
        if (!has(name)) return;
        const p = tw(x, y, z);
        const j = { pos: p, block: name, house: plan.houses.indexOf(h) };
        h.jobs.push(j);
        plan.jobs.push(j);
      },
      chest: () => {
      }
    };
    return ctx;
  }
  function genVillageChunk(world, ch, cols, plan) {
    const bx = ch.cx * 16, bz = ch.cz * 16, b = ch.blocks, mt = ch.meta, M = plan.M;
    const crc = { x0: bx, x1: bx + 15, z0: bz, z1: bz + 15 };
    if (!rectsHit(plan.bbox, crc, 0)) return false;
    const put = (x, y, z, n, m) => {
      const lx = x - bx, lz = z - bz;
      if (lx < 0 || lx > 15 || lz < 0 || lz > 15 || y < 1 || y >= CH) return;
      const id = nameId(n);
      if (id === void 0) return;
      const i = idx3(lx, y, lz);
      b[i] = id;
      mt[i] = m || 0;
    };
    const get = (x, y, z) => b[idx3(x - bx, y, z - bz)];
    const colH = (x, z) => {
      const lx = x - bx, lz = z - bz;
      return lx >= -1 && lx <= 16 && lz >= -1 && lz <= 16 ? cols[(lz + 1) * 18 + lx + 1].h : world.columnInfo(x, z).h;
    };
    const inC = (x, z) => x >= bx && x <= bx + 15 && z >= bz && z <= bz + 15;
    const pathAt = (x, z, y) => {
      if (!inC(x, z)) return;
      const h = y === void 0 ? colH(x, z) : y;
      if (h < SEA) {
        put(x, SEA, z, M.wood + "_planks");
        for (let yy = SEA + 1; yy <= SEA + 4; yy++) put(x, yy, z, 0);
        return;
      }
      put(x, h, z, "grass_path");
      if (get(x, h - 1, z) === 0 || isLiquid(get(x, h - 1, z))) put(x, h - 1, z, "dirt");
      for (let yy = h + 1; yy <= h + 6; yy++) {
        const id = get(x, yy, z);
        if (id && !BLOCKS[id].replaceable && !BLOCKS[id].leaves && !BLOCKS[id].plant && id !== B[M.wood + "_log"] && id !== B.oak_log && id !== B.spruce_log && id !== B.birch_log) break;
        put(x, yy, z, 0);
      }
    };
    for (const rc of plan.roads) {
      if (!rectsHit(rc, crc, 0)) continue;
      for (let x = Math.max(rc.x0, bx); x <= Math.min(rc.x1, bx + 15); x++) for (let z = Math.max(rc.z0, bz); z <= Math.min(rc.z1, bz + 15); z++) pathAt(x, z);
    }
    const c = plan, wy = c.y;
    if (rectsHit({ x0: c.cx - 4, x1: c.cx + 4, z0: c.cz - 4, z1: c.cz + 4 }, crc, 0)) {
      for (let x = c.cx - 1; x <= c.cx + 2; x++) for (let z = c.cz - 1; z <= c.cz + 2; z++) {
        const inner = x >= c.cx && x <= c.cx + 1 && z >= c.cz && z <= c.cz + 1;
        for (let y = wy - 4; y <= wy + 5; y++) put(x, y, z, 0);
        put(x, wy - 5, z, M.found);
        if (inner) {
          for (let y = wy - 4; y <= wy; y++) put(x, y, z, "water");
        } else {
          for (let y = wy - 4; y <= wy; y++) put(x, y, z, M.found);
          put(x, wy + 1, z, M.found);
        }
        const corner = (x === c.cx - 1 || x === c.cx + 2) && (z === c.cz - 1 || z === c.cz + 2);
        if (corner) {
          put(x, wy + 2, z, M.fence || M.log);
          put(x, wy + 3, z, M.fence || M.log);
        }
        put(x, wy + 4, z, M.flat ? "sandstone_slab" : M.found);
      }
      put(c.bell[0], c.bell[1], c.bell[2], "bell");
      put(c.bell[0], c.bell[1] - 1, c.bell[2], M.found);
    }
    for (const h of plan.houses) {
      if (!rectsHit(h.rc, crc, 2)) continue;
      const tw = toWorldFn(h), T = h.T, base = h.base, rc = h.rc;
      const top = T.H + roofH(T.d, M.flat) + 2;
      for (let x = rc.x0 - 1; x <= rc.x1 + 1; x++) for (let z = rc.z0 - 1; z <= rc.z1 + 1; z++) {
        if (!inC(x, z)) continue;
        const inside = x >= rc.x0 && x <= rc.x1 && z >= rc.z0 && z <= rc.z1, cH = colH(x, z);
        for (let y = base + 1; y <= base + top; y++) put(x, y, z, 0);
        if (inside) {
          for (let y = Math.min(cH, base - 1); y < base; y++) if (y >= cH - 1 || get(x, y, z) === 0 || isLiquid(get(x, y, z))) put(x, y, z, T.farm ? "dirt" : M.found);
        } else if (cH >= base) {
          put(x, base, z, M.top);
        } else for (let y = cH + 1; y < base; y++) put(x, y, z, "dirt"), put(x, base, z, M.top);
      }
      const r = mulberry32(h.seed);
      const L = (lx, ly, lz, n, m) => {
        const p = tw(lx, ly, lz), id = nameId(n);
        if (id === void 0) return;
        const d = BLOCKS[id];
        const meta = d.shape === "stairs" || d.tex && d.tex.front || d.name.endsWith("_door") ? rotMeta(m || 0, h.f) : m || 0;
        put(p[0], p[1], p[2], id, meta);
      };
      const ctx = {
        r,
        job: h.job,
        bed: (x, y, z) => L(x, y, z, "red_bed"),
        jobAt: (x, y, z, name, m) => L(x, y, z, name, m || 0),
        chest: (x, y, z, table, m) => {
          const p = tw(x, y, z);
          if (!inC(p[0], p[2])) return;
          L(x, y, z, "chest", m || 0);
          const k = p.join(",");
          if (!world.tiles.has(k)) world.tiles.set(k, { type: "chest", items: lootChest(mulberry32(hash3(world.seed, p[0], p[1], p[2])), table, 3 + Math.floor(r() * 4)) });
        }
      };
      T.build(L, M, ctx);
    }
    for (const e of plan.elems) {
      if (!rectsHit(e.rc, crc, 0)) continue;
      if (e.kind === "doorpath") pathAt(e.x, e.z, e.y);
      else if (e.kind === "lamp") {
        const y = colH(e.x, e.z);
        put(e.x, y, e.z, M.found);
        if (M.fence) {
          put(e.x, y + 1, e.z, M.fence);
          put(e.x, y + 2, e.z, M.fence);
          put(e.x, y + 3, e.z, M.wood + "_planks");
          put(e.x, y + 4, e.z, "torch");
        } else {
          put(e.x, y + 1, e.z, M.log);
          put(e.x, y + 2, e.z, M.log);
          put(e.x, y + 3, e.z, "torch");
        }
      }
    }
    return true;
  }
  function plansNear(world, x0, z0, x1, z1) {
    const out = [];
    for (let rx = Math.floor((x0 - 100) / REGION); rx <= Math.floor((x1 + 100) / REGION); rx++)
      for (let rz = Math.floor((z0 - 100) / REGION); rz <= Math.floor((z1 + 100) / REGION); rz++) {
        const p = regionPlan(world, rx, rz);
        if (p && rectsHit(p.bbox, { x0, x1, z0, z1 }, 0)) out.push(p);
      }
    return out;
  }
  V.plansNear = plansNear;
  V.locate = (world, x, z, maxR) => {
    let best = null;
    const R = maxR || 10, rx0 = Math.floor(x / REGION), rz0 = Math.floor(z / REGION);
    for (let rx = rx0 - R; rx <= rx0 + R; rx++) for (let rz = rz0 - R; rz <= rz0 + R; rz++) {
      const p = regionPlan(world, rx, rz);
      if (!p) continue;
      const d = Math.hypot(p.cx - x, p.cz - z);
      if (!best || d < best.d) best = { plan: p, d };
    }
    return best;
  };
  function desertWell(world, ch, cols) {
    const r = mulberry32(hash3(world.seed, ch.cx, 4011, ch.cz));
    if (r() > 1 / 120) return;
    const ci = cols[(8 + 1) * 18 + 9];
    if (ci.biome !== "desert" || ci.h < SEA + 1) return;
    const b = ch.blocks, y = ci.h, ox = 5, oz = 5;
    for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) if (Math.abs(cols[(oz + z + 1) * 18 + ox + x + 1].h - y) > 2) return;
    const P = (x, yy, z, n) => {
      b[idx3(ox + x, yy, oz + z)] = nameId(n) || 0;
    };
    for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) {
      for (let yy = y - 3; yy <= y; yy++) P(x, yy, z, "sandstone");
      for (let yy = y + 1; yy <= y + 5; yy++) P(x, yy, z, 0);
    }
    P(2, y, 2, "water");
    P(2, y - 1, 2, "water");
    for (const [x, z] of [[1, 2], [3, 2], [2, 1], [2, 3]]) P(x, y + 1, z, "sandstone_slab");
    for (const [x, z] of [[0, 2], [4, 2], [2, 0], [2, 4]]) P(x, y + 1, z, "sandstone_slab");
    for (const [x, z] of [[1, 1], [1, 3], [3, 1], [3, 3]]) {
      P(x, y + 1, z, "sandstone");
      P(x, y + 2, z, "sandstone");
    }
    for (let x = 1; x <= 3; x++) for (let z = 1; z <= 3; z++) P(x, y + 3, z, x === 2 && z === 2 ? "sandstone" : "sandstone_slab");
    for (const [x, z] of [[1, 1], [1, 3], [3, 1], [3, 3]]) P(x, y + 3, z, "sandstone");
    V.wells = V.wells || [];
    V.wells.push([ch.cx * 16 + ox + 2, y, ch.cz * 16 + oz + 2]);
  }
  V.dungeons = [];
  function dungeon(world, ch, cols) {
    const r = mulberry32(hash3(world.seed, ch.cx, 5151, ch.cz));
    if (r() > 0.14) return;
    const lx = 1 + Math.floor(r() * 6), lz = 1 + Math.floor(r() * 6), y = 12 + Math.floor(r() * 34);
    const b = ch.blocks;
    let minH = 999;
    for (let x = lx; x < lx + 9; x++) for (let z = lz; z < lz + 9; z++) minH = Math.min(minH, cols[(z + 1) * 18 + x + 1].h);
    if (minH < y + 10) return;
    let air = 0, wet = 0;
    for (let x = lx; x < lx + 9; x++) for (let z = lz; z < lz + 9; z++) for (let yy = y; yy <= y + 5; yy++) {
      const id = b[idx3(x, yy, z)];
      if (id === 0) air++;
      else if (isLiquid(id)) wet++;
    }
    if (wet > 0 || air > 9 * 9 * 6 * 0.3) return;
    for (let x = 0; x < 9; x++) for (let z = 0; z < 9; z++) for (let yy = 0; yy <= 5; yy++) {
      const i = idx3(lx + x, y + yy, lz + z);
      const wall = x === 0 || z === 0 || x === 8 || z === 8 || yy === 0 || yy === 5;
      if (!wall) {
        b[i] = 0;
        continue;
      }
      if (b[i] === 0 && yy > 0) continue;
      b[i] = yy === 0 ? r() < 0.6 ? B.mossy_cobblestone : B.cobblestone : r() < 0.2 ? B.mossy_cobblestone : B.cobblestone;
    }
    const mobs = ["zombie", "zombie", "skeleton", "spider"];
    const mob = mobs[Math.floor(r() * mobs.length)];
    const sx = ch.cx * 16 + lx + 4, sz = ch.cz * 16 + lz + 4;
    b[idx3(lx + 4, y + 1, lz + 4)] = B.monster_spawner;
    world.tiles.set(sx + "," + (y + 1) + "," + sz, { type: "spawner", mob, delay: 200 });
    const n = 1 + Math.floor(r() * 2);
    const spots = [[1, 4], [7, 4], [4, 1], [4, 7]];
    for (let i = 0; i < n; i++) {
      const [cxl, czl] = spots[Math.floor(r() * 4)];
      const i3 = idx3(lx + cxl, y + 1, lz + czl);
      if (b[i3] === B.chest) continue;
      b[i3] = B.chest;
      ch.meta[i3] = 0;
      const wx = ch.cx * 16 + lx + cxl, wz = ch.cz * 16 + lz + czl;
      const k = wx + "," + (y + 1) + "," + wz;
      if (!world.tiles.has(k)) world.tiles.set(k, { type: "chest", items: lootChest(r, LOOT_DUNGEON, 4 + Math.floor(r() * 5)) });
    }
    V.dungeons.push({ pos: [sx, y + 1, sz], mob });
  }
  FEATURES.push({
    name: "village_gen",
    genChunk(world, ch, cols) {
      if (world.dim !== "overworld") return;
      dungeon(world, ch, cols);
      const bx = ch.cx * 16, bz = ch.cz * 16;
      let inVillage = false;
      for (const p of plansNear(world, bx, bz, bx + 15, bz + 15)) if (genVillageChunk(world, ch, cols, p)) inVillage = true;
      if (!inVillage) desertWell(world, ch, cols);
    }
  });
  COMMANDS.locatevillage = (a, ui, g) => {
    const p = g.player;
    if (g.world.dim !== "overworld") {
      ui.chat("错误：只有主世界有村庄");
      return;
    }
    const res = V.locate(g.world, Math.floor(p.pos.x), Math.floor(p.pos.z));
    if (!res) {
      ui.chat("错误：附近 5000 格内未找到村庄");
      return;
    }
    const pl = res.plan;
    ui.chat(`最近的村庄（${BIOMES[pl.biome] ? BIOMES[pl.biome].zh : pl.biome}）位于 [${pl.cx}, ${pl.y + 1}, ${pl.cz}]（距离 ${Math.round(res.d)} 格）`);
    if (a[1] === "tp") {
      p.pos.set(pl.cx + 0.5, pl.y + 12, pl.cz + 6.5);
      p.vel.set(0, 0, 0);
      p.fallDist = 0;
      ui.chat("已传送到村庄");
    }
  };
})();
;
"use strict";
(() => {
  const V = window.VILLAGE = window.VILLAGE || {};
  const rn = (n) => Math.floor(Math.random() * (n + 1));
  const LV_ZH = ["新手", "学徒", "老手", "专家", "大师"];
  const LV_XP = [0, 10, 70, 150, 250];
  const UNDEAD_HUNTERS = ["zombie", "husk", "drowned", "zombie_villager"];
  const buy = (id, n, max, vxp) => () => ({ a: { id, n }, out: { id: "emerald", n: 1 }, max: max || 16, vxp: vxp || 2 });
  const sell = (e, id, n, max, vxp, ench) => () => ({ a: { id: "emerald", n: e }, out: Object.assign({ id, n: n || 1 }, ench ? { ench } : {}), max: max || 12, vxp: vxp || 1 });
  const swap = (e, bid, bn, id, n) => () => ({ a: { id: "emerald", n: e }, b: { id: bid, n: bn }, out: { id, n }, max: 16, vxp: 1 });
  const enchBook = () => {
    if (!ITEMS.enchanted_book || typeof ENCHANTS === "undefined") return null;
    const ks = Object.keys(ENCHANTS), k = ks[Math.floor(Math.random() * ks.length)], lv = 1 + rn(ENCHANTS[k].max - 1);
    return { a: { id: "emerald", n: Math.min(64, 2 + 3 * lv + rn(5 + lv * 10)) }, b: { id: "book", n: 1 }, out: { id: "enchanted_book", n: 1, ench: { [k]: lv } }, max: 12, vxp: 5 };
  };
  const enchSell = (e, id) => () => {
    if (!ITEMS[id]) return null;
    const pool = typeof ENCHANTS === "undefined" ? [] : Object.keys(ENCHANTS).filter((k) => enchApplies(id, k) && k !== "mending");
    const o = sell(e, id, 1, 3, 15)();
    if (pool.length) {
      const k = pool[Math.floor(Math.random() * pool.length)];
      o.out.ench = { [k]: 1 + rn(Math.min(2, ENCHANTS[k].max - 1)) };
    }
    return o;
  };
  const TRADES = {
    farmer: [[buy("wheat", 20), buy("potato", 26), buy("carrot", 22), buy("beetroot", 15), sell(1, "bread", 6, 16)], [buy("pumpkin", 6, 12, 10), sell(1, "pumpkin_pie", 4), sell(1, "apple", 4, 16, 5)], [buy("melon", 4, 12, 20), sell(3, "cookie", 18)], [sell(1, "cake", 1), sell(1, "suspicious_stew", 1), sell(2, "hay_block", 1, 12, 15)], [sell(3, "golden_carrot", 3, 12, 30), sell(4, "glistering_melon_slice", 3, 12, 30)]],
    librarian: [[buy("paper", 24), sell(9, "bookshelf", 1), enchBook], [buy("book", 4, 12, 10), sell(1, "lantern", 1, 12, 5), enchBook], [buy("ink_sac", 5, 12, 20), sell(1, "glass", 4, 12, 10), enchBook], [buy("writable_book", 2, 12, 30), sell(5, "clock", 1, 12, 15), sell(4, "compass", 1, 12, 15)], [sell(20, "name_tag", 1, 12, 30), enchBook]],
    armorer: [[buy("coal", 15), sell(7, "iron_leggings"), sell(4, "iron_boots"), sell(5, "iron_helmet"), sell(9, "iron_chestplate")], [buy("iron_ingot", 4, 12, 10), sell(36, "bell", 1, 12, 5), sell(1, "chainmail_boots", 1, 12, 5), sell(4, "chainmail_leggings", 1, 12, 5)], [buy("lava_bucket", 1, 12, 20), buy("diamond", 1, 12, 20), sell(1, "chainmail_helmet", 1, 12, 10), sell(4, "chainmail_chestplate", 1, 12, 10), sell(5, "shield", 1, 12, 10)], [enchSell(14, "diamond_leggings"), enchSell(8, "diamond_boots")], [enchSell(8, "diamond_helmet"), enchSell(16, "diamond_chestplate")]],
    weaponsmith: [[buy("coal", 15), sell(3, "iron_axe"), enchSell(2, "iron_sword")], [buy("iron_ingot", 4, 12, 10), sell(36, "bell", 1, 12, 5)], [buy("flint", 24, 12, 20)], [buy("diamond", 1, 12, 30), enchSell(17, "diamond_axe")], [enchSell(13, "diamond_sword")]],
    toolsmith: [[buy("coal", 15), sell(1, "stone_axe"), sell(1, "stone_shovel"), sell(1, "stone_pickaxe"), sell(1, "stone_hoe")], [buy("iron_ingot", 4, 12, 10), sell(36, "bell", 1, 12, 5)], [buy("flint", 30, 12, 20), enchSell(1, "iron_axe"), enchSell(2, "iron_shovel"), enchSell(3, "iron_pickaxe"), sell(4, "diamond_hoe", 1, 3, 10)], [buy("diamond", 1, 12, 30), enchSell(12, "diamond_axe"), enchSell(5, "diamond_shovel")], [enchSell(13, "diamond_pickaxe")]],
    butcher: [[buy("chicken", 14), buy("porkchop", 7), buy("rabbit", 4), sell(1, "rabbit_stew", 1)], [buy("coal", 15), sell(1, "cooked_porkchop", 5, 16, 5), sell(1, "cooked_chicken", 8, 16, 5)], [buy("mutton", 7, 16, 20), buy("beef", 10, 16, 20)], [buy("dried_kelp_block", 10, 12, 30)], [buy("sweet_berries", 10, 12, 30)]],
    leatherworker: [[buy("leather", 6), sell(3, "leather_leggings"), sell(7, "leather_chestplate")], [buy("flint", 26, 12, 10), sell(5, "leather_helmet", 1, 12, 5), sell(4, "leather_boots", 1, 12, 5)], [buy("rabbit_hide", 9, 12, 20), sell(7, "leather_chestplate", 1, 12, 10)], [sell(6, "leather_horse_armor", 1, 12, 15)], [sell(6, "saddle", 1, 12, 30), sell(5, "leather_helmet", 1, 12, 30)]],
    cleric: [[buy("rotten_flesh", 32), sell(1, "redstone", 2)], [buy("gold_ingot", 3, 12, 10), sell(1, "lapis_lazuli", 1, 12, 5)], [buy("rabbit_foot", 2, 12, 20), sell(4, "glowstone", 1, 12, 10)], [buy("glass_bottle", 9, 12, 30), sell(5, "ender_pearl", 1, 12, 15)], [buy("nether_wart", 22, 12, 30), sell(3, "experience_bottle", 1, 12, 30)]],
    shepherd: [[buy("white_wool", 18), buy("brown_wool", 18), buy("black_wool", 18), buy("gray_wool", 18), sell(2, "shears")], [sell(1, "white_wool", 1, 16, 5), sell(1, "red_wool", 1, 16, 5), sell(1, "blue_wool", 1, 16, 5)], [sell(3, "red_bed", 1, 12, 10), sell(3, "straw_bed", 1, 12, 10)], [sell(1, "cushion", 2, 12, 15)], [sell(2, "painting", 3, 12, 30)]],
    fletcher: [[buy("stick", 32), sell(1, "arrow", 16), swap(1, "gravel", 10, "flint", 10)], [buy("flint", 26, 12, 10), sell(2, "bow", 1, 12, 5)], [buy("string", 14, 16, 20), sell(3, "crossbow", 1, 12, 10)], [buy("feather", 24, 16, 30), enchSell(2, "bow")], [buy("tripwire_hook", 8, 12, 30), enchSell(8, "crossbow")]],
    cartographer: [[buy("paper", 24), buy("glass_pane", 11), buy("glass", 11), sell(7, "map", 1)], [buy("compass", 1, 12, 10), sell(13, "filled_map", 1, 12, 5)], [sell(7, "item_frame", 1, 12, 15)], [sell(3, "white_banner", 1, 12, 15)], [sell(8, "globe_banner_pattern", 1, 12, 30)]],
    mason: [[buy("clay_ball", 10), sell(1, "brick", 10)], [buy("stone", 20, 16, 10), sell(1, "stone_bricks", 4, 16, 5)], [buy("granite", 16, 16, 20), sell(1, "polished_granite", 4, 16, 10), sell(1, "terracotta", 1, 12, 10)], [buy("quartz", 12, 12, 30), sell(1, "mossy_stone_bricks", 4, 12, 15)], [sell(1, "quartz_pillar", 1, 12, 30)]],
    fisherman: [[buy("string", 20), buy("coal", 10), swap(1, "cod", 6, "cooked_cod", 6)], [buy("cod", 15, 16, 10), sell(1, "campfire", 1, 12, 5)], [buy("salmon", 13, 16, 20), enchSell(3, "fishing_rod")], [buy("tropical_fish", 6, 12, 30)], [buy("pufferfish", 4, 12, 30)]]
  };
  const validOffer = (o) => o && ITEMS[o.a.id] && ITEMS[o.out.id] && (!o.b || ITEMS[o.b.id]);
  function rollLevel(prof, lvl, count) {
    const list = (TRADES[prof] || [])[lvl - 1] || [];
    const offers = list.map((f) => f()).filter(validOffer);
    for (let i = offers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [offers[i], offers[j]] = [offers[j], offers[i]];
    }
    return offers.slice(0, count).map((o) => Object.assign(o, { uses: 0, lvl }));
  }
  V.rollLevel = rollLevel;
  function setProf(v, prof) {
    v.prof = prof;
    v.lvl = 1;
    v.xp = 0;
    v.trades = TRADES[prof] ? rollLevel(prof, 1, 3) : [];
  }
  V.setProf = setProf;
  const levelOf = (xp) => {
    let l = 1;
    for (let i = 1; i < 5; i++) if (xp >= LV_XP[i]) l = i + 1;
    return l;
  };
  V.records = {};
  V.worldId = null;
  function getRec(plan, g) {
    let rec = V.records[plan.id];
    if (rec) return rec;
    const r = mulberry32(hash3(g.world.seed, plan.rx, 4646, plan.rz));
    rec = V.records[plan.id] = { id: plan.id, villagers: [], golem: 1, food: 6, breedT: 0 };
    const key = Math.floor(g.time / 12e3);
    const freeJobs = plan.jobs.slice();
    plan.beds.forEach((bed, i) => {
      const v = { uid: plan.id + ":" + i, bed, prof: "none", lvl: 1, xp: 0, trades: [], job: null, restock: key };
      rec.villagers.push(v);
    });
    for (const h of plan.houses) {
      const hv = rec.villagers.filter((v) => h.beds && h.beds.some((b) => b === v.bed));
      for (let k = 0; k < Math.min(hv.length, h.jobs.length); k++) {
        const j = h.jobs[k], prof = V.jobOfBlock(B[j.block]);
        if (!prof) continue;
        hv[k].job = j.pos;
        setProf(hv[k], prof);
        freeJobs.splice(freeJobs.indexOf(j), 1);
      }
    }
    for (const v of rec.villagers) {
      if (v.job) continue;
      if (r() < 0.08) {
        v.prof = "nitwit";
        continue;
      }
      const j = freeJobs.shift();
      if (!j) continue;
      const prof = V.jobOfBlock(B[j.block]);
      if (!prof) continue;
      v.job = j.pos;
      setProf(v, prof);
    }
    return rec;
  }
  V.getRec = getRec;
  function spawnVillager(g, v, x, y, z, plan) {
    const m = g.spawnMob("villager", x, y, z, v && v.baby ? { small: true } : null);
    m.vrec = v || { uid: "egg" + Math.random(), prof: "none", lvl: 1, xp: 0, trades: [], job: null, restock: Math.floor(g.time / 12e3) };
    m.plan = plan || null;
    m.villageId = plan ? plan.id : null;
    applyLook(m);
    return m;
  }
  V.spawnVillager = spawnVillager;
  function spawnGolem(g, x, y, z, plan, built) {
    const m = g.spawnMob("iron_golem", x, y, z);
    m.plan = plan || null;
    m.villageId = plan ? plan.id : null;
    m.playerBuilt = !!built;
    return m;
  }
  V.spawnGolem = spawnGolem;
  function syncVillages(g) {
    const w = g.world, p = g.player;
    if (w.dim !== "overworld" || !p) return;
    if (g.worldMeta && V.worldId !== g.worldMeta.id) {
      V.records = {};
      V.worldId = g.worldMeta.id;
    }
    const px2 = p.pos.x, pz = p.pos.z;
    const plans = V.plansNear(w, Math.floor(px2) - 96, Math.floor(pz) - 96, Math.floor(px2) + 96, Math.floor(pz) + 96);
    for (const plan of plans) {
      if (Math.hypot(plan.cx - px2, plan.cz - pz) > 110) continue;
      if (!w.isLoaded(plan.cx, plan.cz)) continue;
      const rec = getRec(plan, g);
      const live = /* @__PURE__ */ new Set();
      let golems = 0;
      for (const m of g.mobs) if (!m.dead && m.villageId === plan.id) {
        if (m.vrec) live.add(m.vrec);
        if (m.type === "iron_golem") golems++;
      }
      for (const v of rec.villagers) {
        if (live.has(v)) continue;
        const b = v.bed;
        if (!w.isLoaded(b[0], b[2]) || !w.getChunk(b[0] >> 4, b[2] >> 4).meshes) continue;
        spawnVillager(g, v, b[0] + 0.5, b[1] + 0.6, b[2] + 0.5, plan);
      }
      if (rec.golem > golems) {
        const gx = plan.golem[0], gz = plan.golem[2];
        if (w.isLoaded(gx, gz) && w.getChunk(gx >> 4, gz >> 4).meshes) {
          const y = g.surfaceAt(gx, gz);
          if (y > 0) spawnGolem(g, gx + 0.5, y, gz + 0.5, plan);
        }
      }
      villageLife(g, plan, rec);
    }
  }
  function villageLife(g, plan, rec) {
    const key = Math.floor(g.time / 12e3);
    for (const v of rec.villagers) if (v.restock !== key) {
      v.restock = key;
      for (const o of v.trades || []) o.uses = 0;
    }
    rec.breedT = (rec.breedT || 0) + 1;
    if (rec.breedT < 60) return;
    rec.breedT = 0;
    const free = plan.beds.filter((b) => !rec.villagers.some((v) => v.bed === b || v.bed && v.bed.join() === b.join()));
    const adults = rec.villagers.filter((v) => !v.baby).length;
    if (free.length && rec.food >= 6 && adults >= 2 && Math.random() < 0.5) {
      rec.food -= 6;
      const v = { uid: plan.id + ":b" + Date.now().toString(36), bed: free[0], prof: "none", lvl: 1, xp: 0, trades: [], job: null, restock: key, baby: true };
      rec.villagers.push(v);
      const parent2 = g.mobs.find((m) => !m.dead && m.vrec && m.villageId === plan.id && !m.small);
      if (parent2) {
        const m = spawnVillager(g, v, parent2.pos.x, parent2.pos.y + 0.2, parent2.pos.z, plan);
        g.particles.burst(m.pos.x, m.pos.y + 1, m.pos.z, [255, 120, 160], 12, 1);
      }
    }
  }
  const ROBE = { farmer: [196, 160, 92], librarian: [226, 222, 206], armorer: [70, 72, 82], weaponsmith: [56, 56, 60], toolsmith: [104, 78, 58], butcher: [236, 236, 236], leatherworker: [142, 94, 52], cleric: [140, 60, 160], shepherd: [214, 214, 210], fletcher: [170, 120, 70], cartographer: [190, 170, 130], mason: [120, 120, 124], fisherman: [70, 110, 140], nitwit: [84, 140, 64], none: [122, 88, 62] };
  function bindProf(m) {
    if (!Object.getOwnPropertyDescriptor(m, "profession")) Object.defineProperty(m, "profession", { get() {
      return m.vrec && m.vrec.prof || "none";
    }, configurable: true });
  }
  function applyLook(m) {
    bindProf(m);
    const P = m.model && m.model.P;
    if (!P || !m.model.root.userData.vPlaceholder) return;
    const prof = m.vrec && m.vrec.prof || "none";
    const t = skinTex("villager_robe_" + prof, ROBE[prof] || ROBE.none, (ctx, r) => {
      if (prof !== "none" && prof !== "nitwit") {
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        ctx.fillRect(2, 0, 4, 8);
      }
    });
    for (const part0 of [P.body, P.arms0]) if (part0) part0.material.forEach((mt) => {
      mt.map = t;
    });
  }
  V.applyLook = applyLook;
  if (!MODELS.villager) MODELS.villager = (small) => {
    const root = new THREE.Group(), mats = [], P = { legs: [], arms: [] };
    root.userData.vPlaceholder = true;
    for (const s of [-1, 1]) {
      const lg = pivot(part(mats, 4, 12, 4, [92, 70, 50], "villager_leg"), s * 2, 12, 0, -6);
      root.add(lg);
      P.legs.push(lg);
    }
    const bd = part(mats, 8, 12, 6, ROBE.none, "villager_robe");
    bd.position.set(0, 18 / 16, 0);
    root.add(bd);
    P.body = bd;
    const hd = pivot(part(mats, 8, 10, 8, [190, 140, 110], "villager_head", (ctx) => {
      ctx.fillStyle = "#3a2a1a";
      ctx.fillRect(1, 2, 6, 1);
      ctx.fillStyle = "#fff";
      ctx.fillRect(1, 3, 2, 1);
      ctx.fillRect(5, 3, 2, 1);
      ctx.fillStyle = "#2a7a3a";
      ctx.fillRect(2, 3, 1, 1);
      ctx.fillRect(5, 3, 1, 1);
    }), 0, 24, 0, 5);
    const nose = part(mats, 2, 4, 2, [176, 124, 96], "villager_nose");
    nose.position.set(0, -1 / 16, 5 / 16);
    hd.children[0].add(nose);
    root.add(hd);
    P.head = hd;
    const arms = part(mats, 8, 4, 4, ROBE.none, "villager_arms");
    arms.position.set(0, 20 / 16, 4 / 16);
    arms.rotation.x = -0.3;
    root.add(arms);
    P.arms0 = arms;
    if (small) root.scale.setScalar(0.55);
    return { root, mats, P };
  };
  if (!MODELS.iron_golem) MODELS.iron_golem = () => {
    const root = new THREE.Group(), mats = [], P = { legs: [], arms: [] };
    const IRON = [212, 206, 196];
    const vines = (ctx, r) => {
      ctx.fillStyle = "#4a7a2a";
      for (let i = 0; i < 6; i++) ctx.fillRect(r() * 8 | 0, r() * 8 | 0, 1, 2);
    };
    for (const s of [-1, 1]) {
      const lg = pivot(part(mats, 6, 16, 5, IRON, "golem_leg"), s * 4, 16, 0, -8);
      root.add(lg);
      P.legs.push(lg);
    }
    const bd = part(mats, 18, 13, 11, IRON, "golem_body", null);
    bd.position.set(0, (16 + 6.5) / 16, 0);
    root.add(bd);
    P.body = bd;
    bd.material.forEach((mt) => {
      mt.map = skinTex("golem_body_v", IRON, vines);
    });
    const hd = pivot(part(mats, 8, 10, 8, IRON, "golem_head", (ctx) => {
      ctx.fillStyle = "#5a2a1a";
      ctx.fillRect(1, 3, 2, 1);
      ctx.fillRect(5, 3, 2, 1);
      ctx.fillStyle = "#9a8a7a";
      ctx.fillRect(3, 4, 2, 3);
    }), 0, 29, 2, 5);
    root.add(hd);
    P.head = hd;
    for (const s of [-1, 1]) {
      const ar = pivot(part(mats, 4, 28, 6, IRON, "golem_arm"), s * 11, 28, 0, -13);
      root.add(ar);
      P.arms.push(ar);
    }
    return { root, mats, P };
  };
  function houseAt(plan, x, z) {
    if (!plan) return null;
    for (const h of plan.houses) if (h.door && x >= h.rc.x0 && x < h.rc.x1 + 1 && z >= h.rc.z0 && z < h.rc.z1 + 1) return h;
    return null;
  }
  function waypoint(m, tx, tz) {
    const hs = houseAt(m.plan, m.pos.x, m.pos.z), ht = houseAt(m.plan, tx, tz);
    if (hs && hs !== ht) {
      const di = hs.doorIn, d1 = Math.hypot(m.pos.x - di[0] - 0.5, m.pos.z - di[2] - 0.5);
      if (!m.leaving && d1 > 0.6) return [di[0] + 0.5, di[2] + 0.5];
      m.leaving = true;
      return [hs.door[0] + 0.5, hs.door[1] + 0.5];
    }
    m.leaving = false;
    if (ht && hs !== ht) {
      const d0 = Math.hypot(m.pos.x - ht.door[0] - 0.5, m.pos.z - ht.door[1] - 0.5);
      if (d0 > 0.7) return [ht.door[0] + 0.5, ht.door[1] + 0.5];
      return [ht.doorIn[0] + 0.5, ht.doorIn[2] + 0.5];
    }
    return [tx, tz];
  }
  function nearestHostile(g, m, r, types) {
    let best = null, bd = r;
    for (const o of g.mobs) {
      if (o.dead || o === m || !o.def.hostile) continue;
      if (types && !types.includes(o.type)) continue;
      const d = Math.hypot(o.pos.x - m.pos.x, o.pos.y - m.pos.y, o.pos.z - m.pos.z);
      if (d < bd) {
        bd = d;
        best = o;
      }
    }
    return best;
  }
  function villagerAI(m, dt, g) {
    const v = m.vrec || (m.vrec = { uid: "x" + Math.random(), prof: "none", lvl: 1, xp: 0, trades: [], restock: 0 });
    const pl = g.player, w = m.world;
    if (v.baby && !m.small) v.baby = false;
    m.thinkT = (m.thinkT || Math.random() * 3) - dt;
    if (m.alarm > 0) m.alarm -= dt;
    if (m.trading) {
      m.yaw = Math.atan2(pl.pos.x - m.pos.x, pl.pos.z - m.pos.z);
      m.steer(0, 0, 0, dt);
      m.physics(dt);
      return true;
    }
    const T = g.time % 24e3, night = T > 12500 && T < 23500;
    let tx = null, tz = null, sp = 2.2, stop = 0.8;
    const threat = nearestHostile(g, m, 8, UNDEAD_HUNTERS);
    if (threat || m.flee > 0) {
      const src = threat || pl;
      const dx = m.pos.x - src.pos.x, dz = m.pos.z - src.pos.z, l = Math.hypot(dx, dz) || 1;
      tx = m.pos.x + dx / l * 6;
      tz = m.pos.z + dz / l * 6;
      sp = 3.4;
      stop = 0;
      if (Math.random() < dt * 0.5) g.audio.sfx("villager.hurt", m.pos, 0.6);
    } else if (m.alarm > 0) {
      const a = m.alarmAt || (m.plan ? m.plan.center : null);
      if (a) {
        tx = a[0];
        tz = a[2];
        sp = 3.2;
        stop = 2.5;
      }
    } else if (night && v.bed) {
      tx = v.bed[0] + 0.5;
      tz = v.bed[2] + 0.5;
      sp = 2.2;
      stop = 0.7;
    } else if (v.job && T > 2e3 && T < 9e3 && !m.small) {
      tx = v.job[0] + 0.5;
      tz = v.job[2] + 0.5;
      stop = 1.6;
      if (v.prof === "farmer" && m.thinkT <= 0) harvest(g, m);
    } else {
      if (!m.wander || m.thinkT <= 0 || Math.hypot(m.wander[0] - m.pos.x, m.wander[1] - m.pos.z) < 1) {
        const c = m.plan ? [m.plan.cx, m.plan.cz] : [m.home ? m.home[0] : m.pos.x, m.home ? m.home[1] : m.pos.z];
        if (!m.plan && !m.home) m.home = [m.pos.x, m.pos.z];
        m.wander = Math.random() < 0.35 ? null : [c[0] + (Math.random() - 0.5) * 36, c[1] + (Math.random() - 0.5) * 36];
      }
      if (m.wander) {
        tx = m.wander[0];
        tz = m.wander[1];
        sp = 1.6;
      }
    }
    if (m.thinkT <= 0) {
      m.thinkT = 4 + Math.random() * 4;
      checkJob(g, m, v);
      if (m.lastP && Math.hypot(m.lastP[0] - m.pos.x, m.lastP[1] - m.pos.z) < 0.4 && tx !== null && Math.hypot(tx - m.pos.x, tz - m.pos.z) > 2) {
        m.wander = null;
        m.stuck = (m.stuck || 0) + 1;
      } else m.stuck = 0;
      m.lastP = [m.pos.x, m.pos.z];
    }
    if (tx !== null) {
      let [wx, wz] = waypoint(m, tx, tz);
      if (m.stuck > 1) {
        wx = m.pos.x + Math.sin(m.age) * 3;
        wz = m.pos.z + Math.cos(m.age) * 3;
      }
      const dx = wx - m.pos.x, dz = wz - m.pos.z, d = Math.hypot(dx, dz);
      const final = wx === tx && wz === tz;
      if (!final || d > stop) m.steer(dx, dz, sp, dt);
      else m.steer(0, 0, 0, dt);
    } else m.steer(0, 0, 0, dt);
    m.physics(dt);
    return true;
  }
  function harvest(g, m) {
    const w = m.world, bx = Math.floor(m.pos.x), by = Math.floor(m.pos.y), bz = Math.floor(m.pos.z);
    for (let x = bx - 4; x <= bx + 4; x++) for (let z = bz - 4; z <= bz + 4; z++) for (let y = by - 1; y <= by + 1; y++) {
      const id = w.getBlock(x, y, z);
      if (id && BLOCKS[id].crop && w.getMeta(x, y, z) >= 7) {
        w.setMeta(x, y, z, 0);
        g.particles.blockBreak(x, y, z, id);
        const rec = m.villageId && V.records[m.villageId];
        if (rec) rec.food = (rec.food || 0) + 1;
        return;
      }
    }
  }
  function checkJob(g, m, v) {
    const w = m.world;
    if (v.prof === "nitwit" || m.small) return;
    if (v.job) {
      const [x, y, z] = v.job;
      if (!w.isLoaded(x, z)) return;
      const prof = V.jobOfBlock(w.getBlock(x, y, z));
      if (prof === v.prof) return;
      v.job = null;
      if (!v.xp) {
        v.prof = "none";
        v.trades = [];
        applyLook(m);
      }
      return;
    }
    const claimed = /* @__PURE__ */ new Set();
    for (const o of g.mobs) if (o.vrec && o.vrec.job && o !== m) claimed.add(o.vrec.job.join());
    for (const rec of Object.values(V.records)) for (const o of rec.villagers) if (o.job) claimed.add(o.job.join());
    const bx = Math.floor(m.pos.x), by = Math.floor(m.pos.y), bz = Math.floor(m.pos.z);
    let best = null, bd = 1e9;
    for (let x = bx - 12; x <= bx + 12; x++) for (let z = bz - 12; z <= bz + 12; z++) for (let y = by - 3; y <= by + 3; y++) {
      const prof = V.jobOfBlock(w.getBlock(x, y, z));
      if (!prof || claimed.has(x + "," + y + "," + z)) continue;
      if (v.prof !== "none" && prof !== v.prof) continue;
      const d = Math.abs(x - bx) + Math.abs(z - bz) + Math.abs(y - by);
      if (d < bd) {
        bd = d;
        best = [x, y, z, prof];
      }
    }
    if (!best) return;
    v.job = best.slice(0, 3);
    if (v.prof !== best[3]) {
      setProf(v, best[3]);
      applyLook(m);
      g.particles.burst(m.pos.x, m.pos.y + 2, m.pos.z, [80, 220, 80], 10, 1);
      g.audio.sfx("villager.yes", m.pos);
    }
  }
  function golemAI(m, dt, g) {
    const pl = g.player;
    if (m.angerT > 0) m.angerT -= dt;
    if (m.hurtTime > 0.45) {
      m.vel.x *= 0.2;
      m.vel.z *= 0.2;
      m.vel.y = Math.min(m.vel.y, 1);
    }
    let target = null;
    if (m.angerT > 0 && pl.alive && pl.mode === "survival" && m.distTo(pl) < 24) target = pl;
    if (!target) {
      let bd = 16;
      for (const o of g.mobs) {
        if (o.dead || !o.def.hostile || o.type === "creeper") continue;
        const d = m.distTo(o);
        if (d < bd) {
          bd = d;
          target = o;
        }
      }
    }
    if (target) {
      const dx = target.pos.x - m.pos.x, dz = target.pos.z - m.pos.z, d = Math.hypot(dx, dz);
      m.steer(dx, dz, d > 2 ? 2.6 : 0, dt);
      if (d < m.w + target.w + 1.4 && Math.abs(target.pos.y - m.pos.y) < 2.2 && m.attackCd <= 0) {
        m.attackCd = 1.25;
        const dmg = 7 + rn(14);
        if (target.hurt(dmg, "mob", m)) {
          const l = d || 1;
          target.vel.x += dx / l * 3;
          target.vel.z += dz / l * 3;
          target.vel.y = 10;
        }
        m.swingT = 0.4;
        g.audio.sfx("mobs_mc_iron_golem_random", m.pos);
      }
    } else {
      if (!m.wander || Math.random() < dt * 0.1) {
        const c = m.plan ? [m.plan.cx, m.plan.cz] : [m.pos.x, m.pos.z];
        m.wander = Math.random() < 0.5 ? null : [c[0] + (Math.random() - 0.5) * 28, c[1] + (Math.random() - 0.5) * 28];
      }
      if (m.wander && Math.hypot(m.wander[0] - m.pos.x, m.wander[1] - m.pos.z) > 1) m.steer(m.wander[0] - m.pos.x, m.wander[1] - m.pos.z, 1.1, dt);
      else m.steer(0, 0, 0, dt);
    }
    m.physics(dt);
    if (m.swingT > 0) m.swingT -= dt;
    return true;
  }
  function wrapZombie(type) {
    const def = MOB_DEFS[type];
    if (!def || def._vWrapped) return;
    const old = def.ai;
    def._vWrapped = true;
    def.ai = function(m, dt, g) {
      if (old && old(m, dt, g) !== false) return true;
      const pl = g.player;
      let best = null, bd = 16;
      for (const o of g.mobs) if (!o.dead && o.type === "villager") {
        const d = m.distTo(o);
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
      if (!best) return false;
      if (pl.alive && pl.mode === "survival" && m.distTo(pl) < bd) return false;
      const dx = best.pos.x - m.pos.x, dz = best.pos.z - m.pos.z;
      m.steer(dx, dz, m.def.speed, dt);
      if (bd < 1.6 + m.w && Math.abs(best.pos.y - m.pos.y) < 1.8 && m.attackCd <= 0) {
        m.attackCd = 1;
        best.hurt(m.def.dmg || 3, "mob", m);
      }
      m.physics(dt);
      return true;
    };
  }
  function tryBuildGolem(w, x, y, z) {
    const I = B.iron_block;
    if (w.getBlock(x, y - 1, z) !== I || w.getBlock(x, y - 2, z) !== I) return false;
    for (const [ax, az] of [[1, 0], [0, 1]]) {
      if (w.getBlock(x + ax, y - 1, z + az) !== I || w.getBlock(x - ax, y - 1, z - az) !== I) continue;
      const free = (id) => id === 0 || BLOCKS[id].replaceable && !isLiquid(id);
      if (!free(w.getBlock(x + ax, y - 2, z + az)) || !free(w.getBlock(x - ax, y - 2, z - az))) continue;
      for (const [dx, dy, dz] of [[0, 0, 0], [0, -1, 0], [0, -2, 0], [ax, -1, az], [-ax, -1, -az]]) w.setBlock(x + dx, y + dy, z + dz, 0, 0, { noUpdate: true });
      if (typeof game !== "undefined" && game.world === w) {
        const plan = V.plansNear(w, x - 1, z - 1, x + 1, z + 1)[0];
        spawnGolem(game, x + 0.5, y - 2, z + 0.5, plan, true);
        game.particles.burst(x + 0.5, y - 1, z + 0.5, [200, 200, 200], 30, 2);
        game.ui.chat("铁傀儡被召唤出来了");
      }
      return true;
    }
    return false;
  }
  V.tryBuildGolem = tryBuildGolem;
  const LOOK = (st) => `<img src="${iconURL(st.id)}" title="${esc(ITEMS[st.id] ? ITEMS[st.id].zh : st.id)}${st.ench ? " " + esc(enchText(st)) : ""}" class="${st.ench ? "vglint" : ""}">`;
  function payOk(o, pay) {
    const need = {};
    need[o.a.id] = o.a.n;
    if (o.b) need[o.b.id] = (need[o.b.id] || 0) + o.b.n;
    for (const id in need) {
      let have = 0;
      for (const s of pay) if (s && s.id === id && !s.ench) have += s.n;
      if (have < need[id]) return false;
    }
    return true;
  }
  function currentOffer(ui) {
    const v = ui.vtMob && ui.vtMob.vrec;
    if (!v) return null;
    const sel = v.trades[ui.vtSel];
    if (sel && sel.uses < sel.max && payOk(sel, ui.vtPay)) return sel;
    return v.trades.find((o) => o.uses < o.max && payOk(o, ui.vtPay)) || null;
  }
  function takeFromPay(pay, id, n) {
    for (let i = 0; i < pay.length && n > 0; i++) {
      const s = pay[i];
      if (s && s.id === id && !s.ench) {
        const k = Math.min(n, s.n);
        s.n -= k;
        n -= k;
        if (s.n <= 0) pay[i] = null;
      }
    }
  }
  function giveBack(ui, arr) {
    const p = ui.g.player;
    for (let i = 0; i < arr.length; i++) if (arr[i]) {
      const s = arr[i];
      const left = p.inventory.add(s.id, s.n, s.dmg, s.ench);
      if (left) ui.g.dropItem(p.pos.x, p.pos.y + 1, p.pos.z, s.id, left, s.dmg, s.ench);
      arr[i] = null;
    }
  }
  function fillFromInv(ui, slot, req) {
    if (!req) return;
    const inv = ui.g.player.inventory.slots;
    let n = req.n;
    for (let i = 0; i < inv.length && n > 0; i++) {
      const s = inv[i];
      if (!s || s.id !== req.id || s.ench || s.dmg) continue;
      const k = Math.min(n, s.n);
      s.n -= k;
      n -= k;
      if (s.n <= 0) inv[i] = null;
      if (!ui.vtPay[slot]) ui.vtPay[slot] = { id: req.id, n: 0 };
      ui.vtPay[slot].n += k;
    }
  }
  V.selectOffer = (ui, i) => {
    const v = ui.vtMob.vrec, o = v.trades[i];
    if (!o) return;
    ui.vtSel = i;
    giveBack(ui, ui.vtPay);
    fillFromInv(ui, 0, o.a);
    fillFromInv(ui, 1, o.b);
    ui.refresh();
  };
  SCREENS.trade = {
    title: "交易",
    wide: true,
    open(ui, mob) {
      ui.vtMob = mob;
      ui.vtPay = [null, null];
      ui.vtSel = 0;
      mob.trading = true;
      const v = mob.vrec;
      SCREENS.trade.title = `${V.PROF_ZH[v.prof] || "村民"} - ${LV_ZH[(v.lvl || 1) - 1]}`;
      ui.g.audio.sfx("villager.trade", mob.pos);
    },
    close(ui) {
      giveBack(ui, ui.vtPay);
      if (ui.vtMob) ui.vtMob.trading = false;
      ui.vtMob = null;
    },
    render(ui) {
      const v = ui.vtMob.vrec;
      let rows = "";
      v.trades.forEach((o2, i) => {
        rows += `<div class="vt-row ${i === ui.vtSel ? "sel" : ""} ${o2.uses >= o2.max ? "out" : ""}" data-vo="${i}">${LOOK(o2.a)}<span class="vc">${o2.a.n}</span>${o2.b ? LOOK(o2.b) + `<span class="vc">${o2.b.n}</span>` : ""}<span class="va">→</span>${LOOK(o2.out)}<span class="vc">${o2.out.n > 1 ? o2.out.n : ""}</span>${o2.uses >= o2.max ? '<span class="vx">缺货</span>' : `<span class="vx" style="color:#ddd">${o2.max - o2.uses}</span>`}</div>`;
      });
      if (!rows) rows = '<div class="vhint" style="padding:8px">没有可交易的物品</div>';
      const lvl = v.lvl || 1, cur = LV_XP[lvl - 1], nxt = LV_XP[lvl] || LV_XP[4];
      const frac = lvl >= 5 ? 1 : (v.xp - cur) / (nxt - cur);
      const o = currentOffer(ui);
      return `<div class="vtrade"><div class="vt-list">${rows}</div><div class="vt-right"><div class="vt-lvl">${esc(V.PROF_ZH[v.prof] || "")} · ${LV_ZH[lvl - 1]}</div><div class="vt-xp"><i style="width:${Math.max(0, Math.min(1, frac)) * 100}%"></i></div>
        <div class="vrow">${ui.slotHTML("vt_pay", 0, ui.vtPay[0])}${ui.slotHTML("vt_pay", 1, ui.vtPay[1])}<div class="arrow"></div>${ui.slotHTML("vt_out", 0, o ? o.out : null, "big")}</div>
        <div class="vhint">点击左侧报价自动放入材料，再点结果格完成交易</div></div></div>`;
    },
    after(ui) {
      ui.el.screen.querySelectorAll(".vt-row").forEach((r) => {
        r.onmousedown = (e) => {
          e.preventDefault();
          V.selectOffer(ui, +r.dataset.vo);
        };
      });
    },
    update(ui) {
      if (ui.vtMob && (ui.vtMob.dead || ui.vtMob.distTo(ui.g.player) > 8)) ui.closeScreen();
    },
    containers: {
      vt_pay: { get: (ui) => ui.vtPay, quick: true },
      vt_out: {
        get: (ui) => {
          const o = currentOffer(ui);
          return [o ? o.out : null];
        },
        output: true,
        take(ui) {
          const o = currentOffer(ui);
          if (!o) return null;
          return doTrade(ui.g, ui.vtMob, o, ui.vtPay);
        }
      }
    }
  };
  function doTrade(g, mob, o, pay) {
    const v = mob.vrec;
    takeFromPay(pay, o.a.id, o.a.n);
    if (o.b) takeFromPay(pay, o.b.id, o.b.n);
    o.uses++;
    v.xp = (v.xp || 0) + (o.vxp || 1);
    g.player.addXp(3 + rn(3));
    g.audio.sfx("villager.yes", mob.pos);
    const nl = levelOf(v.xp);
    if (nl > (v.lvl || 1) && TRADES[v.prof]) {
      for (let l = (v.lvl || 1) + 1; l <= nl; l++) v.trades.push(...rollLevel(v.prof, l, 2));
      v.lvl = nl;
      g.particles.burst(mob.pos.x, mob.pos.y + 2.1, mob.pos.z, [100, 255, 100], 16, 1.2);
      if (g.ui.screen === "trade") SCREENS.trade.title = `${V.PROF_ZH[v.prof]} - ${LV_ZH[nl - 1]}`;
    }
    const out = { id: o.out.id, n: o.out.n };
    if (o.out.ench) out.ench = Object.assign({}, o.out.ench);
    return out;
  }
  V.doTrade = doTrade;
  MOB_DEFS.villager = {
    zh: "村民",
    hp: 20,
    w: 0.3,
    h: 1.95,
    speed: 2.2,
    drops: () => [],
    xp: 0,
    villager: true,
    ai: villagerAI,
    onDeath(m) {
      const rec = m.villageId && V.records[m.villageId];
      if (rec) rec.villagers = rec.villagers.filter((v) => v !== m.vrec);
      if (typeof game !== "undefined" && m.lastAttacker && !m.lastAttacker.isPlayer) game.ui.chat("村民" + (m.vrec ? "（" + (V.PROF_ZH[m.vrec.prof] || "") + "）" : "") + "被" + (m.lastAttacker.def ? m.lastAttacker.def.zh : "怪物") + "杀死了");
    }
  };
  MOB_DEFS.iron_golem = {
    zh: "铁傀儡",
    hp: 100,
    w: 0.7,
    h: 2.7,
    speed: 2,
    noDespawn: true,
    xp: 0,
    drops: () => [["iron_ingot", 3 + rn(2)], ["poppy", rn(2)]],
    ai: golemAI,
    onDeath(m) {
      const rec = m.villageId && V.records[m.villageId];
      if (rec && !m.playerBuilt) rec.golem = 0;
    }
  };
  FEATURES.push({
    name: "village_mobs",
    items() {
      defItem("villager_spawn_egg", "村民Eggs", { spawnEgg: "villager", creativeOnly: true, icon: "mobs_mc_spawn_icon_villager" });
      defItem("iron_golem_spawn_egg", "铁傀儡Eggs", { spawnEgg: "iron_golem", creativeOnly: true, icon: "mobs_mc_spawn_icon_iron_golem" });
      for (const t of UNDEAD_HUNTERS) wrapZombie(t);
      Object.assign(SND_MAP, { "villager.death": "mobs_mc_villager_hurt", "iron_golem.say": "mobs_mc_iron_golem_random" });
    },
    tick(g) {
      if (g.world.tick % 20 === 0) {
        for (const t of UNDEAD_HUNTERS) wrapZombie(t);
        syncVillages(g);
        for (const m of g.mobs) if (m.type === "villager" && !m.vrec) {
          m.vrec = { uid: "x" + Math.random(), prof: "none", lvl: 1, xp: 0, trades: [], job: null, restock: 0 };
          applyLook(m);
        }
      }
    },
    useMob(g, p, m, held) {
      if (held && ITEMS[held.id] && ITEMS[held.id].spawnEgg) return false;
      if (m.type === "iron_golem") {
        if (held && held.id === "iron_ingot" && m.health < m.def.hp) {
          m.health = Math.min(m.def.hp, m.health + 25);
          p.consume(1);
          g.audio.sfx("mobs_mc_iron_golem_random", m.pos);
          return true;
        }
        return false;
      }
      if (m.type !== "villager") return false;
      const v = m.vrec;
      if (m.small || !v || !v.trades || !v.trades.length) {
        g.audio.sfx("villager.say", m.pos, 1, 0.8);
        m.yaw = Math.atan2(p.pos.x - m.pos.x, p.pos.z - m.pos.z);
        if (v && v.prof === "nitwit") g.ui.chat("傻子村民不会交易");
        else if (!m.small) g.ui.chat("这个村民还没有职业，在附近放置工作站点方块让他就业");
        return true;
      }
      g.ui.openScreen("trade", m);
      return true;
    },
    damageTaken(g, e, dmg, src, attacker) {
      if (e.type === "iron_golem" && (src === "fall" || src === "drown")) return 0;
      if (e.type === "iron_golem" && attacker && attacker.isPlayer && !e.playerBuilt) e.angerT = 30;
      if (e.type === "villager" && attacker && attacker.isPlayer) {
        for (const o of g.mobs) if (o.type === "iron_golem" && !o.dead && !o.playerBuilt && o.distTo(e) < 32) o.angerT = 30;
      }
      return dmg;
    },
    blockUpdate(w, x, y, z, id) {
      if (id === B.pumpkin || B.carved_pumpkin !== void 0 && id === B.carved_pumpkin || B.jack_o_lantern !== void 0 && id === B.jack_o_lantern) return tryBuildGolem(w, x, y, z);
      return false;
    },
    save() {
      return { records: V.records };
    },
    load(g, json) {
      V.records = json && json.records || {};
      V.worldId = g.worldMeta ? g.worldMeta.id : null;
    }
  });
})();
;
"use strict";
const NETHER = {
  reg: { wid: null, portals: {} },
  // 已点亮的传送门登记（按世界 id 区分）
  portalT: 0,
  portalCd: false,
  // 玩家站在传送门里的计时 / 需离开后才能再次触发
  wasAlive: true,
  prevPos: null,
  fogCur: null,
  partT: 0
};
Object.assign(BIOMES, {
  nether_wastes: { zh: "下界荒地", grass: [191, 183, 85], foliage: [174, 164, 42], nether: true },
  crimson_forest: { zh: "绯红森林", grass: [191, 183, 85], foliage: [174, 164, 42], nether: true },
  warped_forest: { zh: "诡异森林", grass: [191, 183, 85], foliage: [174, 164, 42], nether: true },
  soul_sand_valley: { zh: "灵魂沙峡谷", grass: [191, 183, 85], foliage: [174, 164, 42], nether: true },
  basalt_deltas: { zh: "玄武岩三角洲", grass: [191, 183, 85], foliage: [174, 164, 42], nether: true }
});
PACK_MAP.crimson_nylium_side = { layers: [{ src: "mcl_nether_netherrack" }, { src: "mcl_crimson_crimson_nylium_side" }] };
PACK_MAP.warped_nylium_side = { layers: [{ src: "mcl_nether_netherrack" }, { src: "mcl_crimson_warped_nylium_side" }] };
PACK_MAP.nether_portal_anim = { src: "mcl_portals_portal", anim: 2, alpha: 190 };
Object.assign(SND_MAP, {
  ignite: "fire_flint_and_steel",
  extinguish: "fire_extinguish_flame",
  "zombified_piglin.death": "mobs_mc_zombiepig_death",
  "zombified_piglin.angry": "mobs_mc_zombiepig_war_cry",
  "piglin.say": "mobs_mc_zombiepig_random",
  "piglin.hurt": "mobs_mc_zombiepig_hurt",
  "piglin.death": "mobs_mc_zombiepig_death",
  "piglin.angry": "mobs_mc_zombiepig_war_cry",
  "ghast.hurt": "mobs_eerie",
  "ghast.death": "mobs_eerie",
  "ghast.charge": "mobs_eerie",
  "blaze.shoot": "mobs_fireball",
  "magma_cube.say": "mobs_mc_magma_cube_small",
  "magma_cube.death": "mobs_mc_magma_cube_big",
  "magma_cube.attack": "mobs_mc_magma_cube_attack",
  "wither_skeleton.say": "mobs_mc_skeleton_random",
  "wither_skeleton.hurt": "mobs_mc_skeleton_hurt",
  "wither_skeleton.death": "mobs_mc_skeleton_death"
});
const NETHER_PLANTS = ["crimson_fungus", "warped_fungus", "crimson_roots", "warped_roots", "nether_sprouts"];
function netherRegistry(g) {
  const wid = g.worldMeta ? g.worldMeta.id : null;
  if (NETHER.reg.wid !== wid) NETHER.reg = { wid, portals: {} };
  return NETHER.reg;
}
function netherPlantGround(id) {
  return id === B.crimson_nylium || id === B.warped_nylium || id === B.soul_soil || id === B.grass_block || id === B.dirt || id === B.moss_block || id === B.farmland || id === B.snowy_grass || B.podzol !== void 0 && id === B.podzol || B.mycelium !== void 0 && id === B.mycelium || B.coarse_dirt !== void 0 && id === B.coarse_dirt;
}
function netherFlammable(id) {
  if (!id) return null;
  const d = BLOCKS[id];
  if (!d || /crimson|warped/.test(d.name) || isLiquid(id) || d.tool === "pickaxe") return null;
  if (id === B.tnt) return [15, 100];
  if (d.leaves) return [30, 60];
  if (/_wool$|carpet/.test(d.name)) return [30, 60];
  if (/hay_block|dried_kelp/.test(d.name)) return [60, 20];
  if (/vine/.test(d.name)) return [15, 100];
  if (d.plant && d.replaceable) return [60, 100];
  if (/bookshelf|lectern/.test(d.name)) return [30, 20];
  if (/_log$|_planks$|_stairs$|_slab$|fence|_wood$|cushion|_bed$|scaffold|beehive|composter|barrel|cartography|fletching|loom/.test(d.name) && d.tool !== null && !d.interact) return [5, 20];
  if (d.fuel && !d.interact && d.tool === "axe") return [5, 20];
  return null;
}
function netherCanFire(w, x, y, z) {
  const cur = w.getBlock(x, y, z);
  if (cur !== 0 && !(BLOCKS[cur].replaceable && !isLiquid(cur) && cur !== B.fire && cur !== B.soul_fire)) return false;
  const below = w.getBlock(x, y - 1, z);
  if (BLOCKS[below].solid && !isLiquid(below)) return true;
  for (const d of DIRS) if (netherFlammable(w.getBlock(x + d[0], y + d[1], z + d[2]))) return true;
  return false;
}
function netherPlaceFire(w, x, y, z) {
  if (B.nether_portal !== void 0 && (w.dim === "overworld" || w.dim === "nether") && netherLightPortal(w, x, y, z)) return "portal";
  if (!netherCanFire(w, x, y, z)) return null;
  const below = w.getBlock(x, y - 1, z);
  const soul = below === B.soul_sand || below === B.soul_soil;
  w.setBlock(x, y, z, soul ? B.soul_fire : B.fire, 0);
  w.schedule(x, y, z, 20 + Math.floor(Math.random() * 10));
  return "fire";
}
function netherFindFrame(w, x, y, z, axis) {
  const ax = axis === 0 ? 1 : 0, az = axis === 0 ? 0 : 1, OB = B.obsidian;
  const g = (xx, yy, zz) => w.getBlock(xx, yy, zz);
  const isIn = (id) => id === 0 || id === B.fire;
  if (!isIn(g(x, y, z))) return null;
  let by = y;
  while (by > 1 && y - by < 21 && isIn(g(x, by - 1, z))) by--;
  if (g(x, by - 1, z) !== OB) return null;
  let lx = x, lz = z, n = 0;
  while (n < 21 && isIn(g(lx - ax, by, lz - az))) {
    lx -= ax;
    lz -= az;
    n++;
  }
  if (g(lx - ax, by, lz - az) !== OB) return null;
  let wd = 0;
  while (wd < 22 && isIn(g(lx + ax * wd, by, lz + az * wd)) && g(lx + ax * wd, by - 1, lz + az * wd) === OB) wd++;
  if (wd < 2 || wd > 21 || g(lx + ax * wd, by, lz + az * wd) !== OB) return null;
  let h = 0;
  for (; h < 22; h++) {
    let full = true;
    for (let i = 0; i < wd; i++) if (!isIn(g(lx + ax * i, by + h, lz + az * i))) {
      full = false;
      break;
    }
    if (!full) break;
    if (g(lx - ax, by + h, lz - az) !== OB || g(lx + ax * wd, by + h, lz + az * wd) !== OB) return null;
  }
  if (h < 3 || h > 21 || y >= by + h) return null;
  for (let i = 0; i < wd; i++) if (g(lx + ax * i, by + h, lz + az * i) !== OB) return null;
  return { x: lx, y: by, z: lz, axis, w: wd, h };
}
function netherFillPortal(w, f) {
  const ax = f.axis === 0 ? 1 : 0, az = f.axis === 0 ? 0 : 1;
  for (let i = 0; i < f.w; i++) for (let j = 0; j < f.h; j++) w.setBlock(f.x + ax * i, f.y + j, f.z + az * i, B.nether_portal, f.axis, { noUpdate: true });
}
function netherLightPortal(w, x, y, z) {
  for (const axis of [0, 1]) {
    const f = netherFindFrame(w, x, y, z, axis);
    if (f) {
      netherFillPortal(w, f);
      const reg = netherRegistry(game);
      (reg.portals[w.dim] || (reg.portals[w.dim] = [])).push({ x: f.x, y: f.y, z: f.z, axis: f.axis, w: f.w, h: f.h });
      game.audio.sfx("portal", new THREE.Vector3(x, y, z), 0.6, 1.4);
      return f;
    }
  }
  return null;
}
function netherPortalValid(w, x, y, z, meta) {
  const dirs = meta === 1 ? [[0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]] : [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
  for (const d of dirs) {
    const nx = x + d[0], ny = y + d[1], nz = z + d[2];
    if (!w.isLoaded(nx, nz)) continue;
    const id = w.getBlock(nx, ny, nz);
    if (id === B.obsidian) continue;
    if (id === B.nether_portal && w.getMeta(nx, ny, nz) === meta) continue;
    return false;
  }
  return true;
}
function netherLoadAround(w, x, z, r) {
  const cx = Math.floor(x) >> 4, cz = Math.floor(z) >> 4;
  for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) if (!w.getChunk(cx + dx, cz + dz)) w.generateChunk(cx + dx, cz + dz, true);
}
function netherBuildPortal(w, tx, ty, tz) {
  const nether = w.dim === "nether";
  const yTop = nether ? 116 : CH - 8, yBot = nether ? 33 : 2;
  const fits = (x2, y2, z2, axis2) => {
    const ax2 = axis2 === 0 ? 1 : 0, az2 = axis2 === 0 ? 0 : 1, px3 = az2, pz2 = ax2;
    for (let i = 0; i < 4; i++) for (let k = -1; k <= 1; k++) {
      const bx = x2 + ax2 * i + px3 * k, bz = z2 + az2 * i + pz2 * k;
      const fl = w.getBlock(bx, y2 - 1, bz), fd = BLOCKS[fl];
      if (!fd.solid || !fd.opaque || isLiquid(fl) || fd.leaves) return false;
      for (let j = 0; j < 4; j++) if (w.getBlock(bx, y2 + j, bz) !== 0) return false;
    }
    return true;
  };
  let spot = null;
  for (let r = 0; r <= 16 && !spot; r++) {
    for (let dx = -r; dx <= r && !spot; dx++) for (let dz = -r; dz <= r && !spot; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const x2 = tx + dx, z2 = tz + dz;
      for (let k = 0; k < (yTop - yBot) * 2 && !spot; k++) {
        const y2 = ty + (k % 2 ? -(k + 1 >> 1) : k >> 1);
        if (y2 < yBot || y2 > yTop) continue;
        if (w.getBlock(x2, y2, z2) !== 0 || !BLOCKS[w.getBlock(x2, y2 - 1, z2)].solid) continue;
        for (const axis2 of [0, 1]) if (fits(x2, y2, z2, axis2)) {
          spot = [x2, y2, z2, axis2];
          break;
        }
      }
    }
  }
  let forced = false;
  if (!spot) {
    spot = [tx, clamp(ty, yBot + 1, yTop - 1), tz, 0];
    forced = true;
  }
  const [x, y, z, axis] = spot;
  const ax = axis === 0 ? 1 : 0, az = axis === 0 ? 0 : 1, px2 = az, pz = ax;
  const set = (i, j, k, id, m) => w.setBlock(x + ax * i + px2 * k, y + j, z + az * i + pz * k, id, m || 0, { noUpdate: true });
  if (forced) {
    for (let i = -1; i <= 4; i++) for (let k = -1; k <= 1; k++) for (let j = 0; j < 4; j++) set(i, j, k, 0);
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) {
      const id = w.getBlock(x + ax * i + px2 * k, y - 1, z + az * i + pz * k);
      if (!BLOCKS[id].solid || isLiquid(id)) set(i, -1, k, B.obsidian);
    }
  }
  for (let i = 0; i < 4; i++) {
    set(i, -1, 0, B.obsidian);
    set(i, 3, 0, B.obsidian);
  }
  for (let j = 0; j < 3; j++) {
    set(0, j, 0, B.obsidian);
    set(3, j, 0, B.obsidian);
  }
  const f = { x: x + ax, y, z: z + az, axis, w: 2, h: 3 };
  netherFillPortal(w, f);
  return f;
}
function netherTravel(g) {
  const p = g.player, from = g.world.dim;
  if (from !== "overworld" && from !== "nether") return;
  const to = from === "overworld" ? "nether" : "overworld";
  const sc = to === "nether" ? 1 / 8 : 8;
  const tx = Math.floor(p.pos.x * sc), tz = Math.floor(p.pos.z * sc);
  const reg = netherRegistry(g);
  g.changeDimension(to, tx + 0.5, 70, tz + 0.5);
  const w = g.world;
  const rad = to === "nether" ? 16 : 128;
  const list = (reg.portals[to] || []).slice().sort((a, b) => Math.hypot(a.x - tx, a.z - tz) - Math.hypot(b.x - tx, b.z - tz));
  let f = null;
  for (const c of list) {
    if (Math.max(Math.abs(c.x - tx), Math.abs(c.z - tz)) > rad) break;
    netherLoadAround(w, c.x, c.z, 1);
    if (w.getBlock(c.x, c.y, c.z) === B.nether_portal) {
      f = c;
      break;
    }
    reg.portals[to] = reg.portals[to].filter((e) => e !== c);
  }
  if (!f) {
    netherLoadAround(w, tx, tz, 2);
    let ty;
    if (to === "nether") ty = clamp(Math.floor(p.pos.y), 40, 100);
    else {
      ty = CH - 2;
      while (ty > 2 && (!BLOCKS[w.getBlock(tx, ty - 1, tz)].solid || BLOCKS[w.getBlock(tx, ty - 1, tz)].leaves)) ty--;
    }
    f = netherBuildPortal(w, tx, ty, tz);
    (reg.portals[to] || (reg.portals[to] = [])).push(f);
  }
  const ax = f.axis === 0 ? 1 : 0, az = f.axis === 0 ? 0 : 1;
  p.pos.set(f.x + (ax ? f.w / 2 : 0.5), f.y, f.z + (az ? f.w / 2 : 0.5));
  p.vel.set(0, 0, 0);
  p.fallDist = 0;
  p.flying = p.flying && p.mode !== "survival";
  p.yaw = f.axis === 0 ? Math.PI : -Math.PI / 2;
  NETHER.portalCd = true;
  NETHER.portalT = 0;
  NETHER.prevPos = null;
}
function netherFireTick(w, x, y, z, id) {
  const below = w.getBlock(x, y - 1, z);
  if (id === B.soul_fire) {
    if (below !== B.soul_sand && below !== B.soul_soil) w.setBlock(x, y, z, 0);
    return;
  }
  const infinite = below === B.netherrack || below === B.magma_block || w.dim === "end" && below === B.bedrock;
  if (!infinite && !netherCanFireStay(w, x, y, z)) {
    w.setBlock(x, y, z, 0);
    return;
  }
  if (!infinite && game.isRaining() && w.dim === "overworld" && w.skyLight(x, y, z) >= 15 && Math.random() < 0.6) {
    w.setBlock(x, y, z, 0);
    game.audio.sfx("extinguish", new THREE.Vector3(x, y, z), 0.5);
    return;
  }
  let age = w.getMeta(x, y, z);
  if (age < 15 && Math.random() < 0.5) {
    age = Math.min(15, age + 1 + Math.floor(Math.random() * 2));
    w.setMeta(x, y, z, age);
  }
  if (!infinite) {
    let nearFuel = false;
    for (const d of DIRS) if (netherFlammable(w.getBlock(x + d[0], y + d[1], z + d[2]))) {
      nearFuel = true;
      break;
    }
    if (!nearFuel) {
      if (age > 3 || !BLOCKS[below].solid) {
        w.setBlock(x, y, z, 0);
        return;
      }
    } else if (age >= 15 && !netherFlammable(below) && Math.random() < 0.25) {
      w.setBlock(x, y, z, 0);
      return;
    }
  }
  for (const d of DIRS) {
    const nx = x + d[0], ny = y + d[1], nz = z + d[2], nid = w.getBlock(nx, ny, nz), fl = netherFlammable(nid);
    if (!fl || Math.random() * 150 >= fl[1]) continue;
    if (nid === B.tnt) {
      w.setBlock(nx, ny, nz, 0);
      game.entities.push(new PrimedTNT(game, nx, ny, nz));
      continue;
    }
    if (Math.random() < 0.6 && age < 15) w.setBlock(nx, ny, nz, B.fire, Math.min(15, age + 2));
    else w.setBlock(nx, ny, nz, 0);
    if (w.getBlock(nx, ny, nz) === B.fire) w.schedule(nx, ny, nz, 25 + Math.floor(Math.random() * 10));
  }
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 4; dy++) {
    if (!dx && !dy && !dz) continue;
    const nx = x + dx, ny = y + dy, nz = z + dz;
    if (ny < 1 || ny >= CH - 1 || w.getBlock(nx, ny, nz) !== 0) continue;
    let enc = 0;
    for (const d of DIRS) {
      const fl = netherFlammable(w.getBlock(nx + d[0], ny + d[1], nz + d[2]));
      if (fl) enc = Math.max(enc, fl[0]);
    }
    if (!enc) continue;
    const ch = (enc + 40) / (age + 30) / 35 * (dy > 1 ? 0.4 : 1);
    if (Math.random() < ch) {
      w.setBlock(nx, ny, nz, B.fire, Math.min(15, age + Math.floor(Math.random() * 3)));
      w.schedule(nx, ny, nz, 25 + Math.floor(Math.random() * 10));
    }
  }
  w.schedule(x, y, z, 30 + Math.floor(Math.random() * 10));
}
function netherCanFireStay(w, x, y, z) {
  const below = w.getBlock(x, y - 1, z);
  if (BLOCKS[below].solid && !isLiquid(below)) return true;
  for (const d of DIRS) if (netherFlammable(w.getBlock(x + d[0], y + d[1], z + d[2]))) return true;
  return false;
}
function netherTouching(world, e, ids) {
  for (let x = Math.floor(e.pos.x - e.w); x <= Math.floor(e.pos.x + e.w); x++)
    for (let z = Math.floor(e.pos.z - e.w); z <= Math.floor(e.pos.z + e.w); z++)
      for (let y = Math.floor(e.pos.y); y <= Math.floor(e.pos.y + e.h - 0.01); y++) if (ids.includes(world.getBlock(x, y, z))) return true;
  return false;
}
function netherSupportOk(w, x, y, z, id) {
  const below = w.getBlock(x, y - 1, z), above = w.getBlock(x, y + 1, z);
  if (id === B.nether_wart) return below === B.soul_sand;
  if (id === B.weeping_vines) return above === B.weeping_vines || BLOCKS[above].solid && BLOCKS[above].opaque;
  if (id === B.twisting_vines) return below === B.twisting_vines || BLOCKS[below].solid && BLOCKS[below].opaque;
  if (id === B.crimson_roots || id === B.warped_roots || id === B.nether_sprouts || id === B.crimson_fungus || id === B.warped_fungus) return netherPlantGround(below);
  return true;
}
function netherIsPlant(id) {
  return id === B.nether_wart || id === B.weeping_vines || id === B.twisting_vines || id === B.crimson_roots || id === B.warped_roots || id === B.nether_sprouts || id === B.crimson_fungus || id === B.warped_fungus;
}
function netherHugeFungus(set, get, x0, y0, z0, type, r) {
  const crimson = type === "crimson";
  const STEM = crimson ? B.crimson_stem : B.warped_stem, WART = crimson ? B.nether_wart_block : B.warped_wart_block;
  let h = 4 + Math.floor(r() * 9);
  if (r() < 0.06) h += 4;
  const free = (id) => id === 0 || id > 0 && BLOCKS[id].replaceable && !isLiquid(id);
  let room = 0;
  while (room < h + 2 && free(get(x0, y0 + room, z0))) room++;
  if (room < 5) return false;
  h = Math.min(h, room - 2);
  const rad = h >= 9 ? 3 : 2;
  for (let y = 0; y < h; y++) set(x0, y0 + y, z0, STEM);
  const top = y0 + h;
  set(x0, top, z0, WART);
  for (let dy = -Math.min(h - 2, rad + 1); dy <= 0; dy++) {
    const y = top + dy;
    for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
      const edge = Math.abs(dx) === rad || Math.abs(dz) === rad, corner = Math.abs(dx) === rad && Math.abs(dz) === rad;
      if (dy === 0) {
        if (corner && r() < 0.6) continue;
        if (Math.abs(dx) <= rad - 1 || Math.abs(dz) <= rad - 1 || r() < 0.5) set(x0 + dx, y, z0 + dz, r() < 0.06 ? B.shroomlight : WART);
      } else if (edge) {
        const p = dy === -Math.min(h - 2, rad + 1) ? 0.35 : 0.8;
        if (corner && r() < 0.4) continue;
        if (r() < p) set(x0 + dx, y, z0 + dz, WART);
        if (crimson && dy === -Math.min(h - 2, rad + 1) && r() < 0.15) {
          const len = 1 + Math.floor(r() * 3);
          for (let k = 1; k <= len; k++) set(x0 + dx, y - k, z0 + dz, B.weeping_vines);
        }
      } else if (dy === -1 && r() < 0.1) set(x0 + dx, y, z0 + dz, B.shroomlight);
    }
  }
  return true;
}
function netherBlocks() {
  const NB = (name, zh, o) => {
    if (B[name] === void 0) defBlock(name, zh, o);
  };
  NB("netherrack", "下界岩", { tex: "mcl_nether_netherrack", hard: 0.4, tool: "pickaxe", tier: 1, blast: 0.4 });
  NB("soul_sand", "灵魂沙", { tex: "mcl_nether_soul_sand", hard: 0.5, tool: "shovel", sound: "sand", collide: () => [[0, 0, 0, 1, 14 / 16, 1]] });
  NB("soul_soil", "灵魂土", { tex: "mcl_blackstone_soul_soil", hard: 0.5, tool: "shovel", sound: "sand" });
  NB("basalt", "玄武岩", { tex: { top: "mcl_blackstone_basalt_top", side: "mcl_blackstone_basalt_side" }, hard: 1.25, tool: "pickaxe", tier: 1, blast: 4.2 });
  NB("polished_basalt", "磨制玄武岩", { tex: { top: "mcl_blackstone_basalt_top_polished", side: "mcl_blackstone_basalt_side_polished" }, hard: 1.25, tool: "pickaxe", tier: 1, blast: 4.2 });
  NB("smooth_basalt", "平滑玄武岩", { tex: "mcl_blackstone_basalt_smooth", hard: 1.25, tool: "pickaxe", tier: 1, blast: 4.2 });
  NB("blackstone", "黑石", { tex: { top: "mcl_blackstone_top", side: "mcl_blackstone_side" }, hard: 1.5, tool: "pickaxe", tier: 1, blast: 6 });
  NB("polished_blackstone", "磨制黑石", { tex: "mcl_blackstone_polished", hard: 2, tool: "pickaxe", tier: 1, blast: 6 });
  NB("polished_blackstone_bricks", "磨制黑石砖", { tex: "mcl_blackstone_polished_bricks", hard: 1.5, tool: "pickaxe", tier: 1, blast: 6 });
  NB("gilded_blackstone", "镶金黑石", { tex: "mcl_blackstone_gilded", hard: 1.5, tool: "pickaxe", tier: 1, blast: 6, drop: () => Math.random() < 0.1 ? ["gold_nugget", 2 + Math.floor(Math.random() * 4)] : ["gilded_blackstone", 1] });
  NB("nether_bricks", "下界砖块", { tex: "mcl_nether_nether_brick", hard: 2, tool: "pickaxe", tier: 1, blast: 6 });
  NB("red_nether_bricks", "红色下界砖块", { tex: "mcl_nether_red_nether_brick", hard: 2, tool: "pickaxe", tier: 1, blast: 6 });
  NB("nether_brick_slab", "下界砖台阶", { tex: "mcl_nether_nether_brick", shape: "slab", hard: 2, tool: "pickaxe", tier: 1, blast: 6 });
  NB("nether_brick_stairs", "下界砖楼梯", { tex: "mcl_nether_nether_brick", shape: "stairs", hard: 2, tool: "pickaxe", tier: 1, blast: 6 });
  NB("nether_brick_fence", "下界砖栅栏", {
    tex: "mcl_nether_nether_brick",
    shape: "boxes",
    opaque: false,
    render: "cutout",
    hard: 2,
    tool: "pickaxe",
    tier: 1,
    blast: 6,
    boxes: (m, nb) => netherFenceBoxes(nb, false),
    collide: (m, nb) => netherFenceBoxes(nb, true)
  });
  NB("nether_quartz_ore", "下界石英矿石", { tex: "mcl_nether_quartz_ore", hard: 3, tool: "pickaxe", tier: 1, drop: () => ["quartz", 1], xp: 3 });
  NB("nether_gold_ore", "下界金矿石", { tex: "mcl_nether_gold_ore", hard: 3, tool: "pickaxe", tier: 1, drop: () => ["gold_nugget", 2 + Math.floor(Math.random() * 5)], xp: 1 });
  NB("ancient_debris", "远古残骸", { tex: { top: "mcl_nether_ancient_debris_top", side: "mcl_nether_ancient_debris_side" }, hard: 30, tool: "pickaxe", tier: 4, blast: 1200 });
  NB("crying_obsidian", "哭泣的黑曜石", { tex: "mcl_core_crying_obsidian", hard: 50, tool: "pickaxe", tier: 4, blast: 1200, emit: 10 });
  NB("netherite_block", "下界合金块", { tex: "mcl_nether_netheriteblock", hard: 50, tool: "pickaxe", tier: 4, blast: 1200 });
  NB("crimson_stem", "绯红菌柄", { tex: { top: "mcl_crimson_crimson_hyphae", side: "mcl_crimson_crimson_hyphae_side" }, hard: 2, tool: "axe", fuel: 300 });
  NB("warped_stem", "诡异菌柄", { tex: { top: "mcl_crimson_warped_hyphae", side: "mcl_crimson_warped_hyphae_side" }, hard: 2, tool: "axe", fuel: 300 });
  NB("stripped_crimson_stem", "去皮绯红菌柄", { tex: { top: "mcl_crimson_stripped_crimson_stem_top", side: "mcl_crimson_stripped_crimson_stem_side" }, hard: 2, tool: "axe", fuel: 300 });
  NB("stripped_warped_stem", "去皮诡异菌柄", { tex: { top: "mcl_crimson_stripped_warped_stem_top", side: "mcl_crimson_stripped_warped_stem_side" }, hard: 2, tool: "axe", fuel: 300 });
  NB("crimson_planks", "绯红木板", { tex: "mcl_crimson_crimson_hyphae_wood", hard: 2, tool: "axe", fuel: 300 });
  NB("warped_planks", "诡异木板", { tex: "mcl_crimson_warped_hyphae_wood", hard: 2, tool: "axe", fuel: 300 });
  NB("crimson_nylium", "绯红菌岩", { tex: { top: "mcl_crimson_crimson_nylium", bottom: "mcl_nether_netherrack", side: "crimson_nylium_side" }, hard: 0.4, tool: "pickaxe", tier: 1, drop: "netherrack" });
  NB("warped_nylium", "诡异菌岩", { tex: { top: "mcl_crimson_warped_nylium", bottom: "mcl_nether_netherrack", side: "warped_nylium_side" }, hard: 0.4, tool: "pickaxe", tier: 1, drop: "netherrack" });
  NB("nether_wart_block", "下界疣块", { tex: "mcl_nether_nether_wart_block", hard: 1, tool: "hoe", sound: "grass" });
  NB("warped_wart_block", "诡异疣块", { tex: "mcl_crimson_warped_wart_block", hard: 1, tool: "hoe", sound: "grass" });
  NB("shroomlight", "菌光体", { tex: "mcl_crimson_shroomlight", hard: 1, tool: "hoe", emit: 15, sound: "grass" });
  NB("quartz_block", "石英块", { tex: { top: "mcl_nether_quartz_block_top", bottom: "mcl_nether_quartz_block_bottom", side: "mcl_nether_quartz_block_side" }, hard: 0.8, tool: "pickaxe", tier: 1 });
  NB("chiseled_quartz_block", "錾制石英块", { tex: { top: "mcl_nether_quartz_chiseled_top", side: "mcl_nether_quartz_chiseled_side" }, hard: 0.8, tool: "pickaxe", tier: 1 });
  NB("quartz_pillar", "石英柱", { tex: { top: "mcl_nether_quartz_pillar_top", side: "mcl_nether_quartz_pillar_side" }, hard: 0.8, tool: "pickaxe", tier: 1 });
  NB("quartz_bricks", "石英砖", { tex: "mcl_backstone_quartz_bricks", hard: 0.8, tool: "pickaxe", tier: 1 });
  NB("quartz_slab", "石英台阶", { tex: "mcl_nether_quartz_block_top", shape: "slab", hard: 2, tool: "pickaxe", tier: 1 });
  NB("quartz_stairs", "石英楼梯", { tex: "mcl_nether_quartz_block_top", shape: "stairs", hard: 0.8, tool: "pickaxe", tier: 1 });
  NB("bone_block", "骨块", { tex: { top: "mcl_core_bone_block_top", side: "mcl_core_bone_block_side" }, hard: 2, tool: "pickaxe", tier: 1 });
  const cross = (name, zh, tex, o) => NB(name, zh, Object.assign({ shape: "cross", tex, hard: 0, plant: true }, o || {}));
  cross("crimson_fungus", "绯红菌", "mcl_crimson_crimson_fungus");
  cross("warped_fungus", "诡异菌", "mcl_crimson_warped_fungus");
  cross("crimson_roots", "绯红菌索", "mcl_crimson_crimson_roots", { replaceable: true });
  cross("warped_roots", "诡异菌索", "mcl_crimson_warped_roots", { replaceable: true });
  cross("nether_sprouts", "下界苗", "mcl_crimson_nether_sprouts", { replaceable: true, tool: "shears", drop: null });
  cross("weeping_vines", "垂泪藤", "mcl_crimson_weeping_vines", { climbable: true, plant: false, drop: () => Math.random() < 0.33 ? ["weeping_vines", 1] : null });
  cross("twisting_vines", "缠怨藤", "mcl_crimson_twisting_vines", { climbable: true, plant: false, drop: () => Math.random() < 0.33 ? ["twisting_vines", 1] : null });
  NB("nether_wart", "下界疣", {
    shape: "cross",
    tex: "mcl_nether_nether_wart_stage_0",
    hard: 0,
    crop: true,
    texNames: ["mcl_nether_nether_wart_stage_0", "mcl_nether_nether_wart_stage_1", "mcl_nether_nether_wart_stage_2"],
    texFn: (f, m) => TEX["mcl_nether_nether_wart_stage_" + (m >= 3 ? 2 : m >= 1 ? 1 : 0)],
    drop: (m) => m >= 3 ? ["nether_wart", 2 + Math.floor(Math.random() * 3)] : ["nether_wart", 1]
  });
  NB("fire", "火", { shape: "cross", tex: "fire_basic_flame_animated", hard: 0, emit: 15, drop: null, noItem: true, replaceable: true, sound: "wool" });
  NB("soul_fire", "灵魂火", { shape: "cross", tex: "soul_fire_basic_flame_animated", hard: 0, emit: 10, drop: null, noItem: true, replaceable: true, sound: "wool" });
  NB("nether_portal", "下界传送门", {
    shape: "boxes",
    tex: "nether_portal_anim",
    solid: false,
    opaque: false,
    render: "blend",
    hard: -1,
    emit: 11,
    drop: null,
    noItem: true,
    sound: "glass",
    boxes: (m) => m === 1 ? [[0.375, 0, 0, 0.625, 1, 1, { faces: [1, 1, 0, 0, 0, 0] }]] : [[0, 0, 0.375, 1, 1, 0.625, { faces: [0, 0, 0, 0, 1, 1] }]]
  });
}
function netherFenceBoxes(nb, collide) {
  const top = collide ? 1.5 : 1;
  const out = [[6 / 16, 0, 6 / 16, 10 / 16, top, 10 / 16]];
  const con = (dx, dz) => {
    const n = nb(dx, 0, dz);
    if (!n) return false;
    const d = BLOCKS[n];
    return /fence/.test(d.name) || d.solid && d.opaque;
  };
  const arms = (x0, z0, x1, z1) => {
    if (collide) out.push([x0, 0, z0, x1, 1.5, z1]);
    else {
      out.push([x0, 6 / 16, z0, x1, 9 / 16, z1]);
      out.push([x0, 12 / 16, z0, x1, 15 / 16, z1]);
    }
  };
  if (con(1, 0)) arms(10 / 16, 7 / 16, 1, 9 / 16);
  if (con(-1, 0)) arms(0, 7 / 16, 6 / 16, 9 / 16);
  if (con(0, 1)) arms(7 / 16, 10 / 16, 9 / 16, 1);
  if (con(0, -1)) arms(7 / 16, 0, 9 / 16, 6 / 16);
  return out;
}
function netherItems() {
  const NI = (name, zh, o) => {
    if (!ITEMS[name]) defItem(name, zh, o);
    else if (o && o.icon && !ITEMS[name].icon) ITEMS[name].icon = o.icon;
  };
  NI("nether_brick", "下界砖", { icon: "mcl_nether_netherbrick" });
  NI("quartz", "下界石英", { icon: "mcl_nether_quartz" });
  NI("gold_nugget", "金粒", { icon: "mcl_core_gold_nugget" });
  NI("netherite_scrap", "下界合金碎片", { icon: "mcl_nether_netherite_scrap" });
  NI("netherite_ingot", "下界合金锭", { icon: "mcl_nether_netherite_ingot" });
  NI("blaze_rod", "烈焰棒", { icon: "vl_mobitems_flaming_rod", fuel: 2400 });
  NI("blaze_powder", "烈焰粉", { icon: "vl_mobitems_flaming_powder" });
  NI("ghast_tear", "恶魂之泪", { icon: "mcl_mobitems_ghast_tear" });
  NI("magma_cream", "岩浆膏", { icon: "mcl_mobitems_magma_cream" });
  NI("fire_charge", "火焰弹", { icon: "mcl_fire_fire_charge", desc: "右键方块点火，对空气使用则投掷" });
  if (ITEMS.nether_wart) ITEMS.nether_wart.icon = "mcl_nether_nether_wart";
  for (const n of ["crimson_fungus", "warped_fungus", "crimson_roots", "warped_roots", "weeping_vines", "twisting_vines"]) if (ITEMS[n]) ITEMS[n].icon = ITEMS[n].icon || BLOCKS[B[n]].tex.all;
  const tools = { sword: ["剑", 8, "default_tool_netheritesword"], pickaxe: ["镐", 6, "default_tool_netheritepick"], axe: ["斧", 10, "default_tool_netheriteaxe"], shovel: ["锹", 6.5, "default_tool_netheriteshovel"], hoe: ["锄", 1, "farming_tool_netheritehoe"] };
  for (const k in tools) NI("netherite_" + k, "下界合金" + tools[k][0], { tool: { type: k, tier: 4, speed: 9, dmg: tools[k][1] }, durability: 2031, icon: tools[k][2] });
  const eggs = { zombified_piglin: ["僵尸猪灵", "mobs_mc_spawn_icon_zombie_pigman"], piglin: ["猪灵", "mobs_mc_spawn_icon_zombie_pigman"], ghast: ["恶魂", "mobs_mc_spawn_icon_ghast"], blaze: ["烈焰人", "mobs_mc_spawn_icon_blaze"], magma_cube: ["岩浆怪", "mobs_mc_spawn_icon_magmacube"], wither_skeleton: ["凋灵骷髅", "mobs_mc_spawn_icon_wither"] };
  for (const k in eggs) NI(k + "_spawn_egg", eggs[k][0] + "Eggs", { spawnEgg: k, creativeOnly: true, icon: eggs[k][1] });
}
function netherRecipes() {
  SMELT.netherrack = "nether_brick";
  SMELT.nether_quartz_ore = "quartz";
  SMELT.nether_gold_ore = "gold_ingot";
  SMELT.ancient_debris = "netherite_scrap";
  SMELT.basalt = "smooth_basalt";
  shaped(["BB", "BB"], { B: "nether_brick" }, "nether_bricks");
  shaped(["WB", "BW"], { W: "nether_wart", B: "nether_brick" }, "red_nether_bricks");
  shaped(["BBB"], { B: "nether_bricks" }, "nether_brick_slab", 6);
  shaped(["B  ", "BB ", "BBB"], { B: "nether_bricks" }, "nether_brick_stairs", 4);
  shaped(["BNB", "BNB"], { B: "nether_bricks", N: "nether_brick" }, "nether_brick_fence", 6);
  shaped(["QQ", "QQ"], { Q: "quartz" }, "quartz_block");
  shaped(["Q", "Q"], { Q: "quartz_block" }, "quartz_pillar", 2);
  shaped(["QQ", "QQ"], { Q: "quartz_block" }, "quartz_bricks", 4);
  shaped(["S", "S"], { S: "quartz_slab" }, "chiseled_quartz_block");
  shaped(["QQQ"], { Q: "quartz_block" }, "quartz_slab", 6);
  shaped(["Q  ", "QQ ", "QQQ"], { Q: "quartz_block" }, "quartz_stairs", 4);
  shaped(["NNN", "NNN", "NNN"], { N: "gold_nugget" }, "gold_ingot");
  shapeless(["gold_ingot"], "gold_nugget", 9);
  shapeless(["netherite_scrap", "netherite_scrap", "netherite_scrap", "netherite_scrap", "gold_ingot", "gold_ingot", "gold_ingot", "gold_ingot"], "netherite_ingot");
  shaped(["NNN", "NNN", "NNN"], { N: "netherite_ingot" }, "netherite_block");
  shapeless(["netherite_block"], "netherite_ingot", 9);
  shapeless(["crimson_stem"], "crimson_planks", 4);
  shapeless(["warped_stem"], "warped_planks", 4);
  shapeless(["stripped_crimson_stem"], "crimson_planks", 4);
  shapeless(["stripped_warped_stem"], "warped_planks", 4);
  shapeless(["blaze_rod"], "blaze_powder", 2);
  shapeless(["blaze_powder", "slime_ball"], "magma_cream");
  shapeless(["blaze_powder", "coal", "gunpowder"], "fire_charge", 3);
  shapeless(["blaze_powder", "charcoal", "gunpowder"], "fire_charge", 3);
  shaped(["WWW", "WWW", "WWW"], { W: "nether_wart" }, "nether_wart_block");
  shaped(["MM", "MM"], { M: "magma_cream" }, "magma_block");
  shaped(["BB", "BB"], { B: "basalt" }, "polished_basalt", 4);
  shaped(["BB", "BB"], { B: "blackstone" }, "polished_blackstone", 4);
  shaped(["BB", "BB"], { B: "polished_blackstone" }, "polished_blackstone_bricks", 4);
  if (ITEMS.bone_meal) {
    shaped(["MMM", "MMM", "MMM"], { M: "bone_meal" }, "bone_block");
    shapeless(["bone_block"], "bone_meal", 9);
  }
}
function netherUseItem(g, p, hit, held) {
  if (!held) return false;
  const w = g.world, id = held.id;
  if (id === "fire_charge" && !hit) {
    const e = p.eye(), d = p.lookDir();
    if (typeof NetherFireball === "function") {
      g.entities.push(new NetherFireball(g, e.x + d.x * 0.8, e.y + d.y * 0.8, e.z + d.z * 0.8, d, p, true));
      g.audio.play("blaze.shoot", p.pos);
      p.consume(1);
    }
    return true;
  }
  if (!hit) return false;
  const def = BLOCKS[hit.id];
  if (id === "flint_and_steel" || id === "fire_charge") {
    if (hit.id === B.tnt) return false;
    if (def.interact && !p.sneaking) return false;
    const x = hit.x + hit.n[0], y = hit.y + hit.n[1], z = hit.z + hit.n[2];
    const r = netherPlaceFire(w, x, y, z);
    if (r) {
      g.audio.play(id === "fire_charge" ? "blaze.shoot" : "ignite", new THREE.Vector3(x, y, z));
      if (id === "flint_and_steel") p.damageHeld(1);
      else p.consume(1);
    }
    return true;
  }
  if (id === "water_bucket" && w.dim === "nether") {
    g.audio.play("fizz", new THREE.Vector3(hit.x, hit.y + 1, hit.z));
    g.particles.burst(hit.x + hit.n[0] + 0.5, hit.y + hit.n[1] + 0.5, hit.z + hit.n[2] + 0.5, [230, 230, 230], 16, 1);
    if (p.mode === "survival") {
      p.inventory.slots[p.sel] = { id: "bucket", n: 1 };
      g.ui.refresh();
    }
    return true;
  }
  if (id === "bone_meal") {
    if (hit.id === B.nether_wart) return true;
    if (hit.id === B.crimson_fungus || hit.id === B.warped_fungus) {
      const type = hit.id === B.crimson_fungus ? "crimson" : "warped";
      const below = w.getBlock(hit.x, hit.y - 1, hit.z);
      p.consume(1);
      g.particles.burst(hit.x + 0.5, hit.y + 0.6, hit.z + 0.5, [120, 230, 120], 12, 1);
      if (below === B[type + "_nylium"] && Math.random() < 0.4) {
        w.setBlock(hit.x, hit.y, hit.z, 0, 0, { noUpdate: true });
        const ok = netherHugeFungus(
          (x, y, z, b) => {
            const c = w.getBlock(x, y, z);
            if (c === 0 || BLOCKS[c].replaceable && !isLiquid(c) || BLOCKS[c].plant && b === B[type + "_stem"]) w.setBlock(x, y, z, b, 0, { noUpdate: true });
          },
          (x, y, z) => w.getBlock(x, y, z),
          hit.x,
          hit.y,
          hit.z,
          type,
          Math.random
        );
        if (!ok) w.setBlock(hit.x, hit.y, hit.z, hit.id);
      }
      return true;
    }
    if (hit.id === B.crimson_nylium || hit.id === B.warped_nylium) {
      const cr = hit.id === B.crimson_nylium;
      for (let i = 0; i < 24; i++) {
        const x = hit.x + rnd(6) - 3, z = hit.z + rnd(6) - 3, y = hit.y;
        if (w.getBlock(x, y, z) !== hit.id || w.getBlock(x, y + 1, z) !== 0) continue;
        const r = Math.random();
        w.setBlock(x, y + 1, z, cr ? r < 0.85 ? B.crimson_roots : B.crimson_fungus : r < 0.5 ? B.warped_roots : r < 0.85 ? B.nether_sprouts : B.warped_fungus);
      }
      p.consume(1);
      g.particles.burst(hit.x + 0.5, hit.y + 1.2, hit.z + 0.5, [120, 230, 120], 12, 1);
      return true;
    }
    if (hit.id === B.netherrack) {
      let found = null;
      for (const d of DIRS) {
        const n = w.getBlock(hit.x + d[0], hit.y + d[1], hit.z + d[2]);
        if (n === B.crimson_nylium || n === B.warped_nylium) found = n;
      }
      if (found && w.getBlock(hit.x, hit.y + 1, hit.z) === 0) {
        w.setBlock(hit.x, hit.y, hit.z, found);
        p.consume(1);
        return true;
      }
      return false;
    }
    return false;
  }
  const placeAt = () => {
    const tr = def.replaceable && !isLiquid(hit.id);
    return tr ? [hit.x, hit.y, hit.z] : [hit.x + hit.n[0], hit.y + hit.n[1], hit.z + hit.n[2]];
  };
  if (id === "nether_wart" || NETHER_PLANTS.includes(id) || id === "weeping_vines" || id === "twisting_vines") {
    const [x, y, z] = placeAt();
    const cur = w.getBlock(x, y, z);
    if (cur && !(BLOCKS[cur].replaceable && !isLiquid(cur))) return true;
    const bid = B[id];
    if (!netherSupportOk(w, x, y, z, bid)) return true;
    w.setBlock(x, y, z, bid, 0);
    g.audio.placeSound(bid);
    p.consume(1);
    return true;
  }
  return false;
}
FEATURES.push({
  name: "nether",
  blocks: netherBlocks,
  items: netherItems,
  recipes: netherRecipes,
  textures() {
    defTex("crimson_nylium_side", (p) => {
      p.fill([110, 40, 40], 0.1);
      p.rect(0, 0, 16, 4, [150, 20, 20], 0.1);
    });
    defTex("warped_nylium_side", (p) => {
      p.fill([110, 40, 40], 0.1);
      p.rect(0, 0, 16, 4, [30, 120, 110], 0.1);
    });
    defTex("nether_portal_anim", (p) => {
      p.fill([110, 40, 200, 190], 0.15);
    });
  },
  blockUpdate(w, x, y, z, id) {
    if (id === B.nether_portal) {
      if (!netherPortalValid(w, x, y, z, w.getMeta(x, y, z))) w.setBlock(x, y, z, 0);
      return true;
    }
    if (id === B.fire || id === B.soul_fire) {
      const below = w.getBlock(x, y - 1, z);
      if (id === B.soul_fire ? !(below === B.soul_sand || below === B.soul_soil) : !netherCanFireStay(w, x, y, z)) w.schedule(x, y, z, 1);
      else w.schedule(x, y, z, 25 + Math.floor(Math.random() * 10));
      return true;
    }
    if (netherIsPlant(id)) {
      if (!netherSupportOk(w, x, y, z, id)) w.schedule(x, y, z, 1);
      return true;
    }
    if ((id === B.crimson_nylium || id === B.warped_nylium) && BLOCKS[w.getBlock(x, y + 1, z)].opaque) {
      w.setBlock(x, y, z, B.netherrack);
      return true;
    }
    return false;
  },
  scheduledTick(w, x, y, z, id) {
    if (id === B.fire || id === B.soul_fire) {
      netherFireTick(w, x, y, z, id);
      return true;
    }
    if (netherIsPlant(id)) {
      if (!netherSupportOk(w, x, y, z, id)) w.breakBlock(x, y, z, true);
      return true;
    }
    return false;
  },
  randomTick(w, x, y, z, id) {
    if (id === B.fire) {
      w.schedule(x, y, z, 1 + Math.floor(Math.random() * 20));
      return true;
    }
    if (id === B.nether_wart) {
      const m = w.getMeta(x, y, z);
      if (m < 3 && Math.random() < 0.1 && w.getBlock(x, y - 1, z) === B.soul_sand) w.setMeta(x, y, z, m + 1);
      return true;
    }
    if (id === B.lava && Math.random() < 0.05) {
      const nx = x + rnd(2) - 1, ny = y + 1 + rnd(1), nz = z + rnd(2) - 1;
      if (w.getBlock(nx, ny, nz) === 0) {
        for (const d of DIRS) if (netherFlammable(w.getBlock(nx + d[0], ny + d[1], nz + d[2]))) {
          w.setBlock(nx, ny, nz, B.fire, 0);
          w.schedule(nx, ny, nz, 20);
          break;
        }
      }
      return false;
    }
    if ((id === B.crimson_nylium || id === B.warped_nylium) && BLOCKS[w.getBlock(x, y + 1, z)].opaque) {
      w.setBlock(x, y, z, B.netherrack);
      return true;
    }
    return false;
  },
  useItem: netherUseItem,
  useBlock(g, p, hit, held) {
    if (g.world.dim === "nether" && BLOCKS[hit.id].interact === "bed") {
      g.world.setBlock(hit.x, hit.y, hit.z, 0);
      g.explode(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, 5);
      for (let i = 0; i < 12; i++) {
        const x = hit.x + rnd(6) - 3, z = hit.z + rnd(6) - 3;
        for (let y = hit.y + 3; y > hit.y - 4; y--) if (netherCanFire(g.world, x, y, z) && BLOCKS[g.world.getBlock(x, y - 1, z)].solid) {
          if (Math.random() < 0.35) netherPlaceFire(g.world, x, y, z);
          break;
        }
      }
      return true;
    }
    return false;
  },
  tick(g) {
    const p = g.player, w = g.world;
    if (!p || !p.alive) return;
    const t = w.tick;
    if (p.mode !== "spectator" && netherTouching(w, p, [B.nether_portal])) {
      if (!NETHER.portalCd) {
        NETHER.portalT += 0.05;
        if (NETHER.portalT >= (p.mode === "creative" ? 0.5 : 4)) netherTravel(g);
      }
    } else {
      NETHER.portalCd = false;
      NETHER.portalT = 0;
    }
    if (netherTouching(w, p, [B.fire, B.soul_fire])) {
      p.fire = Math.max(p.fire, 8);
      if (t % 10 === 0) p.hurt(B.soul_fire !== void 0 && netherTouching(w, p, [B.soul_fire]) ? 2 : 1, "fire");
    }
    const under = w.getBlock(Math.floor(p.pos.x), Math.floor(p.pos.y - 0.1), Math.floor(p.pos.z));
    if (under === B.magma_block && p.onGround && !p.sneaking && t % 10 === 0 && !effLv(p, "fire_resistance")) p.hurt(1, "fire");
    if (p.fire > 0 && g.isRaining() && w.skyLight(Math.floor(p.pos.x), Math.floor(p.pos.y + 1), Math.floor(p.pos.z)) >= 15) p.fire = 0;
    if (t % 5 === 0) for (const m of g.mobs) {
      if (m.dead || m.def.fireImmune || m.pos.distanceTo(p.pos) > 48) continue;
      if (netherTouching(w, m, [B.fire, B.soul_fire])) m.fire = Math.max(m.fire, 8);
      const mu = w.getBlock(Math.floor(m.pos.x), Math.floor(m.pos.y - 0.1), Math.floor(m.pos.z));
      if (mu === B.magma_block && m.onGround && t % 10 === 0) m.hurt(1, "fire");
    }
  },
  frame(g, dt) {
    const p = g.player;
    if (!p || g.state === "title" || g.state === "loading") return;
    if (p.alive && !NETHER.wasAlive) {
      const sd = p.spawnDim || "overworld";
      if (g.world.dim !== sd && DIM_INFO[sd]) g.changeDimension(sd, p.spawn[0], p.spawn[1], p.spawn[2]);
    }
    NETHER.wasAlive = p.alive;
    const pp = NETHER.prevPos;
    if (pp && p.onGround && !p.flying && p.mode !== "spectator") {
      const under = g.world.getBlock(Math.floor(p.pos.x), Math.floor(p.pos.y - 0.2), Math.floor(p.pos.z));
      const dx = p.pos.x - pp.x, dz = p.pos.z - pp.z;
      if (under === B.soul_sand && dx * dx + dz * dz < 1) {
        p.pos.x = pp.x + dx * 0.45;
        p.pos.z = pp.z + dz * 0.45;
      }
    }
    NETHER.prevPos = { x: p.pos.x, z: p.pos.z };
    let ov = NETHER.ov;
    if (!ov) {
      ov = NETHER.ov = document.createElement("div");
      ov.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;background:radial-gradient(ellipse at center, rgba(150,60,255,0.35) 0%, rgba(90,20,180,0.85) 100%);transition:opacity .1s";
      document.body.appendChild(ov);
    }
    const need = p.mode === "creative" ? 0.5 : 4;
    ov.style.opacity = NETHER.portalT > 0 ? Math.min(1, NETHER.portalT / need) * 0.8 : 0;
    if (g.world.dim === "nether") netherAmbient(g, dt);
  },
  save() {
    return { wid: NETHER.reg.wid, portals: NETHER.reg.portals };
  },
  load(g, d) {
    NETHER.reg = { wid: g.worldMeta ? g.worldMeta.id : null, portals: d && d.portals || {} };
  }
});
const NETHER_FOG = {
  nether_wastes: [3344392, 0.15, 0.75],
  crimson_forest: [3343107, 0.12, 0.7],
  warped_forest: [1705242, 0.12, 0.7],
  soul_sand_valley: [1787717, 0.1, 0.62],
  basalt_deltas: [6840176, 0.04, 0.45]
};
DIM_INFO.nether.update = (g) => {
  const info = DIM_INFO.nether, cam = g.camera.position;
  const b = NETHER_FOG[g.world.biomeAt(cam.x, cam.z)] || NETHER_FOG.nether_wastes;
  if (!NETHER.fogCur) NETHER.fogCur = { c: new THREE.Color(b[0]), n: b[1], f: b[2] };
  const cur = NETHER.fogCur, k = 0.03;
  cur.c.lerp(new THREE.Color(b[0]), k);
  cur.n += (b[1] - cur.n) * k;
  cur.f += (b[2] - cur.f) * k;
  info.fog = cur.c.getHex();
  info.fogNear = cur.n;
  info.fogFar = cur.f;
};
function netherAmbient(g, dt) {
  const bio = g.world.biomeAt(g.player.pos.x, g.player.pos.z);
  const col = { crimson_forest: [200, 40, 40], warped_forest: [60, 200, 200], soul_sand_valley: [200, 210, 220], basalt_deltas: [230, 230, 230] }[bio];
  if (!col) return;
  NETHER.partT += dt * 8;
  const p = g.player.pos;
  while (NETHER.partT > 1) {
    NETHER.partT -= 1;
    g.particles.add(
      p.x + (Math.random() - 0.5) * 24,
      p.y + (Math.random() - 0.3) * 12,
      p.z + (Math.random() - 0.5) * 24,
      (Math.random() - 0.5) * 0.4,
      -0.2 - Math.random() * 0.3,
      (Math.random() - 0.5) * 0.4,
      col,
      3 + Math.random() * 3,
      0
    );
  }
}
;
"use strict";
function netherNoise(w) {
  if (!w._ng) w._ng = { a: new Noise(w.seed + 401), b: new Noise(w.seed + 402), t: new Noise(w.seed + 403), h: new Noise(w.seed + 404), d: new Noise(w.seed + 405), e: new Noise(w.seed + 406) };
  return w._ng;
}
const NETHER_BIOME_PTS = [["nether_wastes", 0, 0], ["soul_sand_valley", 0, -0.55], ["crimson_forest", 0.55, 0], ["warped_forest", 0, 0.55], ["basalt_deltas", -0.55, 0]];
function netherBiomeAt(w, x, z) {
  const n = netherNoise(w);
  const t = n.t.fbm2(x / 240, z / 240, 2) * 1.5, h = n.h.fbm2(x / 240 + 31, z / 240 - 17, 2) * 1.5;
  let best = "nether_wastes", bd = 1e9;
  for (const [name, a, b] of NETHER_BIOME_PTS) {
    const d = (t - a) * (t - a) + (h - b) * (h - b);
    if (d < bd) {
      bd = d;
      best = name;
    }
  }
  return best;
}
function netherDensity(n, x, y, z) {
  let d = n.a.n3(x / 76, y / 42, z / 76) + n.b.n3(x / 30, y / 20, z / 30) * 0.45 + 0.08;
  if (y < 28) d += (28 - y) / 8;
  if (y > 96) d += (y - 96) / 10;
  return d;
}
DIM_GEN.nether = (world, ch, fromSave) => {
  const bx = ch.cx * 16, bz = ch.cz * 16;
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) ch.biome[z * 16 + x] = netherBiomeAt(world, bx + x, bz + z);
  if (fromSave) return;
  const n = netherNoise(world), b = ch.blocks, seed = world.seed;
  const SX = 5, SY = 33, den = new Float32Array(SX * SX * SY);
  for (let gz = 0; gz < SX; gz++) for (let gx = 0; gx < SX; gx++) for (let gy = 0; gy < SY; gy++) den[(gz * SX + gx) * SY + gy] = netherDensity(n, bx + gx * 4, gy * 4, bz + gz * 4);
  const samp = (x, y, z) => {
    const fx = x / 4, fy = y / 4, fz = z / 4, x0 = Math.floor(fx), y0 = Math.floor(fy), z0 = Math.floor(fz);
    const tx = fx - x0, ty = fy - y0, tz = fz - z0, x1 = Math.min(x0 + 1, 4), y1 = Math.min(y0 + 1, 32), z1 = Math.min(z0 + 1, 4);
    const g = (a, c, e) => den[(e * SX + a) * SY + c];
    return lerp(
      lerp(lerp(g(x0, y0, z0), g(x1, y0, z0), tx), lerp(g(x0, y0, z1), g(x1, y0, z1), tx), tz),
      lerp(lerp(g(x0, y1, z0), g(x1, y1, z0), tx), lerp(g(x0, y1, z1), g(x1, y1, z1), tx), tz),
      ty
    );
  };
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const wx = bx + x, wz = bz + z, bio = ch.biome[z * 16 + x];
    for (let y = 0; y < CH; y++) {
      let id;
      if (y === 0 || y === CH - 1) id = B.bedrock;
      else if (y <= 4 && rand3(seed, wx, y, wz) < (5 - y) / 5) id = B.bedrock;
      else if (y >= CH - 5 && rand3(seed, wx, y, wz) < (y - (CH - 6)) / 5) id = B.bedrock;
      else if (samp(x, y, z) > 0) {
        if (bio === "basalt_deltas") id = n.e.n3(wx / 14, y / 10, wz / 14) > -0.15 ? B.basalt : B.blackstone;
        else id = B.netherrack;
      } else id = y <= 31 ? B.lava : 0;
      b[idx3(x, y, z)] = id;
    }
  }
  netherSurface(world, ch, n);
  netherOres(world, ch);
  netherFeatures(world, ch);
  netherDrawFortresses(world, ch);
};
function netherSurface(world, ch, n) {
  const b = ch.blocks, bx = ch.cx * 16, bz = ch.cz * 16, seed = world.seed;
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const wx = bx + x, wz = bz + z, bio = ch.biome[z * 16 + x];
    for (let y = CH - 6; y > 5; y--) {
      const i = idx3(x, y, z), id = b[i];
      if (!id || id === B.lava || id === B.bedrock) continue;
      const above = b[idx3(x, y + 1, z)], below = b[idx3(x, y - 1, z)];
      const r = rand3(seed, wx, y, wz), r2 = rand3(seed + 7, wx, y, wz);
      if (above === 0) {
        if (bio === "crimson_forest" || bio === "warped_forest") {
          b[i] = bio === "crimson_forest" ? B.crimson_nylium : B.warped_nylium;
          if (bio === "crimson_forest") {
            if (r < 0.08) b[idx3(x, y + 1, z)] = B.crimson_roots;
            else if (r < 0.095) b[idx3(x, y + 1, z)] = B.crimson_fungus;
            else if (r < 0.1) b[idx3(x, y + 1, z)] = B.warped_fungus;
          } else {
            if (r < 0.06) b[idx3(x, y + 1, z)] = B.warped_roots;
            else if (r < 0.12) b[idx3(x, y + 1, z)] = B.nether_sprouts;
            else if (r < 0.135) b[idx3(x, y + 1, z)] = B.warped_fungus;
            else if (r < 0.15) {
              const len = 1 + Math.floor(r2 * 6);
              for (let k = 1; k <= len && b[idx3(x, y + k, z)] === 0 && y + k < CH - 5; k++) b[idx3(x, y + k, z)] = B.twisting_vines;
            }
          }
        } else if (bio === "soul_sand_valley") {
          const sv = n.e.n2(wx / 9, wz / 9) > 0 ? B.soul_sand : B.soul_soil;
          b[i] = sv;
          if (below !== 0 && below !== B.lava && below !== B.bedrock) b[idx3(x, y - 1, z)] = sv;
          if (r < 4e-3 && y < CH - 7) b[idx3(x, y + 1, z)] = B.soul_fire;
        } else if (bio === "nether_wastes") {
          if (y >= 30 && y <= 35) {
            const g = n.e.n2(wx / 7, wz / 7);
            if (g > 0.35) b[i] = B.gravel;
            else if (g < -0.45) b[i] = B.soul_sand;
          }
          if (b[i] === B.netherrack && r < 25e-4) b[idx3(x, y + 1, z)] = B.fire;
        } else if (bio === "basalt_deltas") {
          if (x > 0 && x < 15 && z > 0 && z < 15 && n.e.n2(wx / 5, wz / 5) > 0.42) {
            let enclosed = true;
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const nid = b[idx3(x + dx, y, z + dz)];
              if (!nid) enclosed = false;
            }
            if (enclosed && below) {
              b[i] = B.lava;
              for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (b[idx3(x + dx, y, z + dz)] !== B.lava && rand3(seed, wx + dx, y, wz + dz) < 0.5) b[idx3(x + dx, y, z + dz)] = B.magma_block;
            }
          } else if (r < 0.025) {
            const len = 1 + Math.floor(r2 * 5);
            for (let k = 1; k <= len && b[idx3(x, y + k, z)] === 0 && y + k < CH - 5; k++) b[idx3(x, y + k, z)] = B.basalt;
          }
        }
      } else if (below === 0 && (id === B.netherrack || id === B.basalt || id === B.blackstone)) {
        if (bio === "crimson_forest" && r < 0.05) {
          const len = 1 + Math.floor(r2 * 5);
          for (let k = 1; k <= len && b[idx3(x, y - k, z)] === 0; k++) b[idx3(x, y - k, z)] = B.weeping_vines;
        } else if (bio === "basalt_deltas" && r < 0.03) {
          const len = 1 + Math.floor(r2 * 4);
          for (let k = 1; k <= len && b[idx3(x, y - k, z)] === 0; k++) b[idx3(x, y - k, z)] = B.basalt;
        }
      }
    }
  }
}
function netherOres(world, ch) {
  const r = mulberry32(hash3(world.seed, ch.cx, 9191, ch.cz)), b = ch.blocks;
  const stone = /* @__PURE__ */ new Set([B.netherrack, B.basalt, B.blackstone]);
  const bio = ch.biome[8 * 16 + 8];
  const vein = (id, count, size, y0, y1, only) => {
    for (let c = 0; c < count; c++) {
      let x = Math.floor(r() * 16), y = y0 + Math.floor(r() * (y1 - y0)), z = Math.floor(r() * 16);
      for (let s = 0; s < size; s++) {
        if (x >= 0 && x < 16 && z >= 0 && z < 16 && y > 4 && y < CH - 5) {
          const i = idx3(x, y, z);
          if ((only || stone).has(b[i])) b[i] = id;
        }
        const d = DIRS[Math.floor(r() * 6)];
        x += d[0];
        y += d[1];
        z += d[2];
      }
    }
  };
  const rack = /* @__PURE__ */ new Set([B.netherrack]);
  vein(B.nether_quartz_ore, bio === "basalt_deltas" ? 0 : 14, 10, 10, 117, rack);
  vein(B.nether_gold_ore, bio === "basalt_deltas" ? 0 : 10, 8, 10, 117, rack);
  vein(B.magma_block, 4, 12, 26, 37, rack);
  if (bio === "basalt_deltas") {
    vein(B.nether_gold_ore, 8, 6, 10, 117, /* @__PURE__ */ new Set([B.blackstone]));
    vein(B.gilded_blackstone, 2, 4, 10, 117, /* @__PURE__ */ new Set([B.blackstone]));
  }
  if (bio === "soul_sand_valley") vein(B.soul_soil, 4, 14, 20, 100, rack);
  vein(B.gravel, 2, 16, 5, 41, rack);
  const debris = (y0, y1, size) => {
    let x = 1 + Math.floor(r() * 14), y = y0 + Math.floor(r() * (y1 - y0)), z = 1 + Math.floor(r() * 14);
    for (let s = 0; s < size; s++) {
      if (x > 0 && x < 15 && z > 0 && z < 15 && y > 5 && y < CH - 5 && stone.has(b[idx3(x, y, z)])) {
        let hidden = true;
        for (const d2 of DIRS) {
          const nid = b[idx3(x + d2[0], y + d2[1], z + d2[2])];
          if (!nid || nid === B.lava) {
            hidden = false;
            break;
          }
        }
        if (hidden) b[idx3(x, y, z)] = B.ancient_debris;
      }
      const d = DIRS[Math.floor(r() * 6)];
      x += d[0];
      y += d[1];
      z += d[2];
    }
  };
  debris(8, 23, 1 + Math.floor(r() * 3));
  if (r() < 0.5) debris(8, 119, 1 + Math.floor(r() * 2));
}
function netherFeatures(world, ch) {
  const r = mulberry32(hash3(world.seed, ch.cx, 4848, ch.cz)), b = ch.blocks, bx = ch.cx * 16, bz = ch.cz * 16;
  const bio = ch.biome[8 * 16 + 8];
  const inC = (x, y, z) => x >= 0 && x < 16 && z >= 0 && z < 16 && y > 0 && y < CH - 1;
  const glowN = bio === "nether_wastes" ? 9 : bio === "basalt_deltas" ? 2 : 5;
  for (let k = 0; k < glowN; k++) {
    const x = 2 + Math.floor(r() * 12), z = 2 + Math.floor(r() * 12);
    let y = 40 + Math.floor(r() * 70);
    let found = false;
    for (let s = 0; s < 40 && y < CH - 6; s++, y++) {
      if (b[idx3(x, y, z)] === 0 && b[idx3(x, y + 1, z)] === B.netherrack) {
        found = true;
        break;
      }
    }
    if (!found) continue;
    b[idx3(x, y, z)] = B.glowstone;
    for (let i = 0; i < 60; i++) {
      const gx = x + Math.floor(r() * 5) - 2, gy = y - Math.floor(r() * 6), gz = z + Math.floor(r() * 5) - 2;
      if (!inC(gx, gy, gz) || b[idx3(gx, gy, gz)] !== 0) continue;
      let adj = 0;
      for (const d of DIRS) {
        const nx = gx + d[0], ny = gy + d[1], nz = gz + d[2];
        if (inC(nx, ny, nz) && b[idx3(nx, ny, nz)] === B.glowstone) adj++;
      }
      if (adj === 1) b[idx3(gx, gy, gz)] = B.glowstone;
    }
  }
  if (bio === "crimson_forest" || bio === "warped_forest") {
    const type = bio === "crimson_forest" ? "crimson" : "warped", NY = B[type + "_nylium"];
    for (let k = 0; k < 9; k++) {
      const x = 3 + Math.floor(r() * 10), z = 3 + Math.floor(r() * 10);
      if (ch.biome[z * 16 + x] !== bio) continue;
      const floors = [];
      for (let y = 32; y < CH - 16; y++) if (b[idx3(x, y, z)] === NY && (b[idx3(x, y + 1, z)] === 0 || BLOCKS[b[idx3(x, y + 1, z)]].plant)) floors.push(y);
      if (!floors.length) continue;
      const y0 = floors[Math.floor(r() * floors.length)] + 1;
      const set = (wx, wy, wz, id) => {
        const lx = wx - bx, lz = wz - bz;
        if (!inC(lx, wy, lz)) return;
        const i = idx3(lx, wy, lz), c = b[i];
        if (c === 0 || BLOCKS[c].replaceable || BLOCKS[c].plant) b[i] = id;
      };
      const get = (wx, wy, wz) => {
        const lx = wx - bx, lz = wz - bz;
        if (!inC(lx, wy, lz)) return B.netherrack;
        const c = b[idx3(lx, wy, lz)];
        return BLOCKS[c].plant ? 0 : c;
      };
      netherHugeFungus(set, get, bx + x, y0, bz + z, type, r);
    }
  }
  if (bio === "soul_sand_valley" && r() < 0.18) {
    const x = 4 + Math.floor(r() * 8), z = 4 + Math.floor(r() * 8);
    let y = 34;
    while (y < CH - 20 && !(b[idx3(x, y, z)] !== 0 && b[idx3(x, y + 1, z)] === 0)) y++;
    if (y < CH - 20) {
      const len = 5 + Math.floor(r() * 5), alongX = r() < 0.5;
      for (let i = 0; i < len; i++) {
        const sx = alongX ? x - 2 + i : x, sz = alongX ? z : z - 2 + i;
        if (!inC(sx, y + 3, sz)) continue;
        b[idx3(sx, y + 3, sz)] = B.bone_block;
        if (i % 2 === 0) for (let k = 0; k <= 3; k++) for (const s of [-2, 2]) {
          const rx = alongX ? sx : sx + s, rz = alongX ? sz + s : sz, ry = y + 3 - (k === 3 ? 1 : 0) - (Math.abs(s) === 2 && k > 1 ? k - 1 : 0);
          if (inC(rx, ry, rz) && b[idx3(rx, ry, rz)] === 0) b[idx3(rx, ry, rz)] = B.bone_block;
        }
      }
    }
  }
}
const FORT_REGION = 384, FORT_SPACING = 18;
function netherFortress(w, rx, rz) {
  if (!w._fort) w._fort = /* @__PURE__ */ new Map();
  const key = rx + "," + rz;
  if (w._fort.has(key)) return w._fort.get(key);
  const r = mulberry32(hash3(w.seed, rx, 5150, rz));
  const fx = rx * FORT_REGION + 100 + Math.floor(r() * 184), fz = rz * FORT_REGION + 100 + Math.floor(r() * 184);
  const fy = 58 + Math.floor(r() * 14);
  const nodes = /* @__PURE__ */ new Map(), edges = [];
  const node = (i, j) => {
    const k = i + "," + j;
    if (!nodes.has(k)) nodes.set(k, { i, j, x: fx + i * FORT_SPACING, z: fz + j * FORT_SPACING, dirs: /* @__PURE__ */ new Set(), type: "junction", half: 3 });
    return nodes.get(k);
  };
  node(0, 0);
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const target = 10 + Math.floor(r() * 6);
  for (let guard = 0; edges.length < target && guard < 500; guard++) {
    const list2 = [...nodes.values()], a = list2[Math.floor(r() * list2.length)];
    if (a.dirs.size >= 3 && r() < 0.8) continue;
    const d = Math.floor(r() * 4), ni = a.i + D[d][0], nj = a.j + D[d][1];
    if (Math.abs(ni) > 3 || Math.abs(nj) > 3 || a.dirs.has(d)) continue;
    const c = node(ni, nj);
    a.dirs.add(d);
    c.dirs.add(d ^ 1);
    edges.push({ a, b: c, d, type: r() < 0.35 ? "corridor" : "bridge", chest: r() < 0.5 });
  }
  const list = [...nodes.values()];
  const center = nodes.get("0,0");
  center.type = "blaze";
  center.half = 5;
  const others = list.filter((nd) => nd !== center);
  if (others.length) {
    const wn = others[Math.floor(r() * others.length)];
    wn.type = "wart";
    wn.half = 4;
  }
  for (const nd of others) if (nd.type === "junction" && nd.dirs.size === 1 && r() < 0.5) {
    nd.type = "blaze";
    nd.half = 4;
  }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const nd of list) {
    x0 = Math.min(x0, nd.x - nd.half - 1);
    x1 = Math.max(x1, nd.x + nd.half + 1);
    z0 = Math.min(z0, nd.z - nd.half - 1);
    z1 = Math.max(z1, nd.z + nd.half + 1);
  }
  const f = { x: fx, y: fy, z: fz, nodes: list, edges, box: [x0, x1, z0, z1], seed: hash3(w.seed, rx, 5151, rz) };
  w._fort.set(key, f);
  return f;
}
function netherFortressNear(w, x, z) {
  const rx = Math.floor(x / FORT_REGION), rz = Math.floor(z / FORT_REGION);
  let best = null, bd = 1e18;
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    const f = netherFortress(w, rx + dx, rz + dz), d = (f.x - x) * (f.x - x) + (f.z - z) * (f.z - z);
    if (d < bd) {
      bd = d;
      best = f;
    }
  }
  return best;
}
function netherInFortress(w, x, y, z, pad) {
  const f = netherFortress(w, Math.floor(x / FORT_REGION), Math.floor(z / FORT_REGION));
  pad = pad || 0;
  return x >= f.box[0] - pad && x <= f.box[1] + pad && z >= f.box[2] - pad && z <= f.box[3] + pad && Math.abs(y - f.y) < 14 + pad ? f : null;
}
function netherDrawFortresses(w, ch) {
  const bx = ch.cx * 16, bz = ch.cz * 16;
  const f = netherFortress(w, Math.floor((bx + 8) / FORT_REGION), Math.floor((bz + 8) / FORT_REGION));
  if (f.box[0] > bx + 15 || f.box[1] < bx || f.box[2] > bz + 15 || f.box[3] < bz) return;
  const b = ch.blocks, m = ch.meta, BR = B.nether_bricks, FE = B.nether_brick_fence;
  const set = (x, y, z, id, mt) => {
    const lx = x - bx, lz = z - bz;
    if (lx < 0 || lx > 15 || lz < 0 || lz > 15 || y < 1 || y > CH - 2) return;
    const i = idx3(lx, y, lz);
    b[i] = id;
    m[i] = mt || 0;
  };
  const get = (x, y, z) => {
    const lx = x - bx, lz = z - bz;
    if (lx < 0 || lx > 15 || lz < 0 || lz > 15 || y < 0 || y >= CH) return -1;
    return b[idx3(lx, y, lz)];
  };
  const inChunk = (x, z) => x >= bx && x < bx + 16 && z >= bz && z < bz + 16;
  const pillar = (x, z, yTop) => {
    if (!inChunk(x, z)) return;
    for (let y = yTop; y > 4; y--) {
      const c = get(x, y, z);
      if (c > 0 && c !== B.lava && BLOCKS[c].solid && c !== BR) break;
      set(x, y, z, BR);
    }
  };
  const Y = f.y;
  const chest = (x, y, z, rr) => {
    if (!inChunk(x, z)) return;
    set(x, y, z, B.chest, 0);
    const k = x + "," + y + "," + z;
    if (w.tiles.has(k)) return;
    const loot = [
      ["diamond", 1, 3, 5],
      ["iron_ingot", 1, 5, 5],
      ["gold_ingot", 1, 3, 15],
      ["golden_sword", 1, 1, 5],
      ["golden_chestplate", 1, 1, 5],
      ["flint_and_steel", 1, 1, 5],
      ["nether_wart", 3, 7, 5],
      ["saddle", 1, 1, 10],
      ["golden_horse_armor", 1, 1, 8],
      ["iron_horse_armor", 1, 1, 5],
      ["diamond_horse_armor", 1, 1, 3],
      ["obsidian", 2, 4, 2]
    ].filter((e) => ITEMS[e[0]]);
    const tw = loot.reduce((a, e) => a + e[3], 0), items = new Array(27).fill(null);
    const n = 2 + Math.floor(rr() * 4);
    for (let i = 0; i < n; i++) {
      let t = rr() * tw, e = loot[0];
      for (const q of loot) {
        t -= q[3];
        if (t <= 0) {
          e = q;
          break;
        }
      }
      items[Math.floor(rr() * 27)] = { id: e[0], n: e[1] + Math.floor(rr() * (e[2] - e[1] + 1)) };
    }
    w.tiles.set(k, { type: "chest", items });
  };
  for (const e of f.edges) {
    const a = e.a, c = e.b, alongX = e.d < 2;
    const lo = alongX ? Math.min(a.x, c.x) : Math.min(a.z, c.z), hi = alongX ? Math.max(a.x, c.x) : Math.max(a.z, c.z);
    const loN = (alongX ? a.x : a.z) === lo ? a : c, hiN = loN === a ? c : a;
    const s0 = lo + loN.half + 1, s1 = hi - hiN.half - 1, perp = alongX ? a.z : a.x;
    const P = (s, k) => alongX ? [s, perp + k] : [perp + k, s];
    for (let s = s0; s <= s1; s++) for (let k = -2; k <= 2; k++) {
      const [x, z] = P(s, k);
      if (!inChunk(x, z)) continue;
      const edgeK = Math.abs(k) === 2;
      for (let y = Y + 1; y <= Y + 5; y++) set(x, y, z, 0);
      set(x, Y, z, BR);
      set(x, Y - 1, z, BR);
      if (e.type === "bridge") {
        if (edgeK) set(x, Y + 1, z, FE);
      } else {
        if (edgeK) {
          set(x, Y + 1, z, BR);
          set(x, Y + 2, z, s % 3 === 0 ? FE : BR);
          set(x, Y + 3, z, BR);
        }
        set(x, Y + 4, z, BR);
      }
      const ph = ((s - (alongX ? f.x : f.z)) % 9 + 9) % 9, dd = Math.min(ph, 9 - ph);
      if (dd === 0) pillar(x, z, Y - 2);
      else if (dd <= 2) for (let y = Y - 2; y >= Y - 1 - (3 - dd); y--) set(x, y, z, BR);
    }
    if (e.type === "corridor" && e.chest) {
      const s = Math.floor((s0 + s1) / 2), [x, z] = P(s, 1);
      chest(x, Y + 1, z, mulberry32(hash3(f.seed, x, Y, z)));
    }
  }
  for (const nd of f.nodes) {
    const h = nd.half;
    if (nd.x + h < bx || nd.x - h > bx + 15 || nd.z + h < bz || nd.z - h > bz + 15) continue;
    const open = (dx, dz, wide) => {
      if (dx === h && Math.abs(dz) <= wide && nd.dirs.has(0)) return true;
      if (dx === -h && Math.abs(dz) <= wide && nd.dirs.has(1)) return true;
      if (dz === h && Math.abs(dx) <= wide && nd.dirs.has(2)) return true;
      if (dz === -h && Math.abs(dx) <= wide && nd.dirs.has(3)) return true;
      return false;
    };
    const top = nd.type === "wart" ? Y + 5 : Y + 6;
    for (let dx = -h; dx <= h; dx++) for (let dz = -h; dz <= h; dz++) {
      const x = nd.x + dx, z = nd.z + dz;
      if (!inChunk(x, z)) continue;
      const rim = Math.abs(dx) === h || Math.abs(dz) === h;
      for (let y = Y + 1; y <= top; y++) set(x, y, z, 0);
      set(x, Y, z, BR);
      set(x, Y - 1, z, BR);
      if (nd.type === "wart") {
        if (rim) {
          for (let y = Y + 1; y <= Y + 4; y++) set(x, y, z, open(dx, dz, 1) && y <= Y + 3 ? 0 : y === Y + 2 && (dx + dz) % 2 === 0 ? FE : BR);
        }
        set(x, Y + 5, z, BR);
        if (Math.abs(dz) === 2 && Math.abs(dx) <= 2) {
          set(x, Y, z, B.soul_sand);
          set(x, Y + 1, z, B.nether_wart, Math.floor(rand3(f.seed, x, Y, z) * 4));
        }
      } else {
        if (rim && !open(dx, dz, 2)) set(x, Y + 1, z, FE);
        if (nd.type === "blaze" && Math.abs(dx) <= 1 && Math.abs(dz) <= 1) {
          set(x, Y + 1, z, BR);
          if (Math.abs(dx) === 1 && Math.abs(dz) === 1) set(x, Y + 2, z, FE);
        }
      }
      if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1 || Math.abs(dx) === h && Math.abs(dz) === h) pillar(x, z, Y - 2);
    }
    if (nd.type === "wart") chest(nd.x + h - 1, Y + 1, nd.z + h - 1, mulberry32(hash3(f.seed, nd.x, Y, nd.z)));
  }
}
FEATURES.push({
  name: "nether_gen",
  genChunk(world, ch, cols) {
    const r = mulberry32(hash3(world.seed, ch.cx, 8080, ch.cz));
    if (r() > 1 / 70) return;
    const ci = cols[(8 + 1) * 18 + 8 + 1];
    if (ci.h < SEA || ci.h > CH - 12 || ci.biome === "ocean" || ci.biome === "frozen_ocean") return;
    const b = ch.blocks, y0 = ci.h + 1, axisX = r() < 0.5;
    const surf = (x, z) => {
      for (let y = Math.min(CH - 2, y0 + 6); y > 1; y--) {
        const id = b[idx3(x, y, z)];
        if (id && BLOCKS[id].solid && !BLOCKS[id].leaves) return y;
      }
      return -1;
    };
    for (let x = 2; x <= 13; x++) for (let z = 2; z <= 13; z++) {
      const d = Math.hypot(x - 7.5, z - 7.5);
      if (d > 5.5 + r() * 1.5) continue;
      const sy = surf(x, z);
      if (sy < 0) continue;
      if (r() < 0.75) b[idx3(x, sy, z)] = r() < 0.12 ? B.magma_block : B.netherrack;
      for (let y = sy + 1; y < sy + 5 && y < CH - 1; y++) {
        const id = b[idx3(x, y, z)];
        if (id && (BLOCKS[id].plant || BLOCKS[id].replaceable) && !isLiquid(id)) b[idx3(x, y, z)] = 0;
      }
    }
    const fx = 6, fz = 7;
    const fy = Math.max(surf(fx + 1, fz), surf(fx + 2, fz)) + 1;
    const frame = [];
    for (let i = 0; i < 4; i++) {
      frame.push([i, -1]);
      frame.push([i, 3]);
    }
    for (let j = 0; j < 3; j++) {
      frame.push([0, j]);
      frame.push([3, j]);
    }
    for (const [i, j] of frame) {
      const x = axisX ? fx + i : fx + 1, z = axisX ? fz : fz - 1 + i, y = fy + j;
      if (y < 1 || y >= CH - 1) continue;
      const q = r();
      if (q < 0.18) continue;
      b[idx3(x, y, z)] = q < 0.32 ? B.crying_obsidian : B.obsidian;
    }
    for (let i = 0; i < 4; i++) {
      const x = 3 + Math.floor(r() * 10), z = 3 + Math.floor(r() * 10), sy = surf(x, z);
      if (sy > 0 && b[idx3(x, sy + 1, z)] === 0) b[idx3(x, sy + 1, z)] = r() < 0.3 ? B.crying_obsidian : B.obsidian;
    }
    const cx = axisX ? fx + 5 : fx + 3, cz = axisX ? fz + 2 : fz + 4, cy = surf(cx, cz) + 1;
    if (cy < 2 || cy >= CH - 1) return;
    b[idx3(cx, cy, cz)] = B.chest;
    ch.meta[idx3(cx, cy, cz)] = 0;
    const loot = [
      ["obsidian", 1, 2, 40],
      ["flint", 1, 4, 40],
      ["iron_nugget", 9, 18, 40],
      ["flint_and_steel", 1, 1, 40],
      ["fire_charge", 1, 1, 40],
      ["golden_apple", 1, 1, 15],
      ["gold_nugget", 4, 24, 15],
      ["golden_sword", 1, 1, 15],
      ["golden_axe", 1, 1, 15],
      ["golden_hoe", 1, 1, 15],
      ["golden_shovel", 1, 1, 15],
      ["golden_pickaxe", 1, 1, 15],
      ["golden_boots", 1, 1, 15],
      ["golden_chestplate", 1, 1, 15],
      ["golden_helmet", 1, 1, 15],
      ["golden_leggings", 1, 1, 15],
      ["glistering_melon_slice", 4, 12, 5],
      ["golden_carrot", 4, 12, 5],
      ["gold_ingot", 2, 8, 5],
      ["clock", 1, 1, 5],
      ["bell", 1, 1, 1],
      ["enchanted_golden_apple", 1, 1, 1],
      ["gold_block", 1, 2, 1]
    ].filter((e) => ITEMS[e[0]]);
    const tw = loot.reduce((a, e) => a + e[3], 0), items = new Array(27).fill(null), n = 4 + Math.floor(r() * 5);
    for (let i = 0; i < n; i++) {
      let t = r() * tw, e = loot[0];
      for (const q of loot) {
        t -= q[3];
        if (t <= 0) {
          e = q;
          break;
        }
      }
      items[Math.floor(r() * 27)] = { id: e[0], n: e[1] + Math.floor(r() * (e[2] - e[1] + 1)) };
    }
    const k = ch.cx * 16 + cx + "," + cy + "," + (ch.cz * 16 + cz);
    if (!world.tiles.has(k)) world.tiles.set(k, { type: "chest", items });
  }
});
COMMANDS.locatefortress = (a, ui, g) => {
  const p = g.player, inN = g.world.dim === "nether";
  if (g.world.dim !== "nether" && g.world.dim !== "overworld") {
    ui.chat("错误：只能在下界或主世界使用");
    return;
  }
  const nw = g.getDim("nether");
  const x = inN ? p.pos.x : p.pos.x / 8, z = inN ? p.pos.z : p.pos.z / 8;
  const f = netherFortressNear(nw, x, z);
  const d = Math.round(Math.hypot(f.x - x, f.z - z));
  ui.chat(`最近的下界要塞位于下界坐标 [${f.x}, ${f.y}, ${f.z}]（距离 ${d} 格）` + (inN ? "" : `，对应主世界约 [${f.x * 8}, ~, ${f.z * 8}]`));
};
COMMANDS.locate_fortress = COMMANDS.locatefortress;
COMMANDS.locatenether = (a, ui, g) => {
  const t = a[1];
  if (!NETHER_BIOME_PTS.some((e) => e[0] === t)) {
    ui.chat("错误：可用群系：" + NETHER_BIOME_PTS.map((e) => e[0]).join(", "));
    return;
  }
  const nw = g.getDim("nether"), p = g.player, inN = g.world.dim === "nether";
  const ox = inN ? p.pos.x : p.pos.x / 8, oz = inN ? p.pos.z : p.pos.z / 8;
  for (let r = 0; r <= 3e3; r += 16) {
    const n = Math.max(1, Math.floor(2 * Math.PI * r / 16));
    for (let i = 0; i < n; i++) {
      const ang = i / n * Math.PI * 2, x = Math.round(ox + Math.cos(ang) * r), z = Math.round(oz + Math.sin(ang) * r);
      if (netherBiomeAt(nw, x, z) === t) {
        ui.chat(`最近的${BIOMES[t].zh}位于下界坐标 [${x}, ~, ${z}]（距离 ${r} 格）`);
        return;
      }
    }
  }
  ui.chat("错误：3000 格内未找到");
};
;
"use strict";
class NetherFireball extends Entity {
  constructor(game2, x, y, z, dir, owner, small) {
    super(game2, x, y, z);
    this.small = !!small;
    this.owner = owner;
    this.stepH = 0;
    this.w = small ? 0.16 : 0.5;
    this.h = this.w * 2;
    this.speed = small ? 20 : 13;
    const l = Math.hypot(dir.x, dir.y, dir.z) || 1;
    this.vel.set(dir.x / l * this.speed, dir.y / l * this.speed, dir.z / l * this.speed);
    const tex = packTexture("mcl_fire_fire_charge");
    this.mesh = new THREE.Sprite(new THREE.SpriteMaterial(tex ? { map: tex, transparent: true, alphaTest: 0.2 } : { color: 16742944 }));
    this.mesh.scale.setScalar(small ? 0.45 : 1.2);
    this.mesh.position.copy(this.pos);
    game2.scene.add(this.mesh);
  }
  deflect(by) {
    const d = by.lookDir();
    const src = this.shooter || this.owner;
    if (src && !src.dead && !src.isPlayer) {
      const to = new THREE.Vector3(src.pos.x - this.pos.x, src.pos.y + src.h * 0.5 - this.pos.y, src.pos.z - this.pos.z);
      if (to.length() > 0.1 && to.clone().normalize().dot(d) > 0.8) d.copy(to.normalize());
    }
    this.vel.set(d.x * this.speed * 1.2, d.y * this.speed * 1.2, d.z * this.speed * 1.2);
    if (!this.shooter) this.shooter = this.owner;
    this.owner = by;
    this.age = 0;
    this.deflected = true;
    this.game.audio.play("attack", this.pos);
  }
  update(dt) {
    this.age += dt;
    if (this.age > 12) {
      this.dead = true;
      return;
    }
    const g = this.game, steps = 4;
    for (let s = 0; s < steps; s++) {
      const nx = this.pos.x + this.vel.x * dt / steps, ny = this.pos.y + this.vel.y * dt / steps, nz = this.pos.z + this.vel.z * dt / steps;
      const id = this.world.getBlock(Math.floor(nx), Math.floor(ny), Math.floor(nz));
      if (id && (BLOCKS[id].solid || id === B.lava || id === B.water)) {
        this.impact(null);
        return;
      }
      this.pos.set(nx, ny, nz);
      for (const t of [g.player, ...g.mobs]) {
        if (t === this.owner || t.dead || t.isPlayer && (!t.alive || t.mode === "spectator")) continue;
        if (this.owner && !this.owner.isPlayer && t.type === this.owner.type) continue;
        const r = this.w + 0.1;
        if (Math.abs(t.pos.x - nx) < t.w + r && Math.abs(t.pos.z - nz) < t.w + r && ny > t.pos.y - r && ny < t.pos.y + t.h + r) {
          this.impact(t);
          return;
        }
      }
    }
    if (Math.random() < 0.6) g.particles.add(this.pos.x, this.pos.y, this.pos.z, 0, 0.3, 0, Math.random() < 0.5 ? [255, 150, 40] : [80, 80, 80], 0.5, -0.5);
    this.mesh.position.copy(this.pos);
  }
  impact(t) {
    const g = this.game, w = this.world;
    this.dead = true;
    if (this.small) {
      if (t) {
        if (this.deflected) {
          t.hurtTime = 0;
          t.hurt(5, "fireball", this.owner);
          if (!(t.def && t.def.fireImmune)) t.fire = Math.max(t.fire || 0, 5);
        } else if (!(t.def && t.def.fireImmune)) {
          t.hurt(5, "fire", this.owner);
          t.fire = Math.max(t.fire || 0, 5);
        }
      } else {
        const back = 0.3 / this.speed;
        const x = Math.floor(this.pos.x - this.vel.x * back), y = Math.floor(this.pos.y - this.vel.y * back), z = Math.floor(this.pos.z - this.vel.z * back);
        if (w.getBlock(x, y, z) === 0) netherPlaceFire(w, x, y, z);
      }
      g.particles.burst(this.pos.x, this.pos.y, this.pos.z, [255, 140, 40], 6, 1);
      return;
    }
    if (t) {
      t.hurtTime = 0;
      t.hurt(t.type === "ghast" && this.owner && this.owner.isPlayer ? 1e3 : 6, "fireball", this.owner);
    }
    g.explode(this.pos.x, this.pos.y, this.pos.z, 1);
    for (let i = 0; i < 6; i++) {
      const x = Math.floor(this.pos.x) + rnd(4) - 2, z = Math.floor(this.pos.z) + rnd(4) - 2;
      for (let y = Math.floor(this.pos.y) + 2; y > this.pos.y - 3; y--) if (w.getBlock(x, y, z) === 0 && BLOCKS[w.getBlock(x, y - 1, z)].solid) {
        if (Math.random() < 0.4) netherPlaceFire(w, x, y, z);
        break;
      }
    }
  }
}
function nTarget(m, g, range) {
  const p = g.player;
  if (!p.alive || p.mode !== "survival") return null;
  const d = m.distTo(p) / (effLv(p, "invisibility") ? 0.3 : 1);
  return d <= range ? p : null;
}
function nLOS(m, g, p) {
  return g.lineOfSight(new THREE.Vector3(m.pos.x, m.eyeY, m.pos.z), p.eye());
}
function nWander(m, dt, mul, avoidLava) {
  m.wanderT -= dt;
  if (m.wanderT <= 0) {
    m.wanderT = 2 + Math.random() * 5;
    m.moveDir = Math.random() < 0.4 ? null : Math.random() * Math.PI * 2;
  }
  if (m.moveDir === null) {
    m.steer(0, 0, 0, dt);
    return;
  }
  const tx = Math.sin(m.moveDir), tz = Math.cos(m.moveDir);
  if (m.onGround) {
    const w = m.world, ax = Math.floor(m.pos.x + tx * 0.9), az = Math.floor(m.pos.z + tz * 0.9), ay = Math.floor(m.pos.y);
    const drop = !BLOCKS[w.getBlock(ax, ay - 1, az)].solid && !BLOCKS[w.getBlock(ax, ay - 2, az)].solid && !BLOCKS[w.getBlock(ax, ay - 3, az)].solid;
    const lava = w.getBlock(ax, ay, az) === B.lava || w.getBlock(ax, ay - 1, az) === B.lava;
    if (drop || avoidLava && lava) {
      m.moveDir = null;
      m.wanderT = 1;
      m.steer(0, 0, 0, dt);
      return;
    }
  }
  m.steer(tx, tz, m.def.speed * mul, dt);
}
function nMelee(m, p, dmg, extra) {
  const dy = p.pos.y - m.pos.y, dh = Math.hypot(p.pos.x - m.pos.x, p.pos.z - m.pos.z);
  if (dh < 1.5 + m.w && Math.abs(dy) < 2 && m.attackCd <= 0) {
    m.attackCd = 1;
    if (p.hurt(dmg, "mob", m) && extra) extra(p);
    if (m.model.P.arms) m.swingT = 0.3;
  }
}
function nChase(m, g, p, dt, mul) {
  m.steer(p.pos.x - m.pos.x, p.pos.z - m.pos.z, m.def.speed * mul, dt);
}
function nFace(m, p) {
  m.yaw = Math.atan2(p.pos.x - m.pos.x, p.pos.z - m.pos.z);
}
function nOverworldZombify(m, dt, g) {
  if (g.world.dim === "nether") {
    m.zombT = 0;
    return false;
  }
  m.zombT = (m.zombT || 0) + dt;
  if (m.zombT < 15) return false;
  m.dead = true;
  m.silent = true;
  const z = g.spawnMob("zombified_piglin", m.pos.x, m.pos.y, m.pos.z);
  z.yaw = m.yaw;
  g.particles.burst(m.pos.x, m.pos.y + 1, m.pos.z, [120, 200, 120], 12, 1);
  return true;
}
function aiZombifiedPiglin(m, dt, g) {
  const p = g.player;
  if (m.angerT > 0) m.angerT -= dt;
  const t = m.angerT > 0 ? nTarget(m, g, 32) : null;
  if (t) {
    nChase(m, g, t, dt, 1.5);
    nMelee(m, t, 5);
  } else nWander(m, dt, 0.4, false);
  m.physics(dt);
  return true;
}
function piglinWearsGold(p) {
  return p.armor.some((s) => s && /^golden_/.test(s.id));
}
const PIGLIN_BARTER = [
  ["iron_nugget", 10, 36, 10],
  ["ender_pearl", 2, 4, 10],
  ["string", 3, 9, 20],
  ["quartz", 5, 12, 20],
  ["obsidian", 1, 1, 40],
  ["crying_obsidian", 1, 1, 40],
  ["fire_charge", 1, 1, 40],
  ["leather", 2, 4, 40],
  ["soul_sand", 2, 8, 40],
  ["nether_brick", 2, 8, 40],
  ["spectral_arrow", 6, 12, 40],
  ["gravel", 8, 16, 40],
  ["blackstone", 8, 16, 40]
];
function piglinBarter(m, g) {
  const list = PIGLIN_BARTER.filter((e2) => ITEMS[e2[0]]);
  let t = Math.random() * list.reduce((a, e2) => a + e2[3], 0), e = list[0];
  for (const q of list) {
    t -= q[3];
    if (t <= 0) {
      e = q;
      break;
    }
  }
  const n = e[1] + Math.floor(Math.random() * (e[2] - e[1] + 1));
  const p = g.player, dx = p.pos.x - m.pos.x, dz = p.pos.z - m.pos.z, l = Math.hypot(dx, dz) || 1;
  const it = g.dropItem(m.pos.x + dx / l * 0.5, m.pos.y + 1.2, m.pos.z + dz / l * 0.5, e[0], n);
  if (it) {
    it.vel.set(dx / l * 3, 3, dz / l * 3);
    it.pickup = 0.8;
  }
  m.lastBarter = e[0];
  g.audio.sfx("piglin.say", m.pos, 0.8, 1.1);
}
function aiPiglin(m, dt, g) {
  if (m.crossbow === void 0) m.crossbow = Math.random() < 0.5;
  if (nOverworldZombify(m, dt, g)) return true;
  const p = g.player;
  if (m.angerT > 0) m.angerT -= dt;
  if (m.barterT > 0) {
    m.barterT -= dt;
    m.steer(0, 0, 0, dt);
    nFace(m, p);
    if (m.barterT <= 0) piglinBarter(m, g);
    m.physics(dt);
    return true;
  }
  const hostile = m.angerT > 0 && nTarget(m, g, 24) || !piglinWearsGold(p) && nTarget(m, g, 16);
  if (!hostile) {
    let gold = null, gd = 9;
    for (const e of g.entities) if (e instanceof ItemEntity && !e.dead && e.name === "gold_ingot" && e.pickup <= 0.5) {
      const d = e.pos.distanceTo(m.pos);
      if (d < gd) {
        gd = d;
        gold = e;
      }
    }
    if (gold) {
      m.steer(gold.pos.x - m.pos.x, gold.pos.z - m.pos.z, m.def.speed * 0.8, dt);
      if (gd < 1.4) {
        if (--gold.count <= 0) gold.dead = true;
        m.barterT = 6;
        g.audio.play("pop", m.pos);
      }
      m.physics(dt);
      return true;
    }
  }
  if (hostile) {
    const t = g.player, d = m.distTo(t);
    if (m.crossbow) {
      if (d < 4) m.steer(m.pos.x - t.pos.x, m.pos.z - t.pos.z, m.def.speed * 0.8, dt);
      else if (d > 10) nChase(m, g, t, dt, 1.1);
      else {
        m.steer(0, 0, 0, dt);
        nFace(m, t);
      }
      if (m.attackCd <= 0 && d < 16 && nLOS(m, g, t)) {
        m.attackCd = 2;
        g.shootArrow(m, t);
      }
    } else {
      nChase(m, g, t, dt, 1.4);
      nMelee(m, t, 5);
    }
  } else if (p.alive && p.holding() === "gold_ingot" && m.distTo(p) < 8) {
    if (m.distTo(p) > 3) nChase(m, g, p, dt, 0.7);
    else {
      m.steer(0, 0, 0, dt);
      nFace(m, p);
    }
  } else nWander(m, dt, 0.4, true);
  m.physics(dt);
  return true;
}
function aiGhast(m, dt, g) {
  m.stepH = 0;
  const w = m.world, p = g.player;
  m.destT = (m.destT || 0) - dt;
  const dest = m.dest;
  if (!dest || m.destT <= 0 || m.horizHit || Math.hypot(dest[0] - m.pos.x, dest[1] - m.pos.y, dest[2] - m.pos.z) < 1.5) {
    for (let k = 0; k < 6; k++) {
      const x = m.pos.x + (Math.random() - 0.5) * 32, y = clamp(m.pos.y + (Math.random() - 0.5) * 16, 34, 112), z = m.pos.z + (Math.random() - 0.5) * 32;
      if (w.getBlock(Math.floor(x), Math.floor(y), Math.floor(z)) === 0 && w.getBlock(Math.floor(x), Math.floor(y + 3), Math.floor(z)) === 0) {
        m.dest = [x, y, z];
        break;
      }
    }
    m.destT = 4 + Math.random() * 6;
  }
  if (m.dest) {
    const dx = m.dest[0] - m.pos.x, dy = m.dest[1] - m.pos.y, dz = m.dest[2] - m.pos.z, l = Math.hypot(dx, dy, dz) || 1;
    const k = Math.min(1, dt * 1.5);
    m.vel.x += (dx / l * m.def.speed - m.vel.x) * k;
    m.vel.y += (dy / l * m.def.speed - m.vel.y) * k;
    m.vel.z += (dz / l * m.def.speed - m.vel.z) * k;
  }
  const t = nTarget(m, g, 64);
  const see = t && nLOS({ pos: m.pos, eyeY: m.pos.y + 2 }, g, t);
  if (see) {
    nFace(m, t);
    m.shootT = (m.shootT || 0) + dt;
    if (m.shootT > 2 && !m.charging) {
      m.charging = true;
      g.audio.sfx("ghast.charge", m.pos, 1, 1.3);
    }
    if (m.shootT >= 3) {
      m.shootT = Math.random();
      m.charging = false;
      const ex = t.eye(), sx = m.pos.x, sy = m.pos.y + 2, sz = m.pos.z;
      const d = new THREE.Vector3(ex.x - sx, ex.y - 0.4 - sy, ex.z - sz).normalize();
      g.entities.push(new NetherFireball(g, sx + d.x * 2.4, sy + d.y * 2.4, sz + d.z * 2.4, d, m, false));
      g.audio.play("ghast.shoot", m.pos);
    }
  } else {
    m.shootT = Math.max(0, (m.shootT || 0) - dt);
    m.charging = false;
    if (Math.hypot(m.vel.x, m.vel.z) > 0.2) m.yaw = Math.atan2(m.vel.x, m.vel.z);
  }
  m.move(m.vel.x * dt, m.vel.y * dt, m.vel.z * dt);
  m.checkFluids();
  if (m.model.P.legs) m.model.P.legs.forEach((l, i) => {
    l.rotation.x = Math.sin(m.age * 2 + i) * 0.25;
  });
  return true;
}
function aiBlaze(m, dt, g) {
  m.stepH = 0;
  const t = nTarget(m, g, 48), w = m.world;
  m.checkFluids();
  let vy;
  if (t) {
    const want = t.pos.y + 1.5 + Math.sin(m.age * 1.3) * 0.6;
    vy = clamp((want - m.pos.y) * 1.5, -2.5, 3);
    const d = Math.hypot(t.pos.x - m.pos.x, t.pos.z - m.pos.z);
    const sp = d > 9 ? m.def.speed : d < 4 ? -m.def.speed * 0.6 : 0;
    const dx = (t.pos.x - m.pos.x) / (d || 1), dz = (t.pos.z - m.pos.z) / (d || 1);
    const k = Math.min(1, dt * 3);
    m.vel.x += (dx * sp - m.vel.x) * k;
    m.vel.z += (dz * sp - m.vel.z) * k;
    nFace(m, t);
    const see = nLOS(m, g, t);
    m.atkT = (m.atkT === void 0 ? 1 : m.atkT) - dt;
    if (!m.burst && m.atkT <= 0 && see && m.distTo(t) < 40) {
      m.burst = 3;
      m.burstGap = 0.5;
      g.audio.sfx("blaze.say", m.pos, 0.8, 1);
    }
    if (m.burst > 0) {
      m.burstGap -= dt;
      if (m.burstGap <= 0) {
        const e = t.eye(), sx = m.pos.x, sy = m.eyeY - 0.3, sz = m.pos.z;
        const dir = new THREE.Vector3(e.x - sx + (Math.random() - 0.5) * 1.2, e.y - 0.5 - sy + (Math.random() - 0.5) * 0.6, e.z - sz + (Math.random() - 0.5) * 1.2).normalize();
        g.entities.push(new NetherFireball(g, sx + dir.x * 0.7, sy + dir.y * 0.7, sz + dir.z * 0.7, dir, m, true));
        g.audio.play("blaze.shoot", m.pos);
        m.burst--;
        m.burstGap = 0.3;
        if (!m.burst) m.atkT = 3 + Math.random() * 2;
      }
    }
    if (m.distTo(t) < 1.8) nMelee(m, t, 6, (pl) => {
      pl.fire = Math.max(pl.fire, 5);
    });
  } else {
    vy = m.onGround ? 0 : -1.2;
    m.vel.x *= Math.pow(0.2, dt);
    m.vel.z *= Math.pow(0.2, dt);
    if (Math.random() < dt * 0.3) {
      m.vel.y = 3;
    }
  }
  m.vel.y += (vy - m.vel.y) * Math.min(1, dt * 4);
  m.move(m.vel.x * dt, m.vel.y * dt, m.vel.z * dt);
  if (m.inWater) {
    m.wetT = (m.wetT || 0) + dt;
    if (m.wetT > 1) {
      m.wetT = 0;
      m.hurtTime = 0;
      m.hurt(1, "drown");
    }
  }
  if (Math.random() < dt * 6) g.particles.add(m.pos.x + (Math.random() - 0.5) * 0.6, m.pos.y + Math.random() * 1.6, m.pos.z + (Math.random() - 0.5) * 0.6, 0, 0.6, 0, Math.random() < 0.5 ? [70, 70, 70] : [255, 170, 50], 0.8, -0.6);
  if (m.model.P.rods && m.model.P.rods.rotation) m.model.P.rods.rotation.y += dt * 2.2;
  return true;
}
function magmaInit(m) {
  if (m.size) return;
  m.size = m.small ? 1 : [1, 2, 4][Math.floor(Math.random() * 3)];
  m.small = false;
  m.growT = 0;
  m.w = 0.26 * m.size;
  m.h = 0.52 * m.size;
  m.health = m.size * m.size;
  m.mesh.scale.setScalar(m.size / 2);
  m.onLand = () => {
  };
}
function aiMagma(m, dt, g) {
  magmaInit(m);
  const t = nTarget(m, g, 16);
  m.hopT = (m.hopT === void 0 ? Math.random() : m.hopT) - dt;
  m.checkFluids();
  if (m.inLava) m.vel.y = Math.max(m.vel.y, 3);
  if (m.onGround) {
    m.vel.x *= Math.pow(1e-3, dt);
    m.vel.z *= Math.pow(1e-3, dt);
    if (m.hopT <= 0) {
      let dx, dz;
      if (t) {
        dx = t.pos.x - m.pos.x;
        dz = t.pos.z - m.pos.z;
      } else {
        const a = Math.random() * Math.PI * 2;
        dx = Math.sin(a);
        dz = Math.cos(a);
      }
      const l = Math.hypot(dx, dz) || 1, sp = m.def.speed * (0.8 + m.size * 0.15);
      m.vel.x = dx / l * sp;
      m.vel.z = dz / l * sp;
      m.vel.y = 6.5 + m.size * 1.1;
      m.yaw = Math.atan2(dx, dz);
      m.hopT = t ? 0.4 + Math.random() * 0.8 : 1.5 + Math.random() * 3;
      g.audio.sfx(m.size > 1 ? "magma_cube.jump" : "magma_cube.hurt", m.pos, 0.6, 1.4 - m.size * 0.1);
    }
  }
  if (t) {
    const dx = Math.abs(t.pos.x - m.pos.x), dz = Math.abs(t.pos.z - m.pos.z), dy = t.pos.y - m.pos.y;
    if (dx < m.w + 0.4 && dz < m.w + 0.4 && dy > -1.8 && dy < m.h + 0.2 && m.attackCd <= 0) {
      m.attackCd = 1;
      if (t.hurt({ 1: 3, 2: 4, 4: 6 }[m.size] || 3, "mob", m)) g.audio.sfx("magma_cube.attack", m.pos, 0.8);
    }
  }
  m.physics(dt, false);
  if (m.model.P.body) {
    const sq = m.onGround ? 1 : 1.25;
    m.model.P.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  }
  return true;
}
function magmaSplit(m) {
  if (!m.size || m.size <= 1) return;
  const g = m.game, n = 2 + Math.floor(Math.random() * 3), s = m.size / 2;
  for (let i = 0; i < n; i++) {
    const c = g.spawnMob("magma_cube", m.pos.x + (Math.random() - 0.5) * m.w, m.pos.y + 0.3, m.pos.z + (Math.random() - 0.5) * m.w);
    c.small = false;
    magmaInitSize(c, s);
  }
}
function magmaInitSize(c, s) {
  c.size = s;
  c.w = 0.26 * s;
  c.h = 0.52 * s;
  c.health = s * s;
  c.mesh.scale.setScalar(s / 2);
  c.onLand = () => {
  };
}
function aiWitherSkeleton(m, dt, g) {
  const t = nTarget(m, g, 16);
  if (t && (nLOS(m, g, t) || m.distTo(t) < 6)) {
    nChase(m, g, t, dt, 1.2);
    nMelee(m, t, 5, (pl) => applyEffect(pl, "wither", 10, 0));
  } else nWander(m, dt, 0.4, false);
  m.physics(dt);
  return true;
}
Object.assign(MOB_DEFS, {
  zombified_piglin: {
    zh: "僵尸猪灵",
    hp: 20,
    w: 0.3,
    h: 1.95,
    speed: 2.3,
    hostile: true,
    dmg: 5,
    undead: true,
    fireImmune: true,
    nether: true,
    xp: 5,
    drops: () => [["rotten_flesh", rnd(1)], ["gold_nugget", rnd(1)], Math.random() < 0.025 ? ["gold_ingot", 1] : null],
    ai: aiZombifiedPiglin
  },
  piglin: {
    zh: "猪灵",
    hp: 16,
    w: 0.3,
    h: 1.95,
    speed: 2.5,
    hostile: true,
    dmg: 5,
    nether: true,
    xp: 5,
    drops: () => [Math.random() < 0.085 ? ["golden_sword", 1] : null],
    ai: aiPiglin
  },
  ghast: {
    zh: "恶魂",
    hp: 10,
    w: 2,
    h: 4,
    speed: 2.2,
    hostile: true,
    fireImmune: true,
    nether: true,
    xp: 5,
    drops: () => [["ghast_tear", rnd(1)], ["gunpowder", rnd(2)]],
    ai: aiGhast
  },
  blaze: {
    zh: "烈焰人",
    hp: 20,
    w: 0.3,
    h: 1.8,
    speed: 2.3,
    hostile: true,
    dmg: 6,
    fireImmune: true,
    nether: true,
    xp: 10,
    drops: (m) => m.lastAttacker && m.lastAttacker.isPlayer ? [["blaze_rod", rnd(1)]] : [],
    ai: aiBlaze
  },
  magma_cube: {
    zh: "岩浆怪",
    hp: 16,
    w: 0.52,
    h: 1.04,
    speed: 2.6,
    hostile: true,
    fireImmune: true,
    nether: true,
    xp: 4,
    drops: (m) => m.size > 1 && Math.random() < 0.25 ? [["magma_cream", 1]] : [],
    onDeath: magmaSplit,
    ai: aiMagma
  },
  wither_skeleton: {
    zh: "凋灵骷髅",
    hp: 20,
    w: 0.35,
    h: 2.4,
    speed: 2.9,
    hostile: true,
    dmg: 5,
    undead: true,
    fireImmune: true,
    nether: true,
    xp: 5,
    drops: () => [Math.random() < 0.33 ? ["coal", 1] : null, ["bone", rnd(2)]],
    ai: aiWitherSkeleton
  }
});
function netherHumanoid(type, o) {
  const root = new THREE.Group(), mats = [], P = { legs: [], arms: [] };
  const H = o.legH || 12, body = o.body || [8, 12, 4], limb = o.limb || 4, head = o.head || [8, 8, 8];
  const bd = part(mats, body[0], body[1], body[2], o.shirt, type + "_n_body");
  bd.position.set(0, px(H + body[1] / 2), 0);
  root.add(bd);
  P.body = bd;
  const hd = pivot(part(mats, head[0], head[1], head[2], o.skin, type + "_n_head", o.face), 0, H + body[1], 0, head[1] / 2);
  root.add(hd);
  P.head = hd;
  hd.children[0].position.z = 0;
  for (const s of [-1, 1]) {
    const lg = pivot(part(mats, limb, H, limb, o.pants, type + "_n_leg"), s * limb / 2, H, 0, -H / 2);
    root.add(lg);
    P.legs.push(lg);
    const ar = pivot(part(mats, limb, body[1], limb, o.arm || o.skin, type + "_n_arm"), s * (body[0] / 2 + limb / 2), H + body[1] - 1, 0, -body[1] / 2 + 1);
    root.add(ar);
    P.arms.push(ar);
  }
  if (o.extra) o.extra(root, mats, P, hd);
  if (o.scale) root.scale.setScalar(o.scale);
  return { root, mats, P };
}
const snout = (c) => (root, mats, P, hd) => {
  const sn = part(mats, 4, 4, 1, c, "snout_" + c.join("_"));
  sn.position.set(0, px(-2), px(4.5));
  hd.children[0].add(sn);
};
if (!MODELS.zombified_piglin) MODELS.zombified_piglin = () => netherHumanoid("zombified_piglin", {
  head: [10, 8, 8],
  skin: [228, 150, 150],
  shirt: [110, 140, 90],
  pants: [100, 80, 60],
  arm: [200, 140, 140],
  face: eyes("#2a1010", 3),
  extra: snout([210, 130, 130])
});
if (!MODELS.piglin) MODELS.piglin = () => netherHumanoid("piglin", {
  head: [10, 8, 8],
  skin: [236, 168, 150],
  shirt: [120, 80, 50],
  pants: [90, 60, 40],
  face: eyes("#2a1010", 3),
  extra: snout([220, 140, 130])
});
if (!MODELS.wither_skeleton) MODELS.wither_skeleton = () => netherHumanoid("wither_skeleton", {
  limb: 2,
  skin: [44, 44, 46],
  shirt: [36, 36, 38],
  pants: [36, 36, 38],
  face: (ctx) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(1, 3, 2, 2);
    ctx.fillRect(5, 3, 2, 2);
    ctx.fillRect(2, 6, 4, 1);
  },
  scale: 1.2
});
if (!MODELS.ghast) MODELS.ghast = () => {
  const root = new THREE.Group(), g = new THREE.Group(), mats = [], P = { legs: [] };
  g.scale.setScalar(4);
  root.add(g);
  const bd = part(mats, 16, 16, 16, [240, 240, 240], "ghast_n_body", (ctx) => {
    ctx.fillStyle = "#555";
    ctx.fillRect(1, 3, 2, 1);
    ctx.fillRect(5, 3, 2, 1);
    ctx.fillRect(3, 5, 2, 2);
  });
  bd.position.y = px(8);
  g.add(bd);
  P.body = bd;
  for (let i = 0; i < 9; i++) {
    const len = 9 + i * 7 % 6, tx = (i % 3 - 1) * 5, tz = (Math.floor(i / 3) - 1) * 5;
    const lg = pivot(part(mats, 2, len, 2, [230, 230, 230], "ghast_n_leg"), tx, 0, tz, -len / 2);
    g.add(lg);
    P.legs.push(lg);
  }
  return { root, mats, P };
};
if (!MODELS.blaze) MODELS.blaze = () => {
  const root = new THREE.Group(), mats = [], P = { legs: [] };
  const hd = pivot(part(mats, 8, 8, 8, [250, 200, 60], "blaze_n_head", (ctx) => {
    ctx.fillStyle = "#3a2000";
    ctx.fillRect(1, 3, 2, 1);
    ctx.fillRect(5, 3, 2, 1);
  }), 0, 20, 0, 4);
  root.add(hd);
  P.head = hd;
  P.body = hd.children[0];
  const rods = new THREE.Group();
  root.add(rods);
  P.rods = rods;
  for (let i = 0; i < 12; i++) {
    const ring = Math.floor(i / 4), a = i % 4 / 4 * Math.PI * 2 + ring * 0.6, rad = [9, 7, 5][ring];
    const rd = part(mats, 2, 8, 2, [240, 170, 40], "blaze_n_rod");
    rd.position.set(px(Math.cos(a) * rad), px(18 - ring * 6), px(Math.sin(a) * rad));
    rods.add(rd);
  }
  return { root, mats, P };
};
if (!MODELS.magma_cube) MODELS.magma_cube = () => {
  const root = new THREE.Group(), mats = [], P = { legs: [] };
  const bd = part(mats, 16, 16, 16, [80, 28, 18], "magma_n_body", (ctx) => {
    ctx.fillStyle = "#ff9a20";
    ctx.fillRect(1, 3, 2, 1);
    ctx.fillRect(5, 3, 2, 1);
    ctx.fillStyle = "#ffd040";
    ctx.fillRect(0, 5, 8, 1);
  });
  bd.position.y = px(8);
  root.add(bd);
  P.body = bd;
  return { root, mats, P };
};
function netherPickType(table) {
  const list = table.filter((e) => MOB_DEFS[e[0]]);
  if (!list.length) return null;
  let t = Math.random() * list.reduce((a, e) => a + e[1], 0);
  for (const e of list) {
    t -= e[1];
    if (t <= 0) return e;
  }
  return list[list.length - 1];
}
const NETHER_SPAWNS = {
  nether_wastes: [["zombified_piglin", 100, 2, 4], ["ghast", 12, 1, 1], ["magma_cube", 4, 1, 2], ["piglin", 15, 2, 4], ["enderman", 1, 1, 2]],
  crimson_forest: [["zombified_piglin", 2, 2, 4], ["piglin", 8, 2, 4], ["hoglin", 9, 2, 3]],
  warped_forest: [["enderman", 1, 1, 2]],
  soul_sand_valley: [["skeleton", 20, 2, 4], ["ghast", 14, 1, 1], ["enderman", 1, 1, 2]],
  basalt_deltas: [["magma_cube", 100, 1, 3], ["ghast", 10, 1, 1]],
  fortress: [["blaze", 10, 1, 2], ["wither_skeleton", 8, 1, 3], ["skeleton", 2, 1, 2], ["magma_cube", 3, 1, 2], ["zombified_piglin", 2, 1, 2]]
};
function netherSpawn(g) {
  const w = g.world, p = g.player;
  if (w.dim !== "nether" || !p.alive) return;
  const cnt = g.mobs.filter((m) => m.def.hostile).length;
  if (cnt >= 24) return;
  const ghasts = g.mobs.filter((m) => m.type === "ghast").length;
  const fort = typeof netherInFortress === "function" ? netherInFortress(w, p.pos.x, p.pos.y, p.pos.z, 48) : null;
  for (let a = 0; a < 4; a++) {
    if (fort && Math.random() < 0.7) {
      const x2 = Math.floor(p.pos.x + (Math.random() - 0.5) * 64), z2 = Math.floor(p.pos.z + (Math.random() - 0.5) * 64), y2 = fort.y + 1;
      if (Math.hypot(x2 - p.pos.x, z2 - p.pos.z) < 12 || !w.isLoaded(x2, z2)) continue;
      if (w.getBlock(x2, y2 - 1, z2) !== B.nether_bricks || w.getBlock(x2, y2, z2) !== 0 || w.getBlock(x2, y2 + 1, z2) !== 0 || w.getBlock(x2, y2 + 2, z2) !== 0) continue;
      const e2 = netherPickType(NETHER_SPAWNS.fortress);
      if (e2) {
        g.spawnMob(e2[0], x2 + 0.5, y2, z2 + 0.5);
        return;
      }
      continue;
    }
    const ang = Math.random() * Math.PI * 2, r = 20 + Math.random() * 32;
    const x = Math.floor(p.pos.x + Math.cos(ang) * r), z = Math.floor(p.pos.z + Math.sin(ang) * r);
    if (!w.isLoaded(x, z)) continue;
    const e = netherPickType(NETHER_SPAWNS[w.biomeAt(x, z)] || NETHER_SPAWNS.nether_wastes);
    if (!e) continue;
    if (e[0] === "ghast") {
      if (ghasts >= 3) continue;
      const y2 = 40 + Math.floor(Math.random() * 60);
      if (w.getBlock(x, y2, z) === 0 && boxFree(w, x + 0.5, y2, z + 0.5, 2.2, 4.5)) {
        g.spawnMob("ghast", x + 0.5, y2, z + 0.5);
        return;
      }
      continue;
    }
    let y = 34 + Math.floor(Math.random() * 84), ok = false;
    for (let s = 0; s < 48 && y > 31; s++, y--) {
      const below = w.getBlock(x, y - 1, z);
      if (w.getBlock(x, y, z) === 0 && w.getBlock(x, y + 1, z) === 0 && BLOCKS[below].solid && below !== B.bedrock && !isLiquid(below)) {
        ok = true;
        break;
      }
    }
    if (!ok) continue;
    const n = e[2] + Math.floor(Math.random() * (e[3] - e[2] + 1));
    for (let i = 0; i < n; i++) {
      const sx = x + (i ? Math.random() * 3 - 1.5 : 0), sz = z + (i ? Math.random() * 3 - 1.5 : 0);
      if (i && (w.getBlock(Math.floor(sx), y, Math.floor(sz)) !== 0 || !BLOCKS[w.getBlock(Math.floor(sx), y - 1, Math.floor(sz))].solid)) continue;
      g.spawnMob(e[0], Math.floor(sx) + 0.5, y, Math.floor(sz) + 0.5);
    }
    return;
  }
}
FEATURES.push({
  name: "nether_mobs",
  spawn: netherSpawn,
  damageTaken(g, e, dmg, src, attacker) {
    if (!e.isPlayer && attacker && attacker.isPlayer && (e.type === "zombified_piglin" || e.type === "piglin")) {
      for (const m of g.mobs) if (m.type === e.type && !m.dead && m.distTo(e) < (e.type === "piglin" ? 16 : 32)) {
        m.angerT = 25 + Math.random() * 15;
        m.barterT = 0;
      }
      g.audio.sfx(e.type + ".angry", e.pos, 1);
    }
    return dmg;
  },
  useMob(g, p, m, held) {
    if (m.type === "piglin" && held && held.id === "gold_ingot" && !(m.angerT > 0) && !(m.barterT > 0) && !m.small) {
      m.barterT = 6;
      p.consume(1);
      g.audio.play("pop", m.pos);
      return true;
    }
    return false;
  },
  frame(g, dt) {
    if (g.state !== "playing" || !g.input.mouseClicked[0] || !g.player || !g.player.alive) return;
    const p = g.player;
    for (const e of g.entities) if (e instanceof NetherFireball && !e.dead && netherAimAt(p, e)) {
      e.deflect(p);
      p.swing = 1;
      break;
    }
  }
});
function netherAimAt(p, e) {
  const eye = p.eye(), d = p.lookDir();
  const vx = e.pos.x - eye.x, vy = e.pos.y - eye.y, vz = e.pos.z - eye.z;
  const t = vx * d.x + vy * d.y + vz * d.z;
  if (t < 0 || t > 4.5) return false;
  const r = e.w + 0.5;
  return vx * vx + vy * vy + vz * vz - t * t < r * r;
}
;
"use strict";
const BLD = {};
BLD.COLORS = ["white", "orange", "magenta", "light_blue", "yellow", "lime", "pink", "gray", "light_gray", "cyan", "purple", "blue", "brown", "green", "red", "black"];
BLD.ZH = { white: "白色", orange: "橙色", magenta: "品红色", light_blue: "淡蓝色", yellow: "黄色", lime: "黄绿色", pink: "粉红色", gray: "灰色", light_gray: "淡灰色", cyan: "青色", purple: "紫色", blue: "蓝色", brown: "棕色", green: "绿色", red: "红色", black: "黑色" };
BLD.cbCol = (c) => ({ gray: "grey", light_gray: "silver" })[c] || c;
BLD.glassCol = (c) => ({ light_gray: "silver" })[c] || c;
BLD.DYE_TEX = { white: "white", orange: "orange", magenta: "magenta", light_blue: "lightblue", yellow: "yellow", lime: "lime", pink: "pink", gray: "dark_grey", light_gray: "grey", cyan: "cyan", purple: "violet", blue: "blue", brown: "brown", green: "dark_green", red: "red", black: "black" };
BLD.H4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const p16 = (v) => v / 16;
BLD.solidCube = (id) => {
  const d = BLOCKS[id];
  return !!d && d.shape === "cube" && d.solid && !d.leaves;
};
BLD.isSolid = (id) => {
  const d = BLOCKS[id];
  return !!d && d.solid;
};
BLD.placePos = (b) => {
  const repl = BLOCKS[b.id].replaceable && !isLiquid(b.id);
  return repl ? [b.x, b.y, b.z] : [b.x + b.n[0], b.y + b.n[1], b.z + b.n[2]];
};
BLD.canReplace = (w, x, y, z) => {
  if (y < 0 || y >= CH) return false;
  const c = w.getBlock(x, y, z);
  return !c || BLOCKS[c].replaceable;
};
BLD.yawDir = (p) => (Math.round(-p.yaw / (Math.PI / 2)) % 4 + 4) % 4;
BLD.place = (game2, player, x, y, z, id, meta) => {
  game2.world.setBlock(x, y, z, id, meta || 0);
  game2.audio.placeSound(id);
  player.consume();
  return true;
};
BLD.chance = (p) => Math.random() < p;
BLD.ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
BLD.drawBoxes = function(ctx, def, boxes) {
  const s = 21 / 16, vv = 10 / 16, dv = 22 / 16;
  const tintOf = def.tint ? def.tint === "grass" ? [0.57, 0.74, 0.35] : [0.47, 0.67, 0.19] : null;
  const mul = (t, f) => t ? t.map((v) => v * f) : [f, f, f];
  const sorted = boxes.slice().sort((a, b) => a[0] + a[3] + a[2] + a[5] + a[1] + a[4] - (b[0] + b[3] + b[2] + b[5] + b[1] + b[4]));
  for (const bx of sorted) {
    const [x0, y0, z0, x1, y1, z1] = bx.map((v) => v * 16), ext = bx[6];
    const faces = [
      [2, [s, vv, -s, vv, 24, 3 + dv * (16 - y1)], [x0, z0, x1 - x0, z1 - z0], 1],
      [4, [s, vv, 0, dv, 24 - s * z1, 3 + vv * z1], [x0, 16 - y1, x1 - x0, y1 - y0], 0.78],
      [0, [s, -vv, 0, dv, 24 + s * (x1 - 16), 3 + vv * (x1 + 16)], [16 - z1, 16 - y1, z1 - z0, y1 - y0], 0.6]
    ];
    for (const [f, m, dst, shadeF] of faces) {
      if (ext && ext.faces && !ext.faces[f]) continue;
      const t = ext && ext.tex ? ext.tex(f) : texOf(def, f, 0);
      if (t < 0 || t === void 0) continue;
      let src = f === 0 ? [z0, 16 - y1, z1 - z0, y1 - y0] : dst;
      if (ext && ext.uv) {
        const u = ext.uv(f);
        if (u) src = [u[0], u[1], u[2] - u[0], u[3] - u[1]];
      }
      if (dst[2] <= 0 || dst[3] <= 0 || src[2] <= 0 || src[3] <= 0) continue;
      const img = tileCanvas(t, mul(ext && ext.tint ? ext.tint : tintOf, shadeF));
      ctx.save();
      ctx.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
      ctx.drawImage(img, src[0], src[1], src[2], src[3], dst[0], dst[1], dst[2], dst[3]);
      ctx.restore();
    }
  }
};
{
  const origIcon = iconCanvas;
  iconCanvas = function(name) {
    if (ICON_CANVAS.has(name)) return ICON_CANVAS.get(name);
    const it = ITEMS[name], def = it && it.block !== void 0 ? BLOCKS[it.block] : null;
    const packIcon = PACK_READY && it && it.icon && PACK_IMG[it.icon];
    if (!packIcon && def && def.iconBoxes) {
      const cv = document.createElement("canvas");
      cv.width = cv.height = IS;
      const ctx = cv.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      BLD.drawBoxes(ctx, def, typeof def.iconBoxes === "function" ? def.iconBoxes() : def.iconBoxes);
      ICON_CANVAS.set(name, cv);
      return cv;
    }
    if (it && it.iconTint && packIcon) {
      const cv = document.createElement("canvas");
      cv.width = cv.height = IS;
      const ctx = cv.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      const fr = new Uint8ClampedArray(packFrame(it.icon, 0));
      for (let i = 0; i < fr.length; i += 4) {
        fr[i] *= it.iconTint[0];
        fr[i + 1] *= it.iconTint[1];
        fr[i + 2] *= it.iconTint[2];
      }
      const c16 = document.createElement("canvas");
      c16.width = c16.height = 16;
      c16.getContext("2d").putImageData(new ImageData(fr, 16, 16), 0, 0);
      ctx.drawImage(c16, 0, 0, IS, IS);
      ICON_CANVAS.set(name, cv);
      return cv;
    }
    return origIcon(name);
  };
}
function bldFenceConn(id) {
  const d = BLOCKS[id];
  return !!d && (d.fence || d.fenceGate || BLD.solidCube(id));
}
function bldWallConn(id) {
  const d = BLOCKS[id];
  return !!d && (d.wall || d.pane || d.fenceGate || BLD.solidCube(id));
}
function bldPaneConn(id) {
  const d = BLOCKS[id];
  return !!d && (d.pane || d.wall || BLD.solidCube(id));
}
function bldFenceBoxes(meta, nb, id, tall) {
  const out = [[6 / 16, 0, 6 / 16, 10 / 16, tall ? 1.5 : 1, 10 / 16]];
  const rails = tall ? [[0, 1.5]] : [[6 / 16, 9 / 16], [12 / 16, 15 / 16]];
  const w0 = tall ? 6 / 16 : 7 / 16, w1 = tall ? 10 / 16 : 9 / 16;
  for (const [dx, dz] of BLD.H4) {
    if (!bldFenceConn(nb(dx, 0, dz))) continue;
    for (const [y0, y1] of rails) {
      if (dx === 1) out.push([10 / 16, y0, w0, 1, y1, w1]);
      else if (dx === -1) out.push([0, y0, w0, 6 / 16, y1, w1]);
      else if (dz === 1) out.push([w0, y0, 10 / 16, w1, y1, 1]);
      else out.push([w0, y0, 0, w1, y1, 6 / 16]);
    }
  }
  return out;
}
function bldWallBoxes(meta, nb, id, tall) {
  const [e, w, s, n] = BLD.H4.map(([dx, dz]) => bldWallConn(nb(dx, 0, dz)));
  const h = tall ? 1.5 : 14 / 16, top = tall ? 1.5 : 1;
  const above = nb(0, 1, 0);
  const straight = e && w && !s && !n || s && n && !e && !w;
  if (straight && !(above && BLOCKS[above].wall)) return e ? [[0, 0, 5 / 16, 1, h, 11 / 16]] : [[5 / 16, 0, 0, 11 / 16, h, 1]];
  const out = [[4 / 16, 0, 4 / 16, 12 / 16, top, 12 / 16]];
  if (e) out.push([12 / 16, 0, 5 / 16, 1, h, 11 / 16]);
  if (w) out.push([0, 0, 5 / 16, 4 / 16, h, 11 / 16]);
  if (s) out.push([5 / 16, 0, 12 / 16, 11 / 16, h, 1]);
  if (n) out.push([5 / 16, 0, 0, 11 / 16, h, 4 / 16]);
  return out;
}
function bldPaneBoxes(nb, broad, edge) {
  const [e, w, s, n] = BLD.H4.map(([dx, dz]) => bldPaneConn(nb(dx, 0, dz)));
  const a = 7 / 16, b = 9 / 16, out = [];
  const tz = { tex: (f) => f === 0 || f === 1 ? TEX[broad] : TEX[edge] };
  const tx = { tex: (f) => f === 4 || f === 5 ? TEX[broad] : TEX[edge] };
  const zAxis = n || s, xAxis = e || w;
  if (!zAxis && !xAxis) return [[a, 0, a, b, 1, b, { tex: (f) => f === 2 || f === 3 ? TEX[edge] : TEX[broad] }]];
  if (zAxis) out.push([a, 0, n ? 0 : a, b, 1, s ? 1 : b, tz]);
  if (xAxis) {
    if (zAxis) {
      if (w) out.push([0, 0, a, a, 1, b, { tex: tx.tex, faces: [false, true, true, true, true, true] }]);
      if (e) out.push([b, 0, a, 1, 1, b, { tex: tx.tex, faces: [true, false, true, true, true, true] }]);
    } else out.push([w ? 0 : a, 0, a, e ? 1 : b, 1, b, tx]);
  }
  return out;
}
const BLD_WALL_BOX = [
  [15 / 16, 0, 0, 1, 1, 1],
  [0, 0, 0, 1 / 16, 1, 1],
  [0, 0, 15 / 16, 1, 1, 1],
  [0, 0, 0, 1, 1, 1 / 16]
];
BLD.wallMetaFromNormal = (n) => n[0] === 1 ? 1 : n[0] === -1 ? 0 : n[2] === 1 ? 3 : n[2] === -1 ? 2 : -1;
BLD.wallMetaFromYaw = (yd) => [3, 0, 2, 1][yd];
class BldSnowball extends Entity {
  constructor(game2, owner) {
    const e = owner.eye(), d = owner.lookDir();
    super(game2, e.x + d.x * 0.4, e.y + d.y * 0.4 - 0.1, e.z + d.z * 0.4);
    this.owner = owner;
    this.w = 0.1;
    this.h = 0.1;
    this.stepH = 0;
    this.vel.set(d.x * 30, d.y * 30, d.z * 30);
    this.mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(this.item || "snowball"), transparent: true, alphaTest: 0.3 }));
    this.mesh.scale.setScalar(0.3);
    game2.scene.add(this.mesh);
  }
  update(dt) {
    this.age += dt;
    if (this.age > 10) {
      this.dead = true;
      return;
    }
    this.vel.y -= 14 * dt;
    const steps = 4;
    for (let s = 0; s < steps; s++) {
      const nx = this.pos.x + this.vel.x * dt / steps, ny = this.pos.y + this.vel.y * dt / steps, nz = this.pos.z + this.vel.z * dt / steps;
      const id = this.world.getBlock(Math.floor(nx), Math.floor(ny), Math.floor(nz));
      if (id && BLOCKS[id].solid) {
        this.pop();
        return;
      }
      this.pos.set(nx, ny, nz);
      for (const m of this.game.mobs) {
        if (m.dead || m.def.vehicle) continue;
        if (Math.abs(m.pos.x - nx) < m.w + 0.1 && Math.abs(m.pos.z - nz) < m.w + 0.1 && ny > m.pos.y && ny < m.pos.y + m.h) {
          if (m.type === "blaze") m.hurt(3, "snowball", this.owner);
          else {
            const l = Math.hypot(this.vel.x, this.vel.z) || 1;
            m.vel.x += this.vel.x / l * 3;
            m.vel.z += this.vel.z / l * 3;
            m.vel.y = 3;
            m.hurtTime = 0.2;
          }
          this.pop();
          return;
        }
      }
    }
    this.mesh.position.copy(this.pos);
    const b = this.lightAt();
    this.mesh.material.color.setRGB(b, b, b);
  }
  pop() {
    this.dead = true;
    this.game.particles.burst(this.pos.x, this.pos.y, this.pos.z, [240, 240, 250], 8, 1.2);
  }
}
BLD.WOODS = { oak: "橡木", birch: "白桦木", spruce: "云杉木", cherry: "樱花木", pale_oak: "苍白橡木", poplar: "杨木" };
BLD.STONES = {
  andesite: ["安山岩", "mcl_core_andesite"],
  polished_andesite: ["磨制安山岩", "mcl_core_andesite_smooth"],
  diorite: ["闪长岩", "mcl_core_diorite"],
  polished_diorite: ["磨制闪长岩", "mcl_core_diorite_smooth"],
  granite: ["花岗岩", "mcl_core_granite"],
  polished_granite: ["磨制花岗岩", "mcl_core_granite_smooth"]
};
BLD.COPPER = [
  ["copper_block", "exposed_copper", "weathered_copper", "oxidized_copper"],
  ["cut_copper", "exposed_cut_copper", "weathered_cut_copper", "oxidized_cut_copper"]
];
function bldBlocks() {
  const def = (n, zh, o) => {
    const d = defBlock(n, zh, o);
    if (ITEMS[n] && o.icon) ITEMS[n].icon = o.icon;
    if (ITEMS[n] && o.iconTint) ITEMS[n].iconTint = o.iconTint;
    return d;
  };
  BLD.def = def;
  const fenceIcon = [[1 / 16, 0, 6 / 16, 5 / 16, 1, 10 / 16], [11 / 16, 0, 6 / 16, 15 / 16, 1, 10 / 16], [0, 6 / 16, 7 / 16, 1, 9 / 16, 9 / 16], [0, 12 / 16, 7 / 16, 1, 15 / 16, 9 / 16]];
  for (const w in BLD.WOODS) {
    def(w + "_fence", BLD.WOODS[w] + "栅栏", {
      shape: "boxes",
      tex: w + "_planks",
      opaque: false,
      hard: 2,
      tool: "axe",
      fuel: 300,
      fence: true,
      tall: true,
      bldKind: "conn",
      boxes: (m, nb, id) => bldFenceBoxes(m, nb, id, false),
      collide: (m, nb, id) => bldFenceBoxes(m, nb, id, true),
      iconBoxes: fenceIcon
    });
  }
  const walls = { cobblestone: ["圆石墙", "cobblestone"], mossy_cobblestone: ["苔石墙", "mossy_cobblestone"], cobbled_deepslate: ["深板岩圆石墙", "cobbled_deepslate"], andesite: ["安山岩墙", "mcl_core_andesite"], diorite: ["闪长岩墙", "mcl_core_diorite"], granite: ["花岗岩墙", "mcl_core_granite"] };
  const wallIcon = [[4 / 16, 0, 4 / 16, 12 / 16, 1, 12 / 16], [0, 0, 5 / 16, 4 / 16, 13 / 16, 11 / 16], [12 / 16, 0, 5 / 16, 1, 13 / 16, 11 / 16]];
  for (const k in walls) {
    def(k + "_wall", walls[k][0], {
      shape: "boxes",
      tex: walls[k][1],
      opaque: false,
      hard: 2,
      tool: "pickaxe",
      tier: 1,
      blast: 6,
      wall: true,
      tall: true,
      bldKind: "conn",
      boxes: (m, nb, id) => bldWallBoxes(m, nb, id, false),
      collide: (m, nb, id) => bldWallBoxes(m, nb, id, true),
      iconBoxes: wallIcon
    });
  }
  def("glass_pane", "玻璃板", {
    shape: "boxes",
    tex: "glass",
    texNames: ["xpanes_top_glass_natural"],
    opaque: false,
    render: "cutout",
    hard: 0.3,
    drop: null,
    pane: true,
    sound: "glass",
    bldKind: "conn",
    boxes: (m, nb) => bldPaneBoxes(nb, "glass", "xpanes_top_glass_natural"),
    icon: "default_glass"
  });
  def("iron_bars", "铁栏杆", {
    shape: "boxes",
    tex: "xpanes_pane_iron",
    texNames: ["xpanes_top_iron"],
    opaque: false,
    render: "cutout",
    hard: 5,
    tool: "pickaxe",
    tier: 1,
    pane: true,
    sound: "metal",
    bldKind: "conn",
    boxes: (m, nb) => bldPaneBoxes(nb, "xpanes_pane_iron", "xpanes_top_iron")
  });
  for (const c of BLD.COLORS) {
    const g = "mcl_core_glass_" + BLD.glassCol(c), top = "xpanes_top_glass_" + BLD.glassCol(c), zh = BLD.ZH[c];
    def(c + "_stained_glass", zh + "染色玻璃", { tex: g, opaque: false, render: "blend", hard: 0.3, drop: null, sound: "glass" });
    def(c + "_stained_glass_pane", zh + "染色玻璃板", {
      shape: "boxes",
      tex: g,
      texNames: [top],
      opaque: false,
      render: "blend",
      hard: 0.3,
      drop: null,
      pane: true,
      sound: "glass",
      bldKind: "conn",
      boxes: (m, nb) => bldPaneBoxes(nb, g, top)
    });
  }
  for (const c of BLD.COLORS) {
    const zh = BLD.ZH[c], cb = BLD.cbCol(c);
    def(c + "_concrete", zh + "混凝土", { tex: "mcl_colorblocks_concrete_" + cb, hard: 1.8, tool: "pickaxe", tier: 1, blast: 6 });
    def(c + "_concrete_powder", zh + "混凝土粉末", { tex: "mcl_colorblocks_concrete_powder_" + cb, hard: 0.5, tool: "shovel", gravity: true, sound: "sand", bldKind: "powder", concrete: c + "_concrete" });
    def(c + "_terracotta", zh + "陶瓦", { tex: "hardened_clay_stained_" + cb, hard: 1.25, tool: "pickaxe", tier: 1, blast: 4 });
    def(c + "_carpet", zh + "地毯", {
      shape: "boxes",
      tex: c + "_wool",
      opaque: false,
      hard: 0.1,
      fuel: 67,
      sound: "wool",
      bldKind: "carpet",
      boxes: () => [[0, 0, 0, 1, 1 / 16, 1]],
      iconBoxes: [[0, 0, 0, 1, 1 / 16, 1]]
    });
  }
  def("ladder", "梯子", {
    shape: "boxes",
    tex: "default_ladder",
    solid: false,
    opaque: false,
    render: "cutout",
    climbable: true,
    hard: 0.4,
    tool: "axe",
    fuel: 300,
    bldKind: "wallAttach",
    boxes: (m) => [BLD_WALL_BOX[m & 3]],
    icon: "default_ladder"
  });
  def("vine", "藤蔓", {
    shape: "boxes",
    tex: "mcl_core_vine",
    solid: false,
    opaque: false,
    render: "cutout",
    climbable: true,
    replaceable: true,
    hard: 0.2,
    tool: "shears",
    tint: "foliage",
    drop: null,
    bldKind: "wallAttach",
    bldTick: "vine",
    boxes: (m) => [BLD_WALL_BOX[m & 3]],
    icon: "mcl_core_vine",
    iconTint: [0.42, 0.66, 0.2]
  });
  def("snow", "雪", {
    shape: "boxes",
    tex: "snow",
    opaque: false,
    hard: 0.1,
    tool: "shovel",
    tier: 1,
    sound: "snow",
    bldKind: "snow",
    boxes: (m) => [[0, 0, 0, 1, ((m & 7) + 1) / 8, 1]],
    collide: (m) => m & 7 ? [[0, 0, 0, 1, (m & 7) / 8, 1]] : null,
    drop: (m) => ["snowball", (m & 7) + 1],
    iconBoxes: [[0, 0, 0, 1, 2 / 16, 1]]
  });
  BLOCKS[B.snow_block].drop = () => ["snowball", 4];
  BLOCKS[B.snow_block].tier = 1;
  const lanternExt = (uv) => ({ tex: (f) => TEX.mcl_lanterns_lantern, uv: (f) => uv[f] });
  const side = [0, 2, 6, 9], topUv = [0, 9, 6, 15], hside = [1, 0, 5, 2], htop = [1, 10, 5, 14];
  const bodyUv = [side, side, topUv, topUv, side, side], headUv = [hside, hside, htop, htop, hside, hside];
  const chainExt = { tex: (f) => f === 2 || f === 3 ? -1 : TEX.bld_chain, uv: (f) => f < 2 ? [5, 0, 8, 16] : [8, 0, 11, 16] };
  def("lantern", "灯笼", {
    shape: "boxes",
    tex: "mcl_lanterns_lantern",
    texNames: ["bld_chain"],
    opaque: false,
    render: "cutout",
    hard: 3.5,
    tool: "pickaxe",
    emit: 15,
    sound: "metal",
    bldKind: "lantern",
    boxes: (m) => m & 1 ? [[5 / 16, 1 / 16, 5 / 16, 11 / 16, 8 / 16, 11 / 16, lanternExt(bodyUv)], [6 / 16, 8 / 16, 6 / 16, 10 / 16, 10 / 16, 10 / 16, lanternExt(headUv)], [6.5 / 16, 10 / 16, 6.5 / 16, 9.5 / 16, 1, 9.5 / 16, chainExt]] : [[5 / 16, 0, 5 / 16, 11 / 16, 7 / 16, 11 / 16, lanternExt(bodyUv)], [6 / 16, 7 / 16, 6 / 16, 10 / 16, 9 / 16, 10 / 16, lanternExt(headUv)]],
    icon: "mcl_lanterns_lantern_inv"
  });
  def("chain", "锁链", {
    shape: "boxes",
    tex: "bld_chain",
    opaque: false,
    render: "cutout",
    hard: 5,
    tool: "pickaxe",
    tier: 1,
    sound: "metal",
    boxes: () => [[6.5 / 16, 0, 6.5 / 16, 9.5 / 16, 1, 9.5 / 16, chainExt]],
    icon: "mcl_lanterns_chain_inv"
  });
  def("sponge", "海绵", { tex: "mcl_sponges_sponge", hard: 0.6, tool: "hoe", sound: "grass", bldKind: "sponge" });
  def("wet_sponge", "湿海绵", { tex: "mcl_sponges_sponge_wet", hard: 0.6, tool: "hoe", sound: "grass" });
  def("prismarine", "海晶石", { tex: "mcl_ocean_prismarine_anim", hard: 1.5, tool: "pickaxe", tier: 1, blast: 6 });
  def("prismarine_bricks", "海晶石砖", { tex: "mcl_ocean_prismarine_bricks", hard: 1.5, tool: "pickaxe", tier: 1, blast: 6 });
  def("dark_prismarine", "暗海晶石", { tex: "mcl_ocean_prismarine_dark", hard: 1.5, tool: "pickaxe", tier: 1, blast: 6 });
  def("sea_lantern", "海晶灯", { tex: "mcl_ocean_sea_lantern", hard: 0.3, emit: 15, sound: "glass", drop: () => ["prismarine_crystals", 2 + Math.floor(Math.random() * 2)] });
  for (const k in BLD.STONES) def(k, BLD.STONES[k][0], { tex: BLD.STONES[k][1], hard: 1.5, tool: "pickaxe", tier: 1, blast: 6 });
  def("tuff", "凝灰岩", { tex: "mcl_deepslate_tuff", hard: 1.5, tool: "pickaxe", tier: 1, blast: 6 });
  def("calcite", "方解石", { tex: "mcl_amethyst_calcite_block", hard: 0.75, tool: "pickaxe", tier: 1 });
  for (const k in BLD.STONES) {
    const [zh, t] = BLD.STONES[k];
    def(k + "_slab", zh + "台阶", { tex: t, shape: "slab", hard: 2, tool: "pickaxe", tier: 1 });
    def(k + "_stairs", zh + "楼梯", { tex: t, shape: "stairs", hard: 2, tool: "pickaxe", tier: 1 });
  }
  def("amethyst_block", "紫水晶块", { tex: "mcl_amethyst_amethyst_block", hard: 1.5, tool: "pickaxe", sound: "glass" });
  def("budding_amethyst", "紫水晶母岩", { tex: "mcl_amethyst_budding_amethyst", hard: 1.5, tool: "pickaxe", drop: null, noSilk: true, sound: "glass", bldTick: "budding" });
  const buds = [["small_amethyst_bud", "小型紫水晶芽", "mcl_amethyst_amethyst_bud_small", 1], ["medium_amethyst_bud", "中型紫水晶芽", "mcl_amethyst_amethyst_bud_medium", 2], ["large_amethyst_bud", "大型紫水晶芽", "mcl_amethyst_amethyst_bud_large", 4], ["amethyst_cluster", "紫水晶簇", "mcl_amethyst_amethyst_cluster", 5]];
  for (const [n, zh, t, e] of buds) {
    def(n, zh, { shape: "cross", tex: t, hard: 1.5, tool: "pickaxe", emit: e, sound: "glass", drop: n === "amethyst_cluster" ? () => ["amethyst_shard", 4] : null, bldKind: "bud" });
  }
  def("tinted_glass", "遮光玻璃", { tex: "mcl_amethyst_tinted_glass", opaque: false, render: "blend", atten: 15, hard: 0.3, sound: "glass" });
  const cuZh = ["", "斑驳的", "锈蚀的", "氧化的"];
  const cuTex = [["mcl_copper_block", "mcl_copper_exposed", "mcl_copper_weathered", "mcl_copper_oxidized"], ["mcl_copper_block_cut", "mcl_copper_exposed_cut", "mcl_copper_weathered_cut", "mcl_copper_oxidized_cut"]];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
    const n = BLD.COPPER[r][i];
    if (B[n] === void 0) def(n, cuZh[i] + (r ? "切制铜块" : "铜块"), { tex: cuTex[r][i], hard: 3, tool: "pickaxe", tier: 2, blast: 6, sound: "metal" });
  }
  for (const row of BLD.COPPER) row.forEach((n, i) => {
    BLOCKS[B[n]].bldTick = "copper";
    BLOCKS[B[n]].cuStage = i;
    BLOCKS[B[n]].cuRow = row;
  });
}
function bldItems() {
  const I = (n, zh, o) => ITEMS[n] ? ITEMS[n] : defItem(n, zh, o);
  for (const c of BLD.COLORS) I(c + "_dye", BLD.ZH[c] + "染料", { icon: "mcl_dye_" + BLD.DYE_TEX[c] });
  I("ink_sac", "墨囊", { icon: "mcl_mobitems_ink_sac" });
  I("cocoa_beans", "可可豆", { icon: "mcl_cocoa_beans" });
  I("snowball", "雪球", { stack: 16, icon: "mcl_throwing_snowball" });
  I("iron_nugget", "铁粒", { icon: "mcl_core_iron_nugget" });
  I("amethyst_shard", "紫水晶碎片", { icon: "mcl_amethyst_amethyst_shard" });
  I("prismarine_shard", "海晶碎片", { icon: "mcl_ocean_prismarine_shard" });
  I("prismarine_crystals", "海晶砂粒", { icon: "mcl_ocean_prismarine_crystals" });
  for (const c of BLD.COLORS) ITEMS[c + "_stained_glass_pane"].icon = "mcl_core_glass_" + BLD.glassCol(c);
  ITEMS.iron_bars.icon = "xpanes_pane_iron";
  if (MOB_DEFS.sheep && !MOB_DEFS.sheep._bldWrap) {
    const orig = MOB_DEFS.sheep.drops;
    MOB_DEFS.sheep.drops = (m) => orig(m).map((d) => d && d[0] === "white_wool" && m.woolColor && ITEMS[m.woolColor + "_wool"] ? [m.woolColor + "_wool", d[1]] : d);
    MOB_DEFS.sheep._bldWrap = true;
  }
}
function bldRecipes() {
  if (!tagMatch._bld) {
    const orig = tagMatch;
    tagMatch = function(tag, name) {
      if (tag === "#carpet") return !!name && name.endsWith("_carpet");
      return orig(tag, name);
    };
    tagMatch._bld = true;
  }
  for (const w in BLD.WOODS) shaped(["PSP", "PSP"], { P: w + "_planks", S: "stick" }, w + "_fence", 3);
  const wallSrc = { cobblestone: "cobblestone", mossy_cobblestone: "mossy_cobblestone", cobbled_deepslate: "cobbled_deepslate", andesite: "andesite", diorite: "diorite", granite: "granite" };
  for (const k in wallSrc) shaped(["XXX", "XXX"], { X: wallSrc[k] }, k + "_wall", 6);
  shaped(["GGG", "GGG"], { G: "glass" }, "glass_pane", 16);
  shaped(["III", "III"], { I: "iron_ingot" }, "iron_bars", 16);
  const flower2 = { poppy: "red", dandelion: "yellow", cornflower: "blue", allium: "magenta", orange_tulip: "orange", oxeye_daisy: "light_gray", bone_meal: "white", lapis_lazuli: "blue", ink_sac: "black", cocoa_beans: "brown" };
  for (const k in flower2) shapeless([k], flower2[k] + "_dye", 1);
  if (ITEMS.beetroot) shapeless(["beetroot"], "red_dye", 1);
  const D = (c) => c + "_dye";
  shapeless([D("red"), D("yellow")], D("orange"), 2);
  shapeless([D("purple"), D("pink")], D("magenta"), 2);
  shapeless([D("blue"), D("red"), D("pink")], D("magenta"), 3);
  shapeless([D("blue"), D("red"), D("red"), D("white")], D("magenta"), 4);
  shapeless([D("blue"), D("white")], D("light_blue"), 2);
  shapeless([D("green"), D("white")], D("lime"), 2);
  shapeless([D("red"), D("white")], D("pink"), 2);
  shapeless([D("black"), D("white")], D("gray"), 2);
  shapeless([D("gray"), D("white")], D("light_gray"), 2);
  shapeless([D("black"), D("white"), D("white")], D("light_gray"), 3);
  shapeless([D("blue"), D("green")], D("cyan"), 2);
  shapeless([D("blue"), D("red")], D("purple"), 2);
  SMELT.cactus = "green_dye";
  for (const c of BLD.COLORS) {
    const d = D(c);
    shapeless([d, "#wool"], c + "_wool", 1);
    shaped(["GGG", "GDG", "GGG"], { G: "glass", D: d }, c + "_stained_glass", 8);
    shaped(["GGG", "GGG"], { G: c + "_stained_glass" }, c + "_stained_glass_pane", 16);
    shaped(["PPP", "PDP", "PPP"], { P: "glass_pane", D: d }, c + "_stained_glass_pane", 8);
    shapeless([d, "sand", "sand", "sand", "sand", "gravel", "gravel", "gravel", "gravel"], c + "_concrete_powder", 8);
    shaped(["TTT", "TDT", "TTT"], { T: "terracotta", D: d }, c + "_terracotta", 8);
    shaped(["WW"], { W: c + "_wool" }, c + "_carpet", 3);
    shaped(["CCC", "CDC", "CCC"], { C: "#carpet", D: d }, c + "_carpet", 8);
  }
  shaped(["S S", "SSS", "S S"], { S: "stick" }, "ladder", 3);
  shapeless(["iron_ingot"], "iron_nugget", 9);
  shaped(["NNN", "NNN", "NNN"], { N: "iron_nugget" }, "iron_ingot", 1);
  shaped(["NNN", "NTN", "NNN"], { N: "iron_nugget", T: "torch" }, "lantern", 1);
  shaped(["N", "I", "N"], { N: "iron_nugget", I: "iron_ingot" }, "chain", 1);
  shaped(["SS", "SS"], { S: "snowball" }, "snow_block", 1);
  shaped(["BBB"], { B: "snow_block" }, "snow", 6);
  SMELT.wet_sponge = "sponge";
  shaped(["SS", "SS"], { S: "prismarine_shard" }, "prismarine", 1);
  shaped(["SSS", "SSS", "SSS"], { S: "prismarine_shard" }, "prismarine_bricks", 1);
  shaped(["SSS", "SDS", "SSS"], { S: "prismarine_shard", D: "black_dye" }, "dark_prismarine", 1);
  shaped(["SCS", "CCC", "SCS"], { S: "prismarine_shard", C: "prismarine_crystals" }, "sea_lantern", 1);
  shapeless(["diorite", "cobblestone"], "andesite", 2);
  if (ITEMS.quartz) {
    shaped(["CQ", "QC"], { C: "cobblestone", Q: "quartz" }, "diorite", 2);
    shapeless(["diorite", "quartz"], "granite", 1);
  }
  for (const k of ["andesite", "diorite", "granite"]) shaped(["XX", "XX"], { X: k }, "polished_" + k, 4);
  for (const k in BLD.STONES) {
    shaped(["XXX"], { X: k }, k + "_slab", 6);
    shaped(["X  ", "XX ", "XXX"], { X: k }, k + "_stairs", 4);
  }
  shaped(["SS", "SS"], { S: "amethyst_shard" }, "amethyst_block", 1);
  shaped([" S ", "SGS", " S "], { S: "amethyst_shard", G: "glass" }, "tinted_glass", 2);
  for (const row of BLD.COPPER) for (let i = 1; i < 4; i++) if (row === BLD.COPPER[0]) shaped(["XX", "XX"], { X: row[i] }, BLD.COPPER[1][i], 4);
  shaped(["XX", "XX"], { X: "copper_block" }, "cut_copper", 4);
}
function bldTextures() {
  defTex("bld_chain", (p) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) p.set(x, y, [0, 0, 0], 0);
    const dark = [44, 48, 58], light = [86, 92, 106];
    for (let y = 0; y < 16; y++) {
      const ring = Math.floor(y / 4) % 2;
      for (const ox of [5, 8]) {
        const alt = ox === 5 ? ring : 1 - ring;
        if (alt) {
          p.set(ox, y, dark);
          p.set(ox + 2, y, dark);
          if (y % 4 === 0 || y % 4 === 3) p.set(ox + 1, y, light);
        } else p.set(ox + 1, y, y % 2 ? dark : light);
      }
    }
  });
}
function bldWallAttachOk(w, x, y, z, id) {
  const m = w.getMeta(x, y, z) & 3, [dx, dz] = BLD.H4[m];
  if (BLD.isSolid(w.getBlock(x + dx, y, z + dz)) && BLOCKS[w.getBlock(x + dx, y, z + dz)].shape !== "boxes") return true;
  if (id === B.vine) {
    const a = w.getBlock(x, y + 1, z);
    return a === B.vine && (w.getMeta(x, y + 1, z) & 3) === m;
  }
  return false;
}
function bldSpongeAbsorb(w, x, y, z) {
  const q = [[x, y, z, 0]], seen = /* @__PURE__ */ new Set([x + "," + y + "," + z]);
  let n = 0;
  for (let i = 0; i < q.length && n < 65; i++) {
    const [cx, cy, cz, d] = q[i];
    for (const [dx, dy, dz] of DIRS) {
      const nx = cx + dx, ny = cy + dy, nz = cz + dz, k = nx + "," + ny + "," + nz;
      if (seen.has(k)) continue;
      seen.add(k);
      if (w.getBlock(nx, ny, nz) !== B.water) continue;
      w.setBlock(nx, ny, nz, 0, 0, { noUpdate: true });
      n++;
      if (d < 6) q.push([nx, ny, nz, d + 1]);
      if (n >= 65) break;
    }
  }
  if (!n) return false;
  w.setBlock(x, y, z, B.wet_sponge);
  for (const k of seen) {
    const [a, b, c] = k.split(",").map(Number);
    if (w.getBlock(a, b, c) === B.water) w.schedule(a, b, c, 5);
  }
  if (w.hooks.sound) w.hooks.sound("bucket", x, y, z);
  return true;
}
function bldBlockUpdate(w, x, y, z, id) {
  const d = BLOCKS[id];
  switch (d.bldKind) {
    case "powder":
      for (const [dx, dy, dz] of DIRS) {
        if (dy === -1) continue;
        if (w.getBlock(x + dx, y + dy, z + dz) === B.water) {
          w.setBlock(x, y, z, B[d.concrete]);
          return true;
        }
      }
      return false;
    case "carpet":
      if (!w.getBlock(x, y - 1, z)) {
        w.breakBlock(x, y, z, true);
      }
      return true;
    case "wallAttach":
      if (!bldWallAttachOk(w, x, y, z, id)) w.breakBlock(x, y, z, id === B.ladder);
      return true;
    case "snow": {
      const bl = w.getBlock(x, y - 1, z), bd = BLOCKS[bl];
      if (!(bd.solid && (bd.shape === "cube" || bl === B.snow && (w.getMeta(x, y - 1, z) & 7) === 7)) || bl === B.ice || bl === B.packed_ice) w.setBlock(x, y, z, 0);
      return true;
    }
    case "lantern": {
      const hang = w.getMeta(x, y, z) & 1;
      const s = hang ? w.getBlock(x, y + 1, z) : w.getBlock(x, y - 1, z), sd = BLOCKS[s];
      if (!(sd.solid || sd.fence || sd.wall || s === B.chain)) w.breakBlock(x, y, z, true);
      return true;
    }
    case "sponge":
      for (const [dx, dy, dz] of DIRS) if (w.getBlock(x + dx, y + dy, z + dz) === B.water) {
        bldSpongeAbsorb(w, x, y, z);
        break;
      }
      return true;
    case "bud":
      if (!BLD.isSolid(w.getBlock(x, y - 1, z))) w.breakBlock(x, y, z, false);
      return true;
  }
  return false;
}
function bldRandomTick(w, x, y, z, id) {
  const d = BLOCKS[id];
  if (!d.bldTick) return false;
  if (d.bldTick === "copper") {
    if (d.cuStage < 3 && Math.random() < 0.03) w.setBlock(x, y, z, B[d.cuRow[d.cuStage + 1]]);
    return true;
  }
  if (d.bldTick === "vine") {
    if (Math.random() < 0.15 && y > 1 && w.getBlock(x, y - 1, z) === 0) {
      let n = 0;
      while (n < 8 && w.getBlock(x, y + n + 1, z) === B.vine) n++;
      if (n < 6) w.setBlock(x, y - 1, z, B.vine, w.getMeta(x, y, z) & 3);
    }
    return true;
  }
  if (d.bldTick === "budding") {
    if (Math.random() < 0.2) {
      const a = w.getBlock(x, y + 1, z);
      const stages = [B.small_amethyst_bud, B.medium_amethyst_bud, B.large_amethyst_bud, B.amethyst_cluster];
      if (a === 0 || a === B.water) w.setBlock(x, y + 1, z, stages[0]);
      else {
        const i = stages.indexOf(a);
        if (i >= 0 && i < 3) w.setBlock(x, y + 1, z, stages[i + 1]);
      }
    }
    return true;
  }
  return false;
}
function bldUseBlock(game2, player, b, held) {
  const w = game2.world, d = BLOCKS[b.id];
  if (held && ITEMS[held.id] && ITEMS[held.id].tool && ITEMS[held.id].tool.type === "axe" && d.bldTick === "copper" && d.cuStage > 0) {
    w.setBlock(b.x, b.y, b.z, B[d.cuRow[d.cuStage - 1]]);
    game2.particles.burst(b.x + 0.5, b.y + 0.5, b.z + 0.5, [120, 210, 190], 14, 1.5);
    game2.audio.digSound(b.id, 1);
    player.damageHeld(1);
    player.swing = 1;
    return true;
  }
  return false;
}
function bldUseItem(game2, player, b, held) {
  if (!held) return false;
  const w = game2.world, id = held.id;
  if (id === "snowball") {
    if (b && !player.sneaking && BLOCKS[b.id].interact) return false;
    game2.entities.push(new BldSnowball(game2, player));
    game2.audio.play("bow", player.pos);
    player.consume();
    return true;
  }
  if (!b) return false;
  if (id === "ladder" || id === "vine") {
    const [x, y, z] = BLD.placePos(b);
    if (!BLD.canReplace(w, x, y, z)) return true;
    let m = BLD.wallMetaFromNormal(b.n);
    if (m < 0) m = BLD.wallMetaFromYaw(BLD.yawDir(player));
    const bid = B[id];
    w.setBlock(x, y, z, bid, m, { noUpdate: true });
    if (!bldWallAttachOk(w, x, y, z, bid)) {
      w.setBlock(x, y, z, 0, 0, { noUpdate: true });
      return true;
    }
    w.setBlock(x, y, z, bid, m);
    game2.audio.placeSound(bid);
    player.consume();
    return true;
  }
  if (id === "snow" && b.id === B.snow) {
    const m = w.getMeta(b.x, b.y, b.z) & 7;
    if (m < 7) {
      w.setMeta(b.x, b.y, b.z, m + 1);
      game2.audio.placeSound(B.snow);
      player.consume();
    }
    return true;
  }
  if (id === "lantern") {
    const [x, y, z] = BLD.placePos(b);
    if (!BLD.canReplace(w, x, y, z)) return true;
    const below = BLOCKS[w.getBlock(x, y - 1, z)], above = BLOCKS[w.getBlock(x, y + 1, z)];
    const okBelow = below.solid || below.fence || below.wall, okAbove = above.solid || above.id === B.chain;
    let hang = b.n[1] === -1 ? 1 : 0;
    if (hang && !okAbove) hang = 0;
    if (!hang && !okBelow) {
      if (okAbove) hang = 1;
      else return true;
    }
    return BLD.place(game2, player, x, y, z, B.lantern, hang);
  }
  if (BLOCKS[B[id]] && BLOCKS[B[id]].bldKind === "bud") {
    const [x, y, z] = BLD.placePos(b);
    if (!BLD.canReplace(w, x, y, z) || !BLD.isSolid(w.getBlock(x, y - 1, z))) return true;
    return BLD.place(game2, player, x, y, z, B[id], 0);
  }
  if (BLOCKS[B[id]] && BLOCKS[B[id]].bldKind === "carpet") {
    const [x, y, z] = BLD.placePos(b);
    if (!BLD.canReplace(w, x, y, z) || !w.getBlock(x, y - 1, z)) return true;
    return BLD.place(game2, player, x, y, z, B[id], 0);
  }
  return false;
}
function bldUseMob(game2, player, mob, held) {
  if (mob.type !== "sheep" || !held) return false;
  if (held.id.endsWith("_dye") && BLD.COLORS.includes(held.id.slice(0, -4))) {
    const c = held.id.slice(0, -4);
    if (mob.sheared || (mob.woolColor || "white") === c) return true;
    mob.woolColor = c;
    if (mob.setWoolColor) mob.setWoolColor(c);
    player.consume();
    game2.particles.burst(mob.pos.x, mob.pos.y + mob.h, mob.pos.z, [255, 255, 255], 6, 1);
    return true;
  }
  if (held.id === "shears" && !mob.sheared && !mob.small) {
    mob.setSheared(true);
    game2.dropItem(mob.pos.x, mob.pos.y + 1, mob.pos.z, (mob.woolColor || "white") + "_wool", 1 + rnd(2));
    game2.audio.play("shear");
    player.damageHeld(1);
    return true;
  }
  return false;
}
function bldDrops(game2, player, id, meta, drops) {
  const h = player.held();
  if (id === B.vine && h && h.id === "shears") return [["vine", 1]];
  if (id === B.amethyst_cluster) {
    const t = h && ITEMS[h.id] && ITEMS[h.id].tool;
    if (!t || t.type !== "pickaxe") return [["amethyst_shard", 2]];
  }
  return drops;
}
function bldBlob(ch, r, cx, cy, cz, rx, ry, rz, id, from) {
  let n = 0;
  for (let y = Math.max(1, Math.floor(cy - ry)); y <= Math.min(CH - 2, Math.ceil(cy + ry)); y++)
    for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(15, Math.ceil(cx + rx)); x++)
      for (let z = Math.max(0, Math.floor(cz - rz)); z <= Math.min(15, Math.ceil(cz + rz)); z++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2;
        if (d > 1 - r() * 0.15) continue;
        const i = idx3(x, y, z);
        if (from.includes(ch.blocks[i])) {
          ch.blocks[i] = id;
          n++;
        }
      }
  return n;
}
function bldGeode(w, ch, r) {
  const cx = 5 + Math.floor(r() * 6), cz = 5 + Math.floor(r() * 6), cy = 12 + Math.floor(r() * 26);
  const b = ch.blocks, R = 4.6;
  for (let y = cy - 5; y <= cy + 5; y++) for (let x = cx - 5; x <= cx + 5; x++) for (let z = cz - 5; z <= cz + 5; z++) {
    if (x < 0 || x > 15 || z < 0 || z > 15 || y < 2) continue;
    const d = Math.hypot(x - cx, (y - cy) * 1.1, z - cz) + r() * 0.3;
    if (d > R) continue;
    const i = idx3(x, y, z);
    if (b[i] === B.bedrock || b[i] === B.water || b[i] === B.lava) continue;
    if (d > R - 1) {
      if (b[i]) b[i] = B.calcite;
    } else if (d > R - 2) b[i] = r() < 0.12 ? B.budding_amethyst : B.amethyst_block;
    else b[i] = 0;
  }
  for (let y = cy - 4; y <= cy + 4; y++) for (let x = cx - 4; x <= cx + 4; x++) for (let z = cz - 4; z <= cz + 4; z++) {
    if (x < 0 || x > 15 || z < 0 || z > 15 || y < 3) continue;
    const i = idx3(x, y, z);
    if (b[i] !== 0 || b[idx3(x, y - 1, z)] !== B.budding_amethyst) continue;
    const k = r();
    b[i] = k < 0.35 ? B.amethyst_cluster : k < 0.6 ? B.large_amethyst_bud : k < 0.8 ? B.medium_amethyst_bud : B.small_amethyst_bud;
  }
}
function bldGenChunk(w, ch, cols) {
  const r = mulberry32(hash3(w.seed, ch.cx, 7717, ch.cz)), stone = [B.stone];
  for (const id of [B.andesite, B.diorite, B.granite]) {
    for (let k = 0; k < 2; k++) {
      const cx = r() * 16, cz = r() * 16, cy = 8 + r() * 64, s = 2 + r() * 1.8;
      bldBlob(ch, r, cx, cy, cz, s * (0.9 + r() * 0.4), s * (0.7 + r() * 0.3), s * (0.9 + r() * 0.4), id, stone);
    }
  }
  for (let k = 0; k < 2; k++) bldBlob(ch, r, r() * 16, 2 + r() * 16, r() * 16, 2.5, 2, 2.5, B.tuff, [B.deepslate, B.stone]);
  if (r() < 1 / 32) bldGeode(w, ch, r);
  const bio = ch.biome[8 * 16 + 8];
  if (bio === "forest" || bio === "dappled_forest" || bio === "birch_forest") {
    const b = ch.blocks;
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) for (let y = 64; y < 112; y++) {
      if (b[idx3(x, y, z)] !== B.oak_log) continue;
      for (let m = 0; m < 4; m++) {
        const [dx, dz] = BLD.H4[m], nx = x - dx, nz = z - dz;
        if (nx < 0 || nx > 15 || nz < 0 || nz > 15 || r() > 0.09) continue;
        const len = 1 + Math.floor(r() * 4);
        for (let k = 0; k < len; k++) {
          const i = idx3(nx, y - k, nz);
          if (b[i] !== 0) break;
          b[i] = B.vine;
          ch.meta[i] = m;
        }
      }
    }
  }
}
function bldSnowTick(game2) {
  const w = game2.world;
  if (w.dim !== "overworld" || !game2.isRaining() || w.tick % 10) return;
  const p = game2.player;
  for (let k = 0; k < 6; k++) {
    const x = Math.floor(p.pos.x + (Math.random() - 0.5) * 64), z = Math.floor(p.pos.z + (Math.random() - 0.5) * 64);
    if (!w.isLoaded(x, z)) continue;
    const bio = BIOMES[w.biomeAt(x, z)];
    if (!bio || !bio.snowy) continue;
    let y = CH - 2;
    while (y > 1 && w.getBlock(x, y, z) === 0) y--;
    const id = w.getBlock(x, y, z);
    if (id === B.snow || !BLD.solidCube(id) || BLOCKS[id].render !== "opaque" || id === B.ice || id === B.packed_ice) continue;
    if (w.skyLight(x, y + 1, z) < 15) continue;
    w.setBlock(x, y + 1, z, B.snow, 0);
  }
}
FEATURES.push({
  name: "building",
  blocks: bldBlocks,
  items: bldItems,
  recipes: bldRecipes,
  textures: bldTextures,
  genChunk: bldGenChunk,
  blockUpdate: bldBlockUpdate,
  randomTick: bldRandomTick,
  useBlock: bldUseBlock,
  useItem: bldUseItem,
  useMob: bldUseMob,
  drops: bldDrops,
  tick: bldSnowTick
});
;
"use strict";
const BLD_CROPS = {
  // 种植物品 -> [方块, 可种在哪些方块上]
  carrot: ["carrots", "farmland"],
  potato: ["potatoes", "farmland"],
  beetroot_seeds: ["beetroots", "farmland"],
  pumpkin_seeds: ["pumpkin_stem", "farmland"],
  melon_seeds: ["melon_stem", "farmland"],
  sweet_berries: ["sweet_berry_bush", "soil"]
};
const BLD_SOIL = () => [B.grass_block, B.dirt, B.farmland, B.moss_block, B.snowy_grass, B.podzol, B.coarse_dirt].filter((v) => v !== void 0);
function bldCanPlant(item, b, w) {
  const c = BLD_CROPS[item];
  if (!c || !b || b.n[1] !== 1) return false;
  const ok = c[1] === "farmland" ? b.id === B.farmland : BLD_SOIL().includes(b.id);
  return ok && BLD.canReplace(w, b.x, b.y + 1, b.z) && !isLiquid(w.getBlock(b.x, b.y + 1, b.z));
}
function bldFarmBlocks() {
  const cross = (n, zh, o) => defBlock(n, zh, Object.assign({ shape: "cross", hard: 0, plant: true, noItem: true }, o));
  const crop = (n, zh, names, drop) => cross(n, zh, { tex: names[0], texNames: names, crop: true, texFn: (f, m) => TEX[names[Math.min(names.length - 1, m >> 1)]], drop });
  crop(
    "carrots",
    "胡萝卜",
    ["farming_carrot_1", "farming_carrot_2", "farming_carrot_3", "farming_carrot_4"],
    (m) => m >= 7 ? ["carrot", 2 + Math.floor(Math.random() * 4)] : ["carrot", 1]
  );
  crop(
    "potatoes",
    "马铃薯",
    ["mcl_farming_potatoes_stage_0", "mcl_farming_potatoes_stage_1", "mcl_farming_potatoes_stage_2", "mcl_farming_potatoes_stage_3"],
    (m) => m >= 7 ? [["potato", 2 + Math.floor(Math.random() * 4)], Math.random() < 0.02 ? ["poisonous_potato", 1] : null] : ["potato", 1]
  );
  crop(
    "beetroots",
    "甜菜根",
    ["mcl_farming_beetroot_0", "mcl_farming_beetroot_1", "mcl_farming_beetroot_2", "mcl_farming_beetroot_3"],
    (m) => m >= 7 ? [["beetroot", 1], ["beetroot_seeds", 1 + Math.floor(Math.random() * 3)]] : ["beetroot_seeds", 1]
  );
  const stems = [];
  for (let i = 0; i < 8; i++) stems.push("bld_stem_" + i);
  for (const [n, zh, fruit, seed] of [["pumpkin_stem", "南瓜茎", "pumpkin", "pumpkin_seeds"], ["melon_stem", "西瓜茎", "melon", "melon_seeds"]]) {
    cross(n, zh, { tex: stems[0], texNames: stems, crop: true, texFn: (f, m) => TEX[stems[m & 7]], drop: () => Math.random() < 0.5 ? [seed, 1] : null, bldTick: "stem", fruit });
  }
  cross("sweet_berry_bush", "甜浆果丛", {
    tex: "mcl_farming_sweet_berry_bush_0",
    texNames: ["mcl_farming_sweet_berry_bush_1", "mcl_farming_sweet_berry_bush_2", "mcl_farming_sweet_berry_bush_3"],
    texFn: (f, m) => TEX["mcl_farming_sweet_berry_bush_" + Math.min(3, m)],
    bldTick: "bush",
    bldKind: "bush",
    drop: (m) => m >= 2 ? ["sweet_berries", m === 3 ? 2 + rnd(1) : 1 + rnd(1)] : null
  });
  defBlock("cake", "蛋糕", {
    shape: "boxes",
    tex: "cake_side",
    texNames: ["cake_top", "cake_bottom", "cake_inner"],
    opaque: false,
    hard: 0.5,
    drop: null,
    sound: "wool",
    bldKind: "cake",
    boxes: (m) => [[(1 + 2 * Math.min(6, m)) / 16, 0, 1 / 16, 15 / 16, 0.5, 15 / 16, {
      tex: (f) => f === 2 ? TEX.cake_top : f === 3 ? TEX.cake_bottom : f === 1 && m > 0 ? TEX.cake_inner : TEX.cake_side
    }]]
  });
  ITEMS.cake.stack = 1;
  ITEMS.cake.icon = "cake";
}
function bldFarmItems() {
  const I = (n, zh, o) => ITEMS[n] ? ITEMS[n] : defItem(n, zh, o);
  const plant2 = (item) => (pl, b) => bldCanPlant(item, b, pl.world);
  I("carrot", "胡萝卜", { food: [3, 3.6], icon: "farming_carrot", canUse: plant2("carrot") });
  I("potato", "马铃薯", { food: [1, 0.6], icon: "farming_potato", canUse: plant2("potato") });
  I("baked_potato", "烤马铃薯", { food: [5, 6], icon: "farming_potato_baked" });
  I("poisonous_potato", "毒马铃薯", { food: [2, 1.2], icon: "farming_potato_poison", onEat: (pl) => {
    if (Math.random() < 0.6) applyEffect(pl, "poison", 5, 0);
    return null;
  } });
  I("beetroot", "甜菜根", { food: [1, 1.2], icon: "mcl_farming_beetroot" });
  I("beetroot_seeds", "甜菜种子", { icon: "mcl_farming_beetroot_seeds" });
  I("beetroot_soup", "甜菜汤", { food: [6, 7.2], stack: 1, icon: "mcl_farming_beetroot_soup", onEat: () => "bowl" });
  I("pumpkin_seeds", "南瓜种子", { icon: "mcl_farming_pumpkin_seeds" });
  I("melon_seeds", "西瓜种子", { icon: "mcl_farming_melon_seeds" });
  I("sweet_berries", "甜浆果", { food: [2, 0.4], icon: "mcl_farming_sweet_berry", canUse: plant2("sweet_berries") });
  I("cookie", "曲奇", { food: [2, 0.4], icon: "farming_cookie" });
  I("pumpkin_pie", "南瓜派", { food: [8, 4.8], icon: "mcl_farming_pumpkin_pie" });
  I("bowl", "碗", { icon: "mcl_core_bowl", fuel: 100 });
  I("sugar", "糖", { icon: "mcl_core_sugar" });
  const stew = ITEMS.mushroom_stew;
  if (stew && !stew._bldBowl) {
    const o = stew.onEat;
    stew.onEat = (p, s, g) => o && o(p, s, g) || "bowl";
    stew._bldBowl = true;
  }
  I("fishing_rod", "钓鱼竿", { durability: 64, icon: "mcl_fishing_fishing_rod" });
  I("cod", "生鳕鱼", { food: [2, 0.4], icon: "mcl_fishing_fish_raw" });
  I("cooked_cod", "熟鳕鱼", { food: [5, 6], icon: "mcl_fishing_fish_cooked" });
  I("salmon", "生鲑鱼", { food: [2, 0.4], icon: "mcl_fishing_salmon_raw" });
  I("cooked_salmon", "熟鲑鱼", { food: [6, 9.6], icon: "mcl_fishing_salmon_cooked" });
  I("tropical_fish", "热带鱼", { food: [1, 0.2], icon: "mcl_fishing_clownfish_raw" });
  I("pufferfish", "河豚", {
    food: [1, 0.2],
    icon: "mcl_fishing_pufferfish_raw",
    onEat: (pl) => {
      applyEffect(pl, "poison", 60, 1);
      applyEffect(pl, "hunger", 15, 2);
      applyEffect(pl, "nausea", 15, 0);
      return null;
    }
  });
  if (MOB_DEFS.zombie && !MOB_DEFS.zombie._bldWrap) {
    const orig = MOB_DEFS.zombie.drops;
    MOB_DEFS.zombie.drops = (m) => {
      const d = orig(m).slice();
      const r = Math.random();
      if (r < 0.01) d.push(["carrot", 1]);
      else if (r < 0.02) d.push(["potato", 1]);
      return d;
    };
    MOB_DEFS.zombie._bldWrap = true;
  }
}
function bldFarmRecipes() {
  SMELT.potato = "baked_potato";
  SMELT.cod = "cooked_cod";
  SMELT.salmon = "cooked_salmon";
  shaped(["P P", " P "], { P: "#planks" }, "bowl", 4);
  if (!RECIPES.some((r) => r.out === "sugar")) shapeless(["sugar_cane"], "sugar", 1);
  shapeless(["beetroot", "beetroot", "beetroot", "beetroot", "beetroot", "beetroot", "bowl"], "beetroot_soup", 1);
  shapeless(["pumpkin"], "pumpkin_seeds", 4);
  shapeless(["melon_slice"], "melon_seeds", 1);
  shaped(["WCW"], { W: "wheat", C: "cocoa_beans" }, "cookie", 8);
  if (ITEMS.egg) shapeless(["pumpkin", "sugar", "egg"], "pumpkin_pie", 1);
  if (ITEMS.egg && ITEMS.milk_bucket) shaped(["MMM", "SES", "WWW"], { M: "milk_bucket", S: "sugar", E: "egg", W: "wheat" }, "cake", 1);
  shaped(["  S", " SL", "S L"], { S: "stick", L: "string" }, "fishing_rod", 1);
  const st = RECIPES.find((r) => r.out === "mushroom_stew" && r.type === "shapeless");
  if (st && !st.ings.includes("bowl")) st.ings = st.ings.concat(["bowl"]);
}
function bldFarmTextures() {
  for (let s = 0; s < 8; s++) {
    defTex("bld_stem_" + s, (p) => {
      const fr = PACK_READY ? packFrame("mcl_farming_pumpkin_stem_disconnected", 0) : null;
      const col = [s * 32, 255 - s * 8, s * 4], top = 16 - (s + 1) * 2;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        if (fr) {
          const i = (y * 16 + x) * 4, a = y >= top ? fr[i + 3] : 0;
          p.set(x, y, [fr[i] * col[0] / 255, fr[i + 1] * col[1] / 255, fr[i + 2] * col[2] / 255], a);
        } else p.set(x, y, col, x === 8 && y >= top ? 255 : 0);
      }
    });
  }
}
function bldFarmBlockUpdate(w, x, y, z, id) {
  const d = BLOCKS[id];
  if (d.bldKind === "bush") {
    if (!BLD_SOIL().includes(w.getBlock(x, y - 1, z))) w.breakBlock(x, y, z, true);
    return true;
  }
  if (d.bldKind === "cake") {
    if (!BLD.isSolid(w.getBlock(x, y - 1, z))) w.setBlock(x, y, z, 0);
    return true;
  }
  return false;
}
function bldFarmRandomTick(w, x, y, z, id) {
  const d = BLOCKS[id];
  if (d.bldTick === "stem") {
    const m = w.getMeta(x, y, z);
    const light = Math.max(w.skyLight(x, y + 1, z), w.blockLight(x, y + 1, z));
    if (light < 9) return true;
    if (m < 7) {
      if (Math.random() < 0.35) w.setMeta(x, y, z, m + 1);
      return true;
    }
    const fruit = B[d.fruit];
    if (BLD.H4.some(([dx2, dz2]) => w.getBlock(x + dx2, y, z + dz2) === fruit) || Math.random() > 0.3) return true;
    const [dx, dz] = BLD.H4[Math.floor(Math.random() * 4)];
    const g = w.getBlock(x + dx, y - 1, z + dz);
    if (w.getBlock(x + dx, y, z + dz) === 0 && (g === B.dirt || g === B.grass_block || g === B.farmland || g === B.moss_block)) w.setBlock(x + dx, y, z + dz, fruit);
    return true;
  }
  if (d.bldTick === "bush") {
    const m = w.getMeta(x, y, z);
    if (m < 3 && Math.random() < 0.2 && Math.max(w.skyLight(x, y + 1, z), w.blockLight(x, y + 1, z)) >= 9) w.setMeta(x, y, z, m + 1);
    return true;
  }
  return false;
}
function bldFarmUseBlock(game2, player, b, held) {
  const w = game2.world;
  if (b.id === B.cake) {
    if (player.food >= 20 && player.mode !== "creative") return true;
    player.food = Math.min(20, player.food + 2);
    player.sat = Math.min(player.food, player.sat + 0.4);
    game2.audio.play("eat");
    game2.audio.play("burp");
    const m = w.getMeta(b.x, b.y, b.z) + 1;
    if (m > 6) w.setBlock(b.x, b.y, b.z, 0);
    else w.setMeta(b.x, b.y, b.z, m);
    game2.ui.refresh();
    return true;
  }
  if (b.id === B.sweet_berry_bush) {
    const m = w.getMeta(b.x, b.y, b.z);
    if (held && held.id === "bone_meal") {
      if (m < 3) {
        w.setMeta(b.x, b.y, b.z, m + 1);
        player.consume();
        game2.particles.burst(b.x + 0.5, b.y + 0.8, b.z + 0.5, [120, 230, 120], 12, 1);
      }
      return true;
    }
    if (m >= 2) {
      game2.dropItem(b.x + 0.5, b.y + 0.5, b.z + 0.5, "sweet_berries", m === 3 ? 2 + rnd(1) : 1 + rnd(1));
      w.setMeta(b.x, b.y, b.z, 1);
      game2.audio.play("pop");
      return true;
    }
  }
  return false;
}
function bldFarmUseItem(game2, player, b, held) {
  if (!held) return false;
  if (held.id === "fishing_rod") return bldRodUse(game2, player);
  const c = BLD_CROPS[held.id];
  if (c && b) {
    if (!bldCanPlant(held.id, b, game2.world)) return !ITEMS[held.id].food;
    game2.world.setBlock(b.x, b.y + 1, b.z, B[c[0]], 0);
    game2.audio.digSound(B.grass_block, 1);
    player.consume();
    return true;
  }
  return false;
}
function bldFarmTick(game2) {
  const p = game2.player, w = game2.world;
  if (!p || !p.alive || p.riding) return;
  let inBush = false;
  for (const dy of [0, 1]) {
    const x = Math.floor(p.pos.x), y = Math.floor(p.pos.y + dy * 0.9), z = Math.floor(p.pos.z);
    if (w.getBlock(x, y, z) === B.sweet_berry_bush && w.getMeta(x, y, z) > 0) inBush = true;
  }
  if (!inBush) return;
  p.vel.x *= 0.45;
  p.vel.z *= 0.45;
  if (Math.hypot(p.vel.x, p.vel.z) > 0.15 && p.mode === "survival") p.hurt(1, "sweet_berry_bush");
}
class BldBobber extends Entity {
  constructor(game2, owner) {
    const e = owner.eye(), d = owner.lookDir();
    super(game2, e.x + d.x * 0.5, e.y + d.y * 0.5 - 0.1, e.z + d.z * 0.5);
    this.owner = owner;
    this.w = 0.12;
    this.h = 0.25;
    this.stepH = 0;
    this.vel.set(d.x * 12, d.y * 12 + 3, d.z * 12);
    this.wait = 5 + Math.random() * 25;
    this.bite = 0;
    this.floatT = 0;
    const tex = packTexture("mcl_fishing_bobber");
    this.mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex || null, color: tex ? 16777215 : 14496563, transparent: true, alphaTest: 0.3 }));
    this.mesh.scale.setScalar(0.35);
    game2.scene.add(this.mesh);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3));
    this.line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 2105376 }));
    this.line.frustumCulled = false;
    game2.scene.add(this.line);
  }
  update(dt) {
    const g = this.game, o = this.owner, w = this.world;
    this.age += dt;
    const h = o.held();
    if (!o.alive || !h || h.id !== "fishing_rod" || this.pos.distanceTo(o.pos) > 40 || this.age > 300) {
      this.dead = true;
      return;
    }
    const cx = Math.floor(this.pos.x), cz = Math.floor(this.pos.z);
    const inWater = this.inWater = w.getBlock(cx, Math.floor(this.pos.y + 0.12), cz) === B.water;
    if (inWater) {
      let ty = Math.floor(this.pos.y + 0.12);
      while (w.getBlock(cx, ty + 1, cz) === B.water) ty++;
      const surf = ty + 0.85 - 0.12 - (this.bite > 0 ? 0.25 : 0);
      this.vel.y += ((surf - this.pos.y) * 30 - this.vel.y * 6) * dt;
      this.vel.x *= Math.pow(0.05, dt);
      this.vel.z *= Math.pow(0.05, dt);
      this.floatT += dt;
    } else {
      this.vel.y -= 20 * dt;
      this.floatT = 0;
    }
    this.move(this.vel.x * dt, this.vel.y * dt, this.vel.z * dt);
    if (this.onGround && !inWater) {
      this.vel.x *= Math.pow(0.01, dt);
      this.vel.z *= Math.pow(0.01, dt);
    }
    if (inWater && this.floatT > 0.5) {
      if (this.bite > 0) {
        this.bite -= dt;
        if (this.bite <= 0) this.wait = 5 + Math.random() * 25;
      } else {
        this.wait -= dt;
        if (this.wait > 0 && this.wait < 3 && Math.random() < dt * 4) {
          const a2 = Math.random() * Math.PI * 2, r = this.wait * 1.2;
          g.particles.add(this.pos.x + Math.cos(a2) * r, this.pos.y + 0.15, this.pos.z + Math.sin(a2) * r, 0, 0.5, 0, [200, 220, 255], 0.5, 0);
        }
        if (this.wait <= 0) {
          this.bite = 0.9 + Math.random() * 0.6;
          for (let i = 0; i < 16; i++) g.particles.add(this.pos.x + (Math.random() - 0.5) * 0.6, this.pos.y + 0.2, this.pos.z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 2, 2 + Math.random() * 2, (Math.random() - 0.5) * 2, [210, 230, 255], 0.6, 12);
          g.audio.play("splash", this.pos);
        }
      }
    }
    this.mesh.position.set(this.pos.x, this.pos.y + 0.15, this.pos.z);
    const b = this.lightAt();
    this.mesh.material.color.setRGB(b, b, b);
    const e = o.eye(), d = o.lookDir(), rx = Math.cos(o.yaw) * 0.35, rz = -Math.sin(o.yaw) * 0.35;
    const a = this.line.geometry.attributes.position.array;
    a[0] = e.x + d.x * 0.6 + rx;
    a[1] = e.y + d.y * 0.6 + 0.05;
    a[2] = e.z + d.z * 0.6 + rz;
    a[3] = this.pos.x;
    a[4] = this.pos.y + 0.25;
    a[5] = this.pos.z;
    this.line.geometry.attributes.position.needsUpdate = true;
  }
  dispose() {
    super.dispose();
    if (this.line) {
      this.game.scene.remove(this.line);
      this.line.geometry.dispose();
    }
  }
}
function bldFishLoot() {
  const r = Math.random();
  const pick = (list) => {
    list = list.filter((e) => ITEMS[e[0]]);
    let t = list.reduce((a, e) => a + e[1], 0) * Math.random();
    for (const e of list) {
      t -= e[1];
      if (t <= 0) return e[0];
    }
    return list[0][0];
  };
  if (r < 0.85) return [pick([["cod", 60], ["salmon", 25], ["tropical_fish", 2], ["pufferfish", 13]]), 1];
  if (r < 0.95) {
    const it = pick([["bowl", 10], ["leather", 10], ["rotten_flesh", 10], ["stick", 5], ["string", 5], ["bone", 10], ["ink_sac", 1], ["cocoa_beans", 2], ["fishing_rod", 2]]);
    return [it, it === "ink_sac" ? 10 : 1];
  }
  return [pick([["bow", 1], ["fishing_rod", 1], ["book", 1], ["name_tag", 1], ["saddle", 1], ["nautilus_shell", 1]]), 1];
}
function bldRodUse(game2, player) {
  const now = performance.now();
  if (player._rodT && now - player._rodT < 400) return true;
  player._rodT = now;
  const bob = player._bobber;
  if (bob && !bob.dead) {
    if (bob.bite > 0) {
      const [name, n] = bldFishLoot();
      const it = game2.dropItem(bob.pos.x, bob.pos.y + 0.5, bob.pos.z, name, n);
      if (it) {
        const dx = player.pos.x - bob.pos.x, dy = player.pos.y + 1 - bob.pos.y, dz = player.pos.z - bob.pos.z;
        it.vel.set(dx * 1.6, dy * 1.6 + Math.sqrt(Math.hypot(dx, dy, dz)) * 1.6, dz * 1.6);
        it.pickup = 0;
        if (name === "fishing_rod" || name === "bow") it.dmg = Math.floor(ITEMS[name].durability * Math.random() * 0.8);
      }
      player.addXp(1 + rnd(5));
      player.damageHeld(1);
    } else if (bob.onGround && !bob.inWater) player.damageHeld(2);
    bob.dead = true;
    player._bobber = null;
    game2.audio.play("reel", player.pos);
    player.swing = 1;
    return true;
  }
  const nb = new BldBobber(game2, player);
  game2.entities.push(nb);
  player._bobber = nb;
  game2.audio.play("bow", player.pos);
  player.swing = 1;
  return true;
}
function bldFarmGen(w, ch, cols) {
  const r = mulberry32(hash3(w.seed, ch.cx, 4411, ch.cz));
  if (r() > 0.35) return;
  for (let k = 0; k < 6; k++) {
    const x = Math.floor(r() * 16), z = Math.floor(r() * 16), ci = cols[(z + 1) * 18 + x + 1];
    if (ci.biome !== "taiga" && ci.biome !== "snowy_taiga") continue;
    const y = ci.h;
    if (y + 1 >= CH) continue;
    const g = ch.blocks[idx3(x, y, z)], a = idx3(x, y + 1, z);
    if ((g === B.grass_block || g === B.snowy_grass) && (ch.blocks[a] === 0 || ch.blocks[a] === B.short_grass || ch.blocks[a] === B.fern)) {
      ch.blocks[a] = B.sweet_berry_bush;
      ch.meta[a] = 1 + Math.floor(r() * 3);
    }
  }
}
FEATURES.push({
  name: "building_farm",
  blocks: bldFarmBlocks,
  items: bldFarmItems,
  recipes: bldFarmRecipes,
  textures: bldFarmTextures,
  genChunk: bldFarmGen,
  blockUpdate: bldFarmBlockUpdate,
  randomTick: bldFarmRandomTick,
  useBlock: bldFarmUseBlock,
  useItem: bldFarmUseItem,
  tick: bldFarmTick
});
;
"use strict";
const RAIL_ENDS = [
  [[0, -1, 0], [0, 1, 0]],
  [[1, 0, 0], [-1, 0, 0]],
  [[1, 0, 1], [-1, 0, 0]],
  [[-1, 0, 1], [1, 0, 0]],
  [[0, -1, 1], [0, 1, 0]],
  [[0, 1, 1], [0, -1, 0]],
  [[0, 1, 0], [1, 0, 0]],
  [[0, 1, 0], [-1, 0, 0]],
  [[0, -1, 0], [-1, 0, 0]],
  [[0, -1, 0], [1, 0, 0]]
];
const RAIL_Y = 1 / 16;
const isRail = (id) => !!(BLOCKS[id] && BLOCKS[id].rail);
function railTexName(id, sh2, powered) {
  if (id === B.powered_rail) return (sh2 === 1 || sh2 === 2 || sh2 === 3 ? "bld_prail_ew" : "bld_prail_ns") + (powered ? "_on" : "");
  if (sh2 >= 6) return "bld_rail_c" + sh2;
  return sh2 === 1 || sh2 === 2 || sh2 === 3 ? "bld_rail_ew" : "bld_rail_ns";
}
function railBoxes(meta, nb, id) {
  const sh2 = meta & 15, t = TEX[railTexName(id, sh2, meta & 16)];
  const ext = { tex: (f) => f === 2 ? t : -1 };
  if (sh2 < 2 || sh2 > 5) return [[0, 0, 0, 1, 1 / 16, 1, ext]];
  const out = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8, b = (i + 1) / 8, y1 = (sh2 === 2 || sh2 === 5 ? i + 1 : 8 - i) / 8, y0 = Math.max(0, y1 - 1 / 8);
    if (sh2 === 2 || sh2 === 3) out.push([a, y0, 0, b, y1, 1, ext]);
    else out.push([0, y0, a, 1, y1, b, ext]);
  }
  return out;
}
function railAt(w, x, y, z, e) {
  const nx = x + e[0], nz = z + e[1];
  if (e[2]) return isRail(w.getBlock(nx, y + 1, nz)) ? [nx, y + 1, nz] : null;
  if (isRail(w.getBlock(nx, y, nz))) return [nx, y, nz];
  if (isRail(w.getBlock(nx, y - 1, nz))) return [nx, y - 1, nz];
  return null;
}
function railPointsTo(w, n, x, y, z) {
  const sh2 = w.getMeta(n[0], n[1], n[2]) & 15;
  return (RAIL_ENDS[sh2] || []).some((e) => n[0] + e[0] === x && n[2] + e[1] === z && (e[2] ? n[1] + 1 === y : n[1] === y || n[1] - 1 === y));
}
function railFull(w, x, y, z) {
  const sh2 = w.getMeta(x, y, z) & 15;
  return RAIL_ENDS[sh2].every((e) => {
    const n = railAt(w, x, y, z, e);
    return n && railPointsTo(w, n, x, y, z);
  });
}
function railShape(w, x, y, z, id, deep) {
  const meta = w.getMeta(x, y, z), cur = meta & 15;
  if (railFull(w, x, y, z)) return;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const back = [], free = [];
  for (const d of dirs) {
    const n = railAt(w, x, y, z, [d[0], d[1], 0]) || railAt(w, x, y, z, [d[0], d[1], 1]);
    if (!n) continue;
    if (railPointsTo(w, n, x, y, z)) back.push(d);
    else if (!railFull(w, n[0], n[1], n[2])) free.push(d);
  }
  const cand = back.concat(free);
  const canCurve = id === B.rail;
  let sh2 = cur;
  const has = (dx, dz) => cand.some((d) => d[0] === dx && d[1] === dz);
  const axisOf = (d) => d[0] ? 1 : 0;
  if (cand.length >= 2) {
    const a = cand[0];
    const opp = cand.find((d) => d[0] === -a[0] && d[1] === -a[1]);
    if (opp) sh2 = axisOf(a);
    else if (canCurve) {
      const b = cand.find((d) => d[0] !== a[0] || d[1] !== a[1]);
      const s = a[1] === 1 || b[1] === 1, e = a[0] === 1 || b[0] === 1;
      sh2 = s ? e ? 6 : 7 : e ? 9 : 8;
    } else sh2 = axisOf(a);
  } else if (cand.length === 1) sh2 = axisOf(cand[0]);
  if (sh2 <= 1 || sh2 >= 2 && sh2 <= 5) {
    const ax = sh2 === 1 || sh2 === 2 || sh2 === 3 ? 1 : 0;
    if (ax) {
      if (isRail(w.getBlock(x + 1, y + 1, z))) sh2 = 2;
      else if (isRail(w.getBlock(x - 1, y + 1, z))) sh2 = 3;
      else sh2 = 1;
    } else {
      if (isRail(w.getBlock(x, y + 1, z - 1))) sh2 = 4;
      else if (isRail(w.getBlock(x, y + 1, z + 1))) sh2 = 5;
      else sh2 = 0;
    }
  }
  if (sh2 !== cur) w.setMeta(x, y, z, meta & 16 | sh2);
  if (deep) return;
  for (const e of RAIL_ENDS[sh2]) {
    const n = railAt(w, x, y, z, e);
    if (n && !railPointsTo(w, n, x, y, z)) railShape(w, n[0], n[1], n[2], w.getBlock(n[0], n[1], n[2]), true);
  }
}
function railPowered(w, x, y, z) {
  if (typeof redstonePowered !== "function") return true;
  if (redstonePowered(w, x, y, z)) return true;
  const sh2 = w.getMeta(x, y, z) & 15;
  for (const e of RAIL_ENDS[sh2] || []) {
    let cx = x, cy = y, cz = z, ce = e;
    for (let i = 0; i < 8; i++) {
      const n = railAt(w, cx, cy, cz, ce);
      if (!n || w.getBlock(n[0], n[1], n[2]) !== B.powered_rail) break;
      if (redstonePowered(w, n[0], n[1], n[2])) return true;
      cx = n[0];
      cy = n[1];
      cz = n[2];
    }
  }
  return false;
}
function railUpdatePower(w, x, y, z, seen) {
  if (w.getBlock(x, y, z) !== B.powered_rail) return;
  const k = x + "," + y + "," + z;
  if (seen.has(k) || seen.size > 20) return;
  seen.add(k);
  const m = w.getMeta(x, y, z), p = railPowered(w, x, y, z) ? 16 : 0;
  if ((m & 16) !== p) {
    w.setMeta(x, y, z, m & 15 | p);
    for (const e of RAIL_ENDS[m & 15]) {
      const n = railAt(w, x, y, z, e);
      if (n) railUpdatePower(w, n[0], n[1], n[2], seen);
    }
  }
}
function bldTrBlocks() {
  const names = ["bld_rail_ns", "bld_rail_ew", "bld_rail_c6", "bld_rail_c7", "bld_rail_c8", "bld_rail_c9"];
  defBlock("rail", "铁轨", { shape: "boxes", tex: "bld_rail_ns", texNames: names, solid: false, opaque: false, render: "cutout", hard: 0.7, tool: "pickaxe", rail: true, sound: "metal", boxes: railBoxes });
  defBlock("powered_rail", "动力铁轨", {
    shape: "boxes",
    tex: "bld_prail_ns",
    texNames: ["bld_prail_ew", "bld_prail_ns_on", "bld_prail_ew_on"],
    solid: false,
    opaque: false,
    render: "cutout",
    hard: 0.7,
    tool: "pickaxe",
    rail: true,
    sound: "metal",
    boxes: railBoxes
  });
  ITEMS.rail.icon = "default_rail";
  ITEMS.powered_rail.icon = "mcl_minecarts_rail_golden_powered";
}
BLD.BOATS = { oak: "橡木船", birch: "白桦木船", spruce: "云杉木船", cherry: "樱花木船" };
function bldTrItems() {
  for (const w in BLD.BOATS) defItem(w + "_boat", BLD.BOATS[w], { stack: 1, icon: "mcl_boats_" + w + "_boat", boatWood: w });
  defItem("minecart", "矿车", { stack: 1, icon: "mcl_minecarts_minecart_normal" });
}
function bldTrRecipes() {
  for (const w in BLD.BOATS) shaped(["P P", "PPP"], { P: w + "_planks" }, w + "_boat", 1);
  shaped(["I I", "ISI", "I I"], { I: "iron_ingot", S: "stick" }, "rail", 16);
  shaped(["G G", "GSG", "GRG"], { G: "gold_ingot", S: "stick", R: "redstone" }, "powered_rail", 6);
  shaped(["I I", "III"], { I: "iron_ingot" }, "minecart", 1);
}
function bldTrTextures() {
  const rot = (src, k) => (p) => {
    const fr = PACK_READY ? packFrame(src, 0) : null;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let sx = x, sy = y;
      for (let i = 0; i < k; i++) {
        const t = sx;
        sx = sy;
        sy = 15 - t;
      }
      if (fr) {
        const j = (sy * 16 + sx) * 4;
        p.set(x, y, [fr[j], fr[j + 1], fr[j + 2]], fr[j + 3]);
      } else {
        const onRail = (k % 2 ? sy : sx) === 3 || (k % 2 ? sy : sx) === 12, tie = (k % 2 ? sx : sy) % 4 === 1;
        p.set(x, y, onRail ? [110, 110, 110] : [120, 86, 50], onRail || tie ? 255 : 0);
      }
    }
  };
  defTex("bld_rail_ns", rot("default_rail", 0));
  defTex("bld_rail_ew", rot("default_rail", 1));
  for (let k = 0; k < 4; k++) defTex("bld_rail_c" + (6 + k), rot("default_rail_curved", k));
  defTex("bld_prail_ns", rot("mcl_minecarts_rail_golden", 0));
  defTex("bld_prail_ew", rot("mcl_minecarts_rail_golden", 1));
  defTex("bld_prail_ns_on", rot("mcl_minecarts_rail_golden_powered", 0));
  defTex("bld_prail_ew_on", rot("mcl_minecarts_rail_golden_powered", 1));
}
function bldTrBlockUpdate(w, x, y, z, id) {
  if (!BLOCKS[id].rail) return false;
  const below = BLOCKS[w.getBlock(x, y - 1, z)];
  if (!below.solid || below.shape === "boxes" && !below.fence) {
    w.breakBlock(x, y, z, true);
    return true;
  }
  railShape(w, x, y, z, id, false);
  if (id === B.powered_rail) railUpdatePower(w, x, y, z, /* @__PURE__ */ new Set());
  return true;
}
function bldTileTexture(name) {
  const idx = TEX[name];
  if (idx === void 0) return null;
  const t = new THREE.CanvasTexture(tileCanvas(idx));
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  return t;
}
function bldBoxMesh(mats, tex, w, h, d, x, y, z, color) {
  const m = new THREE.MeshBasicMaterial({ map: tex, color: color || 16777215 });
  mats.push(m);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  return mesh;
}
MODELS.boat = () => {
  const root = new THREE.Group(), mats = [], tex = bldTileTexture("oak_planks");
  const body = new THREE.Group();
  root.add(body);
  body.add(bldBoxMesh(mats, tex, 1.25, 0.12, 1.75, 0, 0.06, 0));
  body.add(bldBoxMesh(mats, tex, 0.12, 0.38, 1.75, -0.565, 0.31, 0));
  body.add(bldBoxMesh(mats, tex, 0.12, 0.38, 1.75, 0.565, 0.31, 0));
  body.add(bldBoxMesh(mats, tex, 1.01, 0.38, 0.12, 0, 0.31, 0.815));
  body.add(bldBoxMesh(mats, tex, 1.01, 0.38, 0.12, 0, 0.31, -0.815));
  const oar = new THREE.Group();
  for (const s of [-1, 1]) {
    const o = bldBoxMesh(mats, tex, 0.08, 0.08, 1, s * 0.72, 0.42, 0.05);
    o.rotation.y = s * 0.25;
    o.rotation.z = s * -0.5;
    oar.add(o);
  }
  root.add(oar);
  return { root, mats, P: { body, oar } };
};
MODELS.minecart = () => {
  const root = new THREE.Group(), mats = [], tex = bldTileTexture("iron_block");
  const body = new THREE.Group();
  root.add(body);
  const c = 9079440;
  body.add(bldBoxMesh(mats, tex, 0.9, 0.1, 1.2, 0, 0.17, 0, c));
  body.add(bldBoxMesh(mats, tex, 0.08, 0.5, 1.2, -0.41, 0.42, 0, c));
  body.add(bldBoxMesh(mats, tex, 0.08, 0.5, 1.2, 0.41, 0.42, 0, c));
  body.add(bldBoxMesh(mats, tex, 0.74, 0.5, 0.08, 0, 0.42, 0.56, c));
  body.add(bldBoxMesh(mats, tex, 0.74, 0.5, 0.08, 0, 0.42, -0.56, c));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) body.add(bldBoxMesh(mats, null, 0.06, 0.18, 0.18, sx * 0.46, 0.1, sz * 0.36, 3158068));
  return { root, mats, P: { body } };
};
function bldDismount(game2, player) {
  const v = player.riding;
  if (!v) return;
  player.riding = null;
  v.rider = null;
  const w = game2.world;
  const yaw = v.yaw, sx = Math.cos(yaw), sz = -Math.sin(yaw);
  let pos = null;
  for (const [ox, oz] of [[sx, sz], [-sx, -sz], [Math.sin(yaw), Math.cos(yaw)], [-Math.sin(yaw), -Math.cos(yaw)]]) {
    for (const dy of [0, 1]) {
      const x = v.pos.x + ox * 1.1, z = v.pos.z + oz * 1.1, y = Math.floor(v.pos.y) + dy + (dy === 0 && BLOCKS[w.getBlock(Math.floor(x), Math.floor(v.pos.y), Math.floor(z))].solid ? 1 : 0);
      if (boxFree(w, x, y, z, 0.3, 1.8) && !boxFree(w, x, y - 0.6, z, 0.3, 0.55)) {
        pos = [x, y, z];
        break;
      }
    }
    if (pos) break;
  }
  if (!pos) pos = [v.pos.x, v.pos.y + v.h + 0.05, v.pos.z];
  player.pos.set(pos[0], pos[1], pos[2]);
  player.vel.set(0, 0, 0);
  player.fallDist = 0;
}
function bldBoatAI(m, dt, g) {
  const w = m.world, inp = m.rider ? m.input || {} : {};
  const fx = Math.floor(m.pos.x), fz = Math.floor(m.pos.z);
  const c = Math.floor(m.pos.y + 0.3);
  let floating = false;
  if (w.getBlock(fx, c, fz) === B.water) {
    let t = c;
    while (t < CH - 1 && w.getBlock(fx, t + 1, fz) === B.water) t++;
    const want = t + 0.9 - 0.32;
    m.vel.y += ((want - m.pos.y) * 25 - m.vel.y * 7) * dt;
    floating = true;
  } else m.vel.y = Math.max(m.vel.y - 32 * dt, -40);
  const turn = -(inp.st || 0) * 2.4 * dt;
  m.yaw += turn;
  if (m.rider) m.rider.yaw += turn;
  const fw = inp.fw || 0, fdx = Math.sin(m.yaw), fdz = Math.cos(m.yaw);
  const below = w.getBlock(fx, Math.floor(m.pos.y - 0.05), fz), ice = BLOCKS[below].slip;
  const acc = fw > 0 ? 6 : fw < 0 ? -2.5 : 0;
  m.vel.x += fdx * acc * dt;
  m.vel.z += fdz * acc * dt;
  const drag = floating ? 0.4 : ice ? 0.6 : 5e-4;
  m.vel.x *= Math.pow(drag, dt);
  m.vel.z *= Math.pow(drag, dt);
  m.move(m.vel.x * dt, m.vel.y * dt, m.vel.z * dt);
  m.onGround = m.onGround || floating;
  if (m.model.P.oar) m.model.P.oar.rotation.x = fw ? Math.sin(m.age * 8) * 0.4 : 0;
  return true;
}
function bldFindRail(w, pos, vel) {
  const x = Math.floor(pos.x + vel.x * 2e-3), z = Math.floor(pos.z + vel.z * 2e-3), y = Math.floor(pos.y + 0.01);
  for (const yy of [y, y - 1]) {
    const id = w.getBlock(x, yy, z);
    if (isRail(id)) {
      const sh2 = w.getMeta(x, yy, z) & 15;
      if (yy === y - 1 && (sh2 < 2 || sh2 > 5) && pos.y - yy > 0.6) continue;
      return { x, y: yy, z, id, sh: sh2 };
    }
  }
  return null;
}
function bldRailSeg(r) {
  return RAIL_ENDS[r.sh].map((e) => new THREE.Vector3(r.x + 0.5 + e[0] * 0.5, r.y + RAIL_Y + (e[2] ? 1 : 0), r.z + 0.5 + e[1] * 0.5));
}
function bldCartAI(m, dt, g) {
  const w = m.world, inp = m.rider ? m.input || {} : {};
  const r = bldFindRail(w, m.pos, m.vel);
  if (!r) {
    m.physics(dt);
    m.onRail = false;
    return true;
  }
  const [e1, e2] = bldRailSeg(r);
  const seg = e2.clone().sub(e1), len = seg.length(), d = seg.clone().divideScalar(len);
  const mag = m.vel.length(), dot = m.vel.dot(d);
  let s;
  if (mag < 1e-4) s = 0;
  else if (Math.abs(dot) > 0.05 * mag) s = Math.sign(dot) * mag;
  else s = m.pos.distanceTo(e1) < m.pos.distanceTo(e2) ? mag : -mag;
  let t = clamp(m.pos.clone().sub(e1).dot(d), 0, len);
  s -= 12 * d.y * dt;
  if (m.rider && inp.fw > 0) {
    const look = m.rider.lookDir(), dd = look.x * d.x + look.z * d.z;
    if (Math.abs(dd) > 0.2 && Math.abs(s) < 5) s += Math.sign(dd) * 4 * dt;
  }
  if (r.id === B.powered_rail) {
    if (railPowered(w, r.x, r.y, r.z)) {
      if (Math.abs(s) > 0.05) s += Math.sign(s) * 12 * dt;
      else {
        const blockAt = (e) => BLOCKS[w.getBlock(Math.floor(e.x + (e.x - (r.x + 0.5))), r.y, Math.floor(e.z + (e.z - (r.z + 0.5))))].solid;
        if (blockAt(e1)) s = 1.5;
        else if (blockAt(e2)) s = -1.5;
      }
    } else {
      s *= Math.pow(2e-3, dt);
      if (Math.abs(s) < 0.1) s = 0;
    }
  }
  s *= Math.pow(m.rider ? 0.92 : 0.85, dt);
  s = clamp(s, -8, 8);
  let nt = t + s * dt;
  const p = e1.clone().addScaledVector(d, clamp(nt, 0, len));
  if (nt > len || nt < 0) {
    const out = nt > len ? d.clone() : d.clone().negate();
    const ahead = p.clone().addScaledVector(out, 0.02);
    const nr = bldFindRail(w, ahead, out);
    const solid = BLOCKS[w.getBlock(Math.floor(ahead.x), Math.floor(ahead.y + 0.2), Math.floor(ahead.z))].solid;
    if (!nr && solid) {
      s = 0;
      p.addScaledVector(out, -0.01);
    } else p.addScaledVector(out, Math.abs(nt > len ? nt - len : nt) + 2e-3);
  }
  m.pos.copy(p);
  m.vel.copy(d).multiplyScalar(s);
  if (Math.abs(d.x) + Math.abs(d.z) > 0.01) m.yaw = Math.atan2(d.x, d.z);
  m.model.P.body.rotation.x = -Math.asin(clamp(d.y, -1, 1)) * 1;
  m.onGround = true;
  m.onRail = true;
  m.fallDist = 0;
  return true;
}
function bldTrMobDefs() {
  const vehicle = (zh, hp, w, h, ai, drops) => ({ zh, hp, w, h, speed: 0, vehicle: true, noDespawn: true, ai, drops, xp: 0 });
  MOB_DEFS.boat = vehicle("船", 2, 0.65, 0.55, bldBoatAI, (m) => m.game.player.mode === "creative" ? [] : [[(m.wood || "oak") + "_boat", 1]]);
  MOB_DEFS.minecart = vehicle("矿车", 2, 0.49, 0.7, bldCartAI, (m) => m.game.player.mode === "creative" ? [] : [["minecart", 1]]);
  SND_MAP["boat.hurt"] = "default_dig_choppy";
  SND_MAP["boat.death"] = "default_dig_choppy";
  SND_MAP["minecart.hurt"] = "default_dig_metal";
  SND_MAP["minecart.death"] = "default_dug_metal";
}
bldTrMobDefs();
function bldSpawnVehicle(game2, type, x, y, z, yaw, wood) {
  const m = game2.spawnMob(type, x, y, z);
  m.yaw = yaw || 0;
  m.stepH = 0;
  if (type === "boat" && wood && wood !== "oak") {
    m.wood = wood;
    const t = bldTileTexture(wood + "_planks");
    if (t) for (const mt of m.model.mats) mt.map = t;
  } else if (type === "boat") m.wood = "oak";
  m.animate(0, 0);
  return m;
}
function bldTrUseItem(game2, player, b, held) {
  if (!held) return false;
  const it = ITEMS[held.id], w = game2.world;
  if (it && it.boatWood) {
    const hit = raycastBlocks(w, player.eye(), player.lookDir(), 5, true);
    if (!hit) return true;
    let x = hit.x + 0.5, z = hit.z + 0.5, y;
    if (hit.id === B.water) y = hit.y + 0.6;
    else {
      if (hit.n[1] !== 1) return true;
      y = hit.y + 1;
    }
    if (!boxFree(w, x, y + 0.05, z, 0.5, 0.5)) return true;
    bldSpawnVehicle(game2, "boat", x, y, z, player.yaw + Math.PI, it.boatWood);
    player.consume();
    game2.audio.placeSound(B.oak_planks);
    return true;
  }
  if (held.id === "minecart") {
    if (!b || !isRail(b.id)) return true;
    const sh2 = w.getMeta(b.x, b.y, b.z) & 15;
    const yaw = sh2 === 1 || sh2 === 2 || sh2 === 3 ? Math.PI / 2 : 0;
    bldSpawnVehicle(game2, "minecart", b.x + 0.5, b.y + RAIL_Y + (sh2 >= 2 && sh2 <= 5 ? 0.5 : 0), b.z + 0.5, yaw);
    player.consume();
    game2.audio.placeSound(B.iron_block);
    return true;
  }
  if (held.id === "rail" || held.id === "powered_rail") {
    if (!b) return false;
    const [x, y, z] = BLD.placePos(b);
    if (!BLD.canReplace(w, x, y, z)) return true;
    const bl = BLOCKS[w.getBlock(x, y - 1, z)];
    if (!bl.solid || bl.shape === "boxes") return true;
    const yd = BLD.yawDir(player);
    return BLD.place(game2, player, x, y, z, B[held.id], yd % 2 ? 1 : 0);
  }
  return false;
}
function bldTrUseMob(game2, player, mob, held) {
  if (!mob.def.vehicle) return false;
  if (player.riding || mob.rider || player.sneaking) return true;
  player.riding = mob;
  mob.rider = player;
  mob.input = {};
  return true;
}
function bldTrPlayerMove(game2, player, dt, inp) {
  const v = player.riding;
  if (!v) return false;
  if (v.dead || !player.alive || inp.sneak || v.world !== game2.world) {
    bldDismount(game2, player);
    return false;
  }
  v.input = inp;
  bldSeat(player, v);
  return true;
}
function bldSeat(player, v) {
  player.pos.set(v.pos.x, v.pos.y + (v.type === "boat" ? -0.4 : -0.25), v.pos.z);
  player.vel.copy(v.vel);
  player.onGround = true;
  player.flying = false;
}
FEATURES.push({
  name: "building_transport",
  blocks: bldTrBlocks,
  items: bldTrItems,
  recipes: bldTrRecipes,
  textures: bldTrTextures,
  blockUpdate: bldTrBlockUpdate,
  useItem: bldTrUseItem,
  useMob: bldTrUseMob,
  playerMove: bldTrPlayerMove,
  frame(game2) {
    const p = game2.player;
    if (p && p.riding && !p.riding.dead) bldSeat(p, p.riding);
  },
  tick(game2) {
    if (this._pending && game2.world && game2.player) {
      for (const v of this._pending) if ((v.dim || "overworld") === game2.world.dim && MOB_DEFS[v.t]) bldSpawnVehicle(game2, v.t, v.p[0], v.p[1], v.p[2], v.yaw, v.wood);
      this._pending = null;
    }
  },
  save(game2) {
    return { v: game2.mobs.filter((m) => !m.dead && m.def.vehicle).map((m) => ({ t: m.type, p: [m.pos.x, m.pos.y, m.pos.z], yaw: m.yaw, wood: m.wood, dim: game2.world.dim })) };
  },
  load(game2, data) {
    this._pending = data && data.v ? data.v : null;
  }
});
;
"use strict";
const RS = {
  specs: [],
  // 待注册方块：{name, zh, opts, h, flat, icon}
  byId: [],
  // 方块 id -> 处理器
  place: {},
  // 物品名 -> 放置函数(ctx) => bool
  WIRE: -1,
  hist: /* @__PURE__ */ new Map(),
  // 红石火把切换记录（烧毁保护）
  burnt: /* @__PURE__ */ new Map(),
  busy: false,
  scanned: /* @__PURE__ */ new WeakSet(),
  screens: /* @__PURE__ */ new Set()
};
const H_FACE = [5, 0, 4, 1];
const FACE_H = [1, 3, -1, -1, 2, 0];
const rsKey = (x, y, z) => x + "," + y + "," + z;
function rsDefine(name, zh, opts, h, extra) {
  RS.specs.push(Object.assign({ name, zh, opts, h: h || {} }, extra || {}));
  return h;
}
function rsConductor(id) {
  if (!id) return false;
  const d = BLOCKS[id];
  if (!d.solid || !d.opaque) return false;
  const h = RS.byId[id];
  return !h || !!h.conductor;
}
function rsOpaqueId(id) {
  return !!id && BLOCKS[id].solid && BLOCKS[id].opaque;
}
function rsTopSolid(id) {
  if (!id) return false;
  const d = BLOCKS[id];
  if (!d.solid) return false;
  if (d.shape === "cube") return true;
  const h = RS.byId[id];
  return !!(h && h.topSolid);
}
function rsSideSolid(id) {
  return rsOpaqueId(id);
}
function rsWireConnRel(g) {
  const res = [0, 0, 0, 0];
  const upOpen = !rsOpaqueId(g(0, 1, 0));
  for (let h = 0; h < 4; h++) {
    const D = DIRS[H_FACE[h]], dx = D[0], dz = D[2];
    const n = g(dx, 0, dz);
    if (n === RS.WIRE || n && BLOCKS[n].rsConnect) {
      res[h] = 1;
      continue;
    }
    const opq = rsOpaqueId(n);
    if (!opq && g(dx, -1, dz) === RS.WIRE) {
      res[h] = 1;
      continue;
    }
    if (opq && upOpen && g(dx, 1, dz) === RS.WIRE) res[h] = 2;
  }
  return res;
}
function rsWireLinks(world, x, y, z, out) {
  const upOpen = !rsOpaqueId(world.getBlock(x, y + 1, z));
  for (let h = 0; h < 4; h++) {
    const D = DIRS[H_FACE[h]], nx = x + D[0], nz = z + D[2];
    const n = world.getBlock(nx, y, nz);
    if (n === RS.WIRE) {
      out.push(nx, y, nz);
      continue;
    }
    const opq = rsOpaqueId(n);
    if (!opq && world.getBlock(nx, y - 1, nz) === RS.WIRE) out.push(nx, y - 1, nz);
    if (opq && upOpen && world.getBlock(nx, y + 1, nz) === RS.WIRE) out.push(nx, y + 1, nz);
  }
}
function rsWirePoints(world, x, y, z) {
  const c = rsWireConnRel((dx, dy, dz) => world.getBlock(x + dx, y + dy, z + dz));
  let m = 0, n = 0;
  for (let h = 0; h < 4; h++) if (c[h]) {
    m |= 1 << h;
    n++;
  }
  if (n === 0) return 15;
  if (n === 1) m |= 1 << (Math.log2(m) + 2 & 3);
  return m;
}
function rsWireOut(world, x, y, z, meta, d) {
  const p = meta & 15;
  if (!p || d === 2) return 0;
  if (d === 3) return p;
  return rsWirePoints(world, x, y, z) >> FACE_H[d] & 1 ? p : 0;
}
function rsBlockPower(world, bx, by, bz, weak) {
  let best = 0;
  for (let d = 0; d < 6; d++) {
    const D = DIRS[d], x = bx + D[0], y = by + D[1], z = bz + D[2];
    const id = world.getBlock(x, y, z), h = RS.byId[id];
    if (!h) continue;
    const t = d ^ 1, m = world.getMeta(x, y, z);
    let v = h.strong ? h.strong(world, x, y, z, m, t) : 0;
    if (weak && h.wire) v = Math.max(v, rsWireOut(world, x, y, z, m, t));
    if (v > best) {
      best = v;
      if (best >= 15) return 15;
    }
  }
  return best;
}
function rsFrom(world, x, y, z, d, forWire) {
  const D = DIRS[d], nx = x + D[0], ny = y + D[1], nz = z + D[2];
  const id = world.getBlock(nx, ny, nz);
  if (!id) return 0;
  const h = RS.byId[id], t = d ^ 1;
  if (h) {
    let v = 0;
    if (h.wire) {
      if (!forWire) v = rsWireOut(world, nx, ny, nz, world.getMeta(nx, ny, nz), t);
    } else if (h.out) v = h.out(world, nx, ny, nz, world.getMeta(nx, ny, nz), t);
    if (h.conductor && v < 15) v = Math.max(v, rsBlockPower(world, nx, ny, nz, !forWire));
    return v;
  }
  if (rsConductor(id)) return rsBlockPower(world, nx, ny, nz, !forWire);
  return 0;
}
function rsInput(world, x, y, z, forWire, skip) {
  let best = 0;
  for (let d = 0; d < 6; d++) {
    if (d === skip) continue;
    const v = rsFrom(world, x, y, z, d, forWire);
    if (v > best) {
      best = v;
      if (best >= 15) return 15;
    }
  }
  return best;
}
function redstonePower(world, x, y, z, fromDir) {
  if (!world) return 0;
  if (fromDir !== void 0 && fromDir !== null) return rsFrom(world, x, y, z, fromDir, false);
  return rsInput(world, x, y, z, false, -1);
}
function redstonePowered(world, x, y, z) {
  return redstonePower(world, x, y, z) > 0;
}
function rsNotify(world, x, y, z) {
  for (const D of DIRS) world.blockUpdate(x + D[0], y + D[1], z + D[2]);
}
function rsDispatch(world, x, y, z, id) {
  const h = RS.byId[id];
  if (h) {
    if (h.wire) rsQueueWire(world, x, y, z);
    else if (h.update) h.update(world, x, y, z, world.getMeta(x, y, z), id);
    return;
  }
  if (id === B.tnt) rsTnt(world, x, y, z);
  else if (BLOCKS[id] && BLOCKS[id].redstoneListener) world.blockUpdate(x, y, z);
}
function rsTnt(world, x, y, z) {
  if (world !== game.world || rsInput(world, x, y, z, false, -1) <= 0) return;
  world.setBlock(x, y, z, 0);
  game.entities.push(new PrimedTNT(game, x, y, z));
}
function rsQueueWire(world, x, y, z) {
  const P = world._rsPend || (world._rsPend = /* @__PURE__ */ new Set());
  P.add(rsKey(x, y, z));
  if (!RS.busy) rsDrain(world, 512);
}
function rsDrain(world, limit) {
  const P = world._rsPend;
  if (!P || !P.size) return;
  RS.busy = true;
  try {
    let n = 0;
    while (P.size && n < limit) {
      const k = P.values().next().value;
      P.delete(k);
      const [x, y, z] = k.split(",").map(Number);
      if (world.getBlock(x, y, z) === RS.WIRE) rsWireRecalc(world, x, y, z);
      n++;
    }
  } finally {
    RS.busy = false;
  }
}
function rsWireRecalc(world, sx, sy, sz) {
  const idx = /* @__PURE__ */ new Map(), pos = [], stack = [sx, sy, sz];
  while (stack.length && pos.length < 3 * 4096) {
    const z = stack.pop(), y = stack.pop(), x = stack.pop();
    const k = rsKey(x, y, z);
    if (idx.has(k) || world.getBlock(x, y, z) !== RS.WIRE) continue;
    idx.set(k, pos.length / 3);
    pos.push(x, y, z);
    rsWireLinks(world, x, y, z, stack);
  }
  const n = pos.length / 3, lvl = new Uint8Array(n), links = new Array(n);
  const buckets = [];
  for (let i = 0; i <= 15; i++) buckets.push([]);
  const tmp = [];
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    tmp.length = 0;
    rsWireLinks(world, x, y, z, tmp);
    const L = [];
    for (let j = 0; j < tmp.length; j += 3) {
      const q = idx.get(rsKey(tmp[j], tmp[j + 1], tmp[j + 2]));
      if (q !== void 0) L.push(q);
    }
    links[i] = L;
    lvl[i] = rsInput(world, x, y, z, true, -1);
    if (lvl[i]) buckets[lvl[i]].push(i);
  }
  for (let L = 15; L >= 2; L--) {
    for (const i of buckets[L]) {
      if (lvl[i] !== L) continue;
      for (const j of links[i]) if (lvl[j] < L - 1) {
        lvl[j] = L - 1;
        buckets[L - 1].push(j);
      }
    }
  }
  const changed = [];
  const P = world._rsPend, done = world._rsDone || (world._rsDone = /* @__PURE__ */ new Set());
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], k = rsKey(x, y, z);
    if (P) P.delete(k);
    done.add(k);
    const m = world.getMeta(x, y, z);
    if ((m & 15) !== lvl[i]) {
      world.setMeta(x, y, z, m & ~15 | lvl[i]);
      changed.push(i);
    }
  }
  if (!changed.length) return;
  const seen = /* @__PURE__ */ new Set();
  for (const i of changed) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    for (const D of DIRS) {
      const nx = x + D[0], ny = y + D[1], nz = z + D[2], k = rsKey(nx, ny, nz);
      if (seen.has(k) || idx.has(k)) continue;
      seen.add(k);
      if (world.getBlock(nx, ny, nz) === RS.WIRE) continue;
      world.blockUpdate(nx, ny, nz);
    }
  }
}
function rsPt(x, y, z, s, rot) {
  let X, Y, Z;
  switch (s) {
    case 2:
      X = x;
      Y = 1 - y;
      Z = z;
      break;
    case 0:
      X = 1 - y;
      Y = z;
      Z = x;
      break;
    case 1:
      X = y;
      Y = z;
      Z = x;
      break;
    case 4:
      X = x;
      Y = z;
      Z = 1 - y;
      break;
    case 5:
      X = x;
      Y = z;
      Z = y;
      break;
    default:
      X = x;
      Y = y;
      Z = z;
  }
  if ((s === 2 || s === 3) && rot) [X, Z] = rsRotXZ(X, Z, rot);
  return [X, Y, Z];
}
function rsRotXZ(x, z, k) {
  switch (k & 3) {
    case 1:
      return [1 - z, x];
    case 2:
      return [1 - x, 1 - z];
    case 3:
      return [z, 1 - x];
    default:
      return [x, z];
  }
}
function rsBox(b, s, rot) {
  const a = rsPt(b[0], b[1], b[2], s, rot), c = rsPt(b[3], b[4], b[5], s, rot);
  const r = [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.min(a[2], c[2]), Math.max(a[0], c[0]), Math.max(a[1], c[1]), Math.max(a[2], c[2])];
  if (b[6]) r.push(b[6]);
  return r;
}
function rsBoxH(b, h) {
  const [x0, z0] = rsRotXZ(b[0], b[2], h), [x1, z1] = rsRotXZ(b[3], b[5], h);
  const r = [Math.min(x0, x1), b[1], Math.min(z0, z1), Math.max(x0, x1), b[4], Math.max(z0, z1)];
  if (b[6]) r.push(b[6]);
  return r;
}
function rsBoxF(b, f) {
  const P = (x, y, z) => {
    switch (f) {
      case 3:
        return [x, 1 - y, z];
      case 0:
        return [y, x, z];
      case 1:
        return [1 - y, x, z];
      case 4:
        return [x, z, y];
      case 5:
        return [x, z, 1 - y];
      default:
        return [x, y, z];
    }
  };
  const a = P(b[0], b[1], b[2]), c = P(b[3], b[4], b[5]);
  const r = [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.min(a[2], c[2]), Math.max(a[0], c[0]), Math.max(a[1], c[1]), Math.max(a[2], c[2])];
  if (b[6]) r.push(b[6]);
  return r;
}
const px16b = (a) => a.map((v, i) => i < 6 ? v / 16 : v);
function rsSideRot(face, dir) {
  let up, right;
  if (face < 2) {
    up = 2;
    right = 4;
  } else if (face < 4) {
    up = 5;
    right = 0;
  } else {
    up = 2;
    right = 0;
  }
  if (dir === up) return 0;
  if (dir === right) return 1;
  if (dir === (up ^ 1)) return 2;
  if (dir === (right ^ 1)) return 3;
  return 0;
}
function rsYawH(p) {
  return (Math.round(-p.yaw / (Math.PI / 2)) % 4 + 4) % 4;
}
function rsLookFace(p) {
  const d = p.lookDir();
  if (d.y > 0.75) return 2;
  if (d.y < -0.75) return 3;
  return H_FACE[rsYawH(p)];
}
function rsFaceOfN(n) {
  if (n[0] > 0) return 0;
  if (n[0] < 0) return 1;
  if (n[1] > 0) return 2;
  if (n[1] < 0) return 3;
  if (n[2] > 0) return 4;
  return 5;
}
function rsTarget(world, hit) {
  const repl = BLOCKS[hit.id].replaceable && !isLiquid(hit.id);
  const x = repl ? hit.x : hit.x + hit.n[0], y = repl ? hit.y : hit.y + hit.n[1], z = repl ? hit.z : hit.z + hit.n[2];
  if (y < 0 || y >= CH) return null;
  const cur = world.getBlock(x, y, z);
  if (cur && !BLOCKS[cur].replaceable) return null;
  const n = repl ? [0, 1, 0] : hit.n;
  return { x, y, z, n, face: rsFaceOfN(n) };
}
function rsEntityBlocks(g, x, y, z, boxes) {
  for (const e of [g.player, ...g.mobs]) {
    if (!e || e.dead) continue;
    for (const bb of boxes) if (x + bb[3] > e.pos.x - e.w && x + bb[0] < e.pos.x + e.w && y + bb[4] > e.pos.y && y + bb[1] < e.pos.y + e.h && z + bb[5] > e.pos.z - e.w && z + bb[2] < e.pos.z + e.w) return true;
  }
  return false;
}
function rsPut(ctx, id, meta) {
  const { g, p, world, x, y, z } = ctx;
  const def = BLOCKS[id];
  if (def.solid) {
    const bx = collisionBoxes(id, meta, worldNB(world, x, y, z)) || [];
    if (rsEntityBlocks(g, x, y, z, bx)) return false;
  }
  world.setBlock(x, y, z, id, meta);
  const h = RS.byId[id];
  if (h && h.placed) h.placed(world, x, y, z, meta);
  g.audio.placeSound(id);
  p.consume();
  return true;
}
function rsAttachDir(world, t, allowCeil) {
  const s = t.face ^ 1;
  const D = DIRS[s], sid = world.getBlock(t.x + D[0], t.y + D[1], t.z + D[2]);
  if (s === 3) return rsTopSolid(sid) ? 3 : -1;
  if (s === 2) return allowCeil && rsOpaqueId(sid) ? 2 : -1;
  return rsSideSolid(sid) ? s : -1;
}
function rsSupportOK(world, x, y, z, s) {
  const D = DIRS[s], sid = world.getBlock(x + D[0], y + D[1], z + D[2]);
  if (s === 3) return rsTopSolid(sid);
  return rsOpaqueId(sid);
}
function rsSound(key, x, y, z, vol, pitch, fallback) {
  const pos = new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5);
  if (game.audio.sfx(key, pos, vol === void 0 ? 1 : vol, pitch)) return;
  if (fallback) fallback(pos);
  else game.audio.tone(pitch && pitch > 0.55 ? 900 : 700, 0.05, 0.25, "square", 0.6, pos);
}
function rsClick(x, y, z, on) {
  rsSound("mesecons_button_push", x, y, z, 0.6, on ? 0.65 : 0.55);
}
const RS_WIRE_COL = [];
for (let p = 0; p <= 15; p++) {
  const f = p / 15;
  const r = f * 0.6 + (p > 0 ? 0.4 : 0.3), g = Math.max(0, f * f * 0.7 - 0.5), b = Math.max(0, f * f * 0.6 - 0.7);
  RS_WIRE_COL.push([Math.min(1.25, r * 1.25), g * 1.2, b * 1.2]);
}
const TOP_ONLY = [false, false, true, false, false, false];
rsDefine("redstone_wire", "红石线", {
  shape: "boxes",
  solid: false,
  opaque: false,
  render: "cutout",
  hard: 0,
  tex: "rs_dust_dot",
  drop: "redstone",
  noItem: true,
  rsConnect: true,
  boxes(meta, nb) {
    const tint = RS_WIRE_COL[meta & 15];
    const c = rsWireConnRel(nb);
    const H = 1 / 32;
    let m = 0, cnt = 0;
    for (let h = 0; h < 4; h++) if (c[h]) {
      m |= 1 << h;
      cnt++;
    }
    if (cnt === 1) m |= 1 << (Math.log2(m) + 2 & 3);
    const tDot = TEX.rs_dust_dot, tNS = TEX.rs_dust_ns, tEW = TEX.rs_dust_ew;
    const out = [];
    if (m === 0) out.push([0, 0, 0, 1, H, 1, { tex: () => tDot, tint, faces: TOP_ONLY }]);
    else {
      if (m !== 5 && m !== 10) out.push([0, 0, 0, 1, H + 4e-3, 1, { tex: () => tDot, tint, faces: TOP_ONLY }]);
      if (m & 1) out.push([0, 0, 0, 1, H, 0.5, { tex: () => tNS, tint, faces: TOP_ONLY }]);
      if (m & 4) out.push([0, 0, 0.5, 1, H, 1, { tex: () => tNS, tint, faces: TOP_ONLY }]);
      if (m & 2) out.push([0.5, 0, 0, 1, H + 2e-3, 1, { tex: () => tEW, tint, faces: TOP_ONLY }]);
      if (m & 8) out.push([0, 0, 0, 0.5, H + 2e-3, 1, { tex: () => tEW, tint, faces: TOP_ONLY }]);
    }
    const e = 1 / 64;
    const wall = (b, f) => {
      const faces = [false, false, false, false, false, false];
      faces[f] = true;
      out.push(b.concat([{ tex: () => tNS, tint, faces, noCull: true }]));
    };
    if (c[1] === 2) wall([1 - e, 0, 0, 1, 1, 1], 1);
    if (c[3] === 2) wall([0, 0, 0, e, 1, 1], 0);
    if (c[2] === 2) wall([0, 0, 1 - e, 1, 1, 1], 5);
    if (c[0] === 2) wall([0, 0, 0, 1, 1, e], 4);
    return out;
  }
}, {
  wire: true,
  update(world, x, y, z) {
  },
  tick(world, x, y, z) {
    const done = world._rsDone;
    if (!done || !done.has(rsKey(x, y, z))) rsQueueWire(world, x, y, z);
  }
});
function rsTorchBoxes(meta, lit) {
  const s = meta & 7, t = lit ? TEX.jeija_torches_on : TEX.jeija_torches_off;
  const uvA = (f) => f === 2 ? [7, 6, 9, 8] : f === 3 ? [7, 14, 9, 16] : [7, 6, 9, 16];
  if (s === 3 || s === 2) return [[7 / 16, 0, 7 / 16, 9 / 16, 10 / 16, 9 / 16, { tex: () => t, uv: uvA }]];
  const uv1 = (f) => f === 2 ? [7, 11, 9, 13] : f === 3 ? [7, 14, 9, 16] : [7, 11, 9, 16];
  const uv2 = (f) => f === 2 ? [7, 6, 9, 8] : f === 3 ? [7, 9, 9, 11] : [7, 6, 9, 11];
  return [
    rsBox(px16b([7, 0, 3.5, 9, 2.5, 8.5, { tex: () => t, uv: uv1 }]), s),
    rsBox(px16b([7, 2, 8.5, 9, 4.5, 13.5, { tex: () => t, uv: uv2 }]), s)
  ];
}
function rsTorchPowered(world, x, y, z, s) {
  const D = DIRS[s], bx = x + D[0], by = y + D[1], bz = z + D[2];
  const id = world.getBlock(bx, by, bz);
  if (id === B.redstone_block) return true;
  if (!rsConductor(id)) return false;
  return rsBlockPower(world, bx, by, bz, true) > 0;
}
function rsTorchHandler(lit) {
  return {
    topSolid: false,
    out(world, x, y, z, m, d) {
      return lit && d !== (m & 7) ? 15 : 0;
    },
    strong(world, x, y, z, m, d) {
      return lit && d === 2 && (m & 7) !== 2 ? 15 : 0;
    },
    update(world, x, y, z, m) {
      const s = m & 7;
      if (!rsSupportOK(world, x, y, z, s)) {
        world.breakBlock(x, y, z, true);
        return;
      }
      const want = !rsTorchPowered(world, x, y, z, s) && !rsTorchBurnt(world, x, y, z);
      if (want !== lit) world.schedule(x, y, z, 2);
    },
    tick(world, x, y, z, m) {
      const s = m & 7;
      if (!rsSupportOK(world, x, y, z, s)) {
        world.breakBlock(x, y, z, true);
        return;
      }
      const burnt = rsTorchBurnt(world, x, y, z);
      const want = !rsTorchPowered(world, x, y, z, s) && !burnt;
      if (want === lit) return;
      if (lit) {
        const k = rsKey(x, y, z), now = world.tick;
        const a = (RS.hist.get(k) || []).filter((t) => now - t < 60);
        a.push(now);
        RS.hist.set(k, a);
        if (a.length >= 8) {
          RS.burnt.set(k, now + 160);
          RS.hist.delete(k);
          world.schedule(x, y, z, 160);
          rsSound("fizz", x, y, z, 0.5, 2.2, (pos) => game.audio.noiseHit(3e3, 1, 0.3, 0.2, "highpass", pos));
          if (game.particles) for (let i = 0; i < 5; i++) game.particles.add(x + 0.5, y + 0.7, z + 0.5, (Math.random() - 0.5) * 0.6, 1 + Math.random(), (Math.random() - 0.5) * 0.6, [90, 90, 90], 0.8, -1);
        }
      }
      world.setBlock(x, y, z, lit ? B.unlit_redstone_torch : B.redstone_torch, m);
      rsNotify(world, x, y + 1, z);
    }
  };
}
function rsTorchBurnt(world, x, y, z) {
  const k = rsKey(x, y, z), t = RS.burnt.get(k);
  if (t === void 0) return false;
  if (world.tick >= t) {
    RS.burnt.delete(k);
    return false;
  }
  return true;
}
function rsPlaceTorch(ctx) {
  const s = rsAttachDir(ctx.world, ctx.t, false);
  if (s < 0) return true;
  rsPut(ctx, B.redstone_torch, s);
  return true;
}
rsDefine("redstone_torch", "红石火把", {
  shape: "boxes",
  solid: false,
  opaque: false,
  render: "cutout",
  hard: 0,
  emit: 7,
  tex: "jeija_torches_on",
  rsConnect: true,
  boxes(meta) {
    return rsTorchBoxes(meta, true);
  }
}, rsTorchHandler(true), { flat: true, icon: "jeija_torches_on", place: rsPlaceTorch });
rsDefine("unlit_redstone_torch", "红石火把（熄灭）", {
  shape: "boxes",
  solid: false,
  opaque: false,
  render: "cutout",
  hard: 0,
  tex: "jeija_torches_off",
  noItem: true,
  drop: "redstone_torch",
  rsConnect: true,
  boxes(meta) {
    return rsTorchBoxes(meta, false);
  }
}, rsTorchHandler(false));
function rsLeverBoxes(meta) {
  const s = meta & 7, on = !!(meta & 8), rot = meta >> 4 & 3;
  const tb = TEX.cobblestone, th = TEX.jeija_wall_lever;
  const dz = on ? -1 : 1;
  const zA = 8 + dz * 1, zB = 8 + dz * 3;
  return [
    rsBox(px16b([5, 0, 4, 11, 3, 12, { tex: () => tb }]), s, rot),
    rsBox(px16b([7, 3, zA - 1, 9, 7, zA + 1, { tex: () => th, uv: (f) => f === 3 ? [7, 14, 9, 16] : [7, 11, 9, 16] }]), s, rot),
    rsBox(px16b([7, 7, zB - 1, 9, 10, zB + 1, { tex: () => th, uv: (f) => f === 2 ? [7, 6, 9, 8] : [7, 6, 9, 11] }]), s, rot)
  ];
}
const RS_ATTACH_H = {
  out(world, x, y, z, m, d) {
    return m & 8 ? 15 : 0;
  },
  strong(world, x, y, z, m, d) {
    return m & 8 && d === (m & 7) ? 15 : 0;
  }
};
function rsAttachedNotify(world, x, y, z, m) {
  rsNotify(world, x, y, z);
  const D = DIRS[m & 7];
  rsNotify(world, x + D[0], y + D[1], z + D[2]);
}
rsDefine("lever", "拉杆", {
  shape: "boxes",
  solid: false,
  opaque: false,
  render: "cutout",
  hard: 0.5,
  tex: "cobblestone",
  rsConnect: true,
  boxes: rsLeverBoxes
}, Object.assign({
  update(world, x, y, z, m) {
    if (!rsSupportOK(world, x, y, z, m & 7)) world.breakBlock(x, y, z, true);
  },
  use(g, p, hit) {
    const w = g.world, m = w.getMeta(hit.x, hit.y, hit.z) ^ 8;
    w.setMeta(hit.x, hit.y, hit.z, m);
    rsClick(hit.x, hit.y, hit.z, m & 8);
    rsAttachedNotify(w, hit.x, hit.y, hit.z, m);
    return true;
  }
}, RS_ATTACH_H), {
  flat: true,
  iconFn: "lever",
  place(ctx) {
    const s = rsAttachDir(ctx.world, ctx.t, true);
    if (s < 0) return true;
    rsPut(ctx, B.lever, s | (rsYawH(ctx.p) & 3) << 4);
    return true;
  }
});
function rsButtonHandler(ticks, wood) {
  return Object.assign({
    update(world, x, y, z, m) {
      if (!rsSupportOK(world, x, y, z, m & 7)) world.breakBlock(x, y, z, true);
    },
    use(g, p, hit) {
      const w = g.world, m = w.getMeta(hit.x, hit.y, hit.z);
      if (m & 8) return true;
      w.setMeta(hit.x, hit.y, hit.z, m | 8);
      rsSound(wood ? "mesecons_button_push_wood" : "mesecons_button_push", hit.x, hit.y, hit.z, 0.7, 1);
      rsAttachedNotify(w, hit.x, hit.y, hit.z, m | 8);
      w.schedule(hit.x, hit.y, hit.z, ticks);
      return true;
    },
    tick(world, x, y, z, m) {
      if (!(m & 8)) return;
      world.setMeta(x, y, z, m & ~8);
      rsSound(wood ? "mesecons_button_push_wood" : "mesecons_button_push", x, y, z, 0.5, 0.8);
      rsAttachedNotify(world, x, y, z, m & ~8);
    }
  }, RS_ATTACH_H);
}
function rsDefButton(name, zh, tex, wood) {
  rsDefine(name, zh, {
    shape: "boxes",
    solid: false,
    opaque: false,
    render: "cutout",
    hard: 0.5,
    tex,
    rsConnect: true,
    tool: wood ? "axe" : "pickaxe",
    boxes(meta) {
      return [rsBox(px16b([5, 0, 6, 11, meta & 8 ? 1 : 2, 10, { tex: () => TEX[tex] }]), meta & 7, meta >> 4 & 3)];
    }
  }, rsButtonHandler(wood ? 30 : 20, wood), {
    flat: true,
    iconFn: "button",
    iconTex: tex,
    place(ctx) {
      const s = rsAttachDir(ctx.world, ctx.t, true);
      if (s < 0) return true;
      rsPut(ctx, B[name], s | (rsYawH(ctx.p) & 1) << 4);
      return true;
    }
  });
}
function rsPlateCount(world, x, y, z, kind) {
  const g = game;
  if (world !== g.world) return 0;
  const x0 = x + 1 / 16, x1 = x + 15 / 16, z0 = z + 1 / 16, z1 = z + 15 / 16, y0 = y, y1 = y + 0.3;
  const hit = (e) => e.pos.x + e.w > x0 && e.pos.x - e.w < x1 && e.pos.z + e.w > z0 && e.pos.z - e.w < z1 && e.pos.y < y1 && e.pos.y + e.h > y0;
  let n = 0;
  const p = g.player;
  if (p && p.alive && p.mode !== "spectator" && hit(p)) n++;
  for (const m of g.mobs) if (!m.dead && hit(m)) n++;
  if (kind !== "mob") {
    for (const e of g.entities) if (!e.dead && e instanceof ItemEntity && hit(e)) n += kind === "all" ? 1 : e.count;
  }
  return n;
}
function rsPlateEval(world, x, y, z, kind) {
  const m = world.getMeta(x, y, z), cur = m & 15;
  const n = rsPlateCount(world, x, y, z, kind);
  let lvl = 0;
  if (n > 0) lvl = kind === "light" ? Math.min(15, n) : kind === "heavy" ? Math.min(15, Math.ceil(n / 10)) : 15;
  if (lvl !== cur) {
    world.setMeta(x, y, z, m & ~15 | lvl);
    if (!cur !== !lvl) rsSound("mesecons_button_push", x, y, z, 0.5, lvl ? 0.6 : 0.5);
    rsNotify(world, x, y, z);
    rsNotify(world, x, y - 1, z);
  }
  if (lvl) world.schedule(x, y, z, 10);
}
function rsDefPlate(name, zh, tex, kind, tool) {
  rsDefine(name, zh, {
    shape: "boxes",
    solid: false,
    opaque: false,
    render: "cutout",
    hard: 0.5,
    tex,
    tool,
    rsConnect: true,
    boxes(meta) {
      return [[1 / 16, 0, 1 / 16, 15 / 16, meta & 15 ? 0.5 / 16 : 1 / 16, 15 / 16, { tex: () => TEX[tex] }]];
    }
  }, {
    plate: kind,
    out(world, x, y, z, m) {
      return m & 15;
    },
    strong(world, x, y, z, m, d) {
      return d === 3 ? m & 15 : 0;
    },
    update(world, x, y, z) {
      if (!rsTopSolid(world.getBlock(x, y - 1, z))) world.breakBlock(x, y, z, true);
    },
    tick(world, x, y, z) {
      rsPlateEval(world, x, y, z, kind);
    }
  }, {
    flat: true,
    iconFn: "plate",
    iconTex: tex,
    place(ctx) {
      if (!rsTopSolid(ctx.world.getBlock(ctx.x, ctx.y - 1, ctx.z))) return true;
      rsPut(ctx, B[name], 0);
      return true;
    }
  });
}
rsDefine("redstone_lamp", "红石灯", { tex: "jeija_lightstone_gray_off", hard: 0.3, sound: "glass" }, {
  conductor: true,
  update(world, x, y, z) {
    if (rsInput(world, x, y, z, false, -1) > 0) world.setBlock(x, y, z, B.lit_redstone_lamp);
  },
  tick(world, x, y, z) {
    this.update(world, x, y, z);
  }
});
rsDefine("lit_redstone_lamp", "红石灯（点亮）", { tex: "jeija_lightstone_gray_on", hard: 0.3, emit: 15, noItem: true, drop: "redstone_lamp", sound: "glass" }, {
  conductor: true,
  update(world, x, y, z) {
    if (rsInput(world, x, y, z, false, -1) === 0) world.schedule(x, y, z, 4);
  },
  tick(world, x, y, z) {
    if (rsInput(world, x, y, z, false, -1) === 0) world.setBlock(x, y, z, B.redstone_lamp);
  }
});
function rsDiodeTorch(x0, z0, lit, h) {
  const t = lit ? TEX.jeija_torches_on : TEX.jeija_torches_off;
  return rsBoxH(px16b([x0, 2, z0, x0 + 2, 7, z0 + 2, { tex: () => t, uv: (f) => f === 2 ? [7, 6, 9, 8] : f === 3 ? [7, 14, 9, 16] : [7, 6, 9, 11] }]), h);
}
function rsRepeaterLocked(world, x, y, z, h) {
  for (const sh2 of [1, 3]) {
    const d = H_FACE[h + sh2 & 3], D = DIRS[d];
    const nx = x + D[0], nz = z + D[2], id = world.getBlock(nx, y, nz);
    if (id !== B.repeater && id !== B.comparator) continue;
    if (RS.byId[id].out(world, nx, y, nz, world.getMeta(nx, y, nz), d ^ 1) > 0) return true;
  }
  return false;
}
const RS_DIODE_OPTS = { shape: "boxes", solid: true, opaque: false, render: "cutout", hard: 0, rsConnect: true };
rsDefine("repeater", "红石中继器", Object.assign({}, RS_DIODE_OPTS, {
  tex: "mesecons_delayer_off",
  boxes(meta) {
    const h = meta & 3, on = !!(meta & 16), locked = !!(meta & 32), dl = meta >> 2 & 3;
    const top = TEX["rs_rep_" + (on ? "on" : "off") + "_" + h], side = TEX[on ? "mesecons_delayer_sides_on" : "mesecons_delayer_sides_off"], stone = TEX.stone;
    const out = [[0, 0, 0, 1, 2 / 16, 1, { tex: (f) => f === 2 ? top : f === 3 ? stone : side }]];
    out.push(rsDiodeTorch(7, 2, on, h));
    const zt = 6 + dl * 2;
    if (locked) out.push(rsBoxH(px16b([2, 2, zt, 14, 4, zt + 2, { tex: () => TEX.bedrock }]), h));
    else out.push(rsDiodeTorch(7, zt, on, h));
    return out;
  },
  collide() {
    return [[0, 0, 0, 1, 2 / 16, 1]];
  }
}), {
  pushBreak: true,
  out(world, x, y, z, m, d) {
    return m & 16 && d === H_FACE[m & 3] ? 15 : 0;
  },
  strong(world, x, y, z, m, d) {
    return m & 16 && d === H_FACE[m & 3] ? 15 : 0;
  },
  update(world, x, y, z, m) {
    if (!rsTopSolid(world.getBlock(x, y - 1, z))) {
      world.breakBlock(x, y, z, true);
      return;
    }
    const h = m & 3, locked = rsRepeaterLocked(world, x, y, z, h);
    if (locked !== !!(m & 32)) {
      m = locked ? m | 32 : m & ~32;
      world.setMeta(x, y, z, m);
    }
    if (locked) return;
    const inp = rsFrom(world, x, y, z, H_FACE[h] ^ 1, false) > 0, on = !!(m & 16), delay = ((m >> 2 & 3) + 1) * 2;
    if (inp && !on && !(m & 64)) {
      world.setMeta(x, y, z, m | 64);
      world.schedule(x, y, z, delay);
    } else if (!inp && on) world.schedule(x, y, z, delay);
  },
  tick(world, x, y, z, m) {
    if (m & 32) return;
    const h = m & 3, inp = rsFrom(world, x, y, z, H_FACE[h] ^ 1, false) > 0, on = !!(m & 16), delay = ((m >> 2 & 3) + 1) * 2;
    if (on && !inp) {
      world.setMeta(x, y, z, m & ~(16 | 64));
      rsNotify(world, x, y, z);
    } else if (!on && (inp || m & 64)) {
      world.setMeta(x, y, z, (m | 16) & ~64);
      rsNotify(world, x, y, z);
      if (!inp) world.schedule(x, y, z, delay);
    } else if (m & 64) world.setMeta(x, y, z, m & ~64);
  },
  use(g, p, hit) {
    const w = g.world, m = w.getMeta(hit.x, hit.y, hit.z);
    const dl = (m >> 2 & 3) + 1 & 3;
    w.setMeta(hit.x, hit.y, hit.z, m & ~12 | dl << 2);
    rsClick(hit.x, hit.y, hit.z, true);
    return true;
  }
}, {
  flat: true,
  icon: "mesecons_delayer_item",
  place(ctx) {
    if (!rsTopSolid(ctx.world.getBlock(ctx.x, ctx.y - 1, ctx.z))) return true;
    rsPut(ctx, B.repeater, rsYawH(ctx.p));
    return true;
  }
});
function rsContainerTile(world, x, y, z) {
  const id = world.getBlock(x, y, z);
  if (!id) return null;
  const t = world.tiles.get(rsKey(x, y, z));
  if (t && Array.isArray(t.items)) return t;
  return null;
}
function rsFillLevel(t) {
  if (!t) return 0;
  let s = 0, any = false;
  for (const st of t.items) if (st) {
    any = true;
    s += st.n / (ITEMS[st.id] && ITEMS[st.id].stack || 64);
  }
  if (!any) return 0;
  return Math.floor(1 + s / t.items.length * 14);
}
function rsComparatorCalc(world, x, y, z, m) {
  const h = m & 3, back = H_FACE[h] ^ 1, D = DIRS[back];
  const bx = x + D[0], bz = z + D[2];
  let rear = rsFrom(world, x, y, z, back, false);
  const ct = rsContainerTile(world, bx, y, bz);
  if (ct) rear = Math.max(rear, rsFillLevel(ct));
  else if (rear < 15 && rsConductor(world.getBlock(bx, y, bz))) rear = Math.max(rear, rsFillLevel(rsContainerTile(world, bx + D[0], y, bz + D[2])));
  let side = 0;
  for (const sh2 of [1, 3]) {
    const d = H_FACE[h + sh2 & 3], S = DIRS[d], nx = x + S[0], nz = z + S[2];
    const id = world.getBlock(nx, y, nz), hh = RS.byId[id];
    if (!hh) continue;
    const nm = world.getMeta(nx, y, nz);
    let v = 0;
    if (hh.wire) v = rsWireOut(world, nx, y, nz, nm, d ^ 1);
    else if (id === B.repeater || id === B.comparator || id === B.redstone_block) v = hh.out(world, nx, y, nz, nm, d ^ 1);
    if (v > side) side = v;
  }
  return m & 4 ? Math.max(0, rear - side) : rear >= side ? rear : 0;
}
function rsCompTile(world, x, y, z) {
  const k = rsKey(x, y, z);
  let t = world.tiles.get(k);
  if (!t) {
    t = { type: "rs_comparator", out: 0 };
    world.tiles.set(k, t);
  }
  return t;
}
rsDefine("comparator", "红石比较器", Object.assign({}, RS_DIODE_OPTS, {
  tex: "mcl_comparators_off",
  boxes(meta) {
    const h = meta & 3, on = !!(meta & 8), sub = !!(meta & 4);
    const top = TEX["rs_cmp_" + (on ? "on" : "off") + "_" + h], side = TEX[on ? "mcl_comparators_sides_on" : "mcl_comparators_sides_off"], stone = TEX.stone;
    return [
      [0, 0, 0, 1, 2 / 16, 1, { tex: (f) => f === 2 ? top : f === 3 ? stone : side }],
      rsDiodeTorch(7, 2, sub, h),
      rsDiodeTorch(3, 11, on, h),
      rsDiodeTorch(11, 11, on, h)
    ];
  },
  collide() {
    return [[0, 0, 0, 1, 2 / 16, 1]];
  }
}), {
  pushBreak: true,
  out(world, x, y, z, m, d) {
    if (d !== H_FACE[m & 3] || !(m & 8)) return 0;
    const t = world.tiles.get(rsKey(x, y, z));
    return t ? t.out | 0 : 0;
  },
  strong(world, x, y, z, m, d) {
    return this.out(world, x, y, z, m, d);
  },
  placed(world, x, y, z) {
    rsCompTile(world, x, y, z);
    world.schedule(x, y, z, 1);
  },
  update(world, x, y, z, m) {
    if (!rsTopSolid(world.getBlock(x, y - 1, z))) {
      world.breakBlock(x, y, z, true);
      return;
    }
    if (rsComparatorCalc(world, x, y, z, m) !== rsCompTile(world, x, y, z).out) world.schedule(x, y, z, 2);
  },
  tick(world, x, y, z, m) {
    const t = rsCompTile(world, x, y, z), v = rsComparatorCalc(world, x, y, z, m);
    if (v === t.out) return;
    t.out = v;
    world.setMeta(x, y, z, v > 0 ? m | 8 : m & ~8);
    rsNotify(world, x, y, z);
  },
  use(g, p, hit) {
    const w = g.world, m = w.getMeta(hit.x, hit.y, hit.z) ^ 4;
    w.setMeta(hit.x, hit.y, hit.z, m);
    rsClick(hit.x, hit.y, hit.z, m & 4);
    w.schedule(hit.x, hit.y, hit.z, 2);
    return true;
  }
}, {
  flat: true,
  icon: "mcl_comparators_item",
  place(ctx) {
    if (!rsTopSolid(ctx.world.getBlock(ctx.x, ctx.y - 1, ctx.z))) return true;
    rsPut(ctx, B.comparator, rsYawH(ctx.p));
    return true;
  }
});
rsDefine("observer", "侦测器", {
  tex: "mcl_observers_observer_side",
  hard: 3,
  tool: "pickaxe",
  tier: 1,
  texNames: ["mcl_observers_observer_front", "mcl_observers_observer_back", "mcl_observers_observer_back_lit"],
  texFn(face, meta) {
    const f = meta & 7;
    if (face === f) return TEX.mcl_observers_observer_front;
    if (face === (f ^ 1)) return TEX[meta & 8 ? "mcl_observers_observer_back_lit" : "mcl_observers_observer_back"];
    return TEX["rs_obs_side_" + rsSideRot(face, f)];
  }
}, {
  out(world, x, y, z, m, d) {
    return m & 8 && d === (m & 7 ^ 1) ? 15 : 0;
  },
  strong(world, x, y, z, m, d) {
    return this.out(world, x, y, z, m, d);
  },
  placed(world, x, y, z, m) {
    const D = DIRS[m & 7];
    world.tiles.set(rsKey(x, y, z), { type: "rs_observer", last: world.getBlock(x + D[0], y + D[1], z + D[2]) * 256 + world.getMeta(x + D[0], y + D[1], z + D[2]) });
  },
  update() {
  },
  tick(world, x, y, z, m) {
    if (m & 8) {
      world.setMeta(x, y, z, m & ~(8 | 16));
      rsNotifyBack(world, x, y, z, m);
    } else if (m & 16) {
      world.setMeta(x, y, z, (m | 8) & ~16);
      rsNotifyBack(world, x, y, z, m);
      world.schedule(x, y, z, 2);
    }
  }
}, { place(ctx) {
  rsPut(ctx, B.observer, rsLookFace(ctx.p));
  return true;
} });
function rsNotifyBack(world, x, y, z, m) {
  const D = DIRS[m & 7 ^ 1];
  rsNotify(world, x, y, z);
  world.blockUpdate(x + D[0], y + D[1], z + D[2]);
  rsNotify(world, x + D[0], y + D[1], z + D[2]);
}
function rsObserverPoll(world, x, y, z, t) {
  if (world.getBlock(x, y, z) !== B.observer) {
    world.tiles.delete(rsKey(x, y, z));
    return;
  }
  const m = world.getMeta(x, y, z), D = DIRS[m & 7];
  const s = world.getBlock(x + D[0], y + D[1], z + D[2]) * 256 + world.getMeta(x + D[0], y + D[1], z + D[2]);
  if (s === t.last) return;
  t.last = s;
  if (!(m & 24)) {
    world.setMeta(x, y, z, m | 16);
    world.schedule(x, y, z, 2);
  }
}
const RS_NOTE_SND = [
  [(b) => b === B.gold_block, "mesecons_noteblock_bell"],
  [(b) => b === B.clay, "mesecons_noteblock_flute"],
  [(b) => b === B.packed_ice, "mesecons_noteblock_chime"],
  [(b) => BLOCKS[b].name.endsWith("_wool"), "mesecons_noteblock_guitar"],
  [(b) => b === B.iron_block, "mesecons_noteblock_xylophone_metal"],
  [(b) => b === B.emerald_block, "mesecons_noteblock_banjo"],
  [(b) => b === B.hay_block, "mesecons_noteblock_banjo"],
  [(b) => b === B.pumpkin, "mesecons_noteblock_didgeridoo"],
  [(b) => b === B.glowstone, "mesecons_noteblock_piano_digital"],
  [(b) => B.bone_block !== void 0 && b === B.bone_block, "mesecons_noteblock_xylophone_wood"],
  [(b) => b === B.sand || b === B.gravel || b === B.red_sand, "mesecons_noteblock_snare"],
  [(b) => b === B.glass, "mesecons_noteblock_hit"],
  [(b) => BLOCKS[b].tool === "axe", "mesecons_noteblock_bass_guitar"],
  [(b) => BLOCKS[b].tool === "pickaxe" && BLOCKS[b].opaque, "mesecons_noteblock_bass_drum"]
];
function rsPlayNote(world, x, y, z, m) {
  if (world.getBlock(x, y + 1, z)) return;
  const pitch = m & 31, below = world.getBlock(x, y - 1, z);
  let key = "mesecons_noteblock_fsharp";
  for (const [f, k] of RS_NOTE_SND) if (below && f(below)) {
    key = k;
    break;
  }
  const rate = Math.pow(2, (pitch - 12) / 12);
  const pos = new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5);
  if (!game.audio.sfx(key, pos, 1, rate)) game.audio.tone(370 * rate, 0.4, 0.25, "triangle", 0, pos);
  if (game.particles) {
    const hue = pitch / 24;
    const c = [Math.floor(255 * Math.max(0, Math.sin(hue * 6.28) * 0.5 + 0.5)), Math.floor(255 * Math.max(0, Math.sin(hue * 6.28 + 2.1) * 0.5 + 0.5)), Math.floor(255 * Math.max(0, Math.sin(hue * 6.28 + 4.2) * 0.5 + 0.5))];
    game.particles.add(x + 0.5, y + 1.2, z + 0.5, 0, 1.2, 0, c, 0.8, 0);
  }
}
rsDefine("note_block", "音符盒", { tex: "mesecons_noteblock", hard: 0.8, tool: "axe", fuel: 300 }, {
  conductor: true,
  update(world, x, y, z, m) {
    const p = rsInput(world, x, y, z, false, -1) > 0;
    if (p === !!(m & 32)) return;
    world.setMeta(x, y, z, p ? m | 32 : m & ~32);
    if (p) rsPlayNote(world, x, y, z, m);
  },
  use(g, p, hit) {
    const w = g.world, m = w.getMeta(hit.x, hit.y, hit.z), pitch = ((m & 31) + 1) % 25;
    w.setMeta(hit.x, hit.y, hit.z, m & ~31 | pitch);
    rsPlayNote(w, hit.x, hit.y, hit.z, pitch);
    return true;
  }
});
function rsDaylightCalc(world, x, y, z, m) {
  if (!world.hasSky) return m & 16 ? 15 : 0;
  const sl = world.skyLight(x, y, z);
  const t = game.time % 24e3 / 24e3;
  const sun = Math.cos((t - 0.25) * Math.PI * 2);
  const rain = game.isRaining && game.isRaining() ? 0.8 : 1;
  const v = Math.max(0, Math.min(15, Math.round(sl * Math.max(0, Math.min(1, sun * 1.4 + 0.25)) * rain)));
  return m & 16 ? 15 - Math.min(15, Math.round(sl * Math.max(0, Math.min(1, sun * 1.4 + 0.25)))) : v;
}
function rsDaylightPoll(world, x, y, z) {
  if (world.getBlock(x, y, z) !== B.daylight_detector) {
    world.tiles.delete(rsKey(x, y, z));
    return;
  }
  const m = world.getMeta(x, y, z), v = rsDaylightCalc(world, x, y, z, m);
  if (v === (m & 15)) return;
  world.setMeta(x, y, z, m & ~15 | v);
  rsNotify(world, x, y, z);
}
rsDefine("daylight_detector", "阳光探测器", {
  shape: "boxes",
  solid: true,
  opaque: false,
  render: "cutout",
  hard: 0.2,
  tool: "axe",
  tex: "rs_daylight_top",
  fuel: 300,
  rsConnect: true,
  boxes(meta) {
    const top = TEX[meta & 16 ? "rs_daylight_inv" : "rs_daylight_top"], side = TEX.rs_daylight_side;
    return [[0, 0, 0, 1, 6 / 16, 1, { tex: (f) => f === 2 ? top : side }]];
  }
}, {
  out(world, x, y, z, m) {
    return m & 15;
  },
  placed(world, x, y, z) {
    world.tiles.set(rsKey(x, y, z), { type: "rs_daylight" });
    rsDaylightPoll(world, x, y, z);
  },
  use(g, p, hit) {
    const w = g.world, m = w.getMeta(hit.x, hit.y, hit.z) ^ 16;
    w.setMeta(hit.x, hit.y, hit.z, m);
    rsClick(hit.x, hit.y, hit.z, m & 16);
    rsDaylightPoll(w, hit.x, hit.y, hit.z);
    return true;
  }
}, { flat: true, iconFn: "slab6", iconTex: "rs_daylight_top" });
const RS_WOODS = { oak: "橡木", birch: "白桦木", spruce: "云杉木", cherry: "樱花木", pale_oak: "苍白橡木", poplar: "杨木" };
rsDefButton("stone_button", "石质按钮", "stone", false);
for (const w in RS_WOODS) rsDefButton(w + "_button", RS_WOODS[w] + "按钮", w + "_planks", true);
rsDefPlate("stone_pressure_plate", "石质压力板", "stone", "mob", "pickaxe");
for (const w in RS_WOODS) rsDefPlate(w + "_pressure_plate", RS_WOODS[w] + "压力板", w + "_planks", "all", "axe");
rsDefPlate("light_weighted_pressure_plate", "轻质测重压力板", "gold_block", "light", "pickaxe");
rsDefPlate("heavy_weighted_pressure_plate", "重质测重压力板", "iron_block", "heavy", "pickaxe");
function rsPix(src) {
  return typeof PACK_READY !== "undefined" && PACK_READY && PACK_IMG[src] ? packFrame(src, 0) : null;
}
function rsRotPix(d, k) {
  let s = d;
  for (let i = 0; i < (k & 3); i++) {
    const o = new Uint8ClampedArray(1024);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const si = ((15 - x) * 16 + y) * 4, di = (y * 16 + x) * 4;
      o[di] = s[si];
      o[di + 1] = s[si + 1];
      o[di + 2] = s[si + 2];
      o[di + 3] = s[si + 3];
    }
    s = o;
  }
  return s;
}
function rsTexFrom(name, src, k, fallback) {
  defTex(name, (p) => {
    let d = rsPix(src);
    if (!d) {
      if (fallback) fallback(p);
      d = new Uint8ClampedArray(p.d);
    }
    p.d.set(rsRotPix(d, k || 0));
  });
}
function rsAvgColor(texName) {
  const d = TEX_IMG[TEX[texName]];
  if (!d) return [150, 110, 70];
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 100) {
    r += d[i];
    g += d[i + 1];
    b += d[i + 2];
    n++;
  }
  return n ? [r / n, g / n, b / n] : [150, 110, 70];
}
function rsRecolorPix(src, col) {
  const d = rsPix(src);
  if (!d) return null;
  let sum = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 100) {
    sum += (d[i] + d[i + 1] + d[i + 2]) / 3;
    n++;
  }
  const avg = n ? sum / n : 128;
  for (let i = 0; i < d.length; i += 4) {
    const l = (d[i] + d[i + 1] + d[i + 2]) / 3 / avg;
    d[i] = Math.min(255, col[0] * l);
    d[i + 1] = Math.min(255, col[1] * l);
    d[i + 2] = Math.min(255, col[2] * l);
  }
  return d;
}
function rsTextures() {
  const grain = (x, y) => (x * 73856093 ^ y * 19349663) >>> 0;
  const dust = (p, vert) => {
    for (let i = 0; i < 16; i++) for (let w = 5; w < 11; w++) {
      const g = grain(i, w) % 100, edge = w === 5 || w === 10;
      if (g < (edge ? 55 : 12)) continue;
      const v = 190 + g % 6 * 13;
      p.set(vert ? w : i, vert ? i : w, [v, v, v]);
    }
  };
  defTex("rs_dust_ns", (p) => dust(p, true));
  defTex("rs_dust_ew", (p) => dust(p, false));
  defTex("rs_dust_dot", (p) => {
    for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5), g = grain(x + 31, y) % 100;
      if (d > 4.6 || d > 3.4 && g < 50 || g < 8) continue;
      const v = 190 + g % 6 * 13;
      p.set(x, y, [v, v, v]);
    }
  });
  const diode = (p, c) => {
    p.fill([160, 160, 160], 0.08);
    p.rect(7, 2, 2, 12, c);
  };
  for (let k = 0; k < 4; k++) {
    rsTexFrom("rs_rep_off_" + k, "mesecons_delayer_off", k, (p) => diode(p, [110, 20, 20]));
    rsTexFrom("rs_rep_on_" + k, "mesecons_delayer_on", k, (p) => diode(p, [250, 40, 40]));
    rsTexFrom("rs_cmp_off_" + k, "mcl_comparators_off", k, (p) => diode(p, [110, 20, 20]));
    rsTexFrom("rs_cmp_on_" + k, "mcl_comparators_on", k, (p) => diode(p, [250, 40, 40]));
    rsTexFrom("rs_obs_side_" + k, "mcl_observers_observer_side", k, (p) => {
      p.fill([110, 110, 110], 0.1);
      p.rect(6, 1, 4, 3, [60, 60, 60]);
    });
    rsTexFrom("rs_pside_" + k, "mesecons_piston_bottom", k, (p) => {
      p.fill([120, 120, 120], 0.1);
      p.rect(0, 0, 16, 4, [160, 125, 80], 0.1);
    });
    rsTexFrom("rs_phead_" + k, "mesecons_piston_pusher_top", k, (p) => {
      p.fill([160, 125, 80], 0.1);
    });
  }
  const dl = (p, cell) => {
    p.fill([170, 130, 80], 0.08);
    for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) {
      const line = x % 5 === 0 || y % 5 === 0;
      p.set(x, y, line ? [120, 90, 55] : shade(cell, 0.9 + (x * 3 + y * 5) % 7 / 30));
    }
  };
  defTex("rs_daylight_top", (p) => dl(p, [232, 222, 196, 255]));
  defTex("rs_daylight_inv", (p) => dl(p, [96, 128, 196, 255]));
  defTex("rs_daylight_side", (p) => {
    p.fill([170, 130, 80], 0.08);
    for (let x = 0; x < 16; x++) {
      p.set(x, 10, [120, 90, 55]);
      p.set(x, 15, [110, 80, 50]);
    }
  });
  for (const f of RS_TEX_HOOKS) f();
}
const RS_TEX_HOOKS = [];
function rsIsoIcon(texName, h, scale, extraFn) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = IS;
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const tmp = document.createElement("canvas");
  tmp.width = tmp.height = IS;
  const fake = { tex: { all: texName }, shape: h === "slab" ? "slab" : h === "cushion" ? "cushion" : "cube" };
  drawIsoBlock(tmp.getContext("2d"), fake);
  if (h === "thin") {
    const t2 = document.createElement("canvas");
    t2.width = t2.height = IS;
    const c2 = t2.getContext("2d");
    c2.imageSmoothingEnabled = false;
    drawIsoBlock(c2, Object.assign({}, fake, { shape: "cushion" }));
    ctx.drawImage(t2, 0, 0, IS, IS, 0, 0, IS, IS);
  } else {
    const s = scale || 1, o = (IS - IS * s) / 2;
    ctx.drawImage(tmp, 0, 0, IS, IS, o, o + (h === "button" ? 6 : 0), IS * s, IS * s);
  }
  if (extraFn) extraFn(ctx);
  return cv;
}
function rsPackCanvas(name, recol) {
  const d = recol ? rsRecolorPix(name, recol) : rsPix(name);
  if (!d) return null;
  const c16 = document.createElement("canvas");
  c16.width = c16.height = 16;
  c16.getContext("2d").putImageData(new ImageData(d, 16, 16), 0, 0);
  const cv = document.createElement("canvas");
  cv.width = cv.height = IS;
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c16, 0, 0, IS, IS);
  return cv;
}
function rsIcons() {
  for (const s of RS.specs) {
    if (!s.iconFn) continue;
    if (s.iconTex) ensureTex(s.iconTex);
    let cv = null;
    if (s.iconFn === "button") cv = rsIsoIcon(s.iconTex, "cube", 0.45);
    else if (s.iconFn === "plate") cv = rsIsoIcon(s.iconTex, "thin");
    else if (s.iconFn === "slab6") cv = rsIsoIcon(s.iconTex, "cushion");
    else if (s.iconFn === "lever") {
      cv = rsIsoIcon("cobblestone", "cube", 0.5);
      const ctx = cv.getContext("2d"), hd = rsPackCanvas("jeija_wall_lever");
      if (hd) {
        ctx.save();
        ctx.translate(26, 2);
        ctx.rotate(0.35);
        ctx.drawImage(hd, -24, 0, IS, IS * 0.75);
        ctx.restore();
      } else {
        ctx.fillStyle = "#7a5a30";
        ctx.fillRect(22, 4, 4, 22);
      }
    } else if (typeof s.iconFn === "function") cv = s.iconFn();
    if (cv) ICON_CANVAS.set(s.itemName || s.name, cv);
  }
}
const RS_SCAN = new Uint8Array(65536);
function rsScanChunk(world, ch) {
  const bx = ch.cx * 16, bz = ch.cz * 16, b = ch.blocks;
  for (let i = 0; i < b.length; i++) {
    if (!RS_SCAN[b[i]]) continue;
    const x = i & 15, z = i >> 4 & 15, y = i >> 8;
    world.schedule(bx + x, y, bz + z, 1 + i % 3);
  }
}
FEATURES.push({
  name: "redstone",
  blocks() {
    for (const s of RS.specs) {
      const d = defBlock(s.name, s.zh, s.opts);
      const h = s.h || {};
      h.id = d.id;
      h.name = s.name;
      RS.byId[d.id] = h;
      if (!h.wire && (h.tick || h.update)) RS_SCAN[d.id] = 1;
    }
    RS.WIRE = B.redstone_wire;
    RS_SCAN[RS.WIRE] = 1;
    RS.byId[B.redstone_block] = { core: true, out: () => 15 };
    BLOCKS[B.redstone_block].rsConnect = true;
  },
  items() {
    for (const s of RS.specs) {
      const iname = s.itemName || s.name;
      if (s.itemDef) defItem(iname, s.itemZh || s.zh, s.itemDef);
      const item = ITEMS[iname];
      if (!item) continue;
      if (s.flat) {
        delete item.block;
        item.rsBlock = B[s.name];
      }
      if (s.icon) item.icon = s.icon;
      if (s.place) RS.place[iname] = s.place;
      else if (s.flat) RS.place[iname] = (ctx) => {
        rsPut(ctx, B[s.name], 0);
        return true;
      };
    }
    RS.place.redstone = (ctx) => {
      if (!rsTopSolid(ctx.world.getBlock(ctx.x, ctx.y - 1, ctx.z))) return true;
      rsPut(ctx, RS.WIRE, 0);
      return true;
    };
  },
  recipes() {
    rsRecipes();
  },
  textures() {
    rsTextures();
    rsIcons();
  },
  blockUpdate(world, x, y, z, id) {
    const h = RS.byId[id];
    if (h) {
      if (h.core) return false;
      if (h.wire) {
        if (!rsTopSolid(world.getBlock(x, y - 1, z))) {
          world.breakBlock(x, y, z, true);
          return true;
        }
        rsQueueWire(world, x, y, z);
      } else if (h.update) h.update(world, x, y, z, world.getMeta(x, y, z), id);
      return true;
    }
    if (id === B.tnt) {
      rsTnt(world, x, y, z);
      return false;
    }
    if (rsConductor(id)) {
      for (const D of DIRS) {
        const nx = x + D[0], ny = y + D[1], nz = z + D[2], nid = world.getBlock(nx, ny, nz);
        if (nid && (RS.byId[nid] && !RS.byId[nid].core || nid === B.tnt || BLOCKS[nid].redstoneListener)) rsDispatch(world, nx, ny, nz, nid);
      }
    }
    return false;
  },
  scheduledTick(world, x, y, z, id) {
    const h = RS.byId[id];
    if (!h || h.core) return false;
    if (h.tick) h.tick(world, x, y, z, world.getMeta(x, y, z), id);
    else if (h.update) h.update(world, x, y, z, world.getMeta(x, y, z), id);
    return true;
  },
  useBlock(g, p, hit, held) {
    const h = RS.byId[hit.id];
    if (h && h.use) return !!h.use(g, p, hit, held);
    return false;
  },
  useItem(g, p, hit, held) {
    if (!held || !hit) return false;
    if (!(held.id in RS.place)) return false;
    const fn = RS.place[held.id];
    const world = g.world, t = rsTarget(world, hit);
    if (!t) return true;
    const ctx = { g, p, world, hit, held, t, x: t.x, y: t.y, z: t.z };
    return fn ? fn(ctx) : false;
  },
  onBreak(g, x, y, z, id, meta) {
    const h = RS.byId[id];
    if (h && h.broken) h.broken(g.world, x, y, z, meta, id);
  },
  tick(g) {
    const w = g.world;
    if (w._rsDone) w._rsDone.clear();
    if (w._rsPend && w._rsPend.size) rsDrain(w, 256);
    let n = 0;
    for (const ch of w.chunks.values()) {
      if (RS.scanned.has(ch)) continue;
      RS.scanned.add(ch);
      rsScanChunk(w, ch);
      if (++n >= 6) break;
    }
    const ents = [g.player, ...g.mobs];
    for (const e of g.entities) if (e instanceof ItemEntity) ents.push(e);
    for (const e of ents) {
      if (!e || e.dead || e.isPlayer && (!e.alive || e.mode === "spectator")) continue;
      const x = Math.floor(e.pos.x), y = Math.floor(e.pos.y + 0.01), z = Math.floor(e.pos.z);
      const id = w.getBlock(x, y, z), h = RS.byId[id];
      if (!h || !h.plate || w.getMeta(x, y, z) & 15) continue;
      if (h.plate === "mob" && e instanceof ItemEntity) continue;
      rsPlateEval(w, x, y, z, h.plate);
    }
    const t20 = w.tick % 20 === 0, t4 = w.tick % 4 === 0;
    for (const [k, t] of w.tiles) {
      const ty = t.type;
      if (ty !== "rs_observer" && ty !== "hopper" && !(t4 && ty === "rs_comparator") && !(t20 && ty === "rs_daylight")) continue;
      const c = k.indexOf(","), c2 = k.indexOf(",", c + 1);
      const x = +k.slice(0, c), y = +k.slice(c + 1, c2), z = +k.slice(c2 + 1);
      if (!w.isLoaded(x, z)) continue;
      if (ty === "rs_observer") rsObserverPoll(w, x, y, z, t);
      else if (ty === "hopper") {
        if (typeof rsHopperTick === "function") rsHopperTick(w, x, y, z, t);
      } else if (ty === "rs_comparator") {
        if (w.getBlock(x, y, z) !== B.comparator) {
          w.tiles.delete(k);
          continue;
        }
        if (rsComparatorCalc(w, x, y, z, w.getMeta(x, y, z)) !== (t.out | 0)) w.schedule(x, y, z, 2);
      } else rsDaylightPoll(w, x, y, z);
    }
    const ui = g.ui;
    if (ui.screen && RS.screens.has(ui.screen) && ui.rsTile && ui.rsPos && w.tiles.get(rsKey(ui.rsPos[0], ui.rsPos[1], ui.rsPos[2])) !== ui.rsTile) ui.closeScreen();
    if (w.tick % 200 === 0) {
      for (const [k, a] of RS.hist) if (!a.length || w.tick - a[a.length - 1] > 60) RS.hist.delete(k);
    }
  }
});
function rsRecipes() {
  const quartz = ITEMS.quartz ? "quartz" : ITEMS.nether_quartz ? "nether_quartz" : "redstone";
  shaped(["R", "S"], { R: "redstone", S: "stick" }, "redstone_torch");
  shaped(["S", "C"], { S: "stick", C: "cobblestone" }, "lever");
  shapeless(["stone"], "stone_button");
  shaped(["SS"], { S: "stone" }, "stone_pressure_plate");
  for (const w in RS_WOODS) {
    shapeless([w + "_planks"], w + "_button");
    shaped(["PP"], { P: w + "_planks" }, w + "_pressure_plate");
  }
  shaped(["GG"], { G: "gold_ingot" }, "light_weighted_pressure_plate");
  shaped(["II"], { I: "iron_ingot" }, "heavy_weighted_pressure_plate");
  shaped([" R ", "RGR", " R "], { R: "redstone", G: "glowstone" }, "redstone_lamp");
  shaped(["TRT", "SSS"], { T: "redstone_torch", R: "redstone", S: "stone" }, "repeater");
  shaped([" T ", "TQT", "SSS"], { T: "redstone_torch", Q: quartz, S: "stone" }, "comparator");
  shaped(["CCC", "RRQ", "CCC"], { C: "#stone_mat", R: "redstone", Q: quartz }, "observer");
  shaped(["PPP", "PRP", "PPP"], { P: "#planks", R: "redstone" }, "note_block");
  shaped(["GGG", "QQQ", "SSS"], { G: "glass", Q: quartz, S: ITEMS.oak_slab ? "oak_slab" : "#planks" }, "daylight_detector");
  for (const f of RS_RECIPE_HOOKS) f(quartz);
}
const RS_RECIPE_HOOKS = [];
;
"use strict";
function rsPistonTex(face, meta, sticky) {
  const f = meta & 7, ext = meta & 8;
  if (face === f) return TEX[ext ? "mesecons_piston_on_front" : sticky ? "mesecons_piston_pusher_front_sticky" : "mesecons_piston_pusher_front"];
  if (face === (f ^ 1)) return TEX.mesecons_piston_back;
  return TEX["rs_pside_" + rsSideRot(face, f)];
}
function rsHeadTex(face, meta) {
  const f = meta & 7;
  if (face === f) return TEX[meta & 8 ? "mesecons_piston_pusher_front_sticky" : "mesecons_piston_pusher_front"];
  if (face === (f ^ 1)) return TEX.mesecons_piston_pusher_back;
  return TEX["rs_phead_" + rsSideRot(face, f)];
}
const RS_PISTON_TEX = ["mesecons_piston_on_front", "mesecons_piston_pusher_front", "mesecons_piston_pusher_front_sticky", "mesecons_piston_back", "mesecons_piston_pusher_back"];
function rsPushKind(world, x, y, z, id) {
  if (!id) return 0;
  const d = BLOCKS[id];
  if (isLiquid(id) || d.replaceable) return 1;
  if (d.hard < 0 || d.blast > 100 || id === B.piston_head) return 2;
  if ((id === B.piston || id === B.sticky_piston) && world.getMeta(x, y, z) & 8) return 2;
  const t = world.tiles.get(rsKey(x, y, z));
  if (t && Array.isArray(t.items)) return 2;
  const h = RS.byId[id];
  if (h && h.pushBreak) return 1;
  if (!d.solid || d.shape === "cross" || d.shape === "torch" || d.shape === "bed" || d.plant || d.crop) return 1;
  return 3;
}
function rsUpdateCells(world, cells) {
  const seen = /* @__PURE__ */ new Set();
  const up = (x, y, z) => {
    const k = rsKey(x, y, z);
    if (seen.has(k)) return;
    seen.add(k);
    world.blockUpdate(x, y, z);
  };
  for (const [x, y, z] of cells) {
    up(x, y, z);
    for (const D of DIRS) up(x + D[0], y + D[1], z + D[2]);
  }
}
function rsPushEntities(world, cells, D) {
  if (world !== game.world) return;
  const ents = [game.player, ...game.mobs, ...game.entities];
  for (const e of ents) {
    if (!e || e.dead || !e.pos) continue;
    const w = e.w || 0.2, h = e.h || 0.2;
    for (const [x, y, z] of cells) {
      if (e.pos.x + w > x && e.pos.x - w < x + 1 && e.pos.z + w > z && e.pos.z - w < z + 1 && e.pos.y + h > y && e.pos.y < y + 1) {
        e.pos.x += D[0] * 1.01;
        e.pos.y += D[1] * 1.01;
        e.pos.z += D[2] * 1.01;
        if (D[1] > 0 && e.vel) e.vel.y = Math.max(e.vel.y, 2);
        break;
      }
    }
  }
}
function rsPistonExtend(world, x, y, z, f, sticky) {
  const D = DIRS[f], list = [];
  let cx = x + D[0], cy = y + D[1], cz = z + D[2], brk = null;
  for (let i = 0; ; i++) {
    if (cy < 0 || cy >= CH || !world.isLoaded(cx, cz)) return false;
    const id = world.getBlock(cx, cy, cz), k = rsPushKind(world, cx, cy, cz, id);
    if (k === 0) break;
    if (k === 1) {
      brk = [cx, cy, cz, id];
      break;
    }
    if (k === 2 || i >= 12) return false;
    list.push([cx, cy, cz, id, world.getMeta(cx, cy, cz)]);
    cx += D[0];
    cy += D[1];
    cz += D[2];
  }
  if (brk) {
    if (isLiquid(brk[3])) world.setBlock(brk[0], brk[1], brk[2], 0, 0, { noUpdate: true });
    else world.breakBlock(brk[0], brk[1], brk[2], true);
  }
  const tiles = list.map(([bx, by, bz]) => {
    const k = rsKey(bx, by, bz), t = world.tiles.get(k);
    if (t) world.tiles.delete(k);
    return t;
  });
  for (let i = list.length - 1; i >= 0; i--) {
    const [bx, by, bz, id, m] = list[i];
    world.setBlock(bx + D[0], by + D[1], bz + D[2], id, m, { noUpdate: true });
  }
  const hx = x + D[0], hy = y + D[1], hz = z + D[2];
  world.setBlock(hx, hy, hz, B.piston_head, f | (sticky ? 8 : 0), { noUpdate: true });
  list.forEach(([bx, by, bz], i) => {
    if (tiles[i]) world.tiles.set(rsKey(bx + D[0], by + D[1], bz + D[2]), tiles[i]);
  });
  world.setMeta(x, y, z, f | 8);
  const dest = [[hx, hy, hz]], cells = [[x, y, z], [hx, hy, hz]];
  for (const [bx, by, bz] of list) {
    dest.push([bx + D[0], by + D[1], bz + D[2]]);
    cells.push([bx + D[0], by + D[1], bz + D[2]]);
  }
  rsPushEntities(world, dest, D);
  rsUpdateCells(world, cells);
  rsSound("piston_extend", x, y, z, 0.6, 0.9 + Math.random() * 0.2, (pos) => game.audio.noiseHit(400, 1, 0.25, 0.4, "bandpass", pos));
  return true;
}
function rsPistonRetract(world, x, y, z, f, sticky) {
  const D = DIRS[f], hx = x + D[0], hy = y + D[1], hz = z + D[2];
  world.setMeta(x, y, z, f);
  if (world.getBlock(hx, hy, hz) === B.piston_head) world.setBlock(hx, hy, hz, 0, 0, { noUpdate: true });
  const cells = [[x, y, z], [hx, hy, hz]];
  if (sticky && hy + D[1] >= 0 && hy + D[1] < CH && world.isLoaded(hx + D[0], hz + D[2])) {
    const fx = hx + D[0], fy = hy + D[1], fz = hz + D[2], id = world.getBlock(fx, fy, fz);
    if (id && rsPushKind(world, fx, fy, fz, id) === 3 && world.getBlock(hx, hy, hz) === 0) {
      const m = world.getMeta(fx, fy, fz), k = rsKey(fx, fy, fz), t = world.tiles.get(k);
      if (t) world.tiles.delete(k);
      world.setBlock(hx, hy, hz, id, m, { noUpdate: true });
      world.setBlock(fx, fy, fz, 0, 0, { noUpdate: true });
      if (t) world.tiles.set(rsKey(hx, hy, hz), t);
      cells.push([fx, fy, fz]);
    }
  }
  rsUpdateCells(world, cells);
  rsSound("piston_retract", x, y, z, 0.6, 0.9 + Math.random() * 0.2, (pos) => game.audio.noiseHit(300, 1, 0.25, 0.35, "bandpass", pos));
}
function rsPistonHandler(sticky) {
  return {
    topSolid: true,
    update(world, x, y, z, m) {
      const f = m & 7, ext = !!(m & 8);
      if (ext) {
        const D = DIRS[f];
        if (world.getBlock(x + D[0], y + D[1], z + D[2]) !== B.piston_head) {
          world.setMeta(x, y, z, f);
          return;
        }
      }
      if (rsInput(world, x, y, z, false, f) > 0 !== ext) world.schedule(x, y, z, 1);
    },
    tick(world, x, y, z, m) {
      const f = m & 7, ext = !!(m & 8), want = rsInput(world, x, y, z, false, f) > 0;
      if (want && !ext) rsPistonExtend(world, x, y, z, f, sticky);
      else if (!want && ext) rsPistonRetract(world, x, y, z, f, sticky);
    }
  };
}
function rsPistonBoxes(meta) {
  if (!(meta & 8)) return [[0, 0, 0, 1, 1, 1]];
  const f = meta & 7;
  return [rsBoxF([0, 0, 0, 1, 12 / 16, 1], f), rsBoxF(px16b([6, 12, 6, 10, 16, 10, { tex: (face) => TEX["rs_phead_" + rsSideRot(face, f)] }]), f)];
}
function rsPlacePiston(name) {
  return (ctx) => {
    rsPut(ctx, B[name], rsLookFace(ctx.p) ^ 1);
    return true;
  };
}
rsDefine("piston", "活塞", {
  shape: "boxes",
  solid: true,
  opaque: false,
  render: "cutout",
  hard: 1.5,
  tool: "pickaxe",
  tex: "mesecons_piston_back",
  texNames: RS_PISTON_TEX,
  texFn: (face, meta) => rsPistonTex(face, meta, false),
  boxes: rsPistonBoxes
}, rsPistonHandler(false), { place: rsPlacePiston("piston") });
rsDefine("sticky_piston", "黏性活塞", {
  shape: "boxes",
  solid: true,
  opaque: false,
  render: "cutout",
  hard: 1.5,
  tool: "pickaxe",
  tex: "mesecons_piston_back",
  texNames: RS_PISTON_TEX,
  texFn: (face, meta) => rsPistonTex(face, meta, true),
  boxes: rsPistonBoxes
}, rsPistonHandler(true), { place: rsPlacePiston("sticky_piston") });
rsDefine("piston_head", "活塞头", {
  shape: "boxes",
  solid: true,
  opaque: false,
  render: "cutout",
  hard: 1.5,
  tool: "pickaxe",
  tex: "mesecons_piston_pusher_back",
  noItem: true,
  drop: null,
  texFn: rsHeadTex,
  boxes(meta) {
    const f = meta & 7;
    return [rsBoxF([0, 12 / 16, 0, 1, 1, 1], f), rsBoxF([6 / 16, 0, 6 / 16, 10 / 16, 12 / 16, 10 / 16], f)];
  }
}, {
  update(world, x, y, z, m) {
    const f = m & 7, D = DIRS[f], bx = x - D[0], by = y - D[1], bz = z - D[2];
    const bid = world.getBlock(bx, by, bz), bm = world.getMeta(bx, by, bz);
    if (!((bid === B.piston || bid === B.sticky_piston) && bm & 8 && (bm & 7) === f)) world.setBlock(x, y, z, 0);
  },
  broken(world, x, y, z, m) {
    const f = m & 7, D = DIRS[f], bx = x - D[0], by = y - D[1], bz = z - D[2];
    const bid = world.getBlock(bx, by, bz);
    if ((bid === B.piston || bid === B.sticky_piston) && (world.getMeta(bx, by, bz) & 7) === f) {
      if (game.player && game.player.mode === "creative") world.setBlock(bx, by, bz, 0);
      else world.breakBlock(bx, by, bz, true);
    }
  }
});
const rsRange = (n) => {
  const a = [];
  for (let i = 0; i < n; i++) a.push(i);
  return a;
};
function rsContainer(world, x, y, z, side) {
  const id = world.getBlock(x, y, z);
  if (!id) return null;
  const k = rsKey(x, y, z);
  let t = world.tiles.get(k);
  if (id === B.chest) {
    if (!t) {
      t = { type: "chest", items: new Array(27).fill(null) };
      world.tiles.set(k, t);
    }
    return { t, ins: rsRange(t.items.length), ext: rsRange(t.items.length) };
  }
  if (id === B.furnace || id === B.lit_furnace) {
    if (!t) {
      t = { type: "furnace", items: [null, null, null], burn: 0, burnMax: 0, cook: 0, xp: 0 };
      world.tiles.set(k, t);
    }
    return { t, ins: side === 2 ? [0] : side === 3 ? [] : [1], ext: side === 3 ? [2] : [], fuelSlot: 1 };
  }
  if (t && Array.isArray(t.items)) return { t, ins: rsRange(t.items.length), ext: rsRange(t.items.length) };
  return null;
}
function rsInsert(c, st) {
  const items = c.t.items, ms = ITEMS[st.id] && ITEMS[st.id].stack || 64;
  const ok = (i) => !(c.fuelSlot === i && !fuelValue(st.id));
  for (const i of c.ins) {
    const s = items[i];
    if (!ok(i) || !s || s.id !== st.id || s.ench || st.ench || s.dmg || st.dmg || s.n >= ms) continue;
    const k = Math.min(ms - s.n, st.n);
    s.n += k;
    st.n -= k;
    if (st.n <= 0) return true;
  }
  for (const i of c.ins) {
    if (!ok(i) || items[i]) continue;
    const k = Math.min(ms, st.n);
    items[i] = { id: st.id, n: k };
    if (st.dmg) items[i].dmg = st.dmg;
    if (st.ench) items[i].ench = st.ench;
    st.n -= k;
    if (st.n <= 0) return true;
  }
  return false;
}
function rsTouched(t) {
  if (t.type === "furnace") t._dirtyUI = true;
  const ui = game.ui;
  if (ui && ui.screen && (ui.tile === t || ui.rsTile === t)) ui.refresh();
}
function rsTileAt(world, x, y, z, type, n) {
  const k = rsKey(x, y, z);
  let t = world.tiles.get(k);
  if (!t) {
    t = { type, items: new Array(n).fill(null) };
    if (type === "hopper") t.cd = 0;
    world.tiles.set(k, t);
  }
  return t;
}
function rsScreen(name, title, type, n, cols) {
  RS.screens.add(name);
  SCREENS[name] = {
    title,
    open(ui, arg) {
      ui.rsTile = rsTileAt(ui.g.world, arg[0], arg[1], arg[2], type, n);
      ui.rsPos = arg;
    },
    close(ui) {
      ui.rsTile = null;
      ui.rsPos = null;
    },
    render(ui) {
      let h = `<div class="cgrid" style="grid-template-columns:repeat(${cols},40px);justify-content:center;margin:6px 0 10px">`;
      for (let i = 0; i < n; i++) h += ui.slotHTML("rsc", i, ui.rsTile ? ui.rsTile.items[i] : null);
      return h + "</div>";
    },
    containers: { rsc: { get: (ui) => ui.rsTile ? ui.rsTile.items : [], quick: true } }
  };
}
rsScreen("rs_dispenser", "发射器", "dispenser", 9, 3);
rsScreen("rs_dropper", "投掷器", "dropper", 9, 3);
rsScreen("rs_hopper", "漏斗", "hopper", 5, 5);
class RsArrow extends Arrow {
  constructor(g, x, y, z, vx, vy, vz) {
    super(g, x, y, z, vx, vy, vz, null, 3);
  }
  update(dt) {
    this.age += dt;
    if (this.age > 60) {
      this.dead = true;
      return;
    }
    const g = this.game;
    if (this.stuck) {
      const pl = g.player;
      if (pl.alive && this.age > 0.5 && pl.pos.distanceTo(this.pos) < 1.5) {
        if (pl.mode === "survival" && pl.inventory.add("arrow", 1) === 0) {
          g.audio.play("pop");
          g.ui.refresh();
        }
        this.dead = true;
      }
      return;
    }
    this.vel.y -= 20 * dt;
    for (let s = 0; s < 4; s++) {
      const nx = this.pos.x + this.vel.x * dt / 4, ny = this.pos.y + this.vel.y * dt / 4, nz = this.pos.z + this.vel.z * dt / 4;
      const id = this.world.getBlock(Math.floor(nx), Math.floor(ny), Math.floor(nz));
      if (id && BLOCKS[id].solid) {
        this.stuck = true;
        g.audio.play("arrow_hit", this.pos);
        break;
      }
      this.pos.set(nx, ny, nz);
      for (const t of [g.player, ...g.mobs]) {
        if (t.dead || t.isPlayer && (!t.alive || t.mode !== "survival")) continue;
        if (Math.abs(t.pos.x - nx) < t.w + 0.1 && Math.abs(t.pos.z - nz) < t.w + 0.1 && ny > t.pos.y && ny < t.pos.y + t.h) {
          t.hurt(Math.max(1, Math.ceil(this.dmg * this.vel.length() / 25)), "arrow", null);
          this.dead = true;
          return;
        }
      }
    }
    this.mesh.position.copy(this.pos);
    this.mesh.lookAt(this.pos.x + this.vel.x, this.pos.y + this.vel.y, this.pos.z + this.vel.z);
  }
}
function rsDropOut(world, x, y, z, f, st) {
  const D = DIRS[f];
  const e = game.dropItem(x + 0.5 + D[0] * 0.7, y + 0.5 + D[1] * 0.7 - (D[1] === 0 ? 0.15 : 0), z + 0.5 + D[2] * 0.7, st.id, st.n, st.dmg, st.ench);
  if (e) {
    e.vel.set(D[0] * 5 + (Math.random() - 0.5) * 0.6, D[1] * 5 + (D[1] === 0 ? 1.5 : 0), D[2] * 5 + (Math.random() - 0.5) * 0.6);
    e.pickup = 0.4;
  }
  if (game.particles) for (let i = 0; i < 4; i++) game.particles.add(x + 0.5 + D[0] * 0.6, y + 0.5 + D[1] * 0.6, z + 0.5 + D[2] * 0.6, Math.random() - 0.5, Math.random(), Math.random() - 0.5, [110, 110, 110], 0.5, -1);
}
function rsDispenseSpecial(world, x, y, z, f, t, i) {
  const st = t.items[i], D = DIRS[f], fx = x + D[0], fy = y + D[1], fz = z + D[2];
  const it = ITEMS[st.id] || {};
  const front = world.getBlock(fx, fy, fz), fdef = BLOCKS[front];
  const take = () => {
    if (--st.n <= 0) t.items[i] = null;
  };
  const g = game;
  if (st.id === "arrow") {
    const sp = 22;
    g.entities.push(new RsArrow(g, x + 0.5 + D[0] * 0.7, y + 0.5 + D[1] * 0.7, z + 0.5 + D[2] * 0.7, D[0] * sp + (Math.random() - 0.5), D[1] * sp + (D[1] === 0 ? 2 : 0), D[2] * sp + (Math.random() - 0.5)));
    g.audio.play("bow", new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5));
    take();
    return true;
  }
  if (st.id === "water_bucket" || st.id === "lava_bucket") {
    if (front && !fdef.replaceable) return true;
    world.setBlock(fx, fy, fz, st.id === "water_bucket" ? B.water : B.lava, 0);
    t.items[i] = { id: "bucket", n: 1 };
    g.audio.play("bucket");
    return true;
  }
  if (st.id === "bucket") {
    if (!isLiquid(front) || (world.getMeta(fx, fy, fz) & 15) !== 0) return false;
    const full = front === B.water ? "water_bucket" : "lava_bucket";
    world.setBlock(fx, fy, fz, 0);
    take();
    const c = { t, ins: rsRange(9), ext: [] };
    const nb = { id: full, n: 1 };
    if (!rsInsert(c, nb)) rsDropOut(world, x, y, z, f, { id: full, n: 1 });
    g.audio.play("bucket");
    return true;
  }
  if (st.id === "flint_and_steel") {
    if (front === B.tnt) {
      world.setBlock(fx, fy, fz, 0);
      g.entities.push(new PrimedTNT(g, fx, fy, fz));
    } else if (B.fire !== void 0 && (!front || fdef.replaceable) && rsOpaqueId(world.getBlock(fx, fy - 1, fz))) world.setBlock(fx, fy, fz, B.fire, 0);
    else return true;
    g.audio.play("flint");
    st.dmg = (st.dmg || 0) + 1;
    if (st.dmg >= (it.durability || 64)) t.items[i] = null;
    return true;
  }
  if (st.id === "tnt") {
    if (front && !fdef.replaceable) return false;
    g.entities.push(new PrimedTNT(g, fx, fy, fz));
    take();
    return true;
  }
  if (it.spawnEgg && MOB_DEFS[it.spawnEgg]) {
    g.spawnMob(it.spawnEgg, fx + 0.5, fy, fz + 0.5);
    take();
    return true;
  }
  if (st.id === "bone_meal") {
    if (fdef && fdef.sapling) world.growTree(fx, fy, fz, fdef.sapling);
    else if (fdef && fdef.crop) world.setMeta(fx, fy, fz, Math.min(7, world.getMeta(fx, fy, fz) + 2 + Math.floor(Math.random() * 3)));
    else return true;
    if (g.particles) g.particles.burst(fx + 0.5, fy + 0.5, fz + 0.5, [120, 230, 120], 10, 1);
    take();
    return true;
  }
  return false;
}
function rsDispense(world, x, y, z, m, dropper) {
  if (world !== game.world) return;
  const t = rsTileAt(world, x, y, z, dropper ? "dropper" : "dispenser", 9);
  const full = [];
  for (let i2 = 0; i2 < t.items.length; i2++) if (t.items[i2]) full.push(i2);
  if (!full.length) {
    rsSound("mesecons_button_push", x, y, z, 0.4, 1.6, (pos) => game.audio.tone(1200, 0.05, 0.2, "square", 1, pos));
    return;
  }
  const i = full[Math.floor(Math.random() * full.length)], st = t.items[i], f = m & 7, D = DIRS[f];
  rsSound("mesecons_button_push", x, y, z, 0.45, 1.25);
  if (dropper) {
    const c = rsContainer(world, x + D[0], y + D[1], z + D[2], f ^ 1);
    if (c) {
      const one = { id: st.id, n: 1, dmg: st.dmg, ench: st.ench };
      if (rsInsert(c, one)) {
        if (--st.n <= 0) t.items[i] = null;
        rsTouched(c.t);
      }
      rsTouched(t);
      return;
    }
  } else if (rsDispenseSpecial(world, x, y, z, f, t, i)) {
    rsTouched(t);
    return;
  }
  rsDropOut(world, x, y, z, f, { id: st.id, n: 1, dmg: st.dmg, ench: st.ench });
  if (--st.n <= 0) t.items[i] = null;
  rsTouched(t);
}
function rsDispenserHandler(dropper) {
  const type = dropper ? "dropper" : "dispenser";
  return {
    conductor: true,
    placed(world, x, y, z) {
      rsTileAt(world, x, y, z, type, 9);
    },
    // meta：0-2 朝向，3 已触发，4 待发射
    update(world, x, y, z, m) {
      const p = rsInput(world, x, y, z, false, -1) > 0;
      if (p && !(m & 8)) {
        world.setMeta(x, y, z, m | 8 | 16);
        world.schedule(x, y, z, 4);
      } else if (!p && m & 8) world.setMeta(x, y, z, m & ~8);
    },
    tick(world, x, y, z, m) {
      if (m & 16) {
        world.setMeta(x, y, z, m & ~16);
        rsDispense(world, x, y, z, m, dropper);
      } else this.update(world, x, y, z, m);
    },
    use(g, p, hit) {
      g.ui.openScreen(dropper ? "rs_dropper" : "rs_dispenser", [hit.x, hit.y, hit.z]);
      return true;
    }
  };
}
function rsDispTexFn(front) {
  return (face, meta) => {
    const f = meta & 7;
    if (face === f) return TEX[front + (f === 2 || f === 3 ? "_vertical" : "_horizontal")];
    if (face === 2 || face === 3) return TEX.furnace_top;
    return TEX.furnace_side;
  };
}
rsDefine("dispenser", "发射器", {
  tex: "furnace_side",
  hard: 3.5,
  tool: "pickaxe",
  tier: 1,
  texNames: ["mcl_dispensers_dispenser_front_horizontal", "mcl_dispensers_dispenser_front_vertical"],
  texFn: rsDispTexFn("mcl_dispensers_dispenser_front")
}, rsDispenserHandler(false), { place(ctx) {
  rsPut(ctx, B.dispenser, rsLookFace(ctx.p) ^ 1);
  return true;
} });
rsDefine("dropper", "投掷器", {
  tex: "furnace_side",
  hard: 3.5,
  tool: "pickaxe",
  tier: 1,
  texNames: ["mcl_droppers_dropper_front_horizontal", "mcl_droppers_dropper_front_vertical"],
  texFn: rsDispTexFn("mcl_droppers_dropper_front")
}, rsDispenserHandler(true), { place(ctx) {
  rsPut(ctx, B.dropper, rsLookFace(ctx.p) ^ 1);
  return true;
} });
function rsHopperTick(world, x, y, z, t) {
  if (world.getBlock(x, y, z) !== B.hopper) return;
  if (t.cd > 0) {
    t.cd--;
    return;
  }
  const m = world.getMeta(x, y, z);
  if (m & 8) return;
  let moved = false;
  const f = m & 7, D = DIRS[f];
  const dst = rsContainer(world, x + D[0], y + D[1], z + D[2], f ^ 1);
  if (dst && dst.t !== t) {
    for (let i = 0; i < t.items.length; i++) {
      const s = t.items[i];
      if (!s) continue;
      const one = { id: s.id, n: 1, dmg: s.dmg, ench: s.ench };
      if (rsInsert(dst, one)) {
        if (--s.n <= 0) t.items[i] = null;
        moved = true;
        rsTouched(dst.t);
        break;
      }
    }
  }
  const self = { t, ins: rsRange(t.items.length), ext: [] };
  const src = rsContainer(world, x, y + 1, z, 3);
  if (src) {
    for (const i of src.ext) {
      const s = src.t.items[i];
      if (!s) continue;
      const one = { id: s.id, n: 1, dmg: s.dmg, ench: s.ench };
      if (rsInsert(self, one)) {
        if (--s.n <= 0) src.t.items[i] = null;
        moved = true;
        rsTouched(src.t);
        break;
      }
    }
  } else if (world === game.world && !rsOpaqueId(world.getBlock(x, y + 1, z))) {
    for (const e of game.entities) {
      if (e.dead || !(e instanceof ItemEntity)) continue;
      if (e.pos.x < x || e.pos.x >= x + 1 || e.pos.z < z || e.pos.z >= z + 1 || e.pos.y < y + 0.5 || e.pos.y >= y + 2) continue;
      const st = { id: e.name, n: e.count, dmg: e.dmg, ench: e.ench };
      rsInsert(self, st);
      if (st.n < e.count) {
        e.count = st.n;
        if (st.n <= 0) e.dead = true;
        moved = true;
      }
    }
  }
  if (moved) {
    t.cd = 8;
    rsTouched(t);
  }
}
function rsHopperBoxes(meta) {
  const f = meta & 7;
  const out = TEX.mcl_hoppers_hopper_outside, top = TEX.mcl_hoppers_hopper_top, ins = TEX.mcl_hoppers_hopper_inside;
  const rim = { tex: (fc) => fc === 2 ? top : out };
  const b = [
    px16b([0, 10, 0, 16, 16, 2, rim]),
    px16b([0, 10, 14, 16, 16, 16, rim]),
    px16b([0, 10, 2, 2, 16, 14, rim]),
    px16b([14, 10, 2, 16, 16, 14, rim]),
    px16b([2, 10, 2, 14, 11, 14, { tex: (fc) => fc === 2 ? ins : out }]),
    px16b([4, 4, 4, 12, 10, 12, { tex: () => out }])
  ];
  if (f === 3) b.push(px16b([6, 0, 6, 10, 4, 10, { tex: () => out }]));
  else b.push(rsBoxH(px16b([6, 4, 0, 10, 8, 4, { tex: () => out }]), FACE_H[f]));
  return b;
}
rsDefine("hopper", "漏斗", {
  shape: "boxes",
  solid: true,
  opaque: false,
  render: "cutout",
  hard: 3,
  tool: "pickaxe",
  tier: 1,
  tex: "mcl_hoppers_hopper_outside",
  texNames: ["mcl_hoppers_hopper_top", "mcl_hoppers_hopper_inside"],
  boxes: rsHopperBoxes
}, {
  topSolid: true,
  placed(world, x, y, z) {
    rsTileAt(world, x, y, z, "hopper", 5);
  },
  update(world, x, y, z, m) {
    const p = rsInput(world, x, y, z, false, -1) > 0;
    if (p !== !!(m & 8)) world.setMeta(x, y, z, p ? m | 8 : m & ~8);
  },
  use(g, p, hit) {
    g.ui.openScreen("rs_hopper", [hit.x, hit.y, hit.z]);
    return true;
  }
}, {
  flat: true,
  icon: "mcl_hoppers_item",
  place(ctx) {
    const f = ctx.t.face;
    rsPut(ctx, B.hopper, f === 2 || f === 3 ? 3 : f ^ 1);
    return true;
  }
});
RS_RECIPE_HOOKS.push(() => {
  shaped(["PPP", "CIC", "CRC"], { P: "#planks", C: "#stone_mat", I: "iron_ingot", R: "redstone" }, "piston");
  shaped(["S", "P"], { S: "slime_ball", P: "piston" }, "sticky_piston");
  shaped(["CCC", "CBC", "CRC"], { C: "#stone_mat", B: "bow", R: "redstone" }, "dispenser");
  shaped(["CCC", "C C", "CRC"], { C: "#stone_mat", R: "redstone" }, "dropper");
  shaped(["I I", "ICI", " I "], { I: "iron_ingot", C: "chest" }, "hopper");
});
;
"use strict";
const RS_DOOR_WOODS = {
  oak: { zh: "橡木", lo: "mcl_doors_door_wood_lower", up: "mcl_doors_door_wood_upper", icon: "doors_item_wood", trap: "doors_trapdoor" },
  birch: { zh: "白桦木", lo: "mcl_doors_door_birch_lower", up: "mcl_doors_door_birch_upper", icon: "mcl_doors_door_birch", trap: "mcl_doors_trapdoor_birch" },
  spruce: { zh: "云杉木", lo: "mcl_doors_door_spruce_lower", up: "mcl_doors_door_spruce_upper", icon: "mcl_doors_door_spruce", trap: "mcl_doors_trapdoor_spruce" },
  cherry: { zh: "樱花木", lo: "mcl_cherry_blossom_door_bottom", up: "mcl_cherry_blossom_door_top", icon: "mcl_cherry_blossom_door_inv", trap: "mcl_cherry_blossom_trapdoor" },
  pale_oak: { zh: "苍白橡木", recolor: "pale_oak_planks" },
  poplar: { zh: "杨木", recolor: "poplar_planks" }
};
const DT = 3 / 16;
function rsPanel(sf, y0, y1) {
  switch (sf) {
    case 0:
      return [1 - DT, y0, 0, 1, y1, 1];
    case 1:
      return [0, y0, 0, DT, y1, 1];
    case 4:
      return [0, y0, 1 - DT, 1, y1, 1];
    default:
      return [0, y0, 0, 1, y1, DT];
  }
}
function rsDoorSound(iron, open, x, y, z, pitch) {
  rsSound(
    iron ? open ? "doors_steel_door_open" : "doors_steel_door_close" : open ? "doors_door_open" : "doors_door_close",
    x,
    y,
    z,
    0.8,
    pitch || 1,
    (pos) => game.audio.noiseHit(open ? 500 : 350, 1.5, 0.25, 0.4, "bandpass", pos)
  );
}
function rsDoorSide(m) {
  const h = m & 3;
  if (!(m & 4)) return H_FACE[h] ^ 1;
  return H_FACE[h + (m & 16 ? 1 : 3) & 3];
}
function rsDoorSet(world, x, ly, z, m) {
  world.setMeta(x, ly, z, m & ~8);
  world.setMeta(x, ly + 1, z, m | 8);
}
function rsDoorHandler(iron) {
  return {
    pushBreak: true,
    update(world, x, y, z, m, id) {
      const upper = !!(m & 8), ly = upper ? y - 1 : y;
      if (world.getBlock(x, ly, z) !== id || world.getBlock(x, ly + 1, z) !== id || (world.getMeta(x, ly + 1, z) & 8) === 0 || world.getMeta(x, ly, z) & 8) {
        world.setBlock(x, y, z, 0);
        return;
      }
      if (!rsTopSolid(world.getBlock(x, ly - 1, z))) {
        if (!upper) world.breakBlock(x, y, z, true);
        return;
      }
      const lm = world.getMeta(x, ly, z);
      const p = rsInput(world, x, ly, z, false, -1) > 0 || rsInput(world, x, ly + 1, z, false, -1) > 0;
      if (p === !!(lm & 32)) return;
      const open = p, was = !!(lm & 4);
      rsDoorSet(world, x, ly, z, lm & ~(4 | 32) | (open ? 4 : 0) | (p ? 32 : 0));
      if (open !== was) rsDoorSound(iron, open, x, ly, z);
    },
    use: iron ? null : (g, p, hit) => {
      const w = g.world, m = w.getMeta(hit.x, hit.y, hit.z), ly = m & 8 ? hit.y - 1 : hit.y;
      const lm = w.getMeta(hit.x, ly, hit.z) ^ 4;
      rsDoorSet(w, hit.x, ly, hit.z, lm);
      rsDoorSound(false, !!(lm & 4), hit.x, ly, hit.z);
      return true;
    }
  };
}
function rsPlaceDoor(name, iron) {
  return (ctx) => {
    const { world, x, y, z, p, hit } = ctx;
    if (ctx.t.face !== 2) return true;
    if (y + 1 >= CH || !rsTopSolid(world.getBlock(x, y - 1, z))) return true;
    const above = world.getBlock(x, y + 1, z);
    if (above && !BLOCKS[above].replaceable) return true;
    const id = B[name], h = rsYawH(p);
    const L = DIRS[H_FACE[h + 3 & 3]];
    let right = false;
    const ln = world.getBlock(x + L[0], y, z + L[2]);
    if (ln === id && !(world.getMeta(x + L[0], y, z + L[2]) & 16)) right = true;
    else if (hit.p) {
      const off = (hit.p[0] - (x + 0.5)) * L[0] + (hit.p[2] - (z + 0.5)) * L[2];
      right = off < -0.05;
    }
    const m = h | (right ? 16 : 0);
    const bx = collisionBoxes(id, m, null) || [];
    if (rsEntityBlocks(ctx.g, x, y, z, bx) || rsEntityBlocks(ctx.g, x, y + 1, z, bx)) return true;
    world.setBlock(x, y + 1, z, id, m | 8, { noUpdate: true });
    world.setBlock(x, y, z, id, m, { noUpdate: true });
    rsUpdateCells(world, [[x, y, z], [x, y + 1, z]]);
    ctx.g.audio.placeSound(id);
    p.consume();
    return true;
  };
}
function rsDefDoor(name, zh, lo, up, opts, iron, icon) {
  rsDefine(name, zh, Object.assign({
    shape: "boxes",
    solid: true,
    opaque: false,
    render: "cutout",
    tex: lo,
    noItem: true,
    drop: name,
    texNames: [lo, up],
    boxes(meta) {
      const t = TEX[meta & 8 ? up : lo];
      return [rsPanel(rsDoorSide(meta), 0, 1).concat([{ tex: () => t }])];
    }
  }, opts), rsDoorHandler(iron), {
    itemDef: { stack: 64 },
    flat: false,
    icon,
    place: rsPlaceDoor(name, iron),
    iconFn: icon ? null : () => rsPackCanvas("doors_item_wood", rsAvgColorLater(opts.recolorFrom))
  });
}
function rsAvgColorLater(texName) {
  return texName ? rsAvgColor(texName) : null;
}
function rsTrapHandler(iron) {
  return {
    update(world, x, y, z, m) {
      const p = rsInput(world, x, y, z, false, -1) > 0;
      if (p === !!(m & 16)) return;
      const was = !!(m & 4);
      world.setMeta(x, y, z, m & ~(4 | 16) | (p ? 4 | 16 : 0));
      if (p !== was) rsDoorSound(iron, p, x, y, z, 1.15);
    },
    use: iron ? null : (g, p, hit) => {
      const w = g.world, m = w.getMeta(hit.x, hit.y, hit.z) ^ 4;
      w.setMeta(hit.x, hit.y, hit.z, m);
      rsDoorSound(false, !!(m & 4), hit.x, hit.y, hit.z, 1.15);
      return true;
    }
  };
}
function rsTrapBoxes(meta, t) {
  const ext = { tex: () => TEX[t] };
  if (meta & 4) return [rsPanel(H_FACE[meta & 3] ^ 1, 0, 1).concat([ext])];
  return [meta & 8 ? [0, 1 - DT, 0, 1, 1, 1, ext] : [0, 0, 0, 1, DT, 1, ext]];
}
function rsPlaceTrap(name) {
  return (ctx) => {
    const { t, p, hit } = ctx;
    let h, top;
    if (t.face === 2) {
      h = rsYawH(p) + 2 & 3;
      top = false;
    } else if (t.face === 3) {
      h = rsYawH(p) + 2 & 3;
      top = true;
    } else {
      h = FACE_H[t.face];
      top = hit.p ? hit.p[1] - ctx.y > 0.5 : false;
    }
    rsPut(ctx, B[name], h | (top ? 8 : 0));
    return true;
  };
}
function rsDefTrap(name, zh, tex, opts, iron) {
  rsDefine(name, zh, Object.assign({
    shape: "boxes",
    solid: true,
    opaque: false,
    render: "cutout",
    tex,
    boxes(meta) {
      return rsTrapBoxes(meta, tex);
    }
  }, opts), rsTrapHandler(iron), { flat: true, iconFn: "plate", iconTex: tex, place: rsPlaceTrap(name) });
}
function rsGateBoxes(meta, tex) {
  const h = meta & 3, open = !!(meta & 4), e = { tex: () => TEX[tex] };
  const b = [px16b([0, 5, 7, 2, 16, 9, e]), px16b([14, 5, 7, 16, 16, 9, e])];
  if (!open) {
    b.push(px16b([2, 6, 7, 14, 9, 9, e]), px16b([2, 12, 7, 14, 15, 9, e]), px16b([6, 9, 7, 8, 12, 9, e]), px16b([8, 9, 7, 10, 12, 9, e]));
  } else {
    for (const x0 of [0, 14]) b.push(px16b([x0, 6, 1, x0 + 2, 9, 7, e]), px16b([x0, 12, 1, x0 + 2, 15, 7, e]), px16b([x0, 9, 1, x0 + 2, 12, 3, e]));
  }
  return b.map((q) => rsBoxH(q, h));
}
function rsGateHandler() {
  return {
    update(world, x, y, z, m) {
      const p = rsInput(world, x, y, z, false, -1) > 0;
      if (p === !!(m & 8)) return;
      const was = !!(m & 4);
      world.setMeta(x, y, z, m & ~(4 | 8) | (p ? 4 | 8 : 0));
      if (p !== was) rsSound(p ? "doors_fencegate_open" : "doors_fencegate_close", x, y, z, 0.8, 1);
    },
    use(g, p, hit) {
      const w = g.world;
      let m = w.getMeta(hit.x, hit.y, hit.z);
      const opening = !(m & 4), ph = rsYawH(p);
      if (opening && (m & 3 ^ 2) === ph) m = m & ~3 | ph;
      m ^= 4;
      w.setMeta(hit.x, hit.y, hit.z, m);
      rsSound(m & 4 ? "doors_fencegate_open" : "doors_fencegate_close", hit.x, hit.y, hit.z, 0.8, 1);
      return true;
    }
  };
}
function rsGateIcon(tex) {
  return () => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = IS;
    const ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const tc = tileCanvas(TEX[tex]);
    const r = (x, y, w, h) => ctx.drawImage(tc, x / 3, y / 3, w / 3, h / 3, x, y, w, h);
    r(4, 6, 6, 38);
    r(38, 6, 6, 38);
    r(10, 12, 28, 8);
    r(10, 30, 28, 8);
    r(20, 20, 8, 10);
    ctx.fillStyle = "rgba(0,0,0,.25)";
    ctx.fillRect(4, 42, 6, 2);
    ctx.fillRect(38, 42, 6, 2);
    return cv;
  };
}
for (const w in RS_DOOR_WOODS) {
  const d = RS_DOOR_WOODS[w];
  const lo = d.lo || "rs_door_" + w + "_lower", up = d.up || "rs_door_" + w + "_upper", trap = d.trap || "rs_trap_" + w;
  const wopt = { hard: 3, tool: "axe", fuel: 300 };
  rsDefDoor(w + "_door", d.zh + "门", lo, up, Object.assign({ recolorFrom: d.recolor }, wopt), false, d.icon);
  rsDefTrap(w + "_trapdoor", d.zh + "活板门", trap, wopt, false);
  rsDefine(w + "_fence_gate", d.zh + "栅栏门", {
    shape: "boxes",
    solid: true,
    opaque: false,
    render: "cutout",
    hard: 2,
    tool: "axe",
    fuel: 300,
    tex: w + "_planks",
    fenceGate: true,
    tall: true,
    boxes(meta) {
      return rsGateBoxes(meta, w + "_planks");
    },
    collide(meta) {
      return meta & 4 ? null : [rsBoxH([0, 0, 6 / 16, 1, 1.5, 10 / 16], meta & 3)];
    }
  }, rsGateHandler(), { flat: true, iconFn: rsGateIcon(w + "_planks"), place(ctx) {
    rsPut(ctx, B[w + "_fence_gate"], rsYawH(ctx.p));
    return true;
  } });
}
rsDefDoor("iron_door", "铁门", "mcl_doors_door_iron_lower", "mcl_doors_door_iron_upper", { hard: 5, tool: "pickaxe", tier: 1, sound: "metal" }, true, "doors_item_steel");
rsDefTrap("iron_trapdoor", "铁活板门", "doors_trapdoor_steel", { hard: 5, tool: "pickaxe", tier: 1, sound: "metal" }, true);
RS_TEX_HOOKS.push(() => {
  for (const w in RS_DOOR_WOODS) {
    const d = RS_DOOR_WOODS[w];
    if (!d.recolor) continue;
    const col = rsAvgColor(d.recolor);
    const mk = (name, src, fb) => defTex(name, (p) => {
      const px2 = rsRecolorPix(src, col);
      if (px2) p.d.set(px2);
      else fb(p);
    });
    mk("rs_door_" + w + "_lower", "mcl_doors_door_wood_lower", (p) => p.fill(col.concat([255]), 0.08));
    mk("rs_door_" + w + "_upper", "mcl_doors_door_wood_upper", (p) => {
      p.fill(col.concat([255]), 0.08);
      p.rect(4, 3, 8, 5, [0, 0, 0, 0]);
    });
    mk("rs_trap_" + w, "doors_trapdoor", (p) => {
      p.fill(col.concat([255]), 0.08);
    });
  }
});
RS_RECIPE_HOOKS.push(() => {
  for (const w in RS_DOOR_WOODS) {
    const P = w + "_planks";
    shaped(["PP", "PP", "PP"], { P }, w + "_door", 3);
    shaped(["PPP", "PPP"], { P }, w + "_trapdoor", 2);
    shaped(["SPS", "SPS"], { S: "stick", P }, w + "_fence_gate");
  }
  shaped(["II", "II", "II"], { I: "iron_ingot" }, "iron_door", 3);
  shaped(["II", "II"], { I: "iron_ingot" }, "iron_trapdoor");
});
;
"use strict";
(() => {
  const has = (n) => B[n] !== void 0;
  const R = (a, b) => a + Math.random() * (b - a);
  const TORCH_TOP = [[0.5, 0.7, 0.5], [1.5 / 16, 0.9, 0.5], [14.5 / 16, 0.9, 0.5], [0.5, 0.9, 1.5 / 16], [0.5, 0.9, 14.5 / 16]];
  const FRONT = [[0, 0, 1], [-1, 0, 0], [0, 0, -1], [1, 0, 0]];
  const pending = [], handlers = {};
  let built = false;
  const on = (name, fn) => pending.push([name, fn]);
  on("torch", (P, w, x, y, z, m) => {
    const t = TORCH_TOP[m & 7] || TORCH_TOP[0];
    P.spawn("smoke", x + t[0], y + t[1] + 0.05, z + t[2], 0, 0.15, 0, { color: [60, 60, 60], life: R(0.8, 1.6), size: 0.12, drag: 0.5, grav: -0.3 });
    P.spawn("flame", x + t[0], y + t[1], z + t[2], 0, 0, 0, { life: R(0.4, 0.9), size: 0.1, drag: 3 });
  });
  on("redstone_torch", (P, w, x, y, z, m) => {
    if (Math.random() > 0.3) return;
    const t = TORCH_TOP[m & 7] || TORCH_TOP[0];
    P.spawn("generic", x + t[0] + R(-0.1, 0.1), y + t[1] + R(-0.05, 0.1), z + t[2] + R(-0.1, 0.1), 0, 0.1, 0, { color: [255, 30, 20], life: R(0.5, 1), size: 0.08, glow: true });
  });
  on("lava", (P, w, x, y, z) => {
    if (w.getBlock(x, y + 1, z) !== 0 || Math.random() > 0.01) return;
    for (let i = 0; i < 3; i++) P.spawn("lava", x + Math.random(), y + 1, z + Math.random(), R(-1, 1), R(2, 4), R(-1, 1), { life: R(0.8, 1.6), size: R(0.12, 0.22), grav: 9, drag: 0.2 });
    if (Math.random() < 0.3 && game) game.audio.play("fizz", new THREE.Vector3(x + 0.5, y + 1, z + 0.5));
  });
  const fire = (P, w, x, y, z) => {
    if (Math.random() < 0.3) P.spawn("smoke", x + Math.random(), y + R(0.5, 1), z + Math.random(), 0, 0.4, 0, { color: [50, 50, 50], life: R(1, 2), size: R(0.3, 0.5), grav: -0.5 });
  };
  on("fire", fire);
  on("soul_fire", fire);
  on("lit_furnace", (P, w, x, y, z, m) => {
    if (Math.random() > 0.3) return;
    const f = FRONT[m & 3], s = R(-0.3, 0.3);
    const px2 = x + 0.5 + f[0] * 0.52 + (f[2] ? s : 0), pz = z + 0.5 + f[2] * 0.52 + (f[0] ? s : 0), py = y + R(0, 0.4);
    P.spawn("smoke", px2, py, pz, 0, 0.1, 0, { color: [60, 60, 60], life: R(0.8, 1.5), size: 0.12, grav: -0.3 });
    P.spawn("flame", px2, py, pz, 0, 0, 0, { life: R(0.4, 0.8), size: 0.1, drag: 3 });
  });
  on("nether_portal", (P, w, x, y, z) => {
    for (let i = 0; i < 4; i++) {
      const s = Math.random() < 0.5 ? -1 : 1;
      P.spawn(
        "portal",
        x + Math.random(),
        y + Math.random(),
        z + Math.random(),
        R(-0.5, 0.5) * s,
        R(-0.5, 0.5),
        R(-0.5, 0.5) * s,
        { color: [R(150, 230), R(40, 90), 230], life: R(0.6, 1.4), size: R(0.08, 0.16), glow: true, drag: 0.8 }
      );
    }
  });
  on("end_rod", (P, w, x, y, z) => {
    if (Math.random() < 0.2) P.spawn("end_rod", x + 0.5 + R(-0.2, 0.2), y + R(0.2, 0.9), z + 0.5 + R(-0.2, 0.2), R(-0.1, 0.1), R(-0.1, 0.1), R(-0.1, 0.1), { life: R(1, 2), size: 0.12, drag: 0.5 });
  });
  on("campfire", (P, w, x, y, z) => {
    if (Math.random() < 0.2) P.spawn("big_smoke", x + 0.5 + R(-0.3, 0.3), y + 0.5, z + 0.5 + R(-0.3, 0.3), 0, R(0.8, 1.2), 0, { color: [200, 200, 200], alpha: 0.9, life: R(4, 7), size: R(0.6, 0.9), drag: 0.05, fade: true });
  });
  on("cherry_leaves", (P, w, x, y, z) => {
    if (w.getBlock(x, y - 1, z) === 0 && Math.random() < 0.08) P.spawn("cherry", x + Math.random(), y - 0.05, z + Math.random(), R(-0.3, 0.3), -0.4, R(-0.3, 0.3), { life: R(4, 7), size: 0.12, grav: 0.4, drag: 0.6 });
  });
  on("crying_obsidian", (P, w, x, y, z) => {
    if (w.getBlock(x, y - 1, z) === 0 && Math.random() < 0.1) P.spawn("drip", x + R(0.1, 0.9), y - 0.05, z + R(0.1, 0.9), 0, 0, 0, { color: [140, 40, 230], life: 2, size: 0.1, grav: 4, glow: true });
  });
  on("water", (P, w, x, y, z) => {
    if (Math.random() > 0.05) return;
    const below = w.getBlock(x, y - 1, z);
    if (!below || !BLOCKS[below].solid) return;
    if (w.getBlock(x, y - 2, z) !== 0) return;
    P.spawn("drip", x + R(0.1, 0.9), y - 1.05, z + R(0.1, 0.9), 0, 0, 0, { color: [60, 90, 230], life: 2, size: 0.1, grav: 6 });
  });
  FEATURES.push({
    frame(g, dt) {
      const w = g.world, P = g.particles;
      if (!w || !P || !P.spawn || g.state === "title") return;
      if (!built) {
        built = true;
        for (const [name, fn] of pending) if (has(name)) handlers[B[name]] = fn;
      }
      const c = g.player.pos, cx = Math.floor(c.x), cy = Math.floor(c.y), cz = Math.floor(c.z);
      const n = Math.min(1500, Math.round(1334 * 20 * dt));
      for (let i = 0; i < n; i++) {
        const r = i & 1 ? 32 : 16;
        const x = cx + Math.floor(Math.random() * r) - Math.floor(Math.random() * r);
        const y = cy + Math.floor(Math.random() * r) - Math.floor(Math.random() * r);
        const z = cz + Math.floor(Math.random() * r) - Math.floor(Math.random() * r);
        if (y < 0 || y >= CH) continue;
        const id = w.getBlock(x, y, z);
        const h = handlers[id];
        if (h) h(P, w, x, y, z, w.getMeta(x, y, z));
      }
    }
  });
})();
;
"use strict";
const MC_GEO = /* @__PURE__ */ new Map();
const MC_TEX = /* @__PURE__ */ new Map();
function mcFaceRects(u, v, w, h, d) {
  return [
    [u + d + w, v + d, d, h],
    [u, v + d, d, h],
    [u + d, v, w, d],
    [u + d + w, v, w, d],
    [u + d, v + d, w, h],
    [u + d + d + w, v + d, w, h]
  ];
}
function mcBoxGeo(tw, th, u, v, w, h, d, g, mirror, faces) {
  const key = [tw, th, u, v, w, h, d, g || 0, mirror ? 1 : 0, faces ? JSON.stringify(faces) : ""].join(",");
  let geo = MC_GEO.get(key);
  if (geo) return geo;
  const gi = g || 0;
  geo = new THREE.BoxGeometry(Math.max(w + gi * 2, 0) / 16, Math.max(h + gi * 2, 0) / 16, Math.max(d + gi * 2, 0) / 16);
  const r = mcFaceRects(u, v, w, h, d);
  if (mirror) {
    const t = r[0];
    r[0] = r[1];
    r[1] = t;
  }
  const uv = geo.attributes.uv;
  for (let f = 0; f < 6; f++) {
    const custom = faces && faces[f];
    const [x, y, fw, fh] = custom || r[f];
    let u0 = x / tw, u1 = (x + fw) / tw;
    let vt = 1 - y / th, vb = 1 - (y + fh) / th;
    if (mirror && !custom) {
      const t = u0;
      u0 = u1;
      u1 = t;
    }
    if (f === 3 && !custom) {
      const t = vt;
      vt = vb;
      vb = t;
    }
    uv.setXY(f * 4, u0, vt);
    uv.setXY(f * 4 + 1, u1, vt);
    uv.setXY(f * 4 + 2, u0, vb);
    uv.setXY(f * 4 + 3, u1, vb);
  }
  MC_GEO.set(key, geo);
  return geo;
}
function mcCanvasTex(cv) {
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  return t;
}
function mcTex(name) {
  const t = typeof packTexture === "function" ? packTexture(name) : null;
  if (t) return t;
  if (!MC_TEX.has("_missing")) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 4;
    const c = cv.getContext("2d");
    c.fillStyle = "#8a8a8a";
    c.fillRect(0, 0, 4, 4);
    c.fillStyle = "#6a6a6a";
    c.fillRect(0, 0, 2, 2);
    c.fillRect(2, 2, 2, 2);
    MC_TEX.set("_missing", mcCanvasTex(cv));
  }
  return MC_TEX.get("_missing");
}
function mcTintTex(name, rgb) {
  const key = name + "#" + rgb.join(",");
  if (MC_TEX.has(key)) return MC_TEX.get(key);
  const src = typeof packCanvas === "function" ? packCanvas(name) : null;
  if (!src) return mcTex(name);
  const cv = document.createElement("canvas");
  cv.width = src.width;
  cv.height = src.height;
  const c = cv.getContext("2d");
  c.drawImage(src, 0, 0);
  const im = c.getImageData(0, 0, cv.width, cv.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = d[i] * rgb[0] / 255;
    d[i + 1] = d[i + 1] * rgb[1] / 255;
    d[i + 2] = d[i + 2] * rgb[2] / 255;
  }
  c.putImageData(im, 0, 0);
  const t = mcCanvasTex(cv);
  MC_TEX.set(key, t);
  return t;
}
class MCModel {
  constructor(tw, th, tex, small) {
    this.tw = tw;
    this.th = th;
    this.root = new THREE.Group();
    this.base = new THREE.Group();
    this.root.add(this.base);
    this.mats = [];
    this.P = { legs: [], arms: [] };
    this.meshes = [];
    this.mat = this.material(tex);
    this.small = !!small;
  }
  // o.glow：不受光照（不进 mats）；o.over：叠加层（多边形偏移防 z 冲突）；o.blend：半透明
  material(tex, o) {
    o = o || {};
    const m = new THREE.MeshBasicMaterial({ map: tex, alphaTest: o.blend ? 0.02 : 0.5, transparent: !!o.blend, depthWrite: !o.blend });
    if (o.over) {
      m.polygonOffset = true;
      m.polygonOffsetFactor = -1;
      m.polygonOffsetUnits = -4;
    }
    if (!o.glow) this.mats.push(m);
    return m;
  }
  // cubes: [u, v, x, y, z, w, h, d, {g 膨胀, m 镜像, mat, faces, tw, th}]
  part(parent2, pivot2, rot, cubes, mat) {
    const gp = new THREE.Group();
    gp.rotation.order = "ZYX";
    const p = pivot2 || [0, 0, 0];
    gp.position.set(p[0] / 16, ((parent2 ? 0 : 24) - p[1]) / 16, -p[2] / 16);
    if (rot) mcRot(gp, rot[0], rot[1], rot[2]);
    for (const c of cubes || []) this.cube(gp, c, mat);
    (parent2 || this.base).add(gp);
    return gp;
  }
  cube(gp, c, mat) {
    const [u, v, x, y, z, w, h, d] = c, o = c[8] || {};
    const geo = mcBoxGeo(o.tw || this.tw, o.th || this.th, u, v, w, h, d, o.g, o.m, o.faces);
    const mesh = new THREE.Mesh(geo, o.mat || mat || this.mat);
    mesh.position.set((x + w / 2) / 16, -(y + h / 2) / 16, -(z + d / 2) / 16);
    gp.add(mesh);
    this.meshes.push(mesh);
    return mesh;
  }
  // 给一组网格叠一层同几何体的贴图（职业服装、发光眼睛、鞍）
  overlay(meshes, mat) {
    const out = [];
    for (const m of meshes) {
      const o = new THREE.Mesh(m.geometry, mat);
      m.add(o);
      out.push(o);
    }
    return out;
  }
  done(tick, extra) {
    if (this.small) this.root.scale.setScalar(0.5);
    const r = { root: this.root, mats: this.mats, P: this.P };
    if (tick) r.tick = tick;
    if (extra) Object.assign(r, extra);
    return r;
  }
}
function mcRot(g, x, y, z) {
  g.rotation.set(x || 0, -(y || 0), -(z || 0), "ZYX");
}
function mcWrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
function mcLook(mob, head, dt, range, maxYaw, baseX) {
  const pl = mob.game && mob.game.player;
  let ty = 0, tp = 0;
  if (pl && pl.alive !== false) {
    const dx = pl.pos.x - mob.pos.x, dz = pl.pos.z - mob.pos.z, d = Math.hypot(dx, dz);
    if (d < (range || 8) && d > 0.01) {
      ty = mcWrap(Math.atan2(dx, dz) - mob.yaw);
      const lim = maxYaw || 1.2;
      if (Math.abs(ty) > lim * 1.6) ty = 0;
      else ty = Math.max(-lim, Math.min(lim, ty));
      tp = Math.max(-0.7, Math.min(0.7, Math.atan2(pl.pos.y + 1.62 - (mob.pos.y + mob.h * 0.85), d)));
    }
  }
  const k = Math.min(1, dt * 6);
  head.rotation.y += (ty - head.rotation.y) * k;
  head.rotation.x += ((baseX || 0) - tp - head.rotation.x) * k;
}
function mcBaby(P, mob, s) {
  if (P.head) P.head.scale.setScalar(mob.small ? s || 1.5 : 1);
}
function mcFullbright(mats, mob) {
  if (!(mob.hurtTime > 0.2)) for (const m of mats) m.color.setRGB(1, 1, 1);
}
function mcPaintBox(ctx, u, v, w, h, d, pick) {
  for (const [x, y, fw, fh] of mcFaceRects(u, v, w, h, d))
    for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) {
      ctx.fillStyle = pick(i, j);
      ctx.fillRect(x + i, y + j, 1, 1);
    }
}
function mcPalette(cols, r) {
  return () => {
    const c = cols[Math.floor(r() * cols.length)];
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  };
}
function creeperTex() {
  if (PACK_IMG.mobs_mc_creeper) return packTexture("mobs_mc_creeper");
  if (MC_TEX.has("creeper")) return MC_TEX.get("creeper");
  const cv = document.createElement("canvas");
  cv.width = 64;
  cv.height = 32;
  const ctx = cv.getContext("2d"), r = mulberry32(5150);
  const pick = mcPalette([[94, 196, 84], [80, 176, 70], [110, 212, 98], [60, 150, 54], [70, 160, 62], [150, 222, 140], [94, 196, 84]], r);
  mcPaintBox(ctx, 0, 0, 8, 8, 8, pick);
  mcPaintBox(ctx, 16, 16, 8, 12, 4, pick);
  mcPaintBox(ctx, 0, 16, 4, 6, 4, pick);
  ctx.fillStyle = "#0b0b0b";
  for (const [x, y, w, h] of [[1, 2, 2, 2], [5, 2, 2, 2], [3, 4, 2, 3], [2, 5, 1, 3], [5, 5, 1, 3]]) ctx.fillRect(8 + x, 8 + y, w, h);
  ctx.fillStyle = "#1e3a1a";
  ctx.fillRect(9, 10, 1, 1);
  ctx.fillRect(14, 10, 1, 1);
  const t = mcCanvasTex(cv);
  MC_TEX.set("creeper", t);
  return t;
}
function blazeTex() {
  if (MC_TEX.has("blaze")) return MC_TEX.get("blaze");
  const cv = document.createElement("canvas");
  cv.width = 64;
  cv.height = 32;
  const ctx = cv.getContext("2d"), r = mulberry32(7331);
  const px2 = (x, y, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, 1, 1);
  };
  const rgb = (c, f) => `rgb(${Math.min(255, c[0] * f) | 0},${Math.min(255, c[1] * f) | 0},${Math.min(255, c[2] * f) | 0})`;
  const YEL = [252, 206, 58], ORA = [232, 136, 24], HI = [255, 238, 140];
  const face = (u, v, w, h, topBright) => {
    const blot = [];
    for (let i = 0; i < Math.max(2, w * h / 12); i++) blot.push([r() * w, r() * h, 0.8 + r() * 1.3]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let c = YEL, f = topBright ? 1.08 - y / h * 0.28 : 0.92;
      for (const [bx, by, br] of blot) if (Math.hypot(x + 0.5 - bx, y + 0.5 - by) < br) {
        c = ORA;
        break;
      }
      if (r() < 0.06) c = HI;
      px2(u + x, v + y, rgb(c, f * (0.94 + r() * 0.1)));
    }
  };
  face(8, 0, 8, 8, false);
  face(16, 0, 8, 8, false);
  face(0, 8, 8, 8, true);
  face(8, 8, 8, 8, true);
  face(16, 8, 8, 8, true);
  face(24, 8, 8, 8, true);
  const fx = 8, fy = 8;
  for (let x = 0; x < 8; x++) px2(fx + x, fy + 2, x === 3 || x === 4 ? rgb(ORA, 0.8) : "#5a2c06");
  for (const ex of [1, 5]) {
    px2(fx + ex, fy + 3, "#120800");
    px2(fx + ex + 1, fy + 3, "#120800");
    px2(fx + ex, fy + 4, "#2a1404");
    px2(fx + ex + 1, fy + 4, "#2a1404");
  }
  px2(fx + 2, fy + 3, "#ffd84a");
  px2(fx + 5, fy + 3, "#ffd84a");
  for (let x = 2; x < 6; x++) px2(fx + x, fy + 6, "#4a2206");
  px2(fx + 1, fy + 6, rgb(ORA, 0.7));
  px2(fx + 6, fy + 6, rgb(ORA, 0.7));
  const rodPx = (u, v, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const band = y % 3 === 2;
      px2(u + x, v + y, band ? r() < 0.5 ? "#b0600e" : "#c8741a" : y < 2 ? "#fff0a0" : r() < 0.5 ? "#ffd23c" : "#f6b42a");
    }
  };
  rodPx(2, 16, 2, 2);
  rodPx(4, 16, 2, 2);
  for (let i = 0; i < 4; i++) rodPx(i * 2, 18, 2, 8);
  const t = mcCanvasTex(cv);
  MC_TEX.set("blaze", t);
  return t;
}
function mcHumanoid(tex, tw, th, small, o) {
  o = o || {};
  const M = new MCModel(tw, th, tex, small);
  const limb = o.limb || 4, slim = limb === 2;
  M.P.head = M.part(null, [0, 0, 0], null, [[0, 0, -4, -8, -4, 8, 8, 8], [32, 0, -4, -8, -4, 8, 8, 8, { g: 0.5 }]]);
  M.P.body = M.part(null, [0, 0, 0], null, [[16, 16, -4, 0, -2, 8, 12, 4]].concat(o.layer2 ? [[16, 32, -4, 0, -2, 8, 12, 4, { g: 0.25 }]] : []));
  const ar = slim ? [-1, -2, -1, 2, 12, 2] : [-3, -2, -2, 4, 12, 4], al = slim ? [-1, -2, -1, 2, 12, 2] : [-1, -2, -2, 4, 12, 4];
  const lg = slim ? [-1, 0, -1, 2, 12, 2] : [-2, 0, -2, 4, 12, 4];
  const lx = slim ? 2 : 1.9;
  let rArm, lArm, rLeg, lLeg;
  if (o.layer2) {
    rArm = M.part(null, [-5, 2, 0], null, [[40, 16, ...ar], [40, 32, ...ar, { g: 0.25 }]]);
    lArm = M.part(null, [5, 2, 0], null, [[32, 48, ...al], [48, 48, ...al, { g: 0.25 }]]);
    rLeg = M.part(null, [-lx, 12, 0], null, [[0, 16, ...lg], [0, 32, ...lg, { g: 0.25 }]]);
    lLeg = M.part(null, [lx, 12, 0], null, [[16, 48, ...lg], [0, 48, ...lg, { g: 0.25 }]]);
  } else {
    rArm = M.part(null, [-5, 2, 0], null, [[40, 16, ...ar]]);
    lArm = M.part(null, [5, 2, 0], null, [[40, 16, ...slim ? al : [-1, -2, -2, 4, 12, 4], { m: true }]]);
    rLeg = M.part(null, [-lx, 12, 0], null, [[0, 16, ...lg]]);
    lLeg = M.part(null, [lx, 12, 0], null, [[0, 16, ...lg, { m: true }]]);
  }
  M.P.legs = [rLeg, lLeg];
  M.P.arms = [lArm, rArm];
  M.armL = lArm;
  M.armR = rArm;
  return M;
}
MODELS.steve = (small) => {
  var _a;
  const M = mcHumanoid(mcTex("character"), 64, ((_a = PACK_IMG.character) == null ? void 0 : _a.h) || 32, small);
  return M.done();
};
function zombieTick(M, extraTick) {
  const { armL, armR, P } = M;
  P.arms = [];
  return (dt, mob, sp) => {
    const t = mob.age * 2, bob = Math.sin(t) * 0.05;
    const atk = mob.attackCd > 0.6 ? Math.sin((1 - mob.attackCd) * Math.PI * 2.5) * 0.4 : 0;
    mcRot(armR, -Math.PI / 2 + bob - atk, -0.1, 0.05 + Math.cos(t) * 0.05);
    mcRot(armL, -Math.PI / 2 - bob - atk, 0.1, -0.05 - Math.cos(t) * 0.05);
    mcLook(mob, P.head, dt, 16, 1.2);
    mcBaby(P, mob);
    if (extraTick) extraTick(dt, mob, sp);
  };
}
MODELS.zombie = (small) => {
  const M = mcHumanoid(mcTex("mobs_mc_zombie"), 64, 64, small);
  return M.done(zombieTick(M));
};
function skeletonModel(tex, small, scale) {
  const M = mcHumanoid(mcTex(tex), 64, 32, small, { limb: 2 });
  if (scale) {
    M.base.scale.setScalar(scale);
  }
  const { armL, armR, P } = M;
  return M.done((dt, mob) => {
    const pl = mob.game.player;
    const aim = mob.def && mob.def.hostile && pl && pl.alive !== false && pl.mode === "survival" && mob.distTo(pl) < 15;
    mcLook(mob, P.head, dt, aim ? 16 : 8, 1.2);
    if (aim && mob.def.ranged) {
      const hy = -P.head.rotation.y, hx = P.head.rotation.x;
      mcRot(armR, -Math.PI / 2 + hx, -0.1 + hy, 0);
      mcRot(armL, -Math.PI / 2 + hx, 0.1 + hy + 0.4, 0);
    } else if (aim) {
      const atk = mob.attackCd > 0.6 ? Math.sin((1 - mob.attackCd) * Math.PI * 2.5) : 0;
      mcRot(armR, P.legs[0].rotation.x - atk * 1.6, 0, 0);
      mcRot(armL, P.legs[1].rotation.x * -1, 0, 0);
    } else {
      mcRot(armL, P.legs[0].rotation.x, 0, 0);
      mcRot(armR, P.legs[1].rotation.x, 0, 0);
    }
    mcBaby(P, mob);
  });
}
MODELS.skeleton = (small) => skeletonModel("mobs_mc_skeleton", small);
MODELS.wither_skeleton = (small) => skeletonModel("mobs_mc_wither_skeleton", small, 1.2);
function piglinModel(tex, small, zombified) {
  const M = new MCModel(64, 64, mcTex(tex), small);
  const P = M.P;
  P.head = M.part(null, [0, 0, 0], null, [
    [0, 0, -5, -8, -4, 10, 8, 8],
    [31, 1, -2, -4, -5, 4, 4, 1],
    [2, 4, 2, -2, -5, 1, 2, 1],
    [2, 0, -3, -2, -5, 1, 2, 1]
  ]);
  const earL = M.part(P.head, [4.5, -6, 0], [0, 0, -Math.PI / 6], [[51, 6, 0, 0, -2, 1, 5, 4]]);
  const earR = M.part(P.head, [-4.5, -6, 0], [0, 0, Math.PI / 6], [[39, 6, -1, 0, -2, 1, 5, 4]]);
  P.body = M.part(null, [0, 0, 0], null, [[16, 16, -4, 0, -2, 8, 12, 4], [16, 32, -4, 0, -2, 8, 12, 4, { g: 0.25 }]]);
  const rArm = M.part(null, [-5, 2, 0], null, [[40, 16, -3, -2, -2, 4, 12, 4], [40, 32, -3, -2, -2, 4, 12, 4, { g: 0.25 }]]);
  const lArm = M.part(null, [5, 2, 0], null, [[32, 48, -1, -2, -2, 4, 12, 4], [48, 48, -1, -2, -2, 4, 12, 4, { g: 0.25 }]]);
  const rLeg = M.part(null, [-1.9, 12, 0], null, [[0, 16, -2, 0, -2, 4, 12, 4], [0, 32, -2, 0, -2, 4, 12, 4, { g: 0.25 }]]);
  const lLeg = M.part(null, [1.9, 12, 0], null, [[16, 48, -2, 0, -2, 4, 12, 4], [0, 48, -2, 0, -2, 4, 12, 4, { g: 0.25 }]]);
  P.legs = [rLeg, lLeg];
  P.arms = [lArm, rArm];
  const arms = P.arms;
  return M.done((dt, mob, sp) => {
    mcLook(mob, P.head, dt, 10, 1.2);
    const f = mob.age * 0.1 * 20 + mob.walkPhase;
    mcRot(earL, 0, 0, -Math.PI / 6 - Math.cos(f * 1.2) * 0.1 * Math.min(1, sp + 0.3));
    mcRot(earR, 0, 0, Math.PI / 6 + Math.cos(f) * 0.1 * Math.min(1, sp + 0.3));
    if (zombified && (mob.angry || mob.angerT > 0)) {
      P.arms = [];
      mcRot(rArm, -Math.PI / 2 + Math.sin(mob.age * 2) * 0.05, -0.1, 0);
      mcRot(lArm, -Math.PI / 2 - Math.sin(mob.age * 2) * 0.05, 0.1, 0);
    } else if (!P.arms.length) P.arms = arms;
    mcBaby(P, mob);
  });
}
MODELS.piglin = (small) => piglinModel("extra_mobs_piglin", small);
MODELS.zombified_piglin = (small) => piglinModel("extra_mobs_zombified_piglin", small, true);
MODELS.enderman = (small) => {
  const M = new MCModel(64, 32, mcTex("mobs_mc_enderman"), small);
  const P = M.P;
  P.head = M.part(null, [0, -13, 0], null, [[0, 0, -4, -8, -4, 8, 8, 8]]);
  const jaw = M.part(null, [0, -13, 0], null, [[0, 16, -4, -8, -4, 8, 8, 8, { g: -0.5 }]]);
  M.overlay([P.head.children[0]], M.material(mcTex("mobs_mc_enderman_eyes"), { glow: true, over: true }));
  P.body = M.part(null, [0, -14, 0], null, [[32, 16, -4, 0, -2, 8, 12, 4]]);
  const rArm = M.part(null, [-5, -12, 0], null, [[56, 0, -1, -2, -1, 2, 30, 2]]);
  const lArm = M.part(null, [5, -12, 0], null, [[56, 0, -1, -2, -1, 2, 30, 2, { m: true }]]);
  const rLeg = M.part(null, [-2, -5, 0], null, [[56, 0, -1, 0, -1, 2, 30, 2]]);
  const lLeg = M.part(null, [2, -5, 0], null, [[56, 0, -1, 0, -1, 2, 30, 2, { m: true }]]);
  P.legs = [rLeg, lLeg];
  P.arms = [lArm, rArm];
  const arms = P.arms, headY = P.head.position.y;
  return M.done((dt, mob, sp) => {
    mcLook(mob, P.head, dt, 12, 1.2);
    const open = mob.angry || mob.screaming || mob.aggro;
    P.head.position.y = headY + (open ? 5 / 16 : 0);
    jaw.rotation.copy(P.head.rotation);
    for (const l of P.legs) l.rotation.x *= 0.5;
    if (mob.carried || mob.carry) {
      P.arms = [];
      mcRot(rArm, -0.5, 0, 0.05);
      mcRot(lArm, -0.5, 0, -0.05);
    } else {
      P.arms = arms;
      for (const a of arms) {
        a.rotation.x *= 0.5;
        a.rotation.y = 0;
        a.rotation.z = 0;
      }
    }
  });
};
function quadLegs(M, uv, box, pts, mirrorLeft) {
  return pts.map((p, i) => M.part(null, p, null, [[uv[0], uv[1], ...box, { m: !!(mirrorLeft && i % 2) }]]));
}
MODELS.pig = (small) => {
  var _a;
  const M = new MCModel(64, ((_a = PACK_IMG.mobs_mc_pig) == null ? void 0 : _a.h) || 32, mcTex("mobs_mc_pig"), small), P = M.P;
  P.head = M.part(null, [0, 12, -6], null, [[0, 0, -4, -4, -8, 8, 8, 8], [16, 16, -2, 0, -9, 4, 3, 1]]);
  P.body = M.part(null, [0, 11, 2], [Math.PI / 2, 0, 0], [[28, 8, -5, -10, -7, 10, 16, 8]]);
  P.legs = quadLegs(M, [0, 16], [-2, 0, -2, 4, 6, 4], [[-3, 18, 7], [3, 18, 7], [-3, 18, -5], [3, 18, -5]]);
  const saddleMat = M.material(mcTex("mobs_mc_pig_saddle"), { over: true });
  const saddle = M.overlay([P.body.children[0], P.head.children[0]], saddleMat);
  return M.done((dt, mob) => {
    mcLook(mob, P.head, dt, 6, 0.9);
    mcBaby(P, mob, 1.6);
    const s = !!mob.saddled;
    for (const o of saddle) o.visible = s;
  });
};
MODELS.cow = (small) => {
  var _a;
  const M = new MCModel(64, ((_a = PACK_IMG.mobs_mc_cow) == null ? void 0 : _a.h) || 32, mcTex("mobs_mc_cow"), small), P = M.P;
  P.head = M.part(null, [0, 4, -8], null, [[0, 0, -4, -4, -6, 8, 8, 6], [22, 0, -5, -5, -4, 1, 3, 1], [22, 0, 4, -5, -4, 1, 3, 1]]);
  P.body = M.part(null, [0, 5, 2], [Math.PI / 2, 0, 0], [[18, 4, -6, -10, -7, 12, 18, 10], [52, 0, -2, 2, -8, 4, 6, 1]]);
  P.legs = quadLegs(M, [0, 16], [-2, 0, -2, 4, 12, 4], [[-4, 12, 7], [4, 12, 7], [-4, 12, -6], [4, 12, -6]], true);
  return M.done((dt, mob) => {
    mcLook(mob, P.head, dt, 6, 0.9);
    mcBaby(P, mob, 1.6);
  });
};
const WOOL_RGB = {
  white: [249, 255, 254],
  orange: [249, 128, 29],
  magenta: [199, 78, 189],
  light_blue: [58, 179, 218],
  yellow: [254, 216, 61],
  lime: [128, 199, 31],
  pink: [243, 139, 170],
  gray: [71, 79, 82],
  light_gray: [157, 157, 151],
  cyan: [22, 156, 156],
  purple: [137, 50, 184],
  blue: [60, 68, 170],
  brown: [131, 84, 50],
  green: [94, 124, 22],
  red: [176, 46, 38],
  black: [29, 29, 33]
};
MODELS.sheep = (small) => {
  const M = new MCModel(64, 32, mcTex("mobs_mc_sheep"), small), P = M.P;
  const furMat = M.material(mcTex("mobs_mc_sheep_fur"));
  P.head = M.part(null, [0, 6, -8], null, [[0, 0, -3, -4, -6, 6, 6, 8]]);
  P.body = M.part(null, [0, 5, 2], [Math.PI / 2, 0, 0], [[28, 8, -4, -10, -7, 8, 16, 6]]);
  P.legs = quadLegs(M, [0, 16], [-2, 0, -2, 4, 12, 4], [[-3, 12, 7], [3, 12, 7], [-3, 12, -5], [3, 12, -5]]);
  const wool2 = [
    M.cube(P.head, [0, 0, -3, -4, -4, 6, 6, 6, { g: 0.6 }], furMat),
    M.cube(P.body, [28, 8, -4, -10, -7, 8, 16, 6, { g: 1.75 }], furMat),
    ...P.legs.map((l) => M.cube(l, [0, 16, -2, 0, -2, 4, 6, 4, { g: 0.5 }], furMat))
  ];
  P.wool = wool2;
  let col = null, grazeT = 0;
  return M.done((dt, mob) => {
    const c = mob.woolColor && WOOL_RGB[mob.woolColor] ? mob.woolColor : "white";
    if (c !== col) {
      col = c;
      furMat.map = c === "white" ? mcTex("mobs_mc_sheep_fur") : mcTintTex("mobs_mc_sheep_fur", WOOL_RGB[c]);
      furMat.needsUpdate = true;
    }
    const v = !mob.sheared;
    for (const w of wool2) w.visible = v;
    if (grazeT > 0) {
      grazeT -= dt;
      P.head.rotation.x += (1 - P.head.rotation.x) * Math.min(1, dt * 8);
      P.head.position.y = (24 - 6) / 16 - Math.min(1, grazeT) * 0.2;
    } else {
      if (Math.random() < dt / 25 && Math.hypot(mob.vel.x, mob.vel.z) < 0.1) grazeT = 2;
      P.head.position.y = (24 - 6) / 16;
      mcLook(mob, P.head, dt, 6, 0.9);
    }
    mcBaby(P, mob, 1.6);
  });
};
MODELS.chicken = (small) => {
  const M = new MCModel(64, 32, mcTex("mobs_mc_chicken"), small), P = M.P;
  P.head = M.part(null, [0, 15, -4], null, [[0, 0, -2, -6, -2, 4, 6, 3], [14, 0, -2, -4, -4, 4, 2, 2], [14, 4, -1, -2, -3, 2, 2, 2]]);
  P.body = M.part(null, [0, 16, 0], [Math.PI / 2, 0, 0], [[0, 9, -3, -4, -3, 6, 8, 6]]);
  const stick = [36, 3, 1, 5], legF = { 0: stick, 1: stick, 4: stick, 5: stick, 2: [36, 3, 1, 1], 3: [36, 7, 1, 1] };
  const toe = { 2: [32, 0, 3, 3], 3: [32, 0, 3, 3] };
  const leg = (x) => M.part(null, [x, 19, 1], null, [[26, 0, 0, 0, -2, 1, 5, 1, { faces: legF }], [26, 0, -1, 4.99, -3, 3, 0, 3, { faces: toe }]]);
  P.legs = [leg(-2), leg(1)];
  const wR = M.part(null, [-4, 13, 0], null, [[24, 13, 0, 0, -3, 1, 4, 6]]);
  const wL = M.part(null, [4, 13, 0], null, [[24, 13, -1, 0, -3, 1, 4, 6]]);
  let flap = 0;
  return M.done((dt, mob) => {
    mcLook(mob, P.head, dt, 6, 1);
    flap = mob.onGround ? Math.max(0, flap - dt * 4) : 1;
    const a = flap * (Math.sin(mob.age * 40) * 0.5 + 0.5) * 1.2;
    mcRot(wR, 0, 0, a);
    mcRot(wL, 0, 0, -a);
    mcBaby(P, mob, 1.5);
  });
};
MODELS.wolf = (small) => {
  const M = new MCModel(64, 32, mcTex("mobs_mc_wolf"), small), P = M.P;
  P.head = M.part(null, [-1, 13.5, -7], null, [
    [0, 0, -2, -3, -2, 6, 6, 4],
    [16, 14, -2, -5, 0, 2, 2, 1],
    [16, 14, 2, -5, 0, 2, 2, 1],
    [0, 10, -0.5, 0, -5, 3, 3, 4]
  ]);
  P.body = M.part(null, [0, 14, 2], [Math.PI / 2, 0, 0], [[18, 14, -3, -2, -3, 6, 9, 6]]);
  M.part(null, [-1, 14, -3], [Math.PI / 2, 0, 0], [[21, 0, -3, -3, -3, 8, 6, 7]]);
  P.legs = quadLegs(M, [0, 18], [0, 0, -1, 2, 8, 2], [[-2.5, 16, 7], [0.5, 16, 7], [-2.5, 16, -4], [0.5, 16, -4]]);
  const tail = M.part(null, [-1, 12, 8], [0.63, 0, 0], [[9, 18, 0, 0, -1, 2, 8, 2]]);
  let state = "";
  return M.done((dt, mob, sp) => {
    const s = mob.angry ? "angry" : mob.tamed || mob.owner ? "tame" : "";
    if (s !== state) {
      state = s;
      M.mat.map = mcTex(s === "angry" ? "mobs_mc_wolf_angry" : s === "tame" ? "mobs_mc_wolf_tame" : "mobs_mc_wolf");
      M.mat.needsUpdate = true;
    }
    mcLook(mob, P.head, dt, 8, 1);
    const up = s === "angry" ? 1.4 : s === "tame" ? 1 : 0.63;
    mcRot(tail, up, Math.cos(mob.walkPhase * 1.3) * 0.5 * Math.min(1, sp / 2), 0);
    mcBaby(P, mob, 1.5);
  });
};
MODELS.creeper = (small) => {
  const M = new MCModel(64, 32, creeperTex(), small), P = M.P;
  P.head = M.part(null, [0, 6, 0], null, [[0, 0, -4, -8, -4, 8, 8, 8]]);
  P.body = M.part(null, [0, 6, 0], null, [[16, 16, -4, 0, -2, 8, 12, 4]]);
  P.legs = quadLegs(M, [0, 16], [-2, 0, -2, 4, 6, 4], [[-2, 18, 4], [2, 18, 4], [-2, 18, -4], [2, 18, -4]]);
  return M.done((dt, mob) => {
    mcLook(mob, P.head, dt, 16, 1);
  });
};
function spiderModel(tex, small, scale) {
  const M = new MCModel(64, 32, mcTex(tex), small), P = M.P;
  if (scale) M.base.scale.setScalar(scale);
  P.head = M.part(null, [0, 15, -3], null, [[32, 4, -4, -4, -8, 8, 8, 8]]);
  M.overlay([P.head.children[0]], M.material(mcTex("mobs_mc_spider_eyes"), { glow: true, over: true }));
  M.part(null, [0, 15, 0], null, [[0, 0, -3, -3, -3, 6, 6, 6]]);
  P.body = M.part(null, [0, 15, 9], null, [[0, 12, -5, -4, -6, 10, 8, 12]]);
  const legs = [];
  const zs = [2, 1, 0, -1], q = Math.PI / 4, e = Math.PI / 8;
  const baseY = [q, e, -e, -q], baseZ = [q, q * 0.74, q * 0.74, q];
  for (let i = 0; i < 4; i++) {
    legs.push({ g: M.part(null, [-4, 15, zs[i]], null, [[18, 0, -15, -1, -1, 16, 2, 2]]), s: 1, i });
    legs.push({ g: M.part(null, [4, 15, zs[i]], null, [[18, 0, -1, -1, -1, 16, 2, 2]]), s: -1, i });
  }
  P.legs = [];
  return M.done((dt, mob, sp) => {
    mcLook(mob, P.head, dt, 12, 0.8);
    const ls = mob.walkPhase * 0.6, amt = Math.min(1, sp / 2);
    const ph = [0, Math.PI, Math.PI / 2, Math.PI * 1.5];
    for (const L of legs) {
      const fy = -(Math.cos(ls * 2 + ph[L.i]) * 0.4) * amt, fz = Math.abs(Math.sin(ls + ph[L.i]) * 0.4) * amt;
      mcRot(L.g, 0, L.s * (baseY[L.i] + fy), L.s * -(baseZ[L.i] + fz));
    }
  });
}
MODELS.spider = (small) => spiderModel("mobs_mc_spider", small);
MODELS.cave_spider = (small) => spiderModel("mobs_mc_cave_spider", small, 0.7);
MODELS.endermite = (small) => {
  const M = new MCModel(64, 32, mcTex("mobs_mc_endermite"), small), P = M.P;
  const sz = [[4, 3, 2], [6, 4, 5], [3, 3, 1], [1, 2, 1]], uv = [[0, 0], [0, 5], [0, 14], [0, 18]];
  const seg = [];
  let f = -3.5;
  for (let i = 0; i < 4; i++) {
    const [w, h, d] = sz[i];
    seg.push(M.part(null, [0, 24 - h, f], null, [[uv[i][0], uv[i][1], -w / 2, 0, -d / 2, w, h, d]]));
    if (i < 3) f += (d + sz[i + 1][2]) * 0.5;
  }
  P.head = seg[0];
  P.body = seg[1];
  const bx = seg.map((s) => s.position.x);
  return M.done((dt, mob) => {
    const t = mob.age * 20;
    for (let i = 0; i < 4; i++) {
      seg[i].rotation.y = -Math.cos(t * 0.9 + i * 0.15 * Math.PI) * Math.PI * 0.01 * (1 + Math.abs(i - 2));
      seg[i].position.x = bx[i] + Math.sin(t * 0.9 + i * 0.15 * Math.PI) * Math.PI * 0.1 * Math.abs(i - 2) / 16;
    }
  });
};
MODELS.ghast = () => {
  const s = 64 / 80;
  const M = new MCModel(64, 72 * s, mcTex("mobs_mc_ghast"), false), P = M.P;
  M.base.scale.setScalar(4.5);
  P.body = M.part(null, [0, 17.6, 0], null, [[0, 0, -8, -8, -8, 16, 16, 16, { faces: { 3: [16, 32, 16, 16] } }]]);
  P.head = P.body;
  const r = mulberry32(1660), tent = [];
  const tf = { 0: [42 * s, 60 * s, 2.5 * s, 12 * s], 1: [44.5 * s, 60 * s, 2.5 * s, 12 * s], 4: [47 * s, 60 * s, 2.5 * s, 12 * s], 5: [49.5 * s, 60 * s, 2.5 * s, 12 * s], 2: [42 * s, 60 * s, 2.5 * s, 2.5 * s], 3: [42 * s, 70 * s, 2.5 * s, 2 * s] };
  for (let i = 0; i < 9; i++) {
    const len = 8 + Math.floor(r() * 7);
    const x = ((i % 3 - (i / 3 | 0) % 2 * 0.5 + 0.25) / 2 * 2 - 1) * 5, z = ((i / 3 | 0) / 2 * 2 - 1) * 5;
    tent.push(M.part(null, [x, 24.6, z], null, [[0, 0, -1, 0, -1, 2, len, 2, { faces: tf }]]));
  }
  P.tentacles = tent;
  let firing = null;
  return M.done((dt, mob) => {
    const t = mob.age * 20;
    tent.forEach((g, i) => {
      g.rotation.x = 0.2 * Math.sin(t * 0.3 + i) + 0.4;
    });
    const f = !!(mob.firing || mob.charging);
    if (f !== firing) {
      firing = f;
      M.mat.map = mcTex(f ? "mobs_mc_ghast_firing" : "mobs_mc_ghast");
      M.mat.needsUpdate = true;
    }
  });
};
MODELS.blaze = (small) => {
  const M = new MCModel(64, 32, typeof vanillaHas === "function" && vanillaHas("mobs_mc_blaze") ? mcTex("mobs_mc_blaze") : blazeTex(), small), P = M.P;
  P.head = M.part(null, [0, 0, 0], null, [[0, 0, -4, -4, -4, 8, 8, 8]]);
  P.body = P.head;
  const rods = [];
  for (let i = 0; i < 12; i++) rods.push(M.part(null, [0, 0, 0], null, [[0, 16, 0, 0, 0, 2, 8, 2]]));
  P.rods = rods;
  const place = (g, x, y, z) => g.position.set(x / 16, (24 - y) / 16, -z / 16);
  const pose = (age) => {
    let f = age * Math.PI * -0.1;
    for (let i = 0; i < 4; i++) {
      place(rods[i], Math.cos(f) * 9, -2 + Math.cos((i * 2 + age) * 0.25), Math.sin(f) * 9);
      f += Math.PI / 2;
    }
    f = Math.PI / 4 + age * Math.PI * 0.03;
    for (let i = 4; i < 8; i++) {
      place(rods[i], Math.cos(f) * 7, 2 + Math.cos((i * 2 + age) * 0.25), Math.sin(f) * 7);
      f += Math.PI / 2;
    }
    f = 0.47123894 + age * Math.PI * -0.05;
    for (let i = 8; i < 12; i++) {
      place(rods[i], Math.cos(f) * 5, 11 + Math.cos((i * 1.5 + age) * 0.5), Math.sin(f) * 5);
      f += Math.PI / 2;
    }
  };
  pose(0);
  return M.done((dt, mob) => {
    pose(mob.age * 20);
    mcLook(mob, P.head, dt, 16, 1.2);
    mcFullbright(M.mats, mob);
    const g = mob.game;
    if (g && g.particles && Math.random() < dt * 14) {
      const a = Math.random() * Math.PI * 2, rr = 0.3 + Math.random() * 0.35;
      const fire = Math.random() < 0.55;
      g.particles.add(mob.pos.x + Math.cos(a) * rr, mob.pos.y + 0.2 + Math.random() * 1.4, mob.pos.z + Math.sin(a) * rr, (Math.random() - 0.5) * 0.3, fire ? 0.9 : 0.6, (Math.random() - 0.5) * 0.3, fire ? [255, 160 + rnd(60), 40] : [55, 50, 48], fire ? 0.45 : 0.9, -0.4);
    }
  });
};
MODELS.slime = (small) => {
  const M = new MCModel(64, 32, mcTex("mobs_mc_slime"), false), P = M.P;
  const outerMat = M.material(mcTex("mobs_mc_slime"), { blend: true });
  M.part(null, [0, 0, 0], null, [[0, 16, -3, 17, -3, 6, 6, 6]]);
  const eye = (x, y) => {
    const r = [x, y, 2, 2], fc = { 0: r, 1: r, 2: r, 3: r, 4: r, 5: r };
    return { faces: fc };
  };
  M.part(null, [0, 0, 0], null, [
    [0, 0, -3.25, 18, -3.5, 2, 2, 2, eye(1.5, 2.5)],
    [0, 0, 1.25, 18, -3.5, 2, 2, 2, eye(5, 2.5)],
    [0, 0, 0, 21, -3.5, 1, 1, 1, eye(3.5, 5)]
  ]);
  const outer = M.part(null, [0, 0, 0], null, [[0, 0, -4, 16, -4, 8, 8, 8, { mat: outerMat }]]);
  outer.children[0].renderOrder = 1;
  P.body = outer;
  P.head = outer;
  return M.done(slimeTick(M, small));
};
function slimeTick(M, small) {
  let sq = 0;
  return (dt, mob) => {
    const s = (mob.h || (small ? 0.25 : 0.5)) / 0.5;
    const target = mob.onGround ? 0 : Math.max(-0.5, Math.min(1, mob.vel.y / 8));
    sq += (target - sq) * Math.min(1, dt * 10);
    M.base.scale.set(s / (1 + sq * 0.25), s * (1 + sq * 0.4), s / (1 + sq * 0.25));
  };
}
MODELS.magma_cube = (small) => {
  const M = new MCModel(64, 32, mcTex("mobs_mc_magmacube"), false), P = M.P;
  const slices = [];
  for (let i = 0; i < 8; i++) {
    let u = 0, v = i;
    if (i === 2) {
      u = 24;
      v = 10;
    } else if (i === 3) {
      u = 24;
      v = 19;
    }
    slices.push(M.part(null, [0, 0, 0], null, [[u, v, -4, 16 + i, -4, 8, 1, 8]]));
  }
  M.part(null, [0, 0, 0], null, [[0, 16, -2, 18, -2, 4, 4, 4]]);
  P.body = slices[4];
  P.head = slices[2];
  P.slices = slices;
  let sq = 0;
  return M.done((dt, mob) => {
    const s = (mob.h || (small ? 0.26 : 0.52)) / 0.5;
    M.base.scale.setScalar(s);
    const target = mob.onGround ? 0 : Math.max(0, Math.min(1, mob.vel.y / 6 + 0.3));
    sq += (target - sq) * Math.min(1, dt * 12);
    slices.forEach((g, i) => {
      g.position.y = (24 + (4 - i) * sq * 1.7) / 16;
    });
  });
};
const VILLAGER_PROF_TEX = {
  farmer: "farmer",
  librarian: "librarian",
  armorer: "armorer",
  weaponsmith: "weaponsmith",
  toolsmith: "toolsmith",
  butcher: "butcher",
  leatherworker: "leatherworker",
  cleric: "priest",
  shepherd: "sheperd",
  fletcher: "fletcher",
  cartographer: "cartographer",
  mason: "mason",
  fisherman: "fisherman",
  nitwit: "nitwit"
};
function villagerBase(M, witch) {
  const P = M.P;
  P.head = M.part(null, [0, 0, 0], null, [[0, 0, -4, -10, -4, 8, 10, 8]].concat(witch ? [] : [[32, 0, -4, -10, -4, 8, 10, 8, { g: 0.51 }]]));
  if (!witch) M.part(P.head, [0, 0, 0], [-Math.PI / 2, 0, 0], [[30, 47, -8, -8, -6, 16, 16, 1]]);
  const nose = M.part(P.head, [0, -2, 0], null, [[24, 0, -1, -1, -6, 2, 4, 2]]);
  P.body = M.part(null, [0, 0, 0], null, [[16, 20, -4, 0, -3, 8, 12, 6], [0, 38, -4, 0, -3, 8, 20, 6, { g: 0.5 }]]);
  P.crossed = M.part(null, [0, 3, -1], [-0.75, 0, 0], [[44, 22, -8, -2, -2, 4, 8, 4], [44, 22, 4, -2, -2, 4, 8, 4, { m: true }], [40, 38, -4, 2, -2, 8, 4, 4]]);
  P.legs = [M.part(null, [-2, 12, 0], null, [[0, 22, -2, 0, -2, 4, 12, 4]]), M.part(null, [2, 12, 0], null, [[0, 22, -2, 0, -2, 4, 12, 4, { m: true }]])];
  P.arms = [];
  return nose;
}
MODELS.villager = (small) => {
  const M = new MCModel(64, 64, mcTex("mobs_mc_villager"), small), P = M.P;
  villagerBase(M);
  const profMat = M.material(null, { over: true });
  const over = M.overlay(M.meshes.slice(), profMat);
  for (const o of over) o.visible = false;
  let prof = null, nodT = 0;
  return M.done((dt, mob) => {
    const p = mob.profession && VILLAGER_PROF_TEX[mob.profession] ? mob.profession : "none";
    if (p !== prof) {
      prof = p;
      const show = p !== "none";
      if (show) {
        profMat.map = mcTex("mobs_mc_villager_" + VILLAGER_PROF_TEX[p]);
        profMat.needsUpdate = true;
      }
      for (const o of over) o.visible = show;
    }
    mcLook(mob, P.head, dt, 8, 1.2);
    if (mob.nod > 0 || mob.trading) {
      nodT += dt;
      P.head.rotation.x += Math.sin(nodT * 14) * 0.25;
    } else nodT = 0;
    if (mob.shake > 0) P.head.rotation.y += Math.sin(mob.age * 30) * 0.35;
    mcBaby(P, mob);
  });
};
MODELS.witch = (small) => {
  const M = new MCModel(64, 128, mcTex("mobs_mc_witch"), small), P = M.P;
  const nose = villagerBase(M, true);
  M.cube(nose, [0, 0, 0, 3, -6.75, 1, 1, 1, { g: -0.25 }]);
  const hat = M.part(P.head, [-5, -10.03125, -5], null, [[0, 64, 0, 0, 0, 10, 2, 10]]);
  const hat2 = M.part(hat, [1.75, -4, 2], [-0.05235988, 0, 0.02617994], [[0, 76, 0, 0, 0, 7, 4, 7]]);
  const hat3 = M.part(hat2, [1.75, -4, 2], [-0.10471976, 0, 0.05235988], [[0, 87, 0, 0, 0, 4, 4, 4]]);
  M.part(hat3, [1.75, -2, 2], [-0.20943952, 0, 0.10471976], [[0, 95, 0, 0, 0, 1, 2, 1, { g: 0.25 }]]);
  return M.done((dt, mob) => {
    mcLook(mob, P.head, dt, 10, 1.2);
    nose.position.x = Math.sin(mob.age * 20 * 0.1) * 0.02 * (Math.sin(mob.age * 0.7) > 0.6 ? 1 : 0);
  });
};
MODELS.iron_golem = () => {
  const M = new MCModel(128, 128, mcTex("mobs_mc_iron_golem"), false), P = M.P;
  P.head = M.part(null, [0, -7, -2], null, [[0, 0, -4, -12, -5.5, 8, 10, 8], [24, 0, -1, -5, -7.5, 2, 4, 2]]);
  P.body = M.part(null, [0, -7, 0], null, [[0, 40, -9, -2, -6, 18, 12, 11], [0, 70, -4.5, 10, -3, 9, 5, 6, { g: 0.5 }]]);
  const rArm = M.part(null, [0, -7, 0], null, [[60, 21, -13, -2.5, -3, 4, 30, 6]]);
  const lArm = M.part(null, [0, -7, 0], null, [[60, 58, 9, -2.5, -3, 4, 30, 6]]);
  const rLeg = M.part(null, [-4, 11, 0], null, [[37, 0, -3.5, -3, -3, 6, 16, 5]]);
  const lLeg = M.part(null, [5, 11, 0], null, [[60, 0, -3.5, -3, -3, 6, 16, 5, { m: true }]]);
  P.legs = [rLeg, lLeg];
  P.arms = [lArm, rArm];
  const arms = P.arms;
  return M.done((dt, mob, sp) => {
    mcLook(mob, P.head, dt, 10, 1);
    for (const l of P.legs) l.rotation.x *= 0.6;
    if (mob.attackCd > 0.5) {
      P.arms = [];
      const a = -2 + 1.5 * Math.abs((1 - mob.attackCd) * 4 % 2 - 1);
      rArm.rotation.x = lArm.rotation.x = a;
    } else {
      P.arms = arms;
      for (const a of arms) a.rotation.x *= 0.6;
    }
  });
};
MODELS.ender_dragon = () => {
  const M = new MCModel(256, 256, mcTex("mobs_mc_dragon"), false), P = M.P;
  P.body = M.part(null, [0, 4, 8], null, [
    [0, 0, -12, 0, -16, 24, 24, 64],
    [220, 53, -1, -6, -10, 2, 6, 12],
    [220, 53, -1, -6, 10, 2, 6, 12],
    [220, 53, -1, -6, 30, 2, 6, 12]
  ]);
  const neckCubes = [[192, 104, -5, -5, -5, 10, 10, 10], [48, 0, -1, -9, -3, 2, 4, 6]];
  const neck = [], tail = [];
  for (let i = 0; i < 5; i++) neck.push(M.part(null, [0, 20, -12 - i * 10], null, neckCubes));
  for (let i = 0; i < 12; i++) tail.push(M.part(null, [0, 10, 60 + i * 10], null, neckCubes));
  P.head = M.part(null, [0, 20, -62], null, [
    [176, 44, -6, -1, -24, 12, 5, 16],
    [112, 30, -8, -8, -10, 16, 16, 16],
    [0, 0, -5, -12, -4, 2, 4, 6, { m: true }],
    [112, 0, -5, -3, -22, 2, 2, 4, { m: true }],
    [0, 0, 3, -12, -4, 2, 4, 6],
    [112, 0, 3, -3, -22, 2, 2, 4]
  ]);
  const jaw = M.part(P.head, [0, 4, -8], null, [[176, 65, -6, 0, -16, 12, 4, 16]]);
  const wing = (s) => {
    const m = s > 0;
    const w = M.part(null, [12 * s, 5, 2], null, [
      [112, 88, m ? 0 : -56, -4, -4, 56, 8, 8, { m }],
      [-56, 88, m ? 0 : -56, 0, 2, 56, 0, 56, { m }]
    ]);
    const t = M.part(w, [56 * s, 0, 0], null, [
      [112, 136, m ? 0 : -56, -2, -2, 56, 4, 4, { m }],
      [-56, 144, m ? 0 : -56, 0, 2, 56, 0, 56, { m }]
    ]);
    return [w, t];
  };
  const [rW, rT] = wing(-1), [lW, lT] = wing(1);
  const memb = new THREE.MeshBasicMaterial({ map: M.mat.map, alphaTest: 0.5, side: THREE.DoubleSide });
  M.mats.push(memb);
  for (const g of [rW, rT, lW, lT]) g.children.forEach((c) => {
    if (c.geometry && c.geometry.parameters.height === 0) c.material = memb;
  });
  const legs = [];
  for (const s of [-1, 1]) {
    const m = s > 0;
    const fl = M.part(null, [12 * s, 20, 2], null, [[112, 104, -4, -4, -4, 8, 24, 8, { m }]]);
    const ft = M.part(fl, [0, 20, -1], null, [[226, 138, -3, -1, -3, 6, 24, 6, { m }]]);
    const ff = M.part(ft, [0, 23, 0], null, [[144, 104, -4, 0, -12, 8, 4, 16, { m }]]);
    const rl = M.part(null, [16 * s, 16, 42], null, [[0, 0, -8, -4, -8, 16, 32, 16, { m }]]);
    const rt = M.part(rl, [0, 32, -4], null, [[196, 0, -6, -2, 0, 12, 32, 12, { m }]]);
    const rf = M.part(rt, [0, 31, 4], null, [[112, 0, -9, 0, -20, 18, 6, 24, { m }]]);
    legs.push([fl, ft, ff, rl, rt, rf]);
  }
  P.wings = [rW, lW];
  P.wingTips = [rT, lT];
  P.neck = neck;
  P.tail = tail;
  P.jaw = jaw;
  P.legs = [];
  const place = (g, x, y, z) => g.position.set(x / 16, (24 - y) / 16, -z / 16);
  const pose = (age, flapT2) => {
    const f9 = flapT2 * Math.PI * 2;
    const f1 = Math.sin(f9 - 1) + 1, bob = (f1 * f1 + f1 * 2) * 0.05;
    jaw.rotation.x = (Math.sin(f9) + 1) * 0.2;
    let y = 20, z = -12, x = 0;
    for (let i = 0; i < 5; i++) {
      const xr = Math.cos(i * 0.45 + age * 0.6) * 0.15 - 0.08;
      place(neck[i], x, y + bob * 6, z);
      mcRot(neck[i], xr, 0, 0);
      y += Math.sin(xr) * 10;
      z -= Math.cos(xr) * 10;
    }
    place(P.head, x, y + bob * 6, z);
    mcRot(P.head, -0.1 + Math.sin(age * 0.5) * 0.05, 0, 0);
    y = 10;
    z = 60;
    x = 0;
    for (let i = 0; i < 12; i++) {
      const xr = Math.cos(i * 0.45 + age * 0.6) * 0.05 + 0.05, yr = Math.sin(i * 0.3 + age * 0.8) * 0.12;
      place(tail[i], x, y, z);
      mcRot(tail[i], xr, yr, 0);
      y += Math.sin(xr) * 10;
      z += Math.cos(yr) * Math.cos(xr) * 10;
      x -= Math.sin(yr) * Math.cos(xr) * 10;
    }
    mcRot(rW, 0.125 - Math.cos(f9) * 0.2, 0.25, (Math.sin(f9) + 0.125) * 0.8);
    mcRot(rT, 0, 0, -(Math.sin(f9 + 2) + 0.5) * 0.75);
    mcRot(lW, 0.125 - Math.cos(f9) * 0.2, -0.25, -(Math.sin(f9) + 0.125) * 0.8);
    mcRot(lT, 0, 0, (Math.sin(f9 + 2) + 0.5) * 0.75);
    for (const [fl, ft, ff, rl, rt, rf] of legs) {
      mcRot(fl, 1.3 + f1 * 0.1, 0, 0);
      mcRot(ft, -0.5 - f1 * 0.1, 0, 0);
      mcRot(ff, 0.75 + f1 * 0.1, 0, 0);
      mcRot(rl, 1 + f1 * 0.1, 0, 0);
      mcRot(rt, 0.5 + f1 * 0.1, 0, 0);
      mcRot(rf, 0.75 + f1 * 0.1, 0, 0);
    }
    M.base.position.y = -bob * 0.5;
  };
  pose(0, 0);
  let flapT = 0;
  return M.done((dt, mob) => {
    flapT += dt * (mob.flapSpeed || 0.55);
    pose(mob.age, flapT);
  });
};
function mcFirstPersonArm() {
  const tex = typeof packTexture === "function" ? packTexture("character") : null;
  if (!tex) return null;
  const geo = mcBoxGeo(64, PACK_IMG.character.h, 40, 16, 4, 12, 4, 0, false);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex }));
  m.scale.setScalar(0.52);
  m.rotation.order = "YXZ";
  m.rotation.set(Math.PI / 2 + 0.55, 0.32, 0.12);
  m.position.set(0.64, -0.48, -0.72);
  m.scale.setScalar(0.84);
  return m;
}
const CHEST_BE = /* @__PURE__ */ new Map();
const CHEST_ROT = [0, -Math.PI / 2, Math.PI, Math.PI / 2];
function chestBeMesh(meta) {
  const tex = mcTex("mcl_chests_normal");
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.1 });
  const root = new THREE.Group(), body = new THREE.Group();
  body.position.set(-0.5, 0, -0.5);
  root.add(body);
  const box = (parent2, u, v, x, y, z, w, h, d) => {
    const m = new THREE.Mesh(mcBoxGeo(64, 64, u, v, w, h, d, 0, false, { 2: [u + d + w, v, w, d], 3: [u + d, v, w, d] }), mat);
    m.position.set((x + w / 2) / 16, (y + h / 2) / 16, (z + d / 2) / 16);
    parent2.add(m);
    return m;
  };
  box(body, 0, 19, 1, 0, 1, 14, 10, 14);
  const lid = new THREE.Group();
  lid.position.set(0, 9 / 16, 1 / 16);
  body.add(lid);
  box(lid, 0, 0, 1, 0, 0, 14, 5, 14);
  box(lid, 0, 0, 7, -2, 14, 2, 4, 1);
  root.rotation.y = CHEST_ROT[meta & 3];
  return { root, lid, mat, open: 0, prev: 0 };
}
FEATURES.push({
  frame(g, dt) {
    const w = g.world;
    if (!w) return;
    const want = /* @__PURE__ */ new Set();
    const opened = g.ui && g.ui.screen === "chest" && g.ui.tilePos ? g.ui.tilePos.join(",") : null;
    for (const c of w.chunks.values()) {
      if (!c.meshes || !c.bes) continue;
      for (const b of c.bes) {
        if (BLOCKS[b[3]].be !== "chest") continue;
        const k = b[0] + "," + b[1] + "," + b[2];
        want.add(k);
        let e = CHEST_BE.get(k);
        if (!e || e.meta !== b[4]) {
          if (e) g.scene.remove(e.root);
          e = chestBeMesh(b[4]);
          e.meta = b[4];
          e.root.position.set(b[0] + 0.5, b[1], b[2] + 0.5);
          g.scene.add(e.root);
          CHEST_BE.set(k, e);
        }
      }
    }
    for (const [k, e] of CHEST_BE) {
      if (!want.has(k)) {
        g.scene.remove(e.root);
        CHEST_BE.delete(k);
        continue;
      }
      const target = k === opened ? 1 : 0;
      e.prev = e.open;
      e.open = target ? Math.min(1, e.open + dt * 2) : Math.max(0, e.open - dt * 2);
      if (e.prev >= 0.5 && e.open < 0.5) g.audio.play("chest_close", new THREE.Vector3(e.root.position.x, e.root.position.y + 0.5, e.root.position.z));
      const f = 1 - Math.pow(1 - e.open, 3);
      e.lid.rotation.x = -f * Math.PI / 2;
      const p = e.root.position, x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z);
      const sl = Math.max(0, w.skyLight(x, y, z) - g.skyDarken), bl = w.blockLight(x, y, z);
      const b = Math.max(Math.pow(0.82, 15 - sl), Math.pow(0.82, 15 - bl), 0.06);
      e.mat.color.setRGB(b, b, b);
    }
  }
});
;
"use strict";
let tvInput = false, tvRemote, usingPad = false;
function tvControls() {
  const holder = document.createElement("div");
  holder.id = "remote";
  document.body.appendChild(holder);
  const a = document.createElement("div");
  a.id = "tvMode";
  holder.appendChild(a);
  const b = document.createElement("div");
  b.id = "tvKeys";
  holder.appendChild(b);
  const info = document.createElement("div");
  info.id = "tvGuide";
  holder.appendChild(info);
  const keys = ["Left", "Up", "Down", "Right", "OK"], buttons = {};
  const headings = ["Walk", "Look", "Build", "Fly"];
  const labels = [["Turn", "Walk", "Back", "Turn"], ["Left", "Up", "Down", "Right"], ["Slot", "Place", "Mine", "Slot"], ["Left", "Rise", "Lower", "Right"]];
  const arrows = ["←", "↑", "↓", "→"];
  const held = /* @__PURE__ */ new Map();
  let mode = 0, okTimer, long = false, cursor = null, previous = "", pad = false, t = performance.now();
  function display() {
    a.textContent = headings[mode];
    info.textContent = "OK changes mode · Hold for menu";
    keys.forEach((k, i) => buttons[k].textContent = i === 4 ? "OK" : arrows[i] + " " + labels[mode][i]);
    holder.hidden = !tvInput || game.state !== "playing";
    document.body.classList.toggle("tvMode", tvInput);
  }
  function reset() {
    clearTimeout(okTimer);
    okTimer = null;
    held.clear();
    for (const k of keys) buttons[k].classList.remove("held");
    for (const key of ["KeyW", "KeyS", "KeyA", "KeyD", "Space", "ShiftLeft"]) game.input.keys.delete(key);
    game.input.mouse[0] = game.input.mouse[2] = false;
  }
  resetFns.push(reset);
  function setRemote(active) {
    if (active === tvInput) return;
    reset();
    tvInput = active;
    display();
  }
  function choose(node) {
    if (cursor) cursor.classList.remove("chosen");
    cursor = node;
    if (node) {
      node.classList.add("chosen");
      try {
        node.scrollIntoView({ block: "nearest", inline: "nearest" });
      } catch (e) {
      }
    }
  }
  function menu(k) {
    if (k === "Back") {
      if (game.state === "paused") sxResume();
      else if (game.state === "screen" || game.state === "map") sxBag();
      else if (game.state === "playing") sxPause();
      return;
    }
    const slots = game.state === "screen";
    const all = Array.from(document.querySelectorAll(slots ? "#screen .ctab,#screen .slot,#wcBag" : "#menu button,#menu .mcbtn")).filter((n) => n.offsetWidth && !n.disabled);
    if (!all.length) return;
    const i = all.indexOf(cursor);
    if (i < 0) {
      choose(all[0]);
      if (k !== "OK") return;
    }
    if (k === "OK") {
      if (cursor.matches(".slot,.ctab")) {
        const c = cursor.dataset.c, n = cursor.dataset.i;
        cursor.dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: true, cancelable: true }));
        if (c && n != null) choose(Array.from(document.querySelectorAll("#screen .slot")).find((x) => x.dataset.c === c && x.dataset.i === n));
      } else cursor.click();
      return;
    }
    const d = k === "Up" || k === "Left" ? -1 : 1;
    if (!slots) {
      choose(all[(i + d + all.length) % all.length]);
      return;
    }
    const rect = (n) => {
      const r = n.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    };
    const p = rect(cursor), axis = k === "Up" || k === "Down" ? 1 : 0;
    let best = Infinity, match;
    for (const n of all) {
      const q = rect(n), dist = (q[axis] - p[axis]) * d, off = Math.abs(q[1 - axis] - p[1 - axis]);
      if (dist > 5 && dist + off * 3 < best) {
        best = dist + off * 3;
        match = n;
      }
    }
    choose(match || all[(i + d + all.length) % all.length]);
  }
  function input(k, down) {
    if (!sxPlaying) return;
    if (k === "Back") {
      if (down) {
        reset();
        menu(k);
      }
      return;
    }
    if (!keys.includes(k)) return;
    if (!down) {
      buttons[k].classList.remove("held");
      if (k === "OK") {
        if (okTimer) {
          clearTimeout(okTimer);
          okTimer = null;
          if (!long && game.state === "playing") {
            reset();
            mode = (mode + 1) % (game.player.flying ? 4 : 3);
            display();
          }
        }
        return;
      }
      const key2 = held.get(k);
      if (key2) {
        key2.release = true;
        if (!key2.first) release(k);
      }
      return;
    }
    if (game.state !== "playing") {
      menu(k);
      return;
    }
    setRemote(true);
    buttons[k].classList.add("held");
    if (k === "OK") {
      if (okTimer) return;
      long = false;
      okTimer = setTimeout(() => {
        long = true;
        okTimer = null;
        sxPause();
      }, 650);
      return;
    }
    if (held.has(k)) {
      held.get(k).time = performance.now();
      return;
    }
    const key = { first: true, time: performance.now() };
    held.set(k, key);
    const x = k === "Left" ? -1 : k === "Right" ? 1 : 0;
    if (mode === 2) {
      if (x) {
        game.player.sel = (game.player.sel + x + 9) % 9;
        game.ui.refresh();
      } else {
        key.mouse = k === "Up" ? 2 : 0;
        game.input.mouse[key.mouse] = game.input.mouseClicked[key.mouse] = true;
      }
    } else if (mode === 0 && !x || mode === 3) {
      key.action = (mode === 0 ? { Up: "KeyW", Down: "KeyS" } : { Left: "KeyA", Right: "KeyD", Up: "Space", Down: "ShiftLeft" })[k];
      if (key.action) setKey(key.action, true);
    }
  }
  function release(k) {
    const key = held.get(k);
    held.delete(k);
    if (key && key.action) setKey(key.action, false);
    if (key && key.mouse != null) game.input.mouse[key.mouse] = false;
    buttons[k].classList.remove("held");
  }
  function step(now) {
    const dt = Math.max(0.012, Math.min(0.075, (now - t) / 1e3));
    t = now;
    if (previous !== game.state) {
      previous = game.state;
      display();
      choose(null);
      if (previous === "paused" || previous === "screen") menu("Down");
    }
    if (game.state === "playing") {
      if (mode === 3 && !game.player.flying) {
        mode = 0;
        display();
      }
      for (const [k, h] of held) {
        const speed = h.first ? 0.075 : dt * 1.72;
        if (mode === 1 || mode === 0 && (k === "Left" || k === "Right")) sxLook(k === "Left" ? -speed : k === "Right" ? speed : 0, k === "Up" ? -speed : k === "Down" ? speed : 0);
        if (!h.first && h.release || now - h.time > 2200) release(k);
        h.first = false;
      }
    } else if (game.state === "dead" && !cursor) menu("Down");
    requestAnimationFrame(step);
  }
  for (const k of keys) {
    const n = buttons[k] = document.createElement("button");
    b.appendChild(n);
    n.tabIndex = -1;
    n.onpointerdown = (e) => {
      e.preventDefault();
      try {
        n.setPointerCapture(e.pointerId);
      } catch (e2) {
      }
      input(k, true);
    };
    n.onpointerup = n.onpointercancel = () => input(k, false);
    n.onclick = (e) => {
      if (e.detail === 0) {
        input(k, true);
        input(k, false);
      }
    };
  }
  const keyMap = { 37: "Left", 38: "Up", 39: "Right", 40: "Down", 13: "OK", 8: "Back", 27: "Back", 10009: "Back", 461: "Back", 10252: "Back" };
  for (const event of ["keydown", "keyup"]) window.addEventListener(event, (e) => {
    if (e.target.matches && e.target.matches("input,textarea") && e.key !== "Escape") return;
    const k = keyMap[e.keyCode] || { ArrowLeft: "Left", ArrowRight: "Right", ArrowDown: "Down", ArrowUp: "Up", Enter: "OK", Escape: "Back", BrowserBack: "Back", GoBack: "Back", Select: "OK" }[e.key];
    if (!k) {
      if (!sxJob.tv && event === "keydown" && game.state === "playing") setRemote(false);
      return;
    }
    if (game.state === "chat") return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (e.repeat && (k === "Back" || k === "OK" || game.state !== "playing")) return;
    input(k, event === "keydown");
  }, true);
  tvRemote = { input, menu, pad: (on) => {
    if (pad !== on) {
      pad = on;
      usingPad = on;
      setRemote(!on && sxJob.tv);
    }
  } };
  sxPort.onmessage = ({ data }) => {
    var _a;
    if (data.input) input(data.input, data.down);
    else (_a = SaveDB.waiting.get(data.seq)) == null ? void 0 : _a(data.ok);
  };
  tvInput = sxJob.tv;
  display();
  requestAnimationFrame(step);
}
;
"use strict";
const sxGet = (id) => document.getElementById(id);
let sxTimer, sxLeaving = false, sxInitialized = false;
function sxStatus(msg, ms = 5500) {
  const t = sxGet("sxToast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(sxTimer);
  sxTimer = setTimeout(() => {
    t.hidden = true;
  }, ms);
}
const resetFns = [];
function sxClear() {
  for (const fn of resetFns) fn();
  game.input.keys.clear();
  game.input.mouse.fill(false);
  game.input.mouseClicked.fill(false);
}
function sxButton(label, fn) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  return b;
}
function sxPause() {
  if (game.state !== "playing") return;
  sxClear();
  game.pause();
  if (document.pointerLockElement) document.exitPointerLock();
}
function sxResume() {
  game.audio.init();
  game.resume();
  sxSync();
}
UI.prototype.showPause = function() {
  sxClear();
  this.menu('<div id="wcPaused"><small>WEBCRAFT  /  SINGULARITY X</small><h2></h2><p></p></div>');
  const box = sxGet("wcPaused");
  box.querySelector("h2").textContent = game.worldMeta.name;
  box.querySelector("p").textContent = usingPad ? "Use the D-pad and A to select. B returns to the game." : tvInput ? "Arrows move or aim. Press OK to switch between Walk, Look and Build." : "Your worlds are saved on this device.";
  box.append(sxButton("Resume", sxResume), sxButton("Save & return", sxLeave));
  if (game.player.mode === "creative") box.append(sxButton(game.player.flying ? "Land" : "Fly", () => {
    game.player.flying = !game.player.flying;
    game.player.vel.y = 0;
    sxResume();
  }));
  box.append(sxButton("Inventory", () => {
    sxResume();
    sxBag();
  }));
  const audio = sxButton(game.audio.vol ? "Sound on" : "Sound off", () => {
    game.audio.init();
    game.audio.setVolume(game.audio.vol ? 0 : 0.45);
    audio.textContent = game.audio.vol ? "Sound on" : "Sound off";
  });
  box.append(audio);
  sxSync();
};
async function sxLeave() {
  if (sxLeaving) return;
  sxLeaving = true;
  if (game.ui.screen) game.ui.closeScreen();
  if (game.state === "playing") sxPause();
  if (document.pointerLockElement) document.exitPointerLock();
  sxClear();
  try {
    await game.save();
    if (SaveDB.failed) {
      sxStatus("Save failed. Free space and try again.");
      return;
    }
    sxPort.postMessage({ type: "exit" });
  } catch (e) {
    console.error(e);
    sxStatus("Could not save your game. Try again.");
  } finally {
    sxLeaving = false;
  }
}
function sxBag() {
  if (game.state === "screen") {
    game.ui.closeScreen();
  } else if (game.state === "playing") {
    sxClear();
    game.ui.openScreen("inventory");
  } else if (game.state === "map") {
    closeBigMap(game);
  }
  sxSync();
}
function setKey(code, down) {
  const k = game.input.keys;
  if (k.has(code) === down) return;
  if (down) {
    k.add(code);
    if (code === "Space" && game.player.mode === "creative") {
      const t = performance.now();
      if (t - game.player.lastSpace < 300) {
        game.player.flying = !game.player.flying;
        game.player.vel.y = 0;
      }
      game.player.lastSpace = t;
    }
  } else k.delete(code);
}
function sxHold(id, down, move, up) {
  const node = sxGet(id);
  let pointer = null;
  const stop = (e) => {
    if (pointer == null || e && e.pointerId !== pointer) return;
    pointer = null;
    up();
  };
  resetFns.push(() => stop());
  node.onpointerdown = (e) => {
    if (pointer !== null || game.state !== "playing") return;
    pointer = e.pointerId;
    node.setPointerCapture(pointer);
    e.preventDefault();
    down(e);
  };
  node.onpointermove = (e) => {
    if (e.pointerId === pointer && game.state === "playing") move == null ? void 0 : move(e);
  };
  node.onpointerup = node.onpointercancel = node.onlostpointercapture = stop;
}
function sxSize() {
  const portrait = sxTouch && innerHeight > innerWidth;
  sxGet("sxRotate").hidden = !portrait;
  if (portrait) sxPause();
  document.documentElement.style.setProperty("--sxHudScale", innerHeight >= 900 && innerWidth > 1150 ? "1.5" : String(Math.min(1, (innerWidth - 16) / 364)));
  const gui = Math.min(1, (innerWidth - 32) / 450, (innerHeight - 60) / 478);
  document.documentElement.style.setProperty("--sxgui", Math.max(0.5, gui));
  document.documentElement.style.setProperty("--sxbars", Math.min(1, Math.max(0.56, (innerWidth - 260) / 405)));
}
function sxSync() {
  const state = game.state, playing = state === "playing", screen = state === "screen" || state === "map";
  const root = document.body;
  if (root.dataset.phase === state) return;
  root.dataset.phase = state;
  if (!playing) sxClear();
  sxGet("sxHud").hidden = !playing && !screen;
  sxGet("wcMenu").hidden = !playing;
  sxGet("wcBag").textContent = screen ? "Close" : "Bag";
  sxGet("sxTouch").hidden = !playing || !sxTouch;
}
function sxLook(x, y) {
  const p = game.player;
  p.yaw -= x * sxZoomFactor(game);
  p.pitch = clamp(p.pitch - y * sxZoomFactor(game), -1.56, 1.56);
}
function sxControls() {
  document.body.classList.toggle("touch", sxTouch);
  sxGet("wcMenu").onclick = sxPause;
  sxGet("wcBag").onclick = sxBag;
  sxGet("wcPortraitExit").onclick = sxLeave;
  for (const [id, key] of [["wcJump", "Space"], ["wcDown", "ShiftLeft"]])
    sxHold(id, () => setKey(key, true), null, () => setKey(key, false));
  for (const [id, n] of [["wcMine", 0], ["wcUse", 2]])
    sxHold(id, () => {
      game.input.mouse[n] = game.input.mouseClicked[n] = true;
    }, null, () => game.input.mouse[n] = false);
  const stick = sxGet("wcStick");
  function walk(x, y) {
    setKey("KeyW", y < -0.24);
    setKey("KeyS", y > 0.24);
    setKey("KeyA", x < -0.24);
    setKey("KeyD", x > 0.24);
  }
  function joystick(e) {
    const r = stick.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    const n = Math.max(Math.hypot(x, y), 36);
    stick.firstElementChild.style.transform = "translate(" + x / n * 34 + "px," + y / n * 34 + "px)";
    walk(x / n, y / n);
  }
  sxHold("wcStick", joystick, joystick, () => {
    stick.firstElementChild.style.transform = "";
    walk(0, 0);
  });
  let a, b;
  sxHold("wcAim", (e) => {
    a = e.clientX;
    b = e.clientY;
  }, (e) => {
    sxLook((e.clientX - a) * 4e-3, (e.clientY - b) * 4e-3);
    a = e.clientX;
    b = e.clientY;
  }, () => {
  });
  sxGet("hotbar").addEventListener("pointerdown", (e) => {
    const slot = e.target.closest(".slot");
    if (game.state === "playing" && slot) {
      e.preventDefault();
      game.player.sel = +slot.dataset.i;
      game.ui.refresh();
    }
  });
  window.addEventListener("pointerdown", () => game.audio.init(), { capture: true });
  window.addEventListener("keydown", () => game.audio.init(), { capture: true });
  window.addEventListener("blur", () => {
    sxClear();
    sxPause();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      sxClear();
      sxPause();
    }
  });
  addEventListener("resize", sxSize);
  sxSize();
  sxSync();
  let prev = [], last = 0;
  function step(t) {
    var _a;
    if (!sxPlaying) return;
    sxSync();
    const dt = Math.min(0.05, (t - last) / 1e3);
    last = t;
    let pad;
    try {
      pad = Array.from(((_a = navigator.getGamepads) == null ? void 0 : _a.call(navigator)) || []).find((p) => (p == null ? void 0 : p.mapping) === "standard");
    } catch (e) {
    }
    if (tvRemote) tvRemote.pad(!!pad);
    if (pad) {
      const keys = pad.buttons.map((x) => x.pressed), down = (n) => keys[n] && !prev[n];
      if (down(9)) {
        if (game.state === "paused") sxResume();
        else sxPause();
      } else if (game.state !== "playing" && tvRemote && !(game.state === "screen" && down(3))) {
        for (const [i, key] of [[12, "Up"], [13, "Down"], [14, "Left"], [15, "Right"], [0, "OK"], [1, "Back"]]) if (down(i)) tvRemote.menu(key);
      } else if (down(3) || down(1) && game.state === "screen") sxBag();
      else if (game.state === "playing" && !tvInput) {
        walk(pad.axes[0], pad.axes[1]);
        sxLook(...pad.axes.slice(2, 4).map((v) => Math.abs(v) < 0.15 ? 0 : v * dt * 2.7));
        setKey("Space", keys[0]);
        setKey("ShiftLeft", keys[1]);
        for (const [k, n] of [[7, 0], [6, 2]]) {
          game.input.mouse[n] = keys[k];
          if (down(k)) game.input.mouseClicked[n] = true;
        }
        if (down(4) || down(5)) game.player.sel = (game.player.sel + (down(4) ? 8 : 1)) % 9;
      }
      prev = keys;
    } else if (prev.length) {
      sxClear();
      prev = [];
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
async function boot(e) {
  var _a, _b, _c;
  if (sxInitialized || e.source !== parent || ((_a = e.data) == null ? void 0 : _a.kind) !== "sx-wc-init" || !e.ports[0]) return;
  sxInitialized = true;
  sxJob = e.data.pick;
  sxTouch = sxJob.touch;
  sxPort = e.ports[0];
  sxPort.onmessage = ({ data }) => {
    var _a2;
    return (_a2 = SaveDB.waiting.get(data.seq)) == null ? void 0 : _a2(data.ok);
  };
  try {
    sxQuality = sxTiers[sxJob.graphics] || sxTiers[sxSmall ? "balanced" : "high"];
    sxStyle = sxJob.style === "sunlit" ? "sunlit" : "classic";
    if ((_c = (_b = sxJob.modProfile) == null ? void 0 : _b.ids) == null ? void 0 : _c.includes("YL57xq9U")) sxStyle = "sunlit";
    if (sxStyle === "classic") sxQuality = { ...sxQuality, map: 0 };
    Object.assign(game.settings, { renderDist: sxQuality.dist, music: 0, minimap: false, clouds: true, coords: false, autoJump: true, particles: sxSmall ? 1 : 0, vol: 0.45, gamma: 0.68 });
    sxConfigureMods(game, sxJob.modProfile);
    delete sxJob.modProfile;
    await game.init();
    sxPlaying = true;
    sxControls();
    sxModControls(game);
    tvControls();
    if (!sxJob.resume) await game.save();
    game.renderer.domElement.addEventListener("webglcontextlost", () => {
      sxPause();
      sxStatus("Graphics stopped. Save and return to SX.");
    });
    if (!sxTouch && !tvInput && !usingPad) sxStatus(game.player.flying ? "WASD to fly · Space to rise · Shift to descend · Esc for menu" : "Click to look around · WASD to move · E for bag · Esc for menu", 3400);
    sxPort.postMessage({ type: "started" });
  } catch (err) {
    console.error(err);
    sxPort.postMessage({ type: "error" });
  }
}
addEventListener("message", boot);
if (parent !== window) parent.postMessage("sx-wc-ready", "*");
else document.body.textContent = "Open WebCraft through Play in browser in SX.";
document.addEventListener("pointerlockchange", () => document.body.classList.toggle("aiming", !!document.pointerLockElement));
