document.addEventListener("DOMContentLoaded", async () => {
    const params = new URLSearchParams(window.location.search);
    const client = window.supabaseClient;
    const slug = params.get("slug") || params.get("design");
    if (slug) {
        window.location.replace("/products/" + encodeURIComponent(slug) + "/");
        return;
    }
    const name = document.getElementById("productName");
    const image = document.getElementById("productImage");
    const category = document.getElementById("productCategory");
    const description = document.getElementById("productDescription");
    const price = document.getElementById("productPrice");

    const setMeta = (selector, value, attribute = "content") => {
        const node = document.querySelector(selector);
        if (node) node.setAttribute(attribute, value);
    };

    function showMissing() {
        name.textContent = "Design not found";
        description.textContent = "This design may no longer be available. Return to the shop to browse current designs.";
        image.hidden = true;
        price.textContent = "";
        category.textContent = "DTF Transfer";
    }

    if (!client || !slug) {
        showMissing();
        return;
    }

    try {
        const { data: product, error } = await client.from("products")
            .select("name,slug,description,price,shirt_price,category,image_path")
            .eq("slug", slug)
            .eq("published", true)
            .maybeSingle();

        if (error) throw error;
        if (!product) {
            showMissing();
            return;
        }

        name.textContent = product.name + " DTF Transfer";
        category.textContent = product.category || "DTF Transfer";
        description.textContent = product.description || "";
        price.textContent = "Print only: $" + Number(product.price || 0).toFixed(2);

        const shirtPrice = document.createElement("p");
        shirtPrice.className = "product-shirt-price";
        shirtPrice.textContent = "Custom print on T-shirt: $" +
            Number(product.shirt_price ?? 29.99).toFixed(2);
        price.insertAdjacentElement("afterend", shirtPrice);

        let productImageUrl = "";
        if (product.image_path) {
            productImageUrl = /^https?:\/\//i.test(product.image_path)
                ? product.image_path
                : client.storage.from("product-images")
                    .getPublicUrl(product.image_path.replace(/^\/+/, "")).data.publicUrl;
            image.src = productImageUrl;
            image.alt = product.name + " DTF transfer design";
            image.hidden = false;
            image.addEventListener("error", () => {
                image.hidden = true;
                console.error("Product image could not be loaded:", product.slug);
            }, { once: true });
        }

        const canonicalUrl = "https://www.manicmadhousedtfdesigns.com/product.html?slug=" +
            encodeURIComponent(product.slug);
        const pageTitle = product.name + " DTF Transfer | Manic Madhouse";
        const plainDescription = (product.description || product.name + " DTF transfer") +
            ". Shop online from Manic Madhouse DTF Designs, Sydney, with Australia-wide shipping.";
        const metaDescription = plainDescription.length > 155
            ? plainDescription.slice(0, 152).replace(/\s+\S*$/, "") + "..."
            : plainDescription;

        document.title = pageTitle;
        setMeta('meta[name="description"]', metaDescription);
        setMeta('link[rel="canonical"]', canonicalUrl, "href");
        setMeta('meta[property="og:title"]', pageTitle);
        setMeta('meta[property="og:description"]', metaDescription);
        setMeta('meta[property="og:url"]', canonicalUrl);
        setMeta('meta[property="og:type"]', "product");
        if (productImageUrl) setMeta('meta[property="og:image"]', productImageUrl);

        const schema = {
            "@context": "https://schema.org",
            "@type": "Product",
            "name": product.name + " DTF Transfer",
            "description": plainDescription,
            "image": productImageUrl ? [productImageUrl] : undefined,
            "category": product.category || "DTF Transfer",
            "brand": {
                "@type": "Brand",
                "name": "Manic Madhouse DTF Designs"
            },
            "offers": {
                "@type": "Offer",
                "url": canonicalUrl,
                "priceCurrency": "AUD",
                "price": Number(product.price || 0).toFixed(2)
            }
        };
        let schemaNode = document.getElementById("product-jsonld");
        if (!schemaNode) {
            schemaNode = document.createElement("script");
            schemaNode.id = "product-jsonld";
            schemaNode.type = "application/ld+json";
            document.head.appendChild(schemaNode);
        }
        schemaNode.textContent = JSON.stringify(schema);
    } catch (error) {
        console.error("Unable to load product details:", error);
        showMissing();
    }
});