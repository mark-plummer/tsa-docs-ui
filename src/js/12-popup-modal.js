;(function () {
  'use strict'

  // A closed popup stays closed for this browser (localStorage; cleared with site data, not shared with incognito).
  // The key comes from the popup's heading, so a new announcement with a new heading shows again.
  function storageKey (modal) {
    var h = modal.querySelector('h1, h2, h3, h4, h5, h6')
    var text = (h ? h.textContent : modal.textContent).replace(/\s+/g, ' ').trim().slice(0, 120)
    return 'tsDocsPopupModal:' + text
  }
  function wasDismissed (key) {
    try { return window.localStorage.getItem(key) === '1' } catch (e) { return false }
  }
  function remember (key) {
    try { window.localStorage.setItem(key, '1') } catch (e) { /* storage blocked: popup shows again next visit */ }
  }

  document.querySelectorAll('.popup-modal').forEach(function (modal) {
    var key = storageKey(modal)
    var overlay = document.createElement('div')
    overlay.className = 'popup-modal-overlay'

    var closeBtn = document.createElement('button')
    closeBtn.className = 'popup-modal-close'
    closeBtn.type = 'button'
    closeBtn.setAttribute('aria-label', 'Close')
    closeBtn.innerHTML = '&times;'

    modal.parentNode.insertBefore(overlay, modal)
    overlay.appendChild(modal)
    modal.insertBefore(closeBtn, modal.firstChild)

    function close () {
      remember(key)
      overlay.classList.remove('is-open')
      document.body.classList.remove('popup-modal-locked')
    }

    function open () {
      overlay.classList.add('is-open')
      document.body.classList.add('popup-modal-locked')
    }

    closeBtn.addEventListener('click', close)

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) close()
    })

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) close()
    })

    // double rAF ensures the initial (closed) state paints before the
    // is-open class is added, so the opening transition actually plays
    if (wasDismissed(key)) return
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(open)
    })
  })
})()
