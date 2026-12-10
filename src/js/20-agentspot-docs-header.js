;(function () {
  'use strict'

  // AgentSpot docs layouts: the header is transparent until the page scrolls (see agentspot-docs.css).
  if (!document.body.classList.contains('agentspot-docs')) return

  var scrolled = false

  function update () {
    var next = (window.pageYOffset || document.documentElement.scrollTop) > 4
    if (next === scrolled) return
    scrolled = next
    document.body.classList.toggle('is-scrolled', scrolled)
  }

  window.addEventListener('scroll', update, { passive: true })
  update()
})()
