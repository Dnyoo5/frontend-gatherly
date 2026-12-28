<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/api'
import { auth, setCrumb, toast } from '@/store'
import { fmtJam, fmtRupiah, fmtTanggal, fmtTanggalWaktu } from '@/format'

const route = useRoute()
const queue = ref([])
const riwayat = ref([])
const tab = ref('perlu')
const selectedId = ref(null)
const loading = ref(true)
const error = ref('')
const catatan = ref('')
const formError = ref('')
const proses = ref(false)

const listAktif = computed(() => (tab.value === 'perlu' ? queue.value : riwayat.value))
const selected = computed(() => listAktif.value.find((a) => a.id === selectedId.value) || null)
const bisaPutuskan = computed(() => tab.value === 'perlu' && selected.value?.status === 'Menunggu Persetujuan')

async function muat(pilihId = null) {
  try {
    const [q, r] = await Promise.all([api('/approvals?status=menunggu'), api('/approvals?status=riwayat')])
    queue.value = q
    riwayat.value = r
    error.value = ''
    const list = tab.value === 'perlu' ? q : r
    if (pilihId && list.some((a) => a.id === pilihId)) selectedId.value = pilihId
    else if (!list.some((a) => a.id === selectedId.value)) selectedId.value = list[0]?.id || null
    catatan.value = ''
    formError.value = ''
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

function pilihItem(a) {
  selectedId.value = a.id
  catatan.value = ''
  formError.value = ''
}

function pindahTab(t) {
  tab.value = t
  catatan.value = ''
  formError.value = ''
  selectedId.value = listAktif.value[0]?.id || null
}

function bukaRiwayat(a) {
  tab.value = 'riwayat'
  pilihItem(a)
}

async function putuskan(keputusan) {
  if (!selected.value || proses.value) return
  formError.value = ''
  if (keputusan !== 'SETUJUI' && !catatan.value.trim()) {
    formError.value = 'Catatan wajib diisi bila menolak atau meminta revisi.'
    return
  }
  proses.value = true
  const idLama = selected.value.id
  const idx = listAktif.value.findIndex((a) => a.id === idLama)
  try {
    await api(`/approvals/${idLama}/decision`, { method: 'POST', body: { keputusan, catatan: catatan.value.trim() } })
    window.dispatchEvent(new Event('gatherly:nav'))
    toast(keputusan === 'SETUJUI' ? 'Dokumen disetujui.' : keputusan === 'TOLAK' ? 'Dokumen ditolak.' : 'Dokumen dikembalikan untuk revisi.')
    selectedId.value = null
    await muat(null)
    const next = listAktif.value[idx] || listAktif.value[idx - 1] || listAktif.value[0]
    selectedId.value = next?.id || null
  } catch (e) {
    formError.value = e.message
  } finally {
    proses.value = false
  }
}

watch(
  () => route.query.id,
  (v) => {
    const id = Number(v)
    if (id && listAktif.value.some((a) => a.id === id)) pilihItem({ id })
  },
)

onMounted(() => {
  setCrumb('Persetujuan / Proposal')
  const id = Number(route.query.id) || null
  if (id) selectedId.value = id
  muat(id)
})
</script>

<template>
  <AppShell>
    <div class="page-head">
      <div>
        <h1 class="page-title">Persetujuan</h1>
        <p class="page-sub">Tinjau proposal kegiatan dan rencana akhir sebelum kegiatan diumumkan ke Divisi IT.</p>
      </div>
      <div class="page-actions">
        <GBadge :label="`${queue.length} menunggu keputusan`" tone="warn" />
      </div>
    </div>

    <div class="tabs" role="tablist" aria-label="Antrean persetujuan">
      <button type="button" class="tab" :class="{ active: tab === 'perlu' }" role="tab" :aria-selected="tab === 'perlu'" @click="pindahTab('perlu')">Perlu ditinjau ({{ queue.length }})</button>
      <button type="button" class="tab" :class="{ active: tab === 'riwayat' }" role="tab" :aria-selected="tab === 'riwayat'" @click="pindahTab('riwayat')">Riwayat keputusan</button>
    </div>

    <div v-if="loading" class="card loading">Memuat antrean persetujuan...</div>
    <div v-else-if="error" class="card stack-12">
      <div class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ error }}</div>
      <div><button type="button" class="btn btn-secondary btn-sm" @click="muat()">Coba lagi</button></div>
    </div>

    <div v-else class="split">
      <aside class="list-card" aria-label="Daftar dokumen">
        <template v-if="tab === 'perlu'">
          <div class="list-title">Dokumen menunggu</div>
          <div v-if="!queue.length" class="meta" style="padding: 6px 8px 12px">Tidak ada dokumen yang menunggu tinjauan.</div>
          <button v-for="a in queue" :key="a.id" type="button" class="list-item" :class="{ active: selectedId === a.id }" @click="pilihItem(a)">
            <b>{{ a.kegiatan.judul }}</b>
            <div><GBadge :label="a.tahap === 'PROPOSAL' ? 'Proposal' : 'Rencana akhir'" tone="info" /></div>
            <div class="meta">{{ a.diajukan_oleh?.nama }} · {{ fmtTanggal(a.dibuat_pada) }}</div>
          </button>
          <template v-if="riwayat.length">
            <div class="list-sep"></div>
            <div class="list-sub">Riwayat terbaru</div>
            <button v-for="a in riwayat.slice(0, 3)" :key="a.id" type="button" class="list-item" @click="bukaRiwayat(a)">
              <b>{{ a.kegiatan.judul }}</b>
              <div class="row" style="gap: 8px; margin: 8px 0"><GBadge :label="a.status" /><span class="meta">Diputuskan {{ fmtTanggal(a.diputuskan_pada) }}</span></div>
            </button>
          </template>
        </template>
        <template v-else>
          <div class="list-title">Riwayat keputusan</div>
          <div v-if="!riwayat.length" class="meta" style="padding: 6px 8px 12px">Belum ada keputusan tercatat.</div>
          <button v-for="a in riwayat" :key="a.id" type="button" class="list-item" :class="{ active: selectedId === a.id }" @click="pilihItem(a)">
            <b>{{ a.kegiatan.judul }}</b>
            <div class="row" style="gap: 8px; margin: 8px 0"><GBadge :label="a.status" /><span class="meta">{{ a.tahap === 'PROPOSAL' ? 'Proposal' : 'Rencana v' + (a.rencana?.versi || '') }}</span></div>
            <div class="meta">Diputuskan {{ fmtTanggal(a.diputuskan_pada) }}</div>
          </button>
        </template>
      </aside>

      <section class="card">
        <template v-if="selected">
          <div class="detail-top">
            <div class="chips">
              <GBadge :label="selected.tahap === 'PROPOSAL' ? 'Proposal kegiatan' : 'Rencana akhir'" tone="info" />
              <GBadge :label="selected.status" />
            </div>
            <span class="meta">Diajukan {{ fmtTanggal(selected.dibuat_pada) }}</span>
          </div>
          <h2 class="detail-title">{{ selected.kegiatan.judul }}</h2>
          <p class="meta mt-8">
            Diajukan oleh <b class="strong">{{ selected.diajukan_oleh?.nama }}</b> · {{ selected.diajukan_oleh?.subteam }}
            <template v-if="selected.tahap === 'PROPOSAL'"> · 14 anggota calon peserta</template>
            <template v-else> · Rencana akhir versi {{ selected.rencana?.versi }}</template>
          </p>
          <hr class="divider" />

          <template v-if="selected.tahap === 'PROPOSAL'">
            <div class="approval-body">
              <div>
                <div class="section-label">Deskripsi kegiatan</div>
                <p style="font-size: 13.5px; line-height: 1.65">{{ selected.kegiatan.deskripsi }}</p>
              </div>
              <div class="card-soft">
                <div class="kv-grid">
                  <div class="kv"><div class="k">Estimasi tanggal</div><div class="v">{{ selected.kegiatan.estimasi_tanggal ? fmtTanggal(selected.kegiatan.estimasi_tanggal) : 'Belum ditetapkan' }}</div></div>
                  <div class="kv"><div class="k">Perkiraan anggaran</div><div class="v">{{ selected.kegiatan.anggaran !== null ? fmtRupiah(selected.kegiatan.anggaran) : 'Belum ditetapkan' }}</div></div>
                  <div class="kv"><div class="k">Lokasi</div><div class="v">{{ selected.kegiatan.lokasi || 'Belum ditetapkan' }}</div></div>
                  <div class="kv"><div class="k">Peserta</div><div class="v">14 anggota Divisi IT</div></div>
                </div>
              </div>
            </div>
          </template>
          <template v-else-if="selected.rencana">
            <div class="approval-body single">
              <div class="card-soft plan-read">
                <div class="kv-grid">
                  <div class="kv"><div class="k">Tanggal</div><div class="v">{{ fmtTanggal(selected.rencana.mulai) }}</div></div>
                  <div class="kv"><div class="k">Waktu</div><div class="v">{{ fmtJam(selected.rencana.mulai) }} - {{ fmtJam(selected.rencana.selesai) }} WIB</div></div>
                  <div class="kv"><div class="k">Lokasi</div><div class="v">{{ selected.rencana.lokasi }}</div></div>
                  <div class="kv"><div class="k">Anggaran</div><div class="v">{{ fmtRupiah(selected.rencana.anggaran) }}</div></div>
                </div>
                <hr class="divider" />
                <div class="section-label">Agenda</div>
                <div class="agenda-text">{{ selected.rencana.agenda }}</div>
                <hr class="divider" />
                <div class="section-label">Tujuan kegiatan</div>
                <p style="font-size: 13px; line-height: 1.6; color: var(--muted)">{{ selected.kegiatan.deskripsi }}</p>
              </div>
            </div>
          </template>

          <template v-if="bisaPutuskan">
            <div class="field mt-20">
              <label for="catatan-pm">Catatan Product Manager</label>
              <textarea id="catatan-pm" v-model="catatan" class="textarea" placeholder="Tulis catatan untuk pengaju. Wajib diisi bila menolak atau meminta revisi."></textarea>
              <span class="hint">Catatan tersimpan di riwayat persetujuan dan tampil untuk pengaju.</span>
            </div>
            <div v-if="formError" class="alert-danger mt-12" role="alert"><GIcon name="alert" :size="18" />{{ formError }}</div>
            <hr class="divider" />
            <div class="row wrap between">
              <span class="meta">Keputusan dicatat atas nama {{ auth.user?.nama }}, {{ auth.user?.peran }}.</span>
              <div class="row wrap">
                <button type="button" class="btn btn-secondary" :disabled="proses" @click="putuskan('REVISI')">Minta Revisi</button>
                <button type="button" class="btn btn-danger" :disabled="proses" @click="putuskan('TOLAK')">Tolak</button>
                <button type="button" class="btn btn-primary" :disabled="proses" @click="putuskan('SETUJUI')">{{ selected.tahap === 'PROPOSAL' ? 'Setujui Proposal' : 'Setujui Rencana' }}</button>
              </div>
            </div>
          </template>
          <template v-else-if="selected.status && selected.status !== 'Menunggu Persetujuan'">
            <div class="mt-20" :class="selected.status === 'Perlu Revisi' ? 'note-box revision' : selected.status === 'Ditolak' ? 'note-box danger' : 'info-box'">
              <GIcon :name="selected.status === 'Disetujui' ? 'check' : 'info'" :size="18" />
              <div>
                <b>{{ selected.status }} oleh {{ selected.diputuskan_oleh?.nama || 'Product Manager' }} · {{ fmtTanggalWaktu(selected.diputuskan_pada) }}</b>
                <div v-if="selected.catatan" class="pre-wrap mt-4">"{{ selected.catatan }}"</div>
                <div v-else class="mt-4">Tidak ada catatan tambahan.</div>
              </div>
            </div>
          </template>
        </template>
        <GEmpty v-else :title="tab === 'perlu' ? 'Antrean bersih' : 'Belum ada riwayat'" :text="tab === 'perlu' ? 'Tidak ada dokumen yang menunggu keputusan Anda saat ini.' : 'Keputusan yang sudah dibuat akan tercatat di sini.'" />
      </section>
    </div>
  </AppShell>
</template>
