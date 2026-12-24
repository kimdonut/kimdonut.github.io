(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const nav = $$('.nav-group a');
  const known = new Set([...nav.map(a => a.getAttribute('href')), '/cmd/', '/cmd/simplestock', '/invite', '/join']);
  const canonical = document.body.dataset.route;
  const route = raw => {
    let path = raw || '/';
    try { path = decodeURIComponent(path); } catch { return null; }
    path = '/' + path.replace(/^\/+|\/+$/g, '').replace(/^guide\//, '').replace(/\/index\.html$|\.html$|\.md$/i, '');
    if (['/index', '/README', '/readme'].includes(path)) path = '/';
    if (path === '/cmd') path = '/cmd/';
    if (path === '/notice') path = '/update_note';
    return known.has(path) ? path : null;
  };
  if (location.hash.startsWith('#/')) {
    const [path, query = ''] = location.hash.slice(1).split('?');
    const target = route(path);
    if (target) {
      const id = new URLSearchParams(query).get('id');
      location.replace(target + (id ? '#' + encodeURIComponent(id) : ''));
      return;
    }
  }
  const oldPage = new URLSearchParams(location.search).get('page');
  if (oldPage !== null) {
    const target = route(oldPage);
    if (target) { location.replace(target + location.hash); return; }
  }
  if (canonical === '/404.html') {
    const target = route(location.pathname);
    if (target) {
      const fallback = target.endsWith('/') ? target + 'index.html' : target + '.html';
      if (fallback !== location.pathname) { location.replace(fallback + location.search + location.hash); return; }
    }
  } else if (canonical && route(location.pathname) === canonical && location.pathname !== canonical) {
    history.replaceState(null, '', canonical + location.search + location.hash);
  }

  const theme = $('#theme-toggle');
  const preference = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => document.documentElement.dataset.theme === 'dark' ||
    (!document.documentElement.dataset.theme && preference.matches);
  const syncTheme = () => {
    const dark = isDark();
    theme.textContent = dark ? '☀' : '☾';
    theme.setAttribute('aria-label', dark ? '라이트 모드 전환' : '다크 모드 전환');
    theme.title = theme.getAttribute('aria-label');
    $('meta[name="theme-color"]').content = dark ? '#000000' : '#f8faf9';
  };
  theme.addEventListener('click', () => {
    const value = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = value;
    try { localStorage.setItem('tsuri-theme', value); } catch {}
    syncTheme();
  });
  preference.addEventListener('change', syncTheme);
  syncTheme();

  const sidebar = $('#sidebar'), menu = $('#menu-toggle'), backdrop = $('#menu-backdrop');
  const mobile = matchMedia('(max-width: 900px)');
  let open = false;
  const setMenu = (value, restore = true) => {
    open = value && mobile.matches;
    sidebar.classList.toggle('open', open);
    backdrop.hidden = !open;
    menu.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    sidebar.inert = mobile.matches && !open;
    if (open) $('#close-menu').focus();
    else if (restore && mobile.matches) menu.focus();
  };
  menu.addEventListener('click', () => setMenu(!open));
  $('#close-menu').addEventListener('click', () => setMenu(false));
  backdrop.addEventListener('click', () => setMenu(false));
  mobile.addEventListener('change', () => setMenu(false, false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && open) setMenu(false);
    if (event.key === 'Tab' && open) {
      const links = $$('button:not([hidden]), a[href]', sidebar);
      const first = links[0], last = links.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  setMenu(false, false);
  const current = $('.nav-group a.active');
  if (current && !mobile.matches) {
    const top = current.offsetTop, bottom = top + current.offsetHeight;
    if (bottom > sidebar.clientHeight) sidebar.scrollTop = Math.max(0, top - sidebar.clientHeight / 2);
  }

  const prose = $('.article .prose');
  let toastTimer;
  const toast = message => {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('visible'), 1900);
  };
  if (prose) {
    $$('img', prose).forEach(img => {
      if (!/\/file\/img\/[^/]+\.(?:gif|webp)$/i.test(img.getAttribute('src') || '')) return;
      img.classList.add('command-demo');
      img.loading = 'lazy';
      img.decoding = 'async';
      if (img.closest('a')) return;
      const link = document.createElement('a');
      link.href = img.getAttribute('src');
      link.className = 'demo-link';
      link.target = '_blank';
      link.rel = 'noopener';
      link.setAttribute('aria-label', (img.alt || '명령어 영상') + ' 크게 보기 (새 탭)');
      link.title = '클릭하여 원본 크기로 보기';
      img.before(link);
      link.append(img);
    });
    $$('table', prose).forEach(table => {
      const wrapper = document.createElement('div');
      wrapper.className = 'table-scroll';
      wrapper.tabIndex = 0;
      wrapper.setAttribute('role', 'region');
      wrapper.setAttribute('aria-label', '가로로 스크롤할 수 있는 표');
      table.before(wrapper); wrapper.append(table);
    });
    $$('blockquote', prose).forEach(quote => {
      const first = $('p > strong', quote);
      if (first && /^(주의|참고)$/.test(first.textContent.trim())) {
        quote.classList.add('callout');
        if (first.textContent.trim() === '주의') quote.classList.add('warning');
        return;
      }
      if (!canonical.startsWith('/cmd/') || quote.children.length !== 1 || quote.firstElementChild?.tagName !== 'P') return;
      const lines = quote.innerText.split('\n').map(line => line.trim()).filter(Boolean);
      if (!lines.length || !lines[0].startsWith('-') || !lines.every(line => line.startsWith('-') || line === '.')) return;
      const box = document.createElement('section');
      box.className = 'examples';
      box.setAttribute('aria-label', '명령어 사용 예시');
      const title = document.createElement('h2'); title.textContent = '명령어 사용 예시'; box.append(title);
      lines.forEach(line => {
        const row = document.createElement('div'); row.className = 'example-row';
        const code = document.createElement('code'); code.textContent = line; row.append(code);
        if (line.startsWith('-')) {
          const button = document.createElement('button');
          button.type = 'button'; button.className = 'copy-button'; button.textContent = '복사';
          button.setAttribute('aria-label', line + ' 복사');
          button.addEventListener('click', async () => {
            try { await navigator.clipboard.writeText(line); toast('명령어를 복사했어요.'); }
            catch { toast('복사에 실패했습니다. 명령어를 직접 선택해 주세요.'); }
          });
          row.append(button);
        }
        box.append(row);
      });
      quote.replaceWith(box);
    });
    const headings = $$('h2[id], h3[id]', prose);
    if (headings.length) {
      for (const container of [$('.toc'), $('.mobile-toc')]) {
        container.hidden = false;
        const list = $('nav', container);
        headings.forEach(heading => {
          const a = document.createElement('a');
          a.href = '#' + encodeURIComponent(heading.id);
          a.textContent = heading.textContent;
          if (heading.tagName === 'H3') a.className = 'level-3';
          a.addEventListener('click', () => { if (container.tagName === 'DETAILS') container.open = false; });
          list.append(a);
        });
      }
    }
    const index = nav.findIndex(a => a.getAttribute('href') === canonical);
    if (index >= 0) {
      const pageNav = $('.page-nav');
      for (const [delta, label] of [[-1, '이전 문서'], [1, '다음 문서']]) {
        const item = nav[index + delta]; if (!item) continue;
        const a = document.createElement('a'); a.href = item.getAttribute('href');
        if (delta === 1) a.className = 'next';
        const span = document.createElement('span'); span.textContent = label;
        const b = document.createElement('b'); b.textContent = item.textContent;
        a.append(span, b); pageNav.append(a);
      }
      pageNav.hidden = !pageNav.children.length;
    }
  }

  const dialog = $('#search-dialog'), field = $('#search-input'), results = $('#search-results'), summary = $('#search-summary');
  let docs = nav.map(a => ({title:a.textContent, url:a.getAttribute('href'), category:$('h2',a.closest('.nav-group'))?.textContent || '', body:''}));
  let loaded = false, loading = false, selection = -1;
  const renderSearch = () => {
    const q = field.value.trim().normalize('NFC').toLowerCase();
    const matches = docs.map(d => {
      const title = d.title.toLowerCase(), body = (d.body || '').toLowerCase();
      return { d, rank: !q ? 1 : title === q ? 5 : title.includes(q) ? 3 : body.includes(q) ? 1 : 0 };
    }).filter(v => v.rank).sort((a,b) => b.rank - a.rank).slice(0, 40);
    results.replaceChildren();
    selection = -1;
    summary.textContent = loading ? '문서를 불러오는 중…' : matches.length ? matches.length + '개 문서' : '검색 결과가 없습니다.';
    for (const {d} of matches) {
      const a = document.createElement('a'); a.className = 'search-result'; a.href = d.url;
      const title = document.createElement('strong'); title.textContent = d.title;
      const small = document.createElement('small'); small.textContent = d.category || '가이드북';
      a.append(title, small);
      if (q && d.body) {
        const p = document.createElement('p');
        const index = d.body.toLowerCase().indexOf(q), start = Math.max(0, index - 25);
        p.textContent = (start ? '…' : '') + d.body.slice(start,start+100); a.append(p);
      }
      results.append(a);
    }
  };
  const loadSearch = async () => {
    if (loaded || loading) return;
    loading = true; renderSearch();
    try {
      const response = await fetch('/search.json', {cache:'no-cache'});
      if (!response.ok) throw new Error('search');
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error('search');
      docs = [{title:'홈',url:'/',category:'시작하기',body:''}, ...data.filter(d => typeof d.title === 'string' && typeof d.url === 'string' && known.has(d.url))];
      loaded = true;
    } catch {}
    finally { loading = false; renderSearch(); }
  };
  const openSearch = () => {
    if (open) setMenu(false, false);
    if (!dialog.open) dialog.showModal();
    field.focus(); field.select(); renderSearch(); loadSearch();
  };
  $('#search-open').addEventListener('click', openSearch);
  $('#search-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  field.addEventListener('input', renderSearch);
  field.addEventListener('keydown', e => {
    const items = $$('.search-result', results);
    if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); selection = (selection + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((a,i) => a.classList.toggle('selected', i === selection));
      items[selection].scrollIntoView({block:'nearest'});
    } else if (e.key === 'Enter') {
      e.preventDefault(); items[Math.max(0,selection)].click();
    }
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
  });
})();
