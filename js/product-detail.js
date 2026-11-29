document.addEventListener("DOMContentLoaded",async()=>{
 const params=new URLSearchParams(location.search),client=window.supabaseClient,slug=params.get("slug")||params.get("design");
 const name=document.getElementById("productName"),image=document.getElementById("productImage"),cat=document.getElementById("productCategory"),desc=document.getElementById("productDescription"),price=document.getElementById("productPrice");
 function missing(){name.textContent="Design not found";desc.textContent="This design may no longer be available. Return to the shop to browse current designs.";image.hidden=true;price.textContent="";}
 if(!client||!slug){missing();return;}
 const {data:item,error}=await client.from("products").select("name,slug,description,price,shirt_price,category,image_path").eq("slug",slug).eq("published",true).maybeSingle();
 if(error||!item){console.error(error);missing();return;}
 name.textContent=item.name+" DTF Transfer";cat.textContent=item.category||"DTF Transfer";desc.textContent=item.description||"";price.textContent="Print only: $"+Number(item.price||0).toFixed(2);\n const shirtPrice=document.createElement("p");shirtPrice.className="product-shirt-price";shirtPrice.textContent="Custom print on T-shirt: $"+Number(item.shirt_price||29.99).toFixed(2);price.insertAdjacentElement("afterend",shirtPrice);
 if(item.image_path){image.src=/^https?:\/\//i.test(item.image_path)?item.image_path:client.storage.from("product-images").getPublicUrl(item.image_path.replace(/^\/+/, "")).data.publicUrl;image.alt=item.name+" DTF transfer";image.hidden=false;}
 document.title=item.name+" DTF Transfer | Manic Madhouse";
 const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=(item.description||item.name)+" DTF transfer from Manic Madhouse. Sydney-based and shipping Australia-wide.";
});