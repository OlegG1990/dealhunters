/* סופר מעברים לחנות מדפי הדילים. פעם אחת ביום לכל דפדפן, בלי עוגיות ובלי פרטים על הגולש. הלינק עצמו לא משתנה. */
(function () {
  var slug = (location.pathname.match(/^\/([a-z0-9-]+)\/?$/) || [])[1], go = document.getElementById('go');
  if (!slug || !go) return;
  function hit() {
    try {
      var k = 'dh-hit-' + slug, d = new Date().toDateString();
      try { if (localStorage.getItem(k) === d) return; localStorage.setItem(k, d); } catch (e) {}
      if (!navigator.sendBeacon || !navigator.sendBeacon('/hit/' + slug)) fetch('/hit/' + slug, { method: 'POST', keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  go.addEventListener('click', hit, true);
  // דף של עלי אקספרס בלי קופון עובר לבד, אז סופרים כשהוא נפתח
  if ([].some.call(document.scripts, function (s) { return !s.src && /^\s*setTimeout\(function\(\)\{location\.replace/.test(s.text); })) hit();
})();
