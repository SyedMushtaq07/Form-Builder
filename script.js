/* ── FormCraft — script.js ── */

// ── State ──
let fields       = [];        // array of field objects
let selectedId   = null;      // currently selected field id
let dragType     = null;      // type being dragged from palette
let dragCardId   = null;      // card id being reordered
let dragOverId   = null;      // card id being hovered over
let idCounter    = 0;

// ── Field defaults ──
const DEFAULTS = {
  text:     { label: 'Text Field',    placeholder: 'Enter text…',       options: [], width: 'full' },
  email:    { label: 'Email',         placeholder: 'you@example.com',    options: [], width: 'full' },
  number:   { label: 'Number',        placeholder: 'Enter number…',      options: [], width: 'half', min: '', max: '' },
  password: { label: 'Password',      placeholder: 'Enter password…',    options: [], width: 'full' },
  textarea: { label: 'Message',       placeholder: 'Write here…',        options: [], width: 'full' },
  dropdown: { label: 'Select Option', placeholder: 'Choose one…',        options: ['Option 1', 'Option 2', 'Option 3'], width: 'full' },
  radio:    { label: 'Choose One',    placeholder: '',                   options: ['Option A', 'Option B', 'Option C'], width: 'full' },
  checkbox: { label: 'Select All',    placeholder: '',                   options: ['Choice 1', 'Choice 2', 'Choice 3'], width: 'full' },
  date:     { label: 'Date',          placeholder: '',                   options: [], width: 'half' },
  range:    { label: 'Slider',        placeholder: '',                   options: [], width: 'full', min: '0', max: '100' },
  file:     { label: 'Upload File',   placeholder: 'Click to upload…',   options: [], width: 'full' },
  divider:  { label: 'Section',       placeholder: '',                   options: [], width: 'full' },
};

// ── DOM ──
const canvas       = document.getElementById('canvas');
const canvasEmpty  = document.getElementById('canvasEmpty');
const canvasFooter = document.getElementById('canvasFooter');
const fieldCount   = document.getElementById('fieldCount');
const propsEmpty   = document.getElementById('propsEmpty');
const propsContent = document.getElementById('propsContent');

// ── Helpers ──
function uid() { return 'f' + (++idCounter); }

function createField(type) {
  return {
    id:          uid(),
    type,
    label:       DEFAULTS[type].label,
    placeholder: DEFAULTS[type].placeholder,
    options:     [...(DEFAULTS[type].options || [])],
    required:    false,
    width:       DEFAULTS[type].width || 'full',
    min:         DEFAULTS[type].min || '',
    max:         DEFAULTS[type].max || '',
  };
}

// ── Render canvas ──
function render() {
  // Remove all field cards (keep canvasEmpty)
  canvas.querySelectorAll('.field-card, .drop-line').forEach(el => el.remove());

  const hasFields = fields.length > 0;
  canvasEmpty.style.display = hasFields ? 'none' : '';
  canvasFooter.style.display = hasFields ? '' : 'none';
  fieldCount.textContent = `${fields.length} field${fields.length !== 1 ? 's' : ''}`;

  fields.forEach((field, i) => {
    const card = buildCard(field);
    canvas.appendChild(card);
  });
}

function buildCard(field) {
  const card = document.createElement('div');
  card.className = `field-card${field.width !== 'full' ? ' ' + field.width : ''}${selectedId === field.id ? ' selected' : ''}`;
  card.dataset.id = field.id;

  card.innerHTML = `
    <span class="drag-handle" title="Drag to reorder">⠿</span>
    <div class="field-card-body">
      <div class="field-card-label">
        ${field.label}
        ${field.required ? '<span class="required-star">*</span>' : ''}
      </div>
      ${renderFieldPreview(field)}
    </div>
    <span class="field-type-badge">${field.type}</span>
  `;

  // Select on click
  card.addEventListener('click', () => selectField(field.id));

  // Card drag (reorder)
  card.setAttribute('draggable', 'true');
  card.addEventListener('dragstart', e => {
    dragCardId = field.id;
    dragType   = null;
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(() => card.classList.add('dragging-card'), 0);
  });
  card.addEventListener('dragend', () => {
    card.classList.remove('dragging-card');
    dragCardId = null;
    canvas.querySelectorAll('.drop-line').forEach(l => l.remove());
  });
  card.addEventListener('dragover', e => {
    e.preventDefault();
    if (!dragCardId || dragCardId === field.id) return;
    canvas.querySelectorAll('.drop-line').forEach(l => l.remove());
    const line = document.createElement('div');
    line.className = 'drop-line';
    card.insertAdjacentElement('beforebegin', line);
  });
  card.addEventListener('drop', e => {
    e.preventDefault();
    if (dragCardId && dragCardId !== field.id) {
      const fromIdx = fields.findIndex(f => f.id === dragCardId);
      const toIdx   = fields.findIndex(f => f.id === field.id);
      const [moved] = fields.splice(fromIdx, 1);
      fields.splice(toIdx, 0, moved);
      render();
    }
  });

  return card;
}

function renderFieldPreview(field) {
  switch (field.type) {
    case 'text': case 'email': case 'number': case 'password': case 'date':
      return `<input class="preview-input" type="${field.type}" placeholder="${field.placeholder}" disabled/>`;

    case 'textarea':
      return `<textarea class="preview-textarea" placeholder="${field.placeholder}" disabled></textarea>`;

    case 'dropdown':
      return `<select class="preview-select" disabled>
        <option value="">${field.placeholder || 'Choose…'}</option>
        ${field.options.map(o => `<option>${o}</option>`).join('')}
      </select>`;

    case 'radio': case 'checkbox':
      return `<div class="preview-options">
        ${field.options.map(o => `
          <div class="preview-option">
            <input type="${field.type}" disabled/>
            <span>${o}</span>
          </div>`).join('')}
      </div>`;

    case 'range':
      return `<input class="preview-range" type="range" min="${field.min||0}" max="${field.max||100}" value="50" disabled/>`;

    case 'file':
      return `<div class="preview-file">↑ ${field.placeholder || 'Click to upload'}</div>`;

    case 'divider':
      return `<div class="preview-divider">${field.label}</div>`;

    default: return '';
  }
}

// ── Select field ──
function selectField(id) {
  selectedId = id;
  const field = fields.find(f => f.id === id);
  if (!field) return;

  render();

  propsEmpty.classList.add('hidden');
  propsContent.classList.remove('hidden');

  // Populate props
  document.getElementById('propLabel').value       = field.label;
  document.getElementById('propPlaceholder').value = field.placeholder;
  document.getElementById('propRequired').checked  = field.required;
  document.getElementById('propOptions').value     = field.options.join('\n');
  document.getElementById('propMin').value         = field.min || '';
  document.getElementById('propMax').value         = field.max || '';

  // Show/hide option groups
  const hasOptions  = ['dropdown','radio','checkbox'].includes(field.type);
  const hasMinMax   = ['range','number'].includes(field.type);
  document.getElementById('optionsGroup').style.display  = hasOptions ? '' : 'none';
  document.getElementById('minMaxGroup').style.display   = hasMinMax  ? '' : 'none';

  // Width buttons
  document.querySelectorAll('.width-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.width === field.width);
  });
}

function deselectAll() {
  selectedId = null;
  propsEmpty.classList.remove('hidden');
  propsContent.classList.add('hidden');
  render();
}

// ── Props panel ──
function bindProps() {
  document.getElementById('propLabel').addEventListener('input', e => {
    const f = fields.find(f => f.id === selectedId);
    if (f) { f.label = e.target.value; render(); }
  });
  document.getElementById('propPlaceholder').addEventListener('input', e => {
    const f = fields.find(f => f.id === selectedId);
    if (f) { f.placeholder = e.target.value; render(); }
  });
  document.getElementById('propRequired').addEventListener('change', e => {
    const f = fields.find(f => f.id === selectedId);
    if (f) { f.required = e.target.checked; render(); }
  });
  document.getElementById('propOptions').addEventListener('input', e => {
    const f = fields.find(f => f.id === selectedId);
    if (f) { f.options = e.target.value.split('\n').filter(Boolean); render(); }
  });
  document.getElementById('propMin').addEventListener('input', e => {
    const f = fields.find(f => f.id === selectedId);
    if (f) { f.min = e.target.value; render(); }
  });
  document.getElementById('propMax').addEventListener('input', e => {
    const f = fields.find(f => f.id === selectedId);
    if (f) { f.max = e.target.value; render(); }
  });

  document.querySelectorAll('.width-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const f = fields.find(f => f.id === selectedId);
      if (f) {
        f.width = btn.dataset.width;
        document.querySelectorAll('.width-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        render();
      }
    });
  });

  document.getElementById('deleteFieldBtn').addEventListener('click', () => {
    fields = fields.filter(f => f.id !== selectedId);
    deselectAll();
  });
}

// ── Palette drag ──
document.querySelectorAll('.field-chip').forEach(chip => {
  chip.addEventListener('dragstart', e => {
    dragType   = chip.dataset.type;
    dragCardId = null;
    e.dataTransfer.effectAllowed = 'copy';
    chip.classList.add('dragging');
  });
  chip.addEventListener('dragend', () => chip.classList.remove('dragging'));

  // Click to add
  chip.addEventListener('click', () => {
    const field = createField(chip.dataset.type);
    fields.push(field);
    render();
    selectField(field.id);
    canvas.scrollTop = canvas.scrollHeight;
  });
});

// ── Canvas drop zone ──
canvas.addEventListener('dragover', e => {
  e.preventDefault();
  if (dragType) canvasEmpty.classList.add('drag-over');
});

canvas.addEventListener('dragleave', e => {
  if (!canvas.contains(e.relatedTarget)) canvasEmpty.classList.remove('drag-over');
});

canvas.addEventListener('drop', e => {
  e.preventDefault();
  canvasEmpty.classList.remove('drag-over');
  canvas.querySelectorAll('.drop-line').forEach(l => l.remove());

  if (dragType) {
    const field = createField(dragType);
    fields.push(field);
    dragType = null;
    render();
    selectField(field.id);
    canvas.scrollTop = canvas.scrollHeight;
  }
});

// Click canvas background to deselect
canvas.addEventListener('click', e => {
  if (e.target === canvas || e.target === canvasEmpty) deselectAll();
});

// ── Tabs ──
document.querySelectorAll('.nav-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');

    if (tab.dataset.tab === 'preview') openPreview();
  });
});

// ── Preview ──
function openPreview() {
  const modal = document.getElementById('previewModal');
  const body  = document.getElementById('previewBody');
  const title = document.getElementById('previewTitle');

  title.textContent = document.getElementById('formTitle').value || 'Form Preview';
  body.innerHTML    = '';

  if (!fields.length) {
    body.innerHTML = '<p style="text-align:center;color:var(--muted);padding:40px 0">No fields yet. Add some fields first!</p>';
    modal.classList.remove('hidden');
    return;
  }

  fields.forEach(field => {
    if (field.type === 'divider') {
      const div = document.createElement('div');
      div.className = 'live-divider';
      div.textContent = field.label;
      body.appendChild(div);
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'live-field';

    const label = document.createElement('label');
    label.className = 'live-label';
    label.innerHTML = `${field.label}${field.required ? '<span class="req">*</span>' : ''}`;
    wrap.appendChild(label);

    if (field.type === 'textarea') {
      const ta = document.createElement('textarea');
      ta.className     = 'live-textarea';
      ta.placeholder   = field.placeholder;
      ta.required      = field.required;
      wrap.appendChild(ta);
    } else if (field.type === 'dropdown') {
      const sel = document.createElement('select');
      sel.className = 'live-select';
      sel.required  = field.required;
      sel.innerHTML  = `<option value="">${field.placeholder || 'Choose…'}</option>`;
      field.options.forEach(o => { const opt = document.createElement('option'); opt.textContent = o; sel.appendChild(opt); });
      wrap.appendChild(sel);
    } else if (field.type === 'radio' || field.type === 'checkbox') {
      const group = document.createElement('div');
      group.className = 'live-options';
      field.options.forEach((o, i) => {
        const lbl = document.createElement('label');
        lbl.className = 'live-option';
        lbl.innerHTML = `<input type="${field.type}" name="${field.id}" value="${o}"/>${o}`;
        group.appendChild(lbl);
      });
      wrap.appendChild(group);
    } else if (field.type === 'range') {
      const r = document.createElement('input');
      r.type      = 'range';
      r.className = 'preview-range';
      r.style.pointerEvents = 'all';
      r.min       = field.min || 0;
      r.max       = field.max || 100;
      r.value     = Math.floor(((+field.min||0) + (+field.max||100)) / 2);
      wrap.appendChild(r);
    } else {
      const inp = document.createElement('input');
      inp.type        = field.type === 'password' ? 'password' : field.type === 'date' ? 'date' : field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : 'text';
      inp.className   = 'live-input';
      inp.placeholder = field.placeholder;
      inp.required    = field.required;
      if (field.min) inp.min = field.min;
      if (field.max) inp.max = field.max;
      wrap.appendChild(inp);
    }

    body.appendChild(wrap);
  });

  // Submit button
  const sub = document.createElement('button');
  sub.className   = 'preview-submit';
  sub.textContent = 'Submit';
  sub.onclick     = () => { alert('✅ Form submitted! (simulation)'); };
  body.appendChild(sub);

  modal.classList.remove('hidden');
}

document.getElementById('closePreview').addEventListener('click', () => {
  document.getElementById('previewModal').classList.add('hidden');
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.querySelector('[data-tab="build"]').classList.add('active');
});

// ── Export JSON ──
document.getElementById('exportBtn').addEventListener('click', () => {
  const data = {
    title:       document.getElementById('formTitle').value,
    description: document.getElementById('formDesc').value,
    fields:      fields.map(({ id, ...rest }) => rest),
  };
  document.getElementById('jsonOutput').textContent = JSON.stringify(data, null, 2);
  document.getElementById('exportModal').classList.remove('hidden');
});

document.getElementById('closeExport').addEventListener('click', () =>
  document.getElementById('exportModal').classList.add('hidden')
);

document.getElementById('copyJson').addEventListener('click', () => {
  navigator.clipboard.writeText(document.getElementById('jsonOutput').textContent);
  document.getElementById('copyJson').textContent = '✅ Copied!';
  setTimeout(() => document.getElementById('copyJson').textContent = 'Copy to Clipboard', 2000);
});

// ── Clear ──
document.getElementById('clearBtn').addEventListener('click', () => {
  if (!fields.length || confirm('Clear all fields?')) {
    fields = [];
    deselectAll();
  }
});

// ── Submit button helper ──
document.getElementById('addSubmit').addEventListener('click', () => {
  alert('A real submit button will appear automatically in the Preview 👆');
});

// ── Close modals on backdrop click ──
document.getElementById('previewModal').addEventListener('click', e => {
  if (e.target === document.getElementById('previewModal')) {
    document.getElementById('previewModal').classList.add('hidden');
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelector('[data-tab="build"]').classList.add('active');
  }
});

document.getElementById('exportModal').addEventListener('click', e => {
  if (e.target === document.getElementById('exportModal'))
    document.getElementById('exportModal').classList.add('hidden');
});

// ── Init ──
bindProps();
render();