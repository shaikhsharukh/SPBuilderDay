import { describe, expect, it } from 'vitest';
import { InputBuffer } from '@/game/inputBuffer';

describe('InputBuffer & Quarter-Circle Motion Detection', () => {
  it('detects quarter-circle forward (2 -> 3 -> 6 + Light) when facing right', () => {
    const buf = new InputBuffer();

    // Down (2)
    buf.handleKeyDown('KeyS');
    buf.sampleFrame(1);

    // Down-Forward (3)
    buf.handleKeyDown('KeyD');
    buf.sampleFrame(1);

    // Forward (6)
    buf.handleKeyUp('KeyS');
    buf.sampleFrame(1);

    // Press Light (J)
    buf.handleKeyDown('KeyJ');
    const res = buf.sampleFrame(1);

    expect(res.detectedMotion).toBe('qcf');
    expect(res.input.special1).toBe(true);
    expect(res.input.light).toBe(false);
  });

  it('detects quarter-circle back (2 -> 1 -> 4 + Heavy) when facing left', () => {
    const buf = new InputBuffer();

    // Facing left (-1): back is Right (KeyD)
    buf.handleKeyDown('KeyS');
    buf.sampleFrame(-1);

    buf.handleKeyDown('KeyD');
    buf.sampleFrame(-1);

    buf.handleKeyUp('KeyS');
    buf.sampleFrame(-1);

    buf.handleKeyDown('KeyL');
    const res = buf.sampleFrame(-1);

    expect(res.detectedMotion).toBe('qcb');
    expect(res.input.special2).toBe(true);
    expect(res.input.heavy).toBe(false);
  });

  it('supports accessible 1-button specials and clears held keys on blur', () => {
    const buf = new InputBuffer();
    buf.handleKeyDown('KeyD');
    buf.handleKeyDown('KeyU');
    const frame1 = buf.sampleFrame(1);
    expect(frame1.input.right).toBe(true);
    expect(frame1.input.special1).toBe(true);

    // Held U does not re-trigger edge on frame 2
    const frame2 = buf.sampleFrame(1);
    expect(frame2.input.special1).toBe(false);

    // Blur resets everything cleanly
    buf.clearAllInputs();
    const frame3 = buf.sampleFrame(1);
    expect(frame3.input.right).toBe(false);
    expect(frame3.input.special1).toBe(false);
  });
});
