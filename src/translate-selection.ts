import { LaunchType, getSelectedText, launchCommand } from '@raycast/api'
import { readSelection } from './logic/selection'

// 翻譯畫面還開著時，再按 translate 的快捷鍵只會叫回舊畫面；
// 改由這裡先讀選取文字再重新啟動，每次都是新的內容
export default async function translateSelection() {
  const text = await readSelection(getSelectedText, () => false)
  await launchCommand({
    name: 'translate',
    type: LaunchType.UserInitiated,
    context: { text },
  })
}
