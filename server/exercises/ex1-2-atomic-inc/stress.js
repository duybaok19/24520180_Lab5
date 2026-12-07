const BASE_URL = process.env.API_URL ?? 'http://localhost:3001';
const reelId = process.argv[2] ?? '66b000000000000000000001';
const total = Number(process.argv[3]) || 50;

const responses = await Promise.all(
  Array.from({ length: total }, async () => {
    const response = await fetch(`${BASE_URL}/api/v2/reels/${reelId}/endorse`, {
      method: 'PATCH',
    });

    return { status: response.status, body: await response.json() };
  }),
);

const failed = responses.filter((item) => item.status !== 200);
const values = responses
  .filter((item) => item.status === 200)
  .map((item) => item.body.endorsements)
  .sort((a, b) => a - b);

const unique = new Set(values).size;
const consecutive = values.every(
  (value, index) => index === 0 || value === values[index - 1] + 1,
);

console.log(`Requests sent:        ${total}`);
console.log(`HTTP 200:             ${values.length}`);
console.log(`Failed:               ${failed.length}`);
console.log(`Unique counter values: ${unique}`);
console.log(`Range:                ${values[0]} -> ${values[values.length - 1]}`);
console.log(`Consecutive, no loss: ${consecutive}`);

const passed = failed.length === 0 && unique === total && consecutive;

console.log(passed ? 'RESULT: PASS (atomic $inc)' : 'RESULT: FAIL (lost updates)');
process.exitCode = passed ? 0 : 1;