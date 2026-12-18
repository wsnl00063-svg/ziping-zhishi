export function* originalSample() {
  for (let year = 1970; year < 2010; year += 2) {
    for (let month = 1; month <= 12; month++) {
      yield {
        year, month, day: 5 + (year + month) % 20, hour: (year + 3 * month) % 24,
        minute: 20, gender: month % 2 ? 'male' : 'female', longitude: 117.18, sect: 2, yunSect: 1
      };
    }
  }
}

export function* secondSample() {
  let state = 404271;
  const pick = size => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor(state / 4294967296 * size);
  };
  for (let i = 0; i < 480; i++) {
    yield {
      year: 1910 + pick(100), month: 1 + pick(12), day: 1 + pick(28),
      hour: pick(24), minute: pick(60), gender: pick(2) ? 'male' : 'female',
      longitude: [null, 87.62, 117.18, 121.47][pick(4)], sect: pick(2) + 1, yunSect: 1
    };
  }
}

function xorshift32(state) {
  return limit => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return Math.floor((state >>> 0) * limit / 4294967296);
  };
}

// 第三组固定在两组旧样本出生年份以外。每月男女各一人，包括月末和闰日。
// 输入只依赖公历和固定种子。生成器不读取四柱、格局或推演结果。
export function* independentSample() {
  const pick = xorshift32(20261218);
  for (let year = 2011; year <= 2025; year++) {
    for (let month = 1; month <= 12; month++) {
      const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
      for (const gender of ['male', 'female']) {
        const day = gender === 'female' && month === 2 && length === 29 ? 29 : pick(length) + 1;
        yield {
          year, month, day, hour: pick(24), minute: pick(60), gender, calendar: 'solar',
          longitude: [null, 91.13, 104.07, 113.26, 120.16, 126.63][pick(6)],
          sect: 1 + pick(2), yunSect: 1
        };
      }
    }
  }
}

// 第三组曾用于追查改向，另留第四组作最终验证。每月一盘，四种夜间时刻
// 轮换，男女、两种子时换日口径均衡。只由日期和固定种子生成。
export function* validationSample() {
  const pick = xorshift32(20261219);
  for (let index = 0; index < 240; index++) {
    const year = 1950 + Math.floor(index / 12);
    const month = index % 12 + 1;
    const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
    yield {
      year, month, day: 1 + pick(length), hour: [22, 23, 0, 1][(index + year) % 4], minute: pick(60),
      gender: (index >> 2) % 2 ? 'male' : 'female', calendar: 'solar',
      longitude: [null, 87.62, 104.07, 116.41, 123.43][pick(5)],
      sect: 1 + ((index >> 3) % 2), yunSect: 1
    };
  }
}
