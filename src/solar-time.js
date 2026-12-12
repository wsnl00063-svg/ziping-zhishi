import { ShouXingUtil, Solar } from 'lunar-javascript';

const RAD = Math.PI / 180;

// NREL SPA 附录 A，均时差 = 真太阳时 - 平太阳时。
// 复用排盘库的太阳视黄经（已含光行差和章动），所有角度计算均以同一瞬间为准。
export function equationOfTime(clock) {
  const ut = clock.getJulianDay() - Solar.J2000 - 8 / 24;
  const t = (ut + ShouXingUtil.dtT(ut)) / 36525; // J2000 起算的儒略世纪
  const lambda = ShouXingUtil.saLon(t, -1);
  const omega = (125.04 - 1934.136 * t) * RAD;
  const epsilon = (23.439291 - 0.0130042 * t + 0.00256 * Math.cos(omega)) * RAD;
  const ra = Math.atan2(Math.cos(epsilon) * Math.sin(lambda), Math.cos(lambda));
  const mean = 280.4664567 + t * (36000.76982779 + t * 0.0003032028);
  const angle = (mean - 0.0057183) * RAD - ra + ShouXingUtil.nutationLon2(t) * Math.cos(epsilon);
  // 视赤经在 ±π 处回绕，取接近 0 的有符号角差。每度为 4 分钟。
  return 4 * Math.atan2(Math.sin(angle), Math.cos(angle)) / RAD;
}
