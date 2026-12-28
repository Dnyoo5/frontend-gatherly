<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import { auth, setCrumb, toast } from '@/store'
import { dariLocalInput, fmtTanggal, fmtTanggalWaktu } from '@/format'

const route = useRoute()
const router = useRouter()
const isPM = computed(() => auth.user?.peran === 'Product Manager')

const events = ref([])
const sesiAktif = ref([])
const selectedId = ref(null)
const detail = ref(null)
const loading = ref(true)
const loadingDetail = ref(false)
const error = ref('')
const proses = ref(false)

const setup = reactive({ metode: 'VOTING', batas: '' })
const setupError = ref('')

const directOpen = ref(false)
const directSearch = ref('')
const directUserId = ref(null)
const panitia = ref([])

const addOpen = ref(false)
const addForm = reactive({ user_id: '', pernyataan: '' })
const addError = ref('')

const opsi = computed(() => {
  if (isPM.value) return events.value.filter((e) => e.tahap === 'PEMILIHAN_PIC')
  return sesiAktif.value.map((s) => s.kegiatan)
})
const sel = computed(() => detail.value?.pemilihan || null)
const event = computed(() => detail.value?.kegiatan || null)
const pct = computed(() => (sel.value ? Math.min(100, Math.round((sel.value.total_suara / Math.max(1, sel.value.total_pemilih)) * 100)) : 0))
const suaraSayaNama = computed(() => {
  if (!sel.value?.suara_saya) return null
  return sel.value.kandidat.find((c) => c.id === sel.value.suara_saya)?.nama || null
})
const sudahDaftar = computed(() => !!sel.value?.kandidat.some((c) => c.user_id === auth.user?.id))
const panitiaFilter = computed(() => {
  const q = directSearch.value.trim().toLowerCase()
  return panitia.value.filter((p) => !q || p.nama.toLowerCase().includes(q) || (p.subteam || '').toLowerCase().includes(q))
})
const kandidatTersedia = computed(() => {
  const ada = new Set((sel.value?.kandidat || []).map((c) => c.user_id))
  return panitia.value.filter((p) => !ada.has(p.id))
})
const statusSesi = computed(() => {
  const s = sel.value
  if (!s) return { label: 'Belum dibuka', tone: 'neutral' }
  if (s.status === 'SELESAI') return { label: 'Selesai', tone: 'success' }
  if (s.metode === 'VOTING') return { label: 'Voting berlangsung', tone: 'info' }
  if (s.metode === 'SUKARELA') return { label: 'Pendaftaran sukarela', tone: 'info' }
  return { label: 'Menunggu penetapan', tone: 'warn' }
})
const infoBullets = computed(() => {
  if (sel.value?.metode === 'VOTING') {
    return ['Voting hanya untuk memilih PIC, bukan jenis kegiatan.', 'Setiap anggota Divisi IT memiliki satu suara.', 'Suara dapat diubah sebelum voting ditutup.', 'Hasil voting ditetapkan oleh Product Manager.']
  }
  if (sel.value?.metode === 'SUKARELA') {
    return ['Setiap anggota Divisi IT dapat mendaftar sebagai calon PIC.', 'Product Manager menetapkan satu kandidat sebagai PIC.', 'PIC yang ditetapkan langsung menyusun rencana kegiatan.', 'Seluruh anggota Divisi IT tetap menjadi panitia.']
  }
  return ['PIC ditunjuk langsung oleh Product Manager.', 'Tidak ada voting pada metode ini.', 'PIC yang ditetapkan langsung menyusun rencana kegiatan.', 'Seluruh anggota Divisi IT tetap menjadi panitia.']
})

async function muat(pilihId = null) {
  loading.value = true
  error.value = ''
  try {
    const [ev, sesi] = await Promise.all([api('/events?scope=kegiatan'), api('/pic-selections')])
    events.value = ev
    sesiAktif.value = sesi
    const daftar = isPM.value ? ev.filter((e) => e.tahap === 'PEMILIHAN_PIC') : sesi.map((s) => s.kegiatan)
    const diminta = pilihId || Number(route.query.event) || null
    selectedId.value = daftar.some((e) => e.id === diminta) ? diminta : daftar[0]?.id || null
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
    detail.value = await api(`/events/${selectedId.value}/pic-selection`)
    setCrumb(`Pemilihan PIC / ${detail.value.kegiatan.judul}`)
  } catch (e) {
    toast(e.message, 'error')
  } finally {
    loadingDetail.value = false
  }
}

function gantiEvent() {
  setupError.value = ''
  router.replace({ path: '/pemilihan-pic', query: { event: selectedId.value } })
  muatDetail()
}

async function bukaPemilihan() {
  setupError.value = ''
  if (setup.metode === 'PENUNJUKAN_LANGSUNG') {
    await bukaDirect()
    return
  }
  if (!setup.batas && (setup.metode === 'VOTING' || setup.metode === 'SUKARELA')) {
    /* batas waktu opsional: backend memakai bawaan 3 hari */
  }
  proses.value = true
  try {
    const body = { metode: setup.metode, batas_waktu: setup.batas ? dariLocalInput(setup.batas) : null }
    const res = await api(`/events/${selectedId.value}/pic-selection`, { method: 'POST', body })
    if (detail.value) detail.value.pemilihan = res
    toast(setup.metode === 'VOTING' ? 'Voting PIC dibuka.' : 'Pendaftaran calon PIC dibuka.')
  } catch (e) {
    setupError.value = e.message
  } finally {
    proses.value = false
  }
}

async function pilihKandidat(c) {
  if (!sel.value?.bisa_voting || proses.value) return
  proses.value = true
  try {
    const res = await api(`/events/${selectedId.value}/pic-selection/candidates/${c.id}/vote`, { method: 'POST' })
    detail.value.pemilihan = res
    window.dispatchEvent(new Event('gatherly:nav'))
    toast(`Suara Anda tersimpan untuk ${c.nama}.`)
  } catch (e) {
    toast(e.message, 'error')
  } finally {
    proses.value = false
  }
}

async function tutupSesi(candidateId = null) {
  if (proses.value) return
  proses.value = true
  try {
    const res = await api(`/events/${selectedId.value}/pic-selection/close`, { method: 'POST', body: { candidate_id: candidateId } })
    detail.value.pemilihan = res
    if (detail.value.kegiatan) detail.value.kegiatan.tahap = 'RENCANA'
    toast('PIC berhasil ditetapkan.')
  } catch (e) {
    toast(e.message, 'error')
  } finally {
    proses.value = false
  }
}

async function bukaDirect() {
  directSearch.value = ''
  directUserId.value = null
  setupError.value = ''
  try {
    panitia.value = await api(`/events/${selectedId.value}/committees`)
    directOpen.value = true
  } catch (e) {
    toast(e.message, 'error')
  }
}

async function tetapkanDirect() {
  if (!directUserId.value || proses.value) return
  proses.value = true
  try {
    const res = await api(`/events/${selectedId.value}/pic-selection/appoint`, { method: 'POST', body: { user_id: directUserId.value } })
    detail.value.pemilihan = res
    if (detail.value.kegiatan) detail.value.kegiatan.tahap = 'RENCANA'
    directOpen.value = false
    toast('PIC berhasil ditetapkan melalui penunjukan langsung.')
  } catch (e) {
    toast(e.message, 'error')
  } finally {
    proses.value = false
  }
}

async function bukaTambah() {
  addError.value = ''
  addForm.user_id = ''
  addForm.pernyataan = ''
  try {
    panitia.value = await api(`/events/${selectedId.value}/committees`)
    addOpen.value = true
  } catch (e) {
    toast(e.message, 'error')
  }
}

async function simpanKandidat() {
  addError.value = ''
  if (isPM.value && !addForm.user_id) {
    addError.value = 'Pilih anggota yang akan diusulkan.'
    return
  }
  proses.value = true
  try {
    const res = await api(`/events/${selectedId.value}/pic-selection/candidates`, {
      method: 'POST',
      body: { user_id: isPM.value ? Number(addForm.user_id) : null, pernyataan: addForm.pernyataan.trim() || null },
    })
    detail.value.pemilihan = res
    addOpen.value = false
    toast(isPM.value ? 'Kandidat ditambahkan.' : 'Pendaftaran Anda tersimpan sebagai calon PIC.')
  } catch (e) {
    addError.value = e.message
  } finally {
    proses.value = false
  }
}

watch(selectedId, (v, lama) => {
  if (v && v !== lama && !loading.value) muatDetail()
})

onMounted(() => {
  setCrumb('Pemilihan PIC')
  muat()
})
</script>

<template>
  <AppShell>
    <div class="page-head">
      <div>
        <h1 class="page-title">Pemilihan PIC</h1>
        <p class="page-sub">Pilih anggota yang akan memimpin persiapan dan pelaksanaan kegiatan.</p>
      </div>
      <div v-if="opsi.length" class="page-actions">
        <label class="sr-only" for="pilih-event-pic">Pilih kegiatan</label>
        <select id="pilih-event-pic" v-model="selectedId" class="select pic-select" @change="gantiEvent">
          <option v-for="e in opsi" :key="e.id" :value="e.id">{{ e.judul }}</option>
        </select>
      </div>
    </div>

    <div v-if="loading" class="card loading">Memuat pemilihan PIC...</div>
    <div v-else-if="error" class="card stack-12">
      <div class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ error }}</div>
      <div><button type="button" class="btn btn-secondary btn-sm" @click="muat()">Coba lagi</button></div>
    </div>

    <div v-else-if="!opsi.length" class="card">
      <GEmpty title="Tidak ada pemilihan PIC yang berjalan" :text="isPM ? 'Pemilihan PIC dapat dibuka setelah proposal kegiatan disetujui dan belum ada PIC yang ditetapkan.' : 'Pemilihan PIC akan muncul di sini setelah Product Manager membuka sesi untuk kegiatan yang sudah disetujui.'" />
    </div>

    <div v-else-if="loadingDetail && !detail" class="card loading">Memuat detail pemilihan...</div>

    <template v-else-if="detail">
      <div class="pic-event">
        <GDateTile :date="event?.rencana_terbaru?.mulai || event?.estimasi_tanggal" tone="soft" />
        <div class="grow">
          <b>{{ event?.judul }}</b>
          <div class="meta">Proposal disetujui · Metode pemilihan: {{ sel ? { VOTING: 'Voting', SUKARELA: 'Sukarela', PENUNJUKAN_LANGSUNG: 'Penunjukan langsung' }[sel.metode] : 'Belum ditentukan' }}</div>
        </div>
        <GBadge :label="statusSesi.label" :tone="statusSesi.tone" />
        <span class="meta nowrap">
          <template v-if="sel?.status === 'SELESAI'">Ditetapkan {{ fmtTanggal(sel.ditutup_pada) }}</template>
          <template v-else-if="sel?.batas_waktu">Ditutup {{ fmtTanggalWaktu(sel.batas_waktu) }}</template>
          <template v-else-if="sel">Menunggu penetapan</template>
          <template v-else>Pemilihan PIC</template>
        </span>
      </div>

      <div v-if="sel && sel.status === 'SELESAI'" class="info-box" style="margin-bottom: 20px">
        <GIcon name="check" :size="18" />
        <div class="grow">
          <b>{{ sel.kandidat.find((c) => c.user_id === sel.pemenang_user_id)?.nama || 'PIC' }} ditetapkan sebagai PIC.</b>
          <div>PIC dapat langsung menyusun rencana kegiatan. Seluruh anggota Divisi IT tetap menjadi panitia.</div>
        </div>
        <router-link :to="'/kegiatan/' + event.id" class="btn btn-primary btn-sm">Buka Kegiatan</router-link>
      </div>

      <!-- PM: belum ada sesi -->
      <section v-if="!sel" class="card" style="max-width: 760px">
        <h2 class="card-title">Buka pemilihan PIC</h2>
        <p class="card-sub">Pilih metode pemilihan untuk {{ event?.judul }}. Metode tidak dapat diubah setelah sesi dibuka.</p>
        <div class="stack-12 mt-20" role="radiogroup" aria-label="Metode pemilihan">
          <label class="radio-card" :class="{ active: setup.metode === 'VOTING' }">
            <input v-model="setup.metode" type="radio" value="VOTING" name="metode" />
            <span><b>Voting</b><span>Seluruh anggota memberi satu suara untuk kandidat. Suara dapat diubah sebelum ditutup, lalu Product Manager menetapkan hasilnya.</span></span>
          </label>
          <label class="radio-card" :class="{ active: setup.metode === 'SUKARELA' }">
            <input v-model="setup.metode" type="radio" value="SUKARELA" name="metode" />
            <span><b>Sukarela</b><span>Anggota mendaftarkan diri sebagai calon PIC. Product Manager menetapkan satu di antara pendaftar.</span></span>
          </label>
          <label class="radio-card" :class="{ active: setup.metode === 'PENUNJUKAN_LANGSUNG' }">
            <input v-model="setup.metode" type="radio" value="PENUNJUKAN_LANGSUNG" name="metode" />
            <span><b>Penunjukan Langsung</b><span>Product Manager langsung menunjuk anggota tanpa voting atau pendaftaran.</span></span>
          </label>
        </div>
        <div v-if="setup.metode !== 'PENUNJUKAN_LANGSUNG'" class="field mt-20" style="max-width: 360px">
          <label for="batas-pic">Batas waktu {{ setup.metode === 'VOTING' ? 'voting' : 'pendaftaran' }}</label>
          <input id="batas-pic" v-model="setup.batas" class="input" type="datetime-local" />
          <span class="hint">Opsional. Kosongkan untuk batas bawaan 3 hari sejak sesi dibuka.</span>
        </div>
        <div v-if="setupError" class="alert-danger mt-16" role="alert"><GIcon name="alert" :size="18" />{{ setupError }}</div>
        <div class="row wrap mt-20">
          <button type="button" class="btn btn-primary" :disabled="proses" @click="bukaPemilihan">{{ setup.metode === 'PENUNJUKAN_LANGSUNG' ? 'Pilih Anggota untuk Ditunjuk' : setup.metode === 'VOTING' ? 'Buka Voting' : 'Buka Pendaftaran' }}</button>
        </div>
      </section>

      <div v-else class="pic-layout">
        <div>
          <div class="pic-head">
            <div>
              <h2>{{ sel.metode === 'PENUNJUKAN_LANGSUNG' ? 'Anggota yang ditunjuk' : 'Kandidat PIC' }}</h2>
              <div class="meta" v-if="sel.metode === 'VOTING'">{{ sel.kandidat.length }} kandidat · {{ sel.total_suara }} dari {{ sel.total_pemilih }} anggota sudah memilih · 1 suara per anggota</div>
              <div class="meta" v-else-if="sel.metode === 'SUKARELA'">{{ sel.kandidat.length }} kandidat · Product Manager menetapkan satu di antaranya</div>
              <div class="meta" v-else>Penunjukan langsung oleh Product Manager</div>
            </div>
            <div class="row wrap">
              <span v-if="sel.metode === 'VOTING' && sel.status === 'DIBUKA'" class="meta">Suara dapat diubah sebelum voting ditutup</span>
              <button v-if="isPM && sel.status === 'DIBUKA' && sel.metode !== 'PENUNJUKAN_LANGSUNG'" type="button" class="btn btn-secondary btn-sm" @click="bukaTambah"><GIcon name="plus" :size="16" />Tambah kandidat</button>
              <button v-if="!isPM && sel.metode === 'SUKARELA' && sel.status === 'DIBUKA' && !sudahDaftar" type="button" class="btn btn-primary btn-sm" @click="bukaTambah">Daftar sebagai calon PIC</button>
            </div>
          </div>

          <div v-if="sel.lewat_batas && sel.status === 'DIBUKA'" class="note-box mb-12" style="margin-bottom: 14px">
            <GIcon name="clock" :size="18" />
            <span>Batas waktu sudah lewat. Suara baru tidak dapat masuk sampai Product Manager menutup sesi{{ sel.metode === 'VOTING' ? ' dan menetapkan hasil' : '' }}.</span>
          </div>

          <div v-if="isPM && sel.status === 'DIBUKA' && sel.metode === 'PENUNJUKAN_LANGSUNG' && !sel.kandidat.length" class="card">
            <div class="section-label">Belum ada anggota yang ditunjuk</div>
            <p class="meta">Pilih satu anggota Divisi IT untuk ditetapkan sebagai PIC kegiatan ini.</p>
            <button type="button" class="btn btn-primary mt-16" :disabled="proses" @click="bukaDirect">Tetapkan PIC</button>
          </div>

          <div v-for="c in sel.kandidat" :key="c.id" class="cand" :class="{ voted: c.dipilih_saya || (sel.status === 'SELESAI' && c.user_id === sel.pemenang_user_id) }">
            <GAvatar :nama="c.nama" :inisial="c.inisial" :size="44" />
            <div class="cand-main">
              <div class="cand-name">
                <b>{{ c.nama }}</b>
                <GBadge :label="{ SUKARELA: 'Sukarela', DIUSULKAN: 'Diusulkan', PENUNJUKAN_LANGSUNG: 'Penunjukan langsung' }[c.sumber]" tone="neutral" />
                <GBadge v-if="!isPM && c.user_id === auth.user?.id" label="Anda" tone="info" />
              </div>
              <div class="cand-role">{{ c.subteam }} · Anggota Divisi IT</div>
              <div v-if="c.pernyataan" class="cand-statement">{{ c.pernyataan }}</div>
            </div>
            <div class="cand-side">
              <template v-if="sel.status === 'SELESAI'">
                <GBadge v-if="c.user_id === sel.pemenang_user_id" label="PIC terpilih" tone="success" />
                <span v-else-if="sel.metode === 'VOTING'" class="vote-chip">{{ c.jumlah_suara }} suara</span>
              </template>
              <template v-else-if="isPM">
                <span v-if="sel.metode === 'VOTING'" class="vote-chip">{{ c.jumlah_suara }} suara</span>
                <button v-if="sel.metode !== 'PENUNJUKAN_LANGSUNG' || !sel.kandidat.length" type="button" class="btn btn-ghost btn-sm" :disabled="proses" @click="sel.metode === 'PENUNJUKAN_LANGSUNG' ? null : tutupSesi(c.id)">{{ sel.metode === 'VOTING' ? 'Tetapkan sebagai PIC' : 'Tetapkan sebagai PIC' }}</button>
              </template>
              <template v-else-if="sel.metode === 'VOTING'">
                <GBadge v-if="c.dipilih_saya" label="Pilihan Anda" tone="success" />
                <button v-if="c.dipilih_saya" type="button" class="btn btn-sm" disabled>Suara Anda</button>
                <button v-else type="button" class="btn btn-ghost btn-sm" :disabled="!sel.bisa_voting || proses" @click="pilihKandidat(c)">Pilih kandidat</button>
              </template>
              <template v-else-if="sel.metode === 'SUKARELA'">
                <GBadge v-if="c.user_id === auth.user?.id" label="Pendaftaran Anda" tone="success" />
                <span v-else class="meta">Menunggu penetapan</span>
              </template>
            </div>
          </div>

          <div v-if="!sel.kandidat.length && !(isPM && sel.metode === 'PENUNJUKAN_LANGSUNG')" class="card">
            <GEmpty title="Belum ada kandidat" :text="sel.metode === 'SUKARELA' ? (isPM ? 'Bagikan tautan halaman ini ke anggota Divisi IT agar mereka dapat mendaftar sebagai calon PIC.' : 'Jadilah yang pertama mendaftar sebagai calon PIC kegiatan ini.') : 'Product Manager dapat menambahkan kandidat melalui tombol Tambah kandidat.'" />
          </div>
        </div>

        <aside class="stack-16">
          <section class="side-card">
            <h3>Status {{ sel.metode === 'VOTING' ? 'voting' : 'pemilihan' }}</h3>
            <template v-if="sel.metode === 'VOTING'">
              <div class="big">{{ sel.total_suara }} / {{ sel.total_pemilih }}</div>
              <div class="meta">anggota sudah memilih</div>
              <div class="progress"><i :style="{ width: pct + '%' }"></i></div>
            </template>
            <template v-else>
              <div class="big">{{ sel.kandidat.length }}</div>
              <div class="meta">{{ sel.metode === 'SUKARELA' ? 'kandidat terdaftar' : 'anggota ditunjuk' }}</div>
            </template>
            <hr class="divider" />
            <div class="meta">Sisa waktu</div>
            <div class="strong mt-4">
              <template v-if="sel.status === 'SELESAI'">Sesi selesai {{ fmtTanggalWaktu(sel.ditutup_pada) }}</template>
              <template v-else-if="sel.batas_waktu">{{ fmtTanggalWaktu(sel.batas_waktu) }}</template>
              <template v-else>Menunggu penetapan</template>
            </div>
            <hr class="divider" />
            <template v-if="sel.metode === 'VOTING'">
              <div class="meta">Suara Anda</div>
              <div class="strong mt-4">{{ suaraSayaNama || 'Belum memilih' }}</div>
            </template>
            <template v-else-if="sel.metode === 'SUKARELA' && !isPM">
              <div class="meta">Status Anda</div>
              <div class="strong mt-4">{{ sudahDaftar ? 'Terdaftar sebagai calon' : 'Belum mendaftar' }}</div>
            </template>
            <template v-if="isPM && sel.status === 'DIBUKA' && sel.metode === 'VOTING' && sel.kandidat.length">
              <hr class="divider" />
              <p class="meta">Tutup sesi untuk menetapkan hasil voting. Bila perolehan suara seri, tetapkan pemenang melalui tombol di kartu kandidat.</p>
              <button type="button" class="btn btn-primary btn-block mt-12" :disabled="proses" @click="tutupSesi(null)">Tutup &amp; Tetapkan Hasil</button>
            </template>
            <template v-if="isPM && sel.status === 'DIBUKA' && sel.metode === 'SUKARELA'">
              <hr class="divider" />
              <p class="meta">Tetapkan salah satu kandidat sebagai PIC melalui tombol di kartu kandidat.</p>
            </template>
            <template v-if="isPM && sel.status === 'DIBUKA' && sel.metode === 'PENUNJUKAN_LANGSUNG'">
              <hr class="divider" />
              <button type="button" class="btn btn-primary btn-block" :disabled="proses" @click="bukaDirect">Tetapkan PIC</button>
            </template>
          </section>
          <section class="side-card">
            <h3>Tentang pemilihan ini</h3>
            <ul class="bullets">
              <li v-for="b in infoBullets" :key="b"><span>{{ b }}</span></li>
            </ul>
          </section>
        </aside>
      </div>
    </template>

    <!-- Modal penunjukan langsung -->
    <GModal :open="directOpen" title="Tetapkan PIC" :subtitle="`${event?.judul || ''} · Metode: Penunjukan langsung`" width="648px" @close="directOpen = false">
      <div class="modal-body">
        <div class="field">
          <label for="cari-anggota">Pilih anggota</label>
          <div class="input-affix">
            <GIcon name="search" :size="18" />
            <input id="cari-anggota" v-model="directSearch" class="input has-right" placeholder="Cari nama atau subteam" />
          </div>
        </div>
        <div class="radio-list" role="radiogroup" aria-label="Anggota yang ditunjuk">
          <label v-for="p in panitiaFilter" :key="p.id" class="radio-row" :class="{ active: directUserId === p.id }">
            <input v-model="directUserId" type="radio" name="pic-langsung" :value="p.id" />
            <GAvatar :nama="p.nama" :inisial="p.inisial" :size="34" />
            <span><b>{{ p.nama }}</b><span>{{ p.subteam }} · Anggota Divisi IT</span></span>
          </label>
          <div v-if="!panitiaFilter.length" class="meta" style="padding: 8px 4px">Tidak ada anggota yang cocok dengan pencarian.</div>
        </div>
        <div class="note-box">
          <GIcon name="info" :size="18" />
          <span>PIC yang ditetapkan tercatat di kegiatan dan dapat langsung menyusun rencana. Seluruh anggota IT tetap menjadi panitia.</span>
        </div>
      </div>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="directOpen = false">Batal</button>
        <button type="button" class="btn btn-primary" :disabled="!directUserId || proses" @click="tetapkanDirect">Tetapkan sebagai PIC</button>
      </template>
    </GModal>

    <!-- Modal tambah / daftar kandidat -->
    <GModal :open="addOpen" :title="isPM ? 'Tambah kandidat PIC' : 'Daftar sebagai calon PIC'" :subtitle="event?.judul" width="540px" @close="addOpen = false">
      <div class="modal-body">
        <div v-if="isPM" class="field">
          <label for="cand-user">Anggota yang diusulkan</label>
          <select id="cand-user" v-model="addForm.user_id" class="select">
            <option value="">Pilih anggota</option>
            <option v-for="p in kandidatTersedia" :key="p.id" :value="p.id">{{ p.nama }} · {{ p.subteam }}</option>
          </select>
          <span class="hint">Kandidat akan ditandai sebagai "Diusulkan".</span>
        </div>
        <div class="field">
          <label for="cand-pernyataan">Pernyataan kesiapan (opsional)</label>
          <textarea id="cand-pernyataan" v-model="addForm.pernyataan" class="textarea short" placeholder="Tuliskan alasan atau gambaran kesiapan Anda memimpin kegiatan ini."></textarea>
        </div>
        <div v-if="addError" class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ addError }}</div>
      </div>
      <template #footer>
        <button type="button" class="btn btn-secondary" @click="addOpen = false">Batal</button>
        <button type="button" class="btn btn-primary" :disabled="proses" @click="simpanKandidat">{{ isPM ? 'Tambah kandidat' : 'Daftar sebagai calon' }}</button>
      </template>
    </GModal>
  </AppShell>
</template>
