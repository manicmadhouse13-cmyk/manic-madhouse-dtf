import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DecalGeometry } from "three/addons/geometries/DecalGeometry.js";

const stage=document.getElementById("garmentStage"), status=document.getElementById("modelStatus"), fallback=document.getElementById("stageFallback");
let scene,camera,renderer,controls,shirt,artMesh,artTexture,artUrl=null,selectedColour="#17171b",selectedGarment="tshirt",artSurface={position:new THREE.Vector3(0,0,0),orientation:new THREE.Euler(0,0,0)};
const garmentModels={tshirt:{file:"assets/models/t-shirt-1.glb",label:"T-shirt"},hoodie:{file:"assets/models/hoodie.glb",label:"Hoodie"},sweater:{file:"assets/models/sweater.glb",label:"Cable-knit sweater"}};
function setStatus(s){status.textContent=s;}
function init(){
 scene=new THREE.Scene();scene.background=new THREE.Color("#20202d");
 camera=new THREE.PerspectiveCamera(34,stage.clientWidth/stage.clientHeight,.1,100);camera.position.set(0,0.37,5.4);
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(stage.clientWidth,stage.clientHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;stage.appendChild(renderer.domElement);
 controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.target.set(0,0.25,0);controls.minDistance=3.2;controls.maxDistance=9;
 enableArtworkDragging();
 scene.add(new THREE.HemisphereLight(0xffffff,0x555566,2));const key=new THREE.DirectionalLight(0xffffff,2.4);key.position.set(3,4,5);scene.add(key);const fill=new THREE.DirectionalLight(0x9a9aff,1.1);fill.position.set(-4,1,-3);scene.add(fill);
 loadGarment(selectedGarment);
 window.addEventListener("resize",resize);function animate(){requestAnimationFrame(animate);controls?.update();renderer.render(scene,camera);}animate();
}
function loadGarment(type){
 const config=garmentModels[type]||garmentModels.tshirt;
 selectedGarment=type in garmentModels?type:"tshirt";
 setStatus("Loading "+config.label+"…");
 new GLTFLoader().load(config.file,g=>{
  if(shirt){scene.remove(shirt);shirt.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}});}
  shirt=g.scene;
  const box=new THREE.Box3().setFromObject(shirt),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  shirt.position.sub(center);shirt.scale.setScalar(2.5/Math.max(size.y,size.x,size.z));
  shirt.userData.modelBounds={front:box.max.z-center.z,back:box.min.z-center.z,left:box.min.x-center.x,right:box.max.x-center.x,top:box.max.y-center.y,bottom:box.min.y-center.y};
  scene.add(shirt);
  shirt.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();}});
  applyColour(selectedColour);if(artTexture)placeArtwork();fallback?.remove();setStatus(config.label+" loaded");
 },undefined,e=>{console.error(e);setStatus("Could not load "+config.label);if(fallback)fallback.innerHTML="This garment model could not be loaded.<small>Please try another garment style or refresh the page.</small>";});
}

function rebuildArtwork(){
 if(!shirt||!artTexture)return;
 if(artMesh){shirt.remove(artMesh);artMesh.geometry.dispose();artMesh.material.dispose();artMesh=null;}
 const side=document.getElementById("printSide").value;
 const scale=Number(document.getElementById("artScale").value)/100;
 const aspect=artTexture.image.width/Math.max(1,artTexture.image.height);
 const width=Math.max(.07,Math.min(.48,.72*scale));
 const height=Math.max(.07,Math.min(.58,width/Math.max(.25,aspect)));
 const size=new THREE.Vector3(width,height,.045);
 const meshes=[];shirt.updateMatrixWorld(true);
 shirt.traverse(o=>{if(o.isMesh)meshes.push(o);});
 const raycaster=new THREE.Raycaster();
 let normal=new THREE.Vector3(0,0,1).applyEuler(artSurface.orientation).normalize();
 const center=artSurface.position.clone();
 const mat=new THREE.MeshBasicMaterial({map:artTexture,transparent:true,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,side:THREE.DoubleSide});
 const geometry=new DecalGeometry(shirt,center,artSurface.orientation,size);
 artMesh=new THREE.Mesh(geometry,mat);shirt.add(artMesh);
 artMesh.userData.surfaceMeshes=meshes;
 artMesh.userData.side=side;
}
function placeArtwork(){
 if(!shirt||!artTexture)return;
 const side=document.getElementById("printSide").value;
 const bounds=shirt.userData.modelBounds;
 const origin=new THREE.Vector3(0,0,0);
 const dirs={front:new THREE.Vector3(0,0,1),back:new THREE.Vector3(0,0,-1),leftSleeve:new THREE.Vector3(-1,0,0),rightSleeve:new THREE.Vector3(1,0,0)};
 const dir=dirs[side]||dirs.front;
 const box=new THREE.Box3().setFromObject(shirt),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
 const y=THREE.MathUtils.clamp(Number(document.getElementById("artY").value)/100*size.y*.42,-size.y*.42,size.y*.42);
 origin.copy(center);origin.y+=y;origin.addScaledVector(dir,Math.max(size.x,size.y,size.z)*1.2);
 const ray=new THREE.Raycaster(origin,dir.clone().negate());
 const hits=[];shirt.traverse(o=>{if(o.isMesh)hits.push(o);});
 const intersections=ray.intersectObjects(hits,false);
 if(!intersections.length){setStatus("Could not find garment surface for this print position");return;}
 const hit=intersections[0],normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
 artSurface.position.copy(hit.point).addScaledVector(normal,.006);
 artSurface.orientation.setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
 rebuildArtwork();
}
function enableArtworkDragging(){
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
 let dragging=false;
 renderer.domElement.addEventListener("pointerdown",e=>{
  if(!artMesh||!shirt)return;
  const rect=renderer.domElement.getBoundingClientRect();
  pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
  raycaster.setFromCamera(pointer,camera);
  if(raycaster.intersectObject(artMesh,false).length){e.preventDefault();e.stopPropagation();dragging=true;controls.enabled=false;renderer.domElement.setPointerCapture(e.pointerId);renderer.domElement.style.cursor="grabbing";}
 },true);
 renderer.domElement.addEventListener("pointermove",e=>{
  if(!dragging||!shirt||!artMesh)return;
  const rect=renderer.domElement.getBoundingClientRect();
  pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
  raycaster.setFromCamera(pointer,camera);
  const targets=[];shirt.traverse(o=>{if(o.isMesh)targets.push(o);});
  const hits=raycaster.intersectObjects(targets,false);
  if(hits.length){const h=hits[0],n=h.face.normal.clone().transformDirection(h.object.matrixWorld);artSurface.position.copy(h.point).addScaledVector(n,.006);artSurface.orientation.setFromUnitVectors(new THREE.Vector3(0,0,1),n);rebuildArtwork();}
 },true);
 const stop=()=>{if(dragging){dragging=false;controls.enabled=true;renderer.domElement.style.cursor="grab";}};
 renderer.domElement.addEventListener("pointerup",stop,true);
 renderer.domElement.addEventListener("pointercancel",stop,true);
 renderer.domElement.style.cursor="grab";
}
function resize(){if(!renderer||!camera)return;camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight);}
function applyColour(hex){selectedColour=hex;if(!shirt)return;shirt.traverse(o=>{if(!o.isMesh||!o.material)return;const materials=Array.isArray(o.material)?o.material:[o.material];materials.forEach(m=>{if(m.color){m.color.set(hex);m.needsUpdate=true;}});});}
function placeArtwork(){
 if(!shirt||!artTexture)return;
 if(artMesh){shirt.remove(artMesh);artMesh.geometry.dispose();artMesh.material.dispose();artMesh=null;}
 const side=document.getElementById("printSide").value;
 const scale=Number(document.getElementById("artScale").value)/100;
 const yOffset=Number(document.getElementById("artY").value)/100;
 const b=shirt.userData.modelBounds||{front:.13,back:-.13,left:-.42,right:.42,top:.36,bottom:-.36};
 const modelScale=shirt.scale.x;
 const width=Math.min(.42,Math.max(.12,.76*scale))* (1/modelScale);
 const aspect=artTexture.image.width/Math.max(1,artTexture.image.height);
 const height=Math.min(.56,width/Math.max(.25,aspect));
 const mat=new THREE.MeshBasicMaterial({map:artTexture,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
 artMesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),mat);
 const y=Math.min(b.top-.12,Math.max(b.bottom+.12,yOffset));
 const frontZ=b.front+.004,backZ=b.back-.004;
 if(side==="back"){artMesh.position.set(0,y,backZ);artMesh.rotation.y=Math.PI;}
 else if(side==="leftSleeve"){artMesh.position.set(b.left*.78,y,(frontZ+backZ)/2);artMesh.rotation.y=-Math.PI/2;}
 else if(side==="rightSleeve"){artMesh.position.set(b.right*.78,y,(frontZ+backZ)/2);artMesh.rotation.y=Math.PI/2;}
 else{artMesh.position.set(0,y,frontZ);}
 shirt.add(artMesh);
};

function bindControls(){
 document.getElementById("garmentType")?.addEventListener("change",e=>loadGarment(e.target.value));
 document.querySelectorAll("#colourSwatches .swatch").forEach(btn=>btn.addEventListener("click",()=>{document.querySelectorAll("#colourSwatches .swatch").forEach(x=>x.classList.remove("selected"));btn.classList.add("selected");applyColour(btn.dataset.colour);}));
 document.getElementById("customColour")?.addEventListener("input",e=>{document.querySelectorAll("#colourSwatches .swatch").forEach(x=>x.classList.remove("selected"));applyColour(e.target.value);});
 document.getElementById("rotateLeft")?.addEventListener("click",()=>{if(shirt)shirt.rotation.y-=Math.PI/4;});
 document.getElementById("rotateRight")?.addEventListener("click",()=>{if(shirt)shirt.rotation.y+=Math.PI/4;});
 document.getElementById("resetView")?.addEventListener("click",()=>{if(shirt)shirt.rotation.set(0,0,0);if(controls){camera.position.set(0,.37,5.4);controls.target.set(0,.25,0);controls.update();}});
 document.getElementById("artworkFile")?.addEventListener("change",e=>{
  const file=e.target.files?.[0];if(!file)return;
  if(artUrl)URL.revokeObjectURL(artUrl);artUrl=URL.createObjectURL(file);
  new THREE.TextureLoader().load(artUrl,tex=>{if(artTexture)artTexture.dispose();artTexture=tex;artTexture.colorSpace=THREE.SRGBColorSpace;placeArtwork();},undefined,err=>{console.error(err);setStatus("Artwork could not be previewed");});
 });
 ["printSide","artScale","artY"].forEach(id=>document.getElementById(id)?.addEventListener("input",placeArtwork));
 document.getElementById("clearArtwork")?.addEventListener("click",()=>{if(artMesh&&shirt){shirt.remove(artMesh);artMesh.geometry.dispose();artMesh.material.dispose();artMesh=null;}if(artTexture){artTexture.dispose();artTexture=null;}if(artUrl){URL.revokeObjectURL(artUrl);artUrl=null;}const input=document.getElementById("artworkFile");if(input)input.value="";});
 document.getElementById("addMockupQuote")?.addEventListener("click",()=>{
  const qty=Math.max(1,Math.min(500,Number(document.getElementById("mockupQuantity").value)||1));
  const artworkInput=document.getElementById("artworkFile");
  const item={id:Date.now(),type:"3D garment mockup",garment:garmentModels[selectedGarment].label,colour:selectedColour,shirtColour:selectedColour,garmentColour:selectedColour,shirtSize:"To be confirmed",printLocation:document.getElementById("printSide").value,designSize:document.getElementById("artScale").value+"% preview",artworkFileName:artworkInput?.files?.[0]?.name||"",quantity:String(qty),notes:document.getElementById("mockupNotes").value||"",image:"",artworkAttached:false};
  let basket=[];try{basket=JSON.parse(localStorage.getItem("manicQuoteBasket")||"[]");if(!Array.isArray(basket))basket=[];}catch(e){basket=[];}
  basket.push(item);localStorage.setItem("manicQuoteBasket",JSON.stringify(basket));
  const feedback=document.getElementById("quoteFeedback");if(feedback)feedback.textContent="Added to your quote. Please attach your original artwork again on the quote form.";
 });
}
if(stage&&status){try{bindControls();init();}catch(error){console.error("Mockup studio startup failed:",error);setStatus("The 3D preview could not start");if(fallback)fallback.textContent="The preview could not start in this browser. Please try a current version of Chrome.";}}
