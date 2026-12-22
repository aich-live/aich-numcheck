// Scan text without evaluating the module.
// Time only the library call, excluding message transfer.
import { scan } from "../dist/scan.js"

self.onmessage = ({ data: { id, source, strict } }) => {
  const start = performance.now()
  const hits = scan(source, [], strict)
  const elapsed = performance.now() - start
  self.postMessage({ id, hits, elapsed })
}
