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

            <div class="drawer-body">
              <nav class="custom-toc">
                <a
                  v-for="section in sections"
                  :key="section.slide"
                  href="#"
                  @click.prevent="goToSlide(section.slide)"
                  :class="{ 'active': isActive(section.slide) }"
                >
                  <span class="section-number">{{ section.number }}</span>
                  <span class="section-title">{{ section.title }}</span>
                </a>
              </nav>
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
import { ref, computed } from 'vue'
import { useNav } from '@slidev/client'

const showMenu = ref(false)
const nav = useNav()
const { currentSlideNo, slides } = nav

interface Section {
  number: string
  title: string
  slide: number
}

// Dynamically extract sections from slides with class "section-divider"
const sections = computed<Section[]>(() => {
  return slides.value
    .map((slide: any) => {
      // Check if this slide is a section divider
      const frontmatter = slide.meta?.slide?.frontmatter
      if (frontmatter?.class?.includes('section-divider')) {
        // Extract title from slide title or first heading
        const title = slide.meta?.slide?.title || slide.title || ''

        // Extract section number if present (e.g., "1. Title" -> number: "1", title: "Title", "6b. Title" -> number: "6b", title: "Title")
        const sectionMatch = title.match(/^([\d\w]+)\.\s*(.+)$/)
        if (sectionMatch) {
          return {
            number: sectionMatch[1],
            title: sectionMatch[2],
            slide: slide.no // Use the actual slide number from Slidev
          }
        }
      }
      return null
    })
    .filter((s): s is Section => s !== null)
})

const toggleMenu = () => {
  showMenu.value = !showMenu.value
}

const goToSlide = (slideNo: number) => {
  nav.go(slideNo)
  toggleMenu()
}

const isActive = (slideNo: number) => {
  const sectionList = sections.value
  const currentSection = sectionList.find((s: Section) => s.slide === slideNo)
  if (!currentSection) return false

  const currentIndex = sectionList.findIndex((s: Section) => s.slide === slideNo)
  const nextSection = sectionList[currentIndex + 1]
  const nextSlide = nextSection?.slide ?? Infinity

  return currentSlideNo.value >= slideNo && currentSlideNo.value < nextSlide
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
  color: #0066FF;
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
  opacity: 0;
  transform: translateX(-50%);
}

.sections-button:hover {
  opacity: 1;
  transform: translateX(0) translateY(-2px) scale(1.02);
  background: #0066FF;
  color: white;
  box-shadow: 0 8px 24px rgba(0, 102, 255, 0.25);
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
  background: linear-gradient(135deg, #0066FF 0%, #004BB5 100%);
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
  background: linear-gradient(180deg, #0066FF 0%, #004BB5 100%);
  border: 3px solid #d0d0d0;
  border-radius: 7px;
  min-height: 50px;
}

.nav-drawer::-webkit-scrollbar-thumb:hover {
  background: #004BB5;
}

/* Custom TOC */
.custom-toc {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.custom-toc a {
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
  gap: 12px;
}

.custom-toc a:hover {
  background: linear-gradient(to right, #e3f2fd 0%, white 100%);
  border-left-color: #0066FF;
  transform: translateX(4px);
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.15);
  color: #0066FF;
}

.custom-toc a.active {
  background: #0066FF;
  color: #FFFFFF;
  border-left: 4px solid #FFE259;
  font-weight: 700;
  box-shadow: 0 6px 20px rgba(0, 102, 255, 0.5);
  transform: translateX(8px) scale(1.02);
}

.custom-toc a.active:hover {
  background: #004BB5;
}

.section-number {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  min-width: 32px;
  background: #0066FF;
  color: white;
  border-radius: 8px;
  font-weight: 700;
  font-size: 0.95em;
  transition: all 0.3s;
  flex-shrink: 0;
}

.custom-toc a:hover .section-number {
  transform: scale(1.1);
  box-shadow: 0 2px 8px rgba(0, 102, 255, 0.3);
}

.custom-toc a.active .section-number {
  background: white;
  color: #0066FF;
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.3);
}

.section-title {
  flex: 1;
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
