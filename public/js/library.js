'use strict';

(function () {
  const {
    el,
    createBookmarkIcon,
    createCloseIcon,
    showToast,
    api,
    copyToClipboard,
    loadMemberShell
  } = window.TTH;

  const RESOURCE_TYPES = ['All', 'Video Kit', 'Prompt', 'Workflow', 'Template'];

  const state = {
    q: '',
    type: 'All',
    topic: 'All',
    difficulty: 'All',
    sort: 'featured',
    savedOnly: false,
    items: [],
    typeCounts: {},
    topicCounts: {},
    savedCount: 0
  };

  let debounceTimer = null;

  function typeBadgeClass(type) {
    if (type === 'Video Kit') return 'badge badge-os';
    if (type === 'Prompt') return 'badge badge-free';
    if (type === 'Workflow') return 'badge badge-freemium';
    return 'badge badge-paid';
  }

  function renderTypeChips() {
    const host = document.getElementById('type-chips');
    host.textContent = '';

    const totalAll = Object.values(state.typeCounts).reduce((a, b) => a + b, 0);

    for (const t of RESOURCE_TYPES) {
      const count = t === 'All' ? totalAll : (state.typeCounts[t] || 0);
      const btn = el(
        'button',
        {
          type: 'button',
          className: `chip${!state.savedOnly && state.type === t ? ' active' : ''}`,
          onClick: () => {
            state.type = t;
            state.savedOnly = false;
            fetchAndRender();
          }
        },
        [t === 'All' ? 'All Resources' : `${t}s`, el('span', { className: 'chip-count', textContent: String(count) })]
      );
      host.appendChild(btn);
    }

    const savedBtn = el(
      'button',
      {
        type: 'button',
        className: `chip${state.savedOnly ? ' active' : ''}`,
        onClick: () => {
          state.savedOnly = !state.savedOnly;
          fetchAndRender();
        }
      },
      ['Saved', el('span', { className: 'chip-count', textContent: String(state.savedCount) })]
    );
    host.appendChild(savedBtn);
  }

  function syncTopicDropdown() {
    const select = document.getElementById('library-topic');
    const prev = state.topic;
    select.textContent = '';
    select.appendChild(el('option', { value: 'All', textContent: 'All Topics' }));
    for (const topic of Object.keys(state.topicCounts).sort()) {
      select.appendChild(
        el('option', {
          value: topic,
          textContent: `${topic} (${state.topicCounts[topic]})`
        })
      );
    }
    select.value = prev;
  }

  function compileTemplate(template, values) {
    if (!template) return '';
    return template.replace(/\{\{([A-Z0-9_]+)\}\}/g, (match, key) => {
      const val = values[key];
      return val && val.trim() ? val.trim() : match;
    });
  }

  function downloadMarkdownPlaybook(resource, compiledPrompt) {
    const lines = [
      `# ${resource.title}`,
      '',
      `- **Source:** TechyTopHat Library (${resource.type})`,
      `- **Topic:** ${resource.topic} | **Level:** ${resource.difficulty} | **Time Saved:** ${resource.timeSaved}`,
      resource.videoRef ? `- **Companion Ref:** ${resource.videoRef}` : '',
      '',
      '## Overview',
      resource.summary,
      '',
      compiledPrompt ? '## Ready-to-Use Prompt / Config\n```text\n' + compiledPrompt + '\n```\n' : '',
      resource.steps.length ? '## Step-by-Step Workflow\n' + resource.steps.map((s, i) => `${i + 1}. ${s}`).join('\n') : '',
      '',
      resource.linkedTools.length ? `## Linked Tools\n${resource.linkedTools.map((t) => `- ${t}`).join('\n')}` : ''
    ].filter((l) => l !== null && l !== undefined);

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${resource.slug}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${resource.slug}.md`);
  }

  async function handleToggleSave(resource, btn) {
    try {
      const res = await api('/api/bookmarks/toggle', {
        method: 'POST',
        body: { itemType: 'resource', itemId: resource.id }
      });
      resource.saved = res.saved;
      resource.savesCount = Math.max(0, resource.savesCount + (res.saved ? 1 : -1));
      state.savedCount = res.savedCounts.resources;
      showToast(res.saved ? 'Saved to your library stack' : 'Removed from saved');
      if (btn) {
        btn.className = `bookmark-btn${resource.saved ? ' saved' : ''}`;
        btn.textContent = '';
        btn.appendChild(createBookmarkIcon(resource.saved));
      }
      renderTypeChips();
      renderResources();
    } catch (err) {
      showToast(err.message);
    }
  }

  function openResourceModal(resource) {
    const root = document.getElementById('modal-root');
    root.textContent = '';

    const closeModal = () => {
      root.textContent = '';
    };

    const varValues = {};
    const codePre = el('pre', { className: 'code-pre', textContent: resource.promptTemplate });

    function refreshPromptPreview() {
      codePre.textContent = compileTemplate(resource.promptTemplate, varValues);
    }

    const varsSection =
      resource.variables && resource.variables.length
        ? el(
            'div',
            { className: 'vars-grid' },
            resource.variables.map((v) => {
              const inp = el('input', {
                type: 'text',
                placeholder: v.placeholder || v.label,
                'aria-label': v.label,
                onInput: () => {
                  varValues[v.key] = inp.value;
                  refreshPromptPreview();
                }
              });
              return el('div', { className: 'var-field' }, [
                el('label', { textContent: `${v.label} ({{${v.key}}})` }),
                inp
              ]);
            })
          )
        : null;

    // Step progress stored per resource in localStorage
    const progressKey = `tth_steps_${resource.id}`;
    let checkedSteps = {};
    try {
      checkedSteps = JSON.parse(localStorage.getItem(progressKey) || '{}');
    } catch {
      checkedSteps = {};
    }

    const stepsList = el(
      'ol',
      { className: 'steps-list' },
      resource.steps.map((stepText, idx) => {
        const isDone = Boolean(checkedSteps[idx]);
        const row = el('li', { className: `step-row${isDone ? ' done' : ''}` });
        const cb = el('input', {
          type: 'checkbox',
          checked: isDone,
          onChange: () => {
            checkedSteps[idx] = cb.checked;
            row.classList.toggle('done', cb.checked);
            localStorage.setItem(progressKey, JSON.stringify(checkedSteps));
          }
        });
        row.appendChild(cb);
        row.appendChild(el('span', { textContent: `${idx + 1}. ${stepText}` }));
        return row;
      })
    );

    const copyBtn = el('button', {
      type: 'button',
      className: 'btn btn-primary btn-sm',
      textContent: 'Copy Prompt',
      onClick: () => copyToClipboard(codePre.textContent, 'Customized prompt copied!')
    });

    const downloadBtn = el('button', {
      type: 'button',
      className: 'btn btn-outline btn-sm',
      textContent: 'Download .md',
      onClick: () => downloadMarkdownPlaybook(resource, codePre.textContent)
    });

    const saveBtn = el('button', {
      type: 'button',
      className: 'btn btn-outline btn-sm',
      textContent: resource.saved ? 'Saved' : 'Save Resource',
      onClick: async () => {
        await handleToggleSave(resource);
        saveBtn.textContent = resource.saved ? 'Saved' : 'Save Resource';
      }
    });

    const panel = el('div', { className: 'modal-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': resource.title }, [
      el('div', { className: 'modal-header' }, [
        el('div', {}, [
          el('div', { className: 'badge-row modal-badges' }, [
            el('span', { className: typeBadgeClass(resource.type), textContent: resource.type }),
            el('span', { className: 'badge badge-neutral', textContent: resource.topic }),
            el('span', { className: 'badge badge-neutral', textContent: resource.difficulty }),
            el('span', { className: 'badge badge-neutral', textContent: `Saves ${resource.timeSaved}` })
          ]),
          el('h2', { className: 'modal-title', textContent: resource.title }),
          resource.videoRef ? el('div', { className: 'card-cat', textContent: `${resource.videoRef} · Published ${resource.publishedAt}` }) : null
        ]),
        el('button', { type: 'button', className: 'btn-icon', 'aria-label': 'Close modal', onClick: closeModal }, [createCloseIcon()])
      ]),

      el('p', { className: 'modal-desc-flush', textContent: resource.summary }),

      resource.promptTemplate
        ? el('div', { className: 'modal-section' }, [
            el('h4', { textContent: 'Interactive Prompt / Config Customizer' }),
            varsSection,
            el('div', { className: 'code-block-wrap' }, [
              el('div', { className: 'code-block-bar' }, [
                el('span', { textContent: 'ready-to-copy.txt' }),
                copyBtn
              ]),
              codePre
            ])
          ])
        : null,

      resource.steps && resource.steps.length
        ? el('div', { className: 'modal-section' }, [
            el('h4', { textContent: 'Step-by-Step Workflow Checklist' }),
            stepsList
          ])
        : null,

      resource.linkedTools && resource.linkedTools.length
        ? el('div', { className: 'modal-section' }, [
            el('h4', { textContent: 'Tools Used in This Playbook' }),
            el(
              'div',
              { className: 'badge-row' },
              resource.linkedTools.map((toolId) =>
                el('a', {
                  href: `/tools?tool=${encodeURIComponent(toolId)}`,
                  className: 'btn btn-outline btn-sm',
                  textContent: toolId
                })
              )
            )
          ])
        : null,

      el('div', { className: 'modal-section modal-actions' }, [
        downloadBtn,
        saveBtn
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

  function renderResources() {
    const container = document.getElementById('library-container');
    const countLabel = document.getElementById('library-results-count');
    const resetBtn = document.getElementById('reset-library-filters');

    const hasFilters = Boolean(
      state.q || state.type !== 'All' || state.topic !== 'All' || state.difficulty !== 'All' || state.savedOnly
    );
    resetBtn.classList.toggle('hidden', !hasFilters);

    countLabel.textContent = `Showing ${state.items.length} resource${state.items.length === 1 ? '' : 's'} in the TechyTopHat Library`;
    container.textContent = '';

    if (state.items.length === 0) {
      container.appendChild(
        el('div', { className: 'empty-state' }, [
          el('h3', { textContent: 'No matching resources found' }),
          el('p', { textContent: 'Try switching resource type or clearing your search query.' })
        ])
      );
      return;
    }

    const grid = el(
      'div',
      { className: 'cards-grid library-grid' },
      state.items.map((resource) => {
        const bookmarkBtn = el(
          'button',
          {
            type: 'button',
            className: `bookmark-btn${resource.saved ? ' saved' : ''}`,
            'aria-label': resource.saved ? `Unsave ${resource.title}` : `Save ${resource.title}`,
            onClick: () => handleToggleSave(resource, bookmarkBtn)
          },
          [createBookmarkIcon(resource.saved)]
        );

        return el('article', { className: 'resource-card' }, [
          el('div', { className: 'card-header' }, [
            el('div', { className: 'badge-row' }, [
              el('span', { className: typeBadgeClass(resource.type), textContent: resource.type }),
              el('span', { className: 'badge badge-neutral', textContent: resource.difficulty }),
              el('span', { className: 'badge badge-neutral', textContent: `Saves ${resource.timeSaved}` })
            ]),
            bookmarkBtn
          ]),

          el('div', {}, [
            el('h2', { className: 'card-title', textContent: resource.title }),
            resource.videoRef ? el('div', { className: 'card-cat', textContent: resource.videoRef }) : null
          ]),

          el('p', { className: 'card-tagline', textContent: resource.summary }),

          el(
            'div',
            { className: 'tag-row' },
            resource.linkedTools.slice(0, 4).map((t) =>
              el('a', {
                href: `/tools?tool=${encodeURIComponent(t)}`,
                className: 'tag',
                textContent: `@${t}`
              })
            )
          ),

          el('div', { className: 'card-footer' }, [
            el('span', { className: 'saves-meta', textContent: `${resource.savesCount} saves · ${resource.steps.length} steps` }),
            el('div', { className: 'card-actions' }, [
              resource.promptTemplate
                ? el('button', {
                    type: 'button',
                    className: 'btn btn-ghost btn-sm',
                    textContent: 'Quick Copy',
                    onClick: () => copyToClipboard(resource.promptTemplate, 'Prompt template copied!')
                  })
                : null,
              el('button', {
                type: 'button',
                className: 'btn btn-primary btn-sm',
                textContent: 'Open Playbook',
                onClick: () => openResourceModal(resource)
              })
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
    if (state.type !== 'All') params.set('type', state.type);
    if (state.topic !== 'All') params.set('topic', state.topic);
    if (state.difficulty !== 'All') params.set('difficulty', state.difficulty);
    if (state.sort) params.set('sort', state.sort);
    if (state.savedOnly) params.set('saved', 'true');

    const data = await api(`/api/library?${params.toString()}`);
    state.items = data.items;
    state.typeCounts = data.typeCounts;
    state.topicCounts = data.topicCounts;
    state.savedCount = data.savedCount;

    renderTypeChips();
    syncTopicDropdown();
    renderResources();
  }

  async function init() {
    await loadMemberShell();

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('saved') === 'true') {
      state.savedOnly = true;
    }

    const searchInput = document.getElementById('library-search');
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state.q = searchInput.value.trim();
        fetchAndRender();
      }, 150);
    });

    document.getElementById('library-topic').addEventListener('change', (e) => {
      state.topic = e.target.value;
      fetchAndRender();
    });

    document.getElementById('library-difficulty').addEventListener('change', (e) => {
      state.difficulty = e.target.value;
      fetchAndRender();
    });

    document.getElementById('library-sort').addEventListener('change', (e) => {
      state.sort = e.target.value;
      fetchAndRender();
    });

    document.getElementById('reset-library-filters').addEventListener('click', () => {
      state.q = '';
      state.type = 'All';
      state.topic = 'All';
      state.difficulty = 'All';
      state.savedOnly = false;
      searchInput.value = '';
      document.getElementById('library-topic').value = 'All';
      document.getElementById('library-difficulty').value = 'All';
      fetchAndRender();
    });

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
  }

  document.addEventListener('DOMContentLoaded', init);
})();
