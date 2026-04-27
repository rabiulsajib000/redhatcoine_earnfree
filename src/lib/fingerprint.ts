/** Lightweight browser fingerprint (not perfect, but practical) */
export function getDeviceFingerprint(): string {
  if (typeof window === "undefined") return "ssr";
  let id = localStorage.getItem("device_fp");
  if (id) return id;

  const parts = [
    navigator.userAgent,
    navigator.language,
    String(screen.width),
    String(screen.height),
    String(screen.colorDepth),
    String(new Date().getTimezoneOffset()),
    String(navigator.hardwareConcurrency ?? 0),
  ];
  let hash = 0;
  const str = parts.join("|");
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  id = `fp_${Math.abs(hash).toString(36)}_${Date.now().toString(36)}`;
  localStorage.setItem("device_fp", id);
  return id;
}
