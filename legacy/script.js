/* ===================== CONFIG (check and correct these details) ===================== */
const COLLEGE = {
  name: "JNCT College of Technology, Bhopal",
  address: "Berasia Road, Bhopal, Madhya Pradesh - 462038",   // verify the address
  phone: "9685764123",                                      // put the real help desk number
  lat: 23.1773,                                             // verify on Google Maps
  lng: 77.4376
};

const PLACES = ["Main Gate","Library","Canteen","Hostel","Playground","Computer Lab","Admin Block","Parking","Auditorium","Classroom Block","Bus Stop","Other"];
const CATEGORIES = ["Wallet / Purse","Mobile / Electronics","ID Card","Keys","Books / Notes","Bag","Bottle / Lunch Box","Clothing","Jewellery / Watch","Documents","Other"];

// Put your JNCT campus photos in an "images" folder: jnct1.jpg ... jnct6.jpg
// If a photo is missing, a demo photo is shown instead.
const LOGIN_SLIDES = [
  "images/jnct1.jpg",
  "images/jnct2.jpg",
  "images/jnct3.jpg",
  "images/jnct4.jpg"
];

const GALLERY = [
  {src:"images/jnct1.jpg", title:"Main Gate"},
  {src:"images/jnct2.jpg", title:"College Building"},
  {src:"images/jnct3.jpg", title:"Library"},
  {src:"images/jnct4.jpg", title:"Computer Lab"},
  {src:"images/jnct5.jpg", title:"Canteen"},
  {src:"images/jnct6.jpg", title:"Sports Ground"}
];

/* ===================== HELPERS ===================== */
const $  = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const KEYS = {users:"cf_users", session:"cf_session", items:"cf_items", theme:"cf_theme"};
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const uid  = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc  = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const validPhone = p => /^[6-9]\d{9}$/.test(p);
const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

function toast(msg, type = "success", time = 3500){
  const icons = {success:"circle-check", error:"circle-xmark", info:"circle-info"};
  const t = document.createElement("div");
  t.className = "toast " + type;
  t.innerHTML = `<i class="fa-solid fa-${icons[type]}"></i><span>${msg}</span>`;
  $("#toastBox").appendChild(t);
  setTimeout(() => { t.style.opacity = 0; t.style.transform = "translateX(120%)"; t.style.transition = ".4s"; }, time);
  setTimeout(() => t.remove(), time + 450);
}

/* ===================== THEME ===================== */
function applyTheme(){
  const dark = load(KEYS.theme, "light") === "dark";
  document.body.classList.toggle("dark", dark);
  $("#themeBtn").innerHTML = `<i class="fa-solid fa-${dark ? "sun" : "moon"}"></i>`;
}
$("#themeBtn").addEventListener("click", () => {
  save(KEYS.theme, document.body.classList.contains("dark") ? "light" : "dark");
  applyTheme();
});

/* ===================== LOGIN PAGE SLIDESHOW ===================== */
function setupAuthSlideshow(){
  $("#authCollege").textContent = COLLEGE.name;

  const box = $("#slides"), dotBox = $("#slideDots");
  box.innerHTML = LOGIN_SLIDES.map((src, i) => `
    <img src="${src}" alt="${COLLEGE.name} campus ${i + 1}" class="${i === 0 ? "active" : ""}"
         onerror="this.onerror=null;this.src='https://picsum.photos/seed/jnct${i}/900/1000'">`).join("");
  dotBox.innerHTML = LOGIN_SLIDES.map((_, i) => `<span class="${i === 0 ? "active" : ""}"></span>`).join("");

  const imgs = [...box.children], dots = [...dotBox.children];
  let cur = 0, timer;

  function go(n){
    imgs[cur].classList.remove("active"); dots[cur].classList.remove("active");
    cur = n;
    imgs[cur].classList.add("active"); dots[cur].classList.add("active");
  }
  function start(){ clearInterval(timer); timer = setInterval(() => go((cur + 1) % imgs.length), 4000); }

  dots.forEach((d, i) => d.addEventListener("click", () => { go(i); start(); }));
  start();
}

/* ===================== AUTH: FORM SWITCHING ===================== */
function showForm(id){
  $$(".auth-form").forEach(f => f.classList.remove("active"));
  $("#" + id).classList.add("active");
}
$$("[data-show]").forEach(a => a.addEventListener("click", e => {
  e.preventDefault();
  if (a.dataset.show === "loginForm") clearInterval(otpTimerId);
  showForm(a.dataset.show);
}));

// Show / hide password
$$(".eye").forEach(b => b.addEventListener("click", () => {
  const inp = b.parentElement.querySelector("input");
  const show = inp.type === "password";
  inp.type = show ? "text" : "password";
  b.innerHTML = `<i class="fa-solid fa-eye${show ? "-slash" : ""}"></i>`;
}));

// Password strength bar
$("#regPass").addEventListener("input", e => {
  const v = e.target.value; let s = 0;
  if (v.length >= 6) s++;
  if (/[A-Z]/.test(v)) s++;
  if (/\d/.test(v)) s++;
  if (/[^A-Za-z0-9]/.test(v)) s++;
  const bar = $("#strengthBar");
  bar.style.width = (s * 25) + "%";
  bar.style.background = ["#ef4444","#ef4444","#f59e0b","#10b981","#059669"][s];
});

/* ===================== AUTH: OTP SYSTEM ===================== */
let otpState = null;
let otpTimerId = null;

function maskPhone(p){ return "+91 " + p.slice(0,2) + "******" + p.slice(-2); }

function sendOtp(purpose, payload){
  const code = String(Math.floor(100000 + Math.random() * 900000));
  otpState = { code, purpose, payload, expires: Date.now() + 120000 };

  // DEMO MODE: without a real SMS gateway (Twilio / Firebase / MSG91) the OTP is shown on screen.
  toast(`Demo OTP: <b>${code}</b> (a real project would send this by SMS)`, "info", 9000);

  $("#otpTarget").textContent = maskPhone(payload.phone);
  $$("#otpBoxes input").forEach(i => i.value = "");
  showForm("otpForm");
  $("#otpBoxes input").focus();
  startOtpTimer();
}

function startOtpTimer(){
  clearInterval(otpTimerId);
  const resend = $("#resendOtp");
  resend.classList.add("disabled");
  otpTimerId = setInterval(() => {
    const left = Math.max(0, Math.floor((otpState.expires - Date.now()) / 1000));
    $("#otpTimer").textContent = String(Math.floor(left / 60)).padStart(2,"0") + ":" + String(left % 60).padStart(2,"0");
    if (left <= 90) resend.classList.remove("disabled");   // resend allowed after 30 seconds
    if (left <= 0) clearInterval(otpTimerId);
  }, 1000);
}

$("#resendOtp").addEventListener("click", e => {
  e.preventDefault();
  if (!otpState) return;
  sendOtp(otpState.purpose, otpState.payload);
});

// OTP box navigation
const otpInputs = [...$$("#otpBoxes input")];
otpInputs.forEach((inp, i) => {
  inp.addEventListener("input", () => {
    inp.value = inp.value.replace(/\D/g, "");
    if (inp.value && i < 5) otpInputs[i + 1].focus();
  });
  inp.addEventListener("keydown", e => {
    if (e.key === "Backspace" && !inp.value && i > 0) otpInputs[i - 1].focus();
  });
  inp.addEventListener("paste", e => {
    e.preventDefault();
    const d = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6);
    d.split("").forEach((c, k) => otpInputs[k].value = c);
    otpInputs[Math.min(d.length, 5)].focus();
  });
});

$("#otpForm").addEventListener("submit", e => {
  e.preventDefault();
  if (!otpState) return toast("Please request an OTP first", "error");
  const entered = otpInputs.map(i => i.value).join("");
  if (Date.now() > otpState.expires) return toast("OTP has expired. Please resend it.", "error");
  if (entered !== otpState.code){
    const box = $("#otpBoxes"); box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
    return toast("Incorrect OTP!", "error");
  }
  clearInterval(otpTimerId);

  if (otpState.purpose === "register"){
    const users = load(KEYS.users, []);
    users.push({ id: uid(), ...otpState.payload });
    save(KEYS.users, users);
    otpState = null;
    toast("Account created! Please login.", "success");
    $("#registerForm").reset();
    showForm("loginForm");
  } else {
    toast("OTP verified! Set your new password.", "success");
    showForm("resetForm");
  }
});

/* ===================== AUTH: REGISTER / LOGIN / FORGOT / RESET ===================== */
$("#registerForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("#regName").value.trim(), roll = $("#regRoll").value.trim(),
        email = $("#regEmail").value.trim().toLowerCase(), phone = $("#regPhone").value.trim(), pass = $("#regPass").value;
  if (!validEmail(email)) return toast("Please enter a valid email", "error");
  if (!validPhone(phone)) return toast("Please enter a valid 10 digit mobile number", "error");
  if (pass.length < 6) return toast("Password must be at least 6 characters", "error");
  const users = load(KEYS.users, []);
  if (users.some(u => u.email === email)) return toast("This email is already registered", "error");
  if (users.some(u => u.phone === phone)) return toast("This mobile number is already registered", "error");
  sendOtp("register", { name, roll, email, phone, pass });
});

$("#loginForm").addEventListener("submit", e => {
  e.preventDefault();
  const id = $("#loginId").value.trim().toLowerCase(), pass = $("#loginPass").value;
  const user = load(KEYS.users, []).find(u => (u.email === id || u.phone === id) && u.pass === pass);
  if (!user){
    const f = $("#loginForm"); f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake");
    return toast("Incorrect email/number or password", "error");
  }
  const remember = $("#rememberMe").checked;
  (remember ? localStorage : sessionStorage).setItem(KEYS.session, user.id);
  if (!remember) localStorage.removeItem(KEYS.session);

  // Login success animation
  $("#loginLoader").classList.remove("hidden");
  setTimeout(() => { $("#loginLoader").classList.add("hidden"); enterApp(user); }, 2300);
});

$("#forgotForm").addEventListener("submit", e => {
  e.preventDefault();
  const id = $("#forgotId").value.trim().toLowerCase();
  const user = load(KEYS.users, []).find(u => u.email === id || u.phone === id);
  if (!user) return toast("No account found with this email/number", "error");
  sendOtp("reset", { userId: user.id, phone: user.phone });
});

$("#resetForm").addEventListener("submit", e => {
  e.preventDefault();
  const p1 = $("#newPass").value, p2 = $("#newPass2").value;
  if (p1.length < 6) return toast("Password must be at least 6 characters", "error");
  if (p1 !== p2) return toast("Passwords do not match", "error");
  const users = load(KEYS.users, []);
  const u = users.find(x => x.id === otpState.payload.userId);
  if (u){ u.pass = p1; save(KEYS.users, users); }
  otpState = null;
  $("#resetForm").reset();
  toast("Password changed successfully! Please login.", "success");
  showForm("loginForm");
});

/* ===================== APP ENTRY / LOGOUT ===================== */
let currentUser = null;

function enterApp(user){
  currentUser = user;
  $("#authPage").classList.add("hidden");
  $("#appPage").classList.remove("hidden");
  $("#userName").textContent = user.name.split(" ")[0];
  $("#iPhone").value = user.phone;
  window.scrollTo(0, 0);
  renderItems(); updateStats();
  toast(`Welcome, ${esc(user.name.split(" ")[0])}!`, "success");
}

$("#logoutBtn").addEventListener("click", () => {
  localStorage.removeItem(KEYS.session); sessionStorage.removeItem(KEYS.session);
  currentUser = null;
  $("#appPage").classList.add("hidden");
  $("#authPage").classList.remove("hidden");
  $("#loginForm").reset(); showForm("loginForm");
  toast("You have been logged out", "info");
});

/* ===================== NAVBAR ===================== */
$("#menuBtn").addEventListener("click", () => $("#navLinks").classList.toggle("open"));
$$("#navLinks a").forEach(a => a.addEventListener("click", () => $("#navLinks").classList.remove("open")));
window.addEventListener("scroll", () => {
  let cur = "home";
  $$("#appPage section[id]").forEach(s => { if (window.scrollY >= s.offsetTop - 120) cur = s.id; });
  $$("#navLinks a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + cur));
});

/* ===================== ITEMS: DATA ===================== */
function seedItems(){
  if (load(KEYS.items, null)) return;
  const today = new Date().toISOString().slice(0, 10);
  save(KEYS.items, [
    { id: uid(), type:"lost",  title:"Black Leather Wallet", category:"Wallet / Purse", place:"Canteen", landmark:"Near the corner table",
      date:today, phone:"9876500001", desc:"Black wallet containing a college ID card and some cash.", photo:"", lat:null, lng:null, status:"open", owner:"demo", ownerName:"Rahul" },
    { id: uid(), type:"found", title:"Blue Water Bottle", category:"Bottle / Lunch Box", place:"Library", landmark:"Reading hall",
      date:today, phone:"9876500002", desc:"Found a blue steel water bottle in the library reading hall.", photo:"", lat:null, lng:null, status:"open", owner:"demo", ownerName:"Priya" },
    { id: uid(), type:"found", title:"Bike Keys with Keychain", category:"Keys", place:"Parking", landmark:"Near gate number 2",
      date:today, phone:"9876500003", desc:"Honda bike key with a red keychain.", photo:"", lat:null, lng:null, status:"open", owner:"demo", ownerName:"Amit" }
  ]);
}
let reportCache = [];
const getItems = () => reportCache;
async function reportApi(path = "", options = {}){
  const response = await fetch("/api/reports" + path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Database request failed");
  return data;
}
async function refreshReports(){
  reportCache = await reportApi();
}
async function saveReport(item){
  await reportApi("", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(item) });
  await refreshReports();
}

const ICONS = {"Wallet / Purse":"wallet","Mobile / Electronics":"mobile-screen","ID Card":"id-card","Keys":"key","Books / Notes":"book",
  "Bag":"bag-shopping","Bottle / Lunch Box":"bottle-water","Clothing":"shirt","Jewellery / Watch":"gem","Documents":"file-lines","Other":"box"};

function fillSelects(){
  $("#iCat").innerHTML   = CATEGORIES.map(c => `<option>${c}</option>`).join("");
  $("#iPlace").innerHTML = PLACES.map(p => `<option>${p}</option>`).join("");
  $("#filterCat").innerHTML = `<option value="">All Categories</option>` + CATEGORIES.map(c => `<option>${c}</option>`).join("");
  $("#iDate").value = new Date().toISOString().slice(0, 10);
  $("#iDate").max   = new Date().toISOString().slice(0, 10);
}

/* ===================== ITEMS: RENDER ===================== */
function renderItems(){
  const q = $("#searchInput").value.trim().toLowerCase();
  const t = $("#filterType").value, c = $("#filterCat").value, s = $("#filterStatus").value;
  const list = getItems().filter(i =>
    (!t || i.type === t) && (!c || i.category === c) && (!s || i.status === s) &&
    (!q || [i.title, i.desc, i.place, i.landmark, i.category].join(" ").toLowerCase().includes(q))
  ).sort((a, b) => b.date.localeCompare(a.date));

  $("#noItems").classList.toggle("hidden", list.length > 0);
  $("#itemsGrid").innerHTML = list.map((i, n) => `
    <div class="card" style="animation-delay:${n * 0.05}s" onclick="openModal('${i.id}')">
      <div class="card-img">
        ${i.photo ? `<img src="${i.photo}" alt="${esc(i.title)}">` : `<i class="fa-solid fa-${ICONS[i.category] || "box"}"></i>`}
        <span class="badge ${i.type}">${i.type}</span>
        ${i.status === "returned" ? `<span class="badge returned">Returned</span>` : ""}
      </div>
      <div class="card-body">
        <h3>${esc(i.title)}</h3>
        <div class="meta">
          <span><i class="fa-solid fa-location-dot"></i> ${esc(i.place)}${i.landmark ? " - " + esc(i.landmark) : ""}</span>
          <span><i class="fa-regular fa-calendar"></i> ${new Date(i.date).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span>
        </div>
        <span class="cat-tag">${esc(i.category)}</span>
      </div>
    </div>`).join("");
}
["searchInput","filterType","filterCat","filterStatus"].forEach(id => $("#" + id).addEventListener("input", renderItems));

function updateStats(){
  const items = getItems();
  countUp("#statLost",     items.filter(i => i.type === "lost"  && i.status === "open").length);
  countUp("#statFound",    items.filter(i => i.type === "found" && i.status === "open").length);
  countUp("#statReturned", items.filter(i => i.status === "returned").length);
}
function countUp(sel, to){
  const el = $(sel); let n = 0;
  const step = Math.max(1, Math.ceil(to / 30));
  const id = setInterval(() => { n += step; if (n >= to){ n = to; clearInterval(id); } el.textContent = n; }, 40);
}

/* ===================== ITEMS: MODAL ===================== */
function openModal(id){
  const i = getItems().find(x => x.id === id); if (!i) return;
  const mapUrl = i.lat ? `https://www.google.com/maps?q=${i.lat},${i.lng}`
                       : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(i.place + " " + COLLEGE.name + " " + COLLEGE.address)}`;
  const mine = currentUser && i.owner === currentUser.id;
  const wa = `https://wa.me/91${i.phone}?text=${encodeURIComponent(`Hi, I saw your post about "${i.title}" on CampusFind and I'm contacting you about it.`)}`;

  $("#modalBody").innerHTML = `
    <div class="m-img">
      ${i.photo ? `<img src="${i.photo}" alt="">` : `<i class="fa-solid fa-${ICONS[i.category] || "box"}"></i>`}
      <span class="badge ${i.type}">${i.type}</span>
    </div>
    <div class="m-body">
      <h2>${esc(i.title)}</h2>
      <span class="cat-tag">${esc(i.category)}</span>
      ${i.status === "returned" ? `<span class="cat-tag" style="background:#64748b;color:#fff;margin-left:6px">Returned</span>` : ""}
      <p class="desc">${esc(i.desc)}</p>
      <div class="m-row"><i class="fa-solid fa-location-dot"></i><span>${esc(i.place)}${i.landmark ? " - " + esc(i.landmark) : ""}</span></div>
      <div class="m-row"><i class="fa-regular fa-calendar"></i><span>${new Date(i.date).toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"})}</span></div>
      <div class="m-row"><i class="fa-solid fa-user"></i><span>Posted by ${esc(i.ownerName)}</span></div>
      <div class="m-row"><i class="fa-solid fa-phone"></i><span>+91 ${esc(i.phone)}</span></div>
      <div class="m-actions">
        <a class="btn primary small" href="tel:+91${i.phone}"><i class="fa-solid fa-phone"></i> Call Now</a>
        <a class="btn whatsapp small" href="${wa}" target="_blank"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a>
        <a class="btn ghost small" href="${mapUrl}" target="_blank"><i class="fa-solid fa-map-location-dot"></i> View on Map</a>
        ${mine && i.status === "open" ? `<button class="btn success small" onclick="markReturned('${i.id}')"><i class="fa-solid fa-check"></i> Mark Returned</button>` : ""}
        ${mine ? `<button class="btn danger small" onclick="deleteItem('${i.id}')"><i class="fa-solid fa-trash"></i> Delete</button>` : ""}
      </div>
    </div>`;
  $("#modal").classList.remove("hidden");
}
const closeModal = () => $("#modal").classList.add("hidden");
$("#modalClose").addEventListener("click", closeModal);
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });

async function markReturned(id){
  try {
    await reportApi("/" + encodeURIComponent(id), { method:"PATCH" });
    await refreshReports();
    closeModal(); renderItems(); updateStats(); toast("Item marked as returned", "success");
  } catch { toast("Could not update the report", "error"); }
}
async function deleteItem(id){
  if (!confirm("Are you sure you want to delete this post?")) return;
  try {
    await reportApi("/" + encodeURIComponent(id), { method:"DELETE" });
    await refreshReports();
    closeModal(); renderItems(); updateStats(); toast("Post deleted", "info");
  } catch { toast("Could not delete the report", "error"); }
}

/* ===================== REPORT FORM: GPS + PHOTO ===================== */
let gps = null;
$("#gpsBtn").addEventListener("click", () => {
  if (!navigator.geolocation) return toast("Your browser does not support location", "error");
  $("#gpsText").textContent = "Finding your location...";
  navigator.geolocation.getCurrentPosition(
    pos => {
      gps = { lat: +pos.coords.latitude.toFixed(6), lng: +pos.coords.longitude.toFixed(6) };
      $("#gpsText").innerHTML = `<i class="fa-solid fa-circle-check" style="color:#10b981"></i> Location captured (${gps.lat}, ${gps.lng})`;
      toast("Current location added", "success");
    },
    () => { $("#gpsText").textContent = "Location permission denied"; toast("Please allow location access or select a campus place", "error"); },
    { enableHighAccuracy: true, timeout: 10000 }
  );
});

let photoData = "";
$("#iPhoto").addEventListener("change", e => {
  const file = e.target.files[0]; if (!file) return;
  if (!file.type.startsWith("image/")) return toast("Please select an image file", "error");
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {            // compress the image so localStorage does not fill up
      const max = 700, r = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement("canvas");
      cv.width = img.width * r; cv.height = img.height * r;
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      photoData = cv.toDataURL("image/jpeg", 0.7);
      const pv = $("#photoPreview"); pv.src = photoData; pv.classList.remove("hidden");
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

$("#itemForm").addEventListener("submit", async e => {
  e.preventDefault();
  const phone = $("#iPhone").value.trim();
  if (!validPhone(phone)) return toast("Please enter a valid 10 digit contact number", "error");
  const item = {
    id: uid(),
    type: document.querySelector('input[name="itype"]:checked').value,
    title: $("#iTitle").value.trim(), category: $("#iCat").value, place: $("#iPlace").value,
    landmark: $("#iLandmark").value.trim(), date: $("#iDate").value, phone,
    desc: $("#iDesc").value.trim(), photo: photoData, lat: gps?.lat ?? null, lng: gps?.lng ?? null,
    status: "open", owner: currentUser.id, ownerName: currentUser.name
  };
  try {
    await saveReport(item);
  } catch {
    return toast("Database unavailable. Open the site through the server.", "error");
  }
  $("#itemForm").reset(); fillSelects(); $("#iPhone").value = currentUser.phone;
  $("#photoPreview").classList.add("hidden"); photoData = ""; gps = null; $("#gpsText").textContent = "Location not set";
  renderItems(); updateStats();
  toast("Report submitted successfully!", "success");
  document.getElementById("items").scrollIntoView({ behavior: "smooth" });
});

/* ===================== GALLERY + LIGHTBOX ===================== */
function renderGallery(){
  $("#galleryGrid").innerHTML = GALLERY.map((g, i) => `
    <figure data-i="${i}">
      <img src="${g.src}" alt="${g.title}" loading="lazy"
           onerror="this.onerror=null;this.src='https://picsum.photos/seed/campus${i + 10}/700/500'">
      <figcaption>${g.title}</figcaption>
    </figure>`).join("");
  $$("#galleryGrid figure").forEach(f => f.addEventListener("click", () => {
    $("#lbImg").src = f.querySelector("img").src;
    $("#lbCap").textContent = GALLERY[f.dataset.i].title;
    $("#lightbox").classList.remove("hidden");
  }));
}
const closeLb = () => $("#lightbox").classList.add("hidden");
$("#lbClose").addEventListener("click", closeLb);
$("#lightbox").addEventListener("click", e => { if (e.target.id === "lightbox") closeLb(); });
document.addEventListener("keydown", e => { if (e.key === "Escape"){ closeLb(); closeModal(); } });

/* ===================== LOCATION / CONTACT ===================== */
function setupLocation(){
  $("#heroCollege").textContent = COLLEGE.name;
  $("#locName").textContent = COLLEGE.name;
  $("#locAddress").textContent = COLLEGE.address;
  $("#locPhone").textContent = "+91 " + COLLEGE.phone;
  $("#callDeskBtn").href = "tel:+91" + COLLEGE.phone;
  $("#dirBtn").href = `https://www.google.com/maps/dir/?api=1&destination=${COLLEGE.lat},${COLLEGE.lng}`;
  const d = 0.008;
  $("#mapFrame").src = `https://www.openstreetmap.org/export/embed.html?bbox=${COLLEGE.lng - d * 1.6}%2C${COLLEGE.lat - d}%2C${COLLEGE.lng + d * 1.6}%2C${COLLEGE.lat + d}&layer=mapnik&marker=${COLLEGE.lat}%2C${COLLEGE.lng}`;
}

$("#contactForm").addEventListener("submit", e => {
  e.preventDefault();
  const msgs = load("cf_messages", []);
  msgs.push({ name: $("#cName").value, email: $("#cEmail").value, msg: $("#cMsg").value, at: new Date().toISOString() });
  save("cf_messages", msgs);
  e.target.reset();
  toast("Message sent. We will get back to you soon!", "success");
});

/* ===================== INIT ===================== */
(async function init(){
  applyTheme(); seedItems(); fillSelects(); renderGallery(); setupLocation(); setupAuthSlideshow();
  $("#year").textContent = new Date().getFullYear();
  try {
    await refreshReports();
    if (!reportCache.length && !localStorage.getItem("cf_reports_imported")) {
      // Import this browser's existing reports into an empty database once.
      for (const item of load(KEYS.items, [])) await saveReport(item);
      localStorage.setItem("cf_reports_imported", "yes");
    }
    renderItems(); updateStats();
  } catch {
    toast("Database unavailable. Start the server and open localhost:3000.", "error", 6000);
  }

  const sid = localStorage.getItem(KEYS.session) || sessionStorage.getItem(KEYS.session);
  const user = sid && load(KEYS.users, []).find(u => u.id === sid);
  if (user) enterApp(user);
})();
