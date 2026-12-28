<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import { auth, setCrumb, toast } from '@/store'
import { dariLocalInput, fmtJam, fmtRupiah, fmtTanggal, fmtTanggalPanjang, fmtTanggalWaktu, fmtWaktu, keLocalInput } from '@/format'

const route = useRoute()
const router = useRouter()
const eventId = computed(() => Number(route.params.id) || null)
const isPM = computed(() => auth.user?.peran === 'Product Manager')

const list = ref([])
const detail = ref(null)
const ann = ref(null)
const loading = ref(true)
const error = ref('')
const proses = ref(false)
const editing = ref(false)
const formError = ref('')
const form = reactive({ mulai: '', selesai: '', lokasi: '', anggaran: null, agenda: '' })

const latest = computed(() => detail.value?.rencana?.[0] || null)
const canManage = computed(() => !!detail.value?.izin?.kelola_kegiatan)
const announced = computed(() => !!detail.value?.diumumkan_pada)
const formTerbuka = computed(() => {
  if (!canManage.value || announced.value || !detail.value) return false
  if (!latest.value) return true
  if (latest.value.status === 'Draft') return editing.value
  return latest.value.status === 'Perlu Revisi' || latest.value.status === 'Ditolak'
})
const perluRevisi = computed(() => ['Perlu Revisi', 'Ditolak'].includes(latest.value?.status))
const statusPlan = computed(() => {
  if (!latest.value) return { label: 'Belum disusun', tone: 'neutral' }
  return { label: latest.value.status }
})
const langkah = computed(() => {
  const d = detail.value
  if (!d) return []
  const disetujui = (d.rencana || []).some((p) => p.status === 'Disetujui')
  const selesai = [true, !!d.pic, disetujui, !!d.diumumkan_pada, d.tahap === 'SELESAI']
  const labels = ['Proposal disetujui', 'PIC ditetapkan', 'Rencana disetujui', 'Diumumkan', 'Selesai']
  const cur = selesai.findIndex((v) => !v)
  return labels.map((label, i) => ({ label, state: selesai[i] ? 'done' : i === cur ? 'current' : 'next' }))
})
const statusAnn = computed(() => {
  if (announced.value) return { label: 'Sudah diumumkan', tone: 'success' }
  if (latest.value?.status === 'Disetujui') return { label: canManage.value ? 'Siap diumumkan' : 'Menunggu pengumuman', tone: 'warn' }
  return { label: 'Terkunci', tone: 'neutral' }
})
const subjudul = computed(() => {
  const d = detail.value
  if (!d) return ''
  const lp = latest.value
  if (lp) return `${d.judul} · ${fmtTanggalPanjang(lp.mulai)} · ${fmtWaktu(lp.mulai)}`
  return `${d.judul} · ${d.status}`
})
const statusKegiatan = (e) => {
  if (e.tahap === 'SELESAI') return { label: 'Selesai', tone: 'success' }
  if (e.tahap === 'DIUMUMKAN') return { label: 'Sudah diumumkan', tone: 'success' }
  if (e.tahap === 'RENCANA') return { label: 'Rencana', tone: 'info' }
  return { label: 'Pemilihan PIC', tone: 'warn' }
}

function isiForm(p) {
  form.mulai = keLocalInput(p?.mulai || '')
  form.selesai = keLocalInput(p?.selesai || '')
  form.lokasi = p?.lokasi || detail.value?.lokasi || ''
  form.anggaran = p?.anggaran ?? detail.value?.anggaran ?? null
  form.agenda = p?.agenda || ''
  formError.value = ''
}

function payload() {
  return {
    mulai: dariLocalInput(form.mulai),
    selesai: dariLocalInput(form.selesai),
    lokasi: form.lokasi.trim(),
    anggaran: form.anggaran === '' || form.anggaran === null ? 0 : Number(form.anggaran),
    agenda: form.agenda.trim(),
  }
}

function validasi(body) {
  if (!body.mulai || !body.selesai) return 'Tanggal dan waktu mulai serta selesai wajib diisi.'
  if (new Date(body.selesai) <= new Date(body.mulai)) return 'Waktu selesai harus setelah waktu mulai.'
  if (body.lokasi.length < 2) return 'Lokasi wajib diisi.'
  if (body.anggaran < 0 || Number.isNaN(body.anggaran)) return 'Anggaran tidak valid.'
  if (body.agenda.length < 10) return 'Agenda minimal 10 karakter.'
  return ''
}

async function muat() {
  loading.value = true
  error.value = ''
  editing.value = false
  try {
    if (!eventId.value) {
      list.value = await api('/events?scope=kegiatan')
      detail.value = null
      setCrumb('Kegiatan')
      return
    }
    const [d, a] = await Promise.all([api(`/events/${eventId.value}`), api(`/events/${eventId.value}/announcement`)])
    detail.value = d
    ann.value = a
    isiForm(d.rencana?.[0] || null)
    setCrumb(`Kegiatan / ${d.judul}`)
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function muatUlang() {
  try {
    const [d, a] = await Promise.all([api(`/events/${eventId.value}`), api(`/events/${eventId.value}/announcement`)])
    detail.value = d
    ann.value = a
  } catch (e) {
    toast(e.message, 'error')
  }
}

function mulaiUbah() {
  isiForm(latest.value)
  editing.value = true
}

function batalUbah() {
  isiForm(latest.value)
  editing.value = false
}

async function aksi(fn) {
  if (proses.value) return
  formError.value = ''
  proses.value = true
  try {
    await fn()
  } catch (e) {
    formError.value = e.message
    toast(e.message, 'error')
  } finally {
    proses.value = false
  }
}

function simpanDraftBaru() {
  const body = payload()
  const err = validasi(body)
  if (err) return (formError.value = err)
  aksi(async () => {
    await api(`/events/${eventId.value}/plans`, { method: 'POST', body })
    toast('Draft rencana disimpan.')
    await muatUlang()
    isiForm(latest.value)
    editing.value = false
  })
}

function ajukanUlangDariForm() {
  const body = payload()
  const err = validasi(body)
  if (err) return (formError.value = err)
  aksi(async () => {
    const baru = await api(`/events/${eventId.value}/plans`, { method: 'POST', body })
    await api(`/events/${eventId.value}/plans/${baru.id}/submit`, { method: 'POST' })
    toast('Rencana revisi diajukan ke Product Manager.')
    await muatUlang()
    isiForm(latest.value)
    editing.value = false
  })
}

function simpanPerubahanDraft(lanjutAjukan = false) {
  const body = payload()
  const err = validasi(body)
  if (err) return (formError.value = err)
  aksi(async () => {
    await api(`/events/${eventId.value}/plans/${latest.value.id}`, { method: 'PATCH', body })
    if (lanjutAjukan) {
      await api(`/events/${eventId.value}/plans/${latest.value.id}/submit`, { method: 'POST' })
      toast('Rencana diajukan ke Product Manager.')
    } else {
      toast('Draft rencana diperbarui.')
    }
    await muatUlang()
    isiForm(latest.value)
    editing.value = false
  })
}

function ajukanDraft() {
  aksi(async () => {
    await api(`/events/${eventId.value}/plans/${latest.value.id}/submit`, { method: 'POST' })
    toast('Rencana diajukan ke Product Manager.')
    await muatUlang()
  })
}

async function salinTeks() {
  try {
    await navigator.clipboard.writeText(ann.value?.teks || '')
    toast('Teks pengumuman disalin.')
  } catch {
    toast('Gagal menyalin otomatis. Pilih teks lalu salin manual.', 'error')
  }
}

function tandaiDiumumkan() {
  aksi(async () => {
    const res = await api(`/events/${eventId.value}/announcement/acknowledge`, { method: 'POST' })
    ann.value = res
    toast('Kegiatan ditandai sudah diumumkan.')
    await muatUlang()
  })
}

function buka(id) {
  router.push(`/kegiatan/${id}`)
}

watch(eventId, () => {
  muat()
})

onMounted(muat)
</script>

<template>
  <AppShell>
    <!-- Daftar kegiatan -->
    <template v-if="!eventId">
      <div class="page-head">
        <div>
          <h1 class="page-title">Kegiatan</h1>
          <p class="page-sub">Pantau rencana, kepanitiaan, dan pengumuman kegiatan yang sudah disetujui.</p>
        </div>
      </div>
      <div v-if="loading" class="card loading">Memuat kegiatan...</div>
      <div v-else-if="error" class="card stack-12">
        <div class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ error }}</div>
        <div><button type="button" class="btn btn-secondary btn-sm" @click="muat">Coba lagi</button></div>
      </div>
      <div v-else-if="!list.length" class="card">
        <GEmpty title="Belum ada kegiatan" text="Kegiatan muncul di sini setelah proposal disetujui dan tahap pemilihan PIC dimulai." />
      </div>
      <div v-else class="grid-2">
        <article v-for="e in list" :key="e.id" class="card">
          <div class="row wrap" style="margin-bottom: 12px">
            <GBadge :label="statusKegiatan(e).label" :tone="statusKegiatan(e).tone" />
            <GBadge v-if="e.rencana_terbaru" :label="'Rencana v' + e.rencana_terbaru.versi + ' · ' + e.rencana_terbaru.status" :tone="e.rencana_terbaru.status === 'Disetujui' ? 'success' : e.rencana_terbaru.status === 'Perlu Revisi' ? 'revision' : e.rencana_terbaru.status === 'Ditolak' ? 'danger' : 'neutral'" />
            <GBadge v-if="e.pic?.id === auth.user?.id" label="Anda PIC" tone="info" />
          </div>
          <h2 class="card-title" style="font-size: 19px">{{ e.judul }}</h2>
          <p class="meta mt-8">{{ e.rencana_terbaru ? fmtTanggalPanjang(e.rencana_terbaru.mulai) + ' · ' + fmtWaktu(e.rencana_terbaru.mulai) : e.estimasi_tanggal ? 'Estimasi ' + fmtTanggalPanjang(e.estimasi_tanggal) : 'Tanggal belum ditetapkan' }} · {{ e.rencana_terbaru?.lokasi || e.lokasi || 'Lokasi belum ditetapkan' }}</p>
          <div class="row" style="margin-top: 14px">
            <GAvatar :nama="e.pic?.nama || 'Belum ada'" :inisial="e.pic?.inisial" :size="28" />
            <span class="meta">PIC: <b class="strong">{{ e.pic?.nama || 'Belum ditetapkan' }}</b>{{ e.pic ? ' · ' + e.pic.subteam : '' }}</span>
          </div>
          <hr class="divider" />
          <div class="row wrap">
            <button type="button" class="btn btn-secondary btn-sm" @click="buka(e.id)">Buka</button>
            <router-link v-if="e.diumumkan_pada" :to="'/kehadiran/' + e.id" class="btn btn-ghost btn-sm">Kehadiran</router-link>
            <router-link v-if="e.pic?.id === auth.user?.id && e.diumumkan_pada" :to="'/laporan/' + e.id" class="btn btn-ghost btn-sm">Laporan</router-link>
          </div>
        </article>
      </div>
    </template>

    <!-- Detail kegiatan -->
    <template v-else>
      <div class="page-head">
        <div>
          <h1 class="page-title">Kegiatan</h1>
          <p class="page-sub">{{ subjudul }}</p>
        </div>
        <div class="page-actions">
          <router-link to="/kegiatan" class="btn btn-ghost">Semua Kegiatan</router-link>
          <router-link v-if="latest?.status === 'Disetujui' || announced" :to="'/kehadiran/' + eventId" class="btn btn-secondary">Lihat Kehadiran</router-link>
          <router-link v-if="announced && (canManage || isPM)" :to="'/laporan/' + eventId" class="btn btn-primary">Laporan &amp; Evaluasi</router-link>
        </div>
      </div>

      <div v-if="loading" class="card loading">Memuat kegiatan...</div>
      <div v-else-if="error" class="card stack-12">
        <div class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ error }}</div>
        <div><button type="button" class="btn btn-secondary btn-sm" @click="muat">Coba lagi</button></div>
      </div>

      <template v-else-if="detail">
        <ol class="stepper" aria-label="Tahapan kegiatan">
          <li v-for="(s, i) in langkah" :key="s.label" class="step" :class="s.state">
            <span class="circle"><GIcon v-if="s.state === 'done'" name="check" :size="15" /><template v-else>{{ i + 1 }}</template></span>
            <span class="step-label">{{ s.label }}</span>
          </li>
        </ol>

        <div class="event-grid">
          <section class="card">
            <div class="card-head">
              <div>
                <h2 class="card-title">Rencana kegiatan</h2>
                <p class="card-sub" v-if="detail.pic">PIC: {{ detail.pic.nama }} · {{ detail.pic.subteam }}</p>
                <p class="card-sub" v-else>PIC belum ditetapkan.</p>
              </div>
              <div v-if="latest" class="chips">
                <GBadge :label="'Rencana v' + latest.versi" tone="neutral" />
                <GBadge :label="statusPlan.label" :tone="statusPlan.tone" />
              </div>
            </div>

            <div v-if="latest?.catatan && perluRevisi" class="note-box revision" style="margin-bottom: 16px">
              <GIcon name="info" :size="18" />
              <div>
                <b>Catatan Product Manager · {{ fmtTanggal(detail.riwayat_persetujuan?.find((a) => a.rencana?.id === latest.id)?.diputuskan_pada) }}</b>
                <div class="pre-wrap mt-4">{{ latest.catatan }}</div>
              </div>
            </div>

            <!-- Form rencana -->
            <form v-if="formTerbuka" class="plan-edit" novalidate @submit.prevent="latest ? (latest.status === 'Draft' ? simpanPerubahanDraft(false) : null) : simpanDraftBaru()">
              <div class="form-grid">
                <div class="field">
                  <label for="pl-mulai">Mulai</label>
                  <input id="pl-mulai" v-model="form.mulai" class="input" type="datetime-local" />
                </div>
                <div class="field">
                  <label for="pl-selesai">Selesai</label>
                  <input id="pl-selesai" v-model="form.selesai" class="input" type="datetime-local" />
                </div>
                <div class="field">
                  <label for="pl-lokasi">Lokasi</label>
                  <input id="pl-lokasi" v-model="form.lokasi" class="input" maxlength="160" placeholder="Contoh: Ruang Rapat Melati" />
                </div>
                <div class="field">
                  <label for="pl-anggaran">Anggaran (Rp)</label>
                  <input id="pl-anggaran" v-model="form.anggaran" class="input" type="number" min="0" step="10000" placeholder="750000" />
                </div>
                <div class="field span-2">
                  <label for="pl-agenda">Agenda</label>
                  <textarea id="pl-agenda" v-model="form.agenda" class="textarea" placeholder="Tuliskan susunan acara, satu baris per bagian."></textarea>
                  <span class="hint">Agenda tampil di pratinjau pengumuman Telegram dan laporan kegiatan.</span>
                </div>
              </div>
              <div v-if="formError" class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ formError }}</div>
              <div class="plan-actions">
                <span class="meta">
                  <template v-if="!latest">Rencana baru akan tersimpan sebagai Draft v1.</template>
                  <template v-else-if="latest.status === 'Draft'">Draft v{{ latest.versi }} belum terlihat oleh Product Manager.</template>
                  <template v-else>{{ latest.status === 'Ditolak' ? 'Rencana ditolak.' : 'Rencana perlu revisi.' }} Menyimpan akan membuat Draft v{{ latest.versi + 1 }}.</template>
                </span>
                <div class="row wrap">
                  <button v-if="latest && latest.status === 'Draft'" type="button" class="btn btn-secondary" :disabled="proses" @click="batalUbah">Batal</button>
                  <template v-if="!latest">
                    <button type="button" class="btn btn-primary" :disabled="proses" @click="simpanDraftBaru">Simpan Draft</button>
                  </template>
                  <template v-else-if="latest.status === 'Draft'">
                    <button type="button" class="btn btn-secondary" :disabled="proses" @click="simpanPerubahanDraft(false)">Simpan Perubahan</button>
                    <button type="button" class="btn btn-primary" :disabled="proses" @click="simpanPerubahanDraft(true)">Simpan &amp; Ajukan</button>
                  </template>
                  <template v-else>
                    <button type="button" class="btn btn-secondary" :disabled="proses" @click="simpanDraftBaru">Simpan sebagai Draft</button>
                    <button type="button" class="btn btn-primary" :disabled="proses" @click="ajukanUlangDariForm">Ajukan Ulang Rencana</button>
                  </template>
                </div>
              </div>
            </form>

            <!-- Tampilan rencana -->
            <template v-else-if="latest">
              <div class="plan-fields">
                <div class="kv"><div class="k">Tanggal</div><div class="v">{{ fmtTanggalPanjang(latest.mulai) }}</div></div>
                <div class="kv"><div class="k">Waktu</div><div class="v">{{ fmtJam(latest.mulai) }} - {{ fmtJam(latest.selesai) }} WIB</div></div>
                <div class="kv"><div class="k">Lokasi</div><div class="v">{{ latest.lokasi }}</div></div>
                <div class="kv"><div class="k">Anggaran</div><div class="v">{{ fmtRupiah(latest.anggaran) }}</div></div>
                <div class="kv span-2"><div class="k">Agenda</div><div class="v pre-wrap" style="font-weight: 500; margin-top: 6px; line-height: 1.6">{{ latest.agenda }}</div></div>
              </div>

              <div v-if="latest.status === 'Menunggu Persetujuan'" class="info-box mt-20">
                <GIcon name="info" :size="18" />
                <span>Rencana v{{ latest.versi }} sedang menunggu tinjauan Product Manager. Pengumuman belum dapat dilakukan.</span>
              </div>
              <div v-else-if="latest.status === 'Disetujui'" class="info-box mt-20">
                <GIcon name="check" :size="18" />
                <span>Rencana v{{ latest.versi }} disetujui Product Manager.{{ announced ? ' Kegiatan sudah diumumkan dan rencana terkunci.' : '' }}</span>
              </div>
              <div v-else-if="latest.status === 'Perlu Revisi' && !canManage" class="note-box revision mt-20">
                <GIcon name="info" :size="18" />
                <span>Rencana v{{ latest.versi }} menunggu revisi dari PIC.</span>
              </div>

              <div v-if="canManage && !announced && latest.status === 'Draft'" class="plan-actions">
                <span class="meta">Draft v{{ latest.versi }} belum terlihat oleh Product Manager.</span>
                <div class="row wrap">
                  <button type="button" class="btn btn-secondary" :disabled="proses" @click="mulaiUbah"><GIcon name="edit" :size="16" />Ubah Rencana</button>
                  <button type="button" class="btn btn-primary" :disabled="proses" @click="ajukanDraft">Ajukan ke Product Manager</button>
                </div>
              </div>

              <div v-if="detail.rencana.length > 1" class="mt-24">
                <div class="section-label">Riwayat versi</div>
                <div class="version-list">
                  <div v-for="p in detail.rencana" :key="p.id" class="version-row">
                    <span><b class="strong">v{{ p.versi }}</b>{{ p.diajukan_pada ? ' · diajukan ' + fmtTanggalWaktu(p.diajukan_pada) : ' · belum diajukan' }}</span>
                    <GBadge :label="p.status" />
                  </div>
                </div>
              </div>
            </template>

            <template v-else>
              <div class="info-box">
                <GIcon name="info" :size="18" />
                <span>{{ canManage ? 'Belum ada rencana. Isi formulir di atas untuk menyusun rencana v1, lalu ajukan ke Product Manager.' : 'PIC belum menyusun rencana kegiatan.' }}</span>
              </div>
            </template>
          </section>

          <aside class="stack-20">
            <section class="card card-tight">
              <div class="card-head" style="margin-bottom: 10px">
                <h2 class="card-title">Pengumuman</h2>
                <GBadge :label="statusAnn.label" :tone="statusAnn.tone" />
              </div>

              <template v-if="announced">
                <p class="meta">Ditandai sudah diumumkan {{ fmtTanggalWaktu(detail.diumumkan_pada) }} oleh PIC.</p>
                <div class="preview-text mt-12">{{ ann?.teks }}</div>
                <div class="note-box mt-12">
                  <GIcon name="send" :size="18" />
                  <span>Pengumuman dikirim manual oleh PIC melalui grup Telegram IT. Gatherly tidak terhubung ke Telegram.</span>
                </div>
              </template>

              <template v-else-if="latest?.status === 'Disetujui'">
                <template v-if="canManage">
                  <p class="meta">Salin teks berikut, kirim manual ke grup Telegram IT, lalu tandai di sini.</p>
                  <div class="preview-text mt-12">{{ ann?.teks }}</div>
                  <div class="row wrap mt-12">
                    <button type="button" class="btn btn-ghost btn-sm" @click="salinTeks"><GIcon name="copy" :size="16" />Salin teks</button>
                    <button type="button" class="btn btn-primary btn-sm" :disabled="proses" @click="tandaiDiumumkan">Tandai sudah diumumkan</button>
                  </div>
                  <div class="note-box mt-12">
                    <GIcon name="info" :size="18" />
                    <span>Gatherly tidak terhubung ke Telegram. Pengumuman dikirim manual oleh PIC.</span>
                  </div>
                </template>
                <template v-else>
                  <p class="meta">Rencana akhir sudah disetujui. PIC belum menandai pengumuman.</p>
                  <div class="note-box mt-12">
                    <GIcon name="clock" :size="18" />
                    <span>Pengumuman dikirim manual oleh PIC melalui grup Telegram IT. Setelah ditandai, kehadiran dapat direkap.</span>
                  </div>
                </template>
              </template>

              <template v-else>
                <div class="note-box locked">
                  <GIcon name="lock" :size="18" />
                  <div>
                    <b>Pengumuman terkunci</b>
                    <div class="mt-4">Tombol pengumuman aktif setelah rencana akhir disetujui Product Manager.</div>
                  </div>
                </div>
                <button type="button" class="btn btn-sm btn-block mt-12" disabled>Tandai sudah diumumkan</button>
                <div class="note-box mt-12">
                  <GIcon name="info" :size="18" />
                  <span>Gatherly tidak terhubung ke Telegram. Pengumuman dikirim manual oleh PIC.</span>
                </div>
              </template>
            </section>

            <section class="card card-tight">
              <div class="card-head" style="margin-bottom: 8px">
                <h2 class="card-title">Kepanitiaan</h2>
                <GBadge :label="`${detail.panitia.length} anggota`" tone="neutral" />
              </div>
              <div v-for="p in detail.panitia.slice(0, 6)" :key="p.id" class="member-row">
                <GAvatar :nama="p.nama" :inisial="p.inisial" :size="28" />
                <div class="grow"><b>{{ p.nama }}</b><span>{{ p.subteam }}</span></div>
              </div>
              <p v-if="detail.panitia.length > 6" class="meta mt-4">dan {{ detail.panitia.length - 6 }} anggota lainnya</p>
              <hr class="divider" />
              <p class="meta">Seluruh anggota Divisi IT otomatis menjadi panitia setelah proposal disetujui.</p>
              <div v-if="announced || latest?.status === 'Disetujui'" class="row wrap mt-12">
                <router-link :to="'/kehadiran/' + eventId" class="btn btn-ghost btn-sm">Lihat kehadiran</router-link>
              </div>
            </section>
          </aside>
        </div>
      </template>
    </template>
  </AppShell>
</template>
