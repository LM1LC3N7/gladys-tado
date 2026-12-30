// -----------------------------------------------------------------------------
// Date formatters are created once and reused: a new Intl.DateTimeFormat at
// every call keeps native memory, freed too late for a small container.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timeLabel } from '../src/i18n.js';
import { zoneWidget } from '../src/widget.js';

const START = Date.parse('2026-10-14T12:05:00.000Z');
const HOUR = 3_600_000;

/** How many formatters `run` creates over 200 calls, one hour apart. */
function created(run) {
  const Original = Intl.DateTimeFormat;
  let count = 0;
  Intl.DateTimeFormat = class extends Original {
    constructor(...args) {
      super(...args);
      count += 1;
    }
  };
  try {
    for (let i = 0; i < 200; i += 1) run(START + i * HOUR);
  } finally {
    Intl.DateTimeFormat = Original;
  }
  return count;
}

test('the times of the messages', () => {
  const count = created((at) => timeLabel(at, 'Europe/Paris'));
  assert.ok(count <= 2, `${count} formatters created`);
});

test('the next change of the zone widget', () => {
  const count = created((at) =>
    zoneWidget({
      gladys: { externalId: (...parts) => parts.join(':') },
      home: { id: 1, timeZone: 'Europe/Paris' },
      zone: {
        id: 1,
        type: 'HEATING',
        nextChange: { start: new Date(at).toISOString(), targetTemperature: 20 },
      },
    }),
  );
  assert.ok(count <= 1, `${count} formatters created`);
});

test('an unknown time zone still falls back on UTC', () => {
  assert.match(timeLabel(START, 'Not/AZone').en, /12:05/);
  assert.match(timeLabel(START, 'Europe/Paris').en, /14:05/);
});
