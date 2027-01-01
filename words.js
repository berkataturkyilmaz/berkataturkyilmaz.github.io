// Words that the scripts write: say('Close') gives them in the language of the page. lang-it.js, lang-fr.js and lang-tr.js hold the
// translations (made by site-diller/build.py); the English page has none and every word stays as it is written.
(() => {
  const words = window.WORDS || {}, lang = document.documentElement.lang, comma = lang !== 'en';
  window.say = (s, put) => {
    let t = words[s];
    if (t === undefined) { t = String(s); if (comma && /^[+−±]?\d+\.\d+( m)?$/.test(t)) t = t.replace('.', ','); } // 5.60 m is written 5,60 m
    return put ? t.replace(/\{(\w+)\}/g, (_, k) => put[k]) : t;
  };
  window.low = s => s.charAt(0).toLocaleLowerCase(lang) + s.slice(1);
})();
