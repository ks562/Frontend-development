interface PollOptions {
  times: number;
  interval: number;
}

export default async function poll<T>(
  iteratee: () => Promise<T>,
  test: (item: T) => Promise<boolean>,
  options: PollOptions
): Promise<T> {
  const interval = Math.max(0, options.interval || 0);
  const maxAttempts = Math.max(0, options.times || 0);

  let value = await iteratee();
  if (await test(value)) {
    return value;
  }

  /* eslint-disable no-await-in-loop */
  let currentAttempt = 2;
  while (currentAttempt <= maxAttempts) {
    await new Promise((resolve) => {
      setTimeout(resolve, interval);
    });
    value = await iteratee();
    if (await test(value)) {
      return value;
    }
    currentAttempt += 1;
  }
  /* eslint-enable no-await-in-loop */

  return value;
}
