<template>
  <!-- Navigation Buttons -->
  <div class="nav-buttons">
    <!-- Previous Button -->
    <button
      class="nav-button previous-button"
      @click="nav.prev()"
      title="Previous slide (← or Shift)"
    >
      ←
    </button>

    <!-- Next Button -->
    <button
      class="nav-button next-button"
      @click="nav.next()"
      title="Next slide (→ or Space)"
    >
      →
    </button>
  </div>

  <!-- Sections Menu -->
  <SectionsMenu />

  <!-- Keyboard Hints -->
  <div class="keyboard-hints">
    <kbd>→</kbd> Next • <kbd>←</kbd> Back • <kbd>o</kbd> Overview • <kbd>f</kbd> Fullscreen
  </div>
</template>

<script setup lang="ts">
import { useNav } from '@slidev/client'
import SectionsMenu from './components/SectionsMenu.vue'

const nav = useNav()
</script>

<style scoped>
.nav-buttons {
  position: fixed;
  bottom: 20px;
  right: 200px;
  display: flex;
  gap: 10px;
  z-index: 998;
}

.nav-button {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  border: 2px solid var(--ds-blue);
  background: rgba(255, 255, 255, 0.95);
  color: var(--ds-blue);
  font-size: 1.5em;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.nav-button:hover {
  background: var(--ds-blue);
  color: white;
  transform: scale(1.1);
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.3);
}

.nav-button:active {
  transform: scale(0.95);
}

.keyboard-hints {
  position: fixed;
  bottom: 20px;
  left: 20px;
  font-size: 0.75em;
  color: rgba(0, 0, 0, 0.4);
  z-index: 1;
  background: rgba(255, 255, 255, 0.9);
  padding: 8px 12px;
  border-radius: 6px;
  pointer-events: none;
  font-family: 'Helvetica Neue', Arial, sans-serif;
}

.keyboard-hints kbd {
  background: #f5f5f5;
  border: 1px solid #ccc;
  border-radius: 3px;
  padding: 2px 6px;
  font-size: 0.9em;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}
</style>
