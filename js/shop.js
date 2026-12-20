document.addEventListener("DOMContentLoaded", () => {
    const client = window.supabaseClient;
    const grid = document.getElementById("productGrid");
    const merchGrid = document.getElementById("merchGrid");
    const festiveGrid = document.getElementById("festiveGrid");
    const status = document.getElementById("shopStatus");
    const merchStatus = document.getElementById("merchStatus");
    const festiveStatus = document.getElementById("festiveStatus");
    const search = document.getElementById("searchInput");
    const buttons = [...document.querySelectorAll(".category-buttons button")];

    if (!grid || !client) {
        if (status) status.textContent = "The shop is temporarily unavailable. Please try again shortly.";
        return;
    }

    let products = [];
    let activeCategory = "all";
    const MERCH_CATEGORY = "manic madhouse merch";
    const FESTIVE_CATEGORY = "festive collections";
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
            image.alt = product.name + " DTF transfer design";
            image.loading = "lazy";
            image.addEventListener("error", () => {
                image.hidden = true;
                console.error("Product image could not be loaded:", product.slug);
            }, { once: true });
            card.append(image);
        }
        card.append(element("h3", "", product.name));
        if (product.category && ![MERCH_CATEGORY, FESTIVE_CATEGORY].includes(normalise(product.category))) {
            const displayCategory = normalise(product.category) === "cars & jdm" ? "Cars & Bikes" : product.category;
            card.append(element("span", "tag", displayCategory));
        }
        if (product.description) card.append(element("p", "", product.description));
        card.append(element("div", "product-price", "From $" + Number(product.price || 0).toFixed(2)));
        if (product.shirt_price !== null && product.shirt_price !== undefined) {
            card.append(element("p", "product-shirt-price", "T-shirt: $" + Number(product.shirt_price).toFixed(2)));
        }
        const actions = element("div", "product-buttons");
        const link = element("a", "product-btn", "View Product");
        link.href = "/products/" + encodeURIComponent(product.slug) + "/";
        actions.append(link);

        const addTransfer = element("button", "mm-add-cart", "Add DTF Transfer");
        addTransfer.type = "button";
        addTransfer.dataset.productId = product.id;
        addTransfer.dataset.productName = product.name;
        addTransfer.dataset.productSlug = product.slug;
        addTransfer.dataset.variant = "transfer";
        addTransfer.dataset.price = product.price;
        actions.append(addTransfer);

        if (product.shirt_price !== null && product.shirt_price !== undefined && Number(product.shirt_price) > 0) {
            const addShirt = element("button", "mm-add-cart mm-add-cart-secondary", "Add Printed T-shirt");
            addShirt.type = "button";
            addShirt.dataset.productId = product.id;
            addShirt.dataset.productName = product.name;
            addShirt.dataset.productSlug = product.slug;
            addShirt.dataset.variant = "shirt";
            addShirt.dataset.price = product.shirt_price;
            actions.append(addShirt);
        }
        card.append(actions);
        return card;
    }

    function matchesSearch(product) {
        const term = normalise(search && search.value);
        return !term || [product.name, product.description, product.category]
            .some(value => normalise(value).includes(term));
    }

    function renderGrid(target, items, emptyMessage) {
        if (!target) return;
        target.replaceChildren();
        if (!items.length) {
            target.append(element("p", "shop-empty", emptyMessage));
            return;
        }
        items.forEach(product => target.append(makeCard(product)));
    }

    function renderProducts() {
        const merch = products.filter(p => normalise(p.category) === MERCH_CATEGORY);
        const festive = products.filter(p => normalise(p.category) === FESTIVE_CATEGORY);
        const designs = products.filter(p => ![MERCH_CATEGORY, FESTIVE_CATEGORY].includes(normalise(p.category)));
        const selected = normalise(activeCategory);
        const filteredDesigns = designs.filter(product => {
            if (!matchesSearch(product)) return false;
            if (selected === "all") return true;
            const category = normalise(product.category);
            if (selected === "cars & bikes") return category.includes("car") || category.includes("jdm") || category.includes("bike");
            return category.includes(selected);
        });
        renderGrid(grid, filteredDesigns,
            designs.length ? "No designs match your search or selected category. Try another filter." :
            "Our DTF designs are being refreshed. Preview your artwork in the 3D Mockup Studio.");
        renderGrid(merchGrid, merch.filter(matchesSearch),
            "New Manic Madhouse Merch is coming soon. Check back for updates.");
        renderGrid(festiveGrid, festive.filter(matchesSearch),
            "Our next Festive Collection is coming soon. Check back for seasonal designs.");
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
        if (festiveStatus) festiveStatus.textContent = "Loading festive collections...";
        try {
            const { data, error } = await client.from("products")
                .select("id,name,slug,description,price,shirt_price,category,image_path")
                .eq("published", true)
                .order("sort_order", { ascending: true })
                .order("name", { ascending: true });
            if (error) throw error;
            products = data || [];
            [status, merchStatus, festiveStatus].forEach(node => node && node.remove());
            renderProducts();
        } catch (error) {
            console.error("Unable to load shop products:", error);
            if (status) status.textContent = "We couldn't load the designs just now. Please refresh and try again.";
            if (merchStatus) merchStatus.textContent = "We couldn't load merch just now. Please refresh and try again.";
            if (festiveStatus) festiveStatus.textContent = "We couldn't load festive collections just now. Please refresh and try again.";
        }
    }
    loadProducts();
});