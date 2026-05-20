const tabs = {
  generate: document.getElementById('tab-generate'),
  papers: document.getElementById('tab-papers')
};
const sections = {
  generate: document.getElementById('generate-section'),
  papers: document.getElementById('papers-section')
};
const statusEl = document.getElementById('status');
const stagingBody = document.querySelector('#staging-table tbody');
const templatesList = document.getElementById('templates-list');
const sectionsContainer = document.getElementById('sections-container');

function showStatus(message, error = false) {
  statusEl.textContent = message;
  statusEl.style.background = error ? '#fee2e2' : '#e0f2fe';
  statusEl.style.color = error ? '#991b1b' : '#075985';
}

function activateTab(name) {
  Object.values(tabs).forEach((btn) => btn.classList.remove('active'));
  Object.values(sections).forEach((section) => section.classList.remove('active'));
  tabs[name].classList.add('active');
  sections[name].classList.add('active');
}

function createSectionBlock(index) {
  const block = document.createElement('div');
  block.className = 'section-block';
  block.dataset.index = String(index);
  block.innerHTML = `
    <h3>Section ${index + 1}</h3>
    <label>Header<input type="text" name="header" required /></label>
    <label>Answer any X out of Y
      <div style="display:flex;gap:8px;">
        <input type="number" name="answerAny" min="0" placeholder="X" required />
        <input type="number" name="totalQuestions" min="1" placeholder="Y" required />
      </div>
    </label>
    <label>Marks per question<input type="number" name="marksPerQuestion" min="1" required /></label>
    <label>Subject<input type="text" name="subject" /></label>
    <label>Topic<input type="text" name="topic" /></label>
    <label>Question Type
      <select name="type">
        <option value="MCQ">MCQ</option>
        <option value="Descriptive">Descriptive</option>
      </select>
    </label>
    <label>Difficulty
      <select name="difficulty">
        <option value="Easy">Easy</option>
        <option value="Medium">Medium</option>
        <option value="Hard">Hard</option>
      </select>
    </label>
    <label>Bloom Level
      <select name="bloom">
        <option value="Remember">Remember</option>
        <option value="Understand">Understand</option>
        <option value="Apply">Apply</option>
        <option value="Analyze">Analyze</option>
        <option value="Evaluate">Evaluate</option>
        <option value="Create">Create</option>
      </select>
    </label>
    <label>Tags (comma-separated)<input type="text" name="tags" /></label>
    <button type="button" class="small remove-section">Remove section</button>
  `;

  block.querySelector('.remove-section').addEventListener('click', () => {
    block.remove();
  });

  return block;
}

function getFieldValue(form, name) {
  const field = form.querySelector(`[name="${name}"]`);
  return field ? field.value.trim() : '';
}

function getCheckedValue(form, name) {
  const field = form.querySelector(`[name="${name}"]`);
  return field ? field.checked : false;
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(errorBody || res.statusText);
  }
  if (res.status === 204 || res.headers.get('Content-Length') === '0') {
    return null;
  }
  const text = await res.text();
  if (!text) {
    return null;
  }
  return JSON.parse(text);
}

async function loadStaging() {
  try {
    const drafts = await fetchJson('/api/questions/staging');
    stagingBody.innerHTML = '';
    drafts.forEach((draft) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${draft.subject}</td>
        <td>${draft.topic}</td>
        <td>${draft.questionText}</td>
        <td>${draft.type}</td>
        <td>
          <button class="small" data-action="edit" data-id="${draft.id}">Edit</button>
          <button class="small" data-action="regen" data-id="${draft.id}">Regenerate</button>
          <button class="small" data-action="commit" data-id="${draft.id}">Commit</button>
          <button class="small" data-action="delete" data-id="${draft.id}">Delete</button>
        </td>
      `;
      stagingBody.appendChild(row);
    });
  } catch (error) {
    showStatus(`Could not load staging: ${error.message}`, true);
  }
}

async function loadTemplates() {
  try {
    const templates = await fetchJson('/api/papers');
    templatesList.innerHTML = templates.map((template) => {
      const sections = template.sections.map((section) => `
        <li>${section.header} (${section.answerAny} of ${section.totalQuestions}, ${section.marksPerQuestion} marks)</li>
      `).join('');
      return `
        <div class="template-card">
          <h3>${template.title}</h3>
          <small>ID: ${template.id}</small>
          <p>${template.description || 'No description'}</p>
          <strong>Sections</strong>
          <ul>${sections}</ul>
          <label>Variants count<input type="number" min="1" value="3" id="variant-count-${template.id}" style="width:80px; margin-top:4px;" /></label>
          <div class="template-actions">
            <button class="small" data-template-id="${template.id}" data-action="variants">Generate Variants</button>
            <button class="small" data-template-id="${template.id}" data-action="build">Build Final Paper</button>
          </div>
          <div id="variant-result-${template.id}" style="margin-top:12px;"></div>
          <div id="builder-panel-${template.id}" class="builder-panel" style="margin-top:16px;"></div>
        </div>
      `;
    }).join('');
  } catch (error) {
    showStatus(`Could not load templates: ${error.message}`, true);
  }
}

function parseSectionForm(block) {
  const header = block.querySelector('[name="header"]').value.trim();
  return {
    header,
    answerAny: Number(block.querySelector('[name="answerAny"]').value) || 0,
    totalQuestions: Number(block.querySelector('[name="totalQuestions"]').value) || 0,
    marksPerQuestion: Number(block.querySelector('[name="marksPerQuestion"]').value) || 0,
    criteria: {
      subject: block.querySelector('[name="subject"]').value.trim() || undefined,
      topic: block.querySelector('[name="topic"]').value.trim() || undefined,
      type: block.querySelector('[name="type"]').value || undefined,
      difficulty: block.querySelector('[name="difficulty"]').value || undefined,
      bloom: block.querySelector('[name="bloom"]').value || undefined,
      tags: block.querySelector('[name="tags"]').value.split(',').map((tag) => tag.trim()).filter(Boolean)
    }
  };
}

function getTemplatePayload() {
  const form = document.getElementById('template-form');
  const payload = {
    title: getFieldValue(form, 'title'),
    description: getFieldValue(form, 'description'),
    sections: []
  };
  sectionsContainer.querySelectorAll('.section-block').forEach((block) => {
    payload.sections.push(parseSectionForm(block));
  });
  return payload;
}

async function handleGenerateSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const payload = {
    subject: getFieldValue(form, 'subject'),
    topic: getFieldValue(form, 'topic'),
    syllabus: getFieldValue(form, 'syllabus'),
    type: getFieldValue(form, 'type'),
    marks: Number(getFieldValue(form, 'marks')) || undefined,
    bloom: getFieldValue(form, 'bloom'),
    difficulty: getFieldValue(form, 'difficulty'),
    answersRequired: getCheckedValue(form, 'answersRequired'),
    count: Number(getFieldValue(form, 'count')),
    tags: getFieldValue(form, 'tags').split(',').map((tag) => tag.trim()).filter(Boolean)
  };

  try {
    await fetchJson('/api/questions/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    showStatus('Questions generated and staged successfully.');
    form.reset();
    loadStaging();
  } catch (error) {
    showStatus(`Error generating questions: ${error.message}`, true);
  }
}

async function handleTemplateSubmit(event) {
  event.preventDefault();
  const payload = getTemplatePayload();

  if (!payload.sections.length) {
    showStatus('Add at least one section before saving the template.', true);
    return;
  }

  try {
    await fetchJson('/api/papers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    showStatus('Template created successfully.');
    document.getElementById('template-form').reset();
    sectionsContainer.innerHTML = '';
    addSection();
    loadTemplates();
  } catch (error) {
    showStatus(`Error creating template: ${error.message}`, true);
  }
}

async function handleTemplatesClick(event) {
  const button = event.target.closest('button[data-template-id]');
  if (!button) return;
  const templateId = button.dataset.templateId;
  const action = button.dataset.action;

  try {
    if (action === 'variants') {
      const countInput = document.getElementById(`variant-count-${templateId}`);
      const count = Number(countInput?.value) || 3;
      const variants = await fetchJson(`/api/papers/${templateId}/variants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variants: count })
      });
      const resultEl = document.getElementById(`variant-result-${templateId}`);
      resultEl.innerHTML = `<strong>Generated ${variants.length} variant(s).</strong>`;
      showStatus(`Generated ${variants.length} paper variants.`);
    } else if (action === 'build') {
      await loadBuilderPanel(templateId);
    } else if (action === 'export') {
      await exportPaper(templateId);
    }
  } catch (error) {
    showStatus(`Error: ${error.message}`, true);
  }
}

async function loadBuilderPanel(templateId) {
  const panel = document.getElementById(`builder-panel-${templateId}`);
  if (!panel) return;
  panel.innerHTML = '<p>Loading questions for selection...</p>';

  try {
    const template = await fetchJson(`/api/papers/${templateId}/candidates`);
    panel.innerHTML = renderBuilderPanel(template);
  } catch (error) {
    panel.innerHTML = `<p style="color:#991b1b;">Could not load builder panel: ${error.message}</p>`;
    showStatus(`Could not load builder panel: ${error.message}`, true);
  }
}

function renderBuilderPanel(template) {
  if (!template.sections || !template.sections.length) {
    return '<p>No sections available for this template.</p>';
  }

  const sectionsHtml = template.sections.map((section) => {
    const questionRows = section.questions.map((question, index) => {
      const checked = index < section.totalQuestions ? 'checked' : '';
      return `
        <li class="question-row">
          <label>
            <input type="checkbox" data-section-id="${section.sectionId}" value="${question.id}" ${checked} />
            <strong>${question.subject} / ${question.topic}</strong> — ${question.questionText}
          </label>
        </li>
      `;
    }).join('');

    return `
      <div class="builder-section" data-section-id="${section.sectionId}" data-total="${section.totalQuestions}">
        <h4>${section.header}</h4>
        <p>${section.answerAny} of ${section.totalQuestions} questions, ${section.marksPerQuestion} marks each.</p>
        <ul class="question-list">${questionRows}</ul>
      </div>
    `;
  }).join('');

  return `
    <div class="builder-summary">
      <h4>Manual Question Selection</h4>
      <p>Select the exact questions you want to include in the final paper.</p>
    </div>
    ${sectionsHtml}
    <button class="small" data-template-id="${template.id}" data-action="export">Export Final Paper</button>
  `;
}

async function exportPaper(templateId) {
  const panel = document.getElementById(`builder-panel-${templateId}`);
  if (!panel) return;

  const sectionNodes = Array.from(panel.querySelectorAll('.builder-section'));
  const selections = sectionNodes.map((sectionEl) => {
    const sectionId = sectionEl.dataset.sectionId;
    const totalQuestions = Number(sectionEl.dataset.total) || 0;
    const selectedIds = Array.from(sectionEl.querySelectorAll('input[type="checkbox"]:checked')).map((input) => input.value);
    return { sectionId, questionIds: selectedIds, totalQuestions };
  });

  const invalid = selections.find((selection) => selection.questionIds.length !== selection.totalQuestions);
  if (invalid) {
    showStatus(`Each section must have exactly its required number of selected questions.`, true);
    return;
  }

  const payload = {
    selections: selections.map((selection) => ({ sectionId: selection.sectionId, questionIds: selection.questionIds }))
  };

  try {
    const paper = await fetchJson(`/api/papers/${templateId}/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    downloadPaperAsText(templateId, paper);
    showStatus('Final paper exported successfully.');
  } catch (error) {
    showStatus(`Could not export final paper: ${error.message}`, true);
  }
}

function downloadPaperAsText(templateId, paper) {
  const lines = [];
  lines.push(`Title: ${paper.title}`);
  if (paper.description) {
    lines.push(`Description: ${paper.description}`);
  }

  paper.sections.forEach((section, index) => {
    lines.push('');
    lines.push(`Section ${index + 1}: ${section.header}`);
    lines.push(`Answer any ${section.answerAny} of ${section.totalQuestions}, Marks per question: ${section.marksPerQuestion}`);
    section.questions.forEach((question, questionIndex) => {
      lines.push('');
      lines.push(`Q${questionIndex + 1}: ${question.questionText}`);
      if (question.answersRequired && question.answer) {
        lines.push(`Answer: ${question.answer}`);
      }
    });
  });

  const text = lines.join('\n');
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${paper.title.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'paper'}.txt`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function handleStagingClick(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const draftId = button.dataset.id;
  const action = button.dataset.action;

  try {
    if (action === 'delete') {
      await fetchJson(`/api/questions/staging/${draftId}`, { method: 'DELETE' });
      showStatus('Draft deleted.');
    } else if (action === 'regen') {
      await fetchJson(`/api/questions/staging/${draftId}/regen`, { method: 'POST' });
      showStatus('Draft regenerated successfully.');
    } else if (action === 'commit') {
      await fetchJson(`/api/questions/staging/${draftId}/commit`, { method: 'POST' });
      showStatus('Draft committed to permanent bank.');
    } else if (action === 'edit') {
      const questionText = prompt('Edit question text:');
      if (questionText === null) return;
      const answer = prompt('Edit answer (or leave blank):');
      const updateBody = { questionText, answer };
      await fetchJson(`/api/questions/staging/${draftId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateBody)
      });
      showStatus('Draft updated.');
    }
    loadStaging();
  } catch (error) {
    showStatus(`Action failed: ${error.message}`, true);
  }
}

function addSection() {
  const index = sectionsContainer.querySelectorAll('.section-block').length;
  sectionsContainer.appendChild(createSectionBlock(index));
}

function init() {
  tabs.generate.addEventListener('click', () => activateTab('generate'));
  tabs.papers.addEventListener('click', () => activateTab('papers'));
  document.getElementById('generate-form').addEventListener('submit', handleGenerateSubmit);
  document.getElementById('template-form').addEventListener('submit', handleTemplateSubmit);
  document.getElementById('add-section').addEventListener('click', addSection);
  templatesList.addEventListener('click', handleTemplatesClick);
  stagingBody.addEventListener('click', handleStagingClick);

  addSection();
  loadStaging();
  loadTemplates();
}

init();
