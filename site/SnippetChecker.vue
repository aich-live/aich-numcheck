<script setup lang="ts">
// Use the same scanner and package suggestions as the CLI.
// Keep pasted code in component state.
import { computed, ref } from "vue"
import { scan } from "../dist/scan.js"
import { pkg } from "../dist/functions.js"

const source = ref("const x = Math.sin(angle)\nconst length = Math.hypot(x, y)")
const strict = ref(false)
const hits = computed(() => scan(source.value, [], strict.value))
</script>

<template>
  <label for="snippet">Source code</label>
  <textarea id="snippet" v-model="source" rows="6" spellcheck="false" />
  <label><input v-model="strict" type="checkbox"> Strict mode</label>
  <p role="status">Findings: {{ hits.length }}</p>
  <ul>
    <li v-for="hit in hits" :key="hit.offset">
      Line {{ hit.line }} → <code>{{ pkg(hit.name) }}</code>
    </li>
  </ul>
</template>

<style scoped>
textarea {
  display: block;
  width: 100%;
  padding: 1rem;
  margin: .5rem 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  font: 1rem/1.5 var(--vp-font-family-mono);
  resize: vertical;
}
textarea:focus {
  outline: 2px solid var(--vp-c-brand-1);
}
</style>
