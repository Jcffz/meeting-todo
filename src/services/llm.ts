import { getApiKeys } from './storage';

const DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions';

const SYSTEM_PROMPT = `你是一个专业的会议助理。请根据会议转录文本完成两件事：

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

export async function generateMeetingResult(transcription: string): Promise<{
  summary: string;
  todos: { title: string; description: string; priority: string }[];
}> {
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
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: transcription },
      ],
      temperature: 0.3,
      max_tokens: 4096,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`DeepSeek API 错误: ${err}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content;

  // DeepSeek might wrap JSON in markdown code blocks, strip them
  const jsonStr = content
    .replace(/```json\s*/g, '')
    .replace(/```\s*/g, '')
    .trim();

  try {
    return JSON.parse(jsonStr);
  } catch {
    // Fallback: try to extract JSON from the response
    const match = jsonStr.match(/\{[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]);
    }
    throw new Error('AI 返回结果解析失败，请重试');
  }
}
