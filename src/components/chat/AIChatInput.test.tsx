import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('@/lib/consent', () => ({ canTrack: vi.fn() }));
import AIChatInput from './AIChatInput';
import { saveStarterDraft } from '@/lib/igEntry';

beforeEach(() => localStorage.clear());

describe('starter draft in the chat box', () => {
  it('appears as editable text for a member and is not sent', () => {
    saveStarterDraft('what-i-want');
    const send = vi.fn();
    render(<AIChatInput onSendMessage={send} loading={false} />);
    const box = screen.getByRole('textbox');
    expect(box).toHaveValue("i don't know what i want.");
    expect(box).not.toHaveAttribute('readonly');
    expect(send).not.toHaveBeenCalled();
  });
  it('waits while the chat box is locked for a visitor', () => {
    saveStarterDraft('what-i-want');
    const send = vi.fn();
    const { rerender } = render(<AIChatInput onSendMessage={send} loading={false} disabled />);
    expect(screen.getByRole('textbox')).toHaveValue('');
    rerender(<AIChatInput onSendMessage={send} loading={false} />);
    expect(screen.getByRole('textbox')).toHaveValue("i don't know what i want.");
    expect(send).not.toHaveBeenCalled();
  });
});
