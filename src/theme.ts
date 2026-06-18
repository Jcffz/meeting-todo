// iOS 风格设计令牌：克制留白、系统蓝、柔和阴影、大圆角

export const colors = {
  // 主色：青绿（与 icon2 一致）
  primary: '#18B8B8',
  primaryDark: '#0F8A8A',
  primarySoft: '#E0F7F7', // 主色极浅底：图标盒 / 选中浅背景

  // 语义色
  danger: '#FF3B30',
  success: '#34C759',
  warning: '#FF9500',

  // 中性色
  bg: '#F2F2F7', // iOS 分组列表背景
  card: '#FFFFFF',
  separator: '#E5E5EA',
  fill: '#FAFAFA', // 输入框 / 次级填充

  // 文本（4 档灰阶，对齐 iOS label 体系）
  text: '#1C1C1E', // 标题 / 主文本
  textBody: '#48484A', // 正文 / 表单标签
  textSecondary: '#8E8E93', // 次要 / meta
  textTertiary: '#C7C7CC', // 占位符 / 弱化图标
  onPrimary: '#FFFFFF', // 主色块 / 深色按钮上的前景

  // 录音手势区域
  cancel: '#FF3B30',
  meeting: '#5856D6', // iOS 紫，用于会议模式
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

// 柔和阴影（iOS 风格，低透明度大模糊）
export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  float: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
};

export const priorityColor: Record<string, string> = {
  high: colors.danger,
  medium: colors.warning,
  low: colors.success,
};

export const priorityLabel: Record<string, string> = {
  high: '高',
  medium: '中',
  low: '低',
};
