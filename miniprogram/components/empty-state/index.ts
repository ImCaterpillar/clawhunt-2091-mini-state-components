const scenes = {
  'no-data': { title: '暂无内容', description: '有新内容时会显示在这里。', label: '', action: '' },
  'no-result': { title: '没有找到结果', description: '试试更换关键词或清空已选筛选条件。', label: '清空筛选', action: 'reset' },
  'network-error': { title: '网络连接异常', description: '检查网络后重新加载。', label: '重新加载', action: 'retry' },
  'no-permission': { title: '暂无访问权限', description: '请联系管理员确认你的访问权限。', label: '', action: '' },
  'need-auth': { title: '认证后可查看', description: '完成会员认证后，就能继续访问此内容。', label: '去认证', action: 'authenticate' },
} as const;

type Scene = keyof typeof scenes;

function getScene(name: string): Scene {
  return Object.prototype.hasOwnProperty.call(scenes, name) ? name as Scene : 'no-data';
}

Component({
  properties: {
    scene: { type: String, value: 'no-data' },
    showAction: { type: Boolean, value: true },
  },
  data: { title: scenes['no-data'].title as string, description: scenes['no-data'].description as string,
    label: '', asset: '/assets/states/no-data.svg' },
  observers: {
    scene(value: string) {
      const scene = getScene(value);
      const { title, description, label } = scenes[scene];
      this.setData({ title, description, label, asset: `/assets/states/${scene}.svg` });
    },
  },
  methods: {
    act() {
      const scene = getScene(this.data.scene);
      const { action } = scenes[scene];
      if (this.data.showAction && action) this.triggerEvent('action', { scene, action });
    },
  },
});
