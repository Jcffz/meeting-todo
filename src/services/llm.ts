import { getApiKeys } from './storage';
import { TranscriptSegment } from '../types';

const DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions';

async function chat(messages: { role: string; content: string }[], maxTokens = 4096): Promise<string> {
  const { deepseekKey } = await getApiKeys();
  if (!deepseekKey) {
    throw new Error('请先在设置页配置 DeepSeek API Key');
  }

  const response = await fetch(DEEPSEEK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${deepseekKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages,
      temperature: 0.3,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`DeepSeek API 错误: ${err}`);
  }

  const data = await response.json();
  return data.choices[0].message.content as string;
}

function parseJson<T>(content: string): T {
  const jsonStr = content
    .replace(/```json\s*/g, '')
    .replace(/```\s*/g, '')
    .trim();
  try {
    return JSON.parse(jsonStr);
  } catch {
    const match = jsonStr.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error('AI 返回结果解析失败，请重试');
  }
}

const SINGLE_TODO_PROMPT = `你是一个待办整理助手。用户口述了一句话，请把它整理成一条简洁的待办事项。

规则：
- title：精炼的任务标题（去掉口语词，如「那个」「然后」「嗯」）
- description：如有补充细节则填，否则留空字符串
- priority：根据紧急/重要程度判断 high|medium|low，无法判断时给 medium

严格以 JSON 返回（不要 markdown 代码块标记）：
{ "title": "...", "description": "...", "priority": "high|medium|low" }`;

/** 短语音转 Todo：把一句口述整理成一条待办 */
export async function voiceToTodo(text: string): Promise<{
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
}> {
  const content = await chat(
    [
      { role: 'system', content: SINGLE_TODO_PROMPT },
      { role: 'user', content: text },
    ],
    512,
  );
  return parseJson(content);
}

const MEETING_PROMPT = `你是一个专业的会议助理。请根据会议转录文本完成两件事：

1. 生成简洁的会议纪要（包括：讨论主题、关键决策、重要结论）

2. 提取所有待办事项（每条包含：任务标题、简短描述、优先级）

请严格以 JSON 格式返回（不要 markdown 代码块标记）：
{
  "summary": "会议纪要内容...",
  "todos": [
    { "title": "任务标题", "description": "简短描述", "priority": "high|medium|low" }
  ]
}

如果转录文本中没有明确的待办事项，todos 返回空数组 []。`;

/** 会议纪要 + 待办提取 */
export async function generateMeetingResult(transcription: string): Promise<{
  summary: string;
  todos: { title: string; description: string; priority: string }[];
}> {
  const content = await chat([
    { role: 'system', content: MEETING_PROMPT },
    { role: 'user', content: transcription },
  ]);
  return parseJson(content);
}

/** 把结构化分句拼成「讲话人：文本」的可读全文，供纪要输入 */
export function segmentsToText(segments: TranscriptSegment[]): string {
  return segments.map((s) => `${s.speaker}：${s.text}`).join('\n');
}
