'use client';

import type { Accent, Benefit, DetailCard } from '@/lib/types';

/** Gọi API quản trị, ném lỗi kèm thông báo tiếng Việt từ server nếu thất bại */
export async function adminApi<T = Record<string, unknown>>(
  url: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET',
  body?: unknown,
): Promise<T> {
  const res = await fetch(url, {
    method,
    cache: 'no-store',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error || 'Thao tác thất bại.');
  return json as T;
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const copy = list.slice();
  [copy[from], copy[to]] = [copy[to], copy[from]];
  return copy;
}

// ───────────────────────── danh sách các dòng chữ ─────────────────────────

type ListEditorProps = {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  addLabel?: string;
  max?: number;
};

export function ListEditor({ items, onChange, placeholder, addLabel = '+ Thêm dòng', max = 20 }: ListEditorProps) {
  return (
    <div className="le">
      {items.map((item, i) => (
        <div className="le-row" key={i}>
          <input
            type="text"
            value={item}
            placeholder={placeholder}
            onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))}
          />
          <button type="button" className="btn-mini" title="Lên" disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))}>
            ↑
          </button>
          <button
            type="button"
            className="btn-mini"
            title="Xuống"
            disabled={i === items.length - 1}
            onClick={() => onChange(move(items, i, i + 1))}
          >
            ↓
          </button>
          <button type="button" className="btn-mini danger" title="Xoá dòng" onClick={() => onChange(items.filter((_, j) => j !== i))}>
            ✕
          </button>
        </div>
      ))}
      {items.length < max ? (
        <button type="button" className="btn-mini le-add" onClick={() => onChange([...items, ''])}>
          {addLabel}
        </button>
      ) : null}
    </div>
  );
}

// ───────────────────────── thẻ chi tiết (tiêu đề + các gạch đầu dòng) ─────────────────────────

export function CardsEditor({ cards, onChange }: { cards: DetailCard[]; onChange: (cards: DetailCard[]) => void }) {
  const patch = (i: number, next: Partial<DetailCard>) =>
    onChange(cards.map((c, j) => (j === i ? { ...c, ...next } : c)));

  return (
    <div className="le">
      {cards.map((card, i) => (
        <div className="sub-card" key={i}>
          <div className="sub-card-head">
            <input
              type="text"
              value={card.heading}
              placeholder="Tiêu đề thẻ, ví dụ: 📋 Phạm vi tư vấn"
              onChange={(e) => patch(i, { heading: e.target.value })}
            />
            <button type="button" className="btn-mini" disabled={i === 0} onClick={() => onChange(move(cards, i, i - 1))}>
              ↑
            </button>
            <button
              type="button"
              className="btn-mini"
              disabled={i === cards.length - 1}
              onClick={() => onChange(move(cards, i, i + 1))}
            >
              ↓
            </button>
            <button type="button" className="btn-mini danger" title="Xoá thẻ" onClick={() => onChange(cards.filter((_, j) => j !== i))}>
              Xoá thẻ
            </button>
          </div>
          <ListEditor
            items={card.items}
            onChange={(items) => patch(i, { items })}
            placeholder="Nội dung một dòng"
            addLabel="+ Thêm dòng vào thẻ"
          />
        </div>
      ))}
      {cards.length < 8 ? (
        <button type="button" className="btn-mini le-add" onClick={() => onChange([...cards, { heading: '', items: [''] }])}>
          + Thêm thẻ chi tiết
        </button>
      ) : null}
    </div>
  );
}

// ───────────────────────── lợi ích (biểu tượng + tiêu đề + mô tả) ─────────────────────────

export function BenefitsEditor({
  benefits,
  onChange,
}: {
  benefits: Benefit[];
  onChange: (benefits: Benefit[]) => void;
}) {
  const patch = (i: number, next: Partial<Benefit>) =>
    onChange(benefits.map((b, j) => (j === i ? { ...b, ...next } : b)));

  return (
    <div className="le">
      {benefits.map((b, i) => (
        <div className="sub-card" key={i}>
          <div className="sub-card-head">
            <input
              type="text"
              className="icon-input"
              value={b.icon}
              maxLength={8}
              placeholder="🤝"
              title="Biểu tượng (emoji)"
              onChange={(e) => patch(i, { icon: e.target.value })}
            />
            <input
              type="text"
              value={b.title}
              placeholder="Tiêu đề lợi ích"
              onChange={(e) => patch(i, { title: e.target.value })}
            />
            <button type="button" className="btn-mini" disabled={i === 0} onClick={() => onChange(move(benefits, i, i - 1))}>
              ↑
            </button>
            <button
              type="button"
              className="btn-mini"
              disabled={i === benefits.length - 1}
              onClick={() => onChange(move(benefits, i, i + 1))}
            >
              ↓
            </button>
            <button type="button" className="btn-mini danger" onClick={() => onChange(benefits.filter((_, j) => j !== i))}>
              Xoá
            </button>
          </div>
          <textarea
            rows={2}
            value={b.desc}
            placeholder="Mô tả ngắn"
            onChange={(e) => patch(i, { desc: e.target.value })}
          />
        </div>
      ))}
      {benefits.length < 12 ? (
        <button type="button" className="btn-mini le-add" onClick={() => onChange([...benefits, { icon: '', title: '', desc: '' }])}>
          + Thêm lợi ích
        </button>
      ) : null}
    </div>
  );
}

// ───────────────────────── chọn màu nhấn ─────────────────────────

const ACCENTS: Array<{ value: Accent; label: string; color: string }> = [
  { value: 'blue', label: 'Xanh dương', color: 'var(--a)' },
  { value: 'teal', label: 'Xanh ngọc', color: 'var(--teal)' },
  { value: 'amber', label: 'Cam', color: 'var(--amber)' },
];

export function AccentPicker({ value, onChange }: { value: Accent; onChange: (a: Accent) => void }) {
  return (
    <div className="accent-pick">
      {ACCENTS.map((a) => (
        <button
          type="button"
          key={a.value}
          className={'accent-opt' + (value === a.value ? ' on' : '')}
          onClick={() => onChange(a.value)}
        >
          <span className="accent-dot" style={{ background: a.color }} />
          {a.label}
        </button>
      ))}
    </div>
  );
}

export function AccentDot({ accent }: { accent: Accent }) {
  const color = ACCENTS.find((a) => a.value === accent)?.color ?? 'var(--a)';
  return <span className="accent-dot" style={{ background: color }} title={ACCENTS.find((a) => a.value === accent)?.label} />;
}

export type Notice = { text: string; kind: 'ok' | 'err' } | null;
