<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import { auth, clearSession, ui } from '@/store'

const route = useRoute()
const router = useRouter()
const counts = ref({ persetujuan: 0, pic: 0 })

const semuaMenu = [
  { to: '/beranda', label: 'Beranda', peran: null },
  { to: '/proposal', label: 'Proposal', peran: ['Employee', 'PIC', 'Product Manager'] },
  { to: '/persetujuan', label: 'Persetujuan', peran: ['Product Manager'], badge: 'persetujuan' },
  { to: '/pemilihan-pic', label: 'Pemilihan PIC', peran: ['Employee', 'PIC', 'Product Manager'], badge: 'pic' },
  { to: '/kegiatan', label: 'Kegiatan', peran: ['Employee', 'PIC', 'Product Manager'] },
  { to: '/kehadiran', label: 'Kehadiran', peran: ['Employee', 'PIC', 'Product Manager'] },
  { to: '/laporan', label: 'Laporan & Evaluasi', peran: ['PIC', 'Product Manager'] },
  { to: '/pengguna', label: 'Kelola Pengguna', peran: ['Administrator'] },
]
const menu = computed(() => semuaMenu.filter((m) => !m.peran || m.peran.includes(auth.user?.peran)))
const avatarAccent = computed(() => ['Product Manager', 'Administrator'].includes(auth.user?.peran))
const peranTeks = computed(() => {
  const u = auth.user
  if (!u) return ''
  return u.subteam ? `${u.peran} · ${u.subteam}` : u.peran
})
const active = (to) => (to === '/beranda' ? route.path === '/beranda' : route.path === to || route.path.startsWith(to + '/'))

async function segarkan() {
  if (!auth.user) return
  try {
    if (auth.user.peran === 'Product Manager') {
      counts.value.persetujuan = (await api('/approvals?status=menunggu')).length
    } else {
      counts.value.persetujuan = 0
    }
    if (auth.user.peran === 'Employee') {
      const d = await api('/dashboard')
      counts.value.pic = d.fokus && d.fokus.jenis === 'voting' ? 1 : 0
    } else {
      counts.value.pic = 0
    }
  } catch {
    /* badge hanya pelengkap; halaman menampilkan galatnya sendiri */
  }
}
watch(() => route.fullPath, segarkan, { immediate: true })
onMounted(() => window.addEventListener('gatherly:nav', segarkan))
onBeforeUnmount(() => window.removeEventListener('gatherly:nav', segarkan))

function keluar() {
  clearSession()
  router.push('/login')
}
</script>

<template>
  <div class="shell">
    <aside class="sidebar">
      <div class="brand">
        <router-link to="/beranda" class="wordmark">Gatherly<i>.</i></router-link>
        <div class="brand-sub">Divisi IT · PT Kurasi Media Nusantara</div>
      </div>
      <nav class="nav" aria-label="Navigasi utama">
        <router-link v-for="m in menu" :key="m.to" :to="m.to" class="nav-item" :class="{ active: active(m.to) }">
          <span>{{ m.label }}</span>
          <span v-if="m.badge && counts[m.badge]" class="nav-count">{{ counts[m.badge] }}</span>
        </router-link>
      </nav>
      <div class="sidebar-foot">
        <div class="rule"></div>
        <div class="tag">Plan Together,<br />Celebrate Together.</div>
        <p>Ruang kerja internal Divisi IT<br />Gatherly 1.0</p>
      </div>
    </aside>
    <div class="main">
      <header class="topbar">
        <router-link to="/beranda" class="wordmark top-brand">Gatherly<i>.</i></router-link>
        <div class="crumb">{{ ui.crumb }}</div>
        <div class="top-user">
          <div class="who">
            <b>{{ auth.user?.nama }}</b>
            <span>{{ peranTeks }}</span>
          </div>
          <GAvatar :nama="auth.user?.nama" :inisial="auth.user?.inisial" :accent="avatarAccent" :size="36" />
          <button type="button" class="btn btn-secondary btn-logout" @click="keluar">Keluar</button>
        </div>
        <nav class="tabnav" aria-label="Navigasi utama tablet">
          <router-link v-for="m in menu" :key="m.to" :to="m.to" :class="{ active: active(m.to) }">
            {{ m.label }}
            <span v-if="m.badge && counts[m.badge]" class="nav-count">{{ counts[m.badge] }}</span>
          </router-link>
        </nav>
      </header>
      <main class="content"><slot /></main>
    </div>
  </div>
</template>
