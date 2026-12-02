// Every table as a Tabulator grid.
// Drawings keep writing plain <table>s, so no figure code changes. Each table is hidden and mirrored into a
// Tabulator grid (sorting, paging, resizable columns). The cell contents are moved, not copied, so links, pills
// and their click handlers keep working; a row click is passed on to the original row.
(() => {
  if (!window.Tabulator) return; // library not loaded: the plain tables stay as they are
  const SEL = 'table.px-table, table.dc-tbl, table.dc-mini, table.px-heatgrid';
  const PAGE = 10; // rows shown per page by default
  const YEARS = [['', 'All years'], ['2425', '2024-25'], ['2526', '2025-26'], ['2627', '2026-27']];

  const num = (t) => {
    const s = String(t || '').replace(/[−–]/g, '-').replace(/PKR|Bn|yrs?|years?|[,%\s]/gi, '');
    return /^[-+]?\d*\.?\d+$/.test(s) ? parseFloat(s) : null;
  };
  const sorter = (a, b) => {
    const x = num(a), y = num(b);
    if (x != null && y != null) return x - y;
    if (x != null) return 1; if (y != null) return -1;
    const ea = !a || a === '—', eb = !b || b === '—';
    if (ea || eb) return ea === eb ? 0 : ea ? -1 : 1;
    return String(a).localeCompare(String(b));
  };
  // One cell: its text (for sorting) and its contents, moved once into a wrapper the grid can show.
  const grab = (td) => {
    if (!td._tbz) {
      const w = document.createElement('div'); w.className = 'tbz-w';
      const text = td.textContent.trim();
      while (td.firstChild) w.appendChild(td.firstChild);
      td._tbz = { w, td, text, cls: td.className, style: td.getAttribute('style') || '', title: td.title || '' };
    }
    return td._tbz;
  };
  const right = (el) => /(^|\s)(n|num)(\s|$)/.test(el.className || '');

  const addSearch = (d) => { d._c.forEach((c, i) => { d['c' + i] = c.text; }); d._s = d._c.map((c) => c.text).join(' \u00b7 ').toLowerCase(); return d; };
  // Large tables (px.table, over 400 rows) hand their rows over directly: a cell is only drawn when it is shown
  const feedRows = (f) => f.items.map((r) => {
    const go = { click: () => { if (f.open) f.open(r); } };
    const _c = f.cols.map((c) => {
      if (c.cell) {
        const td = document.createElement('td'); c.cell(td, r);
        const w = document.createElement('div'); w.className = 'tbz-w';
        while (td.firstChild) w.appendChild(td.firstChild);
        return { w, td: go, text: w.textContent.trim(), cls: c.cls || '', style: '', title: '' };
      }
      const v = r[c.f], text = v == null || v === '' ? (c.blank ?? '\u2014') : (c.fmt ? c.fmt(v) : String(v));
      return { get w() { const el = document.createElement('div'); el.className = 'tbz-w'; el.textContent = text; return el; }, td: go, text, cls: c.cls || '', style: '', title: '' };
    });
    return addSearch({ _tr: go, _cls: '', _c });
  });

  const read = (t) => {
    const all = Array.from(t.rows);
    let head = t.tHead && t.tHead.rows.length ? t.tHead.rows[t.tHead.rows.length - 1] : null;
    if (!head && all.length && Array.from(all[0].cells).every((c) => c.tagName === 'TH')) head = all[0];
    const body = all.filter((r) => r !== head && !(t.tHead && t.tHead.contains(r)));
    const width = head ? head.cells.length : Math.max(0, ...body.map((r) => r.cells.length));
    let msg = '';
    let rows = [];
    if (t._tbzFeed) rows = feedRows(t._tbzFeed);
    else body.forEach((tr) => {
      const cells = Array.from(tr.cells);
      if (cells.length === 1 && (cells[0].colSpan > 1 || width > 1)) { msg = cells[0].textContent.trim() || msg; return; }
      rows.push(addSearch({ _tr: tr, _cls: tr.className || '', _c: cells.map(grab) })); // the search box looks in _s
    });
    const hc = head ? Array.from(head.cells) : [];
    const sample = rows.slice(0, 300);
    const cols = Array.from({ length: width }, (_, i) => {
      const th = hc[i];
      const isRight = th ? right(th) : false;
      const bodyRight = sample.length && sample.filter((r) => r._c[i] && right({ className: r._c[i].cls })).length > sample.length / 2;
      const title = th ? th.textContent.trim() : '';
      // Width from content: the longest cell (sampled), capped so long names wrap instead of stretching
      const longest = sample.reduce((mx, r) => Math.max(mx, r._c[i] ? r._c[i].text.length : 0), 0);
      const word = title.split(/\s+/).reduce((mx, s) => Math.max(mx, s.length), 0); // titles wrap, so the longest word sets the floor
      const num = isRight || bodyRight;
      const w = Math.round(Math.max(word * 7.2 + 24, Math.min(num ? 140 : i === 0 ? 300 : 210, Math.max(56, longest * (num ? 6.8 : longest <= 12 ? 7.6 : 6.6) + (longest <= 12 && !num ? 32 : 20)))));
      return { title, tip: th ? th.title || '' : '', align: isRight || bodyRight ? 'right' : 'left', w, fixed: num || longest <= 12 }; // short values never wrap
    });
    const click = t.classList.contains('px-click') || t.classList.contains('dc-tbl') || t.classList.contains('px-heatgrid') || body.some((r) => r.tabIndex >= 0) || !!(t._tbzFeed && t._tbzFeed.open);
    return { cols, rows, msg, headless: !head, click };
  };
  // Keep every table's Year menu in step with the shared setting
  if (window.dash && dash.onData) dash.onData(() => { const fy = dash.params().fy || ''; document.querySelectorAll('.tbz-ysel').forEach((s) => { if (s.value !== fy) s.value = fy; }); });
  window.pxGrid = { feed: (t, items, cols, open) => { t._tbzFeed = { items, cols, open }; queue(t); } };

  const build = (t, m) => {
    const old = t._tbzState; if (old) { try { old.tab.destroy(); } catch (e) { /* already gone */ } old.box.remove(); }
    const box = document.createElement('div'); box.className = 'tbz-box';
    const holder = document.createElement('div');
    holder.className = 'tbz' + (m.click ? ' tbz-click' : '') + ' ' + Array.from(t.classList).map((c) => 'tbz-' + c).join(' ');
    // This table's own search box (not on the tiny Command Center summary tables)
    const searchable = !t.classList.contains('dc-mini');
    let input = null, count = null;
    const bar = document.createElement('div'); bar.className = 'tbz-bar';
    // Year filter: the same PSDP book setting as the Book filter at the top, so the table lists only that year's schemes
    if (window.dash) {
      const yl = document.createElement('label'); yl.className = 'tbz-year';
      const ys = document.createElement('select'); ys.className = 'tbz-ysel'; ys.setAttribute('aria-label', 'Year');
      YEARS.forEach(([v, txt]) => ys.appendChild(new Option(txt, v)));
      ys.value = dash.params().fy || '';
      ys.addEventListener('change', () => dash.setParams({ fy: ys.value }));
      yl.append('Year', ys); bar.appendChild(yl);
    }
    if (searchable) {
      const lab = document.createElement('label'); lab.className = 'tbz-search';
      lab.innerHTML = "<svg viewBox='0 0 24 24' aria-hidden='true'><circle cx='11' cy='11' r='7'/><path d='m20 20-3.6-3.6'/></svg>";
      input = document.createElement('input'); input.type = 'search'; input.placeholder = 'Search this table…'; input.autocomplete = 'off';
      const name = (t.closest('.px-card, .dc-dock, section') || {}).querySelector?.('h2, h3');
      input.setAttribute('aria-label', 'Search ' + (name ? name.textContent.trim() : 'this table'));
      input.value = t._tbzQ || '';
      lab.appendChild(input);
      count = document.createElement('span'); count.className = 'tbz-count'; count.setAttribute('aria-live', 'polite');
      bar.append(lab, count);
    }
    if (bar.firstChild) box.appendChild(bar);
    box.appendChild(holder);
    t.after(box);
    const paged = t.classList.contains('px-table') && m.rows.length > PAGE;
    // A table only a little wider than its card is squeezed to fit; a much wider one scrolls sideways
    // Only text columns give up width (they wrap); numbers keep theirs so no value is cut off
    const avail = (t.parentElement ? t.parentElement.clientWidth : 0) - 8, total = m.cols.reduce((s, c) => s + c.w, 0);
    const numW = m.cols.reduce((s, c) => s + (c.fixed ? c.w : 0), 0), txtW = total - numW;
    const k = avail > 0 && txtW > 0 && total > avail && total < avail * 1.6 ? Math.max(0.45, (avail - numW) / txtW) : 1;
    const columns = m.cols.map((c, i) => ({
      title: c.title, field: 'c' + i, cssClass: c.fixed && c.align !== 'right' ? 'tbz-fix' : '', hozAlign: c.align, headerHozAlign: c.align, sorter, headerSort: !!c.title,
      headerTooltip: c.tip || false, headerWordWrap: true, resizable: true, minWidth: c.fixed ? c.w : Math.max(i ? 56 : 120, Math.floor(c.w * k)), widthGrow: c.align === 'right' ? 1 : 3,
      formatter: (cell) => {
        const x = cell.getRow().getData()._c[i]; if (!x) return '';
        const el = cell.getElement();
        if (x.cls) el.classList.add(...x.cls.split(/\s+/).filter(Boolean));
        if (x.style) el.style.cssText += ';' + x.style;
        if (x.title) el.title = x.title;
        return x.w;
      }
    }));
    const tab = new Tabulator(holder, {
      data: m.rows, columns, layout: 'fitColumns', headerVisible: !m.headless,
      placeholder: () => (t._tbzQ && m.rows.length ? `No rows match “${t._tbzQ}”.` : m.msg || 'Nothing to show.'), reactiveData: false, renderVertical: 'basic',
      pagination: paged, paginationSize: PAGE, paginationSizeSelector: paged ? [PAGE, 25, 50, 100, true] : false, paginationCounter: paged ? 'rows' : undefined,
      rowFormatter: (row) => {
        const d = row.getData(), el = row.getElement();
        if (d._cls) el.classList.add(...d._cls.split(/\s+/).filter(Boolean));
        if (m.click && !el.tabIndex) {
          el.tabIndex = 0;
          el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === el) row.getData()._tr.click(); });
        }
      }
    });
    // A click goes to the original cell, and bubbles from there to the original row, so cell and row handlers both run
    tab.on('cellClick', (e, cell) => {
      if (e.target.closest('a,button,input,select,label,summary')) return;
      const x = cell.getRow().getData()._c[Number(cell.getField().slice(1))];
      (x ? x.td : cell.getRow().getData()._tr).click();
    });
    const st = { tab, holder, box, sig: sig(m), ready: false, next: null, w: 0 };
    // Search: every word must appear somewhere in the row; the text is kept if the grid is rebuilt
    const apply = () => {
      const words = (t._tbzQ || '').toLowerCase().split(/\s+/).filter(Boolean);
      if (words.length) tab.setFilter((d) => words.every((w) => d._s.includes(w))); else tab.clearFilter();
    };
    const allN = () => tab.getDataCount();
    const shownN = () => tab.getDataCount('active');
    const say = () => { if (count) { const n = allN(), a = shownN(); count.textContent = t._tbzQ ? `${a.toLocaleString()} of ${n.toLocaleString()} rows` : `${n.toLocaleString()} rows`; } };
    if (input) {
      let timer = 0;
      input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { t._tbzQ = input.value.trim(); if (st.ready) apply(); }, 150); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Escape' && input.value) { e.stopPropagation(); input.value = ''; t._tbzQ = ''; if (st.ready) apply(); } });
      tab.on('dataFiltered', () => setTimeout(say, 0));
      tab.on('dataProcessed', () => setTimeout(say, 0));
    }
    tab.on('tableBuilt', () => { st.ready = true; if (st.next) { tab.replaceData(st.next); st.next = null; } if (t._tbzQ) apply(); say(); });
    // Grids built on a hidden page measure as zero: redraw fully once they are shown or resized
    if (window.ResizeObserver) new ResizeObserver((es) => {
      const w = Math.round(es[0].contentRect.width);
      if (w && w !== st.w && st.ready) { st.w = w; setTimeout(() => { try { tab.redraw(true); } catch (e) { /* destroyed */ } }, 0); }
      else if (w) st.w = w;
    }).observe(holder);
    t._tbzState = st;
    t.classList.add('tbz-src');
  };
  const sig = (m) => m.cols.map((c) => c.title + '|' + c.align).join('§') + '|' + m.headless + '|' + m.click + '|' + (m.rows.length > PAGE) + '|' + (m.rows.length ? '' : m.msg);

  // Grids measure their rows and headers when drawn, so a table on a hidden page waits until it is shown.
  const waiting = new Map();
  const shown = window.ResizeObserver ? new ResizeObserver((es) => es.forEach((e) => {
    if (!e.contentRect.width) return;
    const set = waiting.get(e.target); waiting.delete(e.target); shown.unobserve(e.target);
    if (set) set.forEach(queue);
  })) : null;
  const sync = (t) => {
    t.classList.add('tbz-src');
    const box = t.parentElement;
    if (shown && box && !box.getClientRects().length) {
      if (!waiting.has(box)) { waiting.set(box, new Set()); shown.observe(box); }
      waiting.get(box).add(t); return;
    }
    const m = read(t), st = t._tbzState;
    if (st && st.holder.isConnected && st.sig === sig(m)) {
      if (st.ready) st.tab.replaceData(m.rows); else st.next = m.rows;
      return;
    }
    build(t, m);
  };

  // Redraw a grid whenever its table changes; pick up tables that drawings create later.
  const pending = new Set(); let raf = 0;
  const flush = () => {
    raf = 0; const list = Array.from(pending); pending.clear();
    list.forEach((t) => {
      if (!t.isConnected) return;
      try { sync(t); } catch (e) { console.error('Table grid failed; showing the plain table', e); t.classList.remove('tbz-src'); }
    });
    obs.takeRecords(); // ignore the moves made above
  };
  const queue = (t) => { pending.add(t); if (!raf) raf = setTimeout(flush, 0); };
  const obs = new MutationObserver((muts) => {
    muts.forEach((mu) => {
      const n = mu.target.nodeType === 1 ? mu.target : mu.target.parentElement;
      const t = n && n.closest('table'); if (t && t.matches(SEL)) queue(t);
      mu.addedNodes.forEach((a) => { if (a.nodeType !== 1) return; if (a.matches(SEL)) queue(a); a.querySelectorAll(SEL).forEach(queue); });
    });
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  document.querySelectorAll(SEL).forEach(queue);
})();
