(() => {
    "use strict";
    const STORAGE_KEY = "manicMadhouseCartV1";
    const CHECKOUT_URL = "https://ymkmpsgossabyznwhluk.supabase.co/functions/v1/create-checkout-session";
    const money = n => "$" + Number(n || 0).toFixed(2);
    const readCart = () => {
        try {
            const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
            return Array.isArray(value) ? value : [];
        } catch (_) { return []; }
    };
    let cart = readCart();
    let modal, countBadge, subtotalNode, shippingNode, totalNode, linesNode, messageNode;
    const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    const subtotal = () => cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    const shipping = () => subtotal() >= 150 ? 0 : 15;
    const total = () => subtotal() + shipping();
    const itemCount = () => cart.reduce((sum, item) => sum + item.quantity, 0);
    const safeText = value => String(value || "");

    function injectStyles() {
        if (document.getElementById("mm-cart-styles")) return;
        const style = document.createElement("style");
        style.id = "mm-cart-styles";
        style.textContent = `
        .mm-cart-fab{position:fixed;right:16px;bottom:18px;z-index:9998;background:#171717;color:#fff;border:2px solid #ffbf00;border-radius:999px;padding:12px 17px;font-weight:800;box-shadow:0 4px 18px #0005;cursor:pointer}
        .mm-cart-count{display:inline-flex;min-width:22px;height:22px;align-items:center;justify-content:center;background:#ffbf00;color:#111;border-radius:50%;margin-left:6px;font-size:12px}
        .mm-add-cart{border:0;border-radius:7px;padding:10px 12px;margin:5px 4px 0 0;background:#ffbf00;color:#111;font-weight:800;cursor:pointer}
        .mm-add-cart-secondary{background:#242424;color:#fff;border:1px solid #ffbf00}
        .mm-cart-overlay{position:fixed;inset:0;background:#000a;z-index:10000;display:none;align-items:center;justify-content:center;padding:12px}
        .mm-cart-overlay.mm-open{display:flex}
        .mm-cart-panel{width:min(620px,100%);max-height:92vh;overflow:auto;background:#fff;color:#171717;border-radius:14px;padding:20px;box-shadow:0 12px 40px #0008;font-family:Arial,sans-serif}
        .mm-cart-head{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid #ddd;padding-bottom:12px}
        .mm-cart-head h2{margin:0;font-size:24px}
        .mm-cart-close{font-size:26px;border:0;background:none;cursor:pointer}
        .mm-cart-line{display:grid;grid-template-columns:1fr auto;gap:10px;padding:13px 0;border-bottom:1px solid #eee}
        .mm-cart-line strong{display:block}.mm-cart-line small{color:#555}
        .mm-cart-controls{display:flex;align-items:center;gap:7px;margin-top:8px}
        .mm-cart-controls button{border:1px solid #bbb;background:#f5f5f5;border-radius:5px;padding:4px 10px;cursor:pointer}
        .mm-cart-remove{color:#9b1515!important}
        .mm-cart-totals{margin:16px 0;padding:12px;background:#f7f7f7;border-radius:8px}
        .mm-cart-total-row{display:flex;justify-content:space-between;margin:7px 0}
        .mm-cart-total-row.final{font-size:20px;font-weight:800;border-top:1px solid #ccc;padding-top:10px}
        .mm-cart-form label{display:block;font-weight:700;margin:10px 0 4px}
        .mm-cart-form input{box-sizing:border-box;width:100%;padding:11px;border:1px solid #aaa;border-radius:6px;font-size:16px}
        .mm-cart-checkout{width:100%;padding:14px;background:#171717;color:#fff;border:2px solid #ffbf00;border-radius:8px;font-size:16px;font-weight:800;cursor:pointer;margin-top:12px}
        .mm-cart-checkout:disabled{opacity:.55;cursor:wait}
        .mm-cart-note{font-size:13px;color:#444;line-height:1.4}.mm-cart-message{padding:9px;border-radius:6px;background:#fff3cd;color:#624d00;margin-top:10px;display:none}
        .mm-cart-empty{text-align:center;padding:24px 10px;color:#555}
        @media(max-width:480px){.mm-cart-panel{padding:15px}.mm-cart-fab{right:10px;bottom:10px}}
        `;
        document.head.append(style);
    }

    function buildModal() {
        if (modal) return;
        injectStyles();
        const fab = document.createElement("button");
        fab.className = "mm-cart-fab";
        fab.type = "button";
        fab.innerHTML = '🛒 Basket <span class="mm-cart-count">0</span>';
        fab.addEventListener("click", open);
        document.body.append(fab);
        countBadge = fab.querySelector(".mm-cart-count");

        modal = document.createElement("div");
        modal.className = "mm-cart-overlay";
        modal.innerHTML = `
          <section class="mm-cart-panel" role="dialog" aria-modal="true" aria-label="Shopping basket">
            <div class="mm-cart-head"><h2>Your Basket</h2><button type="button" class="mm-cart-close" aria-label="Close basket">×</button></div>
            <div class="mm-cart-lines"></div>
            <div class="mm-cart-totals">
              <div class="mm-cart-total-row"><span>Subtotal</span><strong class="mm-subtotal">$0.00</strong></div>
              <div class="mm-cart-total-row"><span>Shipping</span><strong class="mm-shipping">$15.00</strong></div>
              <div class="mm-cart-total-row final"><span>Total (AUD)</span><strong class="mm-total">$15.00</strong></div>
              <p class="mm-cart-note">Australia-wide shipping is $15 for orders under $150. Orders of $150 or more ship free.</p>
            </div>
            <form class="mm-cart-form">
              <label for="mm-customer-name">Your name</label><input id="mm-customer-name" name="name" autocomplete="name" required minlength="2">
              <label for="mm-customer-email">Email address</label><input id="mm-customer-email" name="email" type="email" autocomplete="email" required>
              <button class="mm-cart-checkout" type="submit">Pay Securely by Card</button>
            </form>
            <div class="mm-cart-message" role="status"></div>
          </section>`;
        document.body.append(modal);
        linesNode = modal.querySelector(".mm-cart-lines");
        subtotalNode = modal.querySelector(".mm-subtotal");
        shippingNode = modal.querySelector(".mm-shipping");
        totalNode = modal.querySelector(".mm-total");
        messageNode = modal.querySelector(".mm-cart-message");
        modal.querySelector(".mm-cart-close").addEventListener("click", close);
        modal.addEventListener("click", event => { if (event.target === modal) close(); });
        modal.querySelector("form").addEventListener("submit", checkout);
        document.addEventListener("keydown", event => { if (event.key === "Escape") close(); });
        render();
    }

    function open() { buildModal(); modal.classList.add("mm-open"); }
    function close() { if (modal) modal.classList.remove("mm-open"); }
    function render() {
        if (!modal) return;
        countBadge.textContent = String(itemCount());
        linesNode.replaceChildren();
        if (!cart.length) {
            const empty = document.createElement("p");
            empty.className = "mm-cart-empty";
            empty.textContent = "Your basket is empty. Add a design to get started.";
            linesNode.append(empty);
        } else {
            cart.forEach((item, index) => {
                const line = document.createElement("div");
                line.className = "mm-cart-line";
                const info = document.createElement("div");
                const title = document.createElement("strong");
                title.textContent = item.name;
                const variant = document.createElement("small");
                variant.textContent = item.variant === "shirt" ? "Printed T-shirt" : "DTF Transfer";
                info.append(title, variant);
                const controls = document.createElement("div");
                controls.className = "mm-cart-controls";
                const minus = document.createElement("button");
                minus.type = "button"; minus.textContent = "−"; minus.setAttribute("aria-label", "Decrease quantity");
                minus.addEventListener("click", () => change(index, -1));
                const qty = document.createElement("span"); qty.textContent = String(item.quantity);
                const plus = document.createElement("button");
                plus.type = "button"; plus.textContent = "+"; plus.setAttribute("aria-label", "Increase quantity");
                plus.addEventListener("click", () => change(index, 1));
                const remove = document.createElement("button");
                remove.type = "button"; remove.textContent = "Remove"; remove.className = "mm-cart-remove";
                remove.addEventListener("click", () => { cart.splice(index, 1); save(); render(); });
                controls.append(minus, qty, plus, remove);
                info.append(controls);
                const price = document.createElement("strong");
                price.textContent = money(item.price * item.quantity);
                line.append(info, price);
                linesNode.append(line);
            });
        }
        subtotalNode.textContent = money(subtotal());
        shippingNode.textContent = shipping() === 0 ? "FREE" : money(shipping());
        totalNode.textContent = money(total());
        const checkoutButton = modal.querySelector(".mm-cart-checkout");
        checkoutButton.disabled = cart.length === 0;
    }
    function change(index, delta) {
        if (!cart[index]) return;
        cart[index].quantity = Math.max(1, Math.min(20, cart[index].quantity + delta));
        save(); render();
    }
    function addItem(data) {
        const productId = Number(data.productId || data.product_id);
        const variant = data.variant;
        const price = Number(data.price);
        const quantity = Number(data.quantity || 1);
        if (!Number.isSafeInteger(productId) || productId <= 0 || !["transfer", "shirt"].includes(variant) ||
            !Number.isFinite(price) || price <= 0) {
            alert("This product option cannot be added to the basket.");
            return;
        }
        const key = productId + ":" + variant;
        const existing = cart.find(item => item.key === key);
        if (existing) existing.quantity = Math.min(20, existing.quantity + quantity);
        else cart.push({
            key, product_id: productId, name: safeText(data.productName || data.name),
            slug: safeText(data.productSlug || data.slug), variant, price, quantity: Math.min(20, quantity)
        });
        save(); buildModal(); render();
        const old = document.title;
        document.title = "Added to basket";
        setTimeout(() => { document.title = old; }, 1000);
    }
    async function checkout(event) {
        event.preventDefault();
        if (!cart.length) return;
        const form = event.currentTarget;
        const button = form.querySelector("button[type=submit]");
        const name = form.elements.name.value.trim();
        const email = form.elements.email.value.trim();
        messageNode.style.display = "none";
        button.disabled = true;
        button.textContent = "Connecting to secure checkout…";
        try {
            const response = await fetch(CHECKOUT_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    customer_name: name,
                    customer_email: email,
                    items: cart.map(item => ({
                        product_id: item.product_id, variant: item.variant, quantity: item.quantity
                    }))
                })
            });
            const result = await response.json();
            if (!response.ok || !result.url) throw new Error(result.error || "Checkout could not be started.");
            window.location.href = result.url;
        } catch (error) {
            messageNode.textContent = error.message || "Something went wrong. Please try again.";
            messageNode.style.display = "block";
            button.disabled = false;
            button.textContent = "Pay Securely by Card";
        }
    }

    document.addEventListener("click", event => {
        const button = event.target.closest(".mm-add-cart");
        if (!button) return;
        event.preventDefault();
        addItem(button.dataset);
        const original = button.textContent;
        button.textContent = "Added ✓";
        setTimeout(() => { button.textContent = original; }, 1200);
    });

    document.addEventListener("DOMContentLoaded", () => {
        buildModal();
        const params = new URLSearchParams(location.search);
        const checkoutState = params.get("checkout");
        if (checkoutState === "success") {
            localStorage.removeItem(STORAGE_KEY);
            cart = [];
            buildModal(); render();
            const notice = document.createElement("div");
            notice.setAttribute("role", "status");
            notice.style.cssText = "margin:15px auto;padding:14px;max-width:900px;background:#e5f7e9;border:1px solid #31834a;border-radius:8px;color:#164b26;font-weight:700";
            notice.textContent = "Thank you! Stripe has returned you to Manic Madhouse. Your payment is being confirmed and your order will be processed once payment is verified.";
            const main = document.querySelector("main") || document.body;
            main.prepend(notice);
            params.delete("checkout"); params.delete("session_id");
            history.replaceState({}, "", location.pathname + (params.toString() ? "?" + params : "") + location.hash);
        } else if (checkoutState === "cancelled") {
            const notice = document.createElement("div");
            notice.style.cssText = "margin:15px auto;padding:14px;max-width:900px;background:#fff3cd;border:1px solid #d6a400;border-radius:8px;color:#624d00";
            notice.textContent = "Checkout was cancelled. Your basket is still saved if you would like to try again.";
            (document.querySelector("main") || document.body).prepend(notice);
            params.delete("checkout");
            history.replaceState({}, "", location.pathname + (params.toString() ? "?" + params : "") + location.hash);
        }
    });
    if (document.readyState !== "loading") buildModal();
})();