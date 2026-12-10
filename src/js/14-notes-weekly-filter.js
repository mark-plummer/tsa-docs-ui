;(function () {
  'use strict'

  var FILTER_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" class="notes-weekly-filter-icon" aria-hidden="true">' +
    '<path d="M2 5h20"/><path d="M6 12h12"/><path d="M9 19h6"/></svg>'

  var CHEVRON_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" class="notes-weekly-filter-chevron" aria-hidden="true">' +
    '<polyline points="6 9 12 15 18 9"/></svg>'

  var CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" class="notes-weekly-filter-check" aria-hidden="true">' +
    '<polyline points="20 6 9 17 4 12"/></svg>'

  var SORT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" class="notes-weekly-filter-icon" aria-hidden="true">' +
    '<path d="M7 4v16"/><path d="M3 16l4 4 4-4"/><path d="M17 20V4"/><path d="M13 8l4-4 4 4"/></svg>'

  function slugify (text) {
    return text.trim().toLowerCase().replace(/\s+/g, '-')
  }

  document.querySelectorAll('body.dated-updates .doc').forEach(function (doc) {
    var firstSect1 = doc.querySelector(':scope > .sect1')
    if (!firstSect1) return

    var categories = []
    var seen = {}
    doc.querySelectorAll(':scope > .sect1 .sect2 > h3').forEach(function (h3) {
      var label = h3.textContent.trim()
      var key = slugify(label)
      if (seen[key]) return
      seen[key] = true
      categories.push({ key: key, label: label })
    })
    if (!categories.length) return

    categories.sort(function (a, b) { return a.label.localeCompare(b.label) })

    var selected = {}
    var closeSortMenu = function () {}

    var wrapper = document.createElement('div')
    wrapper.className = 'notes-weekly-filter'

    var button = document.createElement('button')
    button.type = 'button'
    button.className = 'notes-weekly-filter-button'
    button.setAttribute('aria-haspopup', 'true')
    button.setAttribute('aria-expanded', 'false')
    button.innerHTML = FILTER_ICON + '<span>Feature category</span>' + CHEVRON_ICON
    wrapper.appendChild(button)

    var menu = document.createElement('div')
    menu.className = 'notes-weekly-filter-menu'
    menu.setAttribute('role', 'menu')
    wrapper.appendChild(menu)

    var items = categories.map(function (category) {
      var item = document.createElement('button')
      item.type = 'button'
      item.className = 'notes-weekly-filter-item'
      item.setAttribute('role', 'menuitemcheckbox')
      item.setAttribute('aria-checked', 'false')
      item.dataset.key = category.key
      item.innerHTML = '<span>' + category.label + '</span>' + CHECK_ICON
      menu.appendChild(item)
      return item
    })

    firstSect1.parentNode.insertBefore(wrapper, firstSect1)

    // Combined release timeline: a sort control beside the filter, newest first by default. Re-sorting reverses the
    // order of the dated sections (monthly entries then lead their month, which is the order they shipped in).
    if (document.body.classList.contains('release-timeline')) {
      var sortGroup = document.createElement('div')
      sortGroup.className = 'release-sort'

      var sortButton = document.createElement('button')
      sortButton.type = 'button'
      sortButton.className = 'notes-weekly-filter-button'
      sortButton.setAttribute('aria-haspopup', 'true')
      sortButton.setAttribute('aria-expanded', 'false')
      sortButton.innerHTML = SORT_ICON + '<span class="release-sort-label">Newest first</span>' + CHEVRON_ICON
      sortGroup.appendChild(sortButton)

      var sortMenu = document.createElement('div')
      sortMenu.className = 'notes-weekly-filter-menu'
      sortMenu.setAttribute('role', 'menu')
      sortGroup.appendChild(sortMenu)

      var sortOptions = [{ key: 'newest', label: 'Newest first' }, { key: 'oldest', label: 'Oldest first' }]
      var sortItems = sortOptions.map(function (option) {
        var item = document.createElement('button')
        item.type = 'button'
        item.className = 'notes-weekly-filter-item'
        item.setAttribute('role', 'menuitemradio')
        item.setAttribute('aria-checked', option.key === 'newest' ? 'true' : 'false')
        item.dataset.key = option.key
        item.innerHTML = '<span>' + option.label + '</span>' + CHECK_ICON
        sortMenu.appendChild(item)
        return item
      })
      wrapper.insertBefore(sortGroup, menu.nextSibling)

      var sortOrder = 'newest'
      var sortLabel = sortButton.querySelector('.release-sort-label')

      var setSortOpen = function (open) {
        sortMenu.classList.toggle('is-open', open)
        sortButton.setAttribute('aria-expanded', open ? 'true' : 'false')
      }
      closeSortMenu = function () { setSortOpen(false) }

      var applySort = function (order) {
        if (order === sortOrder) return
        sortOrder = order
        var sections = Array.prototype.slice.call(wrapper.parentNode.querySelectorAll(':scope > .sect1'))
        var parent = wrapper.parentNode
        var after = sections[sections.length - 1].nextSibling
        sections.reverse().forEach(function (sect) { parent.insertBefore(sect, after) })
        document.body.classList.toggle('release-sort-oldest', order === 'oldest')
        sortLabel.textContent = order === 'oldest' ? 'Oldest first' : 'Newest first'
        sortItems.forEach(function (item) {
          item.setAttribute('aria-checked', item.dataset.key === order ? 'true' : 'false')
        })
        // the old #anchor no longer describes where the reader is, so drop it and start from the top
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search)
        }
        window.scrollTo(0, 0)
        document.dispatchEvent(new window.CustomEvent('release-timeline-sorted', { detail: { order: order } }))
      }

      sortButton.addEventListener('click', function (event) {
        event.stopPropagation()
        setOpen(false)
        setSortOpen(!sortMenu.classList.contains('is-open'))
      })
      sortItems.forEach(function (item) {
        item.addEventListener('click', function (event) {
          event.stopPropagation()
          applySort(item.dataset.key)
          setSortOpen(false)
        })
      })
      document.addEventListener('click', function (event) {
        if (!sortGroup.contains(event.target)) setSortOpen(false)
      })
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') setSortOpen(false)
      })
    }

    function applyFilter () {
      var activeKeys = Object.keys(selected).filter(function (key) { return selected[key] })
      var hasFilter = activeKeys.length > 0

      doc.querySelectorAll(':scope > .sect1').forEach(function (sect1) {
        // monthly summaries (combined release timeline) have no feature categories: show them only when unfiltered
        if (sect1.classList.contains('release-monthly')) {
          sect1.style.display = hasFilter ? 'none' : ''
          return
        }
        var sectionbody = sect1.querySelector(':scope > .sectionbody')
        if (!sectionbody) return
        var anyVisible = false
        var firstVisibleChild = null

        Array.prototype.forEach.call(sectionbody.children, function (child) {
          var visible
          if (child.classList.contains('sect2')) {
            var h3 = child.querySelector(':scope > h3')
            var key = h3 ? slugify(h3.textContent) : null
            visible = !hasFilter || (key !== null && activeKeys.indexOf(key) !== -1)
          } else if (child.matches('table.tableblock')) {
            visible = !hasFilter
          } else {
            return
          }
          child.style.display = visible ? '' : 'none'
          if (visible) {
            anyVisible = true
            if (!firstVisibleChild) firstVisibleChild = child
          }
        })

        sect1.style.display = anyVisible ? '' : 'none'

        // reset every heading's alignment, then measure and set the exact pixel
        // margin needed to line up whichever one is first VISIBLE with the date,
        // rather than relying on a fixed margin value matching by coincidence
        sectionbody.querySelectorAll(':scope > .sect2 > h3').forEach(function (h3) {
          h3.classList.remove('notes-weekly-aligned-heading')
          h3.style.marginTop = ''
        })
        if (anyVisible && firstVisibleChild && firstVisibleChild.classList.contains('sect2')) {
          var h2 = sect1.querySelector(':scope > h2')
          var alignedH3 = firstVisibleChild.querySelector(':scope > h3')
          if (h2 && alignedH3) {
            alignedH3.classList.add('notes-weekly-aligned-heading')
            var currentMargin = parseFloat(window.getComputedStyle(alignedH3).marginTop) || 0
            var gap = h2.getBoundingClientRect().top - alignedH3.getBoundingClientRect().top
            alignedH3.style.marginTop = (currentMargin + gap) + 'px'
            // a second corrective pass accounts for margin-collapsing not always
            // shifting position 1:1 with the margin change (seen with negative values)
            var residual = h2.getBoundingClientRect().top - alignedH3.getBoundingClientRect().top
            if (residual !== 0) {
              alignedH3.style.marginTop = (parseFloat(alignedH3.style.marginTop) + residual) + 'px'
            }
          }
        }
      })
    }

    applyFilter()

    function setOpen (open) {
      menu.classList.toggle('is-open', open)
      button.setAttribute('aria-expanded', open ? 'true' : 'false')
    }

    button.addEventListener('click', function (event) {
      event.stopPropagation()
      closeSortMenu()
      setOpen(!menu.classList.contains('is-open'))
    })

    items.forEach(function (item) {
      item.addEventListener('click', function (event) {
        event.stopPropagation()
        var key = item.dataset.key
        selected[key] = !selected[key]
        item.setAttribute('aria-checked', selected[key] ? 'true' : 'false')
        applyFilter()
      })
    })

    document.addEventListener('click', function (event) {
      if (!wrapper.contains(event.target)) setOpen(false)
    })

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') setOpen(false)
    })
  })
})()
