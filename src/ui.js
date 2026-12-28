import { defineComponent, h, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { BULAN_SINGKAT, inisial, parseDate } from './format'

const ICON = {
  check: 'M5 12l5 5L20 7',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  chevronRight: 'M9 6l6 6-6 6',
  chevronDown: 'M6 9l6 6 6-6',
  arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
  calendar: 'M7 3v4M17 3v4M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z',
  users: 'M16 20v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM21 20v-1a4 4 0 00-3-3.87M16 4.13a4 4 0 010 7.75',
  copy: 'M9 9h10v10H9zM5 15V5h10',
  send: 'M21 3L10 14M21 3l-7 18-4-7-7-4z',
  info: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 11v6M12 7.5v.5',
  clock: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 7v5l3 2',
  lock: 'M7 11V8a5 5 0 0110 0v3M6 11h12a1 1 0 011 1v9H5v-9a1 1 0 011-1z',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  link: 'M10 13a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 11a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1',
  alert: 'M12 3l9 16H3l9-16zM12 9v5M12 17v.5',
}

export const GIcon = defineComponent({
  name: 'GIcon',
  props: { name: { type: String, default: 'info' }, size: { type: [Number, String], default: 18 } },
  setup(props) {
    return () =>
      h(
        'svg',
        {
          width: props.size,
          height: props.size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 2,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'aria-hidden': 'true',
          class: 'icon',
        },
        [h('path', { d: ICON[props.name] || ICON.info })],
      )
  },
})

const TONE_MAP = {
  Draft: 'neutral',
  'Belum dibuat': 'neutral',
  Nonaktif: 'neutral',
  Employee: 'neutral',
  Menunggu: 'warn',
  'Menunggu Persetujuan': 'warn',
  'Menunggu penetapan': 'warn',
  Disetujui: 'success',
  Selesai: 'success',
  Final: 'success',
  Lengkap: 'success',
  Aktif: 'success',
  Hadir: 'success',
  HADIR: 'success',
  'Sudah diumumkan': 'success',
  Ditolak: 'danger',
  'Tidak hadir': 'danger',
  TIDAK_HADIR: 'danger',
  'Perlu Revisi': 'revision',
  'Perlu ditinjau': 'warn',
  Proposal: 'info',
  'Proposal kegiatan': 'info',
  'Rencana akhir': 'info',
  'Voting berlangsung': 'info',
  'Pendaftaran sukarela': 'info',
  'Voting dibuka': 'info',
  Diumumkan: 'info',
  'Product Manager': 'info',
  PIC: 'warn',
  Administrator: 'accent',
}

export function toneOf(label) {
  return TONE_MAP[label] || 'neutral'
}

export const GBadge = {
  name: 'GBadge',
  props: { label: [String, Number], tone: String },
  computed: {
    cls() {
      return 'badge tone-' + (this.tone || toneOf(this.label))
    },
  },
  template: `<span :class="cls">{{ label }}</span>`,
}

export const GDateTile = {
  name: 'GDateTile',
  props: { date: [String, Date], tone: { type: String, default: 'default' } },
  computed: {
    parts() {
      const d = parseDate(this.date)
      return d ? { day: d.getDate(), month: BULAN_SINGKAT[d.getMonth()] } : null
    },
  },
  template: `<div v-if="parts" class="datetile" :class="'dt-' + tone"><b>{{ parts.day }}</b><span>{{ parts.month }}</span></div>`,
}

export const GAvatar = {
  name: 'GAvatar',
  props: { nama: String, inisial: String, accent: Boolean, size: { type: Number, default: 36 } },
  computed: {
    ini() {
      return this.inisial || inisial(this.nama)
    },
  },
  template: `<span class="avatar" :class="{ accent }" :style="{ width: size + 'px', height: size + 'px', fontSize: Math.max(10, Math.round(size * 0.32)) + 'px' }" aria-hidden="true">{{ ini }}</span>`,
}

export const GModal = {
  name: 'GModal',
  props: { open: Boolean, title: String, subtitle: String, width: { type: String, default: '560px' } },
  emits: ['close'],
  template: `<Teleport to="body">
    <div v-if="open" class="scrim" @mousedown.self="$emit('close')">
      <div class="modal" role="dialog" aria-modal="true" :aria-label="title" :style="{ maxWidth: width }" tabindex="-1" ref="box">
        <button type="button" class="modal-x" aria-label="Tutup" @click="$emit('close')"><GIcon name="close" :size="20" /></button>
        <h2 class="modal-title">{{ title }}</h2>
        <p v-if="subtitle" class="modal-sub">{{ subtitle }}</p>
        <slot />
        <div v-if="$slots.footer" class="modal-foot"><slot name="footer" /></div>
      </div>
    </div>
  </Teleport>`,
  setup(props, { emit }) {
    const box = ref(null)
    let prev = null
    watch(
      () => props.open,
      async (v) => {
        if (v) {
          prev = document.activeElement
          document.body.style.overflow = 'hidden'
          await nextTick()
          box.value?.focus()
        } else {
          document.body.style.overflow = ''
          if (prev && prev.focus) prev.focus()
        }
      },
    )
    function onKey(e) {
      if (!props.open || !box.value) return
      if (e.key === 'Escape') {
        emit('close')
        return
      }
      if (e.key !== 'Tab') return
      const els = [...box.value.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null)
      if (!els.length) {
        e.preventDefault()
        return
      }
      const first = els[0]
      const last = els[els.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.value)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    onMounted(() => window.addEventListener('keydown', onKey))
    onBeforeUnmount(() => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    })
    return { box }
  },
}

export const GEmpty = {
  name: 'GEmpty',
  props: { title: String, text: String },
  template: `<div class="empty"><div class="empty-dot"><GIcon name="calendar" :size="22" /></div><h3>{{ title }}</h3><p v-if="text">{{ text }}</p><slot /></div>`,
}
