import { Audio } from 'expo-av';
import { useRecordingStore } from '../store/recordingStore';

/** 统一录 m4a/AAC。与 PressToTalkButton 保持一致，讯飞 LFASR 接受 m4a。 */
const RECORDING_OPTIONS: Audio.RecordingOptions = {
  android: {
    extension: '.m4a',
    outputFormat: Audio.AndroidOutputFormat.MPEG_4,
    audioEncoder: Audio.AndroidAudioEncoder.AAC,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
  },
  ios: {
    extension: '.m4a',
    outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
    audioQuality: Audio.IOSAudioQuality.MAX,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
  },
  web: { mimeType: 'audio/mp4', bitsPerSecond: 256000 },
};

class RecordingService {
  private recording: Audio.Recording | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  /** 从短语音续接时的已有时长（秒），用于 elapsed 起点 */
  private resumeOffset = 0;
  private startTimestamp = 0;

  /** 开始录音。opts.resumeDur 用于「下滑转会议」时续接短语音已录时长。 */
  async start(opts?: { resumeDur?: number }): Promise<void> {
    // 如果已有录音在跑，先停掉
    if (this.recording) {
      await this.stopAndUnload();
    }

    const perm = await Audio.requestPermissionsAsync();
    if (!perm.granted) {
      throw new Error('请在系统设置中允许麦克风权限');
    }

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });

    const rec = new Audio.Recording();
    await rec.prepareToRecordAsync(RECORDING_OPTIONS);
    await rec.startAsync();

    this.recording = rec;
    this.resumeOffset = opts?.resumeDur ?? 0;
    this.startTimestamp = Date.now();

    // 更新全局 store
    useRecordingStore.getState()._start({ resumeDur: this.resumeOffset });

    // 每秒更新 elapsed
    this.timer = setInterval(() => {
      const elapsed = this.resumeOffset + Math.round((Date.now() - this.startTimestamp) / 1000);
      useRecordingStore.getState()._tick(elapsed);
    }, 1000);
  }

  /** 停止录音并返回缓存中的音频 URI。空则录音未在运行。 */
  async stop(): Promise<{ uri: string | null; durationSec: number }> {
    this.clearTimer();

    const rec = this.recording;
    this.recording = null;
    const durationSec = this.resumeOffset + Math.round((Date.now() - this.startTimestamp) / 1000);

    if (!rec) {
      useRecordingStore.getState()._stop();
      return { uri: null, durationSec };
    }

    let uri: string | null = null;
    try {
      uri = rec.getURI();
      await rec.stopAndUnloadAsync();
    } catch {
      /* 已卸载或出错，忽略 */
    }

    useRecordingStore.getState()._stop();
    return { uri, durationSec };
  }

  /** 获取当前已录时长（秒），组件 mount 后用来同步显示 */
  getElapsed(): number {
    if (!this.recording) return 0;
    return this.resumeOffset + Math.round((Date.now() - this.startTimestamp) / 1000);
  }

  /** 组件 mount 时调用：如果 service 中有活跃录音，把 store 恢复到正确状态 */
  syncStore(): boolean {
    if (!this.recording) return false;
    const elapsed = this.getElapsed();
    useRecordingStore.setState({
      isRecording: true,
      elapsed,
      startedAt: this.startTimestamp,
    });
    // 确保定时器在跑（可能因页面卸载丢失了引用但录音仍在）
    if (!this.timer) {
      this.timer = setInterval(() => {
        const e = this.resumeOffset + Math.round((Date.now() - this.startTimestamp) / 1000);
        useRecordingStore.getState()._tick(e);
      }, 1000);
    }
    return true;
  }

  /** 销毁录音（不存储），用于取消场景 */
  async stopAndUnload(): Promise<void> {
    this.clearTimer();
    const rec = this.recording;
    this.recording = null;
    try {
      await rec?.stopAndUnloadAsync();
    } catch {
      /* ignore */
    }
    useRecordingStore.getState()._stop();
  }

  get isActive(): boolean {
    return this.recording !== null;
  }

  private clearTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

/** 全局单例 */
export const recordingService = new RecordingService();
