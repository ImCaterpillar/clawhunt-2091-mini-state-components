import { isDevelop } from '../../lib/environment';

Page({
  data: { showPreview: false },
  onLoad() { this.setData({ showPreview: isDevelop() }); },
});
