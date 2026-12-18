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
