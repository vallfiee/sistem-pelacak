(() => {
  const config = window.RADAR_CONFIG || {};
  const { supabaseUrl, supabaseAnonKey } = config;
  const loginScreen = document.querySelector("#login-screen");
  const dashboard = document.querySelector("#dashboard");
  const loginError = document.querySelector("#login-error");
  const colors = ["#22d3ee", "#fb7185", "#a3e635", "#fbbf24", "#c084fc", "#fb923c"];
  let supabase;
  let map;
  let channel;
  let pickingFence = false;
  let hasFitMap = false;
  let audioContext;
  const state = {
    devices: [],
    fences: [],
    markers: new Map(),
    trails: new Map(),
    fenceLayers: new Map()
  };

  function showError(error) {
    console.error(error);
    return error?.message || "Terjadi kesalahan. Periksa koneksi dan konfigurasi Supabase.";
  }

  function escapeHtml(value) {
    const node = document.createElement("span");
    node.textContent = String(value ?? "");
    return node.innerHTML;
  }

  async function requireAdmin() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!user) return false;
    const { data: role, error: roleError } = await supabase.from("admins")
      .select("user_id").eq("user_id", user.id).maybeSingle();
    if (roleError) throw roleError;
    if (!role) {
      await supabase.auth.signOut();
      throw new Error("Akun ini belum terdaftar sebagai admin. Tambahkan UUID akun ke public.admins.");
    }
    return true;
  }

  function initMap() {
    if (map) return;
    map = L.map("map").setView([-2.5, 118], 4);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    map.on("click", async event => {
      if (!pickingFence) return;
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        const { error } = await supabase.from("geofences").insert({
          admin_id: user.id,
          name: "Zona aman",
          latitude: event.latlng.lat,
          longitude: event.latlng.lng,
          radius_m: 250
        });
        if (error) throw error;
      } catch (error) {
        document.querySelector("#map-hint").textContent = showError(error);
      } finally {
        pickingFence = false;
        document.querySelector("#cancel-fence").classList.add("hidden");
      }
    });
  }

  function setStatus(message) {
    document.querySelector("#connection-state").textContent = message;
  }

  function alertSound() {
    try {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === "suspended") audioContext.resume();
      const tone = audioContext.createOscillator();
      const volume = audioContext.createGain();
      tone.type = "square";
      tone.frequency.value = 880;
      volume.gain.value = 0.12;
      tone.connect(volume);
      volume.connect(audioContext.destination);
      tone.start();
      tone.stop(audioContext.currentTime + 0.7);
    } catch (error) {
      console.warn("Browser audio alert unavailable", error);
    }
  }

  function checkFences(device) {
    if (device.last_lat == null || device.last_lng == null) return;
    for (const fence of state.fences) {
      const outside = map.distance([device.last_lat, device.last_lng], [fence.latitude, fence.longitude]) > fence.radius_m;
      const key = `${device.id}:${fence.id}`;
      if (outside && !sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "alerted");
        document.querySelector("#map-hint").textContent = `Perhatian: ${device.name} berada di luar ${fence.name}.`;
        alertSound();
      } else if (!outside) {
        sessionStorage.removeItem(key);
      }
    }
  }

  function renderDevices() {
    const list = document.querySelector("#device-list");
    const bounds = [];
    list.replaceChildren();
    state.devices.forEach((device, index) => {
      const color = colors[index % colors.length];
      const online = device.last_seen && Date.now() - new Date(device.last_seen).getTime() < 120000;
      const card = document.createElement("article");
      card.className = "panel p-4";
      card.innerHTML = `
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <h3 class="truncate font-semibold">${escapeHtml(device.name)}</h3>
            <p class="mt-1 text-xs ${online ? "text-emerald-300" : "text-slate-400"}">${online ? "Online" : "Offline"} · ${escapeHtml(device.platform || "android")}</p>
          </div>
          <span class="device-pin shrink-0" style="background:${color}"></span>
        </div>
        <p class="mt-3 text-sm text-slate-300">Baterai: ${device.battery_level == null ? "—" : `${device.battery_level}%`}</p>
        ${device.battery_critical ? '<p class="mt-1 text-xs font-semibold text-rose-300">BATTERY_CRITICAL</p>' : ""}
        <p class="text-xs text-slate-500">${device.last_seen ? `Terakhir terlihat ${new Date(device.last_seen).toLocaleString("id-ID")}` : "Belum ada lokasi"}</p>
        <button class="${device.lost_mode ? "button-muted" : "button-danger"} mt-3 w-full">${device.lost_mode ? "Matikan Mode Hilang" : "Aktifkan Mode Hilang"}</button>`;
      card.querySelector("button").addEventListener("click", async () => {
        const { error } = await supabase.from("devices")
          .update({ lost_mode: !device.lost_mode }).eq("id", device.id);
        if (error) setStatus(showError(error));
      });
      list.append(card);

      if (device.last_lat != null && device.last_lng != null) {
        const point = [device.last_lat, device.last_lng];
        bounds.push(point);
        const icon = L.divIcon({
          className: "",
          html: `<div class="device-pin" style="background:${color}"></div>`,
          iconSize: [19, 19],
          iconAnchor: [9, 9]
        });
        const marker = state.markers.get(device.id);
        if (marker) marker.setLatLng(point).setIcon(icon);
        else state.markers.set(device.id, L.marker(point, { icon }).addTo(map));
        state.markers.get(device.id).bindPopup(`<strong>${escapeHtml(device.name)}</strong><br>${device.battery_level ?? "—"}% baterai`);
      }
    });
    for (const [id, marker] of state.markers) {
      if (!state.devices.some(device => device.id === id)) {
        map.removeLayer(marker);
        state.markers.delete(id);
      }
    }
    if (bounds.length && !hasFitMap) {
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 });
      hasFitMap = true;
    }
  }

  async function loadTrails() {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const rows = [];
    for (let offset = 0; offset < 20000; offset += 1000) {
      const { data: page, error } = await supabase.from("location_history")
        .select("device_id,latitude,longitude,recorded_at")
        .gte("recorded_at", since).order("recorded_at", { ascending: true })
        .range(offset, offset + 999);
      if (error) throw error;
      rows.push(...page);
      if (page.length < 1000) break;
    }
    const grouped = new Map();
    for (const row of rows) {
      if (!grouped.has(row.device_id)) grouped.set(row.device_id, []);
      grouped.get(row.device_id).push([row.latitude, row.longitude]);
    }
    state.devices.forEach((device, index) => {
      const old = state.trails.get(device.id);
      if (old) map.removeLayer(old);
      const points = grouped.get(device.id) || [];
      if (points.length > 1) {
        state.trails.set(device.id, L.polyline(points, {
          color: colors[index % colors.length],
          weight: 3,
          opacity: 0.7
        }).addTo(map));
      } else {
        state.trails.delete(device.id);
      }
    });
  }

  async function loadFences() {
    const { data: rows, error } = await supabase.from("geofences").select("*").order("created_at");
    if (error) throw error;
    state.fences = rows;
    for (const [id, layer] of state.fenceLayers) {
      if (!rows.some(fence => fence.id === id)) {
        map.removeLayer(layer);
        state.fenceLayers.delete(id);
      }
    }
    const list = document.querySelector("#fence-list");
    list.replaceChildren();
    rows.forEach(fence => {
      const old = state.fenceLayers.get(fence.id);
      if (old) map.removeLayer(old);
      state.fenceLayers.set(fence.id, L.circle([fence.latitude, fence.longitude], {
        radius: fence.radius_m,
        color: "#38bdf8"
      }).addTo(map));
      const row = document.createElement("div");
      row.className = "flex items-center justify-between gap-2 rounded-lg bg-slate-900 p-2 text-sm";
      row.innerHTML = `<span>${escapeHtml(fence.name)} · ${fence.radius_m} m</span><button class="text-rose-300 hover:text-rose-200" aria-label="Hapus zona">Hapus</button>`;
      row.querySelector("button").addEventListener("click", async () => {
        const { error: deleteError } = await supabase.from("geofences").delete().eq("id", fence.id);
        if (deleteError) setStatus(showError(deleteError));
      });
      list.append(row);
    });
  }

  async function loadReports() {
    const { data: rows, error } = await supabase.from("intruder_logs")
      .select("id,device_id,event_type,message,attachment_path,created_at,devices(name)")
      .order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    const container = document.querySelector("#reports");
    container.replaceChildren();
    document.querySelector("#report-count").textContent = String(rows.length);
    for (const row of rows) {
      const item = document.createElement("article");
      item.className = "rounded-xl bg-slate-900 p-3";
      item.innerHTML = `<p class="font-medium">${escapeHtml(row.devices?.name || "Perangkat")} · ${escapeHtml(row.event_type)}</p><p class="mt-1 text-xs text-slate-400">${new Date(row.created_at).toLocaleString("id-ID")}</p>${row.message ? `<p class="mt-2 text-sm">${escapeHtml(row.message)}</p>` : ""}`;
      if (row.attachment_path) {
        const { data: signed, error: signError } = await supabase.storage
          .from("sos-attachments").createSignedUrl(row.attachment_path, 3600);
        if (signError) {
          const warning = document.createElement("p");
          warning.className = "mt-2 text-xs text-amber-200";
          warning.textContent = `Lampiran tidak dapat dibuka: ${signError.message}`;
          item.append(warning);
        } else {
          const image = document.createElement("img");
          image.src = signed.signedUrl;
          image.alt = "Lampiran yang dikirim pengguna perangkat";
          image.className = "report-image mt-3";
          item.append(image);
        }
      }
      container.append(item);
    }
  }

  async function loadAll() {
    const { data: devices, error } = await supabase.from("devices").select("*").order("created_at");
    if (error) throw error;
    state.devices = devices;
    renderDevices();
    await Promise.all([loadTrails(), loadFences(), loadReports()]);
    state.devices.forEach(checkFences);
  }

  function subscribe() {
    if (channel) supabase.removeChannel(channel);
    channel = supabase.channel("admin-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "devices" }, async () => {
        try { await loadAll(); } catch (error) { setStatus(showError(error)); }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "location_history" }, async () => {
        try { await loadAll(); } catch (error) { setStatus(showError(error)); }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "geofences" }, async () => {
        try { await loadAll(); } catch (error) { setStatus(showError(error)); }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "intruder_logs" }, async () => {
        try { await loadReports(); } catch (error) { setStatus(showError(error)); }
      })
      .subscribe(status => setStatus(status === "SUBSCRIBED" ? "Realtime tersambung" : `Realtime: ${status}`));
  }

  async function enterDashboard() {
    if (!(await requireAdmin())) return;
    loginScreen.classList.add("hidden");
    dashboard.classList.remove("hidden");
    initMap();
    await loadAll();
    subscribe();
    setTimeout(() => map.invalidateSize(), 100);
  }

  document.querySelector("#login-form").addEventListener("submit", async event => {
    event.preventDefault();
    loginError.textContent = "";
    const { error } = await supabase.auth.signInWithPassword({
      email: document.querySelector("#email").value,
      password: document.querySelector("#password").value
    });
    if (error) {
      loginError.textContent = showError(error);
      return;
    }
    try { await enterDashboard(); } catch (failure) { loginError.textContent = showError(failure); }
  });
  document.querySelector("#logout").addEventListener("click", async () => {
    if (channel) await supabase.removeChannel(channel);
    await supabase.auth.signOut();
    dashboard.classList.add("hidden");
    loginScreen.classList.remove("hidden");
  });
  document.querySelector("#set-fence").addEventListener("click", () => {
    try {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === "suspended") audioContext.resume();
    } catch (error) {
      console.warn("Browser audio alert unavailable", error);
    }
    pickingFence = true;
    document.querySelector("#cancel-fence").classList.remove("hidden");
    document.querySelector("#map-hint").textContent = "Klik peta untuk memilih titik pusat zona aman.";
  });
  document.querySelector("#cancel-fence").addEventListener("click", () => {
    pickingFence = false;
    document.querySelector("#cancel-fence").classList.add("hidden");
    document.querySelector("#map-hint").textContent = "";
  });

  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes("YOUR_PROJECT_ID") || supabaseAnonKey.includes("YOUR_SUPABASE")) {
    loginError.textContent = "Isi URL dan anon key Supabase di config.js terlebih dahulu.";
    document.querySelector("#login-form button").disabled = true;
  } else {
    supabase = window.supabase.createClient(supabaseUrl, supabaseAnonKey);
    supabase.auth.getSession().then(async ({ data: { session }, error }) => {
      if (error) loginError.textContent = showError(error);
      else if (session) {
        try { await enterDashboard(); } catch (failure) { loginError.textContent = showError(failure); }
      }
    });
  }
})();
