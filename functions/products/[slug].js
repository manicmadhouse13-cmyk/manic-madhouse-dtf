const SUPABASE_URL = "https://ymkmpsgossabyznwhluk.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlta21wc2dvc3NhYnl6bndobHVrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ1NDE0MTEsImV4cCI6MjEwMDExNzQxMX0.5YLtkFTon-5Qkm_hIBwcQb-0JZFCTyNw1QnlAzerxAg";
const SITE_URL = "https://www.manicmadhousedtfdesigns.com";

function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
}

function publicImageUrl(path) {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    const safePath = String(path).split("/").map(encodeURIComponent).join("/");
    return SUPABASE_URL + "/storage/v1/object/public/product-images/" + safePath;
}

function productDescription(product) {
    const name = product.name || "Custom design";
    const category = String(product.category || "").toLowerCase();
    let base = String(product.description || "").trim();

    if (!base) {
        if (category.includes("merch")) {
            base = "Show your Manic Madhouse style with " + name + ", part of the Manic Madhouse branded merchandise collection.";
        } else if (category.includes("festive")) {
            base = "Celebrate the season with the " + name + " DTF transfer design, ready to press onto suitable garments.";
        } else if (category.includes("car") || category.includes("jdm") || category.includes("bike")) {
            base = "Explore the " + name + " automotive-inspired DTF transfer, designed for suitable custom shirts, hoodies and apparel.";
        } else if (category.includes("country")) {
            base = "Add country-inspired style with the " + name + " DTF transfer for suitable shirts, hoodies and custom apparel.";
        } else if (category.includes("funny")) {
            base = "Add some personality with the " + name + " funny DTF transfer for suitable shirts, hoodies and custom apparel.";
        } else {
            base = "Shop the " + name + " DTF transfer from Manic Madhouse DTF Designs, ready to press onto suitable garments.";
        }
    }

    const tail = " Sydney-based, with Australia-wide shipping from Manic Madhouse DTF Designs.";
    const combined = base.replace(/\s+/g, " ").trim();
    return (combined + tail).slice(0, 300);
}

function pageResponse(product) {
    const slug = String(product.slug);
    const canonical = SITE_URL + "/products/" + encodeURIComponent(slug) + "/";
    const title = product.name + (String(product.category || "").toLowerCase().includes("merch") ? " | Manic Madhouse Merch" : " DTF Transfer | Manic Madhouse");
    const description = productDescription(product);
    const image = publicImageUrl(product.image_path);
    const price = Number(product.price || 0).toFixed(2);
    const shirtPrice = product.shirt_price === null || product.shirt_price === undefined
        ? "" : Number(product.shirt_price).toFixed(2);
    const category = product.category || "DTF Transfer";
    const isMerch = String(category).toLowerCase().includes("merch");
    const schema = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": product.name,
        "description": description,
        "image": image ? [image] : undefined,
        "sku": slug,
        "category": category,
        "brand": { "@type": "Brand", "name": "Manic Madhouse DTF Designs" },
        "offers": {
            "@type": "Offer",
            "url": canonical,
            "priceCurrency": "AUD",
            "price": price,
        }
    };
    const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": SITE_URL + "/" },
            { "@type": "ListItem", "position": 2, "name": "Shop DTF Transfers", "item": SITE_URL + "/shop.html" },
            { "@type": "ListItem", "position": 3, "name": product.name, "item": canonical }
        ]
    };
    const schemaText = JSON.stringify([schema, breadcrumbSchema]).replace(/</g, "\\u003c");
    const imageMarkup = image
        ? '<img class="product-detail-image" src="' + escapeHtml(image) + '" alt="' + escapeHtml(product.name + (isMerch ? " Manic Madhouse merchandise" : " DTF transfer design")) + '" fetchpriority="high">'
        : "";
    const priceMarkup = '<p class="product-price">' + (isMerch ? "Merchandise: $" : "DTF transfer: $") + price + '</p>' +
        (shirtPrice ? '<p class="product-shirt-price">Custom print on T-shirt: $' + shirtPrice + '</p>' : "");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${escapeHtml(canonical)}">
<meta name="robots" content="index,follow">
<meta property="og:type" content="product">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(canonical)}">
${image ? '<meta property="og:image" content="' + escapeHtml(image) + '">' : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(title)}">
<meta name="twitter:description" content="${escapeHtml(description)}">
${image ? '<meta name="twitter:image" content="' + escapeHtml(image) + '">' : ""}
<script type="application/ld+json">${schemaText}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-0QB12846MN"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-0QB12846MN');</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css">
<style>
.product-detail{padding:70px 0 90px}.product-detail-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:55px;align-items:start}.product-detail-image{width:100%;max-height:680px;object-fit:contain;background:#15151e;border-radius:24px;padding:20px}.product-detail-copy h1{font-size:clamp(32px,5vw,52px);margin:18px 0}.product-detail-copy p{line-height:1.8;margin:14px 0}.product-price{font-size:25px;font-weight:800;color:#fff}.product-shirt-price{font-size:17px}.product-actions{display:flex;gap:14px;flex-wrap:wrap;margin-top:28px}.product-breadcrumb{font-size:14px;color:#cfcfcf;margin-bottom:25px}.product-detail-copy h2{margin-top:32px;font-size:24px}.product-benefits{list-style:disc;padding-left:22px;color:#cfcfcf;margin-top:12px}.product-benefits li{margin:8px 0}@media(max-width:760px){.product-detail-grid{grid-template-columns:1fr;gap:30px}.product-detail{padding:40px 0 60px}}
</style>
</head>
<body>
<div class="announcement-bar">🚚 FREE Australia Wide Shipping on Orders Over $150</div>
<header><div class="container"><nav>
<a href="/" class="logo"><img src="/logo.png" alt="Manic Madhouse DTF Designs"></a>
<ul>
<li><a href="/">Home</a></li><li><a href="/shop.html">Shop DTF Transfers</a></li>
<li><a href="/index.html#wedding">Wedding Printing</a></li><li><a href="/index.html#business">Business Printing</a></li>
<li><a href="/mockup.html">3D Mockup Studio</a></li><li><a href="/contact.html">Contact</a></li>
</ul><a href="/quote.html" class="btn-primary">Request a Quote</a>
</nav></div></header>
<main>
<section class="product-detail"><div class="container">
<div class="product-breadcrumb"><a href="/">Home</a> / <a href="/shop.html">Shop</a> / ${escapeHtml(product.name)}</div>
<div class="product-detail-grid">
<div>${imageMarkup}</div>
<div class="product-detail-copy">
<span class="tag">${escapeHtml(category)}</span>
<h1>${escapeHtml(product.name)}${isMerch ? "" : " DTF Transfer"}</h1>
${priceMarkup}
<p>${escapeHtml(description)}</p>
<h2>${isMerch ? "About This Merch" : "Perfect For"}</h2>
<p>${isMerch ? "Show off your Manic Madhouse style. Contact us for details about this item." : "Suitable for custom T-shirts, hoodies, jumpers, tote bags and other compatible garments. Always follow the supplied heat-press application instructions."}</p>
<div class="product-actions"><a href="/quote.html" class="btn-primary">Request a Quote</a><a href="/shop.html" class="btn-secondary">Back to Shop</a></div>
<h2>Shipping Australia-Wide</h2>
<p>Manic Madhouse DTF Designs is based in Sydney and ships orders Australia-wide. Free Australia-wide shipping is available on orders over $150.</p>
</div></div></div></section>
</main>
<footer><div class="container footer-grid">
<div class="footer-about"><img src="/logo.png" class="footer-logo" alt="Manic Madhouse DTF Designs"><p>Sydney-based DTF transfers, funny Aussie designs, custom apparel, workwear, stickers and branded merchandise. Shipping Australia-wide.</p></div>
<div class="footer-links"><h3>Quick Links</h3><ul><li><a href="/">Home</a></li><li><a href="/shop.html">Shop DTF Transfers</a></li><li><a href="/shipping.html">Shipping &amp; Returns</a></li><li><a href="/contact.html">Contact</a></li></ul></div>
<div class="footer-contact"><h3>Contact</h3><p>🇦🇺 Sydney &amp; Australia-Wide</p><p>📧 info@manicmadhouse.com.au</p><div class="social-icons"><a href="https://www.instagram.com/manic_madhouse_dtf_designs" target="_blank" rel="noopener noreferrer">Instagram</a></div></div>
</div><div class="footer-bottom"><p>© 2026 Manic Madhouse DTF Designs • All Rights Reserved</p></div></footer>
</body></html>`;

    return new Response(html, {
        headers: {
            "content-type": "text/html; charset=UTF-8",
            "cache-control": "public, max-age=300, s-maxage=900"
        }
    });
}

export async function onRequestGet(context) {
    const slug = String(context.params.slug || "").trim();
    if (!slug || slug.length > 180 || slug.includes("/")) {
        return new Response("Product not found", { status: 404 });
    }

    const query = new URLSearchParams({
        select: "name,slug,description,price,shirt_price,category,image_path",
        slug: "eq." + slug,
        published: "eq.true",
        limit: "1"
    });
    const response = await fetch(SUPABASE_URL + "/rest/v1/products?" + query.toString(), {
        headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: "Bearer " + SUPABASE_ANON_KEY,
            Accept: "application/json"
        }
    });

    if (!response.ok) {
        return new Response("Product information is temporarily unavailable.", {
            status: 503,
            headers: { "content-type": "text/plain; charset=UTF-8", "cache-control": "no-store" }
        });
    }

    const products = await response.json();
    if (!Array.isArray(products) || !products.length) {
        return new Response("Product not found", {
            status: 404,
            headers: { "content-type": "text/plain; charset=UTF-8", "cache-control": "public, max-age=60" }
        });
    }

    return pageResponse(products[0]);
}
