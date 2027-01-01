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
    if (path === '/cmd/start') path = '/cmd/tutorial';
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
  const params = new URLSearchParams(location.search);
  const oldPage = params.get('page');
  const legacyId = params.get('id');
  if (oldPage !== null) {
    const target = route(oldPage);
    if (target) {
      const suffix = location.hash || (legacyId ? '#' + encodeURIComponent(legacyId) : '');
      location.replace(target + suffix);
      return;
    }
  }
  if (canonical === '/404.html' && route(location.pathname) === '/cmd/') {
    location.replace('/#commands');
    return;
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

      const source = img.getAttribute('src');
      if (!source.endsWith('.gif')) return;
      const still = source.replace('/img/', '/img/result/').replace(/\.gif$/, '.webp');
      const toolbar = document.createElement('span');
      toolbar.className = 'demo-tools';
      const info = document.createElement('span');
      info.textContent = '테스트 봇 응답을 재현한 예시';
      const toggle = document.createElement('button');
      toggle.type = 'button';
      const zoom = document.createElement('a');
      zoom.href = source;
      zoom.target = '_blank';
      zoom.rel = 'noopener';
      zoom.textContent = '크게 보기 ↗';
      zoom.setAttribute('aria-label', link.getAttribute('aria-label'));
      toolbar.append(info, toggle, zoom);
      link.after(toolbar);
      let motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      const showScene = () => {
        const url = motion ? source : still;
        if (img.getAttribute('src') !== url) img.src = url;
        link.href = zoom.href = url;
        toggle.textContent = motion ? '결과만 보기' : '처음부터 재생';
      };
      toggle.addEventListener('click', () => { motion = !motion; showScene(); });
      img.addEventListener('error', () => {
        if (!motion) { motion = true; showScene(); toggle.hidden = true; }
      });
      showScene();
    });
    $$('table', prose).forEach(table => {
      const wrapper = document.createElement('div');
      wrapper.className = 'table-scroll';
      wrapper.tabIndex = 0;
      wrapper.setAttribute('role', 'region');
      wrapper.setAttribute('aria-label', '가로로 스크롤할 수 있는 표');
      table.before(wrapper);
      wrapper.append(table);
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
      const title = document.createElement('h2');
      title.textContent = '명령어 사용 예시';
      box.append(title);
      lines.forEach(line => {
        const row = document.createElement('div');
        row.className = 'example-row';
        const code = document.createElement('code');
        code.textContent = line;
        row.append(code);
        if (line.startsWith('-')) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'copy-button';
          button.textContent = '복사';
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
    const slug = text => text.normalize('NFC').toLowerCase().replace(/&?quot;?|&?amp;/g,'')
      .replace(/[^가-힣a-z0-9\s_-]/g,'').trim().replace(/[\s_-]+/g,'-');
    const locateSection = () => {
      let id = location.hash.slice(1);
      try { id = decodeURIComponent(id); } catch { return; }
      id = id || new URLSearchParams(location.search).get('id');
      if (!id) return;
      const key = slug(id);
      const section = document.getElementById(id) || (key && headings.find(h =>
        slug(h.id) === key || slug(h.textContent) === key));
      if (!section) return;
      const url = new URL(location.href);
      url.searchParams.delete('id');
      url.hash = section.id;
      if (url.href !== location.href) history.replaceState(null, '', url.href);
      section.scrollIntoView({block:'start'});
    };
    if (legacyId || location.hash) requestAnimationFrame(locateSection);
    window.addEventListener('hashchange', locateSection);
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
        const item = nav[index + delta];
        if (!item) continue;
        const a = document.createElement('a');
        a.href = item.getAttribute('href');
        if (delta === 1) a.className = 'next';
        const span = document.createElement('span');
        span.textContent = label;
        const b = document.createElement('b');
        b.textContent = item.textContent;
        a.append(span, b);
        pageNav.append(a);
      }
      pageNav.hidden = !pageNav.children.length;
    }
  }

  const dialog = $('#search-dialog');
  const field = $('#search-input');
  const results = $('#search-results');
  const summary = $('#search-summary');
  const indexDocument = ({ title, url, category, body = '' }) => ({
    title,
    url,
    category,
    body,
    titleKey: title.toLowerCase(),
    bodyKey: body.toLowerCase()
  });

  let docs = nav.map(a => indexDocument({
    title: a.textContent,
    url: a.getAttribute('href'),
    category: a.closest('.nav-group').getAttribute('aria-label') || ''
  }));
  let loaded = false;
  let loading = false;
  let selection = -1;

  const renderSearch = () => {
    const q = field.value.trim().normalize('NFC').toLowerCase().replace(/^[-/](?=\S)/, '');
    const matches = [];
    for (const doc of docs) {
      const rank = !q ? 1 : doc.titleKey === q ? 5 : doc.titleKey.includes(q) ? 3 : 1;
      const index = q ? doc.bodyKey.indexOf(q) : -1;
      if (!q || rank > 1 || index >= 0) matches.push({ doc, rank, index });
    }
    matches.sort((a, b) => b.rank - a.rank);
    const fragment = document.createDocumentFragment();
    selection = -1;
    summary.textContent = loading ? '문서를 불러오는 중…' :
      matches.length ? matches.length + '개 문서' : '검색 결과가 없습니다.';

    for (const { doc, index } of matches.slice(0, 40)) {
      const a = document.createElement('a');
      a.className = 'search-result';
      a.href = doc.url;
      const title = document.createElement('strong');
      title.textContent = doc.title;
      const small = document.createElement('small');
      small.textContent = doc.category || '가이드북';
      a.append(title, small);
      if (q && doc.body) {
        const p = document.createElement('p');
        const start = Math.max(0, index - 25);
        p.textContent = (start ? '…' : '') + doc.body.slice(start, start + 100);
        a.append(p);
      }
      fragment.append(a);
    }
    results.replaceChildren(fragment);
  };

  const loadSearch = async () => {
    if (loaded || loading) return renderSearch();
    loading = true;
    renderSearch();
    try {
      const response = await fetch('/search.json', { cache: 'no-cache' });
      if (!response.ok) return;
      const data = await response.json();
      if (!Array.isArray(data)) return;
      const pages = data.filter(d =>
        typeof d?.title === 'string' && typeof d.body === 'string' && known.has(d.url)
      );
      if (!pages.length) return;
      docs = [
        indexDocument({ title: '홈', url: '/', category: '시작하기' }),
        ...pages.map(indexDocument)
      ];
      loaded = true;
    } catch {
      loaded = false;
    } finally {
      loading = false;
      renderSearch();
    }
  };

  const openSearch = () => {
    if (open) setMenu(false, false);
    if (!dialog.open) dialog.showModal();
    field.focus();
    field.select();
    loadSearch();
  };
  $('#search-open').addEventListener('click', openSearch);
  $('#search-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  field.addEventListener('input', renderSearch);
  field.addEventListener('keydown', e => {
    const items = $$('.search-result', results);
    if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      selection = (selection + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((a,i) => a.classList.toggle('selected', i === selection));
      items[selection].scrollIntoView({block:'nearest'});
    } else if (e.key === 'Enter') {
      e.preventDefault();
      items[Math.max(0,selection)].click();
    }
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
  });
})();
