export interface AssistantReply {
  text: string
  simulated: boolean
  intent: string
}

/**
 * 预留的自然语言解析接口。
 * 本阶段不接入真实 AI 或规则解析，任何回复都必须明确标注为模拟。
 */
export async function parseUserIntent(input: string): Promise<AssistantReply> {
  return {
    text: `已收到：「${input}」。当前为交互演示，尚未接入真实 AI 解析，不能据此创建或修改数据。请前往「项目」页面手动完成操作。`,
    simulated: true,
    intent: 'unconnected',
  }
}

export function voiceNotice(durationSeconds: number, cancelled: boolean): string {
  if (cancelled) return '录音已取消，未产生任何内容。'
  return `录音 ${durationSeconds} 秒已完成，但语音识别尚未接入，未生成识别结果。请改用文字输入。`
}
