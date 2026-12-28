import { createRouter, createWebHistory } from 'vue-router'
import { auth } from './store'

const routes = [
  { path: '/login', name: 'login', component: () => import('./views/LoginView.vue'), meta: { publik: true } },
  { path: '/', redirect: '/beranda' },
  { path: '/beranda', name: 'beranda', component: () => import('./views/DashboardView.vue'), meta: { peran: ['Employee', 'PIC', 'Product Manager', 'Administrator'] } },
  { path: '/proposal', name: 'proposal', component: () => import('./views/ProposalView.vue'), meta: { peran: ['Employee', 'PIC', 'Product Manager'] } },
  { path: '/persetujuan', name: 'persetujuan', component: () => import('./views/ApprovalView.vue'), meta: { peran: ['Product Manager'] } },
  { path: '/pemilihan-pic', name: 'pemilihan-pic', component: () => import('./views/PicSelectionView.vue'), meta: { peran: ['Employee', 'PIC', 'Product Manager'] } },
  { path: '/kegiatan/:id?', name: 'kegiatan', component: () => import('./views/EventView.vue'), meta: { peran: ['Employee', 'PIC', 'Product Manager'] } },
  { path: '/kehadiran/:eventId?', name: 'kehadiran', component: () => import('./views/AttendanceView.vue'), meta: { peran: ['Employee', 'PIC', 'Product Manager'] } },
  { path: '/laporan/:eventId?', name: 'laporan', component: () => import('./views/ReportsView.vue'), meta: { peran: ['PIC', 'Product Manager'] } },
  { path: '/pengguna', name: 'pengguna', component: () => import('./views/UsersView.vue'), meta: { peran: ['Administrator'] } },
  { path: '/:pathMatch(.*)*', redirect: '/beranda' },
]

const router = createRouter({ history: createWebHistory(), routes })

router.beforeEach((to) => {
  if (to.meta.publik) {
    if (auth.token && auth.user) return '/beranda'
    return true
  }
  if (!auth.token || !auth.user) return { path: '/login', query: to.fullPath !== '/beranda' ? { lanjut: to.fullPath } : {} }
  if (to.meta.peran && !to.meta.peran.includes(auth.user.peran)) return '/beranda'
  return true
})

export default router
