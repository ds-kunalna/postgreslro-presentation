<template>
  <!-- Navigation Buttons -->
  <div class="nav-buttons">
    <!-- Previous Slide Button (skip all clicks) -->
    <button
      class="nav-button slide-nav-button previous-slide-button"
      @click="goToPreviousSlide"
      :disabled="!hasPreviousSlide"
      title="Previous slide (skip clicks)"
    >
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M2 4 L2 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <path d="M14 5 L7 10 L14 15 Z" fill="currentColor"/>
      </svg>
    </button>

    <!-- Previous Item Button -->
    <button
      class="nav-button previous-button"
      @click="nav.prev()"
      title="Previous item (← or Shift)"
    >
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 4 L6 10 L12 16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </button>

    <!-- Next Item Button -->
    <button
      class="nav-button next-button"
      @click="nav.next()"
      title="Next item (→ or Space)"
    >
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8 4 L14 10 L8 16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </button>

    <!-- Next Slide Button (skip all clicks) -->
    <button
      class="nav-button slide-nav-button next-slide-button"
      @click="goToNextSlide"
      :disabled="!hasNextSlide"
      title="Next slide (skip clicks)"
    >
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M18 4 L18 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <path d="M6 5 L13 10 L6 15 Z" fill="currentColor"/>
      </svg>
    </button>
  </div>

  <!-- Sections Menu -->
  <SectionsMenu />

  <!-- Keyboard Hints -->
  <div class="keyboard-hints">
    <kbd>⏮</kbd> Prev Slide • <kbd>←</kbd> Prev Item • <kbd>→</kbd> Next Item • <kbd>⏭</kbd> Next Slide
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useNav } from '@slidev/client'
import SectionsMenu from './components/SectionsMenu.vue'

const nav = useNav()
const { currentSlideNo, slides } = nav

// Find the current slide's base number (first click)
const currentSlideBase = computed(() => {
  const current = (slides.value as any[]).find((s: any) => s.no === currentSlideNo.value)
  return current?.meta?.slide?.no ?? currentSlideNo.value
})

// Find previous slide (base number)
const previousSlideNo = computed(() => {
  // Get all unique slide base numbers
  const slideNumbers = [...new Set((slides.value as any[]).map((s: any) => s.meta?.slide?.no ?? s.no))].sort((a: number, b: number) => a - b)
  const currentIndex = slideNumbers.indexOf(currentSlideBase.value)
  return currentIndex > 0 ? slideNumbers[currentIndex - 1] : null
})

// Find next slide (base number)
const nextSlideNo = computed(() => {
  // Get all unique slide base numbers
  const slideNumbers = [...new Set((slides.value as any[]).map((s: any) => s.meta?.slide?.no ?? s.no))].sort((a: number, b: number) => a - b)
  const currentIndex = slideNumbers.indexOf(currentSlideBase.value)
  return currentIndex < slideNumbers.length - 1 ? slideNumbers[currentIndex + 1] : null
})

const hasPreviousSlide = computed(() => previousSlideNo.value !== null)
const hasNextSlide = computed(() => nextSlideNo.value !== null)

const goToPreviousSlide = () => {
  if (previousSlideNo.value !== null) {
    nav.go(previousSlideNo.value)
  }
}

const goToNextSlide = () => {
  if (nextSlideNo.value !== null) {
    nav.go(nextSlideNo.value)
  }
}
</script>

<style scoped>
.nav-buttons {
  position: fixed;
  bottom: 20px;
  right: 150px;
  display: flex;
  gap: 8px;
  z-index: 998;
}

.nav-button {
  min-width: 45px;
  height: 40px;
  padding: 0 12px;
  border-radius: 8px;
  border: none;
  background: white;
  color: #333;
  font-size: 1.3em;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.nav-button:hover:not(:disabled) {
  background: var(--ds-blue);
  color: white;
  transform: scale(1.1);
  box-shadow: 0 6px 20px rgba(0, 102, 255, 0.4);
}

.nav-button:active:not(:disabled) {
  transform: scale(0.95);
}

.nav-button:disabled {
  opacity: 0.25;
  cursor: not-allowed;
  color: #aaa;
  background: #f5f5f5;
}

.keyboard-hints {
  position: fixed;
  bottom: 20px;
  left: 20px;
  font-size: 0.7em;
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
