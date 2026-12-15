// Top-page views only, sent to PostHog's capture API. No cookies, recording, DOM, input, query string or hash.
// Configured by this script tag's data-token / data-host / data-site (sent as `site`); data-ids lists path segments whose next segment
// is an ID (e.g. "lists,edit": /edit/abc -> /edit/:id). Do Not Track and Global Privacy Control turn it off.
// Since 2026-12-14 a page view is sent only for the top page: "/" and the paths in data-top (e.g. an old URL's prefix
// "/henai-cinema"). data-clicks (a CSS selector, optional) sends `link clicked` with the link's path when a same-site
// link matching it is clicked, on any page. The page may also send its own event with
// `(window.swaptvEvents = window.swaptvEvents || []).push({ event: 'result reached', props: { game: 'court' } })`, also before
// this script has loaded: the name is lower-case words, each prop value a short slug, so no free text (inputs, titles) can be
// sent. Since 2026-12-15.
// This file is the same in every swaptv site that uses it.
(function () {
  var HOSTS = ['https://us.i.posthog.com', 'https://eu.i.posthog.com'];
  var KEY = 'swaptv_pageview_v1';
  function start(config, env) {
    if (!config || !/^phc_[A-Za-z0-9]+$/.test(config.token || '') || HOSTS.indexOf(config.host) < 0) return null;
    var nav = env.navigator || {};
    if (nav.globalPrivacyControl || nav.doNotTrack === '1') return null;
    var ids = (config.ids || '').split(',').filter(Boolean), last = null;
    function pathOf(pathname) {
      var parts = pathname.replace(/\/+$/, '').split('/');
      for (var i = 1; i < parts.length; i++) if (ids.indexOf(parts[i - 1]) >= 0 && parts[i]) parts[i] = ':id';
      return parts.join('/') || '/';
    }
    var top = ['/'].concat((config.top || '').split(',').filter(Boolean).map(pathOf));
    function uuid() { return env.crypto.randomUUID(); }
    function visit() {
      var s = null;
      try { s = JSON.parse(env.localStorage.getItem(KEY)); } catch (e) { /* storage blocked */ }
      if (!s || typeof s.visitor !== 'string') s = { visitor: uuid() };
      var now = Date.now();
      if (!s.session || !(now - s.at <= 30 * 60 * 1000)) s.session = uuid();
      s.at = now;
      try { env.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* this event only */ }
      return s;
    }
    function referrerHost() {
      try {
        var u = new URL(env.document.referrer);
        if (u.origin === env.location.origin) return 'internal';
        return /(^|\.)swaptv\.tokyo$/.test(u.hostname) ? 'swaptv.tokyo' : ['t.co', 'x.com', 'twitter.com', 'www.google.com', 'www.google.co.jp', 'www.bing.com', 'search.yahoo.co.jp'].indexOf(u.hostname) >= 0 ? u.hostname : 'other';
      } catch (e) { return 'direct'; }
    }
    function send(event, path, extra) {
      var s = visit(), ua = nav.userAgent || '';
      var props = {
        distinct_id: s.visitor, $session_id: s.session, $process_person_profile: false, $geoip_disable: false,
        $current_url: env.location.origin + path, $host: env.location.host, $pathname: path,
        device: /Mobi|Android|iPhone|iPad/.test(ua) ? 'mobile' : 'desktop',
        browser: /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Other',
        site: config.site || 'unknown', $lib: 'swaptv-pageview', $lib_version: '4'
      };
      for (var k in extra) props[k] = extra[k];
      var body = JSON.stringify({ api_key: config.token, event: event, uuid: uuid(), timestamp: new Date().toISOString(), properties: props });
      Promise.resolve(env.fetch(config.host + '/i/v0/e/', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true, body: body })).catch(function () {});
    }
    function page() {
      try {
        var path = pathOf(env.location.pathname);
        if (path === last) return;
        var first = last === null;
        last = path;
        if (top.indexOf(path) < 0) return;
        send('$pageview', path, { referrer_host: first ? referrerHost() : 'internal' });
      } catch (e) { /* analytics must never break the page */ }
    }
    function click(e) {
      try {
        if (!config.clicks) return;
        var a = e.target && e.target.closest && e.target.closest('a[href]');
        if (!a || !a.matches(config.clicks)) return;
        var to = new URL(a.getAttribute('href'), env.location.origin + env.location.pathname);
        if (to.origin !== env.location.origin) return;
        var from = pathOf(env.location.pathname);
        send('link clicked', from, { from_path: from, to_path: pathOf(to.pathname) });
      } catch (e2) { /* analytics must never break the page */ }
    }
    function custom(d) {
      try {
        var extra = {};
        if (!d || typeof d.event !== 'string' || !/^[a-z][a-z0-9 ]{0,39}$/.test(d.event)) return;
        for (var k in d.props || {}) {
          if (!/^[a-z][a-z0-9_]{0,31}$/.test(k) || typeof d.props[k] !== 'string' || !/^[a-z0-9_-]{1,32}$/.test(d.props[k])) return;
          extra[k] = d.props[k];
        }
        send(d.event, pathOf(env.location.pathname), extra);
      } catch (e2) { /* analytics must never break the page */ }
    }
    // In-app navigation (history API) counts as a page view too.
    var h = env.history;
    ['pushState', 'replaceState'].forEach(function (name) {
      var original = h && h[name];
      if (typeof original !== 'function') return;
      h[name] = function () { var r = original.apply(this, arguments); env.setTimeout(page, 0); return r; };
    });
    env.addEventListener('popstate', function () { env.setTimeout(page, 0); });
    if (config.clicks && env.document && typeof env.document.addEventListener === 'function') env.document.addEventListener('click', click, true);
    page();
    // Events queued by the page before this script loaded, then any later ones.
    var queued = env.swaptvEvents;
    if (queued && typeof queued.forEach === 'function') queued.forEach(custom);
    env.swaptvEvents = { push: function () { for (var i = 0; i < arguments.length; i++) custom(arguments[i]); } };
    return { page: page, pathOf: pathOf, click: click, custom: custom };
  }
  if (typeof module === 'object' && module.exports) module.exports = { start: start };
  else if (typeof document !== 'undefined' && document.currentScript) {
    var d = document.currentScript.dataset;
    try { start({ token: d.token, host: d.host, ids: d.ids, site: d.site, top: d.top, clicks: d.clicks }, window); } catch (e) { /* never break the page */ }
  }
})();
