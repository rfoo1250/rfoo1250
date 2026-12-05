(function () {
  var SWITCH_KEY = 'page-switching';
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // CSS owns the duration; retain a fallback if transitionend is interrupted.
  function afterTransition(callback) {
    var style = getComputedStyle(overlay);
    function milliseconds(value) {
      return parseFloat(value) * (value.trim().endsWith('ms') ? 1 : 1000);
    }
    var duration = milliseconds(style.transitionDuration) + milliseconds(style.transitionDelay);
    var timer;
    function finish(event) {
      if (event && (event.target !== overlay || event.propertyName !== 'transform')) return;
      overlay.removeEventListener('transitionend', finish);
      clearTimeout(timer);
      callback();
    }
    overlay.addEventListener('transitionend', finish);
    timer = setTimeout(finish, duration > 0 ? duration + 100 : 0);
  }

  var root = document.documentElement; // gets page-switching-lock (hides scrollbar) while overlay covers the page
  var overlay = document.createElement('div');
  overlay.id = 'page-transition-overlay';
  overlay.innerHTML = '<span class="page-transition-overlay__text">Switching...</span>';

  var isArriving = sessionStorage.getItem(SWITCH_KEY) === '1';
  if (isArriving) {
    sessionStorage.removeItem(SWITCH_KEY);
    overlay.classList.add('page-transition-overlay--visible', 'page-transition-overlay--no-transition');
    root.classList.add('page-switching-lock');
  }

  document.body.appendChild(overlay);
  root.classList.remove('is-switching');

  if (isArriving) {
    void overlay.offsetWidth; // force reflow so no-transition state registers before enabling it
    overlay.classList.remove('page-transition-overlay--no-transition');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        overlay.classList.add('page-transition-overlay--departing');
        afterTransition(function () {
          root.classList.remove('page-switching-lock');
        });
      });
    });
  }

  var toggles = document.querySelectorAll('.header__version-toggle');
  if (!toggles.length) return;

  toggles.forEach(function (toggle) {
    toggle.addEventListener('click', function (e) {
      e.preventDefault();
      var href = toggle.getAttribute('href');
      var dest = href.indexOf('version=pro') !== -1 ? 'index-pro.html' : 'index.html';

      if (reducedMotion.matches) {
        window.location.href = dest;
        return;
      }
      sessionStorage.setItem(SWITCH_KEY, '1');

      // Snap overlay back above the viewport with no animation, then slide it down
      overlay.classList.remove('page-transition-overlay--visible', 'page-transition-overlay--departing');
      overlay.classList.add('page-transition-overlay--no-transition');
      void overlay.offsetWidth; // force reflow so snap commits before transition re-enables
      overlay.classList.remove('page-transition-overlay--no-transition');
      overlay.classList.add('page-transition-overlay--visible');
      root.classList.add('page-switching-lock');

      var navigated = false;
      function goToPage() {
        if (navigated) return;
        navigated = true;
        window.location.href = dest;
      }
      afterTransition(goToPage);
    });
  });
}());
