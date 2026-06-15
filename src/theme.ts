// iOS 风格设计令牌：克制留白、系统蓝、柔和阴影、大圆角

export const colors = {
  // 主色：iOS 系统蓝
  primary: '#007AFF',
  primaryDark: '#0062CC',

  // 语义色
  danger: '#FF3B30',
  success: '#34C759',
  warning: '#FF9500',

  // 中性色
  bg: '#F2F2F7', // iOS 分组列表背景
  card: '#FFFFFF',
  separator: '#E5E5EA',

  // 文本
  text: '#1C1C1E',
  textSecondary: '#8E8E93',
  textTertiary: '#C7C7CC',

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
