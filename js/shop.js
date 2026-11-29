document.addEventListener("DOMContentLoaded", () => {
 const client=window.supabaseClient, grid=document.getElementById("productGrid"), status=document.getElementById("shopStatus");
 const search=document.getElementById("searchInput"), buttons=[...document.querySelectorAll(".category-buttons button")];
 if(!grid||!client){if(status)status.textContent="The shop is temporarily unavailable. Please try again shortly.";return;}
 let products=[],active="all";
 const norm=v=>String(v||"").trim().toLowerCase();
 const imgUrl=p=>/^https?:\/\//i.test(p||"")?p:client.storage.from("product-images").getPublicUrl(String(p||"").replace(/^\/+/, "")).data.publicUrl;
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
 function render(){
  grid.replaceChildren();
  const term=norm(search&&search.value);
  const rows=products.filter(p=>(!term||[p.name,p.description,p.category].some(v=>norm(v).includes(term)))&&(active==="all"||norm(p.category).includes(norm(active))||(norm(active)==="cars & jdm"&&(norm(p.category).includes("car")||norm(p.category).includes("jdm")))));
  if(!rows.length){grid.append(el("p","shop-empty",products.length?"No designs match your search. Try another search or category.":"No designs are currently available. Please check back soon."));return;}
  rows.forEach(p=>{
   const card=el("article","product-card");
   if(p.image_path){const im=el("img");im.src=imgUrl(p.image_path);im.alt=p.name+" DTF transfer";im.loading="lazy";card.append(im);}
   card.append(el("h3","",p.name));
   if(p.category)card.append(el("span","tag",p.category));
   if(p.description)card.append(el("p","",p.description));
   card.append(el("div","product-price","Print only: $"+Number(p.price||0).toFixed(2)));
   if(p.shirt_price!==null&&p.shirt_price!==undefined)card.append(el("p","product-shirt-price","Custom print on T-shirt: $"+Number(p.shirt_price).toFixed(2)));
   const actions=el("div","product-buttons"),link=el("a","product-btn","View Design");
   link.href="product.html?slug="+encodeURIComponent(p.slug);actions.append(link);card.append(actions);grid.append(card);
  });
 }
 buttons.forEach(btn=>btn.addEventListener("click",()=>{buttons.forEach(x=>x.classList.remove("active"));btn.classList.add("active");active=btn.textContent.trim();render();}));
 if(search)search.addEventListener("input",render);
 (async()=>{if(status)status.textContent="Loading designs...";const {data,error}=await client.from("products").select("id,name,slug,description,price,shirt_price,category,image_path").eq("published",true).order("sort_order",{ascending:true}).order("name",{ascending:true});if(error){console.error(error);if(status)status.textContent="We couldn't load the designs just now. Please refresh and try again.";return;}products=data||[];if(status)status.remove();render();})();
});