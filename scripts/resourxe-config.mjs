export function checkResourXeConfig(body) {
  const invalid = ["vast_configured", "watttime_configured"].filter((key) => body?.[key] !== true)
  return invalid.length ? `Expected true for ${invalid.join(", ")}` : null
}
