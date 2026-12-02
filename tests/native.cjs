const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '../build');
const dom = new JSDOM('<!doctype html><meta charset="utf-8"><body></body>');
for (const key of ['window', 'document', 'HTMLElement', 'Element', 'Event', 'CustomEvent']) global[key] = dom.window[key];
global.getApp = () => ({ globalData: {} });
const simulate = require('miniprogram-simulate');

let environment = 'develop';
const relaunches = [];
Object.assign(global.wx, {
  getAccountInfoSync: () => ({ miniProgram: { envVersion: environment } }),
  getAppBaseInfo: () => ({ SDKVersion: '3.10.0' }),
  getSystemInfoSync: () => ({ SDKVersion: '3.10.0' }),
  canIUse: () => false,
  reLaunch: ({ url }) => relaunches.push(url),
});

const config = { rootPath: root, compiler: 'official' };
const galleryId = simulate.load(path.join(root, 'pages/dev/components'), 'state-gallery', config);
const skeletonId = simulate.load(path.join(root, 'components/skeleton/index'), 'skeleton', config);
const emptyId = simulate.load(path.join(root, 'components/empty-state/index'), 'empty-state', config);
const loadingId = simulate.load(path.join(root, 'components/loading-more/index'), 'loading-more', config);

async function mount(id, properties) {
  const instance = simulate.render(id, properties);
  instance.attach(document.body);
  await simulate.sleep();
  return instance;
}

async function openGallery(env) {
  environment = env;
  relaunches.length = 0;
  const instance = await mount(galleryId);
  instance.instance.onLoad();
  await simulate.sleep();
  return instance;
}

function nativeAttribute(node, name) {
  // The pinned simulator stores native-only properties, including image src, on its compiled node.
  return node.__wxElement._vt.attrs.find((attribute) => attribute.name === name)?.value;
}

module.exports = { root, dom, simulate, openGallery, relaunches, mount, skeletonId, emptyId, loadingId, nativeAttribute };
