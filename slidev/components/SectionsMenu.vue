<template>
  <div>
    <button class="sections-button" @click="toggleMenu" title="Navigate to sections">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="3" y1="6" x2="21" y2="6"/>
        <line x1="3" y1="12" x2="21" y2="12"/>
        <line x1="3" y1="18" x2="21" y2="18"/>
      </svg>
      <span>Menu</span>
    </button>

    <Transition name="overlay-fade">
      <div v-if="showMenu" class="sections-overlay" @click="toggleMenu">
        <Transition name="modal-slide">
          <div v-if="showMenu" class="nav-drawer" @click.stop>
            <div class="drawer-header">
              <h3>Navigation Menu</h3>
            </div>

            <div class="drawer-body" @click="toggleMenu">
              <Toc minDepth="1" maxDepth="1" />
            </div>

            <div class="drawer-footer">
              Press <kbd>ESC</kbd> or click outside to close
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import Toc from '@slidev/client/builtin/Toc.vue'

const showMenu = ref(false)

const toggleMenu = () => {
  showMenu.value = !showMenu.value
}

// Close on Escape key
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && showMenu.value) {
      showMenu.value = false
    }
  })
}
</script>

<style scoped>
.sections-button {
  position: fixed;
  top: 24px;
  left: 24px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  color: var(--ds-blue);
  padding: 12px 18px;
  border-radius: 12px;
  border: none;
  cursor: pointer;
  z-index: 998;
  font-weight: 600;
  font-size: 0.9em;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  display: flex;
  align-items: center;
  gap: 10px;
}

.sections-button:hover {
  background: var(--ds-blue);
  color: white;
  box-shadow: 0 8px 24px rgba(0, 102, 255, 0.25);
  transform: translateY(-2px) scale(1.02);
}

.sections-button svg {
  transition: all 0.3s;
}

.sections-button:hover svg {
  transform: rotate(90deg);
}

.sections-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.6);
  z-index: 10000;
  backdrop-filter: blur(8px);
}

/* Entire drawer is scrollable */
.nav-drawer {
  position: fixed;
  top: 0;
  left: 0;
  width: 400px;
  max-width: 90vw;
  height: 100vh;
  background: white;
  box-shadow: 4px 0 32px rgba(0, 0, 0, 0.2);
  overflow-y: auto;
  overflow-x: hidden;
}

.drawer-header {
  position: sticky;
  top: 0;
  background: linear-gradient(135deg, var(--ds-blue, #0066FF) 0%, var(--ds-dark-blue, #004BB5) 100%);
  padding: 24px;
  z-index: 10;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  min-height: 70px;
  display: flex;
  align-items: center;
}

.drawer-header h3 {
  margin: 0;
  color: white;
  font-size: 1.3em;
  font-weight: 600;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

.drawer-body {
  padding: 20px 16px 400px 16px;
  background: #fafafa;
}

.drawer-footer {
  background: rgba(255, 255, 255, 0.98);
  border-top: 2px solid rgba(0, 102, 255, 0.2);
  padding: 20px 24px;
  text-align: center;
  font-size: 0.75em;
  color: #999;
  box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.05);
  backdrop-filter: blur(10px);
}

.drawer-footer kbd {
  background: #f5f5f5;
  border: 1px solid #d0d0d0;
  border-radius: 4px;
  padding: 2px 6px;
  font-family: monospace;
  font-size: 0.9em;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

/* Scrollbar on drawer */
.nav-drawer::-webkit-scrollbar {
  width: 14px;
}

.nav-drawer::-webkit-scrollbar-track {
  background: #d0d0d0;
}

.nav-drawer::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, var(--ds-blue) 0%, var(--ds-dark-blue) 100%);
  border: 3px solid #d0d0d0;
  border-radius: 7px;
  min-height: 50px;
}

.nav-drawer::-webkit-scrollbar-thumb:hover {
  background: var(--ds-dark-blue);
}

/* TOC */
.drawer-body :deep(.slidev-toc) {
  column-count: 1;
}

.drawer-body :deep(ol) {
  list-style: none;
  padding: 0;
  margin: 0;
}

.drawer-body :deep(li) {
  padding: 0;
  margin: 0 0 10px 0;
}

.drawer-body :deep(a) {
  text-decoration: none;
  color: #2c3e50;
  font-weight: 500;
  font-size: 0.9em;
  display: flex;
  align-items: center;
  padding: 12px 14px;
  border-radius: 10px;
  background: white;
  border-left: 3px solid transparent;
  transition: all 0.3s;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.drawer-body :deep(a:hover) {
  background: linear-gradient(to right, #e3f2fd 0%, white 100%);
  border-left-color: var(--ds-blue);
  transform: translateX(4px);
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.15);
  color: var(--ds-blue);
}

/* Active */
.drawer-body :deep(.slidev-toc-item-active) a {
  background: #0066FF !important;
  color: #FFFFFF !important;
  border-left: 4px solid #FFE259 !important;
  font-weight: 700 !important;
  box-shadow: 0 6px 20px rgba(0, 102, 255, 0.5) !important;
  transform: translateX(8px) scale(1.02) !important;
}

.drawer-body :deep(.slidev-toc-item-active) a:hover {
  background: #004BB5 !important;
}

/* Dots */
.drawer-body :deep(a)::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #0066FF;
  margin-right: 12px;
  flex-shrink: 0;
  transition: all 0.3s;
}

.drawer-body :deep(.slidev-toc-item-active) a::before {
  background: #FFFFFF !important;
  box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.5) !important;
  transform: scale(1.4) !important;
}

.drawer-body :deep(a:hover)::before {
  transform: scale(1.3);
}

/* Transitions */
.overlay-fade-enter-active,
.overlay-fade-leave-active {
  transition: opacity 0.3s ease;
}

.overlay-fade-enter-from,
.overlay-fade-leave-to {
  opacity: 0;
}

.modal-slide-enter-active {
  transition: transform 0.3s ease-out;
}

.modal-slide-leave-active {
  transition: transform 0.25s ease-in;
}

.modal-slide-enter-from,
.modal-slide-leave-to {
  transform: translateX(-100%);
}
</style>
