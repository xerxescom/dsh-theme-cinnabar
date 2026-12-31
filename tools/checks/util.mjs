// 被好几个节共用的纯函数。放在这里而不是某一节里，免得下一节要 import 上一节。
import { isDeepStrictEqual } from 'node:util'

/** Collapse whitespace so an embedded template literal and its generator compare equal. */
export const normalise = (css) => css.replace(/\s+/g, ' ').trim()

// Node 20 与 24 重算同一颜色时，ratio 的浮点尾数可能不同。
// 只有比值允许舍入误差，且不能跨过下限。是否达标仍由各自的门禁判定。
export function contrastRowsAgree(reported, measured) {
  if (!Array.isArray(reported) || reported.length !== measured.length) return false
  return measured.every((row, index) => {
    const saved = reported[index]
    if (!Number.isFinite(saved?.ratio) || !Number.isFinite(row.ratio)) return false
    if ((saved.ratio < row.floor) !== (row.ratio < row.floor)) return false
    const tolerance = 4 * Number.EPSILON * row.ratio
    return Math.abs(saved.ratio - row.ratio) <= tolerance &&
      isDeepStrictEqual({ ...saved, ratio: row.ratio }, row)
  })
}
