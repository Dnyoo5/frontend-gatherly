<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import { auth, setCrumb, toast } from '@/store'
import ProposalFormModal from '@/components/ProposalFormModal.vue'
import { fmtRupiah, fmtTanggal, fmtTanggalWaktu, fmtWaktu, TAHAP } from '@/format'

const route = useRoute()
const router = useRouter()
const list = ref([])
const detail = ref(null)
const loading = ref(true)
const loadingDetail = ref(false)
const error = ref('')
const detailError = ref('')
const tab = ref('Semua')
const modalOpen = ref(false)
const modalEvent = ref(null)
const confirmHapus = ref(false)
const proses = ref(false)

const isPM = computed(() => auth.user?.peran === 'Product Manager')
const tabs = computed(() => {
  const t = [
    { key: 'Semua', label: 'Semua', n: list.value.length },
    { key: 'Menunggu Persetujuan', label: 'Menunggu', n: list.value.filter((e) => e.status === 'Menunggu Persetujuan').length },
    { key: 'Disetujui', label: 'Disetujui', n: list.value.filter((e) => e.status === 'Disetujui').length },
    { key: 'Draft', label: 'Draft', n: list.value.filter((e) => e.status === 'Draft').length },
    { key: 'Ditolak', label: 'Ditolak', n: list.value.filter((e) => e.status === 'Ditolak').length },
  ]
  const revisi = list.value.filter((e) => e.status === 'Perlu Revisi').length
  if (revisi) t.push({ key: 'Perlu Revisi', label: 'Perlu Revisi', n: revisi })
  return t
})
const filtered = computed(() => (tab.value === 'Semua' ? list.value : list.value.filter((e) => e.status === tab.value)))
const catatanRevisi = computed(() => {
  const r = (detail.value?.riwayat_persetujuan || []).find((a) => a.tahap === 'PROPOSAL' && a.status === 'Perlu Revisi' && a.catatan)
  return r || null
})
const catatanDitolak = computed(() => {
  const r = (detail.value?.riwayat_persetujuan || []).find((a) => a.tahap === 'PROPOSAL' && a.status === 'Ditolak' && a.catatan)
  return r || null
})

function metaItem(e) {
  if (e.status === 'Draft') return `Diubah ${fmtTanggal(e.diperbarui_pada)}`
  if (e.status === 'Menunggu Persetujuan') return `Diajukan ${fmtTanggal(e.diperbarui_pada)}`
  if (e.status === 'Disetujui') return `Diajukan ${fmtTanggal(e.dibuat_pada)} · ${fmtTanggal(e.diperbarui_pada)}`
  return `Diajukan ${fmtTanggal(e.dibuat_pada)} · diputuskan ${fmtTanggal(e.diperbarui_pada)}`
}

async function muatList(pilihId = null) {
  try {
    list.value = await api('/events?scope=proposal')
    error.value = ''
    const ada = list.value.some((e) => e.id === pilihId)
    const target = ada ? pilihId : list.value[0]?.id
    if (target) await pilih(target)
    else detail.value = null
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function pilih(id) {
  loadingDetail.value = true
  detailError.value = ''
  try {
    detail.value = await api(`/events/${id}`)
    setCrumb(detail.value ? `Proposal / ${detail.value.judul}` : 'Proposal')
  } catch (e) {
    detailError.value = e.message
  } finally {
    loadingDetail.value = false
  }
}

function pilihDariList(e) {
  pilih(e.id)
  router.replace({ path: '/proposal', query: { id: e.id } })
}

watch(tab, () => {
  if (filtered.value.length && !filtered.value.some((e) => e.id === detail.value?.id)) pilihDariList(filtered.value[0])
})

function bukaTambah() {
  modalEvent.value = null
  modalOpen.value = true
}
function bukaUbah() {
  modalEvent.value = detail.value
  modalOpen.value = true
}
async function setelahSimpan(ev) {
  tab.value = 'Semua'
  await muatList(ev.id)
  router.replace({ path: '/proposal', query: { id: ev.id } })
}
async function ajukan() {
  if (!detail.value) return
  proses.value = true
  try {
    await api(`/events/${detail.value.id}/submit`, { method: 'POST' })
    toast('Proposal diajukan ke Product Manager.')
    await muatList(detail.value.id)
  } catch (e) {
    toast(e.message, 'error')
  } finally {
    proses.value = false
  }
}
async function hapus() {
  if (!detail.value) return
  proses.value = true
  try {
    const id = detail.value.id
    await api(`/events/${id}`, { method: 'DELETE' })
    confirmHapus.value = false
    toast('Draft proposal dihapus.')
    await muatList(null)
    router.replace({ path: '/proposal' })
  } catch (e) {
    toast(e.message, 'error')
  } finally {
    proses.value = false
  }
}

onMounted(() => {
  setCrumb('Proposal')
  const qid = Number(route.query.id) || null
  muatList(qid)
})
</script>

<template>
  <AppShell>
    <div class="page-head">
      <div>
        <h1 class="page-title">Proposal Kegiatan</h1>
        <p class="page-sub">Ajukan ide kegiatan, lalu pantau keputusan Product Manager di satu tempat.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-primary" @click="bukaTambah"><GIcon name="plus" :size="18" />Ajukan Ide</button>
      </div>
    </div>

    <div class="tabs" role="tablist" aria-label="Filter status proposal">
      <button v-for="t in tabs" :key="t.key" type="button" class="tab" :class="{ active: tab === t.key }" role="tab" :aria-selected="tab === t.key" @click="tab = t.key">{{ t.label }} ({{ t.n }})</button>
    </div>

    <div v-if="loading" class="card loading">Memuat proposal...</div>
    <div v-else-if="error" class="card stack-12">
      <div class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ error }}</div>
      <div><button type="button" class="btn btn-secondary btn-sm" @click="muatList()">Coba lagi</button></div>
    </div>
    <div v-else-if="!list.length" class="card">
      <GEmpty title="Belum ada proposal" text="Mulai dari ide kegiatan untuk tim. Simpan sebagai Draft, lalu ajukan ke Product Manager saat sudah siap.">
        <button type="button" class="btn btn-primary mt-8" @click="bukaTambah"><GIcon name="plus" :size="18" />Ajukan Ide</button>
      </GEmpty>
    </div>

    <div v-else class="split">
      <aside class="list-card" aria-label="Daftar proposal">
        <div class="list-title">{{ isPM ? 'Semua proposal' : 'Proposal saya' }}</div>
        <div v-if="!filtered.length" class="meta" style="padding: 8px 8px 12px">Tidak ada proposal pada filter ini.</div>
        <button v-for="e in filtered" :key="e.id" type="button" class="list-item" :class="{ active: detail?.id === e.id }" @click="pilihDariList(e)">
          <b>{{ e.judul }}</b>
          <div><GBadge :label="e.status" /></div>
          <div class="meta">{{ metaItem(e) }}</div>
        </button>
      </aside>

      <section class="card" aria-live="polite">
        <div v-if="loadingDetail" class="loading">Memuat detail proposal...</div>
        <div v-else-if="detailError" class="stack-12">
          <div class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ detailError }}</div>
          <div><button type="button" class="btn btn-secondary btn-sm" @click="pilih(detail?.id || list[0].id)">Coba lagi</button></div>
        </div>
        <template v-else-if="detail">
          <div class="detail-top">
            <GBadge :label="detail.status" />
            <span class="meta">Diajukan {{ fmtTanggalWaktu(detail.dibuat_pada) }}</span>
          </div>
          <h2 class="detail-title">{{ detail.judul }}</h2>
          <div class="detail-by">
            <GAvatar :nama="detail.pengaju?.nama" :inisial="detail.pengaju?.inisial" :size="30" />
            <span>Diajukan oleh <b class="strong">{{ detail.pengaju?.nama }}</b> · {{ detail.pengaju?.subteam }}</span>
          </div>
          <hr class="divider" />
          <div class="section-label">Deskripsi kegiatan</div>
          <p style="font-size: 13.5px; line-height: 1.6">{{ detail.deskripsi }}</p>

          <div class="card-soft mt-16">
            <div class="kv-grid">
              <div class="kv"><div class="k">Estimasi tanggal</div><div class="v">{{ detail.estimasi_tanggal ? fmtTanggal(detail.estimasi_tanggal) : 'Belum ditetapkan' }}</div></div>
              <div class="kv"><div class="k">Perkiraan anggaran</div><div class="v">{{ detail.anggaran !== null ? fmtRupiah(detail.anggaran) : 'Belum ditetapkan' }}</div></div>
              <div class="kv"><div class="k">Peserta</div><div class="v">14 anggota Divisi IT</div></div>
              <div class="kv"><div class="k">Lokasi</div><div class="v">{{ detail.lokasi || 'Belum ditetapkan' }}</div></div>
            </div>
          </div>

          <div v-if="catatanRevisi" class="note-box revision mt-16">
            <GIcon name="info" :size="18" />
            <div>
              <b>Catatan Product Manager · {{ fmtTanggal(catatanRevisi.diputuskan_pada) }}</b>
              <div class="pre-wrap mt-4">{{ catatanRevisi.catatan }}</div>
            </div>
          </div>
          <div v-if="catatanDitolak" class="note-box danger mt-16">
            <GIcon name="info" :size="18" />
            <div>
              <b>Alasan penolakan · {{ fmtTanggal(catatanDitolak.diputuskan_pada) }}</b>
              <div class="pre-wrap mt-4">{{ catatanDitolak.catatan }}</div>
            </div>
          </div>

          <div class="mt-20">
            <div class="section-label">Riwayat peninjauan</div>
            <div class="timeline">
              <div v-for="a in detail.riwayat_persetujuan" :key="a.id" class="tl-item">
                <span class="tl-dot" :class="a.status === 'Menunggu Persetujuan' ? 'active' : a.status === 'Ditolak' ? 'danger' : 'done'"></span>
                <div class="grow">
                  <b v-if="a.status === 'Menunggu Persetujuan'">{{ a.tahap === 'PROPOSAL' ? 'Diajukan' : 'Rencana diajukan' }} · {{ fmtTanggalWaktu(a.dibuat_pada) }}</b>
                  <b v-else>{{ a.status }} · {{ fmtTanggalWaktu(a.diputuskan_pada) }}</b>
                  <div class="meta">
                    <template v-if="a.status === 'Menunggu Persetujuan'">Menunggu tinjauan Product Manager.</template>
                    <template v-else>{{ a.tahap === 'PROPOSAL' ? 'Keputusan proposal' : 'Keputusan rencana v' + (a.rencana?.versi || '') }} oleh {{ a.diputuskan_oleh?.nama || 'Product Manager' }}.</template>
                  </div>
                  <div v-if="a.catatan" class="quote-note" :class="{ revision: a.status === 'Perlu Revisi' || a.status === 'Ditolak' }">{{ a.catatan }}</div>
                </div>
              </div>
              <div v-if="!detail.riwayat_persetujuan.length" class="meta">Belum diajukan ke Product Manager.</div>
            </div>
          </div>

          <div v-if="detail.status === 'Menunggu Persetujuan'" class="info-box mt-20">
            <GIcon name="info" :size="18" />
            <span>Keputusan dan catatan Product Manager akan muncul di halaman ini setelah ditinjau.</span>
          </div>
          <div v-else-if="detail.status === 'Disetujui'" class="info-box mt-20">
            <GIcon name="info" :size="18" />
            <span>Proposal disetujui. Tahap berikutnya: {{ TAHAP[detail.tahap] || detail.tahap }}. Semua anggota Divisi IT otomatis menjadi panitia.</span>
          </div>
          <div v-else-if="detail.status === 'Draft'" class="note-box mt-20">
            <GIcon name="file" :size="18" />
            <span>Proposal masih Draft. Periksa kembali detailnya, lalu ajukan ke Product Manager bila sudah siap.</span>
          </div>

          <div v-if="detail.izin?.ubah_proposal" class="row wrap mt-20">
            <button type="button" class="btn btn-secondary" @click="bukaUbah">Ubah Proposal</button>
            <button type="button" class="btn btn-primary" :disabled="proses" @click="ajukan">{{ detail.status === 'Perlu Revisi' ? 'Ajukan Ulang Proposal' : 'Ajukan ke Product Manager' }}</button>
            <button v-if="detail.status === 'Draft'" type="button" class="btn btn-danger" @click="confirmHapus = true">Hapus Draft</button>
          </div>
        </template>
      </section>
    </div>

    <ProposalFormModal :open="modalOpen" :event="modalEvent" @close="modalOpen = false" @saved="setelahSimpan" />

    <GModal :open="confirmHapus" title="Hapus draft proposal?" :subtitle="detail?.judul" width="460px" @close="confirmHapus = false">
      <p class="meta">Draft yang dihapus tidak dapat dikembalikan.</p>
      <div class="modal-foot">
        <button type="button" class="btn btn-secondary" @click="confirmHapus = false">Batal</button>
        <button type="button" class="btn btn-danger" :disabled="proses" @click="hapus">Hapus Draft</button>
      </div>
    </GModal>
  </AppShell>
</template>
