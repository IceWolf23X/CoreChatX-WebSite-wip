/** Forward legacy Pages directories to a fixed local R3 route without retaining a history loop. */
(function () {
  'use strict';
  const link = document.getElementById('destination');
  const target = new URL(link.href);
  const fragment = location.hash.slice(1);
  if (target.hash === '#/releases') {
    // Preserve only release routes, including percent-encoded slashes in GitHub tags.
    if (/^\/releases\/[a-zA-Z0-9][a-zA-Z0-9._+/-]*(?:%(?:2[fFbB])[a-zA-Z0-9._+/-]*)*$/.test(fragment)) {
      target.hash = fragment;
    }
  } else if (target.hash.startsWith('#/docs/') && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fragment)) {
    target.hash += '~' + fragment;
  }
  location.replace(target.href);
})();
