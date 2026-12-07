import { Capacitor, registerPlugin } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Preferences } from "@capacitor/preferences";
import { NativeAudio } from "@capacitor-community/native-audio";

const BackgroundGeolocation = registerPlugin("BackgroundGeolocation");
const cfg = window.RADAR_CONFIG || {};
const { supabaseUrl, supabaseAnonKey } = cfg;
const client = supabaseUrl && supabaseAnonKey && !supabaseUrl.includes("YOUR_PROJECT")
  ? window.supabase.createClient(supabaseUrl, supabaseAnonKey)
  : null;
const authView = document.querySelector("#auth-view");
const consentView = document.querySelector("#consent-view");
const deviceView = document.querySelector("#device-view");
const errorBox = document.querySelector("#app-error");
let currentUser;
let device;
let watcherId;
let browserWatchId;
let channel;
let heartbeatId;
let lastSentAt = 0;
let lastPosition;
let wasLostMode = false;
let alertSilenced = false;
let lostReportRequested = false;
let pinDialogResolver;
let pinDialogMode;
let pinAttempts = 0;
let audioReady = false;
let audioPromise;

function message(error) {
  console.error(error);
  return error?.message || "Terjadi kesalahan. Periksa koneksi internet.";
}

function setError(text) {
  errorBox.textContent = text || "";
}

function preferenceKey(suffix) {
  return `radar_${currentUser.id}_${suffix}`;
}

async function getPreference(key) {
  const { value } = await Preferences.get({ key });
  return value;
}

async function setPreference(key, value) {
  await Preferences.set({ key, value });
}

function bytesToBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function derivePinHash(pin, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" },
    key,
    256
  );
  return bytesToBase64(new Uint8Array(bits));
}

function showPinDialog(mode) {
  const dialog = document.querySelector("#pin-dialog");
  const confirmWrap = document.querySelector("#pin-confirm-wrap");
  const isSetup = mode === "setup";
  pinDialogMode = mode;
  document.querySelector("#pin-title").textContent = isSetup ? "Buat PIN Pemilik" : "Verifikasi PIN Pemilik";
  document.querySelector("#pin-help").textContent = isSetup
    ? "Buat PIN angka 6–10 digit. PIN hanya melindungi pengaturan di aplikasi ini."
    : "Masukkan PIN untuk melanjutkan. PIN tidak mencegah penghentian atau penghapusan melalui pengaturan Android.";
  document.querySelector("#pin-submit").textContent = isSetup ? "Simpan PIN" : "Verifikasi";
  confirmWrap.classList.toggle("hidden", !isSetup);
  document.querySelector("#pin-entry").value = "";
  document.querySelector("#pin-confirm").value = "";
  document.querySelector("#pin-error").textContent = "";
  dialog.showModal();
  document.querySelector("#pin-entry").focus();
  return new Promise(resolve => { pinDialogResolver = resolve; });
}

async function ensureOwnerPin() {
  const storedHash = await getPreference(preferenceKey("pin_hash"));
  const storedSalt = await getPreference(preferenceKey("pin_salt"));
  if (storedHash && storedSalt) return true;
  const pin = await showPinDialog("setup");
  if (!pin) return false;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePinHash(pin, salt);
  await setPreference(preferenceKey("pin_salt"), bytesToBase64(salt));
  await setPreference(preferenceKey("pin_hash"), hash);
  return true;
}

async function verifyOwnerPin() {
  return await showPinDialog("verify");
}

async function registerDevice(user) {
  const key = `radar_device_id_${user.id}`;
  const savedId = localStorage.getItem(key);
  if (savedId) {
    const { data, error } = await client.from("devices").select("*").eq("id", savedId).maybeSingle();
    if (error) throw error;
    if (data) return data;
  }
  const label = prompt("Beri nama untuk perangkat ini:", `HP ${new Date().toLocaleDateString("id-ID")}`);
  if (label === null) throw new Error("Pendaftaran perangkat dibatalkan.");
  const { data, error } = await client.from("devices").insert({
    user_id: user.id,
    name: label.trim() || "Perangkat Android",
    platform: "android"
  }).select("*").single();
  if (error) throw error;
  localStorage.setItem(key, data.id);
  return data;
}

async function updateDevice(patch) {
  if (!device) return;
  const { error } = await client.from("devices").update(patch).eq("id", device.id);
  if (error) throw error;
  device = { ...device, ...patch };
  if (patch.name) document.querySelector("#device-name").textContent = patch.name;
}

async function readBattery() {
  if (!navigator.getBattery) return null;
  try {
    const battery = await navigator.getBattery();
    return Math.round(battery.level * 100);
  } catch (error) {
    console.warn("Battery status is unavailable", error);
    return null;
  }
}

async function sendLocation(position) {
  lastPosition = position;
  const now = Date.now();
  if (now - lastSentAt < 30000) return;
  lastSentAt = now;
  const coords = position.coords || position;
  const batteryLevel = await readBattery();
  await updateDevice({
    last_lat: coords.latitude,
    last_lng: coords.longitude,
    last_seen: new Date().toISOString(),
    battery_level: batteryLevel,
    battery_critical: batteryLevel != null && batteryLevel <= 3
  });
  const { error } = await client.from("location_history").insert({
    device_id: device.id,
    user_id: currentUser.id,
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: coords.accuracy
  });
  if (error) throw error;
  document.querySelector("#last-location").textContent =
    `Lokasi: ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)} (akurasi ±${Math.round(coords.accuracy || 0)} m)`;
  document.querySelector("#battery").textContent = `Baterai: ${batteryLevel == null ? "tidak tersedia" : `${batteryLevel}%`}`;
  document.querySelector("#tracking-status").textContent = `Lokasi dibagikan · ${new Date().toLocaleTimeString("id-ID")}`;
}

async function prepareAudio() {
  if (audioReady) return;
  if (!audioPromise) {
    audioPromise = NativeAudio.preload({ assetId: "lost-siren", assetPath: "siren.wav", audioChannelNum: 1, volume: 0.65 })
      .then(() => { audioReady = true; })
      .finally(() => { audioPromise = undefined; });
  }
  await audioPromise;
}

async function stopAlert() {
  if (audioReady) await NativeAudio.stop({ assetId: "lost-siren" });
}

async function playAlert() {
  if (alertSilenced) return;
  try {
    await prepareAudio();
    await NativeAudio.loop({ assetId: "lost-siren" });
  } catch (error) {
    console.error("Could not play the visible lost-mode alert", error);
    setError("Mode Hilang aktif, tetapi audio tidak tersedia. Periksa volume dan izin audio perangkat.");
  }
}

function showLostMode(active) {
  const banner = document.querySelector("#lost-banner");
  banner.classList.toggle("hidden", !active);
  if (active && !wasLostMode) {
    alertSilenced = false;
    playAlert();
  }
  if (!active && wasLostMode) stopAlert().catch(error => setError(message(error)));
  wasLostMode = active;
}

async function startProtection() {
  setError("");
  document.querySelector("#service-status").textContent = "Meminta izin lokasi dan notifikasi…";
  try {
    if (Capacitor.isNativePlatform()) {
      const permission = await LocalNotifications.requestPermissions();
      if (permission.display !== "granted") {
        throw new Error("Izin notifikasi diperlukan agar layanan lokasi latar belakang tampil dengan jelas.");
      }
      if (watcherId) {
        await BackgroundGeolocation.removeWatcher({ id: watcherId });
        watcherId = undefined;
      }
      watcherId = await BackgroundGeolocation.addWatcher({
        backgroundTitle: "Perlindungan Perangkat Aktif",
        backgroundMessage: "Lokasi dibagikan ke admin yang Anda setujui. Ketuk notifikasi untuk mengelola.",
        requestPermissions: true,
        stale: false,
        distanceFilter: 25
      }, (location, error) => {
        if (error) {
          setError(error.message || "Pembaruan lokasi dihentikan oleh izin/perangkat.");
          document.querySelector("#service-status").textContent = "Lokasi tidak aktif — periksa izin Android";
          document.querySelector("#permission-settings").classList.remove("hidden");
          return;
        }
        if (location) {
          document.querySelector("#permission-settings").classList.add("hidden");
          sendLocation(location).catch(failure => setError(message(failure)));
        }
      });
      document.querySelector("#service-status").textContent = "Aktif — notifikasi foreground terlihat";
    } else {
      if (!navigator.geolocation) throw new Error("Perangkat ini tidak menyediakan GPS.");
      if (browserWatchId != null) navigator.geolocation.clearWatch(browserWatchId);
      browserWatchId = navigator.geolocation.watchPosition(
        position => sendLocation(position).catch(error => setError(message(error))),
        error => setError(error.message),
        { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 }
      );
      document.querySelector("#service-status").textContent = "Aktif di foreground browser";
    }
    if (heartbeatId != null) clearInterval(heartbeatId);
    heartbeatId = setInterval(() => {
      if (lastPosition) sendLocation(lastPosition).catch(error => setError(message(error)));
    }, 30000);
    await setPreference(preferenceKey("tracking_enabled"), "true");
    document.querySelector("#resume-protection").classList.add("hidden");
  } catch (error) {
    document.querySelector("#service-status").textContent = "Perlindungan belum aktif";
    document.querySelector("#resume-protection").classList.remove("hidden");
    if (Capacitor.isNativePlatform()) document.querySelector("#permission-settings").classList.remove("hidden");
    setError(message(error));
  }
}

async function stopProtection() {
  if (watcherId) {
    await BackgroundGeolocation.removeWatcher({ id: watcherId });
    watcherId = undefined;
  }
  if (browserWatchId != null) {
    navigator.geolocation.clearWatch(browserWatchId);
    browserWatchId = undefined;
  }
  if (heartbeatId != null) {
    clearInterval(heartbeatId);
    heartbeatId = undefined;
  }
  await setPreference(preferenceKey("tracking_enabled"), "false");
  document.querySelector("#service-status").textContent = "Perlindungan dimatikan oleh pemilik";
  document.querySelector("#resume-protection").classList.remove("hidden");
}

async function beginAuthenticatedSession(user) {
  currentUser = user;
  const consent = await getPreference(preferenceKey("tracking_consent"));
  if (consent !== "accepted") {
    authView.classList.add("hidden");
    consentView.classList.remove("hidden");
    return;
  }
  await startApp(user);
}

async function startApp(user) {
  currentUser = user;
  const hasPin = await ensureOwnerPin();
  if (!hasPin) {
    await client.auth.signOut();
    currentUser = undefined;
    return;
  }
  device = await registerDevice(user);
  authView.classList.add("hidden");
  consentView.classList.add("hidden");
  deviceView.classList.remove("hidden");
  document.querySelector("#device-name").textContent = device.name;
  document.querySelector("#settings-name").value = device.name;
  document.querySelector("#settings-device-id").textContent = device.id;
  showLostMode(device.lost_mode);
  try {
    await prepareAudio();
  } catch (error) {
    console.warn("Siren asset could not be preloaded", error);
  }
  if (await getPreference(preferenceKey("tracking_enabled")) === "false") {
    document.querySelector("#service-status").textContent = "Perlindungan dimatikan oleh pemilik";
    document.querySelector("#resume-protection").classList.remove("hidden");
  } else {
    await startProtection();
  }
  if (channel) await client.removeChannel(channel);
  channel = client.channel(`device-${device.id}`)
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "devices", filter: `id=eq.${device.id}` }, payload => {
      device = payload.new;
      document.querySelector("#device-name").textContent = device.name;
      document.querySelector("#settings-name").value = device.name;
      showLostMode(device.lost_mode);
    })
    .subscribe();
  setError("");
}

async function ownerSettings() {
  if (!(await verifyOwnerPin())) return false;
  document.querySelector("#lost-banner").classList.add("hidden");
  document.querySelector("#settings-view").classList.remove("hidden");
  document.querySelector("#settings-name").value = device.name;
  return true;
}

function openLostReport() {
  lostReportRequested = true;
  document.querySelector("#lost-banner").classList.add("hidden");
  document.querySelector("#report-notice").classList.remove("hidden");
  document.querySelector("#report-cancel").classList.remove("hidden");
  document.querySelector("#report-message").value = "Laporan Mode Hilang";
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      position => sendLocation(position).catch(error => setError(message(error))),
      error => setError(`Lokasi laporan belum diperbarui: ${error.message}`),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
    );
  }
  document.querySelector("#report-form").scrollIntoView({ behavior: "smooth", block: "center" });
  document.querySelector("#report-file").click();
}

async function reportSubmit(event) {
  event.preventDefault();
  setError("");
  const form = event.currentTarget;
  const submit = document.querySelector("#report-submit");
  submit.disabled = true;
  try {
    const file = document.querySelector("#report-file").files[0];
    if (lostReportRequested && !file) throw new Error("Pilih foto sebelum mengirim laporan Mode Hilang.");
    let attachmentPath = null;
    if (file) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
        throw new Error("Pilih JPG, PNG, atau WebP berukuran maksimal 5 MB.");
      }
      attachmentPath = `${currentUser.id}/${device.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error: uploadError } = await client.storage.from("sos-attachments").upload(attachmentPath, file, {
        contentType: file.type,
        upsert: false
      });
      if (uploadError) throw uploadError;
    }
    const { error } = await client.from("intruder_logs").insert({
      device_id: device.id,
      user_id: currentUser.id,
      event_type: "user_report",
      message: document.querySelector("#report-message").value.trim() || null,
      attachment_path: attachmentPath
    });
    if (error) throw error;
    form.reset();
    document.querySelector("#report-notice").classList.add("hidden");
    document.querySelector("#report-cancel").classList.add("hidden");
    lostReportRequested = false;
    if (device.lost_mode) document.querySelector("#lost-banner").classList.remove("hidden");
    setError("Laporan berhasil dikirim ke pemilik.");
  } catch (error) {
    setError(message(error));
  } finally {
    submit.disabled = false;
  }
}

document.querySelector("#auth-form").addEventListener("submit", async event => {
  event.preventDefault();
  setError("");
  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: document.querySelector("#email").value,
      password: document.querySelector("#password").value
    });
    if (error) throw error;
    await beginAuthenticatedSession(data.user);
  } catch (error) { setError(message(error)); }
});

document.querySelector("#signup").addEventListener("click", async () => {
  setError("");
  try {
    const { data, error } = await client.auth.signUp({
      email: document.querySelector("#email").value,
      password: document.querySelector("#password").value
    });
    if (error) throw error;
    if (data.session) await beginAuthenticatedSession(data.user);
    else setError("Akun dibuat. Verifikasi email, lalu masuk kembali untuk memberi persetujuan.");
  } catch (error) { setError(message(error)); }
});

document.querySelector("#consent-enable").addEventListener("click", async () => {
  if (!document.querySelector("#consent-accept").checked) {
    setError("Centang persetujuan terlebih dahulu.");
    return;
  }
  try {
    await setPreference(preferenceKey("tracking_consent"), "accepted");
    await startApp(currentUser);
  } catch (error) { setError(message(error)); }
});

document.querySelector("#consent-cancel").addEventListener("click", async () => {
  await client.auth.signOut();
  currentUser = undefined;
  consentView.classList.add("hidden");
  authView.classList.remove("hidden");
});

document.querySelector("#report-form").addEventListener("submit", reportSubmit);
document.querySelector("#report-cancel").addEventListener("click", () => {
  lostReportRequested = false;
  document.querySelector("#report-form").reset();
  document.querySelector("#report-notice").classList.add("hidden");
  document.querySelector("#report-cancel").classList.add("hidden");
  if (device.lost_mode) document.querySelector("#lost-banner").classList.remove("hidden");
});
document.querySelector("#lost-report").addEventListener("click", openLostReport);
document.querySelector("#lost-settings").addEventListener("click", async () => {
  try { await ownerSettings(); } catch (error) { setError(message(error)); }
});
document.querySelector("#silence-alert").addEventListener("click", async () => {
  alertSilenced = true;
  try { await stopAlert(); } catch (error) { setError(message(error)); }
});
document.querySelector("#acknowledge").addEventListener("click", async () => {
  try {
    const { error } = await client.from("intruder_logs").insert({
      device_id: device.id,
      user_id: currentUser.id,
      event_type: "lost_mode_acknowledged",
      message: "Pengguna melihat peringatan Mode Hilang."
    });
    if (error) throw error;
    setError("Peringatan tercatat. Halaman Mode Hilang tetap aktif.");
  } catch (error) { setError(message(error)); }
});
document.querySelector("#settings-open").addEventListener("click", async () => {
  try { await ownerSettings(); } catch (error) { setError(message(error)); }
});
document.querySelector("#settings-close").addEventListener("click", () => {
  document.querySelector("#settings-view").classList.add("hidden");
  if (device.lost_mode) document.querySelector("#lost-banner").classList.remove("hidden");
});
document.querySelector("#rename-device").addEventListener("click", async () => {
  try {
    if (!(await verifyOwnerPin())) return;
    const name = document.querySelector("#settings-name").value.trim();
    if (!name || name.length > 80) throw new Error("Nama perangkat harus 1–80 karakter.");
    await updateDevice({ name });
    setError("Nama perangkat diperbarui.");
  } catch (error) { setError(message(error)); }
});
document.querySelector("#stop-protection").addEventListener("click", async () => {
  try {
    if (!(await verifyOwnerPin())) return;
    if (!confirm("Matikan berbagi lokasi? Admin tidak akan menerima pembaruan baru.")) return;
    await stopProtection();
    setError("Perlindungan dimatikan. Anda dapat mengaktifkannya kembali kapan saja.");
  } catch (error) { setError(message(error)); }
});
document.querySelector("#resume-protection").addEventListener("click", startProtection);
document.querySelector("#permission-settings").addEventListener("click", () => {
  BackgroundGeolocation.openSettings().catch(error => setError(message(error)));
});
document.querySelector("#signout").addEventListener("click", async () => {
  try {
    if (!(await verifyOwnerPin())) return;
    await stopProtection();
    await stopAlert();
    if (channel) await client.removeChannel(channel);
    await client.auth.signOut();
    device = undefined;
    currentUser = undefined;
    deviceView.classList.add("hidden");
    authView.classList.remove("hidden");
    document.querySelector("#settings-view").classList.add("hidden");
  } catch (error) { setError(message(error)); }
});
document.querySelector("#pin-form").addEventListener("submit", async event => {
  event.preventDefault();
  const isSetup = pinDialogMode === "setup";
  const pin = document.querySelector("#pin-entry").value;
  const errorLabel = document.querySelector("#pin-error");
  if (!/^\d{6,10}$/.test(pin)) {
    errorLabel.textContent = "PIN harus terdiri dari 6–10 angka.";
    return;
  }
  if (isSetup && pin !== document.querySelector("#pin-confirm").value) {
    errorLabel.textContent = "PIN tidak cocok.";
    return;
  }
  if (!isSetup) {
    const storedHash = await getPreference(preferenceKey("pin_hash"));
    const storedSalt = await getPreference(preferenceKey("pin_salt"));
    if (!storedHash || !storedSalt) {
      errorLabel.textContent = "PIN belum dikonfigurasi. Keluar dan masuk kembali.";
      return;
    }
    const hash = await derivePinHash(pin, Uint8Array.from(atob(storedSalt), char => char.charCodeAt(0)));
    if (hash !== storedHash) {
      pinAttempts += 1;
      errorLabel.textContent = pinAttempts >= 5
        ? "Terlalu banyak percobaan. Tunggu 30 detik sebelum mencoba lagi."
        : "PIN salah.";
      if (pinAttempts >= 5) {
        document.querySelector("#pin-submit").disabled = true;
        await new Promise(resolve => setTimeout(resolve, 30000));
        pinAttempts = 0;
        document.querySelector("#pin-submit").disabled = false;
        errorLabel.textContent = "";
      }
      return;
    }
    pinAttempts = 0;
  }
  document.querySelector("#pin-dialog").close();
  const resolve = pinDialogResolver;
  pinDialogResolver = undefined;
  if (resolve) resolve(isSetup ? pin : true);
});
document.querySelector("#pin-cancel").addEventListener("click", () => {
  document.querySelector("#pin-dialog").close();
  const resolve = pinDialogResolver;
  pinDialogResolver = undefined;
  if (resolve) resolve(isSetup ? null : false);
});
document.querySelector("#pin-dialog").addEventListener("cancel", event => {
  event.preventDefault();
  document.querySelector("#pin-cancel").click();
});

if (!client) {
  document.querySelector("#auth-form").classList.add("hidden");
  setError("Isi URL dan anon key Supabase di www/config.js sebelum build.");
} else {
  client.auth.getSession().then(async ({ data, error }) => {
    if (error) setError(message(error));
    else if (data.session) {
      try { await beginAuthenticatedSession(data.session.user); } catch (failure) { setError(message(failure)); }
    }
  });
}
