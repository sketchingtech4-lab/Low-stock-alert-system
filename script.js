
let products = [];
let suppliers = [];

// Format currency
function formatCurrency(amount) {
    return Number(amount).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    });
}

// Prevent database text from being interpreted as HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Show a page and update the header
function showSection(section) {
    const sections = {
        dashboard: "dashboardSection",
        products: "productsSection",
        movements: "movementsSection",
        alerts: "alertsSection",
        suppliers: "suppliersSection"
    };

    const pageDetails = {
        dashboard: [
            "Dashboard",
            "Welcome back! Here's your inventory overview."
        ],
        products: [
            "Products",
            "Manage your inventory products."
        ],
        movements: [
            "Stock Movements",
            "Record and monitor incoming and outgoing inventory."
        ],
        alerts: [
            "Low Stock Alerts",
            "Monitor products that need restocking."
        ],
        suppliers: [
            "Suppliers",
            "View your registered inventory suppliers."
        ]
    };

    Object.entries(sections).forEach(([key, id]) => {
        document.getElementById(id).hidden = key !== section;
    });

    document.querySelectorAll(".nav-link[data-section]").forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.section === section
        );
    });

    document.getElementById("pageTitle").textContent =
        pageDetails[section][0];

    document.getElementById("pageSubtitle").textContent =
        pageDetails[section][1];

    if (section === "movements") {
        displayMovementHistory();
        populateMovementProducts();
    }

    if (section === "alerts") {
        displayFullLowStockAlerts();
    }

    if (section === "suppliers") {
        fetchSuppliers();
    }

    if (section === "products") {
        displayAllProducts();
    }
}

// Set up sidebar navigation
function setupNavigation() {
    document.querySelectorAll(".nav-link[data-section]").forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();
            showSection(link.dataset.section);
        });
    });

    document.getElementById("viewAllProducts").addEventListener(
        "click",
        event => {
            event.preventDefault();
            showSection("products");
        }
    );
}

// Fetch products from Supabase
async function fetchProducts() {
    const { data, error } = await supabaseClient
        .from("products")
        .select("*")
        .order("product_id", { ascending: true });

    if (error) {
        console.error("Products error:", error);
        alert("Unable to load products. Check the Console for details.");
        return;
    }

    products = data || [];

    updateStatistics();
    displayLowStockProducts();
    displayRecentProducts();
    displayAllProducts();
    populateMovementProducts();
}

// Dashboard statistics
function updateStatistics() {
    const totalProducts = products.length;

    const totalStock = products.reduce(
        (sum, product) => sum + Number(product.quantity),
        0
    );

    const lowStockCount = products.filter(
        product => Number(product.quantity) <= Number(product.minimum_stock)
    ).length;

    const inventoryValue = products.reduce(
        (sum, product) =>
            sum + Number(product.quantity) * Number(product.unit_price),
        0
    );

    document.getElementById("totalProducts").textContent = totalProducts;
    document.getElementById("totalStock").textContent = totalStock;
    document.getElementById("lowStockCount").textContent = lowStockCount;
    document.getElementById("inventoryValue").textContent =
        formatCurrency(inventoryValue);
}

// Dashboard low-stock table
function displayLowStockProducts() {
    const table = document.getElementById("lowStockTable");

    const lowStockProducts = products.filter(
        product => Number(product.quantity) <= Number(product.minimum_stock)
    );

    table.innerHTML = "";

    if (lowStockProducts.length === 0) {
        table.innerHTML = `
            <tr><td colspan="5">No low-stock products found.</td></tr>
        `;
        return;
    }

    lowStockProducts.forEach(product => {
        table.innerHTML += `
            <tr>
                <td>${escapeHTML(product.product_name)}</td>
                <td>${escapeHTML(product.category || "Uncategorized")}</td>
                <td>${product.quantity}</td>
                <td>${product.minimum_stock}</td>
                <td><span class="status low">Low Stock</span></td>
            </tr>
        `;
    });
}

// Dashboard recent inventory
function displayRecentProducts() {
    const table = document.getElementById("productTable");
    table.innerHTML = "";

    products.slice(0, 4).forEach(product => {
        const isLowStock =
            Number(product.quantity) <= Number(product.minimum_stock);

        table.innerHTML += `
            <tr>
                <td>${escapeHTML(product.product_name)}</td>
                <td>${escapeHTML(product.sku)}</td>
                <td>${escapeHTML(product.category || "Uncategorized")}</td>
                <td>${product.quantity}</td>
                <td>
                    <span class="status ${isLowStock ? "low" : "available"}">
                        ${isLowStock ? "Low Stock" : "In Stock"}
                    </span>
                </td>
            </tr>
        `;
    });
}

// Products page
function displayAllProducts(searchTerm = "") {
    const table = document.getElementById("productsManagementTable");
    const search = searchTerm.toLowerCase();

    const filteredProducts = products.filter(product =>
        product.product_name.toLowerCase().includes(search) ||
        product.sku.toLowerCase().includes(search) ||
        (product.category || "").toLowerCase().includes(search)
    );

    table.innerHTML = "";

    if (filteredProducts.length === 0) {
        table.innerHTML = `
            <tr><td colspan="7">No products found.</td></tr>
        `;
        return;
    }

    filteredProducts.forEach(product => {
        const isLowStock =
            Number(product.quantity) <= Number(product.minimum_stock);

        table.innerHTML += `
            <tr>
                <td>${escapeHTML(product.product_name)}</td>
                <td>${escapeHTML(product.sku)}</td>
                <td>${escapeHTML(product.category || "Uncategorized")}</td>
                <td>${product.quantity}</td>
                <td>${product.minimum_stock}</td>
                <td>${formatCurrency(product.unit_price)}</td>
                <td>
                    <span class="status ${isLowStock ? "low" : "available"}">
                        ${isLowStock ? "Low Stock" : "In Stock"}
                    </span>
                </td>
            </tr>
        `;
    });
}

// Product search
function setupProductSearch() {
    document.getElementById("productSearch").addEventListener(
        "input",
        event => displayAllProducts(event.target.value)
    );
}

// Fill the product dropdown for stock movements
function populateMovementProducts() {
    const dropdown = document.getElementById("movementProduct");
    const previousValue = dropdown.value;

    dropdown.innerHTML = `
        <option value="">Select a product</option>
    `;

    products.forEach(product => {
        dropdown.innerHTML += `
            <option value="${product.product_id}">
                ${escapeHTML(product.product_name)} (${escapeHTML(product.sku)})
            </option>
        `;
    });

    if (products.some(product =>
        String(product.product_id) === previousValue
    )) {
        dropdown.value = previousValue;
    }
}

// Save a stock movement
async function saveStockMovement(event) {
    event.preventDefault();

    const productId = document.getElementById("movementProduct").value;
    const movementType = document.getElementById("movementType").value;
    const quantity = Number(
        document.getElementById("movementQuantity").value
    );
    const notes = document.getElementById("movementNotes").value.trim();

    const message = document.getElementById("movementMessage");
    const button = document.querySelector(
        "#movementForm button[type='submit']"
    );

    const product = products.find(
        item => String(item.product_id) === productId
    );

    if (!product || !["IN", "OUT"].includes(movementType) ||
        !Number.isInteger(quantity) || quantity <= 0) {
        message.textContent = "Please enter valid movement details.";
        return;
    }

    const currentQuantity = Number(product.quantity);

    if (movementType === "OUT" && quantity > currentQuantity) {
        message.textContent =
            "Not enough stock available for this outgoing movement.";
        return;
    }

    const newQuantity = movementType === "IN"
        ? currentQuantity + quantity
        : currentQuantity - quantity;

    button.disabled = true;
    button.textContent = "Saving...";

    try {
        // Update the product quantity
        const { error: updateError } = await supabaseClient
            .from("products")
            .update({ quantity: newQuantity })
            .eq("product_id", productId);

        if (updateError) throw updateError;

        // Record the movement
        const { error: movementError } = await supabaseClient
            .from("stock_movements")
            .insert({
                product_id: productId,
                movement_type: movementType,
                quantity: quantity,
                notes: notes || null
            });

        if (movementError) {
            // Restore the previous quantity if recording the movement fails
            const { error: restoreError } = await supabaseClient
                .from("products")
                .update({ quantity: currentQuantity })
                .eq("product_id", productId);

            if (restoreError) {
                console.error("Quantity restoration error:", restoreError);
            }

            throw movementError;
        }

        message.textContent = "Stock movement recorded successfully!";
        message.style.color = "green";

        document.getElementById("movementForm").reset();

        await fetchProducts();
        await displayMovementHistory();

    } catch (error) {
        console.error("Movement error:", error);
        message.textContent =
            "Could not save movement: " + error.message;
        message.style.color = "red";
    } finally {
        button.disabled = false;
        button.textContent = "Record Movement";
    }
}

// Movement history
async function displayMovementHistory() {
    const table = document.getElementById("movementsTable");

    table.innerHTML = `
        <tr><td colspan="5">Loading movements...</td></tr>
    `;

    const { data, error } = await supabaseClient
        .from("stock_movements")
        .select("movement_id, movement_type, quantity, movement_date, notes, products(product_name)")
        .order("movement_date", { ascending: false });

    if (error) {
        console.error("Movement history error:", error);
        table.innerHTML = `
            <tr><td colspan="5">Unable to load movement history. Check permissions.</td></tr>
        `;
        return;
    }

    if (!data || data.length === 0) {
        table.innerHTML = `
            <tr><td colspan="5">No stock movements recorded yet.</td></tr>
        `;
        return;
    }

    table.innerHTML = "";

    data.forEach(movement => {
        const date = movement.movement_date
            ? new Date(movement.movement_date).toLocaleString("en-IN")
            : "—";

        table.innerHTML += `
            <tr>
                <td>${escapeHTML(movement.products?.product_name || "Unknown product")}</td>
                <td>
                    <span class="status ${movement.movement_type === "IN" ? "available" : "low"}">
                        ${movement.movement_type === "IN" ? "Stock In" : "Stock Out"}
                    </span>
                </td>
                <td>${movement.quantity}</td>
                <td>${escapeHTML(date)}</td>
                <td>${escapeHTML(movement.notes || "—")}</td>
            </tr>
        `;
    });
}

// Full low-stock alerts page
function displayFullLowStockAlerts() {
    const table = document.getElementById("alertsTable");

    const lowStockProducts = products.filter(
        product => Number(product.quantity) <= Number(product.minimum_stock)
    );

    table.innerHTML = "";

    if (lowStockProducts.length === 0) {
        table.innerHTML = `
            <tr><td colspan="7">Great! No products currently need restocking.</td></tr>
        `;
        return;
    }

    lowStockProducts.forEach(product => {
        table.innerHTML += `
            <tr>
                <td>${escapeHTML(product.product_name)}</td>
                <td>${escapeHTML(product.sku)}</td>
                <td>${escapeHTML(product.category || "Uncategorized")}</td>
                <td>${product.quantity}</td>
                <td>${product.minimum_stock}</td>
                <td>${formatCurrency(product.unit_price)}</td>
                <td><span class="status low">Low Stock</span></td>
            </tr>
        `;
    });
}

// Fetch suppliers from Supabase
async function fetchSuppliers() {
    const table = document.getElementById("suppliersTable");

    table.innerHTML = `
        <tr><td colspan="5">Loading suppliers...</td></tr>
    `;

    const { data, error } = await supabaseClient
        .from("suppliers")
        .select("*")
        .order("supplier_id", { ascending: true });

    if (error) {
        console.error("Suppliers error:", error);
        table.innerHTML = `
            <tr><td colspan="5">Unable to load suppliers. Check permissions.</td></tr>
        `;
        return;
    }

    suppliers = data || [];
    table.innerHTML = "";

    if (suppliers.length === 0) {
        table.innerHTML = `
            <tr><td colspan="5">No suppliers registered yet.</td></tr>
        `;
        return;
    }

    suppliers.forEach(supplier => {
        table.innerHTML += `
            <tr>
                <td>${escapeHTML(supplier.supplier_name)}</td>
                <td>${escapeHTML(supplier.contact_person || "—")}</td>
                <td>${escapeHTML(supplier.email || "—")}</td>
                <td>${escapeHTML(supplier.phone || "—")}</td>
                <td>${escapeHTML(supplier.address || "—")}</td>
            </tr>
        `;
    });
}

// Initialize the application
setupNavigation();
setupProductSearch();

document.getElementById("movementForm").addEventListener(
    "submit",
    saveStockMovement
);

fetchProducts();
