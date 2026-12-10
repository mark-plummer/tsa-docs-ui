;(function () {
  'use strict'

  var sidebar = document.querySelector('aside.release-nav')
  if (!sidebar) return
  var list = sidebar.querySelector('ul')
  if (sidebar.dataset.mode === 'anchors') return renderAnchors()

  var sourceUrl = new URL(sidebar.dataset.source, window.location.href)
  var cacheKey = 'release-nav:' + sourceUrl.pathname

  function samePage (a, b) {
    return a.replace(/\/index\.html$|\.html$|\/$/, '') === b.replace(/\/index\.html$|\.html$|\/$/, '')
  }

  // Each summary section is a release: its heading is the label, its "Read the full release notes" link the target.
  function extract (root) {
    var items = []
    root.querySelectorAll('article.doc .sect1').forEach(function (sect) {
      var heading = sect.querySelector('h2')
      if (!heading) return
      var link = Array.prototype.filter.call(sect.querySelectorAll('a[href]'), function (a) {
        return /^read the full/i.test(a.textContent.trim())
      })[0]
      if (!link) return
      items.push({ label: heading.textContent.trim(), href: new URL(link.getAttribute('href'), sourceUrl).pathname })
    })
    return items
  }

  function link (item) {
    var li = document.createElement('li')
    var a = document.createElement('a')
    a.href = item.href
    a.textContent = item.label
    if (samePage(item.href, window.location.pathname)) {
      a.className = 'is-active'
      a.setAttribute('aria-current', 'page')
    }
    li.appendChild(a)
    return li
  }

  // Group releases by the year in their label; the newest year and the year of the current page start open.
  function render (items) {
    if (!items.length) return sidebar.parentNode.removeChild(sidebar)
    list.appendChild(link({ label: 'Summary', href: sourceUrl.pathname }))
    var groups = []
    var byYear = {}
    items.forEach(function (item) {
      var match = item.label.match(/\b(\d{4})\b/)
      var year = match ? match[1] : 'Other'
      if (!byYear[year]) groups.push((byYear[year] = { year: year, items: [] }))
      byYear[year].items.push(item)
    })
    groups.forEach(function (group, idx) {
      var li = document.createElement('li')
      var details = document.createElement('details')
      var summary = document.createElement('summary')
      var inner = document.createElement('ul')
      summary.textContent = group.year
      group.items.forEach(function (item) { inner.appendChild(link(item)) })
      details.open = idx === 0 || !!inner.querySelector('.is-active')
      details.appendChild(summary)
      details.appendChild(inner)
      li.appendChild(details)
      list.appendChild(li)
    })
    var active = list.querySelector('.is-active')
    if (active) list.scrollTop = Math.max(0, active.offsetTop - list.clientHeight / 2)
  }

  if (samePage(sourceUrl.pathname, window.location.pathname)) return render(extract(document))

  var cached
  try { cached = JSON.parse(window.sessionStorage.getItem(cacheKey)) } catch (e) { cached = null }
  if (cached) render(cached)

  window.fetch(sourceUrl.href)
    .then(function (res) { return res.ok ? res.text() : Promise.reject(new Error(res.status)) })
    .then(function (html) {
      var items = extract(new window.DOMParser().parseFromString(html, 'text/html'))
      try { window.sessionStorage.setItem(cacheKey, JSON.stringify(items)) } catch (e) {}
      if (JSON.stringify(items) === JSON.stringify(cached)) return
      list.textContent = ''
      render(items)
    })
    .catch(function () { if (!cached) sidebar.parentNode.removeChild(sidebar) })
  // Single-page timeline: every dated section on this page is an entry, linked by its anchor and highlighted as
  // the reader scrolls. Sections with the `release-monthly` role are tagged so monthly releases stand out.
  // The list is rebuilt from the current section order whenever the page is re-sorted.
  function renderAnchors () {
    function timelineSections () {
      return Array.prototype.filter.call(document.querySelectorAll('article.doc .sect1'), function (sect) {
        return sect.querySelector('h2[id]')
      })
    }
    if (!timelineSections().length) return sidebar.parentNode.removeChild(sidebar)

    // the date-column badge and the nav tag show the release version, read from the "full release notes" link
    // (26-11-0-cl.html)
    function versionOf (sect) {
      var fullLinks = sect.querySelectorAll('.sectionbody a[href]')
      var full = fullLinks[fullLinks.length - 1]
      var ver = full && full.getAttribute('href').match(/(\d+)[-.](\d+)[-.](\d+)[-.]([a-z]{2})\b/)
      return ver ? ver.slice(1).join('.') : null
    }

    var links = []
    var current

    function build () {
      list.textContent = ''
      links = []
      current = null
      var groups = []
      var byYear = {}
      timelineSections().forEach(function (sect) {
        var label = sect.querySelector('h2').textContent.trim()
        var match = label.match(/\b(\d{4})\b/)
        var year = match ? match[1] : 'Other'
        if (!byYear[year]) groups.push((byYear[year] = { year: year, items: [] }))
        var li = document.createElement('li')
        var a = document.createElement('a')
        a.href = '#' + sect.querySelector('h2').id
        a.textContent = label
        if (sect.classList.contains('release-monthly')) {
          a.className = 'is-monthly'
          var version = versionOf(sect)
          if (version) {
            sect.querySelector('h2').setAttribute('data-version', version)
            var tag = document.createElement('span')
            tag.className = 'release-nav-version'
            tag.textContent = version
            a.appendChild(tag)
          }
        }
        li.appendChild(a)
        byYear[year].items.push(li)
        links.push({ section: sect, link: a, details: null })
      })
      groups.forEach(function (group) {
        var li = document.createElement('li')
        var details = document.createElement('details')
        var summary = document.createElement('summary')
        var inner = document.createElement('ul')
        summary.textContent = group.year
        group.items.forEach(function (item) { inner.appendChild(item) })
        details.appendChild(summary)
        details.appendChild(inner)
        li.appendChild(details)
        list.appendChild(li)
        links.forEach(function (entry) { if (inner.contains(entry.link)) entry.details = details })
      })
      links.forEach(function (entry) {
        entry.link.addEventListener('click', function (e) {
          e.preventDefault()
          window.history.replaceState(null, '', '#' + entry.section.querySelector('h2').id)
          goTo(entry.section)
        })
      })
      // the first year in the list starts open even when the page loads scrolled elsewhere
      var firstGroup = list.querySelector('details')
      if (firstGroup) firstGroup.open = true
      list.scrollTop = 0
      update()
    }

    // --body-top is a calc() expression, so let the browser resolve it to pixels
    function headerOffset () {
      var probe = document.createElement('div')
      probe.style.cssText = 'position:absolute;visibility:hidden;height:var(--body-top)'
      document.body.appendChild(probe)
      var px = probe.offsetHeight
      document.body.removeChild(probe)
      return px
    }

    // The sticky date headings make the browser's own anchor jump land unpredictably inside long entries,
    // so scroll to the top of the entry ourselves.
    function goTo (sect) {
      var top = sect.getBoundingClientRect().top + window.pageYOffset - headerOffset() - 24
      window.scrollTo(0, Math.max(0, top))
    }

    function update () {
      if (!links.length) return
      var line = headerOffset() + 140
      var active = links[0]
      links.forEach(function (entry) { if (entry.section.getBoundingClientRect().top <= line) active = entry })
      var atBottom = window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 2
      if (atBottom) active = links[links.length - 1]
      if (active === current) return
      if (current) {
        current.link.classList.remove('is-active')
        current.link.removeAttribute('aria-current')
      }
      current = active
      active.link.classList.add('is-active')
      active.link.setAttribute('aria-current', 'location')
      if (!active.details.open) active.details.open = true
      var top = active.link.offsetTop
      if (top < list.scrollTop || top > list.scrollTop + list.clientHeight - 40) {
        list.scrollTop = Math.max(0, top - list.clientHeight / 2)
      }
    }

    build()
    var initial = window.location.hash && document.getElementById(window.location.hash.slice(1))
    var initialSect = initial && initial.closest('.sect1.release-monthly, .sect1.release-weekly')
    if (initialSect) window.requestAnimationFrame(function () { goTo(initialSect) })

    var ticking = false
    window.addEventListener('scroll', function () {
      if (ticking) return
      ticking = true
      window.requestAnimationFrame(function () { ticking = false; update() })
    }, { passive: true })
    window.addEventListener('hashchange', update)
    window.addEventListener('resize', update)
    // the sort control (14-notes-weekly-filter.js) reorders the sections, then asks for the list to follow
    document.addEventListener('release-timeline-sorted', build)
  }
})()
