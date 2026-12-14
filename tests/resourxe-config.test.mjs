import assert from "node:assert/strict"
import test from "node:test"
import { checkResourXeConfig } from "../scripts/resourxe-config.mjs"

const healthy = { vast_configured: true, watttime_configured: true }

test("ResourXe requires both configuration flags", () => {
  assert.equal(checkResourXeConfig(healthy), null)
  for (const field of Object.keys(healthy)) {
    for (const value of [false, "true", null, undefined]) {
      assert.match(checkResourXeConfig({ ...healthy, [field]: value }), new RegExp(field))
    }
  }
})

test("ResourXe reports every missing flag in an empty response", () => {
  for (const body of [{}, null]) {
    assert.match(checkResourXeConfig(body), /vast_configured, watttime_configured/)
  }
})
