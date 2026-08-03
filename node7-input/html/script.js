let formInputs = Object.create(null);
let active = false;
let submitting = false;
let categories = [];
let activeCategory = null;
let allInputs = [];
let pageTurning = false;
let visitedCategories = new Set();
let requireCategoryReview = true;
let showPageNavigation = true;
let imageConfig = {
    enabled: true,
    resource: 'node7-inventory',
    path: 'html/images',
    extension: 'png'
};
let submitLabel = 'Submit';
let transitionTimer = null;
let closeTimer = null;

const wrapper = document.querySelector('.main-wrapper');
const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

const escapeHtml = (value = '') => String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

const attr = (value = '') => escapeHtml(value);
const slug = (value = '') => String(value).toLowerCase().trim().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'general';
const asBool = (value) => value === true || value === 'true' || value === 1 || value === '1';
const getType = (item = {}) => String(item.type || 'label').toLowerCase();
const getName = (item = {}) => item.name || item.id || item.text || item.label || '';

const setInputValue = (name, value) => {
    if (!name) return;
    formInputs[name] = value == null ? '' : String(value);
};

const ensureInputValue = (name, fallback = '') => {
    if (!name) return fallback == null ? '' : String(fallback);
    if (!hasOwn(formInputs, name)) setInputValue(name, fallback);
    return formInputs[name];
};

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
        return { id: slug(category), label: category, order: index + 1, default: index === 0 };
    }

    category = category || {};
    const id = slug(category.id || category.name || category.value || category.label || category.text || `page_${index + 1}`);

    return {
        id,
        label: category.label || category.text || category.title || id,
        description: category.description || category.desc || category.help || '',
        order: Number(category.order ?? index + 1),
        default: asBool(category.default),
        image: category.image || category.icon || ''
    };
};

const getDeclaredCategories = (data = {}) => {
    const source = data.categories || data.categoryList || data.tabs;
    const declared = Array.isArray(source) ? source.map(normalizeCategory) : [];
    const byId = Object.create(null);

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
                order: 100 + Object.keys(byId).length,
                default: false,
                image: ''
            };
        }

        if (['section', 'category', 'header'].includes(getType(item)) && !raw) {
            const id = slug(item.id || item.name || item.text || item.label || `section_${Object.keys(byId).length + 1}`);
            if (!byId[id]) {
                byId[id] = {
                    id,
                    label: item.text || item.label || item.title || id,
                    description: item.description || item.desc || '',
                    order: 100 + Object.keys(byId).length,
                    default: false,
                    image: item.image || item.icon || ''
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
            default: true,
            image: ''
        });
    }

    return list;
};

const getItemCategory = (item = {}) => {
    const raw = item.category || item.categoryId || item.page || item.tab;
    if (raw) return slug(raw);

    if (['section', 'category', 'header'].includes(getType(item))) {
        return slug(item.id || item.name || item.text || item.label || activeCategory || 'general');
    }

    return categories[0] ? categories[0].id : 'general';
};

const getImageCandidate = (source = {}) => source.image
    ?? source.itemImage
    ?? source.item_image
    ?? source.imageName
    ?? source.image_name
    ?? source.icon
    ?? source.thumbnail
    ?? source.item
    ?? source.itemName
    ?? source.item_name
    ?? '';

const withExtension = (value, extension) => {
    const file = String(value || '').trim();
    if (!file || /\.[a-z0-9]{2,5}(?:[?#].*)?$/i.test(file)) return file;
    const suffix = String(extension || 'png').replace(/^\./, '');
    return suffix ? `${file}.${suffix}` : file;
};

const encodePath = (value) => String(value || '')
    .split('/')
    .filter((segment) => segment !== '')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

const resolveImage = (source = {}) => {
    const candidate = getImageCandidate(source);
    if (candidate === false || candidate === null || candidate === undefined) return '';

    let raw = String(candidate).trim();
    if (!raw) return '';

    if (/^(?:https?:|data:|blob:|nui:)/i.test(raw)) return raw;
    if (imageConfig.enabled === false && !source.imageResource && !source.image_resource) return '';

    const resource = String(source.imageResource || source.image_resource || imageConfig.resource || 'node7-inventory').trim();
    let path = String(source.imagePath || source.image_path || imageConfig.path || 'html/images').trim().replace(/^\/+|\/+$/g, '');
    const extension = source.imageExtension || source.image_extension || imageConfig.extension || 'png';

    raw = raw.replace(/^\/+/, '');
    raw = withExtension(raw, extension);

    if (raw.startsWith('html/')) path = '';
    const fullPath = [path, raw].filter(Boolean).join('/');

    if (!resource || !fullPath) return '';
    return `https://cfx-nui-${encodeURIComponent(resource)}/${encodePath(fullPath)}`;
};

const renderImage = (source = {}, className = 'option-image-frame') => {
    const url = resolveImage(source);
    if (!url) return '';

    const label = source.imageAlt || source.image_alt || source.text || source.label || source.item || source.itemName || 'Item';
    return `
        <span class="${attr(className)}">
            <img src="${attr(url)}" alt="${attr(label)}" loading="lazy" draggable="false" />
        </span>
    `;
};

const renderOptionMeta = (option = {}) => {
    const entries = [];
    const price = option.price ?? option.cost;
    const stock = option.stock ?? option.available;
    const amount = option.amount ?? option.quantity;
    const badge = option.badge ?? option.tag;

    if (price !== undefined && price !== null && price !== '') entries.push(String(price));
    if (amount !== undefined && amount !== null && amount !== '') entries.push(`x${amount}`);
    if (stock !== undefined && stock !== null && stock !== '') entries.push(`${stock} available`);
    if (badge !== undefined && badge !== null && badge !== '') entries.push(String(badge));

    return entries.length > 0
        ? `<span class="option-meta">${entries.map((entry) => `<small>${escapeHtml(entry)}</small>`).join('')}</span>`
        : '';
};

const initializeFormState = () => {
    formInputs = Object.create(null);

    allInputs.forEach((item) => {
        const type = getType(item);
        const name = getName(item);
        const options = Array.isArray(item.options) ? item.options : [];

        if (type === 'checkbox' || type === 'toggle' || type === 'multicheck') {
            options.forEach((option, index) => {
                const value = option.value ?? option.text ?? option.label ?? index;
                formInputs[String(value)] = asBool(option.checked) ? 'true' : 'false';
            });
            return;
        }

        if (['radio', 'select', 'list', 'optionlist', 'option_list', 'itemlist', 'shoplist', 'products'].includes(type)) {
            const fallback = options[0] ? (options[0].value ?? options[0].text ?? options[0].label ?? '') : '';
            setInputValue(name, item.default ?? fallback);
            return;
        }

        if (['text', 'textarea', 'password', 'number', 'email', 'tel', 'date', 'time'].includes(type)) {
            setInputValue(name, item.default ?? '');
        }
    });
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

const renderDivider = () => '<div class="oldschool-divider"></div>';
const renderSpacer = () => '<div class="oldschool-spacer"></div>';

const renderBasicInput = (item = {}, type = 'text') => {
    const text = item.text || item.label || '';
    const name = getName(item);
    const value = ensureInputValue(name, item.default ?? '');

    return fieldWrap(item, `<input placeholder="${attr(text)}" data-label="${attr(text)}" type="${attr(type)}" class="form-control" name="${attr(name)}" value="${attr(value)}" ${getRequired(item)} ${getDisabled(item)} ${getReadOnly(item)} ${getLimitAttrs(item)} />`);
};

const renderTextInput = (item = {}) => renderBasicInput(item, 'text');
const renderPasswordInput = (item = {}) => renderBasicInput(item, 'password');
const renderNumberInput = (item = {}) => renderBasicInput(item, 'number');
const renderEmailInput = (item = {}) => renderBasicInput(item, 'email');
const renderTelephoneInput = (item = {}) => renderBasicInput(item, 'tel');
const renderDateInput = (item = {}) => renderBasicInput(item, 'date');
const renderTimeInput = (item = {}) => renderBasicInput(item, 'time');

const renderTextareaInput = (item = {}) => {
    const text = item.text || item.label || '';
    const name = getName(item);
    const value = ensureInputValue(name, item.default ?? '');
    const rows = item.rows || 4;

    return fieldWrap(item, `<textarea placeholder="${attr(text)}" data-label="${attr(text)}" class="form-control textarea-control" name="${attr(name)}" rows="${attr(rows)}" ${getRequired(item)} ${getDisabled(item)} ${getReadOnly(item)} ${getLimitAttrs(item)}>${escapeHtml(value)}</textarea>`);
};

const renderChoiceCard = ({ option, item, index, inputType, name, selected, multiple = false }) => {
    const value = option.value ?? option.text ?? option.label ?? index;
    const label = option.text ?? option.label ?? value;
    const description = option.description || option.desc || option.help || '';
    const disabled = asBool(option.disabled) || asBool(item.disabled);
    const id = `${inputType}_${slug(name)}_${index}`;
    const image = renderImage(option);
    const hasImage = image !== '';

    return `
        <label class="option-card ${hasImage ? 'has-image' : ''} ${disabled ? 'disabled' : ''}" for="${attr(id)}">
            <input
                type="${multiple ? 'checkbox' : 'radio'}"
                class="option-card-input"
                id="${attr(id)}"
                name="${attr(name)}"
                value="${attr(value)}"
                data-label="${attr(item.text || item.label || name)}"
                ${selected ? 'checked' : ''}
                ${disabled ? 'disabled' : ''}
            />
            <span class="option-tick"></span>
            ${image}
            <span class="option-copy">
                <span class="option-label">${escapeHtml(label)}</span>
                ${description ? `<span class="option-description">${escapeHtml(description)}</span>` : ''}
                ${renderOptionMeta(option)}
            </span>
        </label>
    `;
};

const renderRadioInput = (item = {}) => {
    const options = Array.isArray(item.options) ? item.options : [];
    const text = item.text || item.label || '';
    const name = getName(item);
    const fallback = options[0] ? (options[0].value ?? options[0].text ?? options[0].label ?? '') : '';
    const selectedValue = ensureInputValue(name, item.default ?? fallback);

    const cards = options.map((option, index) => {
        const value = option.value ?? option.text ?? option.label ?? index;
        return renderChoiceCard({
            option,
            item,
            index,
            inputType: 'radio',
            name,
            selected: String(selectedValue) === String(value),
            multiple: false
        });
    }).join('');

    return fieldWrap(item, `
        <div class="form-input-group option-list-wrap">
            <div class="form-group-title">${escapeHtml(text)}</div>
            <div class="option-list">${cards}</div>
        </div>
    `);
};

const renderCheckboxInput = (item = {}) => {
    const options = Array.isArray(item.options) ? item.options : [];
    const text = item.text || item.label || '';
    const name = getName(item) || 'checkbox';

    const cards = options.map((option, index) => {
        const value = option.value ?? option.text ?? option.label ?? index;
        const selected = asBool(ensureInputValue(String(value), asBool(option.checked) ? 'true' : 'false'));

        return renderChoiceCard({
            option,
            item,
            index,
            inputType: 'checkbox',
            name,
            selected,
            multiple: true
        });
    }).join('');

    return fieldWrap(item, `
        <div class="form-input-group option-list-wrap">
            <div class="form-group-title">${escapeHtml(text)}</div>
            <div class="option-list">${cards}</div>
        </div>
    `);
};

const renderSelectInput = (item = {}) => {
    const options = Array.isArray(item.options) ? item.options : [];
    const text = item.text || item.label || '';
    const name = getName(item);
    const fallback = options[0] ? (options[0].value ?? options[0].text ?? options[0].label ?? '') : '';
    const selectedValue = ensureInputValue(name, item.default ?? fallback);

    const cards = options.map((option, index) => {
        const value = option.value ?? option.text ?? option.label ?? index;
        return renderChoiceCard({
            option,
            item,
            index,
            inputType: 'list',
            name,
            selected: String(selectedValue) === String(value),
            multiple: false
        });
    }).join('');

    return fieldWrap(item, `
        <div class="form-input-group option-list-wrap" data-list-name="${attr(name)}">
            <div class="form-group-title">${escapeHtml(text)}</div>
            <div class="option-list">${cards}</div>
        </div>
    `);
};

const renderImagePreview = (item = {}) => {
    const image = renderImage(item, 'item-preview-image');
    const title = item.text || item.label || item.itemLabel || item.item || '';
    const description = item.description || item.desc || item.help || '';

    return `
        <div class="item-preview-card ${image ? 'has-image' : ''}">
            ${image}
            <span class="item-preview-copy">
                ${title ? `<strong>${escapeHtml(title)}</strong>` : ''}
                ${description ? `<small>${escapeHtml(description)}</small>` : ''}
            </span>
        </div>
    `;
};

const renderInput = (item = {}) => {
    switch (getType(item)) {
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
        case 'email':
            return renderEmailInput(item);
        case 'tel':
        case 'telephone':
            return renderTelephoneInput(item);
        case 'date':
            return renderDateInput(item);
        case 'time':
            return renderTimeInput(item);
        case 'radio':
            return renderRadioInput(item);
        case 'select':
        case 'list':
        case 'optionlist':
        case 'option_list':
        case 'itemlist':
        case 'shoplist':
        case 'products':
            return renderSelectInput(item);
        case 'checkbox':
        case 'toggle':
        case 'multicheck':
            return renderCheckboxInput(item);
        case 'image':
        case 'item':
        case 'itemcard':
        case 'item-preview':
        case 'product':
            return renderImagePreview(item);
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
    } else if (target.name) {
        formInputs[target.name] = target.value;
    }

    showValidation('');
};

const showValidation = (message = '') => {
    const box = document.getElementById('validation-message');
    if (!box) return;

    box.textContent = message;
    box.classList.toggle('active', Boolean(message));
};

const itemLabel = (item = {}) => item.text || item.label || item.title || item.name || 'Field';
const isBlank = (value) => String(value ?? '').trim() === '';

const validateData = () => {
    for (const item of allInputs) {
        if (asBool(item.disabled)) continue;

        const type = getType(item);
        const required = asBool(item.required) || asBool(item.isRequired);
        const name = getName(item);
        const label = itemLabel(item);

        if (['text', 'textarea', 'password', 'email', 'tel', 'telephone', 'date', 'time', 'number'].includes(type)) {
            const value = ensureInputValue(name, item.default ?? '');

            if (required && isBlank(value)) {
                return { valid: false, item, message: `${label} is required.` };
            }

            if (!isBlank(value) && type === 'number') {
                const numberValue = Number(value);
                if (!Number.isFinite(numberValue)) {
                    return { valid: false, item, message: `${label} must be a valid number.` };
                }
                if (item.min !== undefined && item.min !== null && numberValue < Number(item.min)) {
                    return { valid: false, item, message: `${label} must be at least ${item.min}.` };
                }
                if (item.max !== undefined && item.max !== null && numberValue > Number(item.max)) {
                    return { valid: false, item, message: `${label} must be ${item.max} or lower.` };
                }
            }

            const length = String(value).length;
            if (!isBlank(value) && item.minLength !== undefined && item.minLength !== null && length < Number(item.minLength)) {
                return { valid: false, item, message: `${label} must be at least ${item.minLength} characters.` };
            }
            if (item.maxLength !== undefined && item.maxLength !== null && length > Number(item.maxLength)) {
                return { valid: false, item, message: `${label} must be ${item.maxLength} characters or less.` };
            }
        }

        if (['radio', 'select', 'list', 'optionlist', 'option_list', 'itemlist', 'shoplist', 'products'].includes(type)) {
            const value = ensureInputValue(name, item.default ?? '');
            if (required && isBlank(value)) {
                return { valid: false, item, message: `${label} is required.` };
            }
        }

        if (['checkbox', 'toggle', 'multicheck'].includes(type) && required) {
            const options = Array.isArray(item.options) ? item.options : [];
            const anyChecked = options.some((option, index) => {
                const value = String(option.value ?? option.text ?? option.label ?? index);
                return asBool(formInputs[value]);
            });

            if (!anyChecked) {
                return { valid: false, item, message: `${label} requires at least one choice.` };
            }
        }
    }

    return { valid: true };
};

const reviewComplete = () => !requireCategoryReview || categories.every((category) => visitedCategories.has(category.id));

const renderCategoryTabs = () => categories.map((category) => {
    const activeClass = category.id === activeCategory ? 'active' : '';
    const reviewedClass = visitedCategories.has(category.id) ? 'reviewed' : '';
    return `
        <button type="button" class="book-tab ${activeClass} ${reviewedClass}" data-category="${attr(category.id)}" aria-label="${attr(category.label)}">
            <span>${escapeHtml(category.label)}</span>
        </button>
    `;
}).join('');

const renderActivePage = () => {
    const category = categories.find((entry) => entry.id === activeCategory) || categories[0];
    const pageInputs = allInputs.filter((item) => getItemCategory(item) === activeCategory);

    return `
        <div class="page-title">
            <span>${escapeHtml(category ? category.label : 'General')}</span>
            ${category && category.description ? `<small>${escapeHtml(category.description)}</small>` : ''}
        </div>
        ${pageInputs.length > 0 ? pageInputs.map(renderInput).join('') : '<div class="label">No fields on this page.</div>'}
    `;
};

const getFirstUnreviewedCategory = () => categories.find((category) => !visitedCategories.has(category.id));

const updateReviewControls = () => {
    const currentIndex = categories.findIndex((category) => category.id === activeCategory);
    const reviewedCount = categories.filter((category) => visitedCategories.has(category.id)).length;
    const complete = reviewComplete();

    wrapper.querySelectorAll('.book-tab').forEach((tab) => {
        tab.classList.toggle('active', tab.dataset.category === activeCategory);
        tab.classList.toggle('reviewed', visitedCategories.has(tab.dataset.category));
    });

    const status = document.getElementById('review-status');
    if (status) {
        status.textContent = !requireCategoryReview
            ? 'Ready to submit'
            : (complete
                ? `All ${categories.length} pages reviewed`
                : `Reviewed ${reviewedCount} of ${categories.length} pages`);
        status.classList.toggle('complete', complete);
    }

    const previous = document.getElementById('previous-page');
    if (previous) {
        previous.disabled = currentIndex <= 0 || pageTurning;
        previous.hidden = !showPageNavigation || categories.length <= 1;
    }

    const next = document.getElementById('next-page');
    if (next) {
        const hasSequentialNext = currentIndex >= 0 && currentIndex < categories.length - 1;
        const missing = getFirstUnreviewedCategory();
        next.hidden = !showPageNavigation
            || categories.length <= 1
            || (requireCategoryReview ? complete : !hasSequentialNext);
        next.disabled = pageTurning;
        next.textContent = hasSequentialNext ? 'Next Page' : (missing ? 'Review Missing Page' : 'Next Page');
    }

    const submit = document.getElementById('submit');
    if (submit) {
        submit.hidden = !complete;
        submit.disabled = submitting;
        submit.textContent = submitting ? 'Submitting' : submitLabel;
        submit.classList.toggle('locked', submitting);
    }
};

const focusFirstInput = () => {
    const page = wrapper.querySelector('.book-page');
    if (!page) return;
    const firstInput = page.querySelector('input:not([disabled]):not([readonly]), textarea:not([disabled]):not([readonly])');
    if (firstInput) firstInput.focus();
};

const switchCategory = (categoryId) => {
    const target = categories.find((category) => category.id === categoryId);
    if (!target || pageTurning || target.id === activeCategory) return;

    activeCategory = target.id;
    visitedCategories.add(target.id);

    const page = wrapper.querySelector('.book-page');
    if (!page) return;

    pageTurning = true;
    updateReviewControls();
    page.classList.remove('turn-in');
    page.classList.add('turn-out');

    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => {
        page.innerHTML = renderActivePage();
        page.scrollTop = 0;
        page.classList.remove('turn-out');
        page.classList.add('turn-in');
        pageTurning = false;
        updateReviewControls();
        focusFirstInput();
    }, 140);
};

const revealValidationItem = (item) => {
    if (!item) return;
    const categoryId = getItemCategory(item);
    const changedPage = Boolean(categoryId && categoryId !== activeCategory);
    if (changedPage) switchCategory(categoryId);

    const name = getName(item);
    if (!name) return;

    setTimeout(() => {
        const fields = [...wrapper.querySelectorAll('[name]')];
        const field = fields.find((entry) => entry.name === String(name));
        if (field) field.focus();
    }, changedPage ? 180 : 0);
};

const setSubmitLocked = (locked) => {
    submitting = locked;
    updateReviewControls();
};

const postNui = async (endpoint, payload = {}) => {
    const response = await fetch(`https://${GetParentResourceName()}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(payload)
    });

    if (!response.ok) throw new Error(`${endpoint} failed with status ${response.status}`);
    return response;
};

const resetState = () => {
    wrapper.innerHTML = '';
    wrapper.style.display = 'none';
    wrapper.setAttribute('aria-hidden', 'true');
    formInputs = Object.create(null);
    categories = [];
    activeCategory = null;
    allInputs = [];
    submitting = false;
    pageTurning = false;
    visitedCategories = new Set();
    requireCategoryReview = true;
    showPageNavigation = true;
    submitLabel = 'Submit';
};

const closeMenu = async (sendClose = true) => {
    if (!active && !sendClose) return;

    active = false;
    clearTimeout(transitionTimer);
    clearTimeout(closeTimer);
    wrapper.classList.remove('active');

    closeTimer = setTimeout(resetState, 150);

    if (sendClose) {
        try {
            await postNui('closeMenu', {});
        } catch (_) {
            resetState();
        }
    }
};

const submitData = async () => {
    if (!active || submitting) return;

    if (!reviewComplete()) {
        showValidation('Review every category before submitting.');
        const missing = getFirstUnreviewedCategory();
        if (missing) switchCategory(missing.id);
        return;
    }

    const validation = validateData();
    if (!validation.valid) {
        showValidation(validation.message);
        revealValidationItem(validation.item);
        return;
    }

    setSubmitLocked(true);

    try {
        await postNui('buttonSubmit', { data: formInputs });
        closeMenu(false);
    } catch (_) {
        showValidation('Submit failed. Try again.');
        setSubmitLocked(false);
    }
};

const openMenu = (data = {}) => {
    if (!data || !Array.isArray(data.inputs)) return;

    clearTimeout(closeTimer);
    clearTimeout(transitionTimer);

    active = true;
    submitting = false;
    pageTurning = false;
    allInputs = data.inputs;
    categories = getDeclaredCategories(data);
    requireCategoryReview = data.requireCategoryReview !== false;
    showPageNavigation = data.showPageNavigation !== false;
    submitLabel = String(data.submitText || 'Submit');
    imageConfig = {
        enabled: data.imageConfig?.enabled !== false,
        resource: data.imageConfig?.resource || 'node7-inventory',
        path: data.imageConfig?.path || 'html/images',
        extension: data.imageConfig?.extension || 'png'
    };

    initializeFormState();

    const defaultCategory = categories.find((category) => category.default) || categories[0];
    activeCategory = defaultCategory.id;
    visitedCategories = new Set([activeCategory]);

    const instructionText = data.instructionText || data.instructions || (requireCategoryReview
        ? 'Review every page before the final submission option appears.'
        : 'Complete the available fields and submit when ready.');

    const html = [
        '<form id="node7-input-form" novalidate>',
        '<div class="book-spine"><span></span><span></span><span></span></div>',
        `<div class="book-tabs ${categories.length > 6 ? 'many-tabs' : ''}">${renderCategoryTabs()}</div>`,
        '<div class="book-content">',
            '<div class="book-left">',
                `<div class="book-title">${escapeHtml(data.header || 'Details')}</div>`,
                `<div class="book-note">${escapeHtml(instructionText)}</div>`,
                '<div id="validation-message" class="validation-message"></div>',
            '</div>',
            `<div class="book-page turn-in">${renderActivePage()}</div>`,
        '</div>',
        '<div class="footer">',
            '<div id="review-status" class="review-status"></div>',
            '<div class="footer-actions">',
                '<button type="button" class="btn btn-secondary" id="previous-page">Previous</button>',
                '<button type="button" class="btn btn-secondary" id="next-page">Next Page</button>',
                `<button type="submit" class="btn btn-success" id="submit" hidden>${escapeHtml(submitLabel)}</button>`,
            '</div>',
        '</div>',
        '</form>'
    ].join('');

    wrapper.innerHTML = html;
    wrapper.style.display = 'block';
    wrapper.setAttribute('aria-hidden', 'false');
    updateReviewControls();

    requestAnimationFrame(() => wrapper.classList.add('active'));
    setTimeout(focusFirstInput, 50);
};

const setStyle = (style = 'book') => {
    const allowed = new Set(['book', 'default', 'oldschool', 'parchment']);
    const selected = allowed.has(String(style)) ? String(style) : 'book';
    const stylesheet = document.getElementById('node7-input-style');
    if (stylesheet) stylesheet.href = `./styles/${selected}.css`;
};

wrapper.addEventListener('input', (event) => updateInputValue(event.target));
wrapper.addEventListener('change', (event) => updateInputValue(event.target));

wrapper.addEventListener('submit', (event) => {
    event.preventDefault();
    submitData();
});

wrapper.addEventListener('click', (event) => {
    const tab = event.target.closest('.book-tab');
    if (tab) {
        switchCategory(tab.dataset.category);
        return;
    }

    if (event.target.closest('#previous-page')) {
        const currentIndex = categories.findIndex((category) => category.id === activeCategory);
        if (currentIndex > 0) switchCategory(categories[currentIndex - 1].id);
        return;
    }

    if (event.target.closest('#next-page')) {
        const currentIndex = categories.findIndex((category) => category.id === activeCategory);
        if (currentIndex >= 0 && currentIndex < categories.length - 1) {
            switchCategory(categories[currentIndex + 1].id);
            return;
        }

        const missing = getFirstUnreviewedCategory();
        if (missing) switchCategory(missing.id);
    }
});

wrapper.addEventListener('error', (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement)) return;
    const frame = image.closest('.option-image-frame, .item-preview-image');
    const card = image.closest('.option-card, .item-preview-card');
    if (frame) frame.remove();
    if (card) card.classList.remove('has-image');
}, true);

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
        return;
    }

    if (event.key === 'Enter' && event.ctrlKey) {
        event.preventDefault();
        submitData();
        return;
    }

    const target = event.target;
    const typing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
    if (typing || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;

    event.preventDefault();
    const currentIndex = categories.findIndex((category) => category.id === activeCategory);
    if (currentIndex < 0) return;

    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = currentIndex + direction;
    if (nextIndex >= 0 && nextIndex < categories.length) switchCategory(categories[nextIndex].id);
});
