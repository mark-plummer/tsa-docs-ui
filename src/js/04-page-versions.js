;(function () {
  'use strict'

  var selectors = document.querySelectorAll('.page-versions')
  if (!selectors.length) return

  selectors.forEach(function (selector) {
    var toggle = selector.querySelector('.version-menu-toggle')
    if (!toggle) return

    toggle.addEventListener('click', function (e) {
      // only one version menu (desktop or mobile copy) open at a time
      selectors.forEach(function (other) {
        if (other !== selector) other.classList.remove('is-active')
      })
      selector.classList.toggle('is-active')
      e.stopPropagation()
    })

    selector.querySelectorAll('.version-menu a').forEach(function (link) {
      link.addEventListener('click', function () {
        selector.classList.remove('is-active')
      })
    })
  })

  document.addEventListener('click', function (e) {
    selectors.forEach(function (selector) {
      if (!selector.contains(e.target)) selector.classList.remove('is-active')
    })
  }, true)
})()
