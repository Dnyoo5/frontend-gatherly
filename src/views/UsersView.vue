<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { api } from '@/api'
import { auth, setCrumb, toast } from '@/store'
import { BULAN_SINGKAT, fmtJam, parseDate } from '@/format'

const users = ref([])
const loading = ref(true)
const error = ref('')
const tab = ref('Semua')
const cari = ref('')
const halaman = ref(1)
const PER_HALAMAN = 7
const proses = ref(false)

const roleOpen = ref(false)
const roleUser = ref(null)
const roleForm = reactive({ peran: 'Employee', aktif: true })
const roleError = ref('')

const addOpen = ref(false)
const addForm = reactive({ nama: '', email: '', subteam: '', peran: 'Employee', password: '' })
const addError = ref('')

const PERAN = [
  { value: 'Employee', desc: 'Mengajukan proposal, mengikuti pemilihan PIC, dan menyampaikan ketidakhadiran.' },
  { value: 'PIC', desc: 'Peran dasar untuk mengelola rencana, pengumuman, kehadiran, laporan, dan evaluasi kegiatan yang dipimpin.' },
  { value: 'Product Manager', desc: 'Meninjau proposal dan rencana akhir, membuka serta menetapkan hasil pemilihan PIC.' },
  { value: 'Administrator', desc: 'Mengelola akun dan peran pengguna di ruang kerja.' },
]

const hitung = computed(() => {
  const n = { Semua: users.value.length, Administrator: 0, 'Product Manager': 0, PIC: 0, Employee: 0 }
  for (const u of users.value) n[u.peran] = (n[u.peran] || 0) + 1
  return n
})
const tabs = computed(() => {
  const t = [
    { key: 'Semua', label: 'Semua' },
    { key: 'Administrator', label: 'Administrator' },
    { key: 'Product Manager', label: 'Product Manager' },
    { key: 'PIC', label: 'PIC' },
    { key: 'Employee', label: 'Employee' },
  ]
  return t.filter((x) => x.key === 'Semua' || hitung.value[x.key] > 0)
})
const aktifCount = computed(() => users.value.filter((u) => u.aktif).length)
const terfilter = computed(() => {
  const q = cari.value.trim().toLowerCase()
  return users.value.filter((u) => {
    if (tab.value !== 'Semua' && u.peran !== tab.value) return false
    if (q && !u.nama.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false
    return true
  })
})
const totalHalaman = computed(() => Math.max(1, Math.ceil(terfilter.value.length / PER_HALAMAN)))
const terpilih = computed(() => terfilter.value.slice((halaman.value - 1) * PER_HALAMAN, halaman.value * PER_HALAMAN))
const awalTampil = computed(() => (terfilter.value.length ? (halaman.value - 1) * PER_HALAMAN + 1 : 0))
const akhirTampil = computed(() => Math.min(halaman.value * PER_HALAMAN, terfilter.value.length))

watch([tab, cari], () => {
  halaman.value = 1
})
watch(totalHalaman, (n) => {
  if (halaman.value > n) halaman.value = n
})

function fmtMasuk(v) {
  const d = parseDate(v)
  if (!d) return '-'
  const now = new Date()
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const selisih = Math.round((b - a) / 86400000)
  const jam = fmtJam(d)
  if (selisih === 0) return `Hari ini, ${jam}`
  if (selisih === 1) return `Kemarin, ${jam}`
  const tgl = `${d.getDate()} ${BULAN_SINGKAT[d.getMonth()]}`
  return d.getFullYear() === now.getFullYear() ? `${tgl}, ${jam}` : `${tgl} ${d.getFullYear()}`
}

async function muat() {
  loading.value = true
  error.value = ''
  try {
    users.value = await api('/users')
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

function bukaPeran(u) {
  roleUser.value = u
  roleForm.peran = u.peran
  roleForm.aktif = u.aktif
  roleError.value = ''
  roleOpen.value = true
}

async function simpanPeran() {
  if (!roleUser.value || proses.value) return
  roleError.value = ''
  if (!roleForm.aktif && roleUser.value.id === auth.user?.id) {
    roleError.value = 'Anda tidak dapat menonaktifkan akun sendiri.'
    return
  }
  proses.value = true
  try {
    const u = roleUser.value
    if (roleForm.peran !== u.peran) {
      await api(`/users/${u.id}/role`, { method: 'PATCH', body: { peran: roleForm.peran } })
    }
    if (roleForm.aktif !== u.aktif) {
      await api(`/users/${u.id}`, { method: 'PATCH', body: { aktif: roleForm.aktif } })
    }
    roleOpen.value = false
    toast(`Akun ${u.nama} diperbarui. Perubahan peran berlaku saat pengguna masuk kembali.`)
    await muat()
  } catch (e) {
    roleError.value = e.message
  } finally {
    proses.value = false
  }
}

function bukaTambah() {
  addForm.nama = ''
  addForm.email = ''
  addForm.subteam = ''
  addForm.peran = 'Employee'
  addForm.password = ''
  addError.value = ''
  addOpen.value = true
}

async function simpanTambah() {
  if (proses.value) return
  addError.value = ''
  if (addForm.nama.trim().length < 2) return (addError.value = 'Nama lengkap minimal 2 karakter.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addForm.email.trim())) return (addError.value = 'Format email tidak valid.')
  if (!addForm.subteam.trim()) return (addError.value = 'Subteam wajib diisi.')
  if (addForm.password.length < 8) return (addError.value = 'Kata sandi minimal 8 karakter.')
  proses.value = true
  try {
    await api('/users', {
      method: 'POST',
      body: {
        nama: addForm.nama.trim(),
        email: addForm.email.trim().toLowerCase(),
        subteam: addForm.subteam.trim(),
        peran: addForm.peran,
        password: addForm.password,
      },
    })
    addOpen.value = false
    toast(`Pengguna ${addForm.nama.trim()} berhasil ditambahkan.`)
    tab.value = 'Semua'
    await muat()
  } catch (e) {
    addError.value = e.message
  } finally {
    proses.value = false
  }
}

onMounted(() => {
  setCrumb('Kelola Pengguna')
  muat()
})
</script>

<template>
  <AppShell>
    <div class="page-head">
      <div>
        <h1 class="page-title">Kelola Pengguna</h1>
        <p class="page-sub">Atur akun dan peran akses anggota Divisi IT. Perubahan peran berlaku saat pengguna masuk kembali.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-primary" @click="bukaTambah"><GIcon name="plus" :size="18" />Tambah pengguna</button>
      </div>
    </div>

    <div v-if="loading" class="card loading">Memuat daftar pengguna...</div>
    <div v-else-if="error" class="card stack-12">
      <div class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ error }}</div>
      <div><button type="button" class="btn btn-secondary btn-sm" @click="muat">Coba lagi</button></div>
    </div>

    <div v-else class="stack-20">
      <div class="grid-3">
        <div class="stat">
          <div class="stat-label">Total pengguna</div>
          <div class="stat-value">{{ users.length }}</div>
          <div class="stat-note">{{ aktifCount }} akun aktif</div>
        </div>
        <div class="stat">
          <div class="stat-label">Administrator</div>
          <div class="stat-value accent">{{ hitung.Administrator }}</div>
          <div class="stat-note">Mengelola akun dan peran</div>
        </div>
        <div class="stat">
          <div class="stat-label">Product Manager</div>
          <div class="stat-value forest">{{ hitung['Product Manager'] }}</div>
          <div class="stat-note">Menyetujui proposal dan rencana</div>
        </div>
      </div>

      <div class="info-box">
        <GIcon name="info" :size="18" />
        <span>Peran PIC per kegiatan tidak ditetapkan di halaman ini. PIC dipilih pada setiap kegiatan melalui Voting, Penunjukan Langsung, atau Sukarela.</span>
      </div>

      <div class="att-filter">
        <div class="tabs" role="tablist" aria-label="Filter peran pengguna">
          <button v-for="t in tabs" :key="t.key" type="button" class="tab" :class="{ active: tab === t.key }" role="tab" :aria-selected="tab === t.key" @click="tab = t.key">{{ t.label }} ({{ hitung[t.key] || 0 }})</button>
        </div>
        <div class="input-affix" style="flex: 0 1 360px">
          <label class="sr-only" for="cari-pengguna">Cari nama atau email</label>
          <GIcon name="search" :size="18" />
          <input id="cari-pengguna" v-model="cari" class="input" placeholder="Cari nama atau email" />
        </div>
      </div>

      <section class="card card-table" style="padding-top: 10px">
        <div v-if="terpilih.length" class="table-wrap">
          <table class="table">
            <thead>
              <tr><th>Nama dan email</th><th>Peran</th><th>Status akun</th><th>Terakhir masuk</th><th class="col-aksi">Aksi</th></tr>
            </thead>
            <tbody>
              <tr v-for="u in terpilih" :key="u.id">
                <td>
                  <div class="att-name">
                    <GAvatar :nama="u.nama" :inisial="u.inisial" :accent="['Administrator', 'Product Manager'].includes(u.peran)" :size="32" />
                    <div>
                      <b>{{ u.nama }}</b>
                      <span class="sub">{{ u.email }}</span>
                    </div>
                  </div>
                </td>
                <td><GBadge :label="u.peran" /></td>
                <td><GBadge :label="u.aktif ? 'Aktif' : 'Nonaktif'" :tone="u.aktif ? 'success' : 'neutral'" /></td>
                <td class="nowrap">{{ fmtMasuk(u.terakhir_masuk) }}</td>
                <td class="col-aksi"><button type="button" class="btn btn-ghost btn-sm" @click="bukaPeran(u)">Ubah peran</button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <GEmpty v-else title="Tidak ada pengguna" text="Tidak ada pengguna yang cocok dengan filter atau pencarian." />
        <div class="table-foot">
          <span>Menampilkan {{ awalTampil }}-{{ akhirTampil }} dari {{ terfilter.length }} pengguna</span>
          <div class="pager" v-if="terfilter.length">
            <span style="margin-right: 6px">Halaman {{ halaman }} dari {{ totalHalaman }}</span>
            <button type="button" aria-label="Halaman sebelumnya" :disabled="halaman <= 1" @click="halaman--"><GIcon name="arrowLeft" :size="16" /></button>
            <button type="button" aria-label="Halaman berikutnya" :disabled="halaman >= totalHalaman" @click="halaman++"><GIcon name="chevronRight" :size="16" /></button>
          </div>
        </div>
      </section>
    </div>

    <GModal :open="roleOpen" title="Ubah peran pengguna" :subtitle="roleUser ? `${roleUser.nama} · ${roleUser.email}` : ''" width="600px" @close="roleOpen = false">
      <div class="modal-body">
        <div class="stack-8" role="radiogroup" aria-label="Peran pengguna">
          <label v-for="p in PERAN" :key="p.value" class="radio-card" :class="{ active: roleForm.peran === p.value }">
            <input v-model="roleForm.peran" type="radio" name="peran-pengguna" :value="p.value" />
            <span><b>{{ p.value }}</b><span>{{ p.desc }}</span></span>
          </label>
        </div>
        <label class="checkbox"><input v-model="roleForm.aktif" type="checkbox" />Akun aktif (dapat masuk ke ruang kerja)</label>
        <div v-if="roleError" class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ roleError }}</div>
        <div class="note-box">
          <GIcon name="info" :size="18" />
          <span>Perubahan peran berlaku saat pengguna masuk kembali. Peran PIC per kegiatan tetap ditetapkan melalui pemilihan PIC.</span>
        </div>
      </div>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="roleOpen = false">Batal</button>
        <button type="button" class="btn btn-primary" :disabled="proses" @click="simpanPeran">{{ proses ? 'Menyimpan...' : 'Simpan Perubahan' }}</button>
      </template>
    </GModal>

    <GModal :open="addOpen" title="Tambah pengguna" subtitle="Akun baru dapat langsung masuk dengan email dan kata sandi yang Anda isi." width="640px" @close="addOpen = false">
      <form class="modal-body" novalidate @submit.prevent="simpanTambah">
        <div class="form-grid">
          <div class="field">
            <label for="add-nama">Nama lengkap</label>
            <input id="add-nama" v-model="addForm.nama" class="input" maxlength="120" placeholder="Contoh: Rani Kusuma" />
          </div>
          <div class="field">
            <label for="add-email">Email perusahaan</label>
            <input id="add-email" v-model="addForm.email" class="input" type="email" placeholder="nama@kurasimedia.co.id" autocomplete="off" />
          </div>
          <div class="field">
            <label for="add-subteam">Subteam</label>
            <input id="add-subteam" v-model="addForm.subteam" class="input" maxlength="60" placeholder="Contoh: Frontend" />
          </div>
          <div class="field">
            <label for="add-peran">Peran</label>
            <select id="add-peran" v-model="addForm.peran" class="select">
              <option v-for="p in PERAN" :key="p.value" :value="p.value">{{ p.value }}</option>
            </select>
          </div>
          <div class="field span-2">
            <label for="add-password">Kata sandi awal</label>
            <input id="add-password" v-model="addForm.password" class="input" type="password" minlength="8" placeholder="Minimal 8 karakter" autocomplete="new-password" />
            <span class="hint">Sampaikan kata sandi awal kepada anggota secara langsung. Kata sandi disimpan dalam bentuk hash.</span>
          </div>
        </div>
        <div v-if="addError" class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ addError }}</div>
        <div class="modal-foot">
          <button type="button" class="btn btn-secondary" @click="addOpen = false">Batal</button>
          <button type="submit" class="btn btn-primary" :disabled="proses">{{ proses ? 'Menyimpan...' : 'Tambah Pengguna' }}</button>
        </div>
      </form>
    </GModal>
  </AppShell>
</template>
