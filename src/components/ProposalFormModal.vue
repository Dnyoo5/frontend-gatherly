<script setup>
import { reactive, ref, watch } from 'vue'
import { api } from '@/api'
import { toast } from '@/store'

const props = defineProps({ open: Boolean, event: { type: Object, default: null } })
const emit = defineEmits(['close', 'saved'])

const kosong = { judul: '', deskripsi: '', estimasi_tanggal: '', anggaran: null, lokasi: '' }
const form = reactive({ ...kosong })
const error = ref('')
const saving = ref(false)

watch(
  () => props.open,
  (v) => {
    if (!v) return
    error.value = ''
    const e = props.event
    form.judul = e?.judul || ''
    form.deskripsi = e?.deskripsi || ''
    form.estimasi_tanggal = e?.estimasi_tanggal || ''
    form.anggaran = e?.anggaran ?? null
    form.lokasi = e?.lokasi || ''
  },
)

async function simpan() {
  error.value = ''
  if (form.judul.trim().length < 3) return (error.value = 'Judul kegiatan minimal 3 karakter.')
  if (form.deskripsi.trim().length < 10) return (error.value = 'Deskripsi kegiatan minimal 10 karakter.')
  saving.value = true
  const body = {
    judul: form.judul.trim(),
    deskripsi: form.deskripsi.trim(),
    estimasi_tanggal: form.estimasi_tanggal || null,
    anggaran: form.anggaran === '' || form.anggaran === null ? null : Number(form.anggaran),
    lokasi: form.lokasi.trim() || null,
  }
  try {
    const hasil = props.event
      ? await api(`/events/${props.event.id}`, { method: 'PATCH', body })
      : await api('/events', { method: 'POST', body })
    toast(props.event ? 'Proposal berhasil diperbarui.' : 'Draft proposal berhasil dibuat.')
    emit('saved', hasil)
    emit('close')
  } catch (e) {
    error.value = e.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <GModal :open="open" :title="event ? 'Ubah Proposal' : 'Ajukan Ide Kegiatan'" :subtitle="event ? 'Perbarui detail proposal sebelum diajukan kembali.' : 'Simpan sebagai Draft terlebih dahulu, lalu ajukan ke Product Manager saat sudah siap.'" width="640px" @close="$emit('close')">
    <form class="modal-body" novalidate @submit.prevent="simpan">
      <div class="field">
        <label for="pf-judul">Judul kegiatan</label>
        <input id="pf-judul" v-model="form.judul" class="input" maxlength="180" placeholder="Contoh: IT Sharing Session: Dasar Observability" />
      </div>
      <div class="field">
        <label for="pf-deskripsi">Deskripsi kegiatan</label>
        <textarea id="pf-deskripsi" v-model="form.deskripsi" class="textarea" placeholder="Tujuan, sasaran Peserta, dan gambaran singkat kegiatan."></textarea>
      </div>
      <div class="form-grid">
        <div class="field">
          <label for="pf-tanggal">Estimasi tanggal</label>
          <input id="pf-tanggal" v-model="form.estimasi_tanggal" class="input" type="date" />
        </div>
        <div class="field">
          <label for="pf-anggaran">Perkiraan anggaran (Rp)</label>
          <input id="pf-anggaran" v-model="form.anggaran" class="input" type="number" min="0" step="10000" placeholder="3500000" />
        </div>
        <div class="field span-2">
          <label for="pf-lokasi">Lokasi</label>
          <input id="pf-lokasi" v-model="form.lokasi" class="input" maxlength="160" placeholder="Contoh: Ruang Rapat Melati" />
        </div>
      </div>
      <div v-if="error" class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ error }}</div>
      <div class="modal-foot">
        <button type="button" class="btn btn-secondary" @click="$emit('close')">Batal</button>
        <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? 'Menyimpan...' : event ? 'Simpan Perubahan' : 'Simpan Draft' }}</button>
      </div>
    </form>
  </GModal>
</template>
