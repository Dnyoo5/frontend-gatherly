<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import { auth, setCrumb, toast } from '@/store'
import { ALASAN, fmtJam, fmtTanggal, fmtTanggalPanjang, fmtWaktu } from '@/format'

const route = useRoute()
const router = useRouter()
const isPM = computed(() => auth.user?.peran === 'Product Manager')
const eventId = computed(() => Number(route.params.eventId) || null)

const list = ref([])
const data = ref(null)
const loading = ref(true)
const loadingDetail = ref(false)
const error = ref('')
const aksiError = ref('')
const proses = ref(false)

const editLaporan = ref(false)
const laporanForm = reactive({ ringkasan: '', rekap_ketidakhadiran: '', tautan_dokumentasi: '' })
const editEvaluasi = ref(false)
const evaluasiForm = reactive({ ringkasan_diskusi: '', catatan_perbaikan: '', tanggal_monthly_meeting: '' })
const konfirmasiFinal = ref(false)

const kegiatan = computed(() => data.value?.kegiatan || null)
const laporan = computed(() => data.value?.laporan || { status: 'Belum dibuat' })
const evaluasi = computed(() => data.value?.evaluasi || null)
const izin = computed(() => data.value?.izin || {})
const hadir = computed(() => data.value?.ringkasan_kehadiran || { total: 0, hadir: 0, tidak_hadir: 0 })
const ringkasTidakHadir = computed(() => {
  const rows = data.value?.daftar_tidak_hadir || []
  if (!rows.length) return 'Seluruh anggota hadir'
  const n = {}
  for (const r of rows) {
    const l = (ALASAN[r.alasan] || r.alasan || 'lainnya').toLowerCase()
    n[l] = (n[l] || 0) + 1
  }
  return `${rows.length} tidak hadir: ` + Object.entries(n).map(([k, v]) => `${v} ${k}`).join(', ')
})
/* ponytail: realisasi vs rencana belum dilacak terpisah; "Sesuai" baru berarti setelah laporan final. Tambah field realisasi bila needed. */
const nilaiRencana = computed(() => (laporan.value.status === 'Final' ? 'Sesuai' : 'Belum dinilai'))
const catatanRencana = computed(() => {
  const p = kegiatan.value?.rencana_terbaru
  return p ? `Rencana v${p.versi} · ${p.status}` : 'Belum ada rencana disetujui'
})
const badgeLaporan = computed(() => {
  if (laporan.value.status === 'Final') return { label: 'Lengkap', tone: 'success' }
  if (laporan.value.status === 'Draft') return { label: 'Draft', tone: 'warn' }
  return { label: 'Belum dibuat', tone: 'neutral' }
})
const tanggalKegiatan = computed(() => {
  const p = kegiatan.value?.rencana_terbaru
  if (!p) return ''
  return `${fmtTanggalPanjang(p.mulai)} · ${fmtJam(p.mulai)} WIB · ${p.lokasi}`
})

function isiFormLaporan() {
  const l = laporan.value
  laporanForm.ringkasan = l.ringkasan || ''
  laporanForm.rekap_ketidakhadiran = l.status === 'Belum dibuat' ? (data.value?.rekap_otomatis || '') : (l.rekap_ketidakhadiran || '')
  laporanForm.tautan_dokumentasi = l.tautan_dokumentasi || ''
  aksiError.value = ''
}

function isiFormEvaluasi() {
  const e = evaluasi.value
  evaluasiForm.ringkasan_diskusi = e?.ringkasan_diskusi || ''
  evaluasiForm.catatan_perbaikan = e?.catatan_perbaikan || ''
  evaluasiForm.tanggal_monthly_meeting = e?.tanggal_monthly_meeting || ''
  aksiError.value = ''
}

async function muat() {
  loading.value = true
  error.value = ''
  try {
    list.value = await api('/reports')
    if (eventId.value) {
      await muatDetail()
    } else {
      data.value = null
      setCrumb('Laporan & Evaluasi')
    }
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function muatDetail() {
  loadingDetail.value = true
  aksiError.value = ''
  try {
    data.value = await api(`/events/${eventId.value}/report`)
    setCrumb(`Laporan & Evaluasi / ${data.value.kegiatan.judul}`)
    editLaporan.value = !!data.value.izin.sunting && data.value.laporan.status === 'Belum dibuat'
    editEvaluasi.value = false
    isiFormLaporan()
    isiFormEvaluasi()
  } catch (e) {
    error.value = e.message
    data.value = null
  } finally {
    loadingDetail.value = false
  }
}

function bukaLaporan(id) {
  router.push(`/laporan/${id}`)
}

function mulaiUbahLaporan() {
  isiFormLaporan()
  editLaporan.value = true
}

function mulaiUbahEvaluasi() {
  isiFormEvaluasi()
  editEvaluasi.value = true
}

async function simpanLaporan() {
  if (proses.value) return
  aksiError.value = ''
  if (!laporanForm.ringkasan.trim()) {
    aksiError.value = 'Ringkasan kegiatan wajib diisi.'
    return
  }
  if (laporanForm.tautan_dokumentasi.trim() && !/^https?:\/\//i.test(laporanForm.tautan_dokumentasi.trim())) {
    aksiError.value = 'Tautan dokumentasi harus diawali http:// atau https://.'
    return
  }
  proses.value = true
  try {
    await api(`/events/${eventId.value}/report`, {
      method: 'PUT',
      body: {
        ringkasan: laporanForm.ringkasan.trim(),
        rekap_ketidakhadiran: laporanForm.rekap_ketidakhadiran.trim(),
        tautan_dokumentasi: laporanForm.tautan_dokumentasi.trim(),
      },
    })
    toast('Laporan kegiatan tersimpan.')
    editLaporan.value = false
    await muatDetail()
  } catch (e) {
    aksiError.value = e.message
  } finally {
    proses.value = false
  }
}

async function finalkanLaporan() {
  if (proses.value) return
  aksiError.value = ''
  proses.value = true
  try {
    await api(`/events/${eventId.value}/report/finalize`, { method: 'POST' })
    konfirmasiFinal.value = false
    toast('Laporan difinalisasi dan kegiatan ditandai selesai.')
    await muatDetail()
  } catch (e) {
    konfirmasiFinal.value = false
    aksiError.value = e.message
    toast(e.message, 'error')
  } finally {
    proses.value = false
  }
}

async function simpanEvaluasi() {
  if (proses.value) return
  aksiError.value = ''
  proses.value = true
  try {
    await api(`/events/${eventId.value}/evaluation`, {
      method: 'PUT',
      body: {
        ringkasan_diskusi: evaluasiForm.ringkasan_diskusi.trim(),
        catatan_perbaikan: evaluasiForm.catatan_perbaikan.trim(),
        tanggal_monthly_meeting: evaluasiForm.tanggal_monthly_meeting || null,
      },
    })
    toast('Catatan evaluasi Monthly Meeting tersimpan.')
    editEvaluasi.value = false
    await muatDetail()
  } catch (e) {
    aksiError.value = e.message
  } finally {
    proses.value = false
  }
}

async function salinTautan() {
  try {
    await navigator.clipboard.writeText(laporan.value.tautan_dokumentasi)
    toast('Tautan dokumentasi disalin.')
  } catch {
    toast('Gagal menyalin otomatis. Pilih teks tautan lalu salin manual.', 'error')
  }
}

watch(eventId, () => {
  if (!loading.value) muat()
})

onMounted(muat)
</script>

<template>
  <AppShell>
    <!-- Daftar laporan -->
    <template v-if="!eventId">
      <div class="page-head">
        <div>
          <h1 class="page-title">Laporan &amp; Evaluasi</h1>
          <p class="page-sub">{{ isPM ? 'Pantau laporan kegiatan dan catatan evaluasi Monthly Meeting seluruh kegiatan.' : 'Susun laporan kegiatan yang Anda pimpin, lalu catat evaluasinya di Monthly Meeting.' }}</p>
        </div>
      </div>

      <div v-if="loading" class="card loading">Memuat daftar laporan...</div>
      <div v-else-if="error" class="card stack-12">
        <div class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ error }}</div>
        <div><button type="button" class="btn btn-secondary btn-sm" @click="muat">Coba lagi</button></div>
      </div>
      <div v-else-if="!list.length" class="card">
        <GEmpty :title="isPM ? 'Belum ada laporan kegiatan' : 'Belum ada kegiatan yang Anda pimpin'" :text="isPM ? 'Laporan tersedia setelah kegiatan diumumkan dan PIC menyusunnya.' : 'Laporan dapat disusun setelah kegiatan diumumkan dan rekap kehadiran difinalisasi.'" />
      </div>
      <div v-else class="stack-12">
        <article v-for="e in list" :key="e.id" class="card" style="padding: 20px 24px">
          <div class="row wrap between" style="gap: 16px">
            <div class="grow">
              <div class="row wrap" style="gap: 8px; margin-bottom: 6px">
                <GBadge :label="e.status_laporan === 'Final' ? 'Lengkap' : e.status_laporan" :tone="e.status_laporan === 'Final' ? 'success' : e.status_laporan === 'Draft' ? 'warn' : 'neutral'" />
                <GBadge v-if="e.ada_evaluasi" label="Evaluasi terisi" tone="info" />
                <GBadge v-if="e.tahap === 'SELESAI'" label="Selesai" tone="success" />
              </div>
              <h2 class="card-title">{{ e.judul }}</h2>
              <p class="meta mt-4">
                {{ e.rencana_terbaru ? fmtTanggalPanjang(e.rencana_terbaru.mulai) + ' · ' + fmtJam(e.rencana_terbaru.mulai) + ' WIB' : 'Tanggal belum ditetapkan' }}
                <template v-if="e.pic"> · PIC {{ e.pic.nama }}</template>
              </p>
            </div>
            <button type="button" class="btn btn-primary" @click="bukaLaporan(e.id)">Buka Laporan</button>
          </div>
        </article>
      </div>
    </template>

    <!-- Detail laporan -->
    <template v-else>
      <div class="page-head">
        <div>
          <h1 class="page-title">Laporan &amp; Evaluasi</h1>
          <p class="page-sub">{{ kegiatan ? kegiatan.judul : 'Memuat...' }}<template v-if="kegiatan"> · {{ tanggalKegiatan }}</template></p>
        </div>
        <div class="page-actions">
          <router-link to="/laporan" class="btn btn-ghost">Semua Laporan</router-link>
          <label v-if="list.length > 1" class="sr-only" for="pilih-event-laporan">Pilih kegiatan</label>
          <select v-if="list.length > 1" id="pilih-event-laporan" class="select pic-select" :value="eventId" @change="bukaLaporan(Number($event.target.value))">
            <option v-for="e in list" :key="e.id" :value="e.id">{{ e.judul }}</option>
          </select>
          <GBadge v-if="data && laporan.status === 'Final'" label="Laporan lengkap" tone="success" />
          <GBadge v-else-if="data" :label="laporan.status === 'Draft' ? 'Laporan draft' : 'Laporan belum dibuat'" tone="warn" />
        </div>
      </div>

      <div v-if="loading || (loadingDetail && !data)" class="card loading">Memuat laporan kegiatan...</div>
      <div v-else-if="error" class="card stack-12">
        <div class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ error }}</div>
        <div><button type="button" class="btn btn-secondary btn-sm" @click="muat">Coba lagi</button></div>
      </div>

      <div v-else-if="data" class="stack-20">
        <div class="grid-3">
          <div class="stat">
            <div class="stat-label">Kehadiran</div>
            <div class="stat-value">{{ hadir.hadir }} / {{ hadir.total }}</div>
            <div class="stat-note">{{ ringkasTidakHadir }}</div>
          </div>
          <div class="stat">
            <div class="stat-label">Anggota terlibat</div>
            <div class="stat-value">{{ hadir.total }}</div>
            <div class="stat-note">Seluruh Divisi IT menjadi panitia</div>
          </div>
          <div class="stat">
            <div class="stat-label">Rencana vs realisasi</div>
            <div class="stat-value" :class="nilaiRencana === 'Sesuai' ? 'forest' : ''" style="font-size: 26px">{{ nilaiRencana }}</div>
            <div class="stat-note">{{ catatanRencana }}</div>
          </div>
        </div>

        <div v-if="aksiError" class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ aksiError }}</div>

        <div class="report-grid">
          <!-- Laporan Kegiatan -->
          <section class="card">
            <div class="card-head">
              <h2 class="card-title">Laporan Kegiatan</h2>
              <GBadge :label="badgeLaporan.label" :tone="badgeLaporan.tone" />
            </div>
            <p class="meta">
              <template v-if="laporan.status !== 'Belum dibuat'">
                Disusun oleh <b class="strong">{{ kegiatan?.pic?.nama || 'PIC' }}</b>
                <template v-if="laporan.diperbarui_pada"> · {{ fmtTanggal(laporan.diperbarui_pada) }}</template>
              </template>
              <template v-else>{{ izin.sunting ? 'Belum ada laporan. Isi ringkasan kegiatan dan rekap ketidakhadiran di bawah.' : 'PIC belum menyusun laporan kegiatan.' }}</template>
            </p>

            <form v-if="editLaporan && izin.sunting" class="stack-16 mt-16" novalidate @submit.prevent="simpanLaporan">
              <div class="field">
                <label for="lap-ringkasan">Ringkasan kegiatan</label>
                <textarea id="lap-ringkasan" v-model="laporanForm.ringkasan" class="textarea" placeholder="Gambarkan jalannya kegiatan, capaian, dan hal penting yang perlu diketahui Product Manager."></textarea>
              </div>
              <div class="field">
                <label for="lap-rekap">Rekap ketidakhadiran</label>
                <textarea id="lap-rekap" v-model="laporanForm.rekap_ketidakhadiran" class="textarea" placeholder="Contoh: 12 anggota hadir. Tidak hadir: Aditya Wirawan (cuti) dan Mega Lestari (sakit)."></textarea>
                <span class="hint">Rekap otomatis dari data kehadiran: {{ data.rekap_otomatis || '-' }}</span>
              </div>
              <div class="field">
                <label for="lap-tautan">Tautan dokumentasi</label>
                <input id="lap-tautan" v-model="laporanForm.tautan_dokumentasi" class="input" type="url" maxlength="400" placeholder="https://drive.kurasimedia.co.id/..." />
                <span class="hint">Tautan foto, notulen, atau folder dokumentasi kegiatan.</span>
              </div>
              <div class="row wrap">
                <button v-if="laporan.status !== 'Belum dibuat'" type="button" class="btn btn-secondary" @click="editLaporan = false">Batal</button>
                <button type="submit" class="btn btn-primary" :disabled="proses">{{ proses ? 'Menyimpan...' : 'Simpan Laporan' }}</button>
              </div>
            </form>

            <template v-else>
              <div class="stack-16 mt-16">
                <div>
                  <div class="section-label">Ringkasan kegiatan</div>
                  <div class="read-box" :class="{ 'empty-read': !laporan.ringkasan }">{{ laporan.ringkasan || 'Belum diisi.' }}</div>
                </div>
                <div>
                  <div class="section-label">Rekap ketidakhadiran</div>
                  <div class="read-box" :class="{ 'empty-read': !laporan.rekap_ketidakhadiran }">{{ laporan.rekap_ketidakhadiran || 'Belum diisi.' }}</div>
                </div>
                <div>
                  <div class="section-label">Tautan dokumentasi</div>
                  <div v-if="laporan.tautan_dokumentasi" class="link-box">
                    <GIcon name="link" :size="17" />
                    <span>{{ laporan.tautan_dokumentasi }}</span>
                    <button type="button" class="icon-btn" aria-label="Salin tautan dokumentasi" @click="salinTautan"><GIcon name="copy" :size="17" /></button>
                  </div>
                  <div v-else class="read-box empty-read">Belum ada tautan dokumentasi.</div>
                </div>
              </div>

              <p class="meta mt-16">
                <template v-if="laporan.status === 'Final'">Laporan final. Perubahan tidak dapat dilakukan setelah difinalisasi.</template>
                <template v-else-if="laporan.status === 'Draft'">Laporan masih Draft. Tandai final agar tercatat pada evaluasi Monthly Meeting.</template>
                <template v-else>Tandai final setelah ringkasan kegiatan dan rekap ketidakhadiran lengkap.</template>
              </p>

              <template v-if="izin.sunting || izin.finalkan">
                <hr class="divider" />
                <div class="row wrap between">
                  <span class="meta">{{ izin.sunting ? 'Perubahan tersimpan sebagai Draft sampai ditandai final.' : 'Laporan sudah final.' }}</span>
                  <div class="row wrap">
                    <button v-if="izin.sunting" type="button" class="btn btn-secondary" @click="mulaiUbahLaporan">Ubah laporan</button>
                    <button v-if="izin.finalkan" type="button" class="btn btn-primary" :disabled="proses" @click="konfirmasiFinal = true">Tandai final</button>
                  </div>
                </div>
              </template>
            </template>
          </section>

          <!-- Evaluasi Monthly Meeting -->
          <section class="card">
            <div class="card-head">
              <div>
                <h2 class="card-title">Evaluasi Monthly Meeting</h2>
                <p class="card-sub">{{ evaluasi?.tanggal_monthly_meeting ? 'Monthly Meeting · ' + fmtTanggal(evaluasi.tanggal_monthly_meeting) : 'Dibahas pada Monthly Meeting Divisi IT' }}</p>
              </div>
            </div>

            <form v-if="editEvaluasi && izin.sunting_evaluasi" class="stack-16" novalidate @submit.prevent="simpanEvaluasi">
              <div class="field">
                <label for="ev-tanggal">Tanggal Monthly Meeting</label>
                <input id="ev-tanggal" v-model="evaluasiForm.tanggal_monthly_meeting" class="input" type="date" />
              </div>
              <div class="field">
                <label for="ev-diskusi">Ringkasan diskusi</label>
                <textarea id="ev-diskusi" v-model="evaluasiForm.ringkasan_diskusi" class="textarea" placeholder="Poin utama pembahasan kegiatan di Monthly Meeting."></textarea>
              </div>
              <div class="field">
                <label for="ev-perbaikan">Catatan perbaikan</label>
                <textarea id="ev-perbaikan" v-model="evaluasiForm.catatan_perbaikan" class="textarea" placeholder="Hal yang perlu diperbaiki untuk kegiatan berikutnya."></textarea>
              </div>
              <div class="row wrap">
                <button type="button" class="btn btn-secondary" @click="editEvaluasi = false">Batal</button>
                <button type="submit" class="btn btn-primary" :disabled="proses">{{ proses ? 'Menyimpan...' : 'Simpan Evaluasi' }}</button>
              </div>
            </form>

            <template v-else>
              <div class="stack-16">
                <div>
                  <div class="section-label">Ringkasan diskusi</div>
                  <div class="read-box" :class="{ 'empty-read': !evaluasi?.ringkasan_diskusi }">{{ evaluasi?.ringkasan_diskusi || (izin.sunting_evaluasi ? 'Belum diisi. Catat hasil pembahasan setelah Monthly Meeting.' : 'Belum diisi PIC.') }}</div>
                </div>
                <div>
                  <div class="section-label">Catatan perbaikan</div>
                  <div class="read-box" :class="{ 'empty-read': !evaluasi?.catatan_perbaikan }">{{ evaluasi?.catatan_perbaikan || (izin.sunting_evaluasi ? 'Belum diisi.' : 'Belum diisi PIC.') }}</div>
                </div>
              </div>

              <p v-if="evaluasi?.diperbarui_pada" class="meta mt-16">
                <GIcon name="users" :size="16" style="display: inline-block; vertical-align: -3px; margin-right: 4px" />
                Dicatat oleh {{ kegiatan?.pic?.nama || 'PIC' }} · {{ fmtTanggal(evaluasi.diperbarui_pada) }}
              </p>
              <p v-else-if="!izin.sunting_evaluasi" class="meta mt-16">Evaluasi belum dicatat PIC.</p>

              <template v-if="izin.sunting_evaluasi">
                <hr class="divider" />
                <div class="row wrap between">
                  <span class="meta">{{ isPM ? 'Anda dapat melihat catatan, hanya PIC yang dapat menyunting.' : 'Evaluasi dibahas dan dicatat PIC pada Monthly Meeting.' }}</span>
                  <button type="button" class="btn btn-secondary" @click="mulaiUbahEvaluasi">{{ evaluasi ? 'Ubah catatan evaluasi' : 'Isi catatan evaluasi' }}</button>
                </div>
              </template>
            </template>
          </section>
        </div>
      </div>
    </template>

    <GModal :open="konfirmasiFinal" title="Tandai laporan final?" subtitle="Laporan yang final tidak dapat diubah kembali." width="500px" @close="konfirmasiFinal = false">
      <p class="meta">Setelah difinalisasi, kegiatan ditandai selesai dan ringkasan laporan menjadi catatan resmi untuk evaluasi Monthly Meeting.</p>
      <div class="modal-foot">
        <button type="button" class="btn btn-secondary" @click="konfirmasiFinal = false">Batal</button>
        <button type="button" class="btn btn-primary" :disabled="proses" @click="finalkanLaporan">{{ proses ? 'Memproses...' : 'Ya, tandai final' }}</button>
      </div>
    </GModal>
  </AppShell>
</template>
