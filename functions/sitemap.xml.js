const SUPABASE_URL = "https://ymkmpsgossabyznwhluk.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlta21wc2dvc3NhYnl6bndobHVrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ1NDE0MTEsImV4cCI6MjEwMDExNzQxMX0.5YLtkFTon-5Qkm_hIBwcQb-0JZFCTyNw1QnlAzerxAg";
const SITE_URL = "https://www.manicmadhousedtfdesigns.com";

export async function onRequestGet() {
    const staticPaths = [
        "/", "/shop.html", "/mockup.html", "/contact.html",
        "/quote.html", "/shipping.html", "/gallery.html", "/privacy.html"
    ];
    const query = new URLSearchParams({
        select: "slug",
        published: "eq.true",
        order: "name.asc"
    });
    const response = await fetch(SUPABASE_URL + "/rest/v1/products?" + query.toString(), {
        headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: "Bearer " + SUPABASE_ANON_KEY,
            Accept: "application/json"
        }
    });

    if (!response.ok) {
        return new Response("Unable to generate sitemap", {
            status: 503,
            headers: { "content-type": "text/plain; charset=UTF-8" }
        });
    }

    const products = await response.json();
    const productPaths = Array.isArray(products)
        ? products.filter(item => item.slug).map(item => "/products/" + encodeURIComponent(item.slug) + "/")
        : [];
    const urls = [...staticPaths, ...productPaths];
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        urls.map(path => "  <url><loc>" + SITE_URL + path.replace(/&/g, "&amp;") + "</loc></url>").join("\n") +
        "\n</urlset>\n";

    return new Response(xml, {
        headers: {
            "content-type": "application/xml; charset=UTF-8",
            "cache-control": "public, max-age=300, s-maxage=900"
        }
    });
}
