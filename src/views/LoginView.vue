<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import { setSession, toast } from '@/store'

const route = useRoute()
const router = useRouter()
const form = reactive({ email: '', password: '' })
const ingat = ref(true)
const error = ref('')
const loading = ref(false)

async function masuk() {
  error.value = ''
  if (!form.email.trim() || !form.password) {
    error.value = 'Email dan kata sandi wajib diisi.'
    return
  }
  loading.value = true
  try {
    const res = await api('/auth/login', { method: 'POST', body: { email: form.email.trim(), password: form.password } })
    setSession(res.token, res.pengguna)
    toast(`Selamat datang, ${res.pengguna.nama.split(' ')[0]}.`)
    router.push(typeof route.query.lanjut === 'string' ? route.query.lanjut : '/beranda')
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login">
    <section class="login-left" aria-label="Tentang Gatherly">
      <div>
        <div class="wordmark">Gatherly<i>.</i></div>
        <div class="brand-sub">Sistem manajemen kegiatan internal</div>
      </div>
      <div class="agenda-wrap">
        <div class="agenda-card">
          <div class="agenda-top">
            <span class="eyebrow">Agenda Divisi IT</span>
            <GBadge label="Terjadwal" tone="info" />
          </div>
          <div class="agenda-main">
            <h2>Malam Apresiasi 2026</h2>
            <GDateTile date="2026-12-18" tone="accent" />
          </div>
          <div class="agenda-meta">
            <div><GIcon name="calendar" :size="17" />Jumat, 18 Desember 2026</div>
            <div><GIcon name="clock" :size="17" />19.00 WIB · Ruang Angkasa, Lantai 9</div>
          </div>
          <hr class="divider" />
          <ul class="agenda-steps">
            <li class="agenda-step done"><span class="step-dot"><GIcon name="check" :size="11" /></span>Proposal disetujui</li>
            <li class="agenda-step done"><span class="step-dot"><GIcon name="check" :size="11" /></span>Rencana akhir disetujui</li>
            <li class="agenda-step done"><span class="step-dot"><GIcon name="check" :size="11" /></span>Pengumuman lewat Telegram</li>
            <li class="agenda-step active"><span class="step-dot"></span>Rekap ketidakhadiran</li>
            <li class="agenda-step"><span class="step-dot"></span>Evaluasi Monthly Meeting</li>
          </ul>
        </div>
      </div>
      <div class="login-left-foot">
        <div class="tag">Plan Together,<br />Celebrate Together.</div>
        <p>Ruang kerja internal Divisi IT<br />PT Kurasi Media Nusantara</p>
      </div>
    </section>

    <section class="login-right">
      <div class="login-card">
        <h1>Masuk ke ruang kerja</h1>
        <p class="lead">Gunakan akun email perusahaan yang sudah terdaftar.</p>
        <form class="login-form" novalidate @submit.prevent="masuk">
          <div class="field">
            <label for="login-email">Email</label>
            <input id="login-email" v-model="form.email" class="input" type="email" autocomplete="username" placeholder="nama@kurasimedia.co.id" />
          </div>
          <div class="field">
            <label for="login-password">Kata sandi</label>
            <input id="login-password" v-model="form.password" class="input" type="password" autocomplete="current-password" placeholder="Kata sandi akun" />
          </div>
          <div class="login-row">
            <label class="checkbox"><input v-model="ingat" type="checkbox" />Ingat saya di perangkat ini</label>
            <span class="meta">Bantuan akses: Administrator</span>
          </div>
          <div v-if="error" class="alert-danger" role="alert"><GIcon name="alert" :size="18" />{{ error }}</div>
          <button type="submit" class="btn btn-primary btn-lg btn-block" :disabled="loading">{{ loading ? 'Memproses...' : 'Masuk' }}</button>
        </form>
        <p class="login-foot">Gatherly · Plan Together, Celebrate Together.</p>
      </div>
    </section>
  </div>
</template>
