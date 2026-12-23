// 剛開啟時前景 App 可能還沒回應，隔一下再試
const SELECTION_RETRY_DELAYS = [0, 150, 350]

export async function readSelection(read: () => Promise<string>, isCancelled: () => boolean): Promise<string> {
  for (const delay of SELECTION_RETRY_DELAYS) {
    if (delay)
      await new Promise(resolve => setTimeout(resolve, delay))
    if (isCancelled())
      return ''
    try {
      const text = (await read())?.trim()
      if (text)
        return text
    }
    catch (e) {
      console.error('getSelectedText', e)
    }
  }
  return ''
}
