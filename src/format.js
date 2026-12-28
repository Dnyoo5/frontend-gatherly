export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
export const BULAN_SINGKAT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
export const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

export const ALASAN = { SAKIT: 'Sakit', CUTI: 'Cuti', DINAS_LUAR: 'Dinas luar', KEPERLUAN_PRIBADI: 'Keperluan pribadi', LAINNYA: 'Lainnya' }
export const TAHAP = { PROPOSAL: 'Proposal', PEMILIHAN_PIC: 'Pemilihan PIC', RENCANA: 'Rencana', DIUMUMKAN: 'Diumumkan', SELESAI: 'Selesai' }
export const METODE = { VOTING: 'Voting', SUKARELA: 'Sukarela', PENUNJUKAN_LANGSUNG: 'Penunjukan langsung' }
export const SUMBER = { SUKARELA: 'Sukarela', DIUSULKAN: 'Diusulkan', PENUNJUKAN_LANGSUNG: 'Penunjukan langsung' }

export function parseDate(v) {
  if (!v) return null
  if (v instanceof Date) return v
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/)
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0))
  const d = new Date(v)
  return isNaN(d) ? null : d
}

export function fmtTanggal(v) {
  const d = parseDate(v)
  return d ? `${d.getDate()} ${BULAN_SINGKAT[d.getMonth()]} ${d.getFullYear()}` : '-'
}

export function fmtTanggalPanjang(v) {
  const d = parseDate(v)
  return d ? `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}` : '-'
}

export function fmtJam(v) {
  const d = parseDate(v)
  return d ? `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}` : '-'
}

export function fmtWaktu(v) {
  const d = parseDate(v)
  return d ? `${fmtJam(d)} WIB` : '-'
}

export function fmtTanggalWaktu(v) {
  const d = parseDate(v)
  return d ? `${fmtTanggal(d)} · ${fmtJam(d)}` : '-'
}

export function fmtRupiah(n) {
  if (n === null || n === undefined) return '-'
  return 'Rp' + Number(n).toLocaleString('id-ID')
}

export function fmtRelatif(v) {
  const d = parseDate(v)
  if (!d) return '-'
  const hariIni = new Date()
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const b = new Date(hariIni.getFullYear(), hariIni.getMonth(), hariIni.getDate())
  const selisih = Math.round((b - a) / 86400000)
  if (selisih === 0) return 'Hari ini'
  if (selisih === 1) return 'Kemarin'
  return fmtTanggal(d)
}

export function sapaan() {
  const h = new Date().getHours()
  if (h < 11) return 'Selamat pagi'
  if (h < 15) return 'Selamat siang'
  if (h < 18) return 'Selamat sore'
  return 'Selamat malam'
}

export function keLocalInput(v) {
  const d = parseDate(v)
  if (!d) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

export function dariLocalInput(v) {
  if (!v) return null
  return v.length === 16 ? `${v}:00` : v
}

export function inisial(nama) {
  return String(nama || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}
