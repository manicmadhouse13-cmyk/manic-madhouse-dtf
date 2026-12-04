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

let artSurfaceMesh=null;
function rebuildArtwork(){
 if(!shirt||!artTexture||!artSurfaceMesh)return;
 if(artMesh){shirt.remove(artMesh);artMesh.geometry.dispose();artMesh.material.dispose();artMesh=null;}
 shirt.updateMatrixWorld(true);
 artSurfaceMesh.updateMatrixWorld(true);
 const scale=Number(document.getElementById("artScale").value)/100;
 const aspect=artTexture.image.width/Math.max(1,artTexture.image.height);
 // Give the slider a much wider useful range: 100% now reaches a
 // substantial chest-print size instead of hitting the old .48 cap.
 const width=Math.max(.12,Math.min(.9,.9*scale));
 const height=Math.max(.12,Math.min(.9,width/Math.max(.25,aspect)));
 // A deeper projection volume helps the print remain visible over the
 // curved upper back/shoulder fabric instead of being clipped by the decal box.
 const decalSize=new THREE.Vector3(width,height,.32);
 const material=new THREE.MeshBasicMaterial({map:artTexture,transparent:true,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,side:THREE.DoubleSide});
 // DecalGeometry is generated in world coordinates. Convert it into garment-local
 // coordinates before parenting it, otherwise the model transform is applied twice.
 const geometry=new DecalGeometry(artSurfaceMesh,artSurface.position,artSurface.orientation,decalSize);
 geometry.applyMatrix4(shirt.matrixWorld.clone().invert());
 artMesh=new THREE.Mesh(geometry,material);
 shirt.add(artMesh);
}
function setArtworkOrientation(worldNormal){
 const normal=worldNormal.clone().normalize();
 const shirtQuaternion=shirt.getWorldQuaternion(new THREE.Quaternion());
 const up=new THREE.Vector3(0,1,0).applyQuaternion(shirtQuaternion);
 up.addScaledVector(normal,-up.dot(normal));
 if(up.lengthSq()<1e-6)up.set(0,1,0).addScaledVector(normal,-normal.y);
 up.normalize();
 const right=new THREE.Vector3().crossVectors(up,normal).normalize();
 const correctedUp=new THREE.Vector3().crossVectors(normal,right).normalize();
 const basis=new THREE.Matrix4().makeBasis(right,correctedUp,normal);
 artSurface.orientation.setFromRotationMatrix(basis);
}
function placeArtwork(){
 if(!shirt||!artTexture)return;
 const side=document.getElementById("printSide").value;
 const directions={front:new THREE.Vector3(0,0,1),back:new THREE.Vector3(0,0,-1),leftSleeve:new THREE.Vector3(-1,0,0),rightSleeve:new THREE.Vector3(1,0,0)};
 shirt.updateMatrixWorld(true);
 const shirtQuaternion=shirt.getWorldQuaternion(new THREE.Quaternion());
 const direction=(directions[side]||directions.front).applyQuaternion(shirtQuaternion).normalize();
 const garmentUp=new THREE.Vector3(0,1,0).applyQuaternion(shirtQuaternion).normalize();
 const bounds=new THREE.Box3().setFromObject(shirt);
 const center=bounds.getCenter(new THREE.Vector3()),dimensions=bounds.getSize(new THREE.Vector3());
 const y=Number(document.getElementById("artY").value)/100*dimensions.y*.4;
 center.addScaledVector(garmentUp,y);
 const origin=center.clone().addScaledVector(direction,Math.max(dimensions.x,dimensions.y,dimensions.z)*1.5);
 const ray=new THREE.Raycaster(origin,direction.clone().negate());
 const meshes=[];
 shirt.updateMatrixWorld(true);
 shirt.traverse(o=>{if(o.isMesh)meshes.push(o);});
 // Some imported garment models have inward-facing fabric normals. Use
 // double-sided raycasting so the artwork can still find the fabric surface.
 const originalSides=[];
 meshes.forEach(mesh=>{
  const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
  mats.forEach(mat=>{if(mat){originalSides.push([mat,mat.side]);mat.side=THREE.DoubleSide;}});
 });
 const hits=ray.intersectObjects(meshes,false);
 originalSides.forEach(([mat,side])=>{mat.side=side;});
 if(!hits.length){setStatus("The shirt loaded, but no fabric surface was detected. Please try another garment.");return;}
 const hit=hits[0];
 const normalMatrix=new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld);
 const worldNormal=hit.face.normal.clone().applyMatrix3(normalMatrix).normalize();
 if(worldNormal.dot(direction)<0)worldNormal.negate();
 artSurfaceMesh=hit.object;
 artSurface.position.copy(hit.point);
 setArtworkOrientation(worldNormal);
 rebuildArtwork();
 setStatus("Artwork placed on the "+side+". You can rotate the garment or drag the design to reposition it.");
}
function enableArtworkDragging(){
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
 let dragging=false,activePointer=null;
 const getPointer=e=>{
  const rect=renderer.domElement.getBoundingClientRect();
  pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
  raycaster.setFromCamera(pointer,camera);
 };
 const finish=e=>{
  if(!dragging|| (e&&activePointer!==null&&e.pointerId!==activePointer))return;
  dragging=false;activePointer=null;controls.enabled=true;
  renderer.domElement.style.cursor="grab";
  setStatus("Artwork position updated.");
 };
 renderer.domElement.style.touchAction="none";
 renderer.domElement.addEventListener("pointerdown",e=>{
  if(!artMesh||!shirt||dragging)return;
  shirt.updateMatrixWorld(true);
  artMesh.updateMatrixWorld(true);
  getPointer(e);
  const picked=raycaster.intersectObject(artMesh,true);
  if(!picked.length)return;
  e.preventDefault();e.stopImmediatePropagation();
  dragging=true;activePointer=e.pointerId;controls.enabled=false;
  try{renderer.domElement.setPointerCapture(e.pointerId);}catch(_){}
  renderer.domElement.style.cursor="grabbing";
  setStatus("Moving artwork… release to set its position.");
 },{capture:true});
 renderer.domElement.addEventListener("pointermove",e=>{
  if(!dragging||!shirt||e.pointerId!==activePointer)return;
  e.preventDefault();e.stopImmediatePropagation();
  shirt.updateMatrixWorld(true);
  getPointer(e);
  const meshes=[];shirt.traverse(o=>{if(o.isMesh&&o!==artMesh)meshes.push(o);});
  const hits=raycaster.intersectObjects(meshes,true);
  if(!hits.length)return;
  const hit=hits[0];
  const normalMatrix=new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld);
  const worldNormal=hit.face.normal.clone().applyMatrix3(normalMatrix).normalize();
  // Keep the decal's front facing outward from the garment surface.
  const viewDirection=camera.position.clone().sub(hit.point).normalize();
  if(worldNormal.dot(viewDirection)<0)worldNormal.negate();
  artSurfaceMesh=hit.object;
  artSurface.position.copy(hit.point);
  setArtworkOrientation(worldNormal);
  rebuildArtwork();
 },{capture:true});
 renderer.domElement.addEventListener("pointerup",finish,true);
 renderer.domElement.addEventListener("pointercancel",finish,true);
 renderer.domElement.addEventListener("lostpointercapture",finish,true);
 renderer.domElement.style.cursor="grab";
}
function resize(){if(!renderer||!camera)return;camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight);}
function applyColour(hex){selectedColour=hex;if(!shirt)return;shirt.traverse(o=>{if(!o.isMesh||o===artMesh||!o.material)return;const materials=Array.isArray(o.material)?o.material:[o.material];materials.forEach(m=>{if(m.color){m.color.set(hex);m.needsUpdate=true;}});});}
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
 document.getElementById("printSide")?.addEventListener("change",placeArtwork);
 document.getElementById("artY")?.addEventListener("input",placeArtwork);
 document.getElementById("artScale")?.addEventListener("input",e=>{
  const value=e.target.value;
  const output=document.getElementById("artScaleValue");
  if(output)output.textContent=value+"%";
  // Resize the existing placement without snapping it back to the centre.
  rebuildArtwork();
 });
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
