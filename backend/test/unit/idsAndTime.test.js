import { toBoolean, toCount, toId } from '../../src/shared/ids.js';
import { addSeconds, jakartaDate, sqlTimestampParam, sqlTimestampText, toDbTimestamp } from '../../src/shared/time.js';
import { idParam } from '../../src/shared/schemas.js';

describe('ids', () => {
  test('converts Oracle strings to safe numbers', () => {
    expect(toId('1001')).toBe(1001);
    expect(toId(null)).toBeNull();
    expect(toCount('0')).toBe(0);
  });

  test('rejects values that would lose precision or are not positive', () => {
    expect(() => toId('9007199254740993')).toThrow('ID_OUT_OF_RANGE');
    expect(() => toId('0')).toThrow('ID_OUT_OF_RANGE');
    expect(() => toCount('-1')).toThrow('COUNT_OUT_OF_RANGE');
  });

  test('flags', () => {
    expect(toBoolean('1')).toBe(true);
    expect(toBoolean('0')).toBe(false);
  });

  test('URL id parameter', () => {
    expect(idParam.parse('42')).toBe(42);
    for (const bad of ['0', '-1', '1.5', 'abc', '01', '99999999999999999']) {
      expect(idParam.safeParse(bad).success).toBe(false);
    }
  });
});

describe('time', () => {
  test('Jakarta date is UTC+7', () => {
    expect(jakartaDate(new Date('2026-12-02T16:59:59Z'))).toBe('2026-12-02');
    expect(jakartaDate(new Date('2026-12-02T17:00:00Z'))).toBe('2026-12-03');
  });

  test('database timestamp text matches the Oracle format', () => {
    expect(toDbTimestamp(new Date('2026-12-02T03:04:05.678Z'))).toBe('2026-12-02T03:04:05.678Z');
    expect(sqlTimestampText('s.expires_at')).toBe(`TO_CHAR(s.expires_at, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"')`);
    expect(sqlTimestampParam('now')).toBe(`TO_TIMESTAMP(:now, 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"')`);
  });

  test('addSeconds', () => {
    expect(addSeconds(new Date('2026-12-02T00:00:00Z'), 900).toISOString()).toBe('2026-12-02T00:15:00.000Z');
  });
});
