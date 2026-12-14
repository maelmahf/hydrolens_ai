# Actual native benchmark

| Context | State | Wall seconds | First text seconds | Generated tokens/s | Output tokens |
|---|---|---|---|---|---|
| 1024 | cold | 2.818 | 2.184 | 48.98 | 31 |
| 1024 | warm | 0.651 | 0.024 | 49.52 | 31 |
| 2048 | cold | 1.515 | 0.899 | 50.41 | 31 |
| 2048 | warm | 0.676 | 0.026 | 47.77 | 31 |

![Actual measured wall latency](benchmark-latency.svg)

Model: `qwen2.5:1.5b`, GGUF Q4_K_M, Apple M1 arm64, 8 GiB unified RAM. Same prompt, temperature 0, seed 42, max 32 output tokens. One cold/warm pair per context. Full prompt, digest, sampling and raw values: [benchmark-current.json](benchmark-current.json). GPU busy percentage was not measured. API model residency is distinct from process RSS; process-name sampling may omit runner processes and cannot establish total inference memory. No speed or quality superiority is established by four requests.
