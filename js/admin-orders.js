(() => {
  const ADMIN_USER_ID = "3148c084-ee0c-4f52-aa97-39bde9761ca5";
  const STATUSES = ["unfulfilled", "processing", "shipped", "completed", "cancelled"];
  const label = value => String(value || "").replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  const money = (value, currency = "AUD") => new Intl.NumberFormat("en-AU", {
    style: "currency", currency: currency || "AUD"
  }).format(Number(value || 0));
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  window.initAdminOrders = async function(client, user) {
    const panel = document.getElementById("ordersPanel");
    const list = document.getElementById("ordersList");
    const refresh = document.getElementById("refreshOrders");
    if (!panel || !list || !client || !user || user.id !== ADMIN_USER_ID) return;

    panel.classList.remove("admin-hidden");

    async function loadOrders() {
      list.replaceChildren(el("p", "admin-muted", "Loading orders…"));
      if (refresh) refresh.disabled = true;
      const { data, error } = await client.functions.invoke("admin-orders", {
        body: { action: "list" }
      });
      if (refresh) refresh.disabled = false;
      if (error || data?.error) {
        list.replaceChildren(el("p", "admin-order-error", data?.error || error?.message || "Could not load orders."));
        return;
      }
      const orders = data?.orders || [];
      list.replaceChildren();
      if (!orders.length) {
        list.append(el("p", "admin-muted", "No orders have been placed yet."));
        return;
      }
      orders.forEach(order => {
        const card = el("article", "admin-order-card");
        const head = el("div", "admin-order-head");
        const title = el("h3", "", order.order_number || "Order");
        const date = el("span", "admin-muted", order.created_at ? new Date(order.created_at).toLocaleString("en-AU") : "");
        head.append(title, date);
        card.append(head);

        const badges = el("div", "admin-order-badges");
        badges.append(
          el("span", "admin-order-badge " + (order.payment_status === "paid" ? "is-paid" : ""), "Payment: " + label(order.payment_status)),
          el("span", "admin-order-badge", "Fulfilment: " + label(order.fulfillment_status))
        );
        card.append(badges);

        const customer = el("div", "admin-order-section");
        customer.append(el("strong", "", order.customer_name || "Customer"));
        if (order.customer_email) customer.append(el("div", "", order.customer_email));
        if (order.customer_phone) customer.append(el("div", "", order.customer_phone));
        const address = [
          order.shipping_address_line1, order.shipping_address_line2,
          [order.shipping_city, order.shipping_state, order.shipping_postcode].filter(Boolean).join(" "),
          order.shipping_country
        ].filter(Boolean).join(", ");
        if (address) customer.append(el("div", "admin-muted", address));
        card.append(customer);

        const itemList = el("div", "admin-order-items");
        (order.order_items || []).forEach(item => {
          const variant = item.product_variant === "shirt" ? "Printed T-shirt" : "DTF transfer";
          itemList.append(el("div", "", (item.product_name || "Product") + " — " + variant + " × " + item.quantity + " · " + money(item.line_total, order.currency)));
        });
        card.append(itemList);

        const totals = el("div", "admin-order-totals");
        totals.append(
          el("div", "", "Subtotal: " + money(order.subtotal, order.currency)),
          el("div", "", "Shipping: " + money(order.shipping_total, order.currency)),
          el("strong", "", "Total: " + money(order.total, order.currency))
        );
        card.append(totals);

        const controls = el("div", "admin-order-controls");
        const select = document.createElement("select");
        select.setAttribute("aria-label", "Fulfilment status for " + order.order_number);
        STATUSES.forEach(status => {
          const option = document.createElement("option");
          option.value = status;
          option.textContent = label(status);
          select.append(option);
        });
        select.value = STATUSES.includes(order.fulfillment_status) ? order.fulfillment_status : "unfulfilled";
        const save = el("button", "btn-secondary", "Save status");
        save.type = "button";
        save.addEventListener("click", async () => {
          save.disabled = true;
          save.textContent = "Saving…";
          const { data: result, error: updateError } = await client.functions.invoke("admin-orders", {
            body: { action: "update_fulfillment", order_id: order.id, fulfillment_status: select.value }
          });
          if (updateError || result?.error) {
            window.alert(result?.error || updateError?.message || "Could not update order.");
            save.disabled = false;
            save.textContent = "Save status";
            return;
          }
          save.textContent = "Saved";
          await loadOrders();
        });
        controls.append(select, save);
        card.append(controls);
        list.append(card);
      });
    }

    if (refresh && !refresh.dataset.bound) {
      refresh.dataset.bound = "1";
      refresh.addEventListener("click", loadOrders);
    }
    await loadOrders();
  };
})();