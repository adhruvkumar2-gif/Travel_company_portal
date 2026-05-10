const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const REQUESTS_KEY = "dht_requests_v1";
const EXEC_STACK_KEY = "dht_exec_stack_v1";

const DEFAULT_EXECUTIVES = [
  { id: "EXE-DEL-01", name: "Ayesha", phone: "+91 99999 00001" },
  { id: "EXE-DEL-02", name: "Rohit", phone: "+91 99999 00002" },
  { id: "EXE-DEL-03", name: "Neeraj", phone: "+91 99999 00003" },
];

function loadRequests() {
  try {
    const raw = localStorage.getItem(REQUESTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRequests(requests) {
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
}

function loadExecStack() {
  try {
    const raw = localStorage.getItem(EXEC_STACK_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && Array.isArray(parsed.stack) && parsed.stack.length) return parsed;
  } catch {
    // ignore
  }
  // Initialize stack as LIFO
  const init = { stack: DEFAULT_EXECUTIVES.map((e) => e.id), executives: DEFAULT_EXECUTIVES };
  localStorage.setItem(EXEC_STACK_KEY, JSON.stringify(init));
  return init;
}

function saveExecStack(obj) {
  localStorage.setItem(EXEC_STACK_KEY, JSON.stringify(obj));
}

function assignExecutive() {
  const data = loadExecStack();
  const stack = Array.isArray(data.stack) ? data.stack.slice() : [];
  const execs = Array.isArray(data.executives) ? data.executives : DEFAULT_EXECUTIVES;
  if (!stack.length) {
    stack.push(...execs.map((e) => e.id));
  }
  const execId = stack.pop(); // stack algorithm (LIFO)
  // push back to bottom to keep rotation (so one exec doesn't get everything)
  stack.unshift(execId);
  saveExecStack({ ...data, stack, executives: execs });
  const exec = execs.find((e) => e.id === execId) || execs[0];
  return exec || { id: "EXE-DEL-00", name: "Executive", phone: "" };
}

function genQueryNo() {
  const d = new Date();
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `DHT-${yy}${mm}${dd}-${rand}`;
}

function waLink(phone, text) {
  const digits = String(phone || "").replace(/[^\d]/g, "");
  // If no business phone configured, fall back to whatsapp share
  if (!digits) return `https://wa.me/?text=${encodeURIComponent(text)}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

function isInternational(travelType, destination) {
  if (String(travelType || "").toLowerCase().includes("inter")) return true;
  const d = String(destination || "").toLowerCase();
  const intlHints = ["dubai", "thailand", "singapore", "bali", "malaysia", "europe", "uae"];
  return intlHints.some((x) => d.includes(x));
}

function estimateRevenue({ travelType, adults, kidsCount, tripType }) {
  const a = Number.parseInt(String(adults || "1"), 10) || 1;
  const k = Number.parseInt(String(kidsCount || "0"), 10) || 0;
  const pax = a + k;
  const intl = isInternational(travelType, "");
  const base = intl ? 45000 : 12000;
  const multTrip = String(tripType || "").toLowerCase().includes("round") ? 1.25 : 1;
  return Math.round(base * pax * multTrip);
}

function addRequest(req) {
  const requests = loadRequests();
  requests.unshift(req);
  saveRequests(requests);
  return req;
}

function setYear() {
  const el = $("#year");
  if (el) el.textContent = String(new Date().getFullYear());
}

function setupMobileNav() {
  const btn = $("#navToggle");
  const links = $("#navLinks");
  if (!btn || !links) return;

  btn.addEventListener("click", () => {
    links.classList.toggle("open");
    btn.setAttribute("aria-expanded", links.classList.contains("open") ? "true" : "false");
  });

  links.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    links.classList.remove("open");
    btn.setAttribute("aria-expanded", "false");
  });
}

function setupTripPlanner() {
  const form = $("#planForm");
  if (!form) return;

  const toast = $("#planToast");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const origin = $("#origin")?.value?.trim() || "New Delhi";
    const destination = $("#destination")?.value?.trim() || "your destination";
    const month = $("#month")?.value || "soon";
    const budget = $("#budget")?.value || "Flexible";

    const msg =
      `Saved! We’ll craft a ${budget} plan from ${origin} to ${destination} for ${month}. ` +
      `Next step: share traveler count on the Contact page.`;

    if (toast) {
      toast.textContent = msg;
      toast.classList.add("show");
      window.setTimeout(() => toast.classList.remove("show"), 5200);
    } else {
      alert(msg);
    }

    form.reset();
  });
}

function setupContactForm() {
  const form = $("#contactForm");
  if (!form) return;

  const toast = $("#contactToast");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#cName")?.value?.trim() || "";
    const phone = $("#cPhone")?.value?.trim() || "";
    const destination = $("#cDestination")?.value?.trim() || "";
    const fromCity = $("#cFrom")?.value?.trim() || "New Delhi";
    const travelType = $("#cTravelType")?.value || "Domestic";
    const tripType = $("#cTripType")?.value || "Round trip";
    const departDate = $("#cDepart")?.value || "";
    const returnDate = $("#cReturn")?.value || "";
    const adults = $("#cAdults")?.value || "2";
    const hasKids = $("#cHasKids")?.value || "No";
    const kidsCount = hasKids === "Yes" ? ($("#cKidsCount")?.value || "1") : "0";
    const kidsAges = hasKids === "Yes" ? ($("#cKidsAges")?.value?.trim() || "") : "";
    const notes = $("#cNotes")?.value?.trim() || "";

    const queryNo = genQueryNo();
    const assigned = assignExecutive();
    const estimatedRevenue = estimateRevenue({ travelType, adults, kidsCount, tripType });

    const request = addRequest({
      id:
        (globalThis.crypto?.randomUUID && globalThis.crypto.randomUUID()) ||
        `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      queryNo,
      createdAt: new Date().toISOString(),
      name,
      phone,
      destination,
      fromCity,
      travelType,
      tripType,
      departDate,
      returnDate: tripType === "One way" ? "" : returnDate,
      adults,
      kidsCount,
      kidsAges,
      notes,
      status: "New",
      assignedExecutiveId: assigned.id,
      assignedExecutiveName: assigned.name,
      handledBy: assigned.name,
      estimatedRevenue,
      lastUpdatedAt: new Date().toISOString(),
    });

    const msg =
      `Thanks, ${request.name || "there"}! Your request is received. ` +
      `Query No: ${request.queryNo}. Assigned executive: ${request.assignedExecutiveName}.`;

    if (toast) {
      toast.textContent = msg;
      toast.classList.add("show");
      window.setTimeout(() => toast.classList.remove("show"), 5200);
    } else {
      alert(msg);
    }

    const after = $("#afterSubmit");
    if (after) {
      const businessPhone = "+91 99999 99999"; // replace with your company WhatsApp number
      const wMsg =
        `Hi ${request.name || ""}! Thank you for choosing Delhi Horizon Travels. ` +
        `Your query number is ${request.queryNo}. We will get back to you with the best itinerary as per your pocket.`;

      const trackUrl = `${location.origin}${location.origin ? "" : ""}${location.pathname.replace(/contact\.html$/i, "track.html")}`;
      const safeTrack = trackUrl.includes("track.html") ? trackUrl : "track.html";

      after.innerHTML =
        `<b>Query Number:</b> <span class="linkish" id="copyQ">${request.queryNo}</span><br/>` +
        `<b>Assigned executive:</b> ${request.assignedExecutiveName} (${request.assignedExecutiveId})<br/>` +
        `<div class="help-row" style="margin-top:10px">` +
        `<a class="btn small" href="./track.html">Track request</a>` +
        `<a class="btn small" target="_blank" rel="noreferrer" href="${waLink(businessPhone, wMsg)}">WhatsApp confirmation</a>` +
        `</div>` +
        `<div class="note" style="margin-top:8px">Tracking page: ${safeTrack}</div>`;

      $("#copyQ")?.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(request.queryNo);
          if (toast) {
            toast.textContent = "Query number copied.";
            toast.classList.add("show");
            window.setTimeout(() => toast.classList.remove("show"), 2200);
          }
        } catch {
          // ignore
        }
      });
    }

    form.reset();
  });
}

function setupCustomTripUI() {
  const trip = $("#cTripType");
  const ret = $("#cReturn");
  const dep = $("#cDepart");
  const kids = $("#cHasKids");
  const kidsRow = $("#kidsRow");
  if (kids) {
    const syncKids = () => {
      if (!kidsRow) return;
      kidsRow.style.display = kids.value === "Yes" ? "grid" : "none";
    };
    kids.addEventListener("change", syncKids);
    syncKids();
  }

  if (trip && ret) {
    const syncTrip = () => {
      const oneWay = trip.value === "One way";
      ret.disabled = oneWay;
      if (oneWay) ret.value = "";
    };
    trip.addEventListener("change", syncTrip);
    syncTrip();
  }

  if (dep && ret) {
    const syncMin = () => {
      if (dep.value) ret.min = dep.value;
    };
    dep.addEventListener("change", syncMin);
    syncMin();
  }
}

function setupTracking() {
  const form = $("#trackForm");
  if (!form) return;

  const toast = $("#trackToast");
  const result = $("#trackResult");

  const show = (html, ok = true) => {
    if (result) result.innerHTML = html;
    if (toast) {
      toast.textContent = ok ? "Loaded." : "Not found.";
      toast.classList.add("show");
      window.setTimeout(() => toast.classList.remove("show"), 2200);
    }
  };

  const findByQuery = (q) => loadRequests().find((r) => String(r.queryNo || "").toLowerCase() === String(q || "").toLowerCase());

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = $("#qNo")?.value?.trim() || "";
    const r = findByQuery(q);
    if (!r) {
      show("No request found for this query number. Please check and try again.", false);
      return;
    }
    show(
      `<b>Query No:</b> ${r.queryNo}<br/>` +
      `<b>Status:</b> ${r.status || "New"}<br/>` +
      `<b>Assigned executive:</b> ${r.assignedExecutiveName || r.handledBy || "-"}<br/>` +
      `<b>Destination:</b> ${r.destination || "-"}<br/>` +
      `<b>Trip:</b> ${r.tripType || "-"}<br/>` +
      `<b>Dates:</b> ${(r.departDate || "-")}${r.returnDate ? ` → ${r.returnDate}` : ""}<br/>` +
      `<span class="muted">Last updated: ${r.lastUpdatedAt ? new Date(r.lastUpdatedAt).toLocaleString() : "-"}</span>`,
      true,
    );
  });
}

function setupAiWidget() {
  const fab = $("#chatFab");
  const box = $("#chatBox");
  const close = $("#chatClose");
  const log = $("#chatLog");
  const text = $("#chatText");
  const send = $("#chatSend");
  if (!fab || !box || !close || !log || !text || !send) return;

  const append = (msg, mine = false) => {
    const div = document.createElement("div");
    div.className = `bubble${mine ? " me" : ""}`;
    div.textContent = msg;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  };

  const reply = (q) => {
    const s = String(q || "").toLowerCase();
    if (s.includes("budget") || s.includes("₹") || s.includes("rs")) {
      return "Share destination + dates + adults/children. I’ll suggest a Value/Comfort/Premium plan with rough cost ranges.";
    }
    if (s.includes("goa")) return "Goa tip: 4D/3N works best. Choose North for nightlife, South for relaxed beaches. Want Value/Comfort/Premium?";
    if (s.includes("manali") || s.includes("shimla")) return "Himachal tip: avoid long back-to-back travel days. Start early from Delhi, keep 2 full days in Manali. Round trip or one-way?";
    if (s.includes("dubai")) return "Dubai tip: keep 1 flexible day for shopping/leisure. If you share month + budget, I’ll suggest hotel areas and a sightseeing mix.";
    if (s.includes("one way") || s.includes("one-way")) return "For one-way trips, we only need a departure date. For round trips, add both departure + return dates.";
    return "Tell me: destination, travel type (domestic/international), trip type (one-way/round), dates, and budget. I’ll guide you.";
  };

  const onSend = () => {
    const q = text.value.trim();
    if (!q) return;
    append(q, true);
    text.value = "";
    window.setTimeout(() => append(reply(q), false), 250);
  };

  fab.addEventListener("click", () => box.classList.toggle("open"));
  close.addEventListener("click", () => box.classList.remove("open"));
  send.addEventListener("click", onSend);
  text.addEventListener("keydown", (e) => {
    if (e.key === "Enter") onSend();
  });
}

function highlightActiveNav() {
  const path = (location.pathname || "").toLowerCase();
  const current = path.split("/").pop() || "index.html";
  $$('a[data-nav]').forEach((a) => {
    const href = (a.getAttribute("href") || "").toLowerCase();
    const isActive = href.endsWith(current);
    a.style.background = isActive ? "rgba(255,255,255,.08)" : "";
  });
}

setYear();
setupMobileNav();
setupTripPlanner();
setupContactForm();
setupCustomTripUI();
setupTracking();
setupAiWidget();
highlightActiveNav();

