document.addEventListener("DOMContentLoaded", async () => {
    const params = new URLSearchParams(window.location.search);
    const client = window.supabaseClient;
    const slug = params.get("slug") || params.get("design");
    const name = document.getElementById("productName");
    const image = document.getElementById("productImage");
    const category = document.getElementById("productCategory");
    const description = document.getElementById("productDescription");
    const price = document.getElementById("productPrice");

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

        if (product.image_path) {
            image.src = /^https?:\/\//i.test(product.image_path)
                ? product.image_path
                : client.storage.from("product-images")
                    .getPublicUrl(product.image_path.replace(/^\/+/, "")).data.publicUrl;
            image.alt = product.name + " DTF transfer";
            image.hidden = false;
            image.addEventListener("error", () => {
                image.hidden = true;
                console.error("Product image could not be loaded:", product.slug);
            }, { once: true });
        }

        document.title = product.name + " DTF Transfer | Manic Madhouse";
        const metaDescription = document.querySelector('meta[name="description"]');
        if (metaDescription) {
            metaDescription.content = (product.description || product.name) +
                " DTF transfer from Manic Madhouse. Sydney-based and shipping Australia-wide.";
        }
    } catch (error) {
        console.error("Unable to load product details:", error);
        showMissing();
    }
});