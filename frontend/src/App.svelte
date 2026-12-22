<script>
  import { onMount } from 'svelte';
  import { api } from './lib/api.js';

  let mode = 'admin';
  let activeView = 'dashboard';
  let rooms = [];
  let tenants = [];
  let bills = [];
  let complaints = [];
  let isLoading = true;
  let isSaving = false;
  let pageError = '';
  let notice = '';
  let searchText = '';
  let activeModal = '';
  let editingId = null;
  let form = {};
  let selectedTenantId = '';
  let residentComplaint = { title: '', description: '' };

  const navigation = [
    { id: 'dashboard', label: 'Dashboard', icon: '▦' },
    { id: 'rooms', label: 'Data Kamar', icon: '⌂' },
    { id: 'tenants', label: 'Data Penghuni', icon: '♙' },
    { id: 'bills', label: 'Tagihan', icon: '▤' },
    { id: 'complaints', label: 'Komplain', icon: '✉' },
    { id: 'reports', label: 'Laporan', icon: '▥' }
  ];

  const titles = {
    dashboard: ['Dashboard', 'Ringkasan kondisi kos-kosan hari ini.'],
    rooms: ['Data Kamar', 'Atur informasi kamar dan status ketersediaannya.'],
    tenants: ['Data Penghuni', 'Kelola informasi penghuni yang sedang menyewa.'],
    bills: ['Tagihan', 'Buat dan pantau tagihan pembayaran bulanan.'],
    complaints: ['Komplain', 'Pantau keluhan fasilitas dari para penghuni.'],
    reports: ['Laporan', 'Ringkasan pembayaran dan kondisi kamar.']
  };

  onMount(() => {
    loadAll();
  });

  $: currentTenant = tenants.find((tenant) => Number(tenant.id) === Number(selectedTenantId)) || tenants[0] || null;
  $: currentTenantBills = currentTenant
    ? bills.filter((bill) => Number(bill.tenant_id) === Number(currentTenant.id))
    : [];
  $: currentTenantComplaints = currentTenant
    ? complaints.filter((complaint) => Number(complaint.tenant_id) === Number(currentTenant.id))
    : [];
  $: availableRooms = rooms.filter((room) => room.status === 'Kosong');
  $: occupiedRooms = rooms.filter((room) => room.status === 'Terisi');
  $: repairRooms = rooms.filter((room) => room.status === 'Perbaikan');
  $: unpaidBills = bills.filter((bill) => bill.status === 'Belum Lunas');
  $: paidBills = bills.filter((bill) => bill.status === 'Lunas');
  $: paidTotal = paidBills.reduce((total, bill) => total + Number(bill.amount || 0), 0);
  $: unpaidTotal = unpaidBills.reduce((total, bill) => total + Number(bill.amount || 0), 0);
  $: openComplaints = complaints.filter((complaint) => complaint.status !== 'Selesai');
  $: filteredRooms = rooms.filter((room) => matchesSearch(`${room.room_number} ${room.room_type} ${room.status}`));
  $: filteredTenants = tenants.filter((tenant) => matchesSearch(`${tenant.name} ${tenant.phone} ${tenant.room_number || ''}`));
  $: filteredBills = bills.filter((bill) => matchesSearch(`${bill.tenant_name || ''} ${bill.period} ${bill.status} ${bill.room_number || ''}`));
  $: filteredComplaints = complaints.filter((complaint) => matchesSearch(`${complaint.title} ${complaint.tenant_name || ''} ${complaint.room_number || ''} ${complaint.status}`));

  function matchesSearch(value) {
    const query = searchText.trim().toLowerCase();
    return !query || value.toLowerCase().includes(query);
  }

  function money(value) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency', currency: 'IDR', maximumFractionDigits: 0
    }).format(Number(value || 0));
  }

  function showNotice(message) {
    notice = message;
    pageError = '';
    window.setTimeout(() => {
      if (notice === message) notice = '';
    }, 3500);
  }

  async function loadAll() {
    isLoading = true;
    pageError = '';
    try {
      const [roomData, tenantData, billData, complaintData] = await Promise.all([
        api.rooms.list(), api.tenants.list(), api.bills.list(), api.complaints.list()
      ]);
      rooms = roomData;
      tenants = tenantData;
      bills = billData;
      complaints = complaintData;
      if (!tenants.some((tenant) => Number(tenant.id) === Number(selectedTenantId))) {
        selectedTenantId = tenants[0]?.id ?? '';
      }
    } catch (error) {
      pageError = error.message;
    } finally {
      isLoading = false;
    }
  }

  function openForm(type, item = null) {
    editingId = item?.id ?? null;
    activeModal = type;
    if (type === 'room') {
      form = item
        ? { room_number: item.room_number, room_type: item.room_type, price: item.price, status: item.status, facilities: item.facilities || '' }
        : { room_number: '', room_type: 'Standard', price: 750000, status: 'Kosong', facilities: '' };
    } else if (type === 'tenant') {
      form = item
        ? { name: item.name, phone: item.phone, room_id: String(item.room_id || ''), start_date: item.start_date }
        : { name: '', phone: '', room_id: String(availableRooms[0]?.id || ''), start_date: new Date().toISOString().slice(0, 10) };
    } else if (type === 'bill') {
      form = item
        ? { tenant_id: String(item.tenant_id || ''), period: item.period, amount: item.amount, due_date: item.due_date, status: item.status }
        : { tenant_id: String(tenants[0]?.id || ''), period: new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date()), amount: 750000, due_date: new Date().toISOString().slice(0, 10), status: 'Belum Lunas' };
    } else if (type === 'complaint') {
      form = item
        ? { tenant_id: String(item.tenant_id || ''), title: item.title, description: item.description, status: item.status }
        : { tenant_id: String(tenants[0]?.id || ''), title: '', description: '', status: 'Baru' };
    }
  }

  function closeForm() {
    activeModal = '';
    editingId = null;
    form = {};
  }

  async function saveRecord(event) {
    event.preventDefault();
    isSaving = true;
    pageError = '';
    try {
      let payload;
      if (activeModal === 'room') {
        payload = {
          room_number: form.room_number,
          room_type: form.room_type,
          price: Number(form.price),
          status: form.status,
          facilities: form.facilities || ''
        };
      } else if (activeModal === 'tenant') {
        payload = {
          name: form.name,
          phone: form.phone,
          room_id: Number(form.room_id),
          start_date: form.start_date
        };
      } else if (activeModal === 'bill') {
        payload = {
          tenant_id: Number(form.tenant_id),
          period: form.period,
          amount: Number(form.amount),
          due_date: form.due_date,
          status: form.status
        };
      } else {
        payload = {
          tenant_id: Number(form.tenant_id),
          title: form.title,
          description: form.description,
          status: form.status
        };
      }

      const resource = activeModal === 'room' ? api.rooms
        : activeModal === 'tenant' ? api.tenants
        : activeModal === 'bill' ? api.bills : api.complaints;
      if (editingId) await resource.update(editingId, payload);
      else await resource.create(payload);

      const message = editingId ? 'Data berhasil diperbarui.' : 'Data baru berhasil ditambahkan.';
      closeForm();
      await loadAll();
      showNotice(message);
    } catch (error) {
      pageError = error.message;
    } finally {
      isSaving = false;
    }
  }

  async function deleteRecord(type, item) {
    const labels = { room: 'kamar', tenant: 'penghuni', bill: 'tagihan', complaint: 'komplain' };
    if (!window.confirm(`Yakin ingin menghapus data ${labels[type]} ini?`)) return;
    pageError = '';
    try {
      const resource = type === 'room' ? api.rooms
        : type === 'tenant' ? api.tenants
        : type === 'bill' ? api.bills : api.complaints;
      await resource.remove(item.id);
      await loadAll();
      showNotice(`Data ${labels[type]} berhasil dihapus.`);
    } catch (error) {
      pageError = error.message;
    }
  }

  async function markBillPaid(bill) {
    if (!window.confirm(`Tandai tagihan ${bill.period} milik ${bill.tenant_name} sebagai Lunas? Ini hanya simulasi pencatatan pembayaran.`)) return;
    try {
      await api.bills.update(bill.id, {
        tenant_id: Number(bill.tenant_id),
        period: bill.period,
        amount: Number(bill.amount),
        due_date: bill.due_date,
        status: 'Lunas'
      });
      await loadAll();
      showNotice('Status tagihan diperbarui menjadi Lunas (simulasi).');
    } catch (error) {
      pageError = error.message;
    }
  }

  async function sendResidentComplaint(event) {
    event.preventDefault();
    if (!currentTenant) return;
    try {
      await api.complaints.create({
        tenant_id: Number(currentTenant.id),
        title: residentComplaint.title,
        description: residentComplaint.description
      });
      residentComplaint = { title: '', description: '' };
      await loadAll();
      showNotice('Komplain berhasil dikirim kepada pengelola.');
    } catch (error) {
      pageError = error.message;
    }
  }

  function setView(view) {
    activeView = view;
    searchText = '';
    pageError = '';
  }
</script>

<svelte:head>
  <title>KosSync | Sistem Informasi Manajemen Kos</title>
  <meta name="description" content="Aplikasi manajemen kamar, penghuni, tagihan, dan komplain KosSync." />
</svelte:head>

{#if mode === 'admin'}
  <div class="app-layout">
    <aside class="sidebar">
      <div class="brand-lockup">
        <div class="brand-mark">⌂</div>
        <div><div class="brand-name">KosSync</div><div class="brand-caption">MANAJEMEN KOS TERPADU</div></div>
      </div>

      <div class="sidebar-label">MENU UTAMA</div>
      <nav class="side-nav" aria-label="Navigasi utama">
        {#each navigation as item}
          <button class:active={activeView === item.id} class="nav-link" on:click={() => setView(item.id)}>
            <span class="nav-icon">{item.icon}</span><span>{item.label}</span>
          </button>
        {/each}
      </nav>

      <div class="sidebar-bottom">
        <div class="help-card"><div class="help-symbol">?</div><strong>Butuh bantuan?</strong><p>Kelola data kos dengan lebih mudah bersama KosSync.</p></div>
        <div class="profile-line"><div class="avatar">A</div><div><strong>Admin Kos</strong><span>Pemilik / Pengelola</span></div><span class="profile-dots">•••</span></div>
      </div>
    </aside>

    <main class="main-area">
      <header class="topbar">
        <div class="breadcrumb">KosSync <span>/</span> <strong>{titles[activeView][0]}</strong></div>
        <div class="topbar-actions">
          <span class="connection-pill"><i></i> Sistem lokal aktif</span>
          <button class="role-switch" on:click={() => { mode = 'resident'; pageError = ''; }}>Lihat sebagai Penghuni <span>↗</span></button>
        </div>
      </header>

      <section class="page-content">
        <div class="page-heading">
          <div><p class="eyebrow">PANEL ADMINISTRATOR</p><h1>{titles[activeView][0]}</h1><p class="page-subtitle">{titles[activeView][1]}</p></div>
          {#if activeView !== 'dashboard' && activeView !== 'reports'}
            <button class="primary-button" on:click={() => openForm(activeView === 'rooms' ? 'room' : activeView === 'tenants' ? 'tenant' : activeView === 'bills' ? 'bill' : 'complaint')}>
              <span>＋</span> Tambah Data
            </button>
          {/if}
        </div>

        {#if notice}<div class="notice-banner"><span>✓</span>{notice}<button on:click={() => notice = ''}>×</button></div>{/if}
        {#if pageError}<div class="error-banner"><span>!</span><div><strong>Terjadi kendala</strong><p>{pageError}</p></div><button on:click={() => pageError = ''}>×</button></div>{/if}

        {#if isLoading}
          <div class="loading-panel"><div class="spinner"></div><span>Mengambil data dari database...</span></div>
        {:else if activeView === 'dashboard'}
          <div class="welcome-strip"><div><span class="welcome-kicker">RINGKASAN PENGELOLAAN</span><h2>Selamat datang di KosSync 👋</h2><p>Pantau operasional kos Anda melalui satu dashboard terpadu.</p></div><div class="welcome-date">{new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(new Date())}</div></div>

          <div class="stats-grid">
            <article class="stat-card"><div class="stat-icon icon-blue">⌂</div><div class="stat-label">Total Kamar</div><div class="stat-value">{rooms.length}</div><div class="stat-note">Seluruh kamar terdaftar</div></article>
            <article class="stat-card"><div class="stat-icon icon-green">✓</div><div class="stat-label">Kamar Terisi</div><div class="stat-value">{occupiedRooms.length}</div><div class="stat-note">Sedang ditempati penghuni</div></article>
            <article class="stat-card"><div class="stat-icon icon-cyan">＋</div><div class="stat-label">Kamar Kosong</div><div class="stat-value">{availableRooms.length}</div><div class="stat-note">Siap disewakan</div></article>
            <article class="stat-card"><div class="stat-icon icon-amber">▤</div><div class="stat-label">Belum Lunas</div><div class="stat-value">{unpaidBills.length}</div><div class="stat-note">Total {money(unpaidTotal)}</div></article>
          </div>

          <div class="dashboard-grid">
            <section class="panel occupancy-panel">
              <div class="panel-heading"><div><h3>Ringkasan Kamar</h3><p>Status ketersediaan kamar kos</p></div><button class="text-button" on:click={() => setView('rooms')}>Lihat semua ↗</button></div>
              <div class="occupancy-total"><strong>{rooms.length ? Math.round((occupiedRooms.length / rooms.length) * 100) : 0}%</strong><span>tingkat hunian</span></div>
              <div class="occupancy-track"><div class="occupancy-fill" style={`width:${rooms.length ? (occupiedRooms.length / rooms.length) * 100 : 0}%`}></div></div>
              <div class="legend-row"><span><i class="dot dot-occupied"></i> Terisi <b>{occupiedRooms.length}</b></span><span><i class="dot dot-empty"></i> Kosong <b>{availableRooms.length}</b></span><span><i class="dot dot-repair"></i> Perbaikan <b>{repairRooms.length}</b></span></div>
              <div class="mini-room-grid">
                {#each rooms.slice(0, 8) as room}
                  <div class="mini-room"><span>{room.room_number}</span><b class:room-occupied={room.status === 'Terisi'} class:room-empty={room.status === 'Kosong'} class:room-repair={room.status === 'Perbaikan'}>{room.status}</b></div>
                {/each}
              </div>
            </section>

            <section class="panel income-panel">
              <div class="panel-heading"><div><h3>Ringkasan Pembayaran</h3><p>Akumulasi data pada sistem</p></div><span class="small-badge">Semua periode</span></div>
              <div class="income-total">{money(paidTotal)}</div><p class="income-caption">Total tagihan berstatus lunas</p>
              <div class="income-divider"></div>
              <div class="income-row"><span><i class="dot dot-paid"></i> Tagihan lunas</span><strong>{paidBills.length} transaksi</strong></div>
              <div class="income-row"><span><i class="dot dot-unpaid"></i> Belum lunas</span><strong>{unpaidBills.length} tagihan</strong></div>
              <div class="income-row"><span><i class="dot dot-complaint"></i> Komplain aktif</span><strong>{openComplaints.length} komplain</strong></div>
            </section>
          </div>

          <section class="panel table-panel">
            <div class="panel-heading"><div><h3>Tagihan Terbaru</h3><p>Daftar tagihan yang tercatat dalam sistem</p></div><button class="text-button" on:click={() => setView('bills')}>Lihat semua ↗</button></div>
            <div class="table-wrap"><table><thead><tr><th>Penghuni</th><th>Kamar</th><th>Periode</th><th>Nominal</th><th>Status</th></tr></thead><tbody>
              {#each bills.slice(0, 5) as bill}<tr><td class="primary-cell">{bill.tenant_name || 'Penghuni dihapus'}</td><td>{bill.room_number || '—'}</td><td>{bill.period}</td><td>{money(bill.amount)}</td><td><span class:badge-paid={bill.status === 'Lunas'} class:badge-unpaid={bill.status === 'Belum Lunas'} class="status-badge">{bill.status}</span></td></tr>{:else}<tr><td colspan="5" class="empty-cell">Belum ada data tagihan.</td></tr>{/each}
            </tbody></table></div>
          </section>

        {:else if activeView === 'rooms'}
          <div class="toolbar"><div class="search-box"><span>⌕</span><input bind:value={searchText} placeholder="Cari nomor atau tipe kamar..." /></div><span class="result-count">{filteredRooms.length} kamar ditemukan</span></div>
          <section class="panel table-panel"><div class="table-wrap"><table><thead><tr><th>Nomor Kamar</th><th>Tipe</th><th>Harga / Bulan</th><th>Fasilitas</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
            {#each filteredRooms as room}<tr><td class="primary-cell">{room.room_number}</td><td>{room.room_type}</td><td>{money(room.price)}</td><td class="facility-cell">{room.facilities || '—'}</td><td><span class:badge-available={room.status === 'Kosong'} class:badge-occupied={room.status === 'Terisi'} class:badge-repair={room.status === 'Perbaikan'} class="status-badge">{room.status}</span></td><td><div class="action-group"><button class="icon-button" title="Edit" on:click={() => openForm('room', room)}>✎</button><button class="icon-button danger-action" title="Hapus" on:click={() => deleteRecord('room', room)}>⌫</button></div></td></tr>{:else}<tr><td colspan="6" class="empty-cell">Data kamar tidak ditemukan.</td></tr>{/each}
          </tbody></table></div></section>

        {:else if activeView === 'tenants'}
          <div class="toolbar"><div class="search-box"><span>⌕</span><input bind:value={searchText} placeholder="Cari nama, telepon, atau kamar..." /></div><span class="result-count">{filteredTenants.length} penghuni ditemukan</span></div>
          <section class="panel table-panel"><div class="table-wrap"><table><thead><tr><th>Nama Penghuni</th><th>Nomor Telepon</th><th>Kamar</th><th>Tanggal Mulai</th><th>Aksi</th></tr></thead><tbody>
            {#each filteredTenants as tenant}<tr><td class="primary-cell">{tenant.name}</td><td>{tenant.phone}</td><td><span class="room-chip">{tenant.room_number || 'Belum ada kamar'}</span></td><td>{tenant.start_date}</td><td><div class="action-group"><button class="icon-button" title="Edit" on:click={() => openForm('tenant', tenant)}>✎</button><button class="icon-button danger-action" title="Hapus" on:click={() => deleteRecord('tenant', tenant)}>⌫</button></div></td></tr>{:else}<tr><td colspan="5" class="empty-cell">Data penghuni tidak ditemukan.</td></tr>{/each}
          </tbody></table></div></section>

        {:else if activeView === 'bills'}
          <div class="toolbar"><div class="search-box"><span>⌕</span><input bind:value={searchText} placeholder="Cari penghuni, periode, atau status..." /></div><span class="result-count">{filteredBills.length} tagihan ditemukan</span></div>
          <section class="panel table-panel"><div class="table-wrap"><table><thead><tr><th>Penghuni</th><th>Kamar</th><th>Periode</th><th>Nominal</th><th>Jatuh Tempo</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
            {#each filteredBills as bill}<tr><td class="primary-cell">{bill.tenant_name || 'Penghuni dihapus'}</td><td>{bill.room_number || '—'}</td><td>{bill.period}</td><td>{money(bill.amount)}</td><td>{bill.due_date}</td><td><span class:badge-paid={bill.status === 'Lunas'} class:badge-unpaid={bill.status === 'Belum Lunas'} class="status-badge">{bill.status}</span></td><td><div class="action-group">{#if bill.status === 'Belum Lunas'}<button class="small-action" on:click={() => markBillPaid(bill)}>Lunasi*</button>{/if}<button class="icon-button" title="Edit" on:click={() => openForm('bill', bill)}>✎</button><button class="icon-button danger-action" title="Hapus" on:click={() => deleteRecord('bill', bill)}>⌫</button></div></td></tr>{:else}<tr><td colspan="7" class="empty-cell">Data tagihan tidak ditemukan.</td></tr>{/each}
          </tbody></table></div><p class="table-footnote">* Tombol Lunasi hanya simulasi perubahan status, bukan transaksi pembayaran nyata.</p></section>

        {:else if activeView === 'complaints'}
          <div class="toolbar"><div class="search-box"><span>⌕</span><input bind:value={searchText} placeholder="Cari judul, penghuni, atau status..." /></div><span class="result-count">{filteredComplaints.length} komplain ditemukan</span></div>
          <section class="panel table-panel"><div class="table-wrap"><table><thead><tr><th>Judul Komplain</th><th>Penghuni</th><th>Kamar</th><th>Tanggal</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
            {#each filteredComplaints as complaint}<tr><td><div class="primary-cell">{complaint.title}</div><div class="secondary-cell">{complaint.description}</div></td><td>{complaint.tenant_name || 'Penghuni dihapus'}</td><td>{complaint.room_number || '—'}</td><td>{complaint.created_at}</td><td><span class:badge-new={complaint.status === 'Baru'} class:badge-progress={complaint.status === 'Diproses'} class:badge-done={complaint.status === 'Selesai'} class="status-badge">{complaint.status}</span></td><td><div class="action-group"><button class="icon-button" title="Edit status/detail" on:click={() => openForm('complaint', complaint)}>✎</button><button class="icon-button danger-action" title="Hapus" on:click={() => deleteRecord('complaint', complaint)}>⌫</button></div></td></tr>{:else}<tr><td colspan="6" class="empty-cell">Belum ada komplain.</td></tr>{/each}
          </tbody></table></div></section>

        {:else if activeView === 'reports'}
          <div class="report-grid">
            <article class="report-card"><span>Total Pendapatan Tercatat</span><strong>{money(paidTotal)}</strong><small>Jumlah tagihan yang berstatus lunas</small></article>
            <article class="report-card"><span>Total Piutang / Belum Lunas</span><strong>{money(unpaidTotal)}</strong><small>Jumlah tagihan yang belum lunas</small></article>
            <article class="report-card"><span>Total Penghuni</span><strong>{tenants.length}</strong><small>Penghuni yang terdaftar saat ini</small></article>
            <article class="report-card"><span>Tingkat Hunian</span><strong>{rooms.length ? Math.round((occupiedRooms.length / rooms.length) * 100) : 0}%</strong><small>{occupiedRooms.length} dari {rooms.length} kamar terisi</small></article>
          </div>
          <section class="panel table-panel"><div class="panel-heading"><div><h3>Rekap Status Tagihan</h3><p>Rincian data berdasarkan status pembayaran</p></div></div><div class="table-wrap"><table><thead><tr><th>Keterangan</th><th>Jumlah Tagihan</th><th>Total Nominal</th></tr></thead><tbody><tr><td>Lunas</td><td>{paidBills.length}</td><td>{money(paidTotal)}</td></tr><tr><td>Belum Lunas</td><td>{unpaidBills.length}</td><td>{money(unpaidTotal)}</td></tr><tr class="total-row"><td>Total</td><td>{bills.length}</td><td>{money(paidTotal + unpaidTotal)}</td></tr></tbody></table></div></section>
          <p class="table-footnote">Laporan dihitung dari seluruh data tagihan yang tersimpan di database lokal. Data contoh awal dapat diganti dengan data pengujian Anda.</p>
        {/if}
      </section>
      <footer class="footer-line"><span>© 2026 KosSync · Sistem Informasi Manajemen Kos-kosan</span><span>Prototype UAS Pemrograman Web Lanjut</span></footer>
    </main>
  </div>
{:else}
  <main class="resident-shell">
    <header class="resident-topbar"><div class="brand-lockup"><div class="brand-mark">⌂</div><div><div class="brand-name">KosSync</div><div class="brand-caption">PORTAL PENGHUNI</div></div></div><button class="role-switch" on:click={() => { mode = 'admin'; pageError = ''; }}>Kembali ke Admin ↗</button></header>
    <section class="resident-content">
      <div class="resident-heading"><div><p class="eyebrow">PORTAL PENGHUNI</p><h1>Halo, {currentTenant?.name || 'Penghuni'}! 👋</h1><p class="page-subtitle">Informasi kamar dan administrasi kos Anda.</p></div><div class="resident-avatar">{(currentTenant?.name || 'P').charAt(0).toUpperCase()}</div></div>
      {#if tenants.length > 1}
        <div class="resident-selector"><label for="tenant-select">Mode demo – pilih data penghuni</label><select id="tenant-select" bind:value={selectedTenantId}>{#each tenants as tenant}<option value={tenant.id}>{tenant.name} · {tenant.room_number || 'Tanpa kamar'}</option>{/each}</select></div>
      {/if}
      {#if notice}<div class="notice-banner"><span>✓</span>{notice}<button on:click={() => notice = ''}>×</button></div>{/if}
      {#if pageError}<div class="error-banner"><span>!</span><div><strong>Terjadi kendala</strong><p>{pageError}</p></div><button on:click={() => pageError = ''}>×</button></div>{/if}
      {#if isLoading}<div class="loading-panel"><div class="spinner"></div><span>Memuat informasi Anda...</span></div>
      {:else if currentTenant}
        <section class="resident-room-card"><div><span class="welcome-kicker">INFORMASI KAMAR</span><h2>Kamar {currentTenant.room_number || 'Belum ditentukan'}</h2><p>{currentTenant.room_type || 'Informasi tipe kamar belum tersedia'}</p></div><div class="room-house-icon">⌂</div><div class="resident-room-meta"><div><span>Nama penghuni</span><strong>{currentTenant.name}</strong></div><div><span>Nomor telepon</span><strong>{currentTenant.phone}</strong></div><div><span>Tanggal mulai sewa</span><strong>{currentTenant.start_date}</strong></div></div></section>
        <div class="resident-section-title"><div><h2>Tagihan Saya</h2><p>Periksa status pembayaran kos Anda.</p></div></div>
        <div class="resident-bill-list">{#each currentTenantBills as bill}<article class="resident-bill-card"><div><span class="bill-period">{bill.period}</span><strong>{money(bill.amount)}</strong><span class="bill-due">Jatuh tempo: {bill.due_date}</span></div><div class="bill-card-action"><span class:badge-paid={bill.status === 'Lunas'} class:badge-unpaid={bill.status === 'Belum Lunas'} class="status-badge">{bill.status}</span>{#if bill.status === 'Belum Lunas'}<button class="small-action" on:click={() => markBillPaid(bill)}>Konfirmasi* </button>{/if}</div></article>{:else}<div class="empty-resident">Belum ada tagihan yang diterbitkan untuk akun ini.</div>{/each}</div>
        <div class="resident-section-title"><div><h2>Ajukan Komplain</h2><p>Sampaikan kendala fasilitas kepada pengelola.</p></div></div>
        <form class="resident-complaint-form" on:submit={sendResidentComplaint}><label>Judul komplain<input bind:value={residentComplaint.title} required placeholder="Contoh: Lampu kamar mati" /></label><label>Deskripsi<textarea bind:value={residentComplaint.description} required rows="3" placeholder="Ceritakan kendala yang Anda alami..."></textarea></label><button class="primary-button" type="submit">Kirim Komplain <span>→</span></button></form>
        <div class="resident-section-title"><div><h2>Riwayat Komplain</h2><p>Perkembangan laporan yang pernah dikirim.</p></div></div>
        <div class="resident-bill-list">{#each currentTenantComplaints as complaint}<article class="resident-complaint-card"><div><strong>{complaint.title}</strong><p>{complaint.description}</p><small>{complaint.created_at}</small></div><span class:badge-new={complaint.status === 'Baru'} class:badge-progress={complaint.status === 'Diproses'} class:badge-done={complaint.status === 'Selesai'} class="status-badge">{complaint.status}</span></article>{:else}<div class="empty-resident">Belum ada komplain.</div>{/each}</div>
        <p class="resident-note">* Konfirmasi pada tampilan demo hanya mengubah status tagihan. Pada penggunaan nyata, pembayaran harus diverifikasi pengelola terlebih dahulu.</p>
      {:else}<div class="empty-resident">Belum ada data penghuni. Tambahkan data melalui halaman Admin.</div>{/if}
    </section>
    <footer class="resident-footer">© 2026 KosSync · Portal Penghuni</footer>
  </main>
{/if}

{#if activeModal}
  <div class="modal-backdrop" role="presentation" on:click={(event) => { if (event.target === event.currentTarget) closeForm(); }}>
    <section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-heading"><div><p class="eyebrow">FORMULIR DATA</p><h2 id="modal-title">{editingId ? 'Edit' : 'Tambah'} {activeModal === 'room' ? 'Kamar' : activeModal === 'tenant' ? 'Penghuni' : activeModal === 'bill' ? 'Tagihan' : 'Komplain'}</h2></div><button class="close-button" on:click={closeForm} aria-label="Tutup">×</button></div>
      <form class="modal-form" on:submit={saveRecord}>
        {#if activeModal === 'room'}
          <label>Nomor kamar<input bind:value={form.room_number} required placeholder="Contoh: A-05" /></label>
          <label>Tipe kamar<select bind:value={form.room_type}><option>Standard</option><option>Deluxe</option><option>Premium</option></select></label>
          <label>Harga per bulan (Rp)<input type="number" min="0" bind:value={form.price} required /></label>
          <label>Status kamar<select bind:value={form.status}><option>Kosong</option><option>Terisi</option><option>Perbaikan</option></select></label>
          <label class="full-field">Fasilitas<textarea bind:value={form.facilities} rows="2" placeholder="Contoh: Kasur, lemari, meja" /></label>
        {:else if activeModal === 'tenant'}
          <label>Nama penghuni<input bind:value={form.name} required placeholder="Nama lengkap" /></label>
          <label>Nomor telepon<input bind:value={form.phone} required placeholder="08xxxxxxxxxx" /></label>
          <label>Kamar<select bind:value={form.room_id} required>{#each rooms.filter((room) => room.status === 'Kosong' || (editingId && Number(room.id) === Number(form.room_id))) as room}<option value={String(room.id)}>{room.room_number} · {room.room_type}</option>{/each}</select></label>
          <label>Tanggal mulai sewa<input type="date" bind:value={form.start_date} required /></label>
        {:else if activeModal === 'bill'}
          <label>Penghuni<select bind:value={form.tenant_id} required>{#each tenants as tenant}<option value={String(tenant.id)}>{tenant.name} · {tenant.room_number || '—'}</option>{/each}</select></label>
          <label>Periode tagihan<input bind:value={form.period} required placeholder="Contoh: Januari 2027" /></label>
          <label>Nominal (Rp)<input type="number" min="0" bind:value={form.amount} required /></label>
          <label>Tanggal jatuh tempo<input type="date" bind:value={form.due_date} required /></label>
          <label>Status<select bind:value={form.status}><option>Belum Lunas</option><option>Lunas</option></select></label>
        {:else}
          <label>Penghuni<select bind:value={form.tenant_id} required>{#each tenants as tenant}<option value={String(tenant.id)}>{tenant.name} · {tenant.room_number || '—'}</option>{/each}</select></label>
          <label>Status komplain<select bind:value={form.status}><option>Baru</option><option>Diproses</option><option>Selesai</option></select></label>
          <label class="full-field">Judul komplain<input bind:value={form.title} required placeholder="Contoh: Keran air bocor" /></label>
          <label class="full-field">Deskripsi<textarea bind:value={form.description} required rows="3" placeholder="Jelaskan masalah yang dilaporkan" /></label>
        {/if}
        <div class="modal-actions"><button type="button" class="secondary-button" on:click={closeForm}>Batal</button><button type="submit" class="primary-button" disabled={isSaving}>{isSaving ? 'Menyimpan...' : 'Simpan Data'}</button></div>
      </form>
    </section>
  </div>
{/if}
