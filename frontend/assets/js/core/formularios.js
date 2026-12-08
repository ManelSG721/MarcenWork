/* Preserva o comportamento preventDefault dos formulários que o Stitch deixou com handler HTML. */
(() => {
  'use strict';
  document.querySelectorAll('form[data-mw-prevent-submit="true"]').forEach(form => {
    form.addEventListener('submit', (event) => event.preventDefault());
  });
})();
