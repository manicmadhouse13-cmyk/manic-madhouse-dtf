document.addEventListener("DOMContentLoaded", () => {
    const client = window.supabaseClient;
    const grid = document.getElementById("productGrid");
    const merchGrid = document.getElementById("merchGrid");
    const status = document.getElementById("shopStatus");
    const merchStatus = document.getElementById("merchStatus");
    const search = document.getElementById("searchInput");
    const buttons = [...document.querySelectorAll(".category-buttons button")];

    if (!grid || !client) {
        if (status) status.textContent = "The shop is temporarily unavailable. Please try again shortly.";
        return;
    }

    let products = [];
    let activeCategory = "all";
    const MERCH_CATEGORY = "manic madhouse merch";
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

    function makeCard(product) {
        const card = element("article", "product-card");
        if (product.image_path) {
            const image = element("img");
            image.src = imageUrl(product.image_path);
            image.alt = product.name + " product";
            image.loading = "lazy";
            image.addEventListener("error", () => {
                image.hidden = true;
                console.error("Product image could not be loaded:", product.slug);
            }, { once: true });
            card.append(image);
        }
        card.append(element("h3", "", product.name));
        if (product.category && normalise(product.category) !== MERCH_CATEGORY) card.append(element("span", "tag", product.category));
        if (product.description) card.append(element("p", "", product.description));
        card.append(element("div", "product-price", "From $" + Number(product.price || 0).toFixed(2)));
        if (product.shirt_price !== null && product.shirt_price !== undefined) {
            card.append(element("p", "product-shirt-price", "T-shirt: $" + Number(product.shirt_price).toFixed(2)));
        }
        const actions = element("div", "product-buttons");
        const link = element("a", "product-btn", "View Product");
        link.href = "product.html?slug=" + encodeURIComponent(product.slug);
        actions.append(link);
        card.append(actions);
        return card;
    }

    function matching(productsToFilter, category) {
        const term = normalise(search && search.value);
        return productsToFilter.filter(product => {
            const matchesSearch = !term || [product.name, product.description, product.category]
                .some(value => normalise(value).includes(term));
            const productCategory = normalise(product.category);
            if (category === "merch") return matchesSearch;
            const selected = normalise(activeCategory);
            const matchesCategory = selected === "all" ||
                productCategory.includes(selected) ||
                (selected === "cars & jdm" && (productCategory.includes("car") || productCategory.includes("jdm")));
            return matchesSearch && matchesCategory;
        });
    }

    function renderGrid(target, items, emptyMessage, isMerch = false) {
        if (!target) return;
        target.replaceChildren();
        if (!items.length) {
            target.append(element("p", "shop-empty", emptyMessage));
            return;
        }
        items.forEach(product => target.append(makeCard(product)));
    }

    function renderProducts() {
        const designs = products.filter(p => normalise(p.category) !== MERCH_CATEGORY);
        const merch = products.filter(p => normalise(p.category) === MERCH_CATEGORY);
        renderGrid(grid, matching(designs, "designs"),
            designs.length ? "No designs match your search. Try another search or category." :
            "Our DTF designs are being refreshed. Preview your artwork in the 3D Mockup Studio.");
        renderGrid(merchGrid, matching(merch, "merch"),
            merch.length ? "No merch matches your search." : "New Manic Madhouse Merch is coming soon. Check back for updates.", true);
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
        if (merchStatus) merchStatus.textContent = "Loading merch...";
        try {
            const { data, error } = await client.from("products")
                .select("id,name,slug,description,price,shirt_price,category,image_path")
                .eq("published", true)
                .order("sort_order", { ascending: true })
                .order("name", { ascending: true });
            if (error) throw error;
            products = data || [];
            if (status) status.remove();
            if (merchStatus) merchStatus.remove();
            renderProducts();
        } catch (error) {
            console.error("Unable to load shop products:", error);
            if (status) status.textContent = "We couldn't load the designs just now. Please refresh and try again.";
            if (merchStatus) merchStatus.textContent = "We couldn't load merch just now. Please refresh and try again.";
        }
    }
    loadProducts();
});