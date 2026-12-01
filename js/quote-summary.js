/*==================================================
MANIC MADHOUSE DTF DESIGNS
QUOTE SUMMARY
CLEAN VERSION
==================================================*/


document.addEventListener(
"DOMContentLoaded",
function(){


const quoteSummary =
document.getElementById("quoteSummary");


const clearQuotes =
document.getElementById("clearQuotes");


const designSummary =
document.getElementById("designSummary");


if(!quoteSummary){
    return;
}



let quoteItems = [];

try {

quoteItems =
JSON.parse(
localStorage.getItem("manicQuoteBasket")
) || [];

} catch(error){

console.error(
"QUOTE BASKET LOAD ERROR:",
error
);

quoteItems = [];

}



function save(){

localStorage.setItem(
"manicQuoteBasket",
JSON.stringify(quoteItems)
);

}



function render(){


quoteSummary.innerHTML="";


if(quoteItems.length===0){


quoteSummary.innerHTML=
"<p>No designs added yet.</p>";


if(designSummary){
designSummary.value="";
}


return;

}



let emailText="";


quoteItems.forEach(
(item,index)=>{


quoteSummary.innerHTML += `

<div class="quote-summary-item">

${item.image ? `<img src="${item.image}" class="quote-summary-image" alt="Design preview">` : ""}


<h3>
Design ${index+1}
</h3>


<p>
Colour: ${item.garmentColour || item.shirtColour || item.colour || ""}
</p>


<p>
Size: ${item.shirtSize || ""}
</p>


<p>
Garment: ${item.garment || "DTF design"}
</p>
<p>
Location: ${item.printLocation || item.location || ""}
</p>
<p>
Design size: ${item.designSize || "To be confirmed"}
</p>
${item.artworkFileName ? `<p>Artwork file to attach: ${item.artworkFileName}</p>` : ""}
${item.source ? `<p>Added via: ${item.source}</p>` : ""}


<p>
Quantity: ${item.quantity || 1}
</p>


<button
class="remove-quote"
data-id="${item.id}">
Remove
</button>


</div>

`;



emailText += `

Design ${index+1}
Colour: ${item.colour}
Size: ${item.shirtSize}
Garment: ${item.garment || "DTF design"}
Garment Colour: ${item.garmentColour || item.shirtColour || item.colour || "N/A"}
Location: ${item.printLocation || item.location || "N/A"}
Design size: ${item.designSize || "To be confirmed"}
Artwork file to attach: ${item.artworkFileName || "See attached artwork"}
Quantity: ${item.quantity}
Notes: ${item.notes || "N/A"}

`;



});



if(designSummary){

designSummary.value =
emailText;

}



document
.querySelectorAll(".remove-quote")
.forEach(button=>{


button.onclick=function(){


const id =
Number(this.dataset.id);


quoteItems =
quoteItems.filter(
item=>item.id !== id
);


save();

render();


};


});


}



if(clearQuotes){


clearQuotes.onclick=function(){


quoteItems=[];

save();

render();


};


}



render();


});
