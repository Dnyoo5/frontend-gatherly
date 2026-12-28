<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import { auth, setCrumb } from '@/store'
import ProposalFormModal from '@/components/ProposalFormModal.vue'
import { fmtRupiah, fmtTanggal, fmtTanggalPanjang, fmtTanggalWaktu, fmtWaktu, parseDate, sapaan } from '@/format'

const router = useRouter()
const data = ref(null)
const loading = ref(true)
const error = ref('')
const modalIde = ref(false)

const peran = computed(() => auth.user?.peran)
const namaDepan = computed(() => (auth.user?.nama || '').split(' ')[0])
const sapaanTeks = computed(() => `${sapaan()}, ${namaDepan.value}` + (peran.value === 'Product Manager' ? '' : ''))

const subjudul = computed(() => {
  const hari = fmtTanggalPanjang(new Date())
  if (!data.value) return hari
  if (peran.value === 'Product Manager') {
    const n = data.value.fokus?.jumlah || 0
    return `${hari} · ${n ? `Ada ${n} dokumen yang menunggu keputusan Anda.` : 'Tidak ada dokumen yang menunggu keputusan Anda.'}`
  }
  if (peran.value === 'PIC') return `${hari} · Berikut kegiatan yang Anda pimpin dan langkah berikutnya.`
  if (peran.value === 'Administrator') return `${hari} · Ringkasan akun dan peran di ruang kerja Divisi IT.`
  return `${hari} · Berikut ringkasan kegiatan dan tindakan yang perlu Anda lihat.`
})

const eventFokus = computed(() => {
  const f = data.value?.fokus
  if (!f || !f.kegiatan_id) return null
  return (data.value.agenda || []).find((a) => a.id === f.kegiatan_id) || null
})

const agendaTerdekat = computed(() => {
  const list = data.value?.agenda || []
  return list.find((a) => a.tahap !== 'SELESAI') || list[0] || null
})

const agendaSaya = computed(() => (data.value?.agenda || []).filter((a) => a.milik_saya))

function labelTahap(ev) {
  if (ev.tahap === 'DIUMUMKAN' || ev.tahap === 'SELESAI') return 'Sudah diumumkan'
  return { PEMILIHAN_PIC: 'Pemilihan PIC', RENCANA: 'Rencana' }[ev.tahap] || 'Kegiatan'
}

function kelasNilai(label) {
  const l = (label || '').toLowerCase()
  if (l.includes('revisi') || l.includes('ditolak') || l.includes('tidak hadir')) return 'accent'
  return ''
}

function inisialDot(tone) {
  return tone || 'info'
}

async function muat() {
  loading.value = true
  error.value = ''
  try {
    data.value = await api('/dashboard')
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function setelahSimpan(ev) {
  await muat()
  if (ev?.id) router.push({ path: '/proposal', query: { id: ev.id } })
}

onMounted(() => {
  setCrumb('Beranda')
  muat()
})
</script>

<template>
  <AppShell>
    <div class="page-head">
      <div>
        <h1 class="page-title">{{ sapaanTeks }}</h1>
        <p class="page-sub">{{ subjudul }}</p>
      </div>
      <div class="page-actions">
        <button v-if="peran === 'Employee'" type="button" class="btn btn-primary" @click="modalIde = true"><GIcon name="plus" :size="18" />Ajukan Ide</button>
        <router-link v-if="peran === 'Product Manager'" to="/persetujuan" class="btn btn-primary">Buka Persetujuan</router-link>
        <router-link v-if="peran === 'PIC'" to="/kegiatan" class="btn btn-primary">Lihat Kegiatan</router-link>
        <router-link v-if="peran === 'Administrator'" to="/pengguna" class="btn btn-primary">Kelola Pengguna</router-link>
      </div>
    </div>

    <div v-if="loading" class="card loading">Memuat ringkasan...</div>
    <div v-else-if="error" class="card stack-12">
      <div class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ error }}</div>
      <div><button type="button" class="btn btn-secondary btn-sm" @click="muat">Coba lagi</button></div>
    </div>

    <div v-else-if="data" class="stack-20">
      <div class="dash-top">
        <section class="fokus" aria-label="Tindakan utama">
          <template v-if="data.fokus && data.fokus.jenis === 'voting'">
            <div class="eyebrow">Pemilihan PIC{{ eventFokus ? ' · ' + eventFokus.judul : '' }}</div>
            <h2>Pilih ketua pelaksana{{ data.fokus.batas_waktu ? ' sebelum ' + fmtTanggal(data.fokus.batas_waktu) : '' }}</h2>
            <p>{{ data.fokus.uraian }}</p>
            <div class="fokus-row">
              <div class="progress-wrap">
                <div class="progress"><i :style="{ width: Math.min(100, Math.round((data.fokus.terisi / Math.max(1, data.fokus.total)) * 100)) + '%' }"></i></div>
                <div class="progress-meta">{{ data.fokus.terisi }} / {{ data.fokus.total }} suara</div>
              </div>
              <router-link to="/pemilihan-pic" class="btn btn-accent">Lihat voting</router-link>
            </div>
          </template>
          <template v-else-if="data.fokus && data.fokus.jenis === 'persetujuan'">
            <div class="eyebrow">Antrean persetujuan</div>
            <h2>{{ data.fokus.judul }}</h2>
            <p>{{ data.fokus.uraian }}</p>
            <div class="fokus-row">
              <div class="progress-wrap"></div>
              <router-link to="/persetujuan" class="btn btn-accent">Buka Persetujuan</router-link>
            </div>
          </template>
          <template v-else-if="data.fokus && data.fokus.jenis === 'rencana'">
            <div class="eyebrow">Kegiatan yang Anda pimpin</div>
            <h2>{{ data.fokus.judul }}</h2>
            <p>{{ data.fokus.uraian }}</p>
            <div class="fokus-row">
              <div class="progress-wrap"></div>
              <router-link :to="data.fokus.kegiatan_id ? '/kegiatan/' + data.fokus.kegiatan_id : '/kegiatan'" class="btn btn-accent">{{ data.fokus.kegiatan_id ? 'Buka kegiatan' : 'Lihat kegiatan' }}</router-link>
            </div>
          </template>
          <template v-else>
            <div class="eyebrow">Ringkasan hari ini</div>
            <h2>Tidak ada tindakan mendesak</h2>
            <p>{{ peran === 'Administrator' ? 'Semua akun terkelola. Buka Kelola Pengguna untuk menambah anggota atau mengubah peran.' : 'Semua antrean sudah ditangani. Kegiatan terbaru tetap bisa Anda pantau dari menu di samping.' }}</p>
            <div class="fokus-row">
              <div class="progress-wrap"></div>
              <router-link v-if="peran === 'Administrator'" to="/pengguna" class="btn btn-accent">Kelola Pengguna</router-link>
              <router-link v-else-if="peran === 'Product Manager'" to="/persetujuan" class="btn btn-accent">Lihat Persetujuan</router-link>
              <router-link v-else to="/kegiatan" class="btn btn-accent">Lihat Kegiatan</router-link>
            </div>
          </template>
        </section>

        <section class="agenda-mini" aria-label="Agenda terdekat">
          <h3>Agenda terdekat</h3>
          <template v-if="agendaTerdekat">
            <router-link :to="'/kegiatan/' + agendaTerdekat.id" class="item">
              <GDateTile :date="agendaTerdekat.rencana_terbaru?.mulai || agendaTerdekat.estimasi_tanggal" tone="soft" />
              <div class="grow">
                <b>{{ agendaTerdekat.judul }}</b>
                <div v-if="agendaTerdekat.rencana_terbaru" class="meta">{{ fmtTanggalPanjang(agendaTerdekat.rencana_terbaru.mulai) }} · {{ fmtWaktu(agendaTerdekat.rencana_terbaru.mulai) }}</div>
                <div v-else class="meta">{{ agendaTerdekat.estimasi_tanggal ? 'Estimasi ' + fmtTanggalPanjang(agendaTerdekat.estimasi_tanggal) : 'Tanggal belum ditetapkan' }}</div>
                <GBadge :label="labelTahap(agendaTerdekat)" />
              </div>
            </router-link>
            <div v-if="data.agenda.length > 1" class="more"><router-link to="/kegiatan">Lihat {{ data.agenda.length }} kegiatan</router-link></div>
          </template>
          <p v-else class="meta">Belum ada agenda kegiatan yang disetujui.</p>
        </section>
      </div>

      <div class="grid-4">
        <div v-for="s in data.statistik" :key="s.label" class="stat">
          <div class="stat-label">{{ s.label }}</div>
          <div class="stat-value" :class="kelasNilai(s.label)">{{ s.nilai }}</div>
          <div class="stat-note">{{ s.catatan }}</div>
        </div>
      </div>

      <div class="dash-bottom">
        <section v-if="peran === 'Employee'" class="card card-table">
          <div class="card-head" style="padding: 20px 14px 0">
            <h2 class="card-title">Proposal kegiatan saya</h2>
            <router-link to="/proposal" class="btn btn-ghost btn-sm">Lihat semua</router-link>
          </div>
          <div v-if="data.proposal_saya.length" class="table-wrap mt-12">
            <table class="table">
              <thead>
                <tr><th>Kegiatan</th><th>Status</th><th>Diajukan</th><th>Diperbarui</th></tr>
              </thead>
              <tbody>
                <tr v-for="p in data.proposal_saya" :key="p.id">
                  <td>
                    <router-link :to="{ path: '/proposal', query: { id: p.id } }" class="strong">{{ p.judul }}</router-link>
                    <span class="sub">{{ p.estimasi_tanggal ? 'Estimasi ' + fmtTanggal(p.estimasi_tanggal) : 'Belum ada tanggal kegiatan' }}{{ p.anggaran !== null ? ' · Anggaran ' + fmtRupiah(p.anggaran) : '' }}</span>
                  </td>
                  <td><GBadge :label="p.status" /></td>
                  <td class="nowrap">{{ fmtTanggal(p.dibuat_pada) }}</td>
                  <td class="nowrap">{{ p.status === 'Disetujui' ? 'Tahap ' + (p.tahap === 'PEMILIHAN_PIC' ? 'PIC' : p.tahap === 'RENCANA' ? 'rencana' : 'lanjut') : fmtTanggal(p.diperbarui_pada) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <GEmpty v-else title="Belum ada proposal" text="Mulai dari ide kegiatan kecil untuk tim, lalu ajukan ke Product Manager.">
            <button type="button" class="btn btn-primary btn-sm mt-8" @click="modalIde = true"><GIcon name="plus" :size="16" />Ajukan Ide</button>
          </GEmpty>
        </section>

        <section v-else-if="peran === 'Product Manager'" class="card">
          <div class="card-head">
            <div>
              <h2 class="card-title">Perlu keputusan Anda</h2>
              <p class="card-sub">{{ data.antrean.length }} dokumen menunggu tinjauan</p>
            </div>
            <router-link to="/persetujuan" class="btn btn-ghost btn-sm">Buka antrean</router-link>
          </div>
          <div v-if="data.antrean.length">
            <router-link v-for="a in data.antrean" :key="a.id" :to="{ path: '/persetujuan', query: { id: a.id } }" class="queue-item">
              <div class="grow">
                <b>{{ a.kegiatan.judul }}</b>
                <div class="meta">{{ a.tahap === 'PROPOSAL' ? 'Proposal kegiatan' : 'Rencana akhir v' + a.rencana?.versi }} · {{ a.diajukan_oleh?.nama }} · {{ fmtTanggal(a.dibuat_pada) }}</div>
              </div>
              <GBadge :label="a.tahap === 'PROPOSAL' ? 'Proposal' : 'Rencana akhir'" />
            </router-link>
          </div>
          <p v-else class="meta">Tidak ada dokumen yang menunggu keputusan.</p>
        </section>

        <section v-else-if="peran === 'PIC'" class="card card-table">
          <div class="card-head" style="padding: 20px 14px 0">
            <h2 class="card-title">Kegiatan yang saya pimpin</h2>
            <router-link to="/kegiatan" class="btn btn-ghost btn-sm">Lihat semua</router-link>
          </div>
          <div v-if="agendaSaya.length" class="table-wrap mt-12">
            <table class="table">
              <thead><tr><th>Kegiatan</th><th>Tahap</th><th>Rencana</th><th class="col-aksi">Aksi</th></tr></thead>
              <tbody>
                <tr v-for="k in agendaSaya" :key="k.id">
                  <td><router-link :to="'/kegiatan/' + k.id" class="strong">{{ k.judul }}</router-link><span class="sub">{{ k.lokasi || '-' }}</span></td>
                  <td><GBadge :label="k.tahap === 'DIUMUMKAN' || k.tahap === 'SELESAI' ? 'Sudah diumumkan' : 'Rencana'" /></td>
                  <td><GBadge v-if="k.rencana_terbaru" :label="'v' + k.rencana_terbaru.versi + ' · ' + k.rencana_terbaru.status" :tone="k.rencana_terbaru.status === 'Disetujui' ? 'success' : k.rencana_terbaru.status === 'Perlu Revisi' ? 'revision' : 'neutral'" /><span v-else class="meta">Belum disusun</span></td>
                  <td class="col-aksi"><router-link :to="'/kegiatan/' + k.id" class="btn btn-ghost btn-sm">Kelola</router-link></td>
                </tr>
              </tbody>
            </table>
          </div>
          <GEmpty v-else title="Belum ada kegiatan yang Anda pimpin" text="Kegiatan akan muncul di sini setelah Anda ditetapkan sebagai PIC melalui Voting, Sukarela, atau Penunjukan Langsung." />
        </section>

        <section v-else class="card">
          <div class="card-head"><h2 class="card-title">Pengelolaan akun</h2><router-link to="/pengguna" class="btn btn-ghost btn-sm">Kelola Pengguna</router-link></div>
          <p class="meta">Peran PIC dapat ditetapkan per kegiatan melalui Voting, Penunjukan Langsung, atau Sukarela. Peran dasar akun mengatur akses menu:</p>
          <ul class="bullets mt-12">
            <li><span><b>Employee</b>: mengajukan proposal, mengikuti voting, menyampaikan ketidakhadiran.</span></li>
            <li><span><b>PIC</b>: mengelola rencana, pengumuman manual, kehadiran, laporan, dan evaluasi kegiatan yang dipimpin.</span></li>
            <li><span><b>Product Manager</b>: meninjau proposal dan rencana akhir, membuka serta menetapkan hasil pemilihan PIC.</span></li>
            <li><span><b>Administrator</b>: mengelola akun dan peran pengguna.</span></li>
          </ul>
        </section>

        <section class="card">
          <div class="card-head"><h2 class="card-title">Aktivitas terbaru</h2></div>
          <div v-if="data.aktivitas.length" class="aktivitas plain">
            <div v-for="(a, i) in data.aktivitas" :key="i" class="akt-item">
              <div>
                <p>{{ a.teks }}</p>
                <div class="meta">{{ fmtTanggalWaktu(a.waktu) }}</div>
              </div>
            </div>
          </div>
          <p v-else class="meta">Belum ada aktivitas keputusan terbaru.</p>
        </section>
      </div>
    </div>

    <ProposalFormModal :open="modalIde" @close="modalIde = false" @saved="setelahSimpan" />
  </AppShell>
</template>
