import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Meeting } from '../types';

function fmtTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * 导出会议为 Word 文档。
 * 采用 Word 可识别的 HTML（.doc）方案——无需原生 docx 库，
 * Word/WPS 打开后即为正常文档，含讲话人与时间标注。
 */
export async function exportMeetingToWord(meeting: Meeting): Promise<void> {
  const rows = meeting.segments
    .map(
      (seg) => `
      <p style="margin:0 0 10px 0;">
        <span style="color:#5856D6;font-weight:bold;">${escapeHtml(seg.speaker)}</span>
        <span style="color:#8E8E93;">　[${fmtTime(seg.startMs)} - ${fmtTime(seg.endMs)}]</span><br/>
        <span>${escapeHtml(seg.text)}</span>
      </p>`,
    )
    .join('');

  const summaryBlock = meeting.summary
    ? `<h2>会议纪要</h2><p>${escapeHtml(meeting.summary).replace(/\n/g, '<br/>')}</p>`
    : '';

  const transcriptBlock = meeting.segments.length
    ? `<h2>会议记录</h2>${rows}`
    : `<h2>会议记录</h2><p>${escapeHtml(meeting.transcription || '（无转写内容）')}</p>`;

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word">
<head><meta charset="utf-8"/>
<style>
  body { font-family: "Microsoft YaHei", sans-serif; font-size: 14px; line-height: 1.6; }
  h1 { font-size: 22px; }
  h2 { font-size: 17px; border-bottom: 1px solid #E5E5EA; padding-bottom: 4px; margin-top: 20px; }
  .meta { color: #8E8E93; font-size: 12px; }
</style></head>
<body>
  <h1>${escapeHtml(meeting.title)}</h1>
  <p class="meta">时间：${new Date(meeting.createdAt).toLocaleString('zh-CN')}　时长：${fmtTime(
    meeting.duration * 1000,
  )}</p>
  ${summaryBlock}
  ${transcriptBlock}
</body></html>`;

  const safeName = meeting.title.replace(/[\\/:*?"<>|]/g, '_');
  const fileUri = `${FileSystem.cacheDirectory}${safeName}.doc`;
  await FileSystem.writeAsStringAsync(fileUri, html, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'application/msword',
      dialogTitle: '导出会议文档',
      UTI: 'com.microsoft.word.doc',
    });
  } else {
    throw new Error('当前设备不支持分享导出');
  }
}
