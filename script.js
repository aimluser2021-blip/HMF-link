const MENU_KEY = "freshmart-menu";
const SALES_KEY = "freshmart-sales";
const SETTINGS = {
  businessName: "HMF Chemical Enterprises",
  upiId: "hmfchemical@upi",
  payeeName: "HMF Chemical Enterprises",
  taxRate: 0.05
};

const createSvgImage = (title, start, end) => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${start}" />
          <stop offset="100%" stop-color="${end}" />
        </linearGradient>
      </defs>
      <rect width="800" height="520" fill="url(#g)" rx="32" />
      <circle cx="660" cy="120" r="90" fill="rgba(255,255,255,0.22)" />
      <circle cx="130" cy="390" r="110" fill="rgba(255,255,255,0.14)" />
      <rect x="245" y="125" width="310" height="250" rx="30" fill="rgba(255,255,255,0.84)" />
      <rect x="292" y="94" width="216" height="58" rx="16" fill="#fff" />
      <rect x="312" y="184" width="176" height="18" rx="9" fill="${start}" opacity="0.7" />
      <rect x="312" y="222" width="144" height="18" rx="9" fill="${start}" opacity="0.58" />
      <rect x="312" y="260" width="196" height="18" rx="9" fill="${start}" opacity="0.5" />
      <text x="400" y="128" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" font-weight="700" fill="${end}">
        ${title}
      </text>
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

const sampleMenu = [
  {
    id: crypto.randomUUID(),
    name: "Detergent Cake",
    price: 45,
    category: "Laundry essentials",
    description: "Strong cleaning bar for daily clothes washing.",
    image: createSvgImage("Detergent Cake", "#ffb703", "#fb8500")
  },
  {
    id: crypto.randomUUID(),
    name: "Detergent Powder",
    price: 120,
    category: "Laundry essentials",
    description: "Fresh fragrance powder with deep stain cleaning.",
    image: createSvgImage("Detergent Powder", "#8ecae6", "#219ebc")
  },
  {
    id: crypto.randomUUID(),
    name: "Liquid Detergent",
    price: 180,
    category: "Premium cleaning",
    description: "Liquid wash for soft clothes and quick rinsing.",
    image: createSvgImage("Liquid Detergent", "#90be6d", "#43aa8b")
  }
];

let menuItems = loadMenu();
let sales = loadSales();
let cart = [];
let editingId = null;
let saleSavedForCurrentCart = false;

const menuGrid = document.getElementById("menuGrid");
const cartItems = document.getElementById("cartItems");
const searchInput = document.getElementById("searchInput");
const menuForm = document.getElementById("menuForm");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const clearCartBtn = document.getElementById("clearCartBtn");
const payNowBtn = document.getElementById("payNowBtn");
const printBillBtn = document.getElementById("printBillBtn");
const resetMenuBtn = document.getElementById("resetMenuBtn");

function loadMenu() {
  const storedMenu = localStorage.getItem(MENU_KEY);
  if (!storedMenu) {
    localStorage.setItem(MENU_KEY, JSON.stringify(sampleMenu));
    return sampleMenu;
  }
  return JSON.parse(storedMenu);
}

function loadSales() {
  const storedSales = localStorage.getItem(SALES_KEY);
  return storedSales ? JSON.parse(storedSales) : [];
}

function persistMenu() {
  localStorage.setItem(MENU_KEY, JSON.stringify(menuItems));
}

function persistSales() {
  localStorage.setItem(SALES_KEY, JSON.stringify(sales));
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value);
}

function getCartSummary() {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = Math.round(subtotal * SETTINGS.taxRate);
  const total = subtotal + tax;
  return { subtotal, tax, total };
}

function getMonthlySales() {
  const now = new Date();
  return sales.filter((order) => {
    const orderDate = new Date(order.createdAt);
    return orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
  });
}

function renderMenu(items = menuItems) {
  if (!items.length) {
    menuGrid.innerHTML = '<div class="empty-state">No items found. Add a new product from the manage menu form.</div>';
    return;
  }

  menuGrid.innerHTML = items.map((item) => `
    <article class="menu-card">
      <img src="${item.image || createSvgImage(item.name, "#f4a261", "#e76f51")}" alt="${item.name}">
      <div class="menu-content">
        <div class="menu-top">
          <div>
            <h3>${item.name}</h3>
            <div class="category">${item.category}</div>
          </div>
          <div class="price">${formatCurrency(item.price)}</div>
        </div>
        <p>${item.description || "No description added yet."}</p>
        <div class="menu-actions">
          <button class="primary-btn" type="button" onclick="addToCart('${item.id}')">Add to cart</button>
          <button class="small-btn" type="button" onclick="startEdit('${item.id}')">Edit</button>
          <button class="small-btn delete" type="button" onclick="deleteItem('${item.id}')">Delete</button>
        </div>
      </div>
    </article>
  `).join("");
}

function renderCart() {
  if (!cart.length) {
    cartItems.innerHTML = '<div class="empty-card">Cart is empty. Click any product to add it directly to the bill.</div>';
  } else {
    cartItems.innerHTML = cart.map((item) => `
      <div class="cart-item">
        <div>
          <h3>${item.name}</h3>
          <p class="cart-meta">${formatCurrency(item.price)} each</p>
        </div>
        <div>
          <div class="quantity-controls">
            <button type="button" onclick="changeQuantity('${item.id}', -1)">-</button>
            <strong>${item.quantity}</strong>
            <button type="button" onclick="changeQuantity('${item.id}', 1)">+</button>
          </div>
          <p class="cart-meta">${formatCurrency(item.price * item.quantity)}</p>
        </div>
      </div>
    `).join("");
  }

  const { subtotal, tax, total } = getCartSummary();
  document.getElementById("subtotalAmount").textContent = formatCurrency(subtotal);
  document.getElementById("taxAmount").textContent = formatCurrency(tax);
  document.getElementById("totalAmount").textContent = formatCurrency(total);
  updateQrCode(total);
}

function renderReport() {
  const monthlySales = getMonthlySales();
  const totalRevenue = monthlySales.reduce((sum, order) => sum + order.total, 0);
  const averageOrder = monthlySales.length ? Math.round(totalRevenue / monthlySales.length) : 0;

  document.getElementById("menuCount").textContent = menuItems.length;
  document.getElementById("monthlyOrders").textContent = monthlySales.length;
  document.getElementById("monthlyRevenue").textContent = formatCurrency(totalRevenue);
  document.getElementById("reportOrders").textContent = monthlySales.length;
  document.getElementById("reportRevenue").textContent = formatCurrency(totalRevenue);
  document.getElementById("reportAverage").textContent = formatCurrency(averageOrder);

  const tbody = document.getElementById("salesTableBody");
  if (!monthlySales.length) {
    tbody.innerHTML = '<tr><td colspan="3" class="empty-state">No sales recorded for this month yet.</td></tr>';
    return;
  }

  tbody.innerHTML = monthlySales.slice().reverse().map((order) => `
    <tr>
      <td>${new Date(order.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</td>
      <td>${order.items.map((item) => `${item.name} x${item.quantity}`).join(", ")}</td>
      <td>${formatCurrency(order.total)}</td>
    </tr>
  `).join("");
}

function updateQrCode(amount) {
  const safeAmount = amount > 0 ? amount : 1;
  const upiUrl = `upi://pay?pa=${encodeURIComponent(SETTINGS.upiId)}&pn=${encodeURIComponent(SETTINGS.payeeName)}&am=${safeAmount}&cu=INR`;
  const qrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(upiUrl)}&size=240`;
  document.getElementById("qrImage").src = qrUrl;
  document.getElementById("upiText").textContent = upiUrl;
}

function addToCart(id) {
  const item = menuItems.find((entry) => entry.id === id);
  if (!item) return;

  const existing = cart.find((entry) => entry.id === id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ ...item, quantity: 1 });
  }

  saleSavedForCurrentCart = false;
  renderCart();
}

function changeQuantity(id, delta) {
  cart = cart
    .map((item) => item.id === id ? { ...item, quantity: item.quantity + delta } : item)
    .filter((item) => item.quantity > 0);

  saleSavedForCurrentCart = false;
  renderCart();
}

function clearCart() {
  cart = [];
  saleSavedForCurrentCart = false;
  renderCart();
}

function deleteItem(id) {
  menuItems = menuItems.filter((item) => item.id !== id);
  cart = cart.filter((item) => item.id !== id);
  saleSavedForCurrentCart = false;
  if (editingId === id) {
    resetForm();
  }
  persistMenu();
  renderMenu(getFilteredItems());
  renderCart();
  renderReport();
}

function startEdit(id) {
  const item = menuItems.find((entry) => entry.id === id);
  if (!item) return;

  editingId = id;
  document.getElementById("itemId").value = item.id;
  document.getElementById("itemName").value = item.name;
  document.getElementById("itemPrice").value = item.price;
  document.getElementById("itemCategory").value = item.category;
  document.getElementById("itemImage").value = item.image.startsWith("data:image") ? "" : item.image;
  document.getElementById("itemDescription").value = item.description || "";
  document.getElementById("itemName").focus();
}

function resetForm() {
  editingId = null;
  menuForm.reset();
  document.getElementById("itemId").value = "";
}

function getFilteredItems() {
  const term = searchInput.value.trim().toLowerCase();
  if (!term) return menuItems;
  return menuItems.filter((item) =>
    item.name.toLowerCase().includes(term) ||
    item.category.toLowerCase().includes(term) ||
    (item.description || "").toLowerCase().includes(term)
  );
}

function saveMenuItem(event) {
  event.preventDefault();

  const name = document.getElementById("itemName").value.trim();
  const price = Number(document.getElementById("itemPrice").value);
  const category = document.getElementById("itemCategory").value.trim();
  const imageInput = document.getElementById("itemImage").value.trim();
  const description = document.getElementById("itemDescription").value.trim();

  const product = {
    id: editingId || crypto.randomUUID(),
    name,
    price,
    category,
    description,
    image: imageInput || createSvgImage(name, "#ffd166", "#ef476f")
  };

  if (editingId) {
    menuItems = menuItems.map((item) => item.id === editingId ? product : item);
    cart = cart.map((item) => item.id === editingId ? { ...product, quantity: item.quantity } : item);
  } else {
    menuItems.push(product);
  }

  saleSavedForCurrentCart = false;
  persistMenu();
  resetForm();
  renderMenu(getFilteredItems());
  renderCart();
  renderReport();
}

function checkout() {
  if (!cart.length) {
    window.alert("Cart is empty. Add products before payment.");
    return;
  }

  const summary = getCartSummary();
  if (!saleSavedForCurrentCart) {
    sales.push({
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      items: cart.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        price: item.price
      })),
      subtotal: summary.subtotal,
      tax: summary.tax,
      total: summary.total
    });
    persistSales();
    renderReport();
    saleSavedForCurrentCart = true;
  }

  window.alert(`Payment ready. Collect ${formatCurrency(summary.total)} by QR scan or cash.`);
}

function printBill() {
  if (!cart.length) {
    window.alert("Cart is empty. Add products before printing.");
    return;
  }

  const summary = getCartSummary();
  const template = document.getElementById("printTemplate").content.cloneNode(true);
  template.getElementById("printDate").textContent = new Date().toLocaleString("en-IN");
  template.getElementById("printItems").innerHTML = cart.map((item) => `
    <tr>
      <td>${item.name}</td>
      <td>${item.quantity}</td>
      <td>${formatCurrency(item.price * item.quantity)}</td>
    </tr>
  `).join("");
  template.getElementById("printSubtotal").textContent = `Subtotal: ${formatCurrency(summary.subtotal)}`;
  template.getElementById("printTax").textContent = `GST (5%): ${formatCurrency(summary.tax)}`;
  template.getElementById("printGrandTotal").textContent = `Total: ${formatCurrency(summary.total)}`;

  const printWindow = window.open("", "_blank", "width=800,height=600");
  printWindow.document.write("<html><head><title>Print Bill</title></head><body></body></html>");
  printWindow.document.body.appendChild(template);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

searchInput.addEventListener("input", () => renderMenu(getFilteredItems()));
menuForm.addEventListener("submit", saveMenuItem);
cancelEditBtn.addEventListener("click", resetForm);
clearCartBtn.addEventListener("click", clearCart);
payNowBtn.addEventListener("click", checkout);
printBillBtn.addEventListener("click", printBill);
resetMenuBtn.addEventListener("click", () => {
  menuItems = [...sampleMenu];
  persistMenu();
  renderMenu(getFilteredItems());
  renderReport();
});

window.addToCart = addToCart;
window.changeQuantity = changeQuantity;
window.deleteItem = deleteItem;
window.startEdit = startEdit;

renderMenu();
renderCart();
renderReport();
