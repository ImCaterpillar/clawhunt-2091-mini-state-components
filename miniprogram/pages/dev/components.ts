import { HOME, isDevelop } from '../../lib/environment';

Component({
  data: {
    permitted: false,
    lastAction: '',
    emptyScenes: ['no-data', 'no-result', 'network-error', 'no-permission', 'need-auth'],
    loadStates: ['loading', 'no-more', 'error'],
    skeletonPresets: ['card-list', 'detail', 'home'],
  },
  methods: {
    onLoad() {
      if (isDevelop()) {
        this.setData({ permitted: true });
        return;
      }
      wx.reLaunch({ url: HOME });
    },
    reportAction(event: WechatMiniprogram.CustomEvent<{ scene: string; action: string }>) {
      this.setData({ lastAction: `空态反馈 ${event.detail.scene} · ${event.detail.action}` });
    },
    reportRetry() { this.setData({ lastAction: '请求重新加载列表' }); },
  },
});
