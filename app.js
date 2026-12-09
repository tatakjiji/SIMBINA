/**
 * SIMWAS Sekolah - Frontend Controller
 * Standar ZettBOT:
 * - Zero dummy data di frontend (100% dinamis dari backend Google Apps Script)
 * - Client-Side In-Memory Cache + Invalidasi Otomatis + Optimistic UI
 * - Safe Dynamic Event Binding (data-action + data-id)
 * - Anti-Nested Template Literals & Anti-Button Deadlock
 */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    GAS_URL: 'simwas_gas_url',
    TOKEN: 'simwas_session_token',
    USER: 'simwas_session_user'
  };

  // Konfigurasi default jika URL ingin ditanam langsung saat deploy Vercel/GitHub Pages:
  const DEFAULT_GAS_URL = '';

  const state = {
    gasUrl: localStorage.getItem(STORAGE_KEYS.GAS_URL) || DEFAULT_GAS_URL,
    token: localStorage.getItem(STORAGE_KEYS.TOKEN) || '',
    user: safeJsonParse(localStorage.getItem(STORAGE_KEYS.USER), null),
    currentPage: 'dashboard',
    cache: {},
    sekolahOptions: [],
    filters: {
      sekolah: { search: '', status: '', jenjang: '', page: 1, limit: 10 },
      jadwal: { search: '', status: '', sekolahId: '', page: 1, limit: 10 },
      supervisi: { search: '', jenis: '', sekolahId: '', page: 1, limit: 10 },
      dokumen: { search: '', kategori: '', statusReview: '', sekolahId: '', page: 1, limit: 9 },
      perencanaan: { search: '', periodeTahun: String(new Date().getFullYear()), statusKelengkapan: '', jenjang: '', page: 1, limit: 10 },
      tindaklanjut: { search: '', status: '', sekolahId: '', page: 1, limit: 10 }
    },
    lastItemsMap: {}
  };

  const ICONS = {
    dashboard: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
    sekolah: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>',
    jadwal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    supervisi: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    dokumen: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
    perencanaan: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 15l2 2 4-4"/></svg>',
    tindaklanjut: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    beritaacara: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    pengaturan: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1.03 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    more: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    logout: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>'
  };

  // ==========================================================================
  // INITIALIZATION & EVENT WIRING
  // ==========================================================================
  document.addEventListener('DOMContentLoaded', initApp);

  function initApp() {
    bindStaticListeners();
    checkBackendConnection();

    if (state.token && state.user) {
      enterAuthenticatedApp();
    } else {
      showAuthView();
    }
  }

  function bindStaticListeners() {
    // Auth Tabs
    var authTabs = document.querySelectorAll('.auth-tab');
    for (var i = 0; i < authTabs.length; i++) {
      authTabs[i].addEventListener('click', function () {
        var target = this.getAttribute('data-auth-tab');
        switchAuthTab(target);
      });
    }

    // Forms
    document.getElementById('form-login').addEventListener('submit', handleLoginSubmit);
    document.getElementById('form-register').addEventListener('submit', handleRegisterSubmit);

    // Config & Refresh
    document.getElementById('btn-open-config').addEventListener('click', openBackendConfigModal);
    document.getElementById('btn-refresh-data').addEventListener('click', handleManualRefresh);

    // Logout buttons
    var logoutBtns = document.querySelectorAll('.btn-logout-trigger');
    for (var j = 0; j < logoutBtns.length; j++) {
      logoutBtns[j].addEventListener('click', handleLogout);
    }

    // Modal & Drawer Close
    document.getElementById('btn-close-modal').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', function (e) {
      if (e.target === this) closeModal();
    });
    document.getElementById('btn-close-drawer').addEventListener('click', closeMobileDrawer);
    document.getElementById('mobile-drawer-backdrop').addEventListener('click', function (e) {
      if (e.target === this) closeMobileDrawer();
    });

    // Safe Event Delegation untuk konten dinamis & modal
    document.getElementById('main-content').addEventListener('click', handleDelegatedClick);
    document.getElementById('modal-body').addEventListener('click', handleDelegatedClick);
  }

  // ==========================================================================
  // API CLIENT (Safe Preview Mode + CORS-safe Google Apps Script Fetch)
  // ==========================================================================
  function isGasIframeEnvironment() {
    return (typeof google !== 'undefined' && google.script && google.script.run);
  }

  function apiCall(action, data) {
    if (isGasIframeEnvironment()) {
      return new Promise(function (resolve, reject) {
        google.script.run
          .withSuccessHandler(function (res) {
            resolve(res);
          })
          .withFailureHandler(function (err) {
            reject(new Error(err && err.message ? err.message : 'Gagal menghubungi server Apps Script.'));
          })
          .handleClientCall(action, state.token, data || {});
      });
    }

    if (!state.gasUrl) {
      return Promise.reject(new Error('URL Backend Google Apps Script belum diatur. Klik tombol "Atur URL Backend".'));
    }

    return fetch(state.gasUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        action: action,
        token: state.token,
        data: data || {}
      })
    })
      .then(function (resp) {
        if (!resp.ok) {
          throw new Error('Server mengembalikan status HTTP ' + resp.status);
        }
        return resp.json();
      })
      .then(function (json) {
        if (json && json.code === 'UNAUTHORIZED') {
          clearSession();
          showAuthView();
          showToast(json.error || 'Sesi berakhir. Silakan login kembali.', 'error');
        }
        return json;
      });
  }

  function checkBackendConnection() {
    var dot = document.getElementById('backend-status-dot');
    var label = document.getElementById('backend-status-label');
    if (!dot || !label) return;

    if (isGasIframeEnvironment()) {
      dot.className = 'status-dot online';
      label.textContent = 'Terhubung langsung ke Google Apps Script';
      return;
    }

    if (!state.gasUrl) {
      dot.className = 'status-dot offline';
      label.textContent = 'Belum terhubung ke Google Apps Script. Atur URL Web App terlebih dahulu.';
      return;
    }

    dot.className = 'status-dot';
    label.textContent = 'Menguji koneksi ke Google Apps Script...';

    apiCall('ping', {})
      .then(function (res) {
        if (res && res.ok) {
          dot.className = 'status-dot online';
          label.textContent = 'Terhubung ke Backend Google Sheets & Drive';
        } else {
          dot.className = 'status-dot offline';
          label.textContent = 'Backend merespons tetapi tidak valid.';
        }
      })
      .catch(function () {
        dot.className = 'status-dot offline';
        label.textContent = 'Gagal terhubung ke URL Backend. Periksa URL deploy Apps Script.';
      });
  }

  function openBackendConfigModal() {
    var html = '<form id="form-gas-config">' +
      '<p style="margin-top:0;font-size:0.86rem;color:var(--text-secondary);">' +
      'Tempelkan <strong>URL Web App (/exec)</strong> hasil deploy <code>code.gs</code> dari Google Apps Script Anda.' +
      '</p>' +
      '<div class="form-group">' +
      '<label for="input-gas-url">URL Web App Google Apps Script</label>' +
      '<input type="url" id="input-gas-url" required placeholder="https://script.google.com/macros/s/.../exec" value="' + escapeHtml(state.gasUrl) + '" />' +
      '</div>' +
      '<div class="action-row" style="justify-content:flex-end;">' +
      '<button type="button" class="btn btn-ghost" data-action="close-modal">Batal</button>' +
      '<button type="submit" id="btn-save-gas-url" class="btn btn-primary">Simpan &amp; Uji Koneksi</button>' +
      '</div>' +
      '</form>';

    openModal('Pengaturan Koneksi Backend', html);
    document.getElementById('form-gas-config').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-save-gas-url');
      var url = document.getElementById('input-gas-url').value.trim();
      setButtonLoading(btn, true, 'Menguji...');
      state.gasUrl = url;
      localStorage.setItem(STORAGE_KEYS.GAS_URL, url);

      apiCall('ping', {})
        .then(function (res) {
          if (res && res.ok) {
            showToast('Koneksi ke Google Apps Script berhasil!', 'success');
            checkBackendConnection();
            closeModal();
          } else {
            showToast('URL merespons tetapi format API tidak cocok.', 'error');
          }
        })
        .catch(function (err) {
          showToast(err.message || 'Gagal terhubung ke URL tersebut.', 'error');
          checkBackendConnection();
        })
        .finally(function () {
          setButtonLoading(btn, false, 'Simpan & Uji Koneksi');
        });
    });
  }

  // ==========================================================================
  // AUTH FLOW
  // ==========================================================================
  function switchAuthTab(tabName) {
    var tabs = document.querySelectorAll('.auth-tab');
    for (var i = 0; i < tabs.length; i++) {
      var active = tabs[i].getAttribute('data-auth-tab') === tabName;
      tabs[i].classList.toggle('active', active);
      tabs[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
    document.getElementById('form-login').classList.toggle('hidden', tabName !== 'login');
    document.getElementById('form-register').classList.toggle('hidden', tabName !== 'register');
  }

  function handleLoginSubmit(e) {
    e.preventDefault();
    var btn = document.getElementById('btn-login-submit');
    var username = document.getElementById('login-username').value.trim();
    var password = document.getElementById('login-password').value;

    if (!username || !password) {
      showToast('Isi email/username dan password terlebih dahulu.', 'error');
      return;
    }

    setButtonLoading(btn, true, 'Memverifikasi...');
    apiCall('login', { username: username, password: password })
      .then(function (res) {
        if (!res.ok) {
          showToast(res.error || 'Login gagal.', 'error');
          return;
        }
        state.token = res.data.token;
        state.user = res.data.user;
        localStorage.setItem(STORAGE_KEYS.TOKEN, state.token);
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(state.user));
        state.cache = {};
        showToast('Selamat datang, ' + state.user.namaLengkap + '!', 'success');
        enterAuthenticatedApp();
      })
      .catch(function (err) {
        showToast(err.message, 'error');
      })
      .finally(function () {
        setButtonLoading(btn, false, 'Masuk ke Portal');
      });
  }

  function handleRegisterSubmit(e) {
    e.preventDefault();
    var btn = document.getElementById('btn-register-submit');
    var payload = {
      npsn: document.getElementById('reg-npsn').value.trim(),
      jenjang: document.getElementById('reg-jenjang').value,
      namaSekolah: document.getElementById('reg-nama-sekolah').value.trim(),
      kepalaSekolah: document.getElementById('reg-kepsek').value.trim(),
      noHp: document.getElementById('reg-hp').value.trim(),
      kecamatan: document.getElementById('reg-kecamatan').value.trim(),
      alamat: document.getElementById('reg-alamat').value.trim(),
      jumlahGuru: Number(document.getElementById('reg-guru').value || 0),
      jumlahSiswa: Number(document.getElementById('reg-siswa').value || 0),
      username: document.getElementById('reg-username').value.trim(),
      password: document.getElementById('reg-password').value
    };

    if (!payload.npsn || !payload.jenjang || !payload.namaSekolah || !payload.kepalaSekolah || !payload.username || payload.password.length < 6) {
      showToast('Lengkapi seluruh kolom bertanda (*) dan password minimal 6 karakter.', 'error');
      return;
    }

    setButtonLoading(btn, true, 'Mengirim...');
    apiCall('registerSekolah', payload)
      .then(function (res) {
        if (!res.ok) {
          showToast(res.error || 'Pendaftaran gagal.', 'error');
          return;
        }
        showToast(res.message, 'success');
        document.getElementById('form-register').reset();
        switchAuthTab('login');
      })
      .catch(function (err) {
        showToast(err.message, 'error');
      })
      .finally(function () {
        setButtonLoading(btn, false, 'Kirim Pendaftaran Sekolah');
      });
  }

  function handleLogout() {
    apiCall('logout', {}).catch(function () {});
    clearSession();
    closeMobileDrawer();
    showAuthView();
    showToast('Anda telah keluar dari aplikasi.', 'success');
  }

  function clearSession() {
    state.token = '';
    state.user = null;
    state.cache = {};
    state.sekolahOptions = [];
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
  }

  function showAuthView() {
    document.getElementById('auth-view').classList.remove('hidden');
    document.getElementById('app-shell').classList.add('hidden');
    checkBackendConnection();
  }

  function enterAuthenticatedApp() {
    document.getElementById('auth-view').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');

    var roleText = state.user.role === 'Pengawas'
      ? 'Pengawas Sekolah'
      : ('Sekolah • ' + (state.user.namaSekolah || 'Binaan'));

    document.getElementById('sidebar-role-label').textContent = state.user.role === 'Pengawas' ? 'Panel Pengawas' : 'Portal Sekolah';
    document.getElementById('topbar-user-name').textContent = state.user.namaLengkap;
    document.getElementById('topbar-user-role').textContent = roleText;
    document.getElementById('user-avatar-initials').textContent = (state.user.namaLengkap || 'U').charAt(0).toUpperCase();

    loadSekolahOptions();
    renderNavigation();
    navigateTo('dashboard');
  }

  function loadSekolahOptions() {
    apiCall('getSekolahOptions', {})
      .then(function (res) {
        if (res && res.ok) {
          state.sekolahOptions = res.data || [];
        }
      })
      .catch(function () {});
  }

  // ==========================================================================
  // NAVIGATION (Desktop Sidebar + Mobile Bottom Nav + Overflow Drawer)
  // ==========================================================================
  function getMenuItemsForRole() {
    if (state.user && state.user.role === 'Pengawas') {
      return [
        { id: 'dashboard', label: 'Dashboard', shortLabel: 'Beranda', icon: 'dashboard', subtitle: 'Ringkasan aktivitas kepengawasan' },
        { id: 'sekolah', label: 'Sekolah Binaan', shortLabel: 'Sekolah', icon: 'sekolah', subtitle: 'Verifikasi akun & data sekolah binaan' },
        { id: 'jadwal', label: 'Jadwal Kunjungan', shortLabel: 'Jadwal', icon: 'jadwal', subtitle: 'Agenda dan kesiapan kunjungan sekolah' },
        { id: 'dokumen', label: 'Dokumen & Foto', shortLabel: 'Dokumen', icon: 'dokumen', subtitle: 'Galeri bukti kunjungan di Google Drive' },
        { id: 'perencanaan', label: 'Rapor, RKT & KOSP', shortLabel: 'RKT/KOSP', icon: 'perencanaan', subtitle: 'Upload XLS/DOC/PDF & perbandingan sudah/belum' },
        { id: 'supervisi', label: 'Supervisi & PKKS', shortLabel: 'Supervisi', icon: 'supervisi', subtitle: 'Instrumen penilaian & skor otomatis' },
        { id: 'tindaklanjut', label: 'Tindak Lanjut', shortLabel: 'Pembinaan', icon: 'tindaklanjut', subtitle: 'Rekomendasi dan progres perbaikan' },
        { id: 'beritaacara', label: 'Berita Acara PDF', shortLabel: 'Laporan', icon: 'beritaacara', subtitle: 'Cetak Berita Acara kunjungan & supervisi' },
        { id: 'pengaturan', label: 'Pengaturan', shortLabel: 'Pengaturan', icon: 'pengaturan', subtitle: 'Profil pengawas, instansi & koneksi' }
      ];
    }
    return [
      { id: 'dashboard', label: 'Dashboard', shortLabel: 'Beranda', icon: 'dashboard', subtitle: 'Ringkasan portal sekolah binaan' },
      { id: 'jadwal', label: 'Jadwal Pengawas', shortLabel: 'Jadwal', icon: 'jadwal', subtitle: 'Agenda kunjungan & konfirmasi kesiapan' },
      { id: 'dokumen', label: 'Upload Dokumen', shortLabel: 'Upload', icon: 'dokumen', subtitle: 'Unggah bukti foto & administrasi ke Drive' },
      { id: 'perencanaan', label: 'Rapor, RKT & KOSP', shortLabel: 'RKT/KOSP', icon: 'perencanaan', subtitle: 'Upload XLS/DOC/PDF & cek kelengkapan sekolah' },
      { id: 'tindaklanjut', label: 'Tindak Lanjut', shortLabel: 'Pembinaan', icon: 'tindaklanjut', subtitle: 'Catatan pembinaan & respon perbaikan' },
      { id: 'supervisi', label: 'Hasil Supervisi', shortLabel: 'Supervisi', icon: 'supervisi', subtitle: 'Riwayat nilai & predikat supervisi sekolah' },
      { id: 'beritaacara', label: 'Berita Acara PDF', shortLabel: 'Laporan', icon: 'beritaacara', subtitle: 'Cetak Berita Acara kunjungan sekolah' },
      { id: 'pengaturan', label: 'Profil & Akun', shortLabel: 'Profil', icon: 'pengaturan', subtitle: 'Data profil sekolah & ubah password' }
    ];
  }

  function renderNavigation() {
    var menus = getMenuItemsForRole();
    var sidebarEl = document.getElementById('sidebar-nav');
    var pendingCount = (state.cache.dashboard && state.cache.dashboard.metrics && state.cache.dashboard.metrics.sekolahPending) || 0;

    var sidebarHtml = '';
    for (var i = 0; i < menus.length; i++) {
      var m = menus[i];
      var activeClass = (state.currentPage === m.id) ? ' active' : '';
      var badgeHtml = (m.id === 'sekolah' && pendingCount > 0)
        ? ('<span class="nav-badge">' + pendingCount + '</span>')
        : '';
      sidebarHtml += '<button type="button" class="nav-item' + activeClass + '" data-nav="' + m.id + '">' +
        '<span class="nav-item-left">' + ICONS[m.icon] + '<span>' + m.label + '</span></span>' +
        badgeHtml +
        '</button>';
    }
    sidebarEl.innerHTML = sidebarHtml;

    // Mobile Bottom Nav: 4 utama + 1 "Lainnya" di kanan
    var primaryMenus = menus.slice(0, 4);
    var overflowMenus = menus.slice(4);
    var bottomHtml = '';
    for (var j = 0; j < primaryMenus.length; j++) {
      var pm = primaryMenus[j];
      var mActive = (state.currentPage === pm.id) ? ' active' : '';
      bottomHtml += '<button type="button" class="mobile-nav-btn' + mActive + '" data-nav="' + pm.id + '">' +
        ICONS[pm.icon] + '<span>' + pm.shortLabel + '</span></button>';
    }
    var isOverflowActive = overflowMenus.some(function (om) { return om.id === state.currentPage; });
    bottomHtml += '<button type="button" class="mobile-nav-btn' + (isOverflowActive ? ' active' : '') + '" id="btn-open-drawer">' +
      ICONS.more + '<span>Lainnya</span></button>';

    var bottomNavEl = document.getElementById('mobile-bottom-nav');
    bottomNavEl.innerHTML = bottomHtml;

    // Drawer items
    var drawerHtml = '';
    for (var k = 0; k < overflowMenus.length; k++) {
      var om = overflowMenus[k];
      drawerHtml += '<button type="button" class="drawer-item-btn" data-nav="' + om.id + '">' +
        ICONS[om.icon] + '<span>' + om.label + '</span></button>';
    }
    drawerHtml += '<button type="button" class="drawer-item-btn" id="drawer-logout-btn" style="color:var(--rose-600);">' +
      ICONS.logout + '<span>Keluar Akun</span></button>';
    document.getElementById('mobile-drawer-items').innerHTML = drawerHtml;

    // Wire clicks
    var navBtns = document.querySelectorAll('[data-nav]');
    for (var n = 0; n < navBtns.length; n++) {
      navBtns[n].addEventListener('click', function () {
        var page = this.getAttribute('data-nav');
        closeMobileDrawer();
        navigateTo(page);
      });
    }
    var openDrawerBtn = document.getElementById('btn-open-drawer');
    if (openDrawerBtn) {
      openDrawerBtn.addEventListener('click', function () {
        document.getElementById('mobile-drawer-backdrop').classList.remove('hidden');
      });
    }
    var drawerLogout = document.getElementById('drawer-logout-btn');
    if (drawerLogout) {
      drawerLogout.addEventListener('click', handleLogout);
    }
  }

  function closeMobileDrawer() {
    document.getElementById('mobile-drawer-backdrop').classList.add('hidden');
  }

  function navigateTo(pageId, forceRefresh) {
    state.currentPage = pageId;
    var menus = getMenuItemsForRole();
    var meta = menus.find(function (m) { return m.id === pageId; }) || menus[0];
    document.getElementById('page-title').textContent = meta.label;
    document.getElementById('page-subtitle').textContent = meta.subtitle;
    renderNavigation();

    switch (pageId) {
      case 'dashboard':
        renderDashboardPage(forceRefresh);
        break;
      case 'sekolah':
        renderSekolahPage(forceRefresh);
        break;
      case 'jadwal':
        renderJadwalPage(forceRefresh);
        break;
      case 'supervisi':
        renderSupervisiPage(forceRefresh);
        break;
      case 'dokumen':
        renderDokumenPage(forceRefresh);
        break;
      case 'perencanaan':
        renderPerencanaanPage(forceRefresh);
        break;
      case 'tindaklanjut':
        renderTindakLanjutPage(forceRefresh);
        break;
      case 'beritaacara':
        renderBeritaAcaraPage();
        break;
      case 'pengaturan':
        renderPengaturanPage(forceRefresh);
        break;
    }
  }

  function handleManualRefresh() {
    var btn = document.getElementById('btn-refresh-data');
    invalidateCachePrefixes(['dashboard', state.currentPage]);
    loadSekolahOptions();
    setButtonLoading(btn, true, 'Menyegarkan...');
    Promise.resolve(navigateTo(state.currentPage, true)).finally(function () {
      setTimeout(function () {
        setButtonLoading(btn, false, 'Refresh Data');
      }, 350);
    });
  }

  function invalidateCachePrefixes(prefixes) {
    var keys = Object.keys(state.cache);
    for (var i = 0; i < keys.length; i++) {
      for (var p = 0; p < prefixes.length; p++) {
        if (keys[i].indexOf(prefixes[p]) === 0) {
          delete state.cache[keys[i]];
        }
      }
    }
  }

  // ==========================================================================
  // PAGE 1: DASHBOARD (2-3 Columns Compact Grid, Instant Cache)
  // ==========================================================================
  function renderDashboardPage(forceRefresh) {
    var container = document.getElementById('main-content');
    if (!forceRefresh && state.cache.dashboard) {
      drawDashboardHtml(container, state.cache.dashboard);
      return;
    }

    container.innerHTML = renderLoadingBox('Memuat ringkasan dashboard...');
    apiCall('getDashboard', {})
      .then(function (res) {
        if (!res.ok) {
          container.innerHTML = renderErrorBox(res.error);
          return;
        }
        state.cache.dashboard = res.data;
        renderNavigation(); // Update badge pending count
        drawDashboardHtml(container, res.data);
      })
      .catch(function (err) {
        container.innerHTML = renderErrorBox(err.message);
      });
  }

  function drawDashboardHtml(container, data) {
    var m = data.metrics || {};
    var isPengawas = state.user.role === 'Pengawas';

    var cards = [];
    if (isPengawas) {
      cards.push(buildMetricCard('Sekolah Binaan Aktif', m.sekolahAktif || 0, 'Terverifikasi di sistem', 'sky', 'sekolah', 'sekolah'));
      cards.push(buildMetricCard('Menunggu Verifikasi', m.sekolahPending || 0, 'Perlu persetujuan Pengawas', (m.sekolahPending > 0 ? 'amber' : 'emerald'), 'sekolah', 'sekolah'));
      cards.push(buildMetricCard('Jadwal Kunjungan', m.jadwalAktif || 0, 'Agenda terjadwal/berjalan', 'sky', 'jadwal', 'jadwal'));
      cards.push(buildMetricCard('Supervisi Selesai', m.totalSupervisi || 0, 'Rata-rata skor: ' + (m.rataSkor || 0), 'emerald', 'supervisi', 'supervisi'));
      cards.push(buildMetricCard('Dokumen Menunggu Review', m.dokumenMenunggu || 0, 'Bukti foto & file sekolah', (m.dokumenMenunggu > 0 ? 'amber' : 'sky'), 'dokumen', 'dokumen'));
      cards.push(buildMetricCard('Tindak Lanjut Terbuka', m.tindakTerbuka || 0, 'Belum tuntas ditangani', (m.tindakTerbuka > 0 ? 'rose' : 'emerald'), 'tindaklanjut', 'tindaklanjut'));
    } else {
      cards.push(buildMetricCard('Jadwal Kunjungan', m.jadwalAktif || 0, 'Agenda pengawas ke sekolah', 'sky', 'jadwal', 'jadwal'));
      cards.push(buildMetricCard('Dokumen Terunggah', m.totalDokumen || 0, 'Tersimpan di Google Drive', 'emerald', 'dokumen', 'dokumen'));
      cards.push(buildMetricCard('Hasil Supervisi', m.totalSupervisi || 0, 'Rata-rata skor: ' + (m.rataSkor || 0), 'sky', 'supervisi', 'supervisi'));
      cards.push(buildMetricCard('Tindak Lanjut Aktif', m.tindakTerbuka || 0, 'Perlu respon & bukti perbaikan', (m.tindakTerbuka > 0 ? 'amber' : 'emerald'), 'tindaklanjut', 'tindaklanjut'));
    }

    var jadwalRowsHtml = '';
    if (data.upcomingJadwal && data.upcomingJadwal.length > 0) {
      for (var i = 0; i < data.upcomingJadwal.length; i++) {
        var j = data.upcomingJadwal[i];
        jadwalRowsHtml += '<tr>' +
          '<td><span class="cell-code">' + escapeHtml(j.id) + '</span><span class="cell-sub">' + escapeHtml(j.tanggalKunjungan + ' • ' + j.waktu) + '</span></td>' +
          '<td><strong>' + escapeHtml(j.namaSekolah) + '</strong><span class="cell-sub">' + escapeHtml(j.jenisKunjungan) + '</span></td>' +
          '<td>' + renderStatusBadge(j.status) + '</td>' +
          '</tr>';
      }
    } else {
      jadwalRowsHtml = '<tr><td colspan="3" class="empty-state">Belum ada jadwal kunjungan terdekat.</td></tr>';
    }

    var tindakRowsHtml = '';
    if (data.recentTindak && data.recentTindak.length > 0) {
      for (var t = 0; t < data.recentTindak.length; t++) {
        var tl = data.recentTindak[t];
        tindakRowsHtml += '<tr>' +
          '<td><strong>' + escapeHtml(tl.namaSekolah) + '</strong><span class="cell-sub">' + escapeHtml(tl.uraianRekomendasi) + '</span></td>' +
          '<td>' + renderStatusBadge(tl.status) + '<span class="cell-sub">Target: ' + escapeHtml(tl.targetTanggal || '-') + '</span></td>' +
          '</tr>';
      }
    } else {
      tindakRowsHtml = '<tr><td colspan="2" class="empty-state">Seluruh rekomendasi tindak lanjut sudah tuntas.</td></tr>';
    }

    container.innerHTML =
      '<div class="metrics-grid">' + cards.join('') + '</div>' +
      '<div class="section-grid-2">' +
        '<div class="card">' +
          '<div class="card-header"><h3 class="card-title">Agenda Kunjungan Terdekat</h3>' +
          '<button type="button" class="btn btn-xs btn-outline" data-action="go-page" data-id="jadwal">Lihat Semua</button></div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Kode &amp; Waktu</th><th>Sekolah &amp; Jenis</th><th>Status</th></tr></thead><tbody>' +
          jadwalRowsHtml +
          '</tbody></table></div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-header"><h3 class="card-title">Tindak Lanjut Pembinaan Aktif</h3>' +
          '<button type="button" class="btn btn-xs btn-outline" data-action="go-page" data-id="tindaklanjut">Kelola</button></div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Sekolah &amp; Catatan</th><th>Status</th></tr></thead><tbody>' +
          tindakRowsHtml +
          '</tbody></table></div>' +
        '</div>' +
      '</div>';
  }

  function buildMetricCard(label, value, foot, color, iconKey, targetPage) {
    return '<div class="metric-card" data-action="go-page" data-id="' + targetPage + '">' +
      '<div class="metric-top">' +
        '<span class="metric-label">' + escapeHtml(label) + '</span>' +
        '<div class="metric-icon ' + color + '">' + ICONS[iconKey] + '</div>' +
      '</div>' +
      '<div class="metric-value">' + escapeHtml(String(value)) + '</div>' +
      '<div class="metric-foot">' + escapeHtml(foot) + '</div>' +
      '</div>';
  }

  // ==========================================================================
  // PAGE 2: SEKOLAH BINAAN & VERIFIKASI AKUN (Khusus Pengawas)
  // ==========================================================================
  function renderSekolahPage(forceRefresh) {
    var f = state.filters.sekolah;
    var cacheKey = 'sekolah:' + JSON.stringify(f);
    var container = document.getElementById('main-content');

    if (!forceRefresh && state.cache[cacheKey]) {
      drawSekolahPage(container, state.cache[cacheKey]);
      return;
    }

    container.innerHTML = renderLoadingBox('Memuat daftar sekolah binaan...');
    apiCall('getSekolahList', f)
      .then(function (res) {
        if (!res.ok) {
          container.innerHTML = renderErrorBox(res.error);
          return;
        }
        state.cache[cacheKey] = res.data;
        drawSekolahPage(container, res.data);
      })
      .catch(function (err) {
        container.innerHTML = renderErrorBox(err.message);
      });
  }

  function drawSekolahPage(container, pageData) {
    var f = state.filters.sekolah;
    var items = pageData.items || [];
    state.lastItemsMap.sekolah = indexById(items);

    var rowsHtml = '';
    if (items.length === 0) {
      rowsHtml = '<tr><td colspan="5" class="empty-state">Tidak ada data sekolah yang sesuai filter.</td></tr>';
    } else {
      for (var i = 0; i < items.length; i++) {
        var s = items[i];
        var actionButtons = '';
        if (s.statusVerifikasi === 'Pending') {
          actionButtons += '<button type="button" class="btn btn-xs btn-emerald" data-action="approve-sekolah" data-id="' + escapeHtml(s.id) + '">Setujui</button>' +
            '<button type="button" class="btn btn-xs btn-danger" data-action="reject-sekolah" data-id="' + escapeHtml(s.id) + '">Tolak</button>';
        }
        actionButtons += '<button type="button" class="btn btn-xs btn-outline" data-action="edit-sekolah" data-id="' + escapeHtml(s.id) + '">Edit</button>' +
          '<button type="button" class="btn btn-xs btn-ghost" data-action="delete-sekolah" data-id="' + escapeHtml(s.id) + '">Hapus</button>';

        rowsHtml += '<tr>' +
          '<td><span class="cell-code">' + escapeHtml(s.id) + '</span><span class="cell-sub">NPSN: ' + escapeHtml(s.npsn) + '</span></td>' +
          '<td><strong>' + escapeHtml(s.namaSekolah) + '</strong><span class="cell-sub">' + escapeHtml(s.jenjang + ' • ' + (s.kecamatan || '-')) + '</span></td>' +
          '<td>' + escapeHtml(s.kepalaSekolah) + '<span class="cell-sub">' + escapeHtml(s.noHp || '-') + ' • ' + s.jumlahGuru + ' Guru / ' + s.jumlahSiswa + ' Siswa</span></td>' +
          '<td>' + renderStatusBadge(s.statusVerifikasi) + '</td>' +
          '<td><div class="action-row">' + actionButtons + '</div></td>' +
          '</tr>';
      }
    }

    container.innerHTML =
      '<div class="tab-pills">' +
        '<button type="button" class="tab-pill' + (f.status === '' ? ' active' : '') + '" data-action="filter-sekolah-tab" data-id="">Semua Sekolah</button>' +
        '<button type="button" class="tab-pill' + (f.status === 'Pending' ? ' active' : '') + '" data-action="filter-sekolah-tab" data-id="Pending">Menunggu Verifikasi</button>' +
        '<button type="button" class="tab-pill' + (f.status === 'Aktif' ? ' active' : '') + '" data-action="filter-sekolah-tab" data-id="Aktif">Aktif</button>' +
      '</div>' +
      '<div class="toolbar">' +
        '<div class="toolbar-filters">' +
          '<input type="search" id="search-sekolah" placeholder="Cari NPSN, nama sekolah, kepsek..." value="' + escapeHtml(f.search) + '" />' +
          '<select id="filter-sekolah-jenjang">' +
            '<option value="">Semua Jenjang</option>' +
            buildOptions(['SD', 'SMP', 'SMA', 'SMK', 'SLB'], f.jenjang) +
          '</select>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-apply-sekolah-filter">Cari</button>' +
        '</div>' +
        '<button type="button" class="btn btn-primary btn-sm" data-action="add-sekolah">+ Tambah Sekolah</button>' +
      '</div>' +
      '<div class="card">' +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>Kode &amp; NPSN</th><th>Sekolah</th><th>Kepala Sekolah &amp; Info</th><th>Status</th><th>Aksi</th></tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table></div>' +
        renderPaginationBar('sekolah', pageData) +
      '</div>';

    document.getElementById('btn-apply-sekolah-filter').addEventListener('click', applySekolahFilter);
    document.getElementById('search-sekolah').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') applySekolahFilter();
    });
    document.getElementById('filter-sekolah-jenjang').addEventListener('change', applySekolahFilter);
  }

  function applySekolahFilter() {
    state.filters.sekolah.search = document.getElementById('search-sekolah').value.trim();
    state.filters.sekolah.jenjang = document.getElementById('filter-sekolah-jenjang').value;
    state.filters.sekolah.page = 1;
    renderSekolahPage(false);
  }

  function openSekolahModal(existing) {
    var item = existing || {};
    var isNew = !item.id;
    var html = '<form id="form-sekolah">' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label>NPSN *</label><input type="text" id="m-sek-npsn" required value="' + escapeHtml(item.npsn || '') + '" /></div>' +
        '<div class="form-group"><label>Jenjang *</label><select id="m-sek-jenjang" required>' + buildOptions(['SD', 'SMP', 'SMA', 'SMK', 'SLB'], item.jenjang || 'SD') + '</select></div>' +
      '</div>' +
      '<div class="form-group"><label>Nama Sekolah *</label><input type="text" id="m-sek-nama" required value="' + escapeHtml(item.namaSekolah || '') + '" /></div>' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label>Kepala Sekolah *</label><input type="text" id="m-sek-kepsek" required value="' + escapeHtml(item.kepalaSekolah || '') + '" /></div>' +
        '<div class="form-group"><label>No. HP / WhatsApp</label><input type="text" id="m-sek-hp" value="' + escapeHtml(item.noHp || '') + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label>Kecamatan</label><input type="text" id="m-sek-kec" value="' + escapeHtml(item.kecamatan || '') + '" /></div>' +
        '<div class="form-group"><label>Alamat</label><input type="text" id="m-sek-alamat" value="' + escapeHtml(item.alamat || '') + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label>Jumlah Guru</label><input type="number" id="m-sek-guru" min="0" value="' + escapeHtml(String(item.jumlahGuru || 0)) + '" /></div>' +
        '<div class="form-group"><label>Jumlah Siswa</label><input type="number" id="m-sek-siswa" min="0" value="' + escapeHtml(String(item.jumlahSiswa || 0)) + '" /></div>' +
      '</div>';

    if (isNew) {
      html += '<div class="role-hint-box" style="margin-top:4px;">' +
        '<span>Opsional: Isi email &amp; password di bawah jika ingin langsung membuatkan akun login sekolah ini.</span></div>' +
        '<div class="form-grid-2">' +
          '<div class="form-group"><label>Email/Username Login</label><input type="text" id="m-sek-user" placeholder="sekolah@simwas.sch.id" /></div>' +
          '<div class="form-group"><label>Password Awal</label><input type="password" id="m-sek-pass" placeholder="Min. 6 karakter" /></div>' +
        '</div>';
    }

    html += '<div class="action-row" style="justify-content:flex-end;">' +
      '<button type="button" class="btn btn-ghost" data-action="close-modal">Batal</button>' +
      '<button type="submit" id="btn-save-sekolah" class="btn btn-primary">Simpan Sekolah</button>' +
      '</div></form>';

    openModal(isNew ? 'Tambah Sekolah Binaan' : 'Edit Sekolah Binaan', html);
    document.getElementById('form-sekolah').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-save-sekolah');
      var payload = {
        id: item.id || '',
        npsn: document.getElementById('m-sek-npsn').value.trim(),
        jenjang: document.getElementById('m-sek-jenjang').value,
        namaSekolah: document.getElementById('m-sek-nama').value.trim(),
        kepalaSekolah: document.getElementById('m-sek-kepsek').value.trim(),
        noHp: document.getElementById('m-sek-hp').value.trim(),
        kecamatan: document.getElementById('m-sek-kec').value.trim(),
        alamat: document.getElementById('m-sek-alamat').value.trim(),
        jumlahGuru: Number(document.getElementById('m-sek-guru').value || 0),
        jumlahSiswa: Number(document.getElementById('m-sek-siswa').value || 0)
      };
      if (isNew) {
        payload.username = document.getElementById('m-sek-user').value.trim();
        payload.password = document.getElementById('m-sek-pass').value;
      }

      setButtonLoading(btn, true, 'Menyimpan...');
      apiCall('saveSekolah', payload)
        .then(function (res) {
          if (!res.ok) {
            showToast(res.error, 'error');
            return;
          }
          showToast(res.message, 'success');
          invalidateCachePrefixes(['sekolah', 'dashboard']);
          loadSekolahOptions();
          closeModal();
          renderSekolahPage(true);
        })
        .catch(function (err) {
          showToast(err.message, 'error');
        })
        .finally(function () {
          setButtonLoading(btn, false, 'Simpan Sekolah');
        });
    });
  }

  // ==========================================================================
  // PAGE 3: JADWAL KUNJUNGAN
  // ==========================================================================
  function renderJadwalPage(forceRefresh) {
    var f = state.filters.jadwal;
    var cacheKey = 'jadwal:' + JSON.stringify(f);
    var container = document.getElementById('main-content');

    if (!forceRefresh && state.cache[cacheKey]) {
      drawJadwalPage(container, state.cache[cacheKey]);
      return;
    }

    container.innerHTML = renderLoadingBox('Memuat jadwal kunjungan...');
    apiCall('getJadwalList', f)
      .then(function (res) {
        if (!res.ok) {
          container.innerHTML = renderErrorBox(res.error);
          return;
        }
        state.cache[cacheKey] = res.data;
        drawJadwalPage(container, res.data);
      })
      .catch(function (err) {
        container.innerHTML = renderErrorBox(err.message);
      });
  }

  function drawJadwalPage(container, pageData) {
    var f = state.filters.jadwal;
    var items = pageData.items || [];
    state.lastItemsMap.jadwal = indexById(items);
    var isPengawas = state.user.role === 'Pengawas';

    var rowsHtml = '';
    if (items.length === 0) {
      rowsHtml = '<tr><td colspan="5" class="empty-state">Belum ada jadwal kunjungan.</td></tr>';
    } else {
      for (var i = 0; i < items.length; i++) {
        var j = items[i];
        var actions = '';
        if (isPengawas) {
          actions = '<button type="button" class="btn btn-xs btn-outline" data-action="edit-jadwal" data-id="' + escapeHtml(j.id) + '">Edit</button>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-action="delete-jadwal" data-id="' + escapeHtml(j.id) + '">Hapus</button>';
        } else {
          actions = '<button type="button" class="btn btn-xs btn-emerald" data-action="kesiapan-jadwal" data-id="' + escapeHtml(j.id) + '">Isi Kesiapan</button>';
        }

        rowsHtml += '<tr>' +
          '<td><span class="cell-code">' + escapeHtml(j.id) + '</span><span class="cell-sub">' + escapeHtml(j.tanggalKunjungan + ' • ' + (j.waktu || '-')) + '</span></td>' +
          '<td><strong>' + escapeHtml(j.namaSekolah) + '</strong><span class="cell-sub">' + escapeHtml(j.jenisKunjungan) + '</span></td>' +
          '<td>' + escapeHtml(j.agenda) + '<span class="cell-sub">Kesiapan Sekolah: ' + escapeHtml(j.catatanSekolah || 'Belum diisi') + '</span></td>' +
          '<td>' + renderStatusBadge(j.status) + '</td>' +
          '<td><div class="action-row">' + actions + '</div></td>' +
          '</tr>';
      }
    }

    var addBtnHtml = isPengawas
      ? '<button type="button" class="btn btn-primary btn-sm" data-action="add-jadwal">+ Buat Jadwal</button>'
      : '';

    container.innerHTML =
      '<div class="toolbar">' +
        '<div class="toolbar-filters">' +
          '<input type="search" id="search-jadwal" placeholder="Cari kode, sekolah, agenda..." value="' + escapeHtml(f.search) + '" />' +
          '<select id="filter-jadwal-status">' +
            '<option value="">Semua Status</option>' +
            buildOptions(['Terjadwal', 'Berlangsung', 'Selesai', 'Dibatalkan'], f.status) +
          '</select>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-apply-jadwal-filter">Filter</button>' +
        '</div>' +
        addBtnHtml +
      '</div>' +
      '<div class="card">' +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>Kode &amp; Tanggal</th><th>Sekolah &amp; Jenis</th><th>Agenda &amp; Kesiapan</th><th>Status</th><th>Aksi</th></tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table></div>' +
        renderPaginationBar('jadwal', pageData) +
      '</div>';

    document.getElementById('btn-apply-jadwal-filter').addEventListener('click', applyJadwalFilter);
    document.getElementById('filter-jadwal-status').addEventListener('change', applyJadwalFilter);
    document.getElementById('search-jadwal').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') applyJadwalFilter();
    });
  }

  function applyJadwalFilter() {
    state.filters.jadwal.search = document.getElementById('search-jadwal').value.trim();
    state.filters.jadwal.status = document.getElementById('filter-jadwal-status').value;
    state.filters.jadwal.page = 1;
    renderJadwalPage(false);
  }

  function openJadwalModal(existing) {
    var item = existing || {};
    var isNew = !item.id;
    var today = new Date().toISOString().slice(0, 10);
    var html = '<form id="form-jadwal">' +
      '<div class="form-group"><label>Sekolah Binaan *</label>' +
      '<select id="m-jdw-sekolah" required>' + buildSekolahOptionsHtml(item.sekolahId || '') + '</select></div>' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label>Tanggal Kunjungan *</label><input type="date" id="m-jdw-tgl" required value="' + escapeHtml(item.tanggalKunjungan || today) + '" /></div>' +
        '<div class="form-group"><label>Jam / Waktu</label><input type="text" id="m-jdw-waktu" placeholder="08:00 - 11:00" value="' + escapeHtml(item.waktu || '08:00 - 11:00') + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label>Jenis Kunjungan *</label><select id="m-jdw-jenis" required>' +
          buildOptions(['Supervisi Akademik', 'Supervisi Manajerial', 'PKKS', 'Pendampingan Kurikulum', 'Monitoring & Evaluasi'], item.jenisKunjungan || 'Supervisi Akademik') +
        '</select></div>' +
        '<div class="form-group"><label>Status</label><select id="m-jdw-status">' +
          buildOptions(['Terjadwal', 'Berlangsung', 'Selesai', 'Dibatalkan'], item.status || 'Terjadwal') +
        '</select></div>' +
      '</div>' +
      '<div class="form-group"><label>Agenda Kunjungan *</label><textarea id="m-jdw-agenda" rows="3" required placeholder="Tuliskan fokus agenda pembinaan atau pemeriksaan...">' + escapeHtml(item.agenda || '') + '</textarea></div>' +
      '<div class="action-row" style="justify-content:flex-end;">' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">Batal</button>' +
        '<button type="submit" id="btn-save-jadwal" class="btn btn-primary">Simpan Jadwal</button>' +
      '</div></form>';

    openModal(isNew ? 'Buat Jadwal Kunjungan' : 'Edit Jadwal Kunjungan', html);
    document.getElementById('form-jadwal').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-save-jadwal');
      var payload = {
        id: item.id || '',
        sekolahId: document.getElementById('m-jdw-sekolah').value,
        tanggalKunjungan: document.getElementById('m-jdw-tgl').value,
        waktu: document.getElementById('m-jdw-waktu').value.trim(),
        jenisKunjungan: document.getElementById('m-jdw-jenis').value,
        status: document.getElementById('m-jdw-status').value,
        agenda: document.getElementById('m-jdw-agenda').value.trim()
      };
      setButtonLoading(btn, true, 'Menyimpan...');
      apiCall('saveJadwal', payload)
        .then(function (res) {
          if (!res.ok) {
            showToast(res.error, 'error');
            return;
          }
          showToast(res.message, 'success');
          invalidateCachePrefixes(['jadwal', 'dashboard']);
          closeModal();
          renderJadwalPage(true);
        })
        .catch(function (err) {
          showToast(err.message, 'error');
        })
        .finally(function () {
          setButtonLoading(btn, false, 'Simpan Jadwal');
        });
    });
  }

  function openKesiapanModal(item) {
    var html = '<form id="form-kesiapan">' +
      '<p style="margin-top:0;font-size:0.86rem;color:var(--text-secondary);">' +
      'Jadwal: <strong>' + escapeHtml(item.id + ' • ' + item.tanggalKunjungan) + '</strong> (' + escapeHtml(item.jenisKunjungan) + ')' +
      '</p>' +
      '<div class="form-group"><label>Catatan Kesiapan Sekolah *</label>' +
      '<textarea id="m-kesiapan-text" rows="3" required placeholder="Contoh: Perangkat ajar, dokumen KOSP, dan guru siap untuk observasi...">' + escapeHtml(item.catatanSekolah || '') + '</textarea></div>' +
      '<div class="action-row" style="justify-content:flex-end;">' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">Batal</button>' +
        '<button type="submit" id="btn-save-kesiapan" class="btn btn-emerald">Kirim Catatan Kesiapan</button>' +
      '</div></form>';

    openModal('Konfirmasi Kesiapan Kunjungan', html);
    document.getElementById('form-kesiapan').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-save-kesiapan');
      var catatan = document.getElementById('m-kesiapan-text').value.trim();
      setButtonLoading(btn, true, 'Mengirim...');
      apiCall('updateKesiapanSekolah', { id: item.id, catatanSekolah: catatan })
        .then(function (res) {
          if (!res.ok) {
            showToast(res.error, 'error');
            return;
          }
          showToast(res.message, 'success');
          invalidateCachePrefixes(['jadwal', 'dashboard']);
          closeModal();
          renderJadwalPage(true);
        })
        .catch(function (err) {
          showToast(err.message, 'error');
        })
        .finally(function () {
          setButtonLoading(btn, false, 'Kirim Catatan Kesiapan');
        });
    });
  }

  // ==========================================================================
  // PAGE 4: SUPERVISI & PKKS
  // ==========================================================================
  function renderSupervisiPage(forceRefresh) {
    var f = state.filters.supervisi;
    var cacheKey = 'supervisi:' + JSON.stringify(f);
    var container = document.getElementById('main-content');

    if (!forceRefresh && state.cache[cacheKey]) {
      drawSupervisiPage(container, state.cache[cacheKey]);
      return;
    }

    container.innerHTML = renderLoadingBox('Memuat data supervisi & penilaian...');
    apiCall('getSupervisiList', f)
      .then(function (res) {
        if (!res.ok) {
          container.innerHTML = renderErrorBox(res.error);
          return;
        }
        state.cache[cacheKey] = res.data;
        drawSupervisiPage(container, res.data);
      })
      .catch(function (err) {
        container.innerHTML = renderErrorBox(err.message);
      });
  }

  function drawSupervisiPage(container, pageData) {
    var f = state.filters.supervisi;
    var items = pageData.items || [];
    state.lastItemsMap.supervisi = indexById(items);
    var isPengawas = state.user.role === 'Pengawas';

    var rowsHtml = '';
    if (items.length === 0) {
      rowsHtml = '<tr><td colspan="5" class="empty-state">Belum ada catatan hasil supervisi.</td></tr>';
    } else {
      for (var i = 0; i < items.length; i++) {
        var s = items[i];
        var actions = '<button type="button" class="btn btn-xs btn-outline" data-action="detail-supervisi" data-id="' + escapeHtml(s.id) + '">Detail</button>';
        if (isPengawas) {
          actions += '<button type="button" class="btn btn-xs btn-ghost" data-action="delete-supervisi" data-id="' + escapeHtml(s.id) + '">Hapus</button>';
        }
        rowsHtml += '<tr>' +
          '<td><span class="cell-code">' + escapeHtml(s.id) + '</span><span class="cell-sub">' + escapeHtml(s.tanggal) + '</span></td>' +
          '<td><strong>' + escapeHtml(s.namaSekolah) + '</strong><span class="cell-sub">' + escapeHtml(s.jenisSupervisi) + '</span></td>' +
          '<td><strong>' + escapeHtml(String(s.totalSkor)) + '</strong> ' + renderStatusBadge(s.predikat) + '</td>' +
          '<td>' + escapeHtml(s.catatanTemuan || '-') + '<span class="cell-sub">Rekomendasi: ' + escapeHtml(s.rekomendasi || '-') + '</span></td>' +
          '<td><div class="action-row">' + actions + '</div></td>' +
          '</tr>';
      }
    }

    var addBtn = isPengawas
      ? '<button type="button" class="btn btn-primary btn-sm" data-action="add-supervisi">+ Isi Supervisi</button>'
      : '';

    container.innerHTML =
      '<div class="toolbar">' +
        '<div class="toolbar-filters">' +
          '<input type="search" id="search-sup" placeholder="Cari sekolah, predikat, catatan..." value="' + escapeHtml(f.search) + '" />' +
          '<select id="filter-sup-jenis">' +
            '<option value="">Semua Jenis Supervisi</option>' +
            buildOptions(['Supervisi Akademik', 'Supervisi Manajerial', 'PKKS', 'PKG'], f.jenis) +
          '</select>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-apply-sup-filter">Filter</button>' +
        '</div>' +
        addBtn +
      '</div>' +
      '<div class="card">' +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>Kode &amp; Tanggal</th><th>Sekolah &amp; Jenis</th><th>Skor &amp; Predikat</th><th>Temuan &amp; Rekomendasi</th><th>Aksi</th></tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table></div>' +
        renderPaginationBar('supervisi', pageData) +
      '</div>';

    document.getElementById('btn-apply-sup-filter').addEventListener('click', applySupFilter);
    document.getElementById('filter-sup-jenis').addEventListener('change', applySupFilter);
    document.getElementById('search-sup').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') applySupFilter();
    });
  }

  function applySupFilter() {
    state.filters.supervisi.search = document.getElementById('search-sup').value.trim();
    state.filters.supervisi.jenis = document.getElementById('filter-sup-jenis').value;
    state.filters.supervisi.page = 1;
    renderSupervisiPage(false);
  }

  function getDefaultAspekByJenis(jenis) {
    if (jenis === 'Supervisi Manajerial') {
      return [
        'Pengelolaan Kurikulum & KOSP',
        'Administrasi Tenaga Pendidik & Kependidikan',
        'Pengelolaan Sarana Prasarana & Keuangan (RKAS)',
        'Program Kerja & Evaluasi Diri Sekolah',
        'Iklim Lingkungan Belajar & Budaya Sekolah'
      ];
    }
    if (jenis === 'PKKS') {
      return [
        'Kepribadian & Sosial Kepala Sekolah',
        'Kepemimpinan Pembelajaran',
        'Pengembangan Sekolah & Kewirausahaan',
        'Manajemen Sumber Daya Sekolah',
        'Pelaksanaan Supervisi Internal Guru'
      ];
    }
    return [
      'Perencanaan Pembelajaran (ATP / Modul Ajar)',
      'Pelaksanaan Pembelajaran Aktif & Diferensiasi',
      'Asesmen Formatif & Sumatif',
      'Pemanfaatan Media & Teknologi Belajar',
      'Administrasi Kelas & Refleksi Guru'
    ];
  }

  function openSupervisiModal() {
    var today = new Date().toISOString().slice(0, 10);
    var defaultJenis = 'Supervisi Akademik';
    var aspekList = getDefaultAspekByJenis(defaultJenis);

    var html = '<form id="form-supervisi">' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label>Sekolah Binaan *</label><select id="m-sup-sekolah" required>' + buildSekolahOptionsHtml('') + '</select></div>' +
        '<div class="form-group"><label>Jenis Supervisi *</label><select id="m-sup-jenis" required>' +
          buildOptions(['Supervisi Akademik', 'Supervisi Manajerial', 'PKKS', 'PKG'], defaultJenis) +
        '</select></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label>Tanggal *</label><input type="date" id="m-sup-tgl" required value="' + today + '" /></div>' +
        '<div class="form-group"><label>Kode Kunjungan (Opsional)</label><input type="text" id="m-sup-knj" placeholder="Contoh: KNJ-202612-001" /></div>' +
      '</div>' +
      '<div class="score-preview-box">' +
        '<div><span style="font-size:0.8rem;color:var(--text-secondary);">Rata-rata Skor Otomatis</span><div style="font-size:1.35rem;font-weight:800;" id="live-sup-skor">85.0</div></div>' +
        '<span class="badge badge-sky" id="live-sup-predikat">Baik</span>' +
      '</div>' +
      '<div id="aspek-container">' + renderAspekInputsHtml(aspekList) + '</div>' +
      '<div class="form-group"><label>Catatan Temuan Lapangan</label><textarea id="m-sup-temuan" rows="2" placeholder="Ringkasan temuan kekuatan &amp; area peningkatan..."></textarea></div>' +
      '<div class="form-group"><label>Rekomendasi Pembinaan</label><textarea id="m-sup-rek" rows="2" placeholder="Saran perbaikan untuk sekolah..."></textarea></div>' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:0.85rem;font-weight:600;margin-bottom:14px;cursor:pointer;">' +
        '<input type="checkbox" id="m-sup-autotld" checked /> Otomatis kirim rekomendasi ini ke menu Tindak Lanjut Sekolah' +
      '</label>' +
      '<div class="action-row" style="justify-content:flex-end;">' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">Batal</button>' +
        '<button type="submit" id="btn-save-supervisi" class="btn btn-primary">Simpan Hasil Supervisi</button>' +
      '</div></form>';

    openModal('Isi Instrumen Supervisi / PKKS', html);

    var jenisEl = document.getElementById('m-sup-jenis');
    var aspekContainer = document.getElementById('aspek-container');
    jenisEl.addEventListener('change', function () {
      aspekContainer.innerHTML = renderAspekInputsHtml(getDefaultAspekByJenis(this.value));
      recalcLiveSupervisi();
    });
    aspekContainer.addEventListener('input', recalcLiveSupervisi);
    recalcLiveSupervisi();

    document.getElementById('form-supervisi').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-save-supervisi');
      var inputs = document.querySelectorAll('.aspek-score-input');
      var labels = document.querySelectorAll('.aspek-name-input');
      var aspekPayload = [];
      for (var i = 0; i < inputs.length; i++) {
        aspekPayload.push({
          nama: labels[i].value.trim(),
          skor: Number(inputs[i].value || 0)
        });
      }

      var payload = {
        sekolahId: document.getElementById('m-sup-sekolah').value,
        jenisSupervisi: jenisEl.value,
        tanggal: document.getElementById('m-sup-tgl').value,
        kunjunganId: document.getElementById('m-sup-knj').value.trim(),
        aspekList: aspekPayload,
        catatanTemuan: document.getElementById('m-sup-temuan').value.trim(),
        rekomendasi: document.getElementById('m-sup-rek').value.trim(),
        buatTindakLanjut: document.getElementById('m-sup-autotld').checked
      };

      setButtonLoading(btn, true, 'Menyimpan...');
      apiCall('saveSupervisi', payload)
        .then(function (res) {
          if (!res.ok) {
            showToast(res.error, 'error');
            return;
          }
          showToast(res.message, 'success');
          invalidateCachePrefixes(['supervisi', 'tindaklanjut', 'dashboard']);
          closeModal();
          renderSupervisiPage(true);
        })
        .catch(function (err) {
          showToast(err.message, 'error');
        })
        .finally(function () {
          setButtonLoading(btn, false, 'Simpan Hasil Supervisi');
        });
    });
  }

  function renderAspekInputsHtml(aspekNames) {
    var html = '';
    for (var i = 0; i < aspekNames.length; i++) {
      html += '<div class="aspek-row">' +
        '<input type="text" class="aspek-name-input" value="' + escapeHtml(aspekNames[i]) + '" style="padding:8px 10px;border:1px solid var(--border-color);border-radius:8px;font-size:0.84rem;" />' +
        '<input type="number" class="aspek-score-input" min="0" max="100" value="85" style="padding:8px 10px;border:1px solid var(--border-color);border-radius:8px;font-size:0.84rem;text-align:center;font-weight:700;" />' +
        '</div>';
    }
    return html;
  }

  function recalcLiveSupervisi() {
    var inputs = document.querySelectorAll('.aspek-score-input');
    if (inputs.length === 0) return;
    var sum = 0;
    for (var i = 0; i < inputs.length; i++) {
      sum += Math.max(0, Math.min(100, Number(inputs[i].value || 0)));
    }
    var avg = Math.round((sum / inputs.length) * 10) / 10;
    var pred = avg >= 91 ? 'Amat Baik' : avg >= 76 ? 'Baik' : avg >= 61 ? 'Cukup' : 'Kurang';
    document.getElementById('live-sup-skor').textContent = avg.toFixed(1);
    document.getElementById('live-sup-predikat').textContent = pred;
  }

  function openDetailSupervisiModal(item) {
    var aspekHtml = '';
    var list = item.aspekList || [];
    for (var i = 0; i < list.length; i++) {
      aspekHtml += '<tr><td>' + escapeHtml(list[i].nama) + '</td><td style="font-weight:700;text-align:right;">' + escapeHtml(String(list[i].skor)) + '</td></tr>';
    }
    var html = '<div style="margin-bottom:12px;">' +
      '<strong>' + escapeHtml(item.namaSekolah) + '</strong> • ' + escapeHtml(item.jenisSupervisi) +
      '<div style="font-size:0.82rem;color:var(--text-muted);">Kode: ' + escapeHtml(item.id) + ' | Tanggal: ' + escapeHtml(item.tanggal) + '</div>' +
      '</div>' +
      '<div class="score-preview-box">' +
        '<div><span style="font-size:0.8rem;">Total Skor Rata-rata</span><div style="font-size:1.3rem;font-weight:800;">' + escapeHtml(String(item.totalSkor)) + '</div></div>' +
        renderStatusBadge(item.predikat) +
      '</div>' +
      '<table class="data-table" style="margin-bottom:14px;"><thead><tr><th>Aspek Penilaian</th><th style="text-align:right;">Skor</th></tr></thead><tbody>' + aspekHtml + '</tbody></table>' +
      '<p style="font-size:0.86rem;margin:6px 0;"><strong>Temuan:</strong> ' + escapeHtml(item.catatanTemuan || '-') + '</p>' +
      '<p style="font-size:0.86rem;margin:6px 0;"><strong>Rekomendasi:</strong> ' + escapeHtml(item.rekomendasi || '-') + '</p>';
    openModal('Detail Hasil Supervisi', html);
  }

  // ==========================================================================
  // PAGE 5: DOKUMEN & GALERI BUKTI FOTO (GOOGLE DRIVE UPLOAD)
  // ==========================================================================
  function renderDokumenPage(forceRefresh) {
    var f = state.filters.dokumen;
    var cacheKey = 'dokumen:' + JSON.stringify(f);
    var container = document.getElementById('main-content');

    if (!forceRefresh && state.cache[cacheKey]) {
      drawDokumenPage(container, state.cache[cacheKey]);
      return;
    }

    container.innerHTML = renderLoadingBox('Memuat dokumen & galeri bukti kunjungan...');
    apiCall('getDokumenList', f)
      .then(function (res) {
        if (!res.ok) {
          container.innerHTML = renderErrorBox(res.error);
          return;
        }
        state.cache[cacheKey] = res.data;
        drawDokumenPage(container, res.data);
      })
      .catch(function (err) {
        container.innerHTML = renderErrorBox(err.message);
      });
  }

  function drawDokumenPage(container, pageData) {
    var f = state.filters.dokumen;
    var items = pageData.items || [];
    state.lastItemsMap.dokumen = indexById(items);
    var isPengawas = state.user.role === 'Pengawas';

    var gridHtml = '';
    if (items.length === 0) {
      gridHtml = '<div class="card"><div class="empty-state">Belum ada foto atau dokumen yang diunggah. Klik tombol <strong>+ Upload Foto / Dokumen</strong> untuk mulai mengunggah ke Google Drive.</div></div>';
    } else {
      gridHtml = '<div class="docs-grid">';
      for (var i = 0; i < items.length; i++) {
        var d = items[i];
        var thumbInner = d.isImage && d.previewUrl
          ? ('<img src="' + escapeHtml(d.previewUrl) + '" alt="' + escapeHtml(d.judulDokumen) + '" loading="lazy" />')
          : ('<div style="text-align:center;color:var(--sky-700);">' + ICONS.dokumen + '<div style="font-size:0.78rem;font-weight:700;margin-top:6px;">' + escapeHtml(d.namaFile) + '</div></div>');

        var reviewBtn = isPengawas
          ? '<button type="button" class="btn btn-xs btn-outline" data-action="review-dokumen" data-id="' + escapeHtml(d.id) + '">Review</button>'
          : '';

        gridHtml += '<div class="doc-card">' +
          '<div class="doc-thumb">' +
            '<span class="badge badge-sky doc-file-badge">' + escapeHtml(d.kategori) + '</span>' +
            thumbInner +
          '</div>' +
          '<div class="doc-body">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">' +
              '<span class="cell-code" style="font-size:0.76rem;">' + escapeHtml(d.id) + '</span>' +
              renderStatusBadge(d.statusReview) +
            '</div>' +
            '<h4 class="doc-title">' + escapeHtml(d.judulDokumen) + '</h4>' +
            '<div class="doc-meta">' + escapeHtml(d.namaSekolah) + ' • ' + escapeHtml(String(d.ukuranKB)) + ' KB</div>' +
            '<div class="doc-meta">Oleh: ' + escapeHtml(d.pengunggahNama + ' (' + d.rolePengunggah + ')') + '</div>' +
            (d.catatanPengawas ? '<div class="doc-meta" style="color:var(--sky-700);">Catatan: ' + escapeHtml(d.catatanPengawas) + '</div>' : '') +
          '</div>' +
          '<div class="doc-footer">' +
            '<a href="' + escapeHtml(d.driveUrl) + '" target="_blank" rel="noopener" class="btn btn-xs btn-primary">Buka di Drive</a>' +
            '<div class="action-row">' +
              reviewBtn +
              '<button type="button" class="btn btn-xs btn-ghost" data-action="delete-dokumen" data-id="' + escapeHtml(d.id) + '">Hapus</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      }
      gridHtml += '</div>';
    }

    container.innerHTML =
      '<div class="toolbar">' +
        '<div class="toolbar-filters">' +
          '<input type="search" id="search-dok" placeholder="Cari judul, sekolah, nama file..." value="' + escapeHtml(f.search) + '" />' +
          '<select id="filter-dok-kat">' +
            '<option value="">Semua Kategori</option>' +
            buildOptions(['Foto Kunjungan', 'Dokumen KOSP', 'Perangkat Ajar', 'Bukti Tindak Lanjut', 'Lainnya'], f.kategori) +
          '</select>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-apply-dok-filter">Filter</button>' +
        '</div>' +
        '<button type="button" class="btn btn-emerald btn-sm" data-action="add-dokumen">+ Upload Foto / Dokumen</button>' +
      '</div>' +
      gridHtml +
      '<div class="card" style="margin-top:14px;">' + renderPaginationBar('dokumen', pageData) + '</div>';

    document.getElementById('btn-apply-dok-filter').addEventListener('click', applyDokFilter);
    document.getElementById('filter-dok-kat').addEventListener('change', applyDokFilter);
    document.getElementById('search-dok').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') applyDokFilter();
    });
  }

  function applyDokFilter() {
    state.filters.dokumen.search = document.getElementById('search-dok').value.trim();
    state.filters.dokumen.kategori = document.getElementById('filter-dok-kat').value;
    state.filters.dokumen.page = 1;
    renderDokumenPage(false);
  }

  function openUploadDokumenModal() {
    var isPengawas = state.user.role === 'Pengawas';
    var sekolahFieldHtml = isPengawas
      ? ('<div class="form-group"><label>Sekolah Tujuan *</label><select id="m-dok-sekolah" required>' + buildSekolahOptionsHtml('') + '</select></div>')
      : ('<div class="form-group"><label>Sekolah</label><input type="text" disabled value="' + escapeHtml(state.user.namaSekolah || '') + '" /></div>');

    var html = '<form id="form-upload-dok">' +
      sekolahFieldHtml +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label>Kategori *</label><select id="m-dok-kat" required>' +
          buildOptions(['Foto Kunjungan', 'Dokumen KOSP', 'Perangkat Ajar', 'Bukti Tindak Lanjut', 'Lainnya'], 'Foto Kunjungan') +
        '</select></div>' +
        '<div class="form-group"><label>Kode Kunjungan (Opsional)</label><input type="text" id="m-dok-knj" placeholder="KNJ-202612-001" /></div>' +
      '</div>' +
      '<div class="form-group"><label>Judul Foto / Dokumen *</label><input type="text" id="m-dok-judul" required placeholder="Contoh: Foto Observasi Kelas 5 atau Dokumen KOSP 2026" /></div>' +
      '<div class="form-group"><label>Keterangan Singkat</label><textarea id="m-dok-desk" rows="2" placeholder="Catatan tambahan..."></textarea></div>' +
      '<div class="form-group">' +
        '<label>Pilih File Foto atau Dokumen (JPG/PNG/PDF/DOCX, maks 5 MB) *</label>' +
        '<input type="file" id="m-dok-file" required accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" />' +
      '</div>' +
      '<div class="action-row" style="justify-content:flex-end;">' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">Batal</button>' +
        '<button type="submit" id="btn-upload-dok-submit" class="btn btn-emerald">Unggah ke Google Drive</button>' +
      '</div></form>';

    openModal('Upload Dokumen & Bukti Foto', html);

    document.getElementById('form-upload-dok').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-upload-dok-submit');
      var fileInput = document.getElementById('m-dok-file');
      var file = fileInput.files && fileInput.files[0];
      if (!file) {
        showToast('Pilih file foto atau dokumen terlebih dahulu.', 'error');
        return;
      }
      if (file.size > 6 * 1024 * 1024) {
        showToast('Ukuran file melebihi batas 6 MB.', 'error');
        return;
      }

      setButtonLoading(btn, true, 'Mengunggah...');
      prepareFilePayload(file)
        .then(function (fileData) {
          var payload = {
            sekolahId: isPengawas ? document.getElementById('m-dok-sekolah').value : state.user.sekolahId,
            kategori: document.getElementById('m-dok-kat').value,
            kunjunganId: document.getElementById('m-dok-knj').value.trim(),
            judulDokumen: document.getElementById('m-dok-judul').value.trim(),
            deskripsi: document.getElementById('m-dok-desk').value.trim(),
            fileName: fileData.fileName,
            mimeType: fileData.mimeType,
            base64Data: fileData.base64Data
          };
          return apiCall('uploadDokumen', payload);
        })
        .then(function (res) {
          if (!res.ok) {
            showToast(res.error, 'error');
            return;
          }
          showToast(res.message, 'success');
          invalidateCachePrefixes(['dokumen', 'perencanaan', 'dashboard']);
          closeModal();
          if (state.currentPage === 'perencanaan') {
            renderPerencanaanPage(true);
          } else {
            renderDokumenPage(true);
          }
        })
        .catch(function (err) {
          showToast(err.message, 'error');
        })
        .finally(function () {
          setButtonLoading(btn, false, 'Unggah ke Google Drive');
        });
    });
  }

  function prepareFilePayload(file) {
    return new Promise(function (resolve, reject) {
      // Kompresi otomatis jika file berupa foto berukuran > 400KB agar cepat masuk Google Drive
      if (file.type && file.type.indexOf('image/') === 0 && file.size > 400 * 1024) {
        var readerImg = new FileReader();
        readerImg.onload = function (ev) {
          var img = new Image();
          img.onload = function () {
            var maxW = 1400;
            var scale = img.width > maxW ? (maxW / img.width) : 1;
            var canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            var ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            var dataUrl = canvas.toDataURL('image/jpeg', 0.82);
            resolve({
              fileName: file.name.replace(/\.[^.]+$/, '') + '.jpg',
              mimeType: 'image/jpeg',
              base64Data: dataUrl.split(',')[1]
            });
          };
          img.onerror = function () { reject(new Error('Gagal memproses gambar.')); };
          img.src = ev.target.result;
        };
        readerImg.readAsDataURL(file);
        return;
      }

      var reader = new FileReader();
      reader.onload = function (ev) {
        var result = ev.target.result || '';
        var base64 = result.split(',')[1] || '';
        resolve({
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          base64Data: base64
        });
      };
      reader.onerror = function () { reject(new Error('Gagal membaca file.')); };
      reader.readAsDataURL(file);
    });
  }

  function openReviewDokumenModal(item) {
    var html = '<form id="form-review-dok">' +
      '<p style="margin-top:0;font-size:0.86rem;"><strong>' + escapeHtml(item.judulDokumen) + '</strong> (' + escapeHtml(item.namaSekolah) + ')</p>' +
      '<div class="form-group"><label>Status Review *</label><select id="m-rev-status">' +
        buildOptions(['Diterima', 'Perlu Revisi', 'Menunggu Review'], item.statusReview || 'Diterima') +
      '</select></div>' +
      '<div class="form-group"><label>Catatan Pengawas</label><textarea id="m-rev-cat" rows="3" placeholder="Tuliskan masukan atau catatan verifikasi...">' + escapeHtml(item.catatanPengawas || '') + '</textarea></div>' +
      '<div class="action-row" style="justify-content:flex-end;">' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">Batal</button>' +
        '<button type="submit" id="btn-save-rev-dok" class="btn btn-primary">Simpan Review</button>' +
      '</div></form>';

    openModal('Review Dokumen Sekolah', html);
    document.getElementById('form-review-dok').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-save-rev-dok');
      setButtonLoading(btn, true, 'Menyimpan...');
      apiCall('reviewDokumen', {
        id: item.id,
        statusReview: document.getElementById('m-rev-status').value,
        catatanPengawas: document.getElementById('m-rev-cat').value.trim()
      })
        .then(function (res) {
          if (!res.ok) {
            showToast(res.error, 'error');
            return;
          }
          showToast(res.message, 'success');
          invalidateCachePrefixes(['dokumen', 'perencanaan', 'dashboard']);
          closeModal();
          if (state.currentPage === 'perencanaan') {
            renderPerencanaanPage(true);
          } else {
            renderDokumenPage(true);
          }
        })
        .catch(function (err) {
          showToast(err.message, 'error');
        })
        .finally(function () {
          setButtonLoading(btn, false, 'Simpan Review');
        });
    });
  }

  // ==========================================================================
  // PAGE 5B: RAPOR PENDIDIKAN, RKT & KOSP (XLS/DOC/PDF + PERBANDINGAN)
  // ==========================================================================
  function renderPerencanaanPage(forceRefresh) {
    var f = state.filters.perencanaan;
    var cacheKey = 'perencanaan:' + JSON.stringify(f);
    var container = document.getElementById('main-content');

    if (!forceRefresh && state.cache[cacheKey]) {
      drawPerencanaanPage(container, state.cache[cacheKey]);
      return;
    }

    container.innerHTML = renderLoadingBox('Memuat data perbandingan Rapor Pendidikan, RKT & KOSP...');
    apiCall('getPerbandinganPerencanaan', f)
      .then(function (res) {
        if (!res.ok) {
          container.innerHTML = renderErrorBox(res.error);
          return;
        }
        state.cache[cacheKey] = res.data;
        drawPerencanaanPage(container, res.data);
      })
      .catch(function (err) {
        container.innerHTML = renderErrorBox(err.message);
      });
  }

  function drawPerencanaanPage(container, pageData) {
    var f = state.filters.perencanaan;
    var isPengawas = state.user.role === 'Pengawas';
    var items = pageData.items || [];
    var summary = pageData.summary || {};
    var years = pageData.availableYears || [String(new Date().getFullYear())];

    state.lastItemsMap.perencanaanDocs = {};
    for (var idx = 0; idx < items.length; idx++) {
      var rowItem = items[idx];
      if (rowItem.raporPendidikan) state.lastItemsMap.perencanaanDocs[rowItem.raporPendidikan.id] = rowItem.raporPendidikan;
      if (rowItem.rkt) state.lastItemsMap.perencanaanDocs[rowItem.rkt.id] = rowItem.rkt;
      if (rowItem.kosp) state.lastItemsMap.perencanaanDocs[rowItem.kosp.id] = rowItem.kosp;
    }

    var yearOptions = '<option value="Semua"' + (f.periodeTahun === 'Semua' ? ' selected' : '') + '>Semua Tahun</option>';
    for (var y = 0; y < years.length; y++) {
      yearOptions += '<option value="' + escapeHtml(years[y]) + '"' + (f.periodeTahun === years[y] ? ' selected' : '') + '>Tahun ' + escapeHtml(years[y]) + '</option>';
    }

    if (!isPengawas) {
      var myItem = items[0] || {
        sekolahId: state.user.sekolahId,
        namaSekolah: state.user.namaSekolah || 'Sekolah Saya',
        raporPendidikan: null,
        rkt: null,
        kosp: null,
        doneCount: 0,
        statusKelengkapan: 'Belum Upload'
      };

      var checklistCards = [
        buildChecklistPerencanaanCard('Rapor Pendidikan', 'Unduhan Rapor Pendidikan satuan pendidikan (XLS/XLSX/DOC/PDF)', myItem.raporPendidikan, myItem.sekolahId, f.periodeTahun),
        buildChecklistPerencanaanCard('RKT', 'Rencana Kerja Tahunan sekolah (XLS/XLSX/DOC/DOCX/PDF)', myItem.rkt, myItem.sekolahId, f.periodeTahun),
        buildChecklistPerencanaanCard('KOSP', 'Dokumen Kurikulum Satuan Pendidikan (DOC/DOCX/PDF/XLS)', myItem.kosp, myItem.sekolahId, f.periodeTahun)
      ].join('');

      container.innerHTML =
        '<div class="toolbar">' +
          '<div class="toolbar-filters">' +
            '<select id="filter-prc-tahun">' + yearOptions + '</select>' +
            '<span class="badge badge-sky">Progres Sekolah: ' + myItem.doneCount + ' dari 3 Dokumen (' + escapeHtml(myItem.statusKelengkapan) + ')</span>' +
          '</div>' +
          '<button type="button" class="btn btn-emerald btn-sm" data-action="upload-perencanaan" data-sekolah="' + escapeHtml(myItem.sekolahId) + '" data-kat="Rapor Pendidikan">+ Upload Dokumen</button>' +
        '</div>' +
        '<div class="checklist-grid">' + checklistCards + '</div>';

      document.getElementById('filter-prc-tahun').addEventListener('change', function () {
        state.filters.perencanaan.periodeTahun = this.value;
        renderPerencanaanPage(false);
      });
      return;
    }

    // Tampilan Pengawas: Ringkasan + Filter Perbandingan + Matriks Sekolah
    var metricsHtml =
      '<div class="metrics-grid">' +
        '<div class="metric-card" data-action="filter-prc-quick" data-id="Sudah Lengkap">' +
          '<div class="metric-top"><span class="metric-label">Sudah Lengkap (3/3)</span><div class="metric-icon emerald">' + ICONS.perencanaan + '</div></div>' +
          '<div class="metric-value">' + (summary.lengkapCount || 0) + ' / ' + (summary.totalSekolah || 0) + '</div>' +
          '<div class="metric-foot">Rapor, RKT &amp; KOSP sudah diupload</div>' +
        '</div>' +
        '<div class="metric-card" data-action="filter-prc-quick" data-id="Sebagian">' +
          '<div class="metric-top"><span class="metric-label">Sebagian (1–2/3)</span><div class="metric-icon sky">' + ICONS.dokumen + '</div></div>' +
          '<div class="metric-value">' + (summary.sebagianCount || 0) + '</div>' +
          '<div class="metric-foot">Rapor: ' + (summary.raporCount || 0) + ' • RKT: ' + (summary.rktCount || 0) + ' • KOSP: ' + (summary.kospCount || 0) + '</div>' +
        '</div>' +
        '<div class="metric-card" data-action="filter-prc-quick" data-id="Belum Upload">' +
          '<div class="metric-top"><span class="metric-label">Belum Upload (0/3)</span><div class="metric-icon amber">' + ICONS.tindaklanjut + '</div></div>' +
          '<div class="metric-value">' + (summary.belumCount || 0) + '</div>' +
          '<div class="metric-foot">Sekolah belum mengunggah dokumen</div>' +
        '</div>' +
      '</div>';

    var rowsHtml = '';
    if (items.length === 0) {
      rowsHtml = '<tr><td colspan="6" class="empty-state">Tidak ada sekolah yang sesuai filter perbandingan.</td></tr>';
    } else {
      for (var i = 0; i < items.length; i++) {
        var r = items[i];
        rowsHtml += '<tr>' +
          '<td><strong>' + escapeHtml(r.namaSekolah) + '</strong><span class="cell-sub">' + escapeHtml(r.jenjang + ' • NPSN ' + r.npsn) + '</span></td>' +
          '<td>' + buildMatrixDocCell(r.raporPendidikan, r.sekolahId, 'Rapor Pendidikan') + '</td>' +
          '<td>' + buildMatrixDocCell(r.rkt, r.sekolahId, 'RKT') + '</td>' +
          '<td>' + buildMatrixDocCell(r.kosp, r.sekolahId, 'KOSP') + '</td>' +
          '<td>' + renderStatusBadge(r.statusKelengkapan) + '<span class="cell-sub">' + r.doneCount + ' / 3 Dokumen</span></td>' +
          '<td><button type="button" class="btn btn-xs btn-outline" data-action="upload-perencanaan" data-sekolah="' + escapeHtml(r.sekolahId) + '" data-kat="Rapor Pendidikan">+ Upload</button></td>' +
          '</tr>';
      }
    }

    container.innerHTML =
      metricsHtml +
      '<div class="toolbar">' +
        '<div class="toolbar-filters">' +
          '<input type="search" id="search-prc" placeholder="Cari sekolah, NPSN, kecamatan..." value="' + escapeHtml(f.search) + '" />' +
          '<select id="filter-prc-tahun">' + yearOptions + '</select>' +
          '<select id="filter-prc-status">' +
            '<option value="">Semua Status</option>' +
            buildOptions(['Sudah Lengkap', 'Belum Lengkap', 'Sebagian', 'Belum Upload'], f.statusKelengkapan) +
          '</select>' +
          '<select id="filter-prc-jenjang">' +
            '<option value="">Semua Jenjang</option>' +
            buildOptions(['SD', 'SMP', 'SMA', 'SMK', 'SLB'], f.jenjang) +
          '</select>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-apply-prc-filter">Filter</button>' +
        '</div>' +
        '<button type="button" class="btn btn-emerald btn-sm" data-action="upload-perencanaan" data-sekolah="" data-kat="Rapor Pendidikan">+ Upload XLS/DOC/PDF</button>' +
      '</div>' +
      '<div class="card">' +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>Sekolah Binaan</th><th>Rapor Pendidikan</th><th>RKT</th><th>KOSP</th><th>Perbandingan</th><th>Aksi</th></tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table></div>' +
        renderPaginationBar('perencanaan', pageData) +
      '</div>';

    document.getElementById('btn-apply-prc-filter').addEventListener('click', applyPerencanaanFilter);
    document.getElementById('filter-prc-tahun').addEventListener('change', applyPerencanaanFilter);
    document.getElementById('filter-prc-status').addEventListener('change', applyPerencanaanFilter);
    document.getElementById('filter-prc-jenjang').addEventListener('change', applyPerencanaanFilter);
    document.getElementById('search-prc').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') applyPerencanaanFilter();
    });
  }

  function applyPerencanaanFilter() {
    state.filters.perencanaan.search = document.getElementById('search-prc').value.trim();
    state.filters.perencanaan.periodeTahun = document.getElementById('filter-prc-tahun').value;
    state.filters.perencanaan.statusKelengkapan = document.getElementById('filter-prc-status').value;
    state.filters.perencanaan.jenjang = document.getElementById('filter-prc-jenjang').value;
    state.filters.perencanaan.page = 1;
    renderPerencanaanPage(false);
  }

  function buildChecklistPerencanaanCard(title, desc, doc, sekolahId, periodeTahun) {
    if (doc) {
      return '<div class="checklist-card done">' +
        '<div>' +
          '<div class="checklist-head"><h4>' + escapeHtml(title) + '</h4><span class="badge badge-emerald">Sudah Dilakukan</span></div>' +
          '<p class="checklist-desc">' + escapeHtml(desc) + '</p>' +
          '<div style="margin-top:10px;font-size:0.82rem;">' +
            '<strong>' + escapeHtml(doc.namaFile) + '</strong> (' + escapeHtml(String(doc.ukuranKB)) + ' KB)<br/>' +
            '<span style="color:var(--text-muted);">Diunggah: ' + escapeHtml(doc.dibuatPada) + '</span><br/>' +
            '<div style="margin-top:6px;">Status: ' + renderStatusBadge(doc.statusReview) + '</div>' +
            (doc.catatanPengawas ? '<div style="margin-top:4px;color:var(--sky-700);">Catatan Pengawas: ' + escapeHtml(doc.catatanPengawas) + '</div>' : '') +
          '</div>' +
        '</div>' +
        '<div class="action-row">' +
          '<a href="' + escapeHtml(doc.driveUrl) + '" target="_blank" rel="noopener" class="btn btn-xs btn-primary">Buka File</a>' +
          '<button type="button" class="btn btn-xs btn-outline" data-action="upload-perencanaan" data-sekolah="' + escapeHtml(sekolahId) + '" data-kat="' + escapeHtml(title) + '">Ganti / Upload Baru</button>' +
          '<button type="button" class="btn btn-xs btn-ghost" data-action="delete-dokumen" data-id="' + escapeHtml(doc.id) + '">Hapus</button>' +
        '</div>' +
      '</div>';
    }
    return '<div class="checklist-card missing">' +
      '<div>' +
        '<div class="checklist-head"><h4>' + escapeHtml(title) + '</h4><span class="badge badge-amber">Belum Dilakukan</span></div>' +
        '<p class="checklist-desc">' + escapeHtml(desc) + '</p>' +
        '<p style="margin-top:10px;font-size:0.8rem;color:var(--text-muted);">Belum ada file yang diunggah untuk periode <strong>' + escapeHtml(periodeTahun) + '</strong>. Format yang didukung: <strong>.xls, .xlsx, .doc, .docx, .pdf</strong>.</p>' +
      '</div>' +
      '<div class="action-row">' +
        '<button type="button" class="btn btn-sm btn-emerald btn-block" data-action="upload-perencanaan" data-sekolah="' + escapeHtml(sekolahId) + '" data-kat="' + escapeHtml(title) + '">+ Upload ' + escapeHtml(title) + '</button>' +
      '</div>' +
    '</div>';
  }

  function buildMatrixDocCell(doc, sekolahId, kategori) {
    if (!doc) {
      return '<div class="matrix-cell">' +
        '<span class="badge badge-amber">Belum</span>' +
        '<button type="button" class="btn btn-xs btn-ghost" style="padding:2px 6px;" data-action="upload-perencanaan" data-sekolah="' + escapeHtml(sekolahId) + '" data-kat="' + escapeHtml(kategori) + '">+ Upload</button>' +
      '</div>';
    }
    return '<div class="matrix-cell">' +
      '<div class="action-row" style="gap:4px;"><span class="badge badge-emerald">Sudah</span> ' + renderStatusBadge(doc.statusReview) + '</div>' +
      '<a href="' + escapeHtml(doc.driveUrl) + '" target="_blank" rel="noopener" class="matrix-link">' + escapeHtml(doc.namaFile) + '</a>' +
      '<div class="action-row" style="gap:4px;">' +
        '<button type="button" class="btn btn-xs btn-outline" style="padding:2px 7px;" data-action="review-dokumen" data-id="' + escapeHtml(doc.id) + '">Review</button>' +
        '<button type="button" class="btn btn-xs btn-ghost" style="padding:2px 7px;" data-action="delete-dokumen" data-id="' + escapeHtml(doc.id) + '">Hapus</button>' +
      '</div>' +
    '</div>';
  }

  function openUploadPerencanaanModal(presetSekolahId, presetKategori) {
    var isPengawas = state.user.role === 'Pengawas';
    var currentYear = String(new Date().getFullYear());
    var activeTahun = (state.filters.perencanaan.periodeTahun && state.filters.perencanaan.periodeTahun !== 'Semua')
      ? state.filters.perencanaan.periodeTahun
      : currentYear;

    var sekolahFieldHtml = isPengawas
      ? ('<div class="form-group"><label>Sekolah Binaan *</label><select id="m-prc-sekolah" required>' + buildSekolahOptionsHtml(presetSekolahId || '') + '</select></div>')
      : ('<div class="form-group"><label>Sekolah</label><input type="text" disabled value="' + escapeHtml(state.user.namaSekolah || '') + '" /></div>');

    var html = '<form id="form-upload-prc">' +
      sekolahFieldHtml +
      '<div class="form-grid-2">' +
        '<div class="form-group"><label>Jenis Dokumen *</label><select id="m-prc-kat" required>' +
          buildOptions(['Rapor Pendidikan', 'RKT', 'KOSP'], presetKategori || 'Rapor Pendidikan') +
        '</select></div>' +
        '<div class="form-group"><label>Periode Tahun *</label><input type="number" id="m-prc-tahun" required min="2020" max="2035" value="' + escapeHtml(activeTahun) + '" /></div>' +
      '</div>' +
      '<div class="form-group"><label>Judul Dokumen *</label><input type="text" id="m-prc-judul" required placeholder="Contoh: Rapor Pendidikan 2026 / KOSP Final" /></div>' +
      '<div class="form-group"><label>Keterangan Singkat</label><textarea id="m-prc-desk" rows="2" placeholder="Catatan tambahan atau versi dokumen..."></textarea></div>' +
      '<div class="form-group">' +
        '<label>Pilih File (Khusus format .xls, .xlsx, .doc, .docx, atau .pdf, maks 6 MB) *</label>' +
        '<input type="file" id="m-prc-file" required accept=".xls,.xlsx,.doc,.docx,.pdf,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" />' +
      '</div>' +
      '<div class="action-row" style="justify-content:flex-end;">' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">Batal</button>' +
        '<button type="submit" id="btn-upload-prc-submit" class="btn btn-emerald">Unggah ke Google Drive</button>' +
      '</div></form>';

    openModal('Upload Dokumen Rapor / RKT / KOSP', html);

    document.getElementById('form-upload-prc').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-upload-prc-submit');
      var fileInput = document.getElementById('m-prc-file');
      var file = fileInput.files && fileInput.files[0];
      if (!file) {
        showToast('Pilih file terlebih dahulu.', 'error');
        return;
      }
      if (!/\.(xls|xlsx|doc|docx|pdf)$/i.test(file.name)) {
        showToast('Format file harus berupa Excel (.xls/.xlsx), Word (.doc/.docx), atau PDF (.pdf).', 'error');
        return;
      }
      if (file.size > 6 * 1024 * 1024) {
        showToast('Ukuran file melebihi batas maksimal 6 MB.', 'error');
        return;
      }

      setButtonLoading(btn, true, 'Mengunggah...');
      prepareFilePayload(file)
        .then(function (fileData) {
          var payload = {
            sekolahId: isPengawas ? document.getElementById('m-prc-sekolah').value : state.user.sekolahId,
            kategori: document.getElementById('m-prc-kat').value,
            periodeTahun: document.getElementById('m-prc-tahun').value.trim(),
            judulDokumen: document.getElementById('m-prc-judul').value.trim(),
            deskripsi: document.getElementById('m-prc-desk').value.trim(),
            fileName: fileData.fileName,
            mimeType: fileData.mimeType,
            base64Data: fileData.base64Data
          };
          return apiCall('uploadDokumen', payload);
        })
        .then(function (res) {
          if (!res.ok) {
            showToast(res.error, 'error');
            return;
          }
          showToast(res.message, 'success');
          invalidateCachePrefixes(['perencanaan', 'dokumen', 'dashboard']);
          closeModal();
          renderPerencanaanPage(true);
        })
        .catch(function (err) {
          showToast(err.message, 'error');
        })
        .finally(function () {
          setButtonLoading(btn, false, 'Unggah ke Google Drive');
        });
    });
  }

  // ==========================================================================
  // PAGE 6: PEMBINAAN & TINDAK LANJUT
  // ==========================================================================
  function renderTindakLanjutPage(forceRefresh) {
    var f = state.filters.tindaklanjut;
    var cacheKey = 'tindaklanjut:' + JSON.stringify(f);
    var container = document.getElementById('main-content');

    if (!forceRefresh && state.cache[cacheKey]) {
      drawTindakLanjutPage(container, state.cache[cacheKey]);
      return;
    }

    container.innerHTML = renderLoadingBox('Memuat daftar tindak lanjut pembinaan...');
    apiCall('getTindakLanjutList', f)
      .then(function (res) {
        if (!res.ok) {
          container.innerHTML = renderErrorBox(res.error);
          return;
        }
        state.cache[cacheKey] = res.data;
        drawTindakLanjutPage(container, res.data);
      })
      .catch(function (err) {
        container.innerHTML = renderErrorBox(err.message);
      });
  }

  function drawTindakLanjutPage(container, pageData) {
    var f = state.filters.tindaklanjut;
    var items = pageData.items || [];
    state.lastItemsMap.tindaklanjut = indexById(items);
    var isPengawas = state.user.role === 'Pengawas';

    var rowsHtml = '';
    if (items.length === 0) {
      rowsHtml = '<tr><td colspan="5" class="empty-state">Belum ada catatan tindak lanjut pembinaan.</td></tr>';
    } else {
      for (var i = 0; i < items.length; i++) {
        var tl = items[i];
        var actions = '';
        if (isPengawas) {
          actions = '<button type="button" class="btn btn-xs btn-emerald" data-action="verif-tindak" data-id="' + escapeHtml(tl.id) + '">Verifikasi</button>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-action="delete-tindak" data-id="' + escapeHtml(tl.id) + '">Hapus</button>';
        } else {
          actions = '<button type="button" class="btn btn-xs btn-primary" data-action="respon-tindak" data-id="' + escapeHtml(tl.id) + '">Kirim Respon</button>';
        }

        var buktiLink = tl.buktiUrl
          ? ('<br/><a href="' + escapeHtml(tl.buktiUrl) + '" target="_blank" rel="noopener" style="color:var(--sky-700);font-size:0.78rem;font-weight:600;">Lihat Tautan Bukti</a>')
          : '';

        rowsHtml += '<tr>' +
          '<td><span class="cell-code">' + escapeHtml(tl.id) + '</span><span class="cell-sub">Target: ' + escapeHtml(tl.targetTanggal || '-') + '</span></td>' +
          '<td><strong>' + escapeHtml(tl.namaSekolah) + '</strong><span class="cell-sub">' + escapeHtml(tl.uraianRekomendasi) + '</span></td>' +
          '<td>' + escapeHtml(tl.responSekolah || 'Belum ada respon sekolah') + buktiLink + '</td>' +
          '<td>' + renderStatusBadge(tl.status) + '<span class="cell-sub">' + escapeHtml(tl.catatanVerifikasi || '') + '</span></td>' +
          '<td><div class="action-row">' + actions + '</div></td>' +
          '</tr>';
      }
    }

    var addBtn = isPengawas
      ? '<button type="button" class="btn btn-primary btn-sm" data-action="add-tindak">+ Tambah Pembinaan</button>'
      : '';

    container.innerHTML =
      '<div class="toolbar">' +
        '<div class="toolbar-filters">' +
          '<input type="search" id="search-tld" placeholder="Cari sekolah, rekomendasi..." value="' + escapeHtml(f.search) + '" />' +
          '<select id="filter-tld-status">' +
            '<option value="">Semua Status</option>' +
            buildOptions(['Belum Ditindaklanjuti', 'Dalam Proses', 'Tuntas'], f.status) +
          '</select>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-apply-tld-filter">Filter</button>' +
        '</div>' +
        addBtn +
      '</div>' +
      '<div class="card">' +
        '<div class="table-wrap"><table class="data-table">' +
          '<thead><tr><th>Kode &amp; Target</th><th>Sekolah &amp; Rekomendasi</th><th>Respon &amp; Bukti Sekolah</th><th>Status</th><th>Aksi</th></tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table></div>' +
        renderPaginationBar('tindaklanjut', pageData) +
      '</div>';

    document.getElementById('btn-apply-tld-filter').addEventListener('click', applyTldFilter);
    document.getElementById('filter-tld-status').addEventListener('change', applyTldFilter);
    document.getElementById('search-tld').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') applyTldFilter();
    });
  }

  function applyTldFilter() {
    state.filters.tindaklanjut.search = document.getElementById('search-tld').value.trim();
    state.filters.tindaklanjut.status = document.getElementById('filter-tld-status').value;
    state.filters.tindaklanjut.page = 1;
    renderTindakLanjutPage(false);
  }

  function openAddTindakModal() {
    var html = '<form id="form-add-tld">' +
      '<div class="form-group"><label>Sekolah Binaan *</label><select id="m-tld-sekolah" required>' + buildSekolahOptionsHtml('') + '</select></div>' +
      '<div class="form-group"><label>Target Penyelesaian</label><input type="date" id="m-tld-target" /></div>' +
      '<div class="form-group"><label>Uraian Rekomendasi / Pembinaan *</label><textarea id="m-tld-uraian" rows="3" required placeholder="Tuliskan langkah perbaikan yang harus dilakukan sekolah..."></textarea></div>' +
      '<div class="action-row" style="justify-content:flex-end;">' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">Batal</button>' +
        '<button type="submit" id="btn-save-tld" class="btn btn-primary">Kirim ke Sekolah</button>' +
      '</div></form>';

    openModal('Tambah Catatan Pembinaan & Tindak Lanjut', html);
    document.getElementById('form-add-tld').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-save-tld');
      setButtonLoading(btn, true, 'Menyimpan...');
      apiCall('saveTindakLanjut', {
        sekolahId: document.getElementById('m-tld-sekolah').value,
        targetTanggal: document.getElementById('m-tld-target').value,
        uraianRekomendasi: document.getElementById('m-tld-uraian').value.trim()
      })
        .then(function (res) {
          if (!res.ok) {
            showToast(res.error, 'error');
            return;
          }
          showToast(res.message, 'success');
          invalidateCachePrefixes(['tindaklanjut', 'dashboard']);
          closeModal();
          renderTindakLanjutPage(true);
        })
        .catch(function (err) {
          showToast(err.message, 'error');
        })
        .finally(function () {
          setButtonLoading(btn, false, 'Kirim ke Sekolah');
        });
    });
  }

  function openResponTindakModal(item) {
    var html = '<form id="form-respon-tld">' +
      '<p style="margin-top:0;font-size:0.86rem;"><strong>Rekomendasi:</strong> ' + escapeHtml(item.uraianRekomendasi) + '</p>' +
      '<div class="form-group"><label>Uraian Tindak Lanjut Sekolah *</label><textarea id="m-res-text" rows="3" required placeholder="Jelaskan langkah perbaikan yang sudah dilaksanakan...">' + escapeHtml(item.responSekolah || '') + '</textarea></div>' +
      '<div class="form-group"><label>Tautan Bukti Drive (Opsional)</label><input type="url" id="m-res-url" placeholder="https://drive.google.com/..." value="' + escapeHtml(item.buktiUrl || '') + '" /></div>' +
      '<div class="action-row" style="justify-content:flex-end;">' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">Batal</button>' +
        '<button type="submit" id="btn-save-respon-tld" class="btn btn-emerald">Kirim Respon</button>' +
      '</div></form>';

    openModal('Kirim Respon Tindak Lanjut', html);
    document.getElementById('form-respon-tld').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-save-respon-tld');
      setButtonLoading(btn, true, 'Mengirim...');
      apiCall('responTindakLanjut', {
        id: item.id,
        responSekolah: document.getElementById('m-res-text').value.trim(),
        buktiUrl: document.getElementById('m-res-url').value.trim()
      })
        .then(function (res) {
          if (!res.ok) {
            showToast(res.error, 'error');
            return;
          }
          showToast(res.message, 'success');
          invalidateCachePrefixes(['tindaklanjut', 'dashboard']);
          closeModal();
          renderTindakLanjutPage(true);
        })
        .catch(function (err) {
          showToast(err.message, 'error');
        })
        .finally(function () {
          setButtonLoading(btn, false, 'Kirim Respon');
        });
    });
  }

  function openVerifTindakModal(item) {
    var html = '<form id="form-verif-tld">' +
      '<p style="margin-top:0;font-size:0.86rem;"><strong>' + escapeHtml(item.namaSekolah) + '</strong><br/>Respon Sekolah: ' + escapeHtml(item.responSekolah || '-') + '</p>' +
      '<div class="form-group"><label>Status Tindak Lanjut *</label><select id="m-ver-status">' +
        buildOptions(['Tuntas', 'Dalam Proses', 'Belum Ditindaklanjuti'], item.status || 'Tuntas') +
      '</select></div>' +
      '<div class="form-group"><label>Catatan Verifikasi Pengawas</label><textarea id="m-ver-cat" rows="2" placeholder="Komentar verifikasi...">' + escapeHtml(item.catatanVerifikasi || '') + '</textarea></div>' +
      '<div class="action-row" style="justify-content:flex-end;">' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">Batal</button>' +
        '<button type="submit" id="btn-save-verif-tld" class="btn btn-emerald">Simpan Verifikasi</button>' +
      '</div></form>';

    openModal('Verifikasi Tindak Lanjut', html);
    document.getElementById('form-verif-tld').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-save-verif-tld');
      setButtonLoading(btn, true, 'Menyimpan...');
      apiCall('verifikasiTindakLanjut', {
        id: item.id,
        status: document.getElementById('m-ver-status').value,
        catatanVerifikasi: document.getElementById('m-ver-cat').value.trim()
      })
        .then(function (res) {
          if (!res.ok) {
            showToast(res.error, 'error');
            return;
          }
          showToast(res.message, 'success');
          invalidateCachePrefixes(['tindaklanjut', 'dashboard']);
          closeModal();
          renderTindakLanjutPage(true);
        })
        .catch(function (err) {
          showToast(err.message, 'error');
        })
        .finally(function () {
          setButtonLoading(btn, false, 'Simpan Verifikasi');
        });
    });
  }

  // ==========================================================================
  // PAGE 7: BERITA ACARA & CETAK LAPORAN PDF
  // ==========================================================================
  function renderBeritaAcaraPage() {
    var container = document.getElementById('main-content');
    var isPengawas = state.user.role === 'Pengawas';
    var selectorHtml = isPengawas
      ? ('<select id="ba-sekolah-select">' + buildSekolahOptionsHtml('') + '</select>')
      : ('<input type="text" disabled value="' + escapeHtml(state.user.namaSekolah || '') + '" />');

    container.innerHTML =
      '<div class="toolbar">' +
        '<div class="toolbar-filters">' +
          selectorHtml +
          '<button type="button" id="btn-load-ba" class="btn btn-primary btn-sm">Muat Pratinjau Berita Acara</button>' +
        '</div>' +
        '<button type="button" id="btn-print-ba" class="btn btn-emerald btn-sm hidden">Cetak / Simpan PDF</button>' +
      '</div>' +
      '<div id="ba-preview-container" class="card"><div class="empty-state">Pilih sekolah lalu klik <strong>Muat Pratinjau Berita Acara</strong> untuk menyiapkan dokumen PDF resmi.</div></div>';

    document.getElementById('btn-load-ba').addEventListener('click', loadBeritaAcaraPreview);
    document.getElementById('btn-print-ba').addEventListener('click', function () {
      window.print();
    });

    if (!isPengawas) {
      loadBeritaAcaraPreview();
    }
  }

  function loadBeritaAcaraPreview() {
    var btn = document.getElementById('btn-load-ba');
    var previewEl = document.getElementById('ba-preview-container');
    var printBtn = document.getElementById('btn-print-ba');
    var isPengawas = state.user.role === 'Pengawas';
    var sekolahId = isPengawas ? document.getElementById('ba-sekolah-select').value : state.user.sekolahId;

    if (!sekolahId) {
      showToast('Pilih sekolah terlebih dahulu.', 'error');
      return;
    }

    setButtonLoading(btn, true, 'Menyiapkan...');
    apiCall('getBeritaAcaraData', { sekolahId: sekolahId })
      .then(function (res) {
        if (!res.ok) {
          showToast(res.error, 'error');
          return;
        }
        var sheetHtml = buildBeritaAcaraHtml(res.data);
        previewEl.innerHTML = '<div class="card-body" style="background:#f1f5f9;">' + sheetHtml + '</div>';
        document.getElementById('print-area').innerHTML = sheetHtml;
        printBtn.classList.remove('hidden');
      })
      .catch(function (err) {
        showToast(err.message, 'error');
      })
      .finally(function () {
        setButtonLoading(btn, false, 'Muat Pratinjau Berita Acara');
      });
  }

  function buildBeritaAcaraHtml(data) {
    var cfg = data.pengaturan || {};
    var sek = data.sekolah || {};
    var supList = data.supervisi || [];
    var dokList = data.dokumen || [];
    var tldList = data.tindakLanjut || [];

    var supRows = supList.length > 0
      ? supList.map(function (s) {
          return '<tr><td>' + escapeHtml(s.tanggal) + '</td><td>' + escapeHtml(s.jenisSupervisi) + '</td><td><strong>' + escapeHtml(String(s.totalSkor)) + ' (' + escapeHtml(s.predikat) + ')</strong></td><td>' + escapeHtml(s.catatanTemuan || '-') + '</td></tr>';
        }).join('')
      : '<tr><td colspan="4">Belum ada data supervisi tercatat.</td></tr>';

    var dokRows = dokList.length > 0
      ? dokList.map(function (d) {
          return '<li>' + escapeHtml(d.judulDokumen) + ' (' + escapeHtml(d.kategori) + ' — ' + escapeHtml(d.statusReview) + ')</li>';
        }).join('')
      : '<li>Belum ada dokumen bukti tercatat.</li>';

    var tldRows = tldList.length > 0
      ? tldList.map(function (t) {
          return '<li>' + escapeHtml(t.uraianRekomendasi) + ' [' + escapeHtml(t.status) + ']</li>';
        }).join('')
      : '<li>Tidak ada rekomendasi terbuka.</li>';

    return '<div class="ba-preview-sheet">' +
      '<div class="ba-kop">' +
        '<h3>' + escapeHtml(cfg.NamaInstansi || 'DINAS PENDIDIKAN') + '</h3>' +
        '<p>Wilayah Binaan: ' + escapeHtml(cfg.WilayahBinaan || '-') + '</p>' +
        '<p style="margin-top:6px;font-weight:700;color:#0f172a;">BERITA ACARA PEMBINAAN &amp; SUPERVISI SEKOLAH</p>' +
      '</div>' +
      '<table class="data-table" style="margin-bottom:16px;">' +
        '<tbody>' +
          '<tr><td style="width:180px;"><strong>Nama Sekolah</strong></td><td>' + escapeHtml(sek.namaSekolah) + ' (NPSN: ' + escapeHtml(sek.npsn) + ')</td></tr>' +
          '<tr><td><strong>Jenjang / Kecamatan</strong></td><td>' + escapeHtml(sek.jenjang + ' / ' + (sek.kecamatan || '-')) + '</td></tr>' +
          '<tr><td><strong>Kepala Sekolah</strong></td><td>' + escapeHtml(sek.kepalaSekolah) + '</td></tr>' +
          '<tr><td><strong>Tanggal Cetak</strong></td><td>' + escapeHtml(data.dicetakPada) + ' WIB</td></tr>' +
        '</tbody>' +
      '</table>' +
      '<h4 style="margin:12px 0 6px 0;">A. Ringkasan Hasil Supervisi &amp; Penilaian</h4>' +
      '<table class="data-table" style="margin-bottom:14px;"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Skor &amp; Predikat</th><th>Catatan Temuan</th></tr></thead><tbody>' + supRows + '</tbody></table>' +
      '<h4 style="margin:12px 0 6px 0;">B. Rekomendasi &amp; Tindak Lanjut Pembinaan</h4>' +
      '<ul style="margin:0 0 14px 18px;font-size:0.86rem;">' + tldRows + '</ul>' +
      '<h4 style="margin:12px 0 6px 0;">C. Lampiran Bukti Foto &amp; Dokumen</h4>' +
      '<ul style="margin:0 0 18px 18px;font-size:0.86rem;">' + dokRows + '</ul>' +
      '<div class="ba-sign-grid">' +
        '<div><div>Kepala Sekolah,</div><div class="ba-sign-space"></div><strong>' + escapeHtml(sek.kepalaSekolah || '........................') + '</strong></div>' +
        '<div><div>Pengawas Sekolah,</div><div class="ba-sign-space"></div><strong>' + escapeHtml(cfg.NamaPengawas || state.user.namaLengkap) + '</strong><div style="font-size:0.8rem;">NIP. ' + escapeHtml(cfg.NIPPengawas || '-') + '</div></div>' +
      '</div>' +
    '</div>';
  }

  // ==========================================================================
  // PAGE 8: PENGATURAN & PROFIL
  // ==========================================================================
  function renderPengaturanPage(forceRefresh) {
    var container = document.getElementById('main-content');
    var isPengawas = state.user.role === 'Pengawas';

    if (!forceRefresh && state.cache.pengaturan && (isPengawas || state.cache.profilSekolah)) {
      drawPengaturanPage(container, state.cache.pengaturan, state.cache.profilSekolah || null, isPengawas);
      return;
    }

    container.innerHTML = renderLoadingBox('Memuat pengaturan...');
    var pCfg = apiCall('getPengaturan', {});
    var pSek = isPengawas ? Promise.resolve(null) : apiCall('getSekolahList', { page: 1, limit: 1 });

    Promise.all([pCfg, pSek])
      .then(function (results) {
        var cfg = (results[0] && results[0].ok) ? results[0].data : {};
        var sekItem = (results[1] && results[1].ok && results[1].data && results[1].data.items && results[1].data.items[0])
          ? results[1].data.items[0]
          : null;
        state.cache.pengaturan = cfg;
        if (sekItem) state.cache.profilSekolah = sekItem;
        drawPengaturanPage(container, cfg, sekItem, isPengawas);
      })
      .catch(function () {
        drawPengaturanPage(container, {}, null, isPengawas);
      });
  }

  function drawPengaturanPage(container, cfg, sekItem, isPengawas) {
    var leftCard = '';
    if (isPengawas) {
      leftCard = '<div class="card"><div class="card-header"><h3 class="card-title">Identitas Pengawas &amp; Kop Berita Acara</h3></div>' +
        '<div class="card-body"><form id="form-pengaturan-instansi">' +
          '<div class="form-group"><label>Nama Instansi / Dinas Pendidikan</label><input type="text" id="cfg-instansi" value="' + escapeHtml(cfg.NamaInstansi || '') + '" /></div>' +
          '<div class="form-group"><label>Nama Pengawas (untuk Kop Laporan)</label><input type="text" id="cfg-pengawas" value="' + escapeHtml(cfg.NamaPengawas || '') + '" /></div>' +
          '<div class="form-grid-2">' +
            '<div class="form-group"><label>NIP Pengawas</label><input type="text" id="cfg-nip" value="' + escapeHtml(cfg.NIPPengawas || '') + '" /></div>' +
            '<div class="form-group"><label>Wilayah Binaan</label><input type="text" id="cfg-wilayah" value="' + escapeHtml(cfg.WilayahBinaan || '') + '" /></div>' +
          '</div>' +
          '<button type="submit" id="btn-save-cfg" class="btn btn-primary">Simpan Identitas Laporan</button>' +
        '</form></div></div>';
    } else if (sekItem) {
      leftCard = '<div class="card"><div class="card-header"><h3 class="card-title">Data Profil Sekolah Binaan</h3></div>' +
        '<div class="card-body"><form id="form-profil-sekolah">' +
          '<div class="form-grid-2">' +
            '<div class="form-group"><label>NPSN *</label><input type="text" id="ps-npsn" required value="' + escapeHtml(sekItem.npsn || '') + '" /></div>' +
            '<div class="form-group"><label>Jenjang *</label><select id="ps-jenjang" required>' + buildOptions(['SD', 'SMP', 'SMA', 'SMK', 'SLB'], sekItem.jenjang || 'SD') + '</select></div>' +
          '</div>' +
          '<div class="form-group"><label>Nama Sekolah *</label><input type="text" id="ps-nama" required value="' + escapeHtml(sekItem.namaSekolah || '') + '" /></div>' +
          '<div class="form-grid-2">' +
            '<div class="form-group"><label>Kepala Sekolah *</label><input type="text" id="ps-kepsek" required value="' + escapeHtml(sekItem.kepalaSekolah || '') + '" /></div>' +
            '<div class="form-group"><label>No. HP / WhatsApp</label><input type="text" id="ps-hp" value="' + escapeHtml(sekItem.noHp || '') + '" /></div>' +
          '</div>' +
          '<div class="form-grid-2">' +
            '<div class="form-group"><label>Kecamatan</label><input type="text" id="ps-kec" value="' + escapeHtml(sekItem.kecamatan || '') + '" /></div>' +
            '<div class="form-group"><label>Alamat</label><input type="text" id="ps-alamat" value="' + escapeHtml(sekItem.alamat || '') + '" /></div>' +
          '</div>' +
          '<div class="form-grid-2">' +
            '<div class="form-group"><label>Jumlah Guru</label><input type="number" id="ps-guru" min="0" value="' + escapeHtml(String(sekItem.jumlahGuru || 0)) + '" /></div>' +
            '<div class="form-group"><label>Jumlah Siswa</label><input type="number" id="ps-siswa" min="0" value="' + escapeHtml(String(sekItem.jumlahSiswa || 0)) + '" /></div>' +
          '</div>' +
          '<button type="submit" id="btn-save-ps" class="btn btn-primary">Simpan Profil Sekolah</button>' +
        '</form></div></div>';
    }

    container.innerHTML =
      '<div class="section-grid-2">' +
        leftCard +
        '<div class="card"><div class="card-header"><h3 class="card-title">Profil Akun &amp; Ganti Password</h3></div>' +
        '<div class="card-body"><form id="form-profil-pass">' +
          '<div class="form-group"><label>Nama Lengkap</label><input type="text" id="prof-nama" required value="' + escapeHtml(state.user.namaLengkap || '') + '" /></div>' +
          '<div class="form-group"><label>Password Lama (isi jika ingin ganti password)</label><input type="password" id="prof-pass-old" /></div>' +
          '<div class="form-group"><label>Password Baru (min. 6 karakter)</label><input type="password" id="prof-pass-new" minlength="6" /></div>' +
          '<button type="submit" id="btn-save-profil" class="btn btn-emerald">Simpan Perubahan Akun</button>' +
        '</form></div></div>' +
      '</div>' +
      '<div class="card"><div class="card-header"><h3 class="card-title">Koneksi Backend Google Apps Script</h3></div>' +
      '<div class="card-body" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
        '<div style="font-size:0.86rem;color:var(--text-secondary);">URL Aktif: <code>' + escapeHtml(state.gasUrl || 'Mode Apps Script Langsung') + '</code></div>' +
        '<button type="button" class="btn btn-outline btn-sm" data-action="open-gas-config">Ubah URL Backend</button>' +
      '</div></div>';

    if (isPengawas && document.getElementById('form-pengaturan-instansi')) {
      document.getElementById('form-pengaturan-instansi').addEventListener('submit', function (e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-cfg');
        setButtonLoading(btn, true, 'Menyimpan...');
        apiCall('savePengaturan', {
          NamaInstansi: document.getElementById('cfg-instansi').value.trim(),
          NamaPengawas: document.getElementById('cfg-pengawas').value.trim(),
          NIPPengawas: document.getElementById('cfg-nip').value.trim(),
          WilayahBinaan: document.getElementById('cfg-wilayah').value.trim()
        })
          .then(function (res) {
            if (!res.ok) { showToast(res.error, 'error'); return; }
            showToast(res.message, 'success');
            invalidateCachePrefixes(['pengaturan']);
          })
          .catch(function (err) { showToast(err.message, 'error'); })
          .finally(function () { setButtonLoading(btn, false, 'Simpan Identitas Laporan'); });
      });
    }

    if (!isPengawas && sekItem && document.getElementById('form-profil-sekolah')) {
      document.getElementById('form-profil-sekolah').addEventListener('submit', function (e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-ps');
        var namaSek = document.getElementById('ps-nama').value.trim();
        setButtonLoading(btn, true, 'Menyimpan...');
        apiCall('saveSekolah', {
          id: sekItem.id,
          npsn: document.getElementById('ps-npsn').value.trim(),
          jenjang: document.getElementById('ps-jenjang').value,
          namaSekolah: namaSek,
          kepalaSekolah: document.getElementById('ps-kepsek').value.trim(),
          noHp: document.getElementById('ps-hp').value.trim(),
          kecamatan: document.getElementById('ps-kec').value.trim(),
          alamat: document.getElementById('ps-alamat').value.trim(),
          jumlahGuru: Number(document.getElementById('ps-guru').value || 0),
          jumlahSiswa: Number(document.getElementById('ps-siswa').value || 0)
        })
          .then(function (res) {
            if (!res.ok) { showToast(res.error, 'error'); return; }
            state.user.namaSekolah = namaSek;
            localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(state.user));
            document.getElementById('topbar-user-role').textContent = 'Sekolah • ' + namaSek;
            invalidateCachePrefixes(['profilSekolah', 'pengaturan']);
            showToast(res.message, 'success');
          })
          .catch(function (err) { showToast(err.message, 'error'); })
          .finally(function () { setButtonLoading(btn, false, 'Simpan Profil Sekolah'); });
      });
    }

    document.getElementById('form-profil-pass').addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = document.getElementById('btn-save-profil');
      var nama = document.getElementById('prof-nama').value.trim();
      setButtonLoading(btn, true, 'Menyimpan...');
      apiCall('updateProfilPassword', {
        namaLengkap: nama,
        passwordLama: document.getElementById('prof-pass-old').value,
        passwordBaru: document.getElementById('prof-pass-new').value
      })
        .then(function (res) {
          if (!res.ok) { showToast(res.error, 'error'); return; }
          state.user.namaLengkap = nama;
          localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(state.user));
          document.getElementById('topbar-user-name').textContent = nama;
          document.getElementById('prof-pass-old').value = '';
          document.getElementById('prof-pass-new').value = '';
          showToast(res.message, 'success');
        })
        .catch(function (err) { showToast(err.message, 'error'); })
        .finally(function () { setButtonLoading(btn, false, 'Simpan Perubahan Akun'); });
    });
  }

  // ==========================================================================
  // DELEGATED ACTIONS (Safe Dynamic Event Binding)
  // ==========================================================================
  function handleDelegatedClick(e) {
    var target = e.target.closest('[data-action]');
    if (!target) return;

    var action = target.getAttribute('data-action');
    var id = target.getAttribute('data-id');

    switch (action) {
      case 'close-modal':
        closeModal();
        break;
      case 'open-gas-config':
        openBackendConfigModal();
        break;
      case 'go-page':
        navigateTo(id);
        break;
      case 'paginate':
        handlePaginationClick(target);
        break;
      case 'filter-sekolah-tab':
        state.filters.sekolah.status = id;
        state.filters.sekolah.page = 1;
        renderSekolahPage(false);
        break;
      case 'add-sekolah':
        openSekolahModal(null);
        break;
      case 'edit-sekolah':
        openSekolahModal(state.lastItemsMap.sekolah && state.lastItemsMap.sekolah[id]);
        break;
      case 'approve-sekolah':
        confirmDialog('Setujui Pendaftaran Sekolah?', 'Sekolah ini akan diaktifkan dan langsung dapat login ke portal.', function () {
          executeVerifikasiSekolah(id, 'Aktif');
        });
        break;
      case 'reject-sekolah':
        confirmDialog('Tolak Pendaftaran Sekolah?', 'Akun sekolah akan ditolak dan tidak dapat login.', function () {
          executeVerifikasiSekolah(id, 'Ditolak');
        });
        break;
      case 'delete-sekolah':
        confirmDialog('Hapus Data Sekolah?', 'Data sekolah dihapus dan akun loginnya dinonaktifkan.', function () {
          deleteEntity('deleteSekolah', id, ['sekolah', 'dashboard'], function () {
            loadSekolahOptions();
            renderSekolahPage(true);
          });
        });
        break;
      case 'add-jadwal':
        openJadwalModal(null);
        break;
      case 'edit-jadwal':
        openJadwalModal(state.lastItemsMap.jadwal && state.lastItemsMap.jadwal[id]);
        break;
      case 'kesiapan-jadwal':
        openKesiapanModal(state.lastItemsMap.jadwal && state.lastItemsMap.jadwal[id]);
        break;
      case 'delete-jadwal':
        confirmDialog('Hapus Jadwal Kunjungan?', 'Agenda kunjungan ini akan dihapus permanen.', function () {
          deleteEntity('deleteJadwal', id, ['jadwal', 'dashboard'], function () { renderJadwalPage(true); });
        });
        break;
      case 'add-supervisi':
        openSupervisiModal();
        break;
      case 'detail-supervisi':
        openDetailSupervisiModal(state.lastItemsMap.supervisi && state.lastItemsMap.supervisi[id]);
        break;
      case 'delete-supervisi':
        confirmDialog('Hapus Hasil Supervisi?', 'Data nilai supervisi ini akan dihapus.', function () {
          deleteEntity('deleteSupervisi', id, ['supervisi', 'dashboard'], function () { renderSupervisiPage(true); });
        });
        break;
      case 'add-dokumen':
        openUploadDokumenModal();
        break;
      case 'upload-perencanaan':
        openUploadPerencanaanModal(target.getAttribute('data-sekolah') || '', target.getAttribute('data-kat') || 'Rapor Pendidikan');
        break;
      case 'filter-prc-quick':
        state.filters.perencanaan.statusKelengkapan = (state.filters.perencanaan.statusKelengkapan === id) ? '' : id;
        state.filters.perencanaan.page = 1;
        renderPerencanaanPage(false);
        break;
      case 'review-dokumen':
        var revItem = (state.lastItemsMap.dokumen && state.lastItemsMap.dokumen[id]) ||
          (state.lastItemsMap.perencanaanDocs && state.lastItemsMap.perencanaanDocs[id]);
        if (revItem) openReviewDokumenModal(revItem);
        break;
      case 'delete-dokumen':
        confirmDialog('Hapus Dokumen Ini?', 'File di Google Drive juga akan dipindahkan ke tempat sampah.', function () {
          deleteEntity('deleteDokumen', id, ['dokumen', 'perencanaan', 'dashboard'], function () {
            if (state.currentPage === 'perencanaan') {
              renderPerencanaanPage(true);
            } else {
              renderDokumenPage(true);
            }
          });
        });
        break;
      case 'add-tindak':
        openAddTindakModal();
        break;
      case 'respon-tindak':
        openResponTindakModal(state.lastItemsMap.tindaklanjut && state.lastItemsMap.tindaklanjut[id]);
        break;
      case 'verif-tindak':
        openVerifTindakModal(state.lastItemsMap.tindaklanjut && state.lastItemsMap.tindaklanjut[id]);
        break;
      case 'delete-tindak':
        confirmDialog('Hapus Item Tindak Lanjut?', 'Catatan pembinaan ini akan dihapus.', function () {
          deleteEntity('deleteTindakLanjut', id, ['tindaklanjut', 'dashboard'], function () { renderTindakLanjutPage(true); });
        });
        break;
    }
  }

  function executeVerifikasiSekolah(sekolahId, keputusan) {
    apiCall('verifikasiSekolah', { sekolahId: sekolahId, keputusan: keputusan })
      .then(function (res) {
        if (!res.ok) { showToast(res.error, 'error'); return; }
        showToast(res.message, 'success');
        invalidateCachePrefixes(['sekolah', 'dashboard']);
        loadSekolahOptions();
        renderSekolahPage(true);
      })
      .catch(function (err) { showToast(err.message, 'error'); });
  }

  function deleteEntity(actionName, id, cachePrefixes, onDone) {
    apiCall(actionName, { id: id })
      .then(function (res) {
        if (!res.ok) { showToast(res.error, 'error'); return; }
        showToast(res.message, 'success');
        invalidateCachePrefixes(cachePrefixes);
        if (onDone) onDone();
      })
      .catch(function (err) { showToast(err.message, 'error'); });
  }

  function handlePaginationClick(btn) {
    var moduleName = btn.getAttribute('data-module');
    var page = Number(btn.getAttribute('data-id') || 1);
    if (!state.filters[moduleName]) return;
    state.filters[moduleName].page = page;
    navigateTo(moduleName, false);
  }

  // ==========================================================================
  // UI HELPERS (Modal, Custom Confirm, Toast, Badges, Pagination)
  // ==========================================================================
  function openModal(title, bodyHtml) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
  }

  function confirmDialog(title, message, onConfirm) {
    var html = '<p style="margin-top:0;color:var(--text-secondary);">' + escapeHtml(message) + '</p>' +
      '<div class="action-row" style="justify-content:flex-end;">' +
        '<button type="button" class="btn btn-ghost" data-action="close-modal">Batal</button>' +
        '<button type="button" id="btn-confirm-yes" class="btn btn-danger">Ya, Lanjutkan</button>' +
      '</div>';
    openModal(title, html);
    document.getElementById('btn-confirm-yes').addEventListener('click', function () {
      closeModal();
      if (onConfirm) onConfirm();
    });
  }

  function showToast(msg, type) {
    var container = document.getElementById('toast-container');
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 4200);
  }

  function setButtonLoading(btn, isLoading, textLabel) {
    if (!btn) return;
    btn.disabled = isLoading;
    var span = btn.querySelector('span');
    if (span) {
      span.textContent = textLabel;
    } else {
      btn.textContent = textLabel;
    }
  }

  function renderStatusBadge(status) {
    var cls = 'badge-slate';
    if (status === 'Aktif' || status === 'Selesai' || status === 'Diterima' || status === 'Tuntas' || status === 'Amat Baik') {
      cls = 'badge-emerald';
    } else if (status === 'Terjadwal' || status === 'Berlangsung' || status === 'Baik' || status === 'Dalam Proses') {
      cls = 'badge-sky';
    } else if (status === 'Pending' || status === 'Menunggu Review' || status === 'Cukup' || status === 'Belum Ditindaklanjuti') {
      cls = 'badge-amber';
    } else if (status === 'Ditolak' || status === 'Nonaktif' || status === 'Dibatalkan' || status === 'Perlu Revisi' || status === 'Kurang') {
      cls = 'badge-rose';
    }
    return '<span class="badge ' + cls + '">' + escapeHtml(status || '-') + '</span>';
  }

  function renderPaginationBar(moduleName, pageData) {
    var page = pageData.page || 1;
    var totalPages = pageData.totalPages || 1;
    var total = pageData.total || 0;
    var prevDisabled = page <= 1 ? ' disabled' : '';
    var nextDisabled = page >= totalPages ? ' disabled' : '';

    return '<div class="pagination-bar">' +
      '<span>Menampilkan halaman <strong>' + page + '</strong> dari <strong>' + totalPages + '</strong> (Total ' + total + ' data)</span>' +
      '<div class="action-row">' +
        '<button type="button" class="btn btn-xs btn-outline" data-action="paginate" data-module="' + moduleName + '" data-id="' + (page - 1) + '"' + prevDisabled + '>Sebelumnya</button>' +
        '<button type="button" class="btn btn-xs btn-outline" data-action="paginate" data-module="' + moduleName + '" data-id="' + (page + 1) + '"' + nextDisabled + '>Berikutnya</button>' +
      '</div></div>';
  }

  function buildSekolahOptionsHtml(selectedId) {
    var html = '<option value="">-- Pilih Sekolah Binaan --</option>';
    for (var i = 0; i < state.sekolahOptions.length; i++) {
      var s = state.sekolahOptions[i];
      var sel = s.id === selectedId ? ' selected' : '';
      html += '<option value="' + escapeHtml(s.id) + '"' + sel + '>' + escapeHtml(s.namaSekolah + ' (' + s.jenjang + ')') + '</option>';
    }
    return html;
  }

  function buildOptions(arr, selectedVal) {
    var out = '';
    for (var i = 0; i < arr.length; i++) {
      var sel = arr[i] === selectedVal ? ' selected' : '';
      out += '<option value="' + escapeHtml(arr[i]) + '"' + sel + '>' + escapeHtml(arr[i]) + '</option>';
    }
    return out;
  }

  function renderLoadingBox(msg) {
    return '<div class="card"><div class="empty-state">' + escapeHtml(msg) + '</div></div>';
  }

  function renderErrorBox(msg) {
    return '<div class="card"><div class="empty-state" style="color:var(--rose-600);">' + escapeHtml(msg || 'Gagal memuat data.') + '</div></div>';
  }

  function indexById(arr) {
    var map = {};
    for (var i = 0; i < arr.length; i++) {
      map[arr[i].id] = arr[i];
    }
    return map;
  }

  function safeJsonParse(str, fallback) {
    if (!str) return fallback;
    try {
      return JSON.parse(str);
    } catch (e) {
      return fallback;
    }
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
})();
