let formInputs = {};
let active = false;
let submitting = false;
let categories = [];
let activeCategory = null;
let allInputs = [];
let pageTurning = false;

const wrapper = document.querySelector('.main-wrapper');

const escapeHtml = (value = '') => String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

const attr = (value = '') => escapeHtml(value);

const slug = (value = '') => String(value).toLowerCase().trim().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'general';

const setInputValue = (name, value) => {
    if (!name) return;
    formInputs[name] = value == null ? '' : String(value);
};

const asBool = (value) => value === true || value === 'true';

const getRequired = (item = {}) => asBool(item.isRequired) || asBool(item.required) ? 'required' : '';
const getDisabled = (item = {}) => asBool(item.disabled) ? 'disabled' : '';
const getReadOnly = (item = {}) => asBool(item.readOnly) || asBool(item.readonly) ? 'readonly' : '';

const getLimitAttrs = (item = {}) => {
    const attrs = [];

    if (item.min !== undefined && item.min !== null && item.min !== '') attrs.push(`min="${attr(item.min)}"`);
    if (item.max !== undefined && item.max !== null && item.max !== '') attrs.push(`max="${attr(item.max)}"`);
    if (item.step !== undefined && item.step !== null && item.step !== '') attrs.push(`step="${attr(item.step)}"`);
    if (item.maxLength !== undefined && item.maxLength !== null && item.maxLength !== '') attrs.push(`maxlength="${attr(item.maxLength)}"`);
    if (item.minLength !== undefined && item.minLength !== null && item.minLength !== '') attrs.push(`minlength="${attr(item.minLength)}"`);

    return attrs.join(' ');
};

const helper = (item = {}) => {
    const description = item.description || item.desc || item.help || item.helperText;
    return description ? `<div class="field-help">${escapeHtml(description)}</div>` : '';
};

const fieldWrap = (item, html) => `${html}${helper(item)}`;

const normalizeCategory = (category, index = 0) => {
    if (typeof category === 'string') {
        return { id: slug(category), label: category, order: index + 1 };
    }

    const id = slug(category.id || category.name || category.value || category.label || category.text || `page_${index + 1}`);

    return {
        id,
        label: category.label || category.text || category.title || id,
        description: category.description || category.desc || category.help || '',
        order: Number(category.order || index + 1),
        default: asBool(category.default)
    };
};

const getDeclaredCategories = (data = {}) => {
    const source = data.categories || data.categoryList || data.tabs;
    const declared = Array.isArray(source) ? source.map(normalizeCategory) : [];
    const byId = {};

    declared.forEach((category) => {
        byId[category.id] = category;
    });

    (Array.isArray(data.inputs) ? data.inputs : []).forEach((item) => {
        const raw = item.category || item.categoryId || item.page || item.tab;

        if (raw && !byId[slug(raw)]) {
            byId[slug(raw)] = {
                id: slug(raw),
                label: String(raw),
                description: '',
                order: 100 + Object.keys(byId).length
            };
        }

        if ((item.type === 'section' || item.type === 'category' || item.type === 'header') && !raw) {
            const id = slug(item.id || item.name || item.text || item.label || `section_${Object.keys(byId).length + 1}`);
            if (!byId[id]) {
                byId[id] = {
                    id,
                    label: item.text || item.label || item.title || id,
                    description: item.description || item.desc || '',
                    order: 100 + Object.keys(byId).length
                };
            }
        }
    });

    const list = Object.values(byId).sort((a, b) => a.order === b.order ? a.label.localeCompare(b.label) : a.order - b.order);

    if (list.length === 0) {
        list.push({
            id: 'general',
            label: 'General',
            description: '',
            order: 1,
            default: true
        });
    }

    return list;
};

const getItemCategory = (item = {}) => {
    const raw = item.category || item.categoryId || item.page || item.tab;
    if (raw) return slug(raw);

    if (item.type === 'section' || item.type === 'category' || item.type === 'header') {
        return slug(item.id || item.name || item.text || item.label || activeCategory || 'general');
    }

    return categories[0] ? categories[0].id : 'general';
};

const renderSection = (item = {}) => {
    const title = item.header || item.title || item.text || item.label || 'Section';
    const note = item.description || item.desc || item.help || '';
    return `
        <div class="section-row">
            <span class="section-flourish"></span>
            <span class="section-title">${escapeHtml(title)}</span>
            <span class="section-flourish"></span>
            ${note ? `<span class="section-note">${escapeHtml(note)}</span>` : ''}
        </div>
    `;
};

const renderDivider = () => `<div class="oldschool-divider"></div>`;
const renderSpacer = () => `<div class="oldschool-spacer"></div>`;

const renderTextInput = (item = {}) => {
    const text = item.text || item.label || '';
    const name = item.name || item.id || text;
    const value = item.default ?? '';
    setInputValue(name, value);

    return fieldWrap(item, `<input placeholder="${attr(text)}" data-label="${attr(text)}" type="text" class="form-control" name="${attr(name)}" value="${attr(value)}" ${getRequired(item)} ${getDisabled(item)} ${getReadOnly(item)} ${getLimitAttrs(item)} />`);
};

const renderPasswordInput = (item = {}) => {
    const text = item.text || item.label || '';
    const name = item.name || item.id || text;
    const value = item.default ?? '';
    setInputValue(name, value);

    return fieldWrap(item, `<input placeholder="${attr(text)}" data-label="${attr(text)}" type="password" class="form-control" name="${attr(name)}" value="${attr(value)}" ${getRequired(item)} ${getDisabled(item)} ${getReadOnly(item)} ${getLimitAttrs(item)} />`);
};

const renderNumberInput = (item = {}) => {
    const text = item.text || item.label || '';
    const name = item.name || item.id || text;
    const value = item.default ?? '';
    setInputValue(name, value);

    return fieldWrap(item, `<input placeholder="${attr(text)}" data-label="${attr(text)}" type="number" class="form-control" name="${attr(name)}" value="${attr(value)}" ${getRequired(item)} ${getDisabled(item)} ${getReadOnly(item)} ${getLimitAttrs(item)} />`);
};

const renderTextareaInput = (item = {}) => {
    const text = item.text || item.label || '';
    const name = item.name || item.id || text;
    const value = item.default ?? '';
    const rows = item.rows || 4;
    setInputValue(name, value);

    return fieldWrap(item, `<textarea placeholder="${attr(text)}" data-label="${attr(text)}" class="form-control textarea-control" name="${attr(name)}" rows="${attr(rows)}" ${getRequired(item)} ${getDisabled(item)} ${getReadOnly(item)} ${getLimitAttrs(item)}>${escapeHtml(value)}</textarea>`);
};

const renderRadioInput = (item = {}) => {
    const options = Array.isArray(item.options) ? item.options : [];
    const text = item.text || item.label || '';
    const name = item.name || item.id || text;
    const defaultValue = item.default ?? (options[0] && options[0].value) ?? '';
    setInputValue(name, defaultValue);

    let html = `<div class="form-input-group"><div class="form-group-title">${escapeHtml(text)}</div><div class="input-group">`;

    options.forEach((option, index) => {
        const value = option.value ?? option.text ?? index;
        const label = option.text ?? option.label ?? value;
        const checked = String(defaultValue) === String(value) || (!item.default && index === 0) ? 'checked' : '';
        const disabled = asBool(option.disabled) || asBool(item.disabled) ? 'disabled' : '';
        html += `<label for="radio_${attr(name)}_${index}"><input type="radio" id="radio_${attr(name)}_${index}" name="${attr(name)}" value="${attr(value)}" ${checked} ${disabled} /> ${escapeHtml(label)}</label>`;
    });

    html += '</div></div>';
    return fieldWrap(item, html);
};

const renderCheckboxInput = (item = {}) => {
    const options = Array.isArray(item.options) ? item.options : [];
    const text = item.text || item.label || '';

    let html = `<div class="form-input-group"><div class="form-group-title">${escapeHtml(text)}</div><div class="input-group-chk">`;

    options.forEach((option, index) => {
        const value = option.value ?? option.text ?? index;
        const label = option.text ?? option.label ?? value;
        const checked = option.checked ? 'checked' : '';
        const disabled = asBool(option.disabled) || asBool(item.disabled) ? 'disabled' : '';
        formInputs[value] = option.checked ? 'true' : 'false';
        html += `<label for="chk_${index}">${escapeHtml(label)} <input type="checkbox" id="chk_${index}" name="${attr(item.name || 'checkbox')}" value="${attr(value)}" ${checked} ${disabled} /></label>`;
    });

    html += '</div></div>';
    return fieldWrap(item, html);
};

const renderSelectInput = (item = {}) => {
    const options = Array.isArray(item.options) ? item.options : [];
    const text = item.text || item.label || '';
    const name = item.name || item.id || text;
    const defaultValue = item.default ?? (options[0] && (options[0].value ?? options[0].text)) ?? '';
    setInputValue(name, defaultValue);

    let html = `<div class="form-input-group option-list-wrap" data-list-name="${attr(name)}">`;
    html += `<div class="form-group-title">${escapeHtml(text)}</div>`;
    html += `<div class="option-list">`;

    options.forEach((option, index) => {
        const value = option.value ?? option.text ?? index;
        const label = option.text ?? option.label ?? value;
        const description = option.description || option.desc || option.help || '';
        const checked = String(defaultValue) === String(value) || (!item.default && index === 0) ? 'checked' : '';
        const disabled = asBool(option.disabled) || asBool(item.disabled) ? 'disabled' : '';

        html += `
            <label class="option-card ${disabled ? 'disabled' : ''}" for="list_${attr(name)}_${index}">
                <input type="radio" class="option-card-input" id="list_${attr(name)}_${index}" name="${attr(name)}" value="${attr(value)}" data-label="${attr(text)}" ${checked} ${disabled} ${getRequired(item)} />
                <span class="option-tick"></span>
                <span class="option-copy">
                    <span class="option-label">${escapeHtml(label)}</span>
                    ${description ? `<span class="option-description">${escapeHtml(description)}</span>` : ''}
                </span>
            </label>
        `;
    });

    html += `</div></div>`;
    return fieldWrap(item, html);
};

const renderListInput = (item = {}) => renderSelectInput(item);

const renderInput = (item = {}) => {
    switch (item.type) {
        case 'section':
        case 'category':
        case 'header':
            return renderSection(item);
        case 'divider':
            return renderDivider();
        case 'spacer':
            return renderSpacer();
        case 'text':
            return renderTextInput(item);
        case 'textarea':
            return renderTextareaInput(item);
        case 'password':
            return renderPasswordInput(item);
        case 'number':
            return renderNumberInput(item);
        case 'radio':
            return renderRadioInput(item);
        case 'select':
        case 'list':
        case 'optionlist':
        case 'option_list':
            return renderListInput(item);
        case 'checkbox':
            return renderCheckboxInput(item);
        case 'label':
            return `<div class="label">${escapeHtml(item.text || item.label || '')}</div>${helper(item)}`;
        default:
            return `<div class="label">${escapeHtml(item.text || item.label || '')}</div>${helper(item)}`;
    }
};

const updateInputValue = (target) => {
    if (!target || target.disabled) return;

    if (target.type === 'checkbox') {
        formInputs[target.value] = target.checked ? 'true' : 'false';
        return;
    }

    if (target.name) formInputs[target.name] = target.value;
};

const showValidation = (message = '') => {
    const box = document.getElementById('validation-message');
    if (!box) return;

    if (!message) {
        box.textContent = '';
        box.classList.remove('active');
        return;
    }

    box.textContent = message;
    box.classList.add('active');
};

const cleanLabel = (field) => field.dataset.label || field.getAttribute('placeholder') || field.getAttribute('title') || field.name || 'Field';

const validateForm = () => {
    const fields = [...wrapper.querySelectorAll('input, textarea')].filter((field) => !field.disabled);
    const checkedRadioGroups = {};

    for (const radio of wrapper.querySelectorAll('input[type="radio"]:checked')) {
        if (radio.name) checkedRadioGroups[radio.name] = true;
    }

    for (const field of fields) {
        const label = cleanLabel(field);
        const value = String(field.value ?? '').trim();

        if (field.type === 'radio' && field.required && !checkedRadioGroups[field.name]) {
            showValidation(`${label} is required.`);
            field.focus();
            return false;
        }

        if (field.required && field.type !== 'radio' && value === '') {
            showValidation(`${label} is required.`);
            field.focus();
            return false;
        }

        if (field.type === 'number' && value !== '') {
            const numberValue = Number(value);
            const min = field.getAttribute('min');
            const max = field.getAttribute('max');

            if (min !== null && numberValue < Number(min)) {
                showValidation(`${label} must be at least ${min}.`);
                field.focus();
                return false;
            }

            if (max !== null && numberValue > Number(max)) {
                showValidation(`${label} must be ${max} or lower.`);
                field.focus();
                return false;
            }
        }

        const maxLength = field.getAttribute('maxlength');
        if (maxLength !== null && value.length > Number(maxLength)) {
            showValidation(`${label} must be ${maxLength} characters or less.`);
            field.focus();
            return false;
        }

        const minLength = field.getAttribute('minlength');
        if (minLength !== null && value.length < Number(minLength)) {
            showValidation(`${label} must be at least ${minLength} characters.`);
            field.focus();
            return false;
        }
    }

    showValidation('');
    return true;
};

const setSubmitLocked = (locked) => {
    submitting = locked;
    const button = document.getElementById('submit');
    if (!button) return;

    if (locked) {
        button.dataset.originalText = button.textContent;
        button.textContent = 'Submitting';
        button.disabled = true;
        button.classList.add('locked');
    } else {
        button.textContent = button.dataset.originalText || 'Submit';
        button.disabled = false;
        button.classList.remove('locked');
    }
};

const renderCategoryTabs = () => categories.map((category) => `
    <button type="button" class="book-tab ${category.id === activeCategory ? 'active' : ''}" data-category="${attr(category.id)}">
        <span>${escapeHtml(category.label)}</span>
    </button>
`).join('');

const renderActivePage = () => {
    const category = categories.find((entry) => entry.id === activeCategory) || categories[0];
    const pageInputs = allInputs.filter((item) => getItemCategory(item) === activeCategory);

    return `
        <div class="page-title">
            <span>${escapeHtml(category ? category.label : 'General')}</span>
            ${category && category.description ? `<small>${escapeHtml(category.description)}</small>` : ''}
        </div>
        ${pageInputs.length > 0 ? pageInputs.map(renderInput).join('') : `<div class="label">No fields on this page.</div>`}
    `;
};

const switchCategory = (categoryId) => {
    if (pageTurning || categoryId === activeCategory) return;

    activeCategory = categoryId;
    const page = document.querySelector('.book-page');
    const tabs = document.querySelector('.book-tabs');

    if (!page || !tabs) return;

    pageTurning = true;
    page.classList.remove('turn-in');
    page.classList.add('turn-out');

    setTimeout(() => {
        page.innerHTML = renderActivePage();
        page.classList.remove('turn-out');
        page.classList.add('turn-in');
        tabs.innerHTML = renderCategoryTabs();
        bindCategoryTabs();
        pageTurning = false;

        const firstInput = page.querySelector('input:not([disabled]):not([readonly]), textarea:not([disabled]):not([readonly])');
        if (firstInput) firstInput.focus();
    }, 155);
};

const bindCategoryTabs = () => {
    wrapper.querySelectorAll('.book-tab').forEach((tab) => {
        tab.addEventListener('click', () => switchCategory(tab.dataset.category));
    });
};

const closeMenu = async (sendClose = true) => {
    wrapper.classList.remove('active');

    setTimeout(() => {
        wrapper.innerHTML = '';
        wrapper.style.display = 'none';
        wrapper.setAttribute('aria-hidden', 'true');
        formInputs = {};
        categories = [];
        activeCategory = null;
        allInputs = [];
        submitting = false;
        pageTurning = false;
    }, 150);

    active = false;

    if (sendClose) {
        await fetch(`https://${GetParentResourceName()}/closeMenu`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({})
        });
    }
};

const submitData = async () => {
    if (!active || submitting) return;
    if (!validateForm()) return;

    setSubmitLocked(true);

    try {
        await fetch(`https://${GetParentResourceName()}/buttonSubmit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({ data: formInputs })
        });

        closeMenu(false);
    } catch (error) {
        showValidation('Submit failed. Try again.');
        setSubmitLocked(false);
    }
};

const openMenu = (data = {}) => {
    if (!data || !Array.isArray(data.inputs)) return;

    formInputs = {};
    submitting = false;
    active = true;
    allInputs = data.inputs;
    categories = getDeclaredCategories(data);

    const defaultCategory = categories.find((category) => category.default) || categories[0];
    activeCategory = defaultCategory.id;

    const html = [
        `<form id="node7-input-form">`,
        `<div class="book-spine"><span></span><span></span><span></span></div>`,
        `<div class="book-tabs">${renderCategoryTabs()}</div>`,
        `<div class="book-content">`,
            `<div class="book-left">`,
                `<div class="book-title">${escapeHtml(data.header || 'Details')}</div>`,
                `<div class="book-note">Use the page tabs to move between form categories.</div>`,
                `<div id="validation-message" class="validation-message"></div>`,
            `</div>`,
            `<div class="book-page turn-in">${renderActivePage()}</div>`,
        `</div>`,
        `<div class="footer"><button type="submit" class="btn btn-success" id="submit">${escapeHtml(data.submitText || 'Submit')}</button></div>`,
        `</form>`
    ].join('');

    wrapper.innerHTML = html;
    wrapper.style.display = 'block';
    wrapper.setAttribute('aria-hidden', 'false');

    const form = document.getElementById('node7-input-form');
    form.addEventListener('change', (event) => updateInputValue(event.target));
    form.addEventListener('input', (event) => updateInputValue(event.target));
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        submitData();
    });

    bindCategoryTabs();

    requestAnimationFrame(() => wrapper.classList.add('active'));

    const firstInput = wrapper.querySelector('.book-page input:not([disabled]):not([readonly]), .book-page textarea:not([disabled]):not([readonly]), .book-page select:not([disabled]), button:not([disabled])');
    if (firstInput) setTimeout(() => firstInput.focus(), 50);
};

const setStyle = (style = 'book') => {
    const stylesheet = document.getElementById('node7-input-style');
    if (stylesheet) stylesheet.href = `./styles/${style}.css`;
};

window.addEventListener('message', (event) => {
    const payload = event.data || {};

    switch (payload.action) {
        case 'SET_STYLE':
            setStyle(payload.data || 'book');
            break;
        case 'OPEN_MENU':
            openMenu(payload.data || {});
            break;
        case 'CLOSE_MENU':
            closeMenu(false);
            break;
        default:
            break;
    }
});

document.addEventListener('keydown', (event) => {
    if (!active) return;

    if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
    }

    if (event.key === 'Enter' && event.ctrlKey) {
        event.preventDefault();
        submitData();
    }

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();

        const currentIndex = categories.findIndex((category) => category.id === activeCategory);
        if (currentIndex < 0) return;

        const direction = event.key === 'ArrowRight' ? 1 : -1;
        const nextIndex = (currentIndex + direction + categories.length) % categories.length;
        switchCategory(categories[nextIndex].id);
    }
});
