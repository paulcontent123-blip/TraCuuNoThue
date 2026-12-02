'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Props = {
  /** Nội dung HTML hiện tại */
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
};

type Active = {
  bold: boolean;
  italic: boolean;
  list: boolean;
  left: boolean;
  center: boolean;
  right: boolean;
  block: string;
};

const NO_ACTIVE: Active = {
  bold: false,
  italic: false,
  list: false,
  left: false,
  center: false,
  right: false,
  block: '',
};

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function isBlank(el: HTMLElement): boolean {
  return (el.textContent ?? '').trim() === '' && !el.querySelector('img,table,hr');
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.round(n)));
}

type CaretOffsets = { start: number; end: number };

/** Ghi nhớ vùng chọn theo số ký tự tính từ đầu bài (không phụ thuộc cấu trúc thẻ) */
function caretOffsets(el: HTMLElement): CaretOffsets | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) return null;
  const range = sel.getRangeAt(0);
  const before = document.createRange();
  before.selectNodeContents(el);
  before.setEnd(range.startContainer, range.startOffset);
  const start = before.toString().length;
  return { start, end: start + range.toString().length };
}

function locateOffset(el: HTMLElement, target: number): { node: Node; offset: number } | null {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let remaining = target;
  let last: Node | null = null;
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const len = (node.textContent ?? '').length;
    if (remaining <= len) return { node, offset: remaining };
    remaining -= len;
    last = node;
  }
  return last ? { node: last, offset: (last.textContent ?? '').length } : null;
}

/**
 * Trình duyệt đưa con trỏ về đầu bài sau các lệnh đổi cấu trúc (danh sách, tiêu đề,
 * trích dẫn...). Khôi phục lại để người soạn gõ tiếp ngay tại chỗ đang viết.
 */
function restoreCaret(el: HTMLElement, saved: CaretOffsets | null) {
  if (!saved) return;
  const a = locateOffset(el, saved.start);
  const b = locateOffset(el, saved.end);
  if (!a || !b) return;
  const range = document.createRange();
  range.setStart(a.node, a.offset);
  range.setEnd(b.node, b.offset);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
}

const LOOSE_INLINE = new Set(['B', 'I', 'STRONG', 'EM', 'U', 'A', 'SPAN', 'BR', 'IMG']);

/** Bọc chữ/thẻ nội tuyến nằm trực tiếp trong editor vào <p>. Trả về true nếu có thay đổi. */
function wrapLooseInline(root: HTMLElement): boolean {
  let changed = false;
  let run: Node[] = [];
  const flush = () => {
    if (!run.length) return;
    const hasContent = run.some((n) =>
      n.nodeType === Node.TEXT_NODE ? (n.textContent ?? '').trim() !== '' : n.nodeName !== 'BR',
    );
    if (hasContent && run[0].parentNode) {
      const p = document.createElement('p');
      run[0].parentNode.insertBefore(p, run[0]);
      run.forEach((n) => p.appendChild(n));
      changed = true;
    }
    run = [];
  };
  for (const n of Array.from(root.childNodes)) {
    const inline = n.nodeType === Node.TEXT_NODE || (n.nodeType === Node.ELEMENT_NODE && LOOSE_INLINE.has(n.nodeName));
    if (inline) run.push(n);
    else flush();
  }
  flush();
  return changed;
}

const INLINE_FORMAT =
  'b,strong,i,em,u,a,span,font,s,strike,del,ins,mark,code,sub,sup,small,big,abbr';
const BLOCK_TAGS = new Set(['P', 'DIV', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'TABLE', 'HR', 'FIGURE']);

/** Bỏ mọi thẻ định dạng chữ và thuộc tính style bên trong, giữ lại chữ và ảnh */
function stripInline(root: Element) {
  root.querySelectorAll(INLINE_FORMAT).forEach((n) => n.replaceWith(...Array.from(n.childNodes)));
  root.querySelectorAll('[style]').forEach((n) => n.removeAttribute('style'));
}

function hasContent(node: Node): boolean {
  if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? '').trim() !== '';
  if (node.nodeType !== Node.ELEMENT_NODE) return false;
  const el = node as Element;
  return el.tagName === 'IMG' || !!el.querySelector('img') || (el.textContent ?? '').trim() !== '';
}

/** Đổi một khối về dạng đoạn văn thường (<p>); danh sách và trích dẫn được trải phẳng */
function toPlainBlocks(node: Element): Element[] {
  const tag = node.tagName;
  if (tag === 'HR') return [node];
  if (tag === 'TABLE') {
    stripInline(node);
    node.removeAttribute('style');
    return [node];
  }

  const hasBlockChild = Array.from(node.children).some((c) => BLOCK_TAGS.has(c.tagName));
  const container =
    tag === 'UL' || tag === 'OL' || tag === 'BLOCKQUOTE' ||
    ((tag === 'DIV' || tag === 'LI' || tag === 'FIGURE') && hasBlockChild);

  if (container) {
    const out: Element[] = [];
    let loose: Node[] = [];
    const flush = () => {
      if (loose.some(hasContent)) {
        const p = document.createElement('p');
        loose.forEach((n) => p.appendChild(n));
        stripInline(p);
        out.push(p);
      }
      loose = [];
    };
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.ELEMENT_NODE && BLOCK_TAGS.has((child as Element).tagName)) {
        flush();
        out.push(...toPlainBlocks(child as Element));
      } else {
        loose.push(child);
      }
    }
    flush();
    return out;
  }

  const p = document.createElement('p');
  while (node.firstChild) p.appendChild(node.firstChild);
  stripInline(p);
  return [p];
}

/** Gỡ thẻ <p> thừa bao quanh danh sách, bảng, tiêu đề, trích dẫn (HTML không hợp lệ) */
function normalizeBlocks(root: HTMLElement) {
  root.querySelectorAll('p > ul, p > ol, p > table, p > blockquote, p > h1, p > h2, p > h3').forEach((block) => {
    const p = block.parentElement;
    if (!p || p.tagName !== 'P') return;
    const onlyBlock = Array.from(p.childNodes).every(
      (n) => n === block || (n.nodeType === Node.TEXT_NODE && !(n.textContent ?? '').trim()),
    );
    if (onlyBlock) p.replaceWith(block);
  });
}

/**
 * Làm sạch HTML dán từ Word, Google Docs, trang web khác: bỏ style, class, font
 * và các thẻ lạ để bài viết không bị lệch kiểu chữ, chỉ giữ cấu trúc nội dung.
 */
function cleanPastedHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc
    .querySelectorAll('script,style,meta,link,title,iframe,object,embed,svg,xml,head')
    .forEach((n) => n.remove());

  const allowed = new Set([
    'a', 'b', 'strong', 'i', 'em', 'u', 'p', 'br', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li',
    'blockquote', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'img', 'hr', 'figure',
    'figcaption', 'div',
  ]);

  const unwrap = (node: Element) => node.replaceWith(...Array.from(node.childNodes));

  const walk = (node: Element) => {
    for (const child of Array.from(node.children)) walk(child);

    const tag = node.tagName.toLowerCase();
    const el = node as HTMLElement;

    // Google Docs bọc cả nội dung trong <b style="font-weight:normal">
    if (tag === 'b' && el.style.fontWeight === 'normal') {
      unwrap(node);
      return;
    }
    if (!allowed.has(tag)) {
      unwrap(node);
      return;
    }

    const align = el.style?.textAlign;
    for (const attr of Array.from(node.attributes)) {
      const keep =
        (tag === 'a' && attr.name === 'href') ||
        (tag === 'img' && (attr.name === 'src' || attr.name === 'alt')) ||
        ((tag === 'td' || tag === 'th') && (attr.name === 'colspan' || attr.name === 'rowspan'));
      if (!keep) node.removeAttribute(attr.name);
    }
    if (align && ['left', 'center', 'right', 'justify'].includes(align)) {
      el.style.textAlign = align;
    }

    if (tag === 'img' && /^(file|blob):/i.test(el.getAttribute('src') ?? '')) {
      node.remove();
    }
  };

  walk(doc.body);
  return doc.body.innerHTML;
}

export default function RichTextEditor({ value, onChange, placeholder }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const savedRange = useRef<Range | null>(null);

  const [active, setActive] = useState<Active>(NO_ACTIVE);
  const [tableOpen, setTableOpen] = useState(false);
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  /**
   * Chuẩn hoá cấu trúc rồi báo nội dung mới lên component cha.
   * Không được chạm vào DOM trong lúc đang gõ dấu tiếng Việt (Telex/VNI), nếu
   * không bộ gõ sẽ bị ngắt giữa chừng — nên chỉ chuẩn hoá khi đã gõ xong.
   */
  const normalizeAndEmit = (composing: boolean) => {
    const el = ref.current;
    if (el && !composing) {
      const saved = caretOffsets(el);
      if (wrapLooseInline(el)) restoreCaret(el, saved);
    }
    emit();
  };

  /** Editor trống: tạo sẵn một đoạn <p> để chữ đầu tiên không bị "trần" */
  const seedParagraph = () => {
    const el = ref.current;
    if (!el || !isBlank(el) || el.querySelector('p')) return;
    el.innerHTML = '<p><br></p>';
    const range = document.createRange();
    range.setStart(el.firstChild as Node, 0);
    range.collapse(true);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  };

  const emit = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const blank = isBlank(el);
    el.dataset.empty = blank ? '1' : '0';
    onChange(blank ? '' : el.innerHTML);
  }, [onChange]);

  // Đồng bộ khi component cha đổi nội dung (ví dụ xoá trắng sau khi đăng bài)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const current = isBlank(el) ? '' : el.innerHTML;
    if (current !== value) el.innerHTML = value;
    el.dataset.empty = isBlank(el) ? '1' : '0';
  }, [value]);

  // Nhấn Enter tạo đoạn <p> thay vì <div>
  useEffect(() => {
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
    } catch {
      /* trình duyệt không hỗ trợ: bỏ qua */
    }
  }, []);

  // Theo dõi vị trí con trỏ để tô sáng nút đang bật và nhớ lại vị trí chèn
  useEffect(() => {
    const update = () => {
      const el = ref.current;
      const sel = window.getSelection();
      if (!el || !sel || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) return;
      savedRange.current = sel.getRangeAt(0).cloneRange();
      try {
        setActive({
          bold: document.queryCommandState('bold'),
          italic: document.queryCommandState('italic'),
          list: document.queryCommandState('insertUnorderedList'),
          left: document.queryCommandState('justifyLeft'),
          center: document.queryCommandState('justifyCenter'),
          right: document.queryCommandState('justifyRight'),
          block: String(document.queryCommandValue('formatBlock')).toLowerCase().replace(/[<>]/g, ''),
        });
      } catch {
        setActive(NO_ACTIVE);
      }
    };
    document.addEventListener('selectionchange', update);
    return () => document.removeEventListener('selectionchange', update);
  }, []);

  /** Đưa con trỏ về chỗ đã nhớ (hoặc cuối bài) trước khi chạy lệnh */
  const focusEditor = () => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (!sel) return;
    if (sel.rangeCount && el.contains(sel.anchorNode)) return;
    if (savedRange.current && el.contains(savedRange.current.startContainer)) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
      return;
    }
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  };

  /**
   * Chạy một lệnh định dạng. keepCaret = true với các lệnh đổi cấu trúc khối để
   * giữ con trỏ đúng chỗ; chèn nội dung mới (ảnh, bảng) thì để trình duyệt tự đặt
   * con trỏ phía sau phần vừa chèn.
   */
  const run = (command: string, arg?: string, keepCaret = true) => {
    const el = ref.current;
    if (!el) return;
    focusEditor();
    const saved = keepCaret ? caretOffsets(el) : null;
    document.execCommand(command, false, arg);
    normalizeBlocks(el);
    restoreCaret(el, saved);
    emit();
  };

  const toggleBlock = (tag: 'h1' | 'h2' | 'h3' | 'blockquote') => {
    run('formatBlock', `<${active.block === tag ? 'p' : tag}>`);
  };

  /**
   * Xoá định dạng của các khối nằm trong vùng chọn: đậm/nghiêng, liên kết, tiêu đề,
   * trích dẫn, danh sách (mỗi mục thành một đoạn), căn lề. Giữ nguyên chữ, ảnh và bảng.
   * Tự xử lý từng khối thay vì dùng execCommand vì trình duyệt làm hỏng thứ tự nội dung
   * khi vùng chọn gồm nhiều loại khối khác nhau.
   */
  const clearFormat = () => {
    const el = ref.current;
    if (!el) return;
    focusEditor();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const saved = caretOffsets(el);
    if (wrapLooseInline(el)) restoreCaret(el, saved);
    const range = window.getSelection()?.getRangeAt(0);
    if (!range) return;

    const targets = Array.from(el.children).filter((child) => range.intersectsNode(child));
    for (const target of targets) {
      target.replaceWith(...toPlainBlocks(target));
    }
    restoreCaret(el, saved);
    emit();
  };

  const insertTable = () => {
    const r = clamp(rows, 2, 20);
    const c = clamp(cols, 1, 8);
    const head = `<tr>${'<th><br></th>'.repeat(c)}</tr>`;
    const body = Array.from({ length: r - 1 })
      .map(() => `<tr>${'<td><br></td>'.repeat(c)}</tr>`)
      .join('');
    run('insertHTML', `<table><thead>${head}</thead><tbody>${body}</tbody></table><p><br></p>`, false);
    setTableOpen(false);
  };

  const uploadImage = async (file: File) => {
    setError('');
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
      setError('Chỉ nhận ảnh JPG, PNG, WebP hoặc GIF.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Ảnh vượt quá 8MB. Hãy nén ảnh trước khi tải lên.');
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.set('file', file);
      form.set('kind', 'content');
      const res = await fetch('/api/admin/upload', { method: 'POST', body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Không tải được ảnh.');
      const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
      run('insertHTML', `<img src="${escapeAttr(json.url)}" alt="${escapeAttr(alt)}">`, false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được ảnh.');
    } finally {
      setUploading(false);
    }
  };

  const onPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const images = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith('image/'));
    if (images.length) {
      e.preventDefault();
      void uploadImage(images[0]);
      return;
    }
    const html = e.clipboardData.getData('text/html');
    if (html) {
      e.preventDefault();
      document.execCommand('insertHTML', false, cleanPastedHtml(html));
      emit();
    }
  };

  /** Giữ nguyên vùng chọn khi bấm nút trên thanh công cụ */
  const keepSelection = (e: React.MouseEvent) => e.preventDefault();

  const btn = (label: React.ReactNode, onClick: () => void, on = false, title?: string, extra = '') => (
    <button
      type="button"
      className={'rte-btn' + (on ? ' on' : '') + (extra ? ' ' + extra : '')}
      onMouseDown={keepSelection}
      onClick={onClick}
      title={title}
      aria-pressed={on}
    >
      {label}
    </button>
  );

  return (
    <div className="rte">
      <div className="rte-toolbar">
        <div className="rte-group">
          {btn(<b>B</b>, () => run('bold'), active.bold, 'In đậm (Ctrl+B)')}
          {btn(<i>I</i>, () => run('italic'), active.italic, 'In nghiêng (Ctrl+I)')}
          {btn('H1', () => toggleBlock('h1'), active.block === 'h1', 'Tiêu đề cấp 1')}
          {btn('H2', () => toggleBlock('h2'), active.block === 'h2', 'Tiêu đề cấp 2')}
          {btn('H3', () => toggleBlock('h3'), active.block === 'h3', 'Tiêu đề cấp 3')}
          {btn('List', () => run('insertUnorderedList'), active.list, 'Danh sách gạch đầu dòng')}
        </div>
        <span className="rte-sep" />
        <div className="rte-group">
          {btn('Trái', () => run('justifyLeft'), active.left, 'Căn trái')}
          {btn('Giữa', () => run('justifyCenter'), active.center, 'Căn giữa')}
          {btn('Phải', () => run('justifyRight'), active.right, 'Căn phải')}
        </div>
        <span className="rte-sep" />
        <div className="rte-group">
          {btn(
            <>
              <span aria-hidden="true">🖼️</span> {uploading ? 'Đang tải...' : 'Chèn ảnh'}
            </>,
            () => {
              if (!uploading) fileRef.current?.click();
            },
            false,
            'Tải ảnh lên Cloudinary và chèn vào bài',
          )}
          {btn(
            <>
              <span aria-hidden="true">▦</span> Chèn bảng
            </>,
            () => setTableOpen((v) => !v),
            tableOpen,
            'Chèn bảng',
          )}
          {btn(
            <>
              <span aria-hidden="true">❝</span> Quote
            </>,
            () => toggleBlock('blockquote'),
            active.block === 'blockquote',
            'Trích dẫn',
          )}
        </div>
        <span className="rte-sep" />
        <div className="rte-group">
          {btn(
            <>
              <span aria-hidden="true">⌫</span> Xóa định dạng
            </>,
            clearFormat,
            false,
            'Xoá định dạng của đoạn đang chọn',
            'rte-clear',
          )}
        </div>
      </div>

      {tableOpen ? (
        <div className="rte-table-pop">
          <label>
            Số hàng (gồm dòng tiêu đề)
            <input
              type="number"
              min={2}
              max={20}
              value={rows}
              onChange={(e) => setRows(Number(e.target.value))}
            />
          </label>
          <label>
            Số cột
            <input
              type="number"
              min={1}
              max={8}
              value={cols}
              onChange={(e) => setCols(Number(e.target.value))}
            />
          </label>
          <button type="button" className="btn-mini" onMouseDown={keepSelection} onClick={insertTable}>
            Chèn bảng
          </button>
          <button type="button" className="btn-mini" onMouseDown={keepSelection} onClick={() => setTableOpen(false)}>
            Huỷ
          </button>
        </div>
      ) : null}

      {error ? <div className="form-msg err rte-error">{error}</div> : null}

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void uploadImage(f);
        }}
      />

      <div className="rte-wrap">
        <div
          ref={ref}
          className="rte-body article-html"
          contentEditable
          suppressContentEditableWarning
          spellCheck
          data-placeholder={placeholder ?? 'Nội dung bài viết...'}
          data-empty="1"
          onFocus={seedParagraph}
          onInput={(e) => normalizeAndEmit((e.nativeEvent as InputEvent).isComposing === true)}
          onCompositionEnd={() => normalizeAndEmit(false)}
          onBlur={emit}
          onPaste={onPaste}
        />
      </div>
    </div>
  );
}
