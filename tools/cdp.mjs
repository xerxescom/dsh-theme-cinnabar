export class Cdp {
  #socket
  #nextId = 1
  #pending = new Map()

  constructor(socket) {
    this.#socket = socket
    socket.addEventListener('message', ({ data }) => {
      const frame = JSON.parse(data)
      const complete = this.#pending.get(frame.id)
      if (complete) complete(frame.error && new Error(frame.error.message), frame.result)
    })
    socket.addEventListener('close', () => {
      for (const complete of this.#pending.values()) complete(new Error('调试连接已关闭'))
    })
  }

  static async connect(url) {
    if (typeof WebSocket === 'undefined') throw new Error(`需要 Node 22+ 的 WebSocket，当前 ${process.version}`)
    const socket = new WebSocket(url)
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        socket.close()
        reject(new Error('调试连接超时'))
      }, 5000)
      socket.addEventListener('open', () => { clearTimeout(timer); resolve() }, { once: true })
      socket.addEventListener('error', () => { clearTimeout(timer); reject(new Error('无法建立调试连接')) }, { once: true })
    })
    return new Cdp(socket)
  }

  send(method, params = {}) {
    const id = this.#nextId++
    return new Promise((resolve, reject) => {
      const complete = (error, result) => {
        clearTimeout(timer)
        this.#pending.delete(id)
        if (error) reject(error)
        else resolve(result)
      }
      const timer = setTimeout(() => complete(new Error(`${method} 超时`)), 15000)
      this.#pending.set(id, complete)
      try {
        this.#socket.send(JSON.stringify({ id, method, params }))
      } catch (error) {
        complete(error)
      }
    })
  }

  async evaluate(expression) {
    const { exceptionDetails, result } = await this.send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: true,
    })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }

  close() {
    this.#socket.close()
  }
}
