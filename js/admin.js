document.addEventListener("DOMContentLoaded", () => {
 const client=window.supabaseClient, ADMIN_ID="3148c084-ee0c-4f52-aa97-39bde9761ca5";
 const $=id=>document.getElementById(id);
 const loginPanel=$("loginPanel"), managerPanel=$("managerPanel"), message=$("adminMessage");
 const say=t=>message.textContent=t;
 let currentUser=null;
 const escapeText=s=>String(s??"");
 function reset(){ $("productForm").reset(); $("productId").value=""; $("price").value="14.95"; $("shirtPrice").value="29.99"; $("formHeading").textContent="Add a design"; }
 function slugify(s){return s.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
 $("name").addEventListener("input",()=>{if(!$("productId").value)$("slug").value=slugify($("name").value);});
 async function verify(){
  if(!client){say("The admin connection could not start.");return;}
  const {data:{user},error}=await client.auth.getUser();
  if(error||!user){loginPanel.classList.remove("admin-hidden");managerPanel.classList.add("admin-hidden");say("Please sign in to continue.");return;}
  if(user.id!==ADMIN_ID){await client.auth.signOut();loginPanel.classList.remove("admin-hidden");managerPanel.classList.add("admin-hidden");say("This account is not authorised to manage the shop.");return;}
  currentUser=user;loginPanel.classList.add("admin-hidden");managerPanel.classList.remove("admin-hidden");say("Signed in securely.");await loadProducts();if(window.initAdminOrders)await window.initAdminOrders(client,user);
 }
 $("loginForm").addEventListener("submit",async e=>{e.preventDefault();say("Signing in…");const {error}=await client.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});if(error){say("Sign-in failed: "+error.message);return;}await verify();});
 $("logoutButton").addEventListener("click",async()=>{await client.auth.signOut();currentUser=null;managerPanel.classList.add("admin-hidden");loginPanel.classList.remove("admin-hidden");say("You have signed out.");});
 $("resetForm").addEventListener("click",reset);
 async function loadProducts(){
  const {data,error}=await client.from("products").select("id,name,slug,description,price,shirt_price,category,image_path,published,sort_order").order("sort_order").order("name");
  if(error){say("Could not load products: "+error.message);return;}
  const list=$("productList");list.replaceChildren();
  if(!data?.length){list.textContent="No products yet.";return;}
  data.forEach(p=>{
   const row=document.createElement("div");row.className="admin-row";
   const info=document.createElement("div");info.className="admin-product-info";
   if(p.image_path){
    const thumb=document.createElement("img");thumb.className="admin-product-thumb";thumb.alt=p.name+" design preview";
    thumb.loading="lazy";
    thumb.src=(p.image_path.startsWith("https://")||p.image_path.startsWith("http://"))?p.image_path:client.storage.from("product-images").getPublicUrl(p.image_path).data.publicUrl;
    thumb.addEventListener("error",()=>{thumb.replaceWith(Object.assign(document.createElement("span"),{className:"admin-no-thumb",textContent:"Image unavailable"}));},{once:true});
    info.append(thumb);
   }else{
    const placeholder=document.createElement("span");placeholder.className="admin-no-thumb";placeholder.textContent="No image";info.append(placeholder);
   }
   const copy=document.createElement("div");copy.className="admin-product-copy";
   const title=document.createElement("strong");title.textContent=p.name+" · "+(p.published?"Published":"Unpublished");
   const detail=document.createElement("div");detail.className="admin-muted";detail.textContent="Print $"+Number(p.price).toFixed(2)+" · Shirt $"+Number(p.shirt_price??0).toFixed(2)+" · "+p.category;
   copy.append(title,detail);info.append(copy);row.append(info);
   const actions=document.createElement("div");actions.className="admin-actions";
   const edit=document.createElement("button");edit.type="button";edit.className="btn-secondary";edit.textContent="Edit";edit.addEventListener("click",()=>editProduct(p));
   const toggle=document.createElement("button");toggle.type="button";toggle.className="btn-secondary";toggle.textContent=p.published?"Unpublish":"Publish";toggle.addEventListener("click",()=>setPublished(p,!p.published));
   const del=document.createElement("button");del.type="button";del.className="btn-secondary";del.textContent="Delete";del.addEventListener("click",()=>deleteProduct(p));
   actions.append(edit,toggle,del);row.append(actions);list.append(row);
  });
 }
 function editProduct(p){$("productId").value=p.id;$("name").value=p.name;$("slug").value=p.slug;$("category").value=p.category||"Funny";$("price").value=p.price;$("shirtPrice").value=p.shirt_price??29.99;$("description").value=p.description||"";$("imagePath").value=p.image_path||"";$("published").checked=p.published;$("formHeading").textContent="Edit: "+p.name;window.scrollTo({top:0,behavior:"smooth"});}
 async function setPublished(p,published){const {error}=await client.from("products").update({published,updated_at:new Date().toISOString()}).eq("id",p.id);if(error){say("Could not update product: "+error.message);return;}say(p.name+(published?" published.":" unpublished."));await loadProducts();}
 async function deleteProduct(p){if(!confirm('Permanently delete "'+p.name+'"? This cannot be undone.'))return;const {error}=await client.from("products").delete().eq("id",p.id);if(error){say("Could not delete product: "+error.message);return;}say(p.name+" deleted.");await loadProducts();reset();}
 $("productForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!currentUser||currentUser.id!==ADMIN_ID){say("Please sign in again.");return;}
  say("Saving product…");let imagePath=$("imagePath").value.trim();const file=$("imageFile").files[0];
  if(file){if(file.size>10*1024*1024){say("That image is larger than 10 MB.");return;}const ext=file.name.split(".").pop().toLowerCase();const safeExt=["png","jpg","jpeg","webp"].includes(ext)?ext:"png";const path=slugify($("slug").value)+"-"+Date.now()+"."+safeExt;const {error:uploadError}=await client.storage.from("product-images").upload(path,file,{upsert:false,contentType:file.type});if(uploadError){say("Image upload failed: "+uploadError.message);return;}imagePath=path;}
  const record={name:$("name").value.trim(),slug:$("slug").value.trim(),category:$("category").value,price:Number($("price").value),shirt_price:$("shirtPrice").value===""?29.99:Number($("shirtPrice").value),description:$("description").value.trim(),image_path:imagePath||null,published:$("published").checked,updated_at:new Date().toISOString()};
  const id=$("productId").value;const result=id?await client.from("products").update(record).eq("id",id):await client.from("products").insert(record);
  if(result.error){say("Could not save product: "+result.error.message);return;}
  say("Product saved successfully.");reset();await loadProducts();
 });
 verify();
});