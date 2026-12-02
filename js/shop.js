document.addEventListener("DOMContentLoaded", () => {
    const client = window.supabaseClient;
    const grid = document.getElementById("productGrid");
    const status = document.getElementById("shopStatus");
    const search = document.getElementById("searchInput");
    const buttons = [...document.querySelectorAll(".category-buttons button")];

    if (!grid || !client) {
        if (status) status.textContent = "The shop is temporarily unavailable. Please try again shortly.";
        return;
    }

    let products = [];
    let activeCategory = "all";

    const normalise = value => String(value || "").trim().toLowerCase();
    const element = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };
    const imageUrl = path => {
        if (/^https?:\/\//i.test(path || "")) return path;
        return client.storage.from("product-images")
            .getPublicUrl(String(path || "").replace(/^\/+/, "")).data.publicUrl;
    };

    function renderProducts() {
        grid.replaceChildren();
        const term = normalise(search && search.value);
        const visibleProducts = products.filter(product => {
            const matchesSearch = !term || [product.name, product.description, product.category]
                .some(value => normalise(value).includes(term));
            const category = normalise(product.category);
            const selected = normalise(activeCategory);
            const matchesCategory = selected === "all" ||
                category.includes(selected) ||
                (selected === "cars & jdm" && (category.includes("car") || category.includes("jdm")));
            return matchesSearch && matchesCategory;
        });

        if (!visibleProducts.length) {
            const message = products.length
                ? "No designs match your search. Try another search or category."
                : "Our product catalogue is being refreshed. In the meantime, preview your own artwork in the 3D Mockup Studio.";
            grid.append(element("p", "shop-empty", message));
            if (!products.length) {
                const studioLink = element("a", "btn-primary", "Open 3D Mockup Studio");
                studioLink.href = "mockup.html";
                grid.append(studioLink);
            }
            return;
        }

        visibleProducts.forEach(product => {
            const card = element("article", "product-card");
            if (product.image_path) {
                const image = element("img");
                image.src = imageUrl(product.image_path);
                image.alt = product.name + " DTF transfer";
                image.loading = "lazy";
                image.addEventListener("error", () => {
                    image.hidden = true;
                    console.error("Product image could not be loaded:", product.slug);
                }, { once: true });
                card.append(image);
            }

            card.append(element("h3", "", product.name));
            if (product.category) card.append(element("span", "tag", product.category));
            if (product.description) card.append(element("p", "", product.description));
            card.append(element("div", "product-price", "Print only: $" + Number(product.price || 0).toFixed(2)));
            if (product.shirt_price !== null && product.shirt_price !== undefined) {
                card.append(element("p", "product-shirt-price",
                    "Custom print on T-shirt: $" + Number(product.shirt_price).toFixed(2)));
            }

            const actions = element("div", "product-buttons");
            const link = element("a", "product-btn", "View Design");
            link.href = "product.html?slug=" + encodeURIComponent(product.slug);
            actions.append(link);
            card.append(actions);
            grid.append(card);
        });
    }

    buttons.forEach(button => button.addEventListener("click", () => {
        buttons.forEach(item => item.classList.remove("active"));
        button.classList.add("active");
        activeCategory = button.textContent.trim();
        renderProducts();
    }));
    if (search) search.addEventListener("input", renderProducts);

    async function loadProducts() {
        if (status) status.textContent = "Loading designs...";
        try {
            const { data, error } = await client.from("products")
                .select("id,name,slug,description,price,shirt_price,category,image_path")
                .eq("published", true)
                .order("sort_order", { ascending: true })
                .order("name", { ascending: true });

            if (error) throw error;
            products = data || [];
            if (status) status.remove();
            renderProducts();
        } catch (error) {
            console.error("Unable to load shop products:", error);
            if (status) status.textContent = "We couldn't load the designs just now. Please refresh and try again.";
        }
    }

    loadProducts();
});