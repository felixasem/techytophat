'use strict';

(function () {
  const {
    el,
    createBookmarkIcon,
    createExternalIcon,
    createCloseIcon,
    showToast,
    api,
    safeExternalUrl,
    pricingBadgeClass,
    copyToClipboard,
    loadMemberShell
  } = window.TTH;

  const PRICING_OPTIONS = ['All', 'Free', 'Open Source', 'Freemium', 'Paid'];

  const state = {
    q: '',
    category: 'All',
    pricing: 'All',
    sort: 'featured',
    savedOnly: false,
    view: 'grid',
    categories: [],
    items: [],
    savedCount: 0
  };

  let debounceTimer = null;

  function renderPricingChips() {
    const host = document.getElementById('pricing-chips');
    host.textContent = '';

    for (const p of PRICING_OPTIONS) {
      const btn = el('button', {
        type: 'button',
        className: `chip${!state.savedOnly && state.pricing === p ? ' active' : ''}`,
        textContent: p === 'All' ? 'All Pricing' : p,
        onClick: () => {
          state.pricing = p;
          state.savedOnly = false;
          fetchAndRender();
        }
      });
      host.appendChild(btn);
    }

    const savedBtn = el('button', {
      type: 'button',
      className: `chip${state.savedOnly ? ' active' : ''}`,
      onClick: () => {
        state.savedOnly = !state.savedOnly;
        fetchAndRender();
      }
    }, [
      'Saved',
      el('span', { className: 'chip-count', textContent: String(state.savedCount) })
    ]);
    host.appendChild(savedBtn);
  }

  function renderCategoryChips() {
    const host = document.getElementById('category-chips');
    host.textContent = '';

    const totalAll = state.categories.reduce((acc, c) => acc + c.count, 0);
    const allBtn = el('button', {
      type: 'button',
      className: `chip${state.category === 'All' ? ' active' : ''}`,
      onClick: () => {
        state.category = 'All';
        fetchAndRender();
      }
    }, [
      'All Categories',
      el('span', { className: 'chip-count', textContent: String(totalAll) })
    ]);
    host.appendChild(allBtn);

    for (const cat of state.categories) {
      const btn = el('button', {
        type: 'button',
        className: `chip${state.category === cat.name ? ' active' : ''}`,
        onClick: () => {
          state.category = cat.name;
          fetchAndRender();
        }
      }, [
        cat.name,
        el('span', { className: 'chip-count', textContent: String(cat.count) })
      ]);
      host.appendChild(btn);
    }
  }

  async function handleToggleSave(tool, btn) {
    try {
      const res = await api('/api/bookmarks/toggle', {
        method: 'POST',
        body: { itemType: 'tool', itemId: tool.id }
      });
      tool.saved = res.saved;
      tool.savesCount = Math.max(0, tool.savesCount + (res.saved ? 1 : -1));
      state.savedCount = res.savedCounts.tools;
      showToast(res.saved ? `Saved ${tool.name}` : `Removed ${tool.name} from saved`);
      if (btn) {
        btn.className = `bookmark-btn${tool.saved ? ' saved' : ''}`;
        btn.textContent = '';
        btn.appendChild(createBookmarkIcon(tool.saved));
      }
      renderPricingChips();
      renderTools();
    } catch (err) {
      showToast(err.message);
    }
  }

  function openToolModal(tool) {
    const root = document.getElementById('modal-root');
    root.textContent = '';

    const closeModal = () => {
      root.textContent = '';
    };

    const bookmarkBtn = el(
      'button',
      {
        type: 'button',
        className: `btn btn-outline btn-sm`,
        onClick: async () => {
          await handleToggleSave(tool);
          bookmarkBtn.textContent = tool.saved ? 'Saved in Stack' : 'Save Tool';
        }
      },
      [tool.saved ? 'Saved in Stack' : 'Save Tool']
    );

    const shareBtn = el('button', {
      type: 'button',
      className: 'btn btn-ghost btn-sm',
      textContent: 'Copy Link',
      onClick: () => {
        const link = `${window.location.origin}/tools?tool=${encodeURIComponent(tool.id)}`;
        copyToClipboard(link, 'Tool link copied');
      }
    });

    const visitLink = el(
      'a',
      {
        href: safeExternalUrl(tool.url),
        target: '_blank',
        rel: 'noopener noreferrer',
        className: 'btn btn-primary btn-sm'
      },
      ['Visit Tool ', createExternalIcon()]
    );

    const panel = el('div', { className: 'modal-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': tool.name }, [
      el('div', { className: 'modal-header' }, [
        el('div', { className: 'tool-identity' }, [
          el('div', { className: 'tool-avatar', textContent: tool.name.slice(0, 2).toUpperCase() }),
          el('div', {}, [
            el('h2', { className: 'modal-title', textContent: tool.name }),
            el('div', { className: 'card-cat', textContent: `${tool.category} · Added ${tool.addedAt}` })
          ])
        ]),
        el('button', { type: 'button', className: 'btn-icon', 'aria-label': 'Close modal', onClick: closeModal }, [createCloseIcon()])
      ]),

      el('div', { className: 'badge-row' }, [
        el('span', { className: pricingBadgeClass(tool.pricing), textContent: tool.pricing }),
        el('span', { className: 'badge badge-neutral', textContent: tool.pricingDetail }),
        el('span', { className: 'badge badge-neutral', textContent: `${tool.savesCount} saves` })
      ]),

      el('p', { className: 'modal-desc', textContent: tool.description }),

      tool.verdict
        ? el('div', { className: 'modal-section' }, [
            el('h4', { textContent: 'TechyTopHat Builder Verdict' }),
            el('div', { className: 'verdict-box', textContent: tool.verdict })
          ])
        : null,

      tool.features && tool.features.length
        ? el('div', { className: 'modal-section' }, [
            el('h4', { textContent: 'Key Capabilities' }),
            el(
              'ul',
              { className: 'feature-list' },
              tool.features.map((f) => el('li', { textContent: f }))
            )
          ])
        : null,

      tool.tags && tool.tags.length
        ? el('div', { className: 'modal-section' }, [
            el('h4', { textContent: 'Tags' }),
            el(
              'div',
              { className: 'tag-row' },
              tool.tags.map((tag) => el('span', { className: 'tag', textContent: `#${tag}` }))
            )
          ])
        : null,

      el('div', { className: 'modal-section modal-actions' }, [
        shareBtn,
        bookmarkBtn,
        visitLink
      ])
    ]);

    const backdrop = el(
      'div',
      {
        className: 'modal-backdrop',
        onClick: (e) => {
          if (e.target === backdrop) closeModal();
        }
      },
      [panel]
    );
    root.appendChild(backdrop);
  }

  function openSubmitToolModal() {
    const root = document.getElementById('modal-root');
    root.textContent = '';

    const closeModal = () => {
      root.textContent = '';
    };

    const nameInput = el('input', { type: 'text', className: 'input', placeholder: 'Tool name (e.g. Ollama)', required: true, maxlength: 70 });
    const urlInput = el('input', { type: 'url', className: 'input', placeholder: 'https://example.com', required: true, maxlength: 300 });
    const categorySelect = el(
      'select',
      { className: 'select', required: true },
      state.categories.map((c) => el('option', { value: c.name, textContent: c.name }))
    );
    const pricingSelect = el(
      'select',
      { className: 'select', required: true },
      ['Free', 'Open Source', 'Freemium', 'Paid'].map((p) => el('option', { value: p, textContent: p }))
    );
    const taglineInput = el('textarea', {
      className: 'textarea',
      placeholder: 'One crisp sentence explaining what this tool does best...',
      required: true,
      maxlength: 180
    });
    const tagsInput = el('input', {
      type: 'text',
      className: 'input',
      placeholder: 'Tags separated by commas (e.g. agents, open-source, rag)',
      maxlength: 120
    });
    const errorBox = el('div', { className: 'form-error hidden', role: 'alert' });
    const submitBtn = el('button', { type: 'submit', className: 'btn btn-primary btn-lg', textContent: 'Add to TechyTopHat Directory' });

    const form = el(
      'form',
      {
        className: 'form-stack',
        onSubmit: async (e) => {
          e.preventDefault();
          errorBox.classList.add('hidden');
          submitBtn.disabled = true;
          submitBtn.textContent = 'Validating & saving...';
          try {
            const res = await api('/api/tools/submit', {
              method: 'POST',
              body: {
                name: nameInput.value.trim(),
                url: urlInput.value.trim(),
                category: categorySelect.value,
                pricing: pricingSelect.value,
                tagline: taglineInput.value.trim(),
                tags: tagsInput.value
              }
            });
            closeModal();
            showToast(`Added ${res.tool.name} to TechyTopHat!`);
            const navTools = document.getElementById('nav-tools-count');
            if (navTools) navTools.textContent = String(Number(navTools.textContent || 0) + 1);
            await fetchAndRender();
          } catch (err) {
            errorBox.textContent = err.message;
            errorBox.classList.remove('hidden');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Add to TechyTopHat Directory';
          }
        }
      },
      [
        nameInput,
        urlInput,
        categorySelect,
        pricingSelect,
        taglineInput,
        tagsInput,
        errorBox,
        submitBtn
      ]
    );

    const panel = el('div', { className: 'modal-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Submit a tool' }, [
      el('div', { className: 'modal-header' }, [
        el('div', {}, [
          el('h2', { className: 'modal-title', textContent: 'Submit an AI Tool' }),
          el('p', { className: 'card-cat', textContent: 'Share a useful tool or open-source repo with the TechyTopHat community.' })
        ]),
        el('button', { type: 'button', className: 'btn-icon', 'aria-label': 'Close modal', onClick: closeModal }, [createCloseIcon()])
      ]),
      form
    ]);

    const backdrop = el(
      'div',
      {
        className: 'modal-backdrop',
        onClick: (e) => {
          if (e.target === backdrop) closeModal();
        }
      },
      [panel]
    );
    root.appendChild(backdrop);
    nameInput.focus();
  }

  function renderTools() {
    const container = document.getElementById('tools-container');
    const countLabel = document.getElementById('tools-results-count');
    const resetBtn = document.getElementById('reset-tools-filters');

    const hasFilters = Boolean(state.q || state.category !== 'All' || state.pricing !== 'All' || state.savedOnly);
    resetBtn.classList.toggle('hidden', !hasFilters);

    countLabel.textContent = `Showing ${state.items.length} AI tool${state.items.length === 1 ? '' : 's'}${state.category !== 'All' ? ` in ${state.category}` : ''}`;
    container.textContent = '';

    if (state.items.length === 0) {
      container.appendChild(
        el('div', { className: 'empty-state' }, [
          el('h3', { textContent: 'No matching tools found' }),
          el('p', { textContent: 'Try clearing a filter or searching with a broader keyword.' })
        ])
      );
      return;
    }

    if (state.view === 'table') {
      const tbody = el(
        'tbody',
        {},
        state.items.map((tool) =>
          el('tr', {}, [
            el('td', {}, [
              el('strong', { textContent: tool.name }),
              el('div', { className: 'card-cat', textContent: tool.tagline })
            ]),
            el('td', { textContent: tool.category }),
            el('td', {}, [el('span', { className: pricingBadgeClass(tool.pricing), textContent: tool.pricing })]),
            el('td', { className: 'saves-meta', textContent: String(tool.savesCount) }),
            el('td', {}, [
              el('div', { className: 'card-actions' }, [
                el('button', {
                  type: 'button',
                  className: 'btn btn-outline btn-sm',
                  textContent: 'Details',
                  onClick: () => openToolModal(tool)
                }),
                el(
                  'a',
                  {
                    href: safeExternalUrl(tool.url),
                    target: '_blank',
                    rel: 'noopener noreferrer',
                    className: 'btn btn-ghost btn-sm',
                    'aria-label': `Visit ${tool.name}`
                  },
                  [createExternalIcon()]
                )
              ])
            ])
          ])
        )
      );

      container.appendChild(
        el('div', { className: 'table-wrap' }, [
          el('table', { className: 'tools-table' }, [
            el('thead', {}, [
              el('tr', {}, [
                el('th', { textContent: 'Tool' }),
                el('th', { textContent: 'Category' }),
                el('th', { textContent: 'Pricing' }),
                el('th', { textContent: 'Saves' }),
                el('th', { textContent: 'Action' })
              ])
            ]),
            tbody
          ])
        ])
      );
      return;
    }

    const grid = el(
      'div',
      { className: 'cards-grid' },
      state.items.map((tool) => {
        const bookmarkBtn = el(
          'button',
          {
            type: 'button',
            className: `bookmark-btn${tool.saved ? ' saved' : ''}`,
            'aria-label': tool.saved ? `Unsave ${tool.name}` : `Save ${tool.name}`,
            onClick: () => handleToggleSave(tool, bookmarkBtn)
          },
          [createBookmarkIcon(tool.saved)]
        );

        return el('article', { className: 'tool-card' }, [
          el('div', { className: 'card-header' }, [
            el('div', { className: 'tool-identity' }, [
              el('div', { className: 'tool-avatar', textContent: tool.name.slice(0, 2).toUpperCase() }),
              el('div', {}, [
                el('h2', { className: 'card-title', textContent: tool.name }),
                el('div', { className: 'card-cat', textContent: tool.category })
              ])
            ]),
            bookmarkBtn
          ]),

          el('div', { className: 'badge-row' }, [
            el('span', { className: pricingBadgeClass(tool.pricing), textContent: tool.pricing }),
            tool.featured ? el('span', { className: 'badge badge-neutral', textContent: 'Builder Pick' }) : null
          ]),

          el('p', { className: 'card-tagline', textContent: tool.tagline }),

          el(
            'div',
            { className: 'tag-row' },
            tool.tags.slice(0, 4).map((t) => el('span', { className: 'tag', textContent: `#${t}` }))
          ),

          el('div', { className: 'card-footer' }, [
            el('span', { className: 'saves-meta', textContent: `${tool.savesCount} saves` }),
            el('div', { className: 'card-actions' }, [
              el('button', {
                type: 'button',
                className: 'btn btn-outline btn-sm',
                textContent: 'Details',
                onClick: () => openToolModal(tool)
              }),
              el(
                'a',
                {
                  href: safeExternalUrl(tool.url),
                  target: '_blank',
                  rel: 'noopener noreferrer',
                  className: 'btn btn-ghost btn-sm'
                },
                ['Visit ', createExternalIcon()]
              )
            ])
          ])
        ]);
      })
    );
    container.appendChild(grid);
  }

  async function fetchAndRender() {
    const params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.category !== 'All') params.set('category', state.category);
    if (state.pricing !== 'All') params.set('pricing', state.pricing);
    if (state.sort) params.set('sort', state.sort);
    if (state.savedOnly) params.set('saved', 'true');

    const data = await api(`/api/tools?${params.toString()}`);
    state.items = data.items;
    state.categories = data.categories;
    state.savedCount = data.savedCount;

    renderPricingChips();
    renderCategoryChips();
    renderTools();
  }

  async function init() {
    await loadMemberShell();

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('saved') === 'true') {
      state.savedOnly = true;
    }

    const searchInput = document.getElementById('tools-search');
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state.q = searchInput.value.trim();
        fetchAndRender();
      }, 150);
    });

    document.getElementById('tools-sort').addEventListener('change', (e) => {
      state.sort = e.target.value;
      fetchAndRender();
    });

    const gridBtn = document.getElementById('view-grid-btn');
    const tableBtn = document.getElementById('view-table-btn');
    gridBtn.addEventListener('click', () => {
      state.view = 'grid';
      gridBtn.classList.add('active');
      tableBtn.classList.remove('active');
      renderTools();
    });
    tableBtn.addEventListener('click', () => {
      state.view = 'table';
      tableBtn.classList.add('active');
      gridBtn.classList.remove('active');
      renderTools();
    });

    document.getElementById('reset-tools-filters').addEventListener('click', () => {
      state.q = '';
      state.category = 'All';
      state.pricing = 'All';
      state.savedOnly = false;
      searchInput.value = '';
      fetchAndRender();
    });

    document.getElementById('open-submit-modal-btn').addEventListener('click', openSubmitToolModal);

    // Keyboard shortcuts: / focuses search, Escape closes modals
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInput.focus();
      } else if (e.key === 'Escape') {
        document.getElementById('modal-root').textContent = '';
        const drawer = document.getElementById('profile-drawer');
        if (drawer) drawer.remove();
      }
    });

    await fetchAndRender();

    // Deep link to specific tool modal (e.g., from /library)
    const toolParam = urlParams.get('tool');
    if (toolParam) {
      const target = state.items.find((t) => t.id === toolParam);
      if (target) openToolModal(target);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
