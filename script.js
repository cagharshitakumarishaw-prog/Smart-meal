// ==================== BASIC SETTINGS ====================

let currentUser = "";
let selectedRole = "";
let currentCostIngredients = [];
let servedChart = null;
let wasteChart = null;

const meals = ["Breakfast", "Lunch", "Snacks", "Dinner"];

function today() {
  return localDate(new Date());
}

function localDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getData(key, fallback = []) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

function saveData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function getMenu() {
  return getData("messMenu", {});
}

function getBookings() {
  return getData("messBookings");
}

function getInventory() {
  return getData("messInventory");
}

function getWaste() {
  return getData("messWaste");
}

function getFeedback() {
  return getData("messFeedback");
}

function getSuggestions() {
  return getData("mealSuggestions");
}

function getRecipes() {
  return getData("messRecipes", [
    { id: 1, name: "Vegetable Pulao", ingredients: "Rice: 5 kg, Vegetables: 2 kg, Oil: 500 ml" },
    { id: 2, name: "Dal Rice", ingredients: "Rice: 5 kg, Dal: 3 kg, Spices: 200 g" },
    { id: 3, name: "Chole", ingredients: "Chickpeas: 4 kg, Onion: 1 kg, Tomato: 1 kg" }
  ]);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function money(value) {
  return Number(value || 0).toFixed(2);
}

// ==================== LOGIN ====================

function selectRole(role, event) {
  selectedRole = role;

  document.querySelectorAll(".role-buttons button")
    .forEach(button => button.classList.remove("primary"));

  event.currentTarget.classList.add("primary");
}

function login(event) {
  event.preventDefault();

  if (!selectedRole) {
    document.getElementById("loginMessage").textContent =
      "Please select Student or Manager first.";
    return;
  }

  currentUser = document.getElementById("username").value.trim();

  if (!currentUser) return;

  document.getElementById("loginPage").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");
  document.getElementById("welcomeUser").textContent =
    `Welcome, ${currentUser} (${selectedRole})`;

  document.getElementById("studentNav").classList.toggle(
    "hidden", selectedRole !== "student"
  );

  document.getElementById("managerNav").classList.toggle(
    "hidden", selectedRole !== "manager"
  );

  openPage(selectedRole === "student" ? "studentHome" : "managerHome");
}

function logout() {
  currentUser = "";
  selectedRole = "";

  document.getElementById("app").classList.add("hidden");
  document.getElementById("loginPage").classList.remove("hidden");
  document.getElementById("username").value = "";
  document.getElementById("password").value = "";
  document.getElementById("loginMessage").textContent = "";

  document.querySelectorAll(".role-buttons button")
    .forEach(button => button.classList.remove("primary"));
}

// ==================== PAGE NAVIGATION ====================

function openPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.add("hidden");
  });

  document.getElementById(pageId).classList.remove("hidden");

  const renderFunctions = {
    studentHome: renderStudentHome,
    studentMenu: renderStudentMenu,
    studentBooking: renderStudentBookings,
    studentSuggestions: renderMySuggestions,
    studentFeedback: renderStudentFeedbackReplies,
    managerHome: renderManagerHome,
    managerMenu: renderManagerMenu,
    managerPrediction: renderPrediction,
    managerAnalytics: renderAnalytics,
    managerInventory: renderInventory,
    managerWaste: renderWaste,
    managerRecipes: renderRecipes,
    managerSuggestions: renderAllSuggestions,
    managerFeedback: renderFeedback,
    managerCost: renderCostPage
  };

  if (renderFunctions[pageId]) {
    renderFunctions[pageId]();
  }
}

// ==================== STUDENT DASHBOARD ====================

function renderStudentHome() {
  const count = getBookings().filter(item =>
    item.student === currentUser &&
    item.date === today() &&
    item.status === "Confirmed"
  ).length;

  document.getElementById("studentBookingCount").textContent = count;
}

// ==================== STUDENT MENU ====================

function renderStudentMenu() {
  const menu = getMenu();
  const list = document.getElementById("studentMenuList");

  list.innerHTML = meals.map(meal => `
    <div class="item-card">
      <h3>${meal}</h3>
      <p>${escapeHTML(menu[meal] || "Menu not updated yet.")}</p>
    </div>
  `).join("");

  document.getElementById("mealSuggestions").innerHTML = `
    <div class="item-card">Try Vegetable Pulao for Lunch.</div>
    <div class="item-card">Try Idli and Sambar for Breakfast.</div>
    <div class="item-card">Try Fresh Fruit for Snacks.</div>
  `;
}

// ==================== STUDENT BOOKING ====================

function bookMeal(event) {
  event.preventDefault();

  const meal = document.getElementById("bookingMeal").value;
  const bookings = getBookings();

  const alreadyBooked = bookings.some(item =>
    item.student === currentUser &&
    item.meal === meal &&
    item.date === today() &&
    item.status === "Confirmed"
  );

  if (alreadyBooked) {
    alert("You have already booked this meal today.");
    return;
  }

  bookings.push({
    id: Date.now(),
    student: currentUser,
    meal,
    date: today(),
    status: "Confirmed"
  });

  saveData("messBookings", bookings);
  alert(`${meal} booked successfully!`);
  renderStudentBookings();
}

function cancelBooking(id) {
  const bookings = getBookings();
  const booking = bookings.find(item => item.id === id);

  if (!booking || booking.status !== "Confirmed") return;

  booking.status = "Cancelled";
  saveData("messBookings", bookings);

  renderStudentBookings();
  alert("Booking cancelled.");
}

function renderStudentBookings() {
  const bookings = getBookings().filter(item =>
    item.student === currentUser
  );

  const list = document.getElementById("myBookings");

  if (!bookings.length) {
    list.innerHTML = "<p>No bookings yet.</p>";
    return;
  }

  list.innerHTML = bookings.slice().reverse().map(item => `
    <div class="item-card">
      <h3>${escapeHTML(item.meal)}</h3>
      <p>Date: ${escapeHTML(item.date)}</p>
      <p>Status: <strong>${escapeHTML(item.status)}</strong></p>
      ${item.status === "Confirmed" && item.date === today()
        ? `<button class="danger" onclick="cancelBooking(${item.id})">Cancel Booking</button>`
        : ""}
    </div>
  `).join("");
}

// ==================== STUDENT MEAL SUGGESTIONS ====================

function submitMealSuggestion(event) {
  event.preventDefault();

  const suggestions = getSuggestions();

  suggestions.push({
    id: Date.now(),
    student: currentUser,
    mealType: document.getElementById("suggestionMealType").value,
    mealName: document.getElementById("suggestionMealName").value.trim(),
    reason: document.getElementById("suggestionReason").value.trim(),
    date: today(),
    status: "Pending"
  });

  saveData("mealSuggestions", suggestions);

  event.target.reset();
  renderMySuggestions();
  alert("Your meal suggestion has been submitted!");
}

function renderMySuggestions() {
  const suggestions = getSuggestions().filter(item =>
    item.student === currentUser
  );

  document.getElementById("mySuggestions").innerHTML =
    suggestions.length ? suggestions.slice().reverse().map(item => `
      <div class="item-card">
        <h3>${escapeHTML(item.mealName)}</h3>
        <p>Meal: ${escapeHTML(item.mealType)}</p>
        <p>Reason: ${escapeHTML(item.reason || "Not provided")}</p>
        <p>Status: <strong>${escapeHTML(item.status)}</strong></p>
      </div>
    `).join("") : "<p>No suggestions submitted yet.</p>";
}

// ==================== STUDENT FEEDBACK ====================

function submitFeedback(event) {
  event.preventDefault();

  const feedback = getFeedback();

  feedback.push({
    id: Date.now(),
    student: currentUser,
    meal: document.getElementById("feedbackMeal").value,
    rating: document.getElementById("rating").value,
    comment: document.getElementById("feedbackText").value.trim(),
    date: today(),
    reply: ""
  });

  saveData("messFeedback", feedback);

  event.target.reset();
  renderStudentFeedbackReplies();
  alert("Feedback submitted successfully!");
}

function renderStudentFeedbackReplies() {
  const feedback = getFeedback().filter(item =>
    item.student === currentUser
  );

  document.getElementById("studentFeedbackReplies").innerHTML =
    feedback.length ? feedback.slice().reverse().map(item => `
      <div class="item-card">
        <h3>${escapeHTML(item.meal)}</h3>
        <p>Rating: ${escapeHTML(item.rating)}/5</p>
        <p>Your feedback: ${escapeHTML(item.comment)}</p>
        <p>Manager reply: ${escapeHTML(item.reply || "Waiting for manager's reply.")}</p>
      </div>
    `).join("") : "<p>You have not submitted any feedback yet.</p>";
}

// ==================== MANAGER DASHBOARD ====================

function getActiveBookings() {
  return getBookings().filter(item =>
    item.date === today() && item.status === "Confirmed"
  );
}

function calculateDemand() {
  return meals.reduce((total, meal) => {
    const count = getActiveBookings().filter(item =>
      item.meal === meal
    ).length;

    return total + Math.ceil(count * 0.9 + 5);
  }, 0);
}

function renderManagerHome() {
  document.getElementById("totalBookings").textContent =
    getActiveBookings().length;

  document.getElementById("totalDemand").textContent =
    calculateDemand();

  const wasteTotal = getWaste().reduce((sum, item) =>
    sum + Number(item.leftover || 0), 0
  );

  document.getElementById("totalWaste").textContent =
    `${money(wasteTotal)} kg`;

  document.getElementById("pendingSuggestions").textContent =
    getSuggestions().filter(item => item.status === "Pending").length;
}

// ==================== MANAGE MENU ====================

function addMenu(event) {
  event.preventDefault();

  const menu = getMenu();
  const meal = document.getElementById("menuMeal").value;
  menu[meal] = document.getElementById("menuItems").value.trim();

  saveData("messMenu", menu);

  event.target.reset();
  renderManagerMenu();
  alert("Menu updated successfully!");
}

function renderManagerMenu() {
  const menu = getMenu();

  document.getElementById("managerMenuList").innerHTML =
    meals.map(meal => `
      <div class="item-card">
        <h3>${meal}</h3>
        <p>${escapeHTML(menu[meal] || "Not updated yet.")}</p>
        <button onclick="editMenu('${meal}')">Edit Menu</button>
      </div>
    `).join("");
}

function editMenu(meal) {
  document.getElementById("menuMeal").value = meal;
  document.getElementById("menuItems").value = getMenu()[meal] || "";
  document.getElementById("menuItems").focus();
}

// ==================== DEMAND PREDICTION ====================

function renderPrediction() {
  const bookings = getActiveBookings();

  document.getElementById("predictionResults").innerHTML =
    meals.map(meal => {
      const count = bookings.filter(item => item.meal === meal).length;
      const expected = Math.ceil(count * 0.9);
      const predicted = expected + 5;

      return `
        <div class="item-card">
          <h3>${meal}</h3>
          <p>Confirmed Bookings: ${count}</p>
          <p>Expected Attendance: ${expected}</p>
          <p><strong>Recommended Preparation: ${predicted} plates</strong></p>
        </div>
      `;
    }).join("");
}

// ==================== INVENTORY MANAGEMENT ====================

function addInventory(event) {
  event.preventDefault();

  const inventory = getInventory();
  const name = document.getElementById("ingredientName").value.trim();
  const quantity = Number(document.getElementById("ingredientQty").value);
  const unit = document.getElementById("ingredientUnit").value;

  const existing = inventory.find(item =>
    item.name.toLowerCase() === name.toLowerCase() &&
    item.unit === unit
  );

  if (existing) {
    existing.quantity += quantity;
  } else {
    inventory.push({
      id: Date.now(),
      name,
      quantity,
      unit
    });
  }

  saveData("messInventory", inventory);
  event.target.reset();
  renderInventory();
}

function changeStock(id, action) {
  const inventory = getInventory();
  const item = inventory.find(row => row.id === id);

  if (!item) return;

  const amount = Number(prompt("Enter quantity:"));

  if (!Number.isFinite(amount) || amount <= 0) {
    alert("Please enter a valid quantity.");
    return;
  }

  if (action === "remove" && amount > item.quantity) {
    alert("Not enough stock available.");
    return;
  }

  item.quantity += action === "add" ? amount : -amount;

  saveData("messInventory", inventory);
  renderInventory();
}

function renderInventory() {
  const inventory = getInventory();

  document.getElementById("inventoryList").innerHTML =
    inventory.length ? inventory.map(item => `
      <div class="item-card">
        <h3>${escapeHTML(item.name)}</h3>
        <p>Quantity: ${money(item.quantity)} ${escapeHTML(item.unit)}</p>
        ${item.quantity < 5
          ? '<p class="warning">Low Stock Alert!</p>'
          : '<p class="success">Stock Available</p>'}
        <button onclick="changeStock(${item.id},'add')">Add Stock</button>
        <button onclick="changeStock(${item.id},'remove')">Remove Stock</button>
      </div>
    `).join("") : "<p>No inventory items added yet.</p>";
}

// ==================== FOOD WASTE MANAGEMENT ====================

function saveWaste(event) {
  event.preventDefault();

  const prepared = Number(document.getElementById("prepared").value);
  const served = Number(document.getElementById("served").value);
  const leftover = Number(document.getElementById("leftover").value);
  const costPerKg = Number(document.getElementById("costPerKg").value);

  if (served > prepared) {
    alert("Meals served cannot be greater than meals prepared.");
    return;
  }

  const waste = getWaste();

  waste.push({
    id: Date.now(),
    meal: document.getElementById("wasteMeal").value,
    prepared,
    served,
    leftover,
    costPerKg,
    wasteCost: leftover * costPerKg,
    date: today()
  });

  saveData("messWaste", waste);

  event.target.reset();
  renderWaste();
  alert("Food waste record saved.");
}

function renderWaste() {
  const waste = getWaste();

  document.getElementById("wasteList").innerHTML =
    waste.length ? waste.slice().reverse().map(item => `
      <div class="item-card">
        <h3>${escapeHTML(item.meal)} - ${escapeHTML(item.date)}</h3>
        <p>Prepared: ${item.prepared}</p>
        <p>Served: ${item.served}</p>
        <p>Leftover: ${money(item.leftover)} kg</p>
        <p>Estimated Waste Cost: ₹${money(item.wasteCost)}</p>
      </div>
    `).join("") : "<p>No food waste records yet.</p>";
}

// ==================== RECIPE MANAGEMENT ====================

function renderRecipes() {
  const recipes = getRecipes();

  document.getElementById("recipeList").innerHTML =
    recipes.map(recipe => `
      <div class="item-card">
        <h3>${escapeHTML(recipe.name)}</h3>
        <p>Ingredients: ${escapeHTML(recipe.ingredients)}</p>
        <button onclick="editRecipe(${recipe.id})">Edit Recipe</button>
      </div>
    `).join("");
}

function editRecipe(id) {
  const recipes = getRecipes();
  const recipe = recipes.find(item => item.id === id);

  if (!recipe) return;

  const name = prompt("Enter recipe name:", recipe.name);
  if (name === null || !name.trim()) return;

  const ingredients = prompt(
    "Enter ingredients and quantities:",
    recipe.ingredients
  );

  if (ingredients === null || !ingredients.trim()) return;

  recipe.name = name.trim();
  recipe.ingredients = ingredients.trim();

  saveData("messRecipes", recipes);
  renderRecipes();
}

// ==================== MANAGER STUDENT SUGGESTIONS ====================

function renderAllSuggestions() {
  const suggestions = getSuggestions();

  document.getElementById("allSuggestions").innerHTML =
    suggestions.length ? suggestions.slice().reverse().map(item => `
      <div class="item-card">
        <h3>${escapeHTML(item.mealName)}</h3>
        <p>Student: ${escapeHTML(item.student)}</p>
        <p>Meal Type: ${escapeHTML(item.mealType)}</p>
        <p>Reason: ${escapeHTML(item.reason || "Not provided")}</p>
        <p>Status: <strong>${escapeHTML(item.status)}</strong></p>
        ${item.status === "Pending" ? `
          <button class="primary" onclick="updateSuggestion(${item.id},'Accepted')">Accept</button>
          <button class="danger" onclick="updateSuggestion(${item.id},'Rejected')">Reject</button>
        ` : ""}
      </div>
    `).join("") : "<p>No student suggestions yet.</p>";
}

function updateSuggestion(id, status) {
  const suggestions = getSuggestions();
  const item = suggestions.find(row => row.id === id);

  if (!item) return;

  item.status = status;
  saveData("mealSuggestions", suggestions);
  renderAllSuggestions();
  renderManagerHome();
}

// ==================== MANAGER FEEDBACK ====================

function renderFeedback() {
  const feedback = getFeedback();

  document.getElementById("allFeedback").innerHTML =
    feedback.length ? feedback.slice().reverse().map(item => `
      <div class="item-card">
        <h3>${escapeHTML(item.meal)}</h3>
        <p>Student: ${escapeHTML(item.student)}</p>
        <p>Rating: ${escapeHTML(item.rating)}/5</p>
        <p>Comment: ${escapeHTML(item.comment)}</p>
        <p>Previous Reply: ${escapeHTML(item.reply || "No reply yet")}</p>
        <textarea id="reply-${item.id}" placeholder="Write your reply"></textarea>
        <button class="primary" onclick="sendFeedbackReply(${item.id})">Send Reply</button>
      </div>
    `).join("") : "<p>No feedback received yet.</p>";
}

function sendFeedbackReply(id) {
  const feedback = getFeedback();
  const item = feedback.find(row => row.id === id);

  if (!item) return;

  const reply = document.getElementById(`reply-${id}`).value.trim();

  if (!reply) {
    alert("Please write a reply first.");
    return;
  }

  item.reply = reply;
  saveData("messFeedback", feedback);

  renderFeedback();
  alert("Reply sent successfully!");
}

// ==================== WEEKLY ANALYTICS ====================

function getLastSevenDays() {
  const dates = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    dates.push(localDate(date));
  }

  return dates;
}

function renderAnalytics() {
  const dates = getLastSevenDays();
  const waste = getWaste();

  const servedData = dates.map(date =>
    waste.filter(item => item.date === date)
      .reduce((sum, item) => sum + Number(item.served), 0)
  );

  const wasteData = dates.map(date =>
    waste.filter(item => item.date === date)
      .reduce((sum, item) => sum + Number(item.leftover), 0)
  );

  if (servedChart) servedChart.destroy();
  if (wasteChart) wasteChart.destroy();

  servedChart = new Chart(document.getElementById("servedChart"), {
    type: "bar",
    data: {
      labels: dates,
      datasets: [{
        label: "Meals Served",
        data: servedData
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: { beginAtZero: true }
      }
    }
  });

  wasteChart = new Chart(document.getElementById("wasteChart"), {
    type: "line",
    data: {
      labels: dates,
      datasets: [{
        label: "Food Waste (kg)",
        data: wasteData,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: { beginAtZero: true }
      }
    }
  });
}

// ==================== COST ESTIMATION ====================

function addCostIngredient(event) {
  event.preventDefault();

  const name = document.getElementById("costIngredientName").value.trim();
  const quantity = Number(document.getElementById("costQuantity").value);
  const unit = document.getElementById("costUnit").value;
  const price = Number(document.getElementById("costPrice").value);

  if (!name || quantity <= 0 || price < 0) {
    alert("Please enter valid ingredient details.");
    return;
  }

  currentCostIngredients.push({
    id: Date.now(),
    name,
    quantity,
    unit,
    price,
    total: quantity * price
  });

  event.target.reset();
  renderCostIngredients();
  updateCostTotal();
}

function removeCostIngredient(id) {
  currentCostIngredients = currentCostIngredients.filter(item =>
    item.id !== id
  );

  renderCostIngredients();
  updateCostTotal();
}

function renderCostIngredients() {
  const list = document.getElementById("costIngredientList");

  list.innerHTML = currentCostIngredients.length
    ? currentCostIngredients.map(item => `
      <div class="item-card">
        <h3>${escapeHTML(item.name)}</h3>
        <p>${item.quantity} ${escapeHTML(item.unit)} × ₹${money(item.price)}</p>
        <p>Ingredient Cost: ₹${money(item.total)}</p>
        <button class="danger" onclick="removeCostIngredient(${item.id})">Remove</button>
      </div>
    `).join("")
    : "<p>No ingredients added to this estimate.</p>";
}

function updateCostTotal() {
  const total = currentCostIngredients.reduce((sum, item) =>
    sum + item.total, 0
  );

  const plates = Number(document.getElementById("costPlates").value) || 0;
  const perPlate = plates > 0 ? total / plates : 0;

  document.getElementById("estimatedTotal").textContent = money(total);
  document.getElementById("costPerPlate").textContent = money(perPlate);
}

function saveCostEstimate() {
  if (!currentCostIngredients.length) {
    alert("Please add at least one ingredient.");
    return;
  }

  const plates = Number(document.getElementById("costPlates").value);

  if (!Number.isInteger(plates) || plates <= 0) {
    alert("Please enter a valid number of plates.");
    return;
  }

  const total = currentCostIngredients.reduce((sum, item) =>
    sum + item.total, 0
  );

  const estimates = getData("messCostEstimates");

  estimates.push({
    id: Date.now(),
    date: today(),
    ingredients: [...currentCostIngredients],
    plates,
    total,
    perPlate: total / plates
  });

  saveData("messCostEstimates", estimates);

  alert("Cost estimate saved successfully!");
  clearCostIngredients();
  renderCostHistory();
}

function clearCostIngredients() {
  currentCostIngredients = [];
  renderCostIngredients();
  updateCostTotal();
}

function renderCostHistory() {
  const estimates = getData("messCostEstimates");

  document.getElementById("costHistory").innerHTML =
    estimates.length ? estimates.slice().reverse().map(item => `
      <div class="item-card">
        <h3>Estimate - ${escapeHTML(item.date)}</h3>
        <p>Ingredients: ${item.ingredients.map(i =>
          escapeHTML(i.name)
        ).join(", ")}</p>
        <p>Number of Plates: ${item.plates}</p>
        <p>Total Cost: ₹${money(item.total)}</p>
        <p>Cost per Plate: ₹${money(item.perPlate)}</p>
      </div>
    `).join("") : "<p>No previous estimates saved.</p>";
}

function renderCostPage() {
  renderCostIngredients();
  renderCostHistory();
  updateCostTotal();
}