document.addEventListener("DOMContentLoaded", async () => {
    const client = window.supabaseClient;
    if (!client) return;
    const params = new URLSearchParams(location.search);
    const slug = params.get("slug") || params.get("design") || location.pathname.match(/\/products\/([^/]+)/)?.[1];
    if (!slug) return;
    const decodedSlug = decodeURIComponent(slug);
    try {
        const { data: product, error } = await client.from("products")
            .select("id,name,slug,price,shirt_price,published")
            .eq("slug", decodedSlug)
            .eq("published", true)
            .maybeSingle();
        if (error || !product) return;

        const priceNode = document.getElementById("productPrice");
        if (!priceNode) return;
        const section = document.createElement("section");
        section.className = "mm-product-purchase";
        section.style.cssText = "margin:18px 0;padding:15px;border:1px solid #d6a400;border-radius:10px";
        const heading = document.createElement("h3");
        heading.textContent = "Add to Basket";
        section.append(heading);

        const transfer = document.createElement("button");
        transfer.type = "button";
        transfer.className = "mm-add-cart";
        transfer.textContent = "Add DTF Transfer — $" + Number(product.price).toFixed(2);
        Object.assign(transfer.dataset, {
            productId: String(product.id), productName: product.name,
            productSlug: product.slug, variant: "transfer", price: String(product.price)
        });
        section.append(transfer);

        if (product.shirt_price !== null && product.shirt_price !== undefined && Number(product.shirt_price) > 0) {
            const shirt = document.createElement("button");
            shirt.type = "button";
            shirt.className = "mm-add-cart mm-add-cart-secondary";
            shirt.textContent = "Add Printed T-shirt — $" + Number(product.shirt_price).toFixed(2);
            Object.assign(shirt.dataset, {
                productId: String(product.id), productName: product.name,
                productSlug: product.slug, variant: "shirt", price: String(product.shirt_price)
            });
            section.append(shirt);
        }
        const note = document.createElement("p");
        note.className = "mm-cart-note";
        note.textContent = "Shipping: $15 Australia-wide on orders under $150. Free shipping on orders of $150 or more.";
        section.append(note);
        priceNode.insertAdjacentElement("afterend", section);
    } catch (error) {
        console.error("Unable to prepare product basket options:", error);
    }
});