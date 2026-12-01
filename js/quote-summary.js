/*==================================================
MANIC MADHOUSE DTF DESIGNS
QUOTE SUMMARY
==================================================*/

document.addEventListener("DOMContentLoaded", function () {
  const quoteSummary = document.getElementById("quoteSummary");
  const clearQuotes = document.getElementById("clearQuotes");
  const designSummary = document.getElementById("designSummary");
  if (!quoteSummary) return;

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  let quoteItems = [];
  try {
    const stored = JSON.parse(localStorage.getItem("manicQuoteBasket") || "[]");
    quoteItems = Array.isArray(stored) ? stored : [];
  } catch (error) {
    console.error("QUOTE BASKET LOAD ERROR:", error);
  }

  function save() {
    localStorage.setItem("manicQuoteBasket", JSON.stringify(quoteItems));
  }

  function render() {
    quoteSummary.innerHTML = "";
    if (quoteItems.length === 0) {
      quoteSummary.innerHTML = "<p>No designs added yet.</p>";
      if (designSummary) designSummary.value = "";
      return;
    }

    let emailText = "";
    quoteItems.forEach((item, index) => {
      const colour = item.garmentColour || item.shirtColour || item.colour || "";
      const location = item.printLocation || item.location || "";
      const quantity = item.quantity || 1;
      const image = item.image ? `<img src="${escapeHTML(item.image)}" class="quote-summary-image" alt="Design preview">` : "";

      quoteSummary.insertAdjacentHTML("beforeend", `
        <div class="quote-summary-item">
          ${image}
          <h3>Design ${index + 1}</h3>
          <p>Colour: ${escapeHTML(colour)}</p>
          <p>Size: ${escapeHTML(item.shirtSize || "")}</p>
          <p>Garment: ${escapeHTML(item.garment || "DTF design")}</p>
          <p>Location: ${escapeHTML(location)}</p>
          <p>Design size: ${escapeHTML(item.designSize || "To be confirmed")}</p>
          ${item.artworkFileName ? `<p>Artwork file to attach: ${escapeHTML(item.artworkFileName)}</p>` : ""}
          ${item.source ? `<p>Added via: ${escapeHTML(item.source)}</p>` : ""}
          <p>Quantity: ${escapeHTML(quantity)}</p>
          <button class="remove-quote" type="button" data-id="${escapeHTML(item.id)}">Remove</button>
        </div>
      `);

      emailText += `
Design ${index + 1}
Colour: ${colour}
Size: ${item.shirtSize || ""}
Garment: ${item.garment || "DTF design"}
Garment Colour: ${colour || "N/A"}
Location: ${location || "N/A"}
Design size: ${item.designSize || "To be confirmed"}
Artwork file to attach: ${item.artworkFileName || "See attached artwork"}
Quantity: ${quantity}
Notes: ${item.notes || "N/A"}

`;
    });

    if (designSummary) designSummary.value = emailText;

    quoteSummary.querySelectorAll(".remove-quote").forEach((button) => {
      button.addEventListener("click", () => {
        const id = Number(button.dataset.id);
        quoteItems = quoteItems.filter((item) => Number(item.id) !== id);
        save();
        render();
      });
    });
  }

  if (clearQuotes) {
    clearQuotes.addEventListener("click", () => {
      quoteItems = [];
      save();
      render();
    });
  }

  render();
});
