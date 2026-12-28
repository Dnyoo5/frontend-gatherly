<script setup>
import { ui } from './store'
</script>

<template>
  <router-view />
  <div class="toast-host" aria-live="polite">
    <div v-for="t in ui.toasts" :key="t.id" class="toast" :class="'toast-' + t.tone" role="status">{{ t.text }}</div>
  </div>
</template>
