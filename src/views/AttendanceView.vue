<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, download } from '@/api'
import { auth, setCrumb, toast } from '@/store'
import { ALASAN, fmtJam, fmtTanggalPanjang, fmtTanggalWaktu } from '@/format'

const route = useRoute()
const router = useRouter()
const isPM = computed(() => auth.user?.peran === 'Product Manager')

const events = ref([])
const selectedId = ref(null)
const detail = ref(null)
const loading = ref(true)
const loadingDetail = ref(false)
const error = ref('')
const proses = ref(false)

const tab = ref('semua')
const cari = ref('')
const halaman = ref(1)
const PER_HALAMAN = 7

const editOpen = ref(false)
const editRow = ref(null)
const editForm = reactive({ status: 'HADIR', alasan: 'SAKIT', catatan: '' })
const editError = ref('')

const absenOpen = ref(false)
const absenForm = reactive({ alasan: 'SAKIT', catatan: '' })
const absenError = ref('')

const bisaKelola = (ev) => !!ev && (isPM.value || ev.pic?.id === auth.user?.id)
const kelolaList = computed(() => events.value.filter(bisaKelola))
const modeKelola = computed(() => kelolaList.value.length > 0)
const opsi = computed(() => (modeKelola.value ? kelolaList.value : events.value))
const eventAktif = computed(() => events.value.find((e) => e.id === selectedId.value) || null)
const latest = computed(() => detail.value?.kegiatan?.rencana_terbaru || eventAktif.value?.rencana_terbaru || null)
const adalahPIC = computed(() => !!eventAktif.value && eventAktif.value.pic?.id === auth.user?.id)
const final = computed(() => !!detail.value?.final)

const daftar = computed(() => detail.value?.daftar || [])
const ringkasan = computed(() => detail.value?.ringkasan || { total: 0, hadir: 0, tidak_hadir: 0 })
const jumlahTab = computed(() => ({
  semua: daftar.value.length,
  hadir: daftar.value.filter((r) => r.status === 'HADIR').length,
  tidak: daftar.value.filter((r) => r.status === 'TIDAK_HADIR').length,
}))
const rincianAlasan = computed(() => {
  const n = {}
  for (const r of daftar.value) {
    if (r.status !== 'TIDAK_HADIR') continue
    const l = (ALASAN[r.alasan] || r.alasan || 'Lainnya').toLowerCase()
    n[l] = (n[l] || 0) + 1
  }
  const bagian = Object.entries(n).map(([k, v]) => `${v} ${k}`)
  return bagian.length ? bagian.join(' · ') : 'Belum ada yang menyampaikan'
})

const terfilter = computed(() => {
  const q = cari.value.trim().toLowerCase()
  return daftar.value.filter((r) => {
    if (tab.value === 'hadir' && r.status !== 'HADIR') return false
    if (tab.value === 'tidak' && r.status !== 'TIDAK_HADIR') return false
    if (q && !r.nama.toLowerCase().includes(q) && !(r.subteam || '').toLowerCase().includes(q)) return false
    return true
  })
})
const totalHalaman = computed(() => Math.max(1, Math.ceil(terfilter.value.length / PER_HALAMAN)))
const terpilih = computed(() => terfilter.value.slice((halaman.value - 1) * PER_HALAMAN, halaman.value * PER_HALAMAN))
const awalTampil = computed(() => (terfilter.value.length ? (halaman.value - 1) * PER_HALAMAN + 1 : 0))
const akhirTampil = computed(() => Math.min(halaman.value * PER_HALAMAN, terfilter.value.length))

const saya = computed(() => detail.value?.saya || { status: 'HADIR', alasan: null, catatan: null })
const tidakHadir = computed(() => saya.value.status === 'TIDAK_HADIR')

watch([tab, cari, selectedId], () => {
  halaman.value = 1
})
watch(totalHalaman, (n) => {
  if (halaman.value > n) halaman.value = n
})

function resetFilter() {
  tab.value = 'semua'
  cari.value = ''
  halaman.value = 1
}

async function muat() {
  loading.value = true
  error.value = ''
  try {
    events.value = await api('/attendance')
    const diminta = Number(route.params.eventId) || null
    if (modeKelola.value) {
      const daftarOpsi = kelolaList.value
      selectedId.value = daftarOpsi.some((e) => e.id === diminta) ? diminta : daftarOpsi[0]?.id || null
    } else {
      selectedId.value = events.value.some((e) => e.id === diminta) ? diminta : events.value[0]?.id || null
    }
    await muatDetail()
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function muatDetail() {
  if (!selectedId.value) {
    detail.value = null
    return
  }
  loadingDetail.value = true
  try {
    detail.value = await api(`/events/${selectedId.value}/attendance`)
    const ev = eventAktif.value
    setCrumb(`Kehadiran / ${ev?.judul || 'Kegiatan'}`)
  } catch (e) {
    toast(e.message, 'error')
  } finally {
    loadingDetail.value = false
  }
}

function gantiEvent() {
  resetFilter()
  router.replace(`/kehadiran/${selectedId.value}`)
  muatDetail()
}

async function segarkan() {
  const evBaru = await api('/attendance')
  events.value = evBaru
  await muatDetail()
}

async function ekspor() {
  if (!selectedId.value) return
  try {
    await download(`/events/${selectedId.value}/attendance/export`, `rekap-kehadiran-${selectedId.value}.csv`)
    toast('Rekap kehadiran diunduh dalam format CSV.')
  } catch (e) {
    toast(e.message, 'error')
  }
}

async function finalkan() {
  if (proses.value || final.value) return
  proses.value = true
  try {
    await api(`/events/${selectedId.value}/attendance/finalize`, { method: 'POST' })
    toast('Rekap kehadiran ditandai selesai. Draft laporan kegiatan dibuat otomatis.')
    await segarkan()
  } catch (e) {
    toast(e.message, 'error')
  } finally {
    proses.value = false
  }
}

function bukaUbah(r) {
  editRow.value = r
  editForm.status = r.status
  editForm.alasan = r.alasan || 'SAKIT'
  editForm.catatan = r.catatan || ''
  editError.value = ''
  editOpen.value = true
}

async function simpanUbah() {
  if (!editRow.value || proses.value) return
  editError.value = ''
  proses.value = true
  try {
    await api(`/events/${selectedId.value}/attendance/${editRow.value.user_id}`, {
      method: 'PATCH',
      body: {
        status: editForm.status,
        alasan: editForm.status === 'TIDAK_HADIR' ? editForm.alasan : null,
        catatan: editForm.status === 'TIDAK_HADIR' ? editForm.catatan.trim() || null : null,
      },
    })
    editOpen.value = false
    toast(`Kehadiran ${editRow.value.nama} diperbarui.`)
    await segarkan()
  } catch (e) {
    editError.value = e.message
  } finally {
    proses.value = false
  }
}

function bukaAbsen() {
  absenForm.alasan = saya.value.alasan || 'SAKIT'
  absenForm.catatan = saya.value.catatan || ''
  absenError.value = ''
  absenOpen.value = true
}

async function kirimAbsen() {
  if (proses.value) return
  absenError.value = ''
  proses.value = true
  try {
    await api(`/events/${selectedId.value}/attendance/me`, {
      method: 'PUT',
      body: { alasan: absenForm.alasan, catatan: absenForm.catatan.trim() || null },
    })
    absenOpen.value = false
    toast('Ketidakhadiran Anda sudah tercatat.')
    await segarkan()
  } catch (e) {
    absenError.value = e.message
  } finally {
    proses.value = false
  }
}

async function batalkanAbsen() {
  if (proses.value) return
  proses.value = true
  try {
    await api(`/events/${selectedId.value}/attendance/me`, { method: 'DELETE' })
    toast('Ketidakhadiran dibatalkan. Anda kembali tercatat hadir.')
    await segarkan()
  } catch (e) {
    toast(e.message, 'error')
  } finally {
    proses.value = false
  }
}

onMounted(muat)
</script>

<template>
  <AppShell>
    <div class="page-head">
      <div>
        <h1 class="page-title">{{ modeKelola ? 'Kehadiran' : 'Kehadiran Saya' }}</h1>
        <p class="page-sub">
          <template v-if="eventAktif">
            {{ eventAktif.judul }}
            <template v-if="latest"> · {{ fmtTanggalPanjang(latest.mulai) }} · {{ fmtJam(latest.mulai) }} WIB</template>
          </template>
          <template v-else>Rekap kehadiran kegiatan yang sudah diumumkan.</template>
        </p>
      </div>
      <div class="page-actions">
        <template v-if="opsi.length > 1">
          <label class="sr-only" for="pilih-event-hadir">Pilih kegiatan</label>
          <select id="pilih-event-hadir" v-model="selectedId" class="select pic-select" @change="gantiEvent">
            <option v-for="e in opsi" :key="e.id" :value="e.id">{{ e.judul }}</option>
          </select>
        </template>
        <template v-if="modeKelola && detail">
          <button type="button" class="btn btn-secondary" :disabled="!detail.daftar" @click="ekspor"><GIcon name="file" :size="17" />Ekspor rekap</button>
          <button v-if="adalahPIC && !final" type="button" class="btn btn-primary" :disabled="proses" @click="finalkan">Tandai rekap selesai</button>
          <GBadge v-else-if="final" label="Rekap final" tone="success" />
        </template>
      </div>
    </div>

    <div v-if="loading" class="card loading">Memuat data kehadiran...</div>
    <div v-else-if="error" class="card stack-12">
      <div class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ error }}</div>
      <div><button type="button" class="btn btn-secondary btn-sm" @click="muat">Coba lagi</button></div>
    </div>
    <div v-else-if="!events.length" class="card">
      <GEmpty title="Belum ada kegiatan yang diumumkan" text="Rekap kehadiran tersedia setelah PIC menandai kegiatan sudah diumumkan." />
    </div>

    <template v-else-if="modeKelola">
      <div v-if="loadingDetail && !detail" class="card loading">Memuat rekap kehadiran...</div>
      <div v-else-if="detail" class="stack-20">
        <div class="grid-3">
          <div class="stat">
            <div class="stat-label">Total anggota</div>
            <div class="stat-value">{{ ringkasan.total }}</div>
            <div class="stat-note">Anggota Divisi IT</div>
          </div>
          <div class="stat">
            <div class="stat-label">Dianggap hadir</div>
            <div class="stat-value forest">{{ ringkasan.hadir }}</div>
            <div class="stat-note">Default hadir, termasuk yang belum menyampaikan</div>
          </div>
          <div class="stat">
            <div class="stat-label">Menyampaikan tidak hadir</div>
            <div class="stat-value" :class="ringkasan.tidak_hadir ? 'accent' : ''">{{ ringkasan.tidak_hadir }}</div>
            <div class="stat-note">{{ rincianAlasan }}</div>
          </div>
        </div>

        <div v-if="final" class="info-box">
          <GIcon name="lock" :size="18" />
          <span>Rekap kehadiran sudah difinalisasi. Status kehadiran terkunci dan menjadi dasar laporan kegiatan.</span>
        </div>
        <div v-else class="info-box">
          <GIcon name="info" :size="18" />
          <span>Semua anggota dianggap hadir secara default. Perubahan hanya dicatat untuk anggota yang menyampaikan ketidakhadiran.</span>
        </div>

        <div class="att-filter">
          <div class="tabs" role="tablist" aria-label="Filter kehadiran">
            <button type="button" class="tab" :class="{ active: tab === 'semua' }" role="tab" :aria-selected="tab === 'semua'" @click="tab = 'semua'">Semua ({{ jumlahTab.semua }})</button>
            <button type="button" class="tab" :class="{ active: tab === 'hadir' }" role="tab" :aria-selected="tab === 'hadir'" @click="tab = 'hadir'">Hadir ({{ jumlahTab.hadir }})</button>
            <button type="button" class="tab" :class="{ active: tab === 'tidak' }" role="tab" :aria-selected="tab === 'tidak'" @click="tab = 'tidak'">Tidak hadir ({{ jumlahTab.tidak }})</button>
          </div>
          <div class="input-affix" style="flex: 0 1 360px">
            <label class="sr-only" for="cari-anggota-hadir">Cari nama anggota</label>
            <GIcon name="search" :size="18" />
            <input id="cari-anggota-hadir" v-model="cari" class="input" placeholder="Cari nama anggota" />
          </div>
        </div>

        <section class="card card-table" style="padding-top: 10px">
          <div v-if="terpilih.length" class="table-wrap att-table">
            <table class="table">
              <thead>
                <tr><th>Nama anggota</th><th>Subteam</th><th>Status kehadiran</th><th>Alasan</th><th>Diperbarui</th><th class="col-aksi">Aksi</th></tr>
              </thead>
              <tbody>
                <tr v-for="r in terpilih" :key="r.user_id">
                  <td>
                    <div class="att-name"><GAvatar :nama="r.nama" :inisial="r.inisial" :size="30" />{{ r.nama }}</div>
                  </td>
                  <td>{{ r.subteam }}</td>
                  <td><GBadge :label="r.status === 'HADIR' ? 'Hadir' : 'Tidak hadir'" /></td>
                  <td>
                    <template v-if="r.status === 'HADIR'"><span class="muted">Otomatis (default)</span></template>
                    <template v-else>
                      {{ ALASAN[r.alasan] || r.alasan }}
                      <span v-if="r.catatan" class="sub">{{ r.catatan }}</span>
                    </template>
                  </td>
                  <td class="nowrap">{{ r.diperbarui_pada ? fmtTanggalWaktu(r.diperbarui_pada) : '-' }}</td>
                  <td class="col-aksi">
                    <button v-if="adalahPIC" type="button" class="btn btn-ghost btn-sm" :disabled="final" @click="bukaUbah(r)">Ubah</button>
                    <span v-else class="muted">-</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <GEmpty v-else title="Tidak ada anggota pada filter ini" text="Ubah filter atau kata pencarian untuk melihat anggota lain." />
          <div class="table-foot">
            <span>Menampilkan {{ awalTampil }}-{{ akhirTampil }} dari {{ terfilter.length }} anggota</span>
            <div class="pager" v-if="terfilter.length">
              <span style="margin-right: 6px">Halaman {{ halaman }} dari {{ totalHalaman }}</span>
              <button type="button" aria-label="Halaman sebelumnya" :disabled="halaman <= 1" @click="halaman--"><GIcon name="arrowLeft" :size="16" /></button>
              <button type="button" aria-label="Halaman berikutnya" :disabled="halaman >= totalHalaman" @click="halaman++"><GIcon name="chevronRight" :size="16" /></button>
            </div>
          </div>
        </section>
      </div>
    </template>

    <!-- Tampilan Employee: status kehadiran sendiri -->
    <template v-else>
      <div v-if="loadingDetail && !detail" class="card loading">Memuat status kehadiran...</div>
      <div v-else-if="detail && eventAktif" class="stack-20">
        <section class="card">
          <div class="saya-card">
            <div class="row top" style="gap: 16px; align-items: flex-start">
              <GDateTile :date="latest?.mulai || eventAktif.estimasi_tanggal" tone="soft" />
              <div>
                <h2 class="card-title">{{ eventAktif.judul }}</h2>
                <p class="meta mt-4">
                  <template v-if="latest">{{ fmtTanggalPanjang(latest.mulai) }} · {{ fmtJam(latest.mulai) }} WIB · {{ latest.lokasi }}</template>
                  <template v-else>Tanggal dan lokasi menyusul.</template>
                </p>
                <div class="saya-status mt-12">
                  <GBadge :label="tidakHadir ? 'Tidak hadir' : 'Hadir'" />
                  <span class="meta" v-if="tidakHadir">Alasan: {{ ALASAN[saya.alasan] || saya.alasan }}<template v-if="saya.catatan"> · {{ saya.catatan }}</template></span>
                  <span class="meta" v-else>Anda tercatat hadir secara default.</span>
                </div>
              </div>
            </div>
            <div class="saya-actions">
              <template v-if="!final">
                <button v-if="!tidakHadir" type="button" class="btn btn-primary" @click="bukaAbsen">Sampaikan ketidakhadiran</button>
                <template v-else>
                  <button type="button" class="btn btn-secondary" @click="bukaAbsen">Ubah ketidakhadiran</button>
                  <button type="button" class="btn btn-danger" :disabled="proses" @click="batalkanAbsen">Batalkan ketidakhadiran</button>
                </template>
              </template>
              <GBadge v-else label="Rekap final" tone="neutral" />
            </div>
          </div>
          <hr class="divider" />
          <p class="meta">
            <template v-if="final">Rekap kehadiran sudah difinalisasi PIC. Hubungi PIC bila ada kekeliruan.</template>
            <template v-else-if="!tidakHadir">Bila berhalangan hadir, sampaikan ketidakhadiran sebelum PIC memfinalisasi rekap. Status Anda tetap dianggap hadir sampai laporan dikirim.</template>
            <template v-else>Anda tetap tercatat sebagai anggota panitia. Ketidakhadiran masih dapat diubah atau dibatalkan sebelum PIC memfinalisasi rekap.</template>
          </p>
        </section>

        <div class="info-box">
          <GIcon name="info" :size="18" />
          <span>Halaman ini hanya menampilkan status kehadiran Anda sendiri. Rekap lengkap dikelola PIC kegiatan dan dapat dilihat Product Manager.</span>
        </div>
      </div>
      <div v-else class="card"><GEmpty title="Data kehadiran belum tersedia" text="Kegiatan yang sudah diumumkan akan muncul di sini." /></div>
    </template>

    <!-- Modal ubah kehadiran (PIC / PM) -->
    <GModal :open="editOpen" title="Ubah kehadiran" :subtitle="editRow ? `${editRow.nama} · ${editRow.subteam}` : ''" width="540px" @close="editOpen = false">
      <div class="modal-body">
        <div class="field">
          <span class="label">Status kehadiran</span>
          <div class="row wrap">
            <label class="radio-card" :class="{ active: editForm.status === 'HADIR' }" style="flex: 1; min-width: 180px">
              <input v-model="editForm.status" type="radio" value="HADIR" name="status-hadir" />
              <span><b>Hadir</b><span>Tercatat hadir, tanpa alasan khusus.</span></span>
            </label>
            <label class="radio-card" :class="{ active: editForm.status === 'TIDAK_HADIR' }" style="flex: 1; min-width: 180px">
              <input v-model="editForm.status" type="radio" value="TIDAK_HADIR" name="status-hadir" />
              <span><b>Tidak hadir</b><span>Perlu alasan ketidakhadiran.</span></span>
            </label>
          </div>
        </div>
        <template v-if="editForm.status === 'TIDAK_HADIR'">
          <div class="field">
            <label for="edit-alasan">Alasan ketidakhadiran</label>
            <select id="edit-alasan" v-model="editForm.alasan" class="select">
              <option v-for="(label, kode) in ALASAN" :key="kode" :value="kode">{{ label }}</option>
            </select>
          </div>
          <div class="field">
            <label for="edit-catatan">Keterangan tambahan (opsional)</label>
            <textarea id="edit-catatan" v-model="editForm.catatan" class="textarea short" placeholder="Contoh: mengikuti dinas luar di kantor pusat."></textarea>
          </div>
        </template>
        <div v-if="editError" class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ editError }}</div>
        <div class="note-box">
          <GIcon name="info" :size="18" />
          <span>Perubahan tercatat sebagai koreksi PIC untuk kegiatan ini. Setelah rekap difinalisasi, kehadiran tidak dapat diubah.</span>
        </div>
      </div>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="editOpen = false">Batal</button>
        <button type="button" class="btn btn-primary" :disabled="proses" @click="simpanUbah">{{ proses ? 'Menyimpan...' : 'Simpan Perubahan' }}</button>
      </template>
    </GModal>

    <!-- Modal ketidakhadiran (Employee) -->
    <GModal :open="absenOpen" :title="tidakHadir ? 'Ubah ketidakhadiran' : 'Sampaikan ketidakhadiran'" subtitle="Status kehadiran Anda akan diperbarui untuk kegiatan ini." width="620px" @close="absenOpen = false">
      <div class="modal-body">
        <div class="card-soft row top" style="gap: 14px; align-items: flex-start">
          <GDateTile :date="latest?.mulai || eventAktif?.estimasi_tanggal" tone="default" />
          <div class="grow">
            <b class="strong">{{ eventAktif?.judul }}</b>
            <div class="meta mt-4">
              <template v-if="latest">{{ fmtTanggalPanjang(latest.mulai) }} · {{ fmtJam(latest.mulai) }} WIB · {{ latest.lokasi }}</template>
            </div>
          </div>
        </div>
        <div class="field">
          <label for="absen-alasan">Alasan ketidakhadiran</label>
          <select id="absen-alasan" v-model="absenForm.alasan" class="select">
            <option v-for="(label, kode) in ALASAN" :key="kode" :value="kode">{{ label }}</option>
          </select>
          <span class="hint">Pilihan: Sakit, Cuti, Dinas luar, Keperluan pribadi, Lainnya.</span>
        </div>
        <div class="field">
          <label for="absen-catatan">Keterangan tambahan (opsional)</label>
          <textarea id="absen-catatan" v-model="absenForm.catatan" class="textarea" maxlength="300" placeholder="Contoh: Mengikuti pemeriksaan kesehatan di klinik dan disarankan istirahat."></textarea>
        </div>
        <div v-if="absenError" class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ absenError }}</div>
        <div class="info-box">
          <GIcon name="info" :size="18" />
          <span>Anda tetap tercatat sebagai anggota panitia. Status hanya berubah untuk kegiatan ini.</span>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn btn-secondary" @click="absenOpen = false">Batal</button>
          <button type="button" class="btn btn-primary" :disabled="proses" @click="kirimAbsen">{{ proses ? 'Mengirim...' : tidakHadir ? 'Simpan Perubahan' : 'Kirim ketidakhadiran' }}</button>
        </div>
      </div>
    </GModal>
  </AppShell>
</template>
