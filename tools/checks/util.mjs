// 被好几个节共用的纯函数。放在这里而不是某一节里，免得下一节要 import 上一节。

/** Collapse whitespace so an embedded template literal and its generator compare equal. */
export const normalise = (css) => css.replace(/\s+/g, ' ').trim()
