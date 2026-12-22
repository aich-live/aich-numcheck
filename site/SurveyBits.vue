<script setup lang="ts">
// Read the two recorded digest columns directly from the survey.
// Group the prefix into bytes so the two bit patterns fit on narrow screens.
import { computed } from "vue"
import survey from "../docs/measurements.md?raw"

const props = defineProps<{ name: string }>()
const url = "https://github.com/aich-live/aich-numcheck/blob/main/docs/measurements.md"
const rows = survey.split("\n").filter(row => row.startsWith("| "))
const pair = computed(() => {
  const row = rows.find(line => line.startsWith("| " + props.name + " |"))
  return row?.match(/[0-9a-f]{12}/g) ?? []
})

function bits(hex: string) {
  return parseInt(hex, 16).toString(2).padStart(48, "0")
}
</script>

<template>
  <figure v-if="pair.length === 2">
    <figcaption>
      <strong>Math.{{ name }}</strong> · {{ pair[0] === pair[1] ? "Matching" : "Different" }}
      digest prefixes
    </figcaption>
    <div class="columns">
      <div v-for="(label, i) in ['macOS arm64', 'Linux x64']" :key="label">
        {{ label }}
        <div class="word">{{ pair[i] }}</div>
        <div class="bits">
          <span v-for="(bit, j) in bits(pair[i])" :key="j"
                :class="{ changed: bit !== bits(pair[1 - i])[j] }">{{ bit }}</span>
        </div>
      </div>
    </div>
    <p>
      Shading marks differences in the first 48 bits of each SHA-256 digest.
      Each digest covers 200,000 outputs in the
      <a :href="url + '#numcheck-survey-results'">
        Node 22 survey</a>. These bits describe the whole sweep, not a single coordinate.
    </p>
  </figure>
</template>

<style scoped>
figure { margin: 1rem 0; font-size: .875rem; }
.columns { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; margin-top: .5rem; }
.word, .bits { font-family: var(--vp-font-family-mono); }
.bits {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  text-align: center;
  gap: 2px;
  margin-top: .5rem;
}
span { background: var(--vp-c-bg-soft); }
.changed { background: var(--vp-c-brand-1); color: var(--vp-c-bg); }
@media (min-width: 600px) {
  .bits { grid-template-columns: repeat(16, 1fr); }
}
</style>
