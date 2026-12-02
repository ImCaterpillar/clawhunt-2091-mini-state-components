export const HOME = '/pages/home/index';

export function isDevelop() {
  try {
    return wx.getAccountInfoSync()?.miniProgram?.envVersion === 'develop';
  } catch {
    return false;
  }
}
