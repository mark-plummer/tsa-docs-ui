/*
 * What's new popup: builds the designer's carousel + "all updates" card view out of ordinary asciidoc.
 *
 * Authoring model (snippet layout pages only): every update is a level-1 section. Roles on the section
 * control how it is presented:
 *
 *   [.key-update.tag-beta]        key-update        -> also appears in the carousel (otherwise cards only)
 *   == Command palette            tag-beta          -> "Beta" tag next to the title
 *   image::hero.png[]             tag-early-access  -> "Early Access" tag next to the title
 *
 *   Normal asciidoc: paragraphs, lists, links, admonitions...
 *
 * An image or video block that is the FIRST block of a section becomes that update's media (video gets the dark
 * backdrop and muted playback). Everything after it is the description. A paragraph with the role
 * `release-notes-link` in the preamble (before the first update) is lifted into the footer as the "Go to release
 * notes" button. The page title (h1)
 * becomes the header title. Without JS the page stays a plain, readable asciidoc document.
 */
;(function () {
  'use strict'

  const doc = document.querySelector('body.snippet article.doc')
  const lib = window.WhatsNewCarousel
  if (!doc || !lib) return

  const updates = Array.from(doc.querySelectorAll(':scope > .sect1'))
  const keyUpdates = updates.filter((section) => section.classList.contains('key-update'))
  if (!keyUpdates.length) return

  const TAGS = {
    'tag-beta': { cls: 'wn2-tag-beta', label: 'Beta' },
    'tag-early-access': { cls: 'wn2-tag-ea', label: 'Early Access' },
  }

  const el = (tag, cls, attrs, children) => {
    const node = document.createElement(tag)
    if (cls) node.className = cls
    Object.entries(attrs || {}).forEach(([name, value]) => node.setAttribute(name, value))
    ;(children || []).forEach((child) => node.append(child))
    return node
  }

  const parse = (section) => {
    const heading = section.querySelector(':scope > h2')
    const body = section.querySelector(':scope > .sectionbody')
    const blocks = body ? Array.from(body.children) : []
    const update = { title: heading ? heading.textContent.trim() : '', tag: null, media: null, body: blocks }
    update.tag = Object.keys(TAGS).find((role) => section.classList.contains(role)) || null
    const first = blocks[0]
    if (first && first.matches('.imageblock, .videoblock')) {
      const img = first.querySelector('img')
      const video = first.querySelector('video')
      if (video) update.media = { kind: 'video', src: video.getAttribute('src') }
      else if (img) update.media = { kind: 'image', src: img.getAttribute('src'), alt: img.getAttribute('alt') || '' }
      if (update.media) blocks.shift()
    }
    return update
  }

  const tagEl = (update) => (update.tag
    ? el('span', 'wn2-tag ' + TAGS[update.tag].cls, null, [TAGS[update.tag].label])
    : null)

  // Descriptions are rendered twice (carousel + cards), so the copy used in the carousel drops its ids
  const cloneBody = (update, keepIds) => update.body.map((block) => {
    const copy = block.cloneNode(true)
    if (!keepIds) copy.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'))
    if (!keepIds) copy.removeAttribute('id')
    return copy
  })

  const releaseNotes = doc.querySelector('#preamble .release-notes-link a')
  // not ':scope > h1': 11-copy-page wraps the title in a .page-heading div before this script runs
  const heading = doc.querySelector('h1.page')
  const titleText = heading ? heading.textContent.replace(/\s+/g, ' ').trim() : ''
  const parsedKeys = keyUpdates.map(parse)
  const parsedAll = updates.map(parse)

  // --- carousel ---------------------------------------------------------------------------------------------
  const mediaCells = parsedKeys.map((update) => {
    const media = update.media
    const cell = el('div', 'wn2-media-cell ' + (media && media.kind === 'video' ? 'wn2-dark' : 'wn2-light'), {
      'data-kind': media ? media.kind : 'image',
    })
    if (media && media.kind === 'video') {
      cell.append(el('video', 'wn2-media-el', { src: media.src, muted: '', playsinline: '', preload: 'auto' }))
      cell.querySelector('video').muted = true
    } else if (media) {
      cell.append(el('img', 'wn2-media-el', { src: media.src, alt: media.alt }))
    }
    return cell
  })

  const textCells = parsedKeys.map((update) => el('div', 'wn2-text-cell', null, [
    el('div', 'wn2-titlerow', null, [el('h2', 'wn2-title', null, [update.title]), tagEl(update)].filter(Boolean)),
    el('div', 'wn2-desc', null, cloneBody(update, false)),
  ]))

  const chevron = (path) => '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
    '<path d="' + path + '" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" ' +
    'stroke-linejoin="round"/></svg>'
  const prev = el('button', 'wn2-prev', { type: 'button', 'aria-label': 'Previous' })
  prev.innerHTML = chevron('M10 12 6 8l4-4')
  const next = el('button', 'wn2-next', { type: 'button', 'aria-label': 'Next' })
  next.innerHTML = chevron('m6 4 4 4-4 4')
  const dots = parsedKeys.map((_, i) => el('button', 'wn2-dot', {
    type: 'button',
    'data-i': i,
    'aria-label': 'Go to slide ' + (i + 1),
  }, [el('span', 'wn2-dot-fill')]))

  const root = el('div', 'wn2-root', { tabindex: '0' }, [
    el('div', 'wn2-media-viewport', null, [el('div', 'wn2-media-track', null, mediaCells)]),
    el('div', 'wn2-text-viewport', null, textCells),
    el('div', 'wn2-nav', null, [prev, el('div', 'wn2-dots', null, dots), next]),
  ])

  // --- all updates ------------------------------------------------------------------------------------------
  const cards = parsedAll.map((update) => {
    const children = [el('div', 'wn2-card-titlerow', null,
      [el('h3', 'wn2-card-title', null, [update.title]), tagEl(update)].filter(Boolean))]
    if (update.media) {
      const asset = update.media.kind === 'video'
        ? el('video', 'wn2-card-asset', {
          src: update.media.src,
          autoplay: '',
          muted: '',
          loop: '',
          playsinline: '',
          preload: 'auto',
        })
        : el('img', 'wn2-card-asset', { src: update.media.src, alt: update.media.alt })
      if (update.media.kind === 'video') asset.muted = true
      children.push(el('div', 'wn2-card-media', null, [asset]))
    }
    children.push(el('div', 'wn2-card-desc', null, cloneBody(update, true)))
    return el('article', 'wn2-card', null, children)
  })
  const all = el('div', 'wn2-all', { hidden: '' }, cards)

  // --- chrome -----------------------------------------------------------------------------------------------
  const see = el('button', 'wn2-see', { type: 'button' }, ['See all updates'])
  const done = el('button', 'wn2-done', { type: 'button' }, ['Done'])
  const footerRight = el('div', 'wn2-footer-right')
  if (releaseNotes) {
    footerRight.append(el('a', 'wn2-notes', {
      href: releaseNotes.getAttribute('href'),
      target: '_blank',
      rel: 'noopener',
    }, [releaseNotes.textContent.trim()]))
  }
  footerRight.append(done)

  const shell = el('div', 'wn2-shell', null, [
    el('div', 'wn2-header', null, [el('h2', 'wn2-header-title', null, [titleText])]),
    el('div', 'wn2-body', null, [root, all]),
    el('div', 'wn2-footer', null, [parsedAll.length > parsedKeys.length ? see : el('span'), footerRight]),
  ])

  doc.replaceChildren(shell)

  // --- behaviour (from the designer's whats-new.js) ----------------------------------------------------------
  const handle = lib.engine(root, { timing: lib.timing, autoPlay: false })
  window.whatsNewCarousel = handle

  see.addEventListener('click', () => {
    if (all.hasAttribute('hidden')) {
      root.setAttribute('hidden', '')
      all.removeAttribute('hidden')
      see.textContent = 'See key updates'
      handle.setAutoPlay(false)
    } else {
      all.setAttribute('hidden', '')
      root.removeAttribute('hidden')
      see.textContent = 'See all updates'
    }
  })

  // The popup's host decides what "Done" means; listen for this event on the shell (it bubbles).
  done.addEventListener('click', () => shell.dispatchEvent(new window.CustomEvent('wn2:done', { bubbles: true })))
})()
