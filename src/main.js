import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { GAvatar, GBadge, GDateTile, GEmpty, GIcon, GModal } from './ui'
import AppShell from './components/AppShell.vue'
import './styles.css'

const app = createApp(App)
app.use(router)
for (const [name, comp] of Object.entries({ GAvatar, GBadge, GDateTile, GEmpty, GIcon, GModal, AppShell })) app.component(name, comp)
app.mount('#app')
