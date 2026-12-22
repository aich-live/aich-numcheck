<script setup lang="ts">
// Keep the source editable with native keyboard and selection behavior.
// Draw one stripe behind each reported line and map findings along the file.
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { pkg } from "../dist/functions.js"
import type { scan } from "../dist/scan.js"
import initial from "./geometry.js?raw"
import SurveyBits from "./SurveyBits.vue"

type Response = { id: number, elapsed: number, hits: ReturnType<typeof scan> }
const source = ref(initial.trimEnd())
const strict = ref(false)
const editor = ref<HTMLTextAreaElement>()
const result = ref<Response>()
const failed = ref(false)
const index = ref(0)
const top = ref(0)
const hits = computed(() => result.value?.hits ?? [])
const current = computed(() => hits.value[index.value])
const lines = computed(() => source.value.split("\n").length)
const marked = computed(() => [...new Set(hits.value.map(hit => hit.line))])
let worker: Worker
let id = 0

function refresh() {
  result.value = undefined
  index.value = 0
  worker.postMessage({ id: ++id, source: source.value, strict: strict.value })
}

onMounted(() => {
  worker = new Worker(new URL("./scan.worker.js", import.meta.url), { type: "module" })
  worker.onerror = () => { failed.value = true }
  worker.onmessage = ({ data }: MessageEvent<Response>) => {
    if (data.id === id) result.value = data
  }
  refresh()
  watch([source, strict], refresh)
})
onBeforeUnmount(() => worker?.terminate())

function jump(step: number) {
  const box = editor.value
  if (!box || !hits.value.length) return
  index.value = (index.value + step + hits.value.length) % hits.value.length
  const { line, offset, name } = current.value
  const end = source.value.indexOf("(", offset)
  const length = name === "pow" && source.value.startsWith("**", offset) ? 2 : end - offset
  box.setSelectionRange(offset, offset + length)
  box.scrollTop = Math.max(0, (line - 4) * 24)
  box.scrollLeft = 0
}

function reset() {
  source.value = initial.trimEnd()
  strict.value = false
  index.value = 0
  editor.value?.scrollTo(0, 0)
}
</script>

<template>
  <section aria-label="Geometry scanner">
    <div class="bar">
      <label for="geometry"><strong>geometry.js</strong> · {{ lines }} lines</label>
      <label><input v-model="strict" type="checkbox"> Strict mode</label>
      <button @click="reset">Reset</button>
    </div>
    <div class="sheet">
      <div aria-hidden="true" :style="{ transform: 'translateY(-' + top + 'px)' }">
        <div v-for="line in marked" :key="line" class="stripe"
             :class="{ active: current?.line === line }" :style="{ top: (line - 1) * 24 + 'px' }" />
      </div>
      <textarea id="geometry" ref="editor" v-model="source" spellcheck="false" wrap="off"
                autocapitalize="off" aria-describedby="instructions"
                @scroll="top = editor?.scrollTop ?? 0" />
    </div>
    <div class="map" aria-hidden="true">
      <i v-for="line in marked" :key="line" :class="{ active: current?.line === line }"
         :style="{ left: ((line - 1) / lines) * 100 + '%' }" />
    </div>
    <div class="bar">
      <span role="status">
        <template v-if="failed">Scanner unavailable</template>
        <template v-else-if="result">
          {{ hits.length }} findings · {{ Number(result.elapsed.toFixed(3)) }} ms
        </template>
        <template v-else>Scanning…</template>
      </span>
      <div>
        <button :disabled="!current" @click="jump(-1)">Previous</button>
        <button :disabled="!current" @click="jump(1)">Next</button>
      </div>
    </div>
    <div aria-live="polite" class="detail">
      <template v-if="current">
        {{ index + 1 }} of {{ hits.length }} · Line {{ current.line }} →
        <code>{{ pkg(current.name) }}</code>
      </template>
    </div>
    <p id="instructions">
      Edit the code or enable strict mode to include calls such as <code>Math.hypot</code>.
      Each tick marks a flagged line from start to end of file. The browser scans text without running it.
    </p>
    <SurveyBits v-if="current" :name="current.name" />
  </section>
</template>

<style scoped>
section { font-size: .9rem; }
.bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: .5rem;
  margin: .75rem 0;
}
button {
  border: 1px solid var(--vp-c-divider);
  border-radius: 5px;
  padding: .25rem .6rem;
  color: var(--vp-c-brand-1);
  font-weight: 600;
}
button + button { margin-left: .4rem; }
button:hover { background: var(--vp-c-brand-soft); }
button:disabled { opacity: .5; }
:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: -2px; }
input { accent-color: var(--vp-c-brand-1); }
.sheet { overflow: hidden; background: var(--vp-c-bg-soft); border-radius: 6px; }
.stripe {
  position: absolute;
  width: 100%;
  height: 24px;
  background: var(--vp-c-warning-soft);
  border-left: 4px solid var(--vp-c-warning-1);
}
.stripe.active {
  background: color-mix(in srgb, var(--vp-c-brand-1) 18%, transparent);
  border-color: var(--vp-c-brand-1);
}
textarea {
  position: relative;
  display: block;
  width: 100%;
  height: 264px;
  padding: 0 12px;
  border: 0;
  color: inherit;
  background: transparent;
  font: 14px/24px var(--vp-font-family-mono);
  resize: vertical;
  overflow-wrap: normal;
  white-space: pre;
}
.map { position: relative; height: 14px; background: var(--vp-c-bg-soft); margin-top: 6px; }
i { position: absolute; width: 2px; height: 100%; background: var(--vp-c-warning-1); }
i.active { width: 4px; background: var(--vp-c-brand-1); z-index: 1; }
.detail { font-size: .85rem; }
</style>
