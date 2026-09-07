const state = {
  page: 1,
  totalPages: 1,
  debounceTimer: null
};

const loginSection = document.querySelector('#loginSection');
const appSection = document.querySelector('#appSection');
const loginForm = document.querySelector('#loginForm');
const loginMessage = document.querySelector('#loginMessage');
const logoutButton = document.querySelector('#logoutButton');
const sessionUser = document.querySelector('#sessionUser');

const filtersForm = document.querySelector('#filtersForm');
const resetFiltersButton = document.querySelector(
  '#resetFiltersButton'
);
const searchInput = document.querySelector('#searchInput');
const suggestions = document.querySelector('#suggestions');
const listMessage = document.querySelector('#listMessage');
const conventionsList = document.querySelector(
  '#conventionsList'
);

const previousPageButton = document.querySelector(
  '#previousPageButton'
);
const nextPageButton = document.querySelector(
  '#nextPageButton'
);
const paginationInfo = document.querySelector(
  '#paginationInfo'
);

const detailModal = document.querySelector('#detailModal');
const detailContent = document.querySelector(
  '#detailContent'
);
const closeModalButton = document.querySelector(
  '#closeModalButton'
);

function setMessage(element, text, type = '') {
  if (!element) {
    return;
  }

  element.textContent = text;
  element.className = `message ${type}`.trim();
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error('The server returned an invalid response');
  }

  if (!response.ok || !result.success) {
    throw new Error(result.error || 'Request failed');
  }

  return result.data;
}

function showApplication(user) {
  loginSection.classList.add('hidden');
  appSection.classList.remove('hidden');
  logoutButton.classList.remove('hidden');
  sessionUser.classList.remove('hidden');

  const roleLabel =
    user.role === 'admin'
      ? 'Administrator — User view'
      : 'User';

  sessionUser.textContent =
    `${user.name} (${roleLabel})`;

  loadConventions();
}

function showLogin() {
  loginSection.classList.remove('hidden');
  appSection.classList.add('hidden');
  logoutButton.classList.add('hidden');
  sessionUser.classList.add('hidden');
  sessionUser.textContent = '';

  detailModal.classList.add('hidden');

  setMessage(listMessage, '');
}

function getFilters() {
  const formData = new FormData(filtersForm);

  return {
    search: String(
      formData.get('search') || ''
    ).trim(),

    domain: String(
      formData.get('domain') || ''
    ).trim(),

    partner_type: String(
      formData.get('partner_type') || ''
    ).trim(),

    city: String(
      formData.get('city') || ''
    ).trim(),

    partner_goal: String(
      formData.get('partner_goal') || ''
    ).trim()
  };
}

function buildQueryString(filters) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value) {
      params.set(key, value);
    }
  });

  params.set('page', String(state.page));

  return params.toString();
}

function formatDate(value) {
  if (!value) {
    return 'Not specified';
  }

  return new Date(value).toLocaleDateString();
}

function createTextElement(
  tagName,
  text,
  className = ''
) {
  const element = document.createElement(tagName);

  element.textContent = text;

  if (className) {
    element.className = className;
  }

  return element;
}

function createConventionCard(convention) {
  const card = document.createElement('article');

  card.className = 'convention-card';

  const content = document.createElement('div');

  const status = createTextElement(
    'span',
    convention.status || 'unknown',
    `status status-${convention.status || 'unknown'}`
  );

  const title = createTextElement(
    'h3',
    convention.title || 'Untitled convention'
  );

  const partner = createTextElement(
    'p',
    convention.partner_name || 'Partner not specified'
  );

  const domain = createTextElement(
    'p',
    `Domain: ${
      convention.domain_name || 'Not specified'
    }`
  );

  const dates = createTextElement(
    'p',
    `${formatDate(convention.start_date)} → ` +
      `${formatDate(convention.end_date)}`
  );

  content.append(
    status,
    title,
    partner,
    domain,
    dates
  );

  const detailsButton = createTextElement(
    'button',
    'View details',
    'button button-primary card-button'
  );

  detailsButton.type = 'button';

  detailsButton.addEventListener('click', () => {
    loadConventionDetails(convention.id);
  });

  card.append(content, detailsButton);

  return card;
}

function renderConventions(conventions) {
  conventionsList.replaceChildren();

  if (!conventions || !conventions.length) {
    conventionsList.append(
      createTextElement(
        'p',
        'No conventions found.'
      )
    );

    return;
  }

  conventions.forEach((convention) => {
    conventionsList.append(
      createConventionCard(convention)
    );
  });
}

function updatePagination(pagination) {
  state.page = Number(pagination?.page || 1);

  state.totalPages = Math.max(
    Number(pagination?.totalPages || 1),
    1
  );

  paginationInfo.textContent =
    `Page ${state.page} of ${state.totalPages}`;

  previousPageButton.disabled = state.page <= 1;

  nextPageButton.disabled =
    state.page >= state.totalPages;
}

async function loadConventions() {
  try {
    setMessage(
      listMessage,
      'Loading conventions...'
    );

    const queryString = buildQueryString(
      getFilters()
    );

    const data = await apiRequest(
      `/api/conventions?${queryString}`
    );

    renderConventions(data.conventions || []);

    updatePagination(data.pagination || {});

    setMessage(listMessage, '');
  } catch (error) {
    setMessage(
      listMessage,
      error.message,
      'error'
    );
  }
}

function appendDetailRow(
  container,
  label,
  value
) {
  const row = document.createElement('div');

  row.className = 'detail-row';

  const labelElement = createTextElement(
    'strong',
    label
  );

  const valueElement = createTextElement(
    'span',
    value
  );

  row.append(labelElement, valueElement);

  container.append(row);
}

function renderDetails(convention) {
  detailContent.replaceChildren();

  const title = createTextElement(
    'h2',
    convention.title || 'Convention details'
  );

  const status = createTextElement(
    'span',
    convention.status || 'unknown',
    `status status-${convention.status || 'unknown'}`
  );

  const details = document.createElement('div');

  appendDetailRow(
    details,
    'Partner',
    convention.partner_name || 'Not specified'
  );

  appendDetailRow(
    details,
    'Partner type',
    convention.partner_type || 'Not specified'
  );

  appendDetailRow(
    details,
    'Domain',
    convention.domain_name || 'Not specified'
  );

  appendDetailRow(
    details,
    'City',
    convention.city || 'Not specified'
  );

  appendDetailRow(
    details,
    'Goal',
    convention.partner_goal || 'Not specified'
  );

  appendDetailRow(
    details,
    'Start date',
    formatDate(convention.start_date)
  );

  appendDetailRow(
    details,
    'End date',
    formatDate(convention.end_date)
  );

  appendDetailRow(
    details,
    'Observation',
    convention.observation || 'No observation'
  );

  const contactsTitle = createTextElement(
    'h3',
    'Contacts'
  );

  const contactsList = document.createElement('ul');

  contactsList.className = 'contacts-list';

  if (
    !convention.contacts ||
    !convention.contacts.length
  ) {
    contactsList.append(
      createTextElement(
        'li',
        'No contacts available.'
      )
    );
  } else {
    convention.contacts.forEach((contact) => {
      const contactText = [
        contact.full_name,
        contact.role_title,
        contact.email,
        contact.phone
      ]
        .filter(Boolean)
        .join(' — ');

      contactsList.append(
        createTextElement('li', contactText)
      );
    });
  }

  detailContent.append(
    title,
    status,
    details,
    contactsTitle,
    contactsList
  );

  detailModal.classList.remove('hidden');
}

async function loadConventionDetails(id) {
  try {
    const convention = await apiRequest(
      `/api/conventions/${encodeURIComponent(id)}`
    );

    renderDetails(convention);
  } catch (error) {
    if (error.message === 'Not authenticated') {
      setMessage(
        listMessage,
        'Please sign in to open convention details.',
        'error'
      );

      showLogin();

      return;
    }

    setMessage(
      listMessage,
      error.message,
      'error'
    );
  }
}

async function loadSuggestions() {
  const query = searchInput.value.trim();

  if (query.length < 2) {
    suggestions.replaceChildren();

    suggestions.classList.add('hidden');

    return;
  }

  try {
    const data = await apiRequest(
      `/api/conventions/suggest?q=${encodeURIComponent(
        query
      )}`
    );

    suggestions.replaceChildren();

    data.forEach((item) => {
      const button = createTextElement(
        'button',
        `${item.title} — ${item.partner_name}`,
        'suggestion-button'
      );

      button.type = 'button';

      button.addEventListener('click', () => {
        searchInput.value = item.title;

        suggestions.classList.add('hidden');

        state.page = 1;

        loadConventions();
      });

      suggestions.append(button);
    });

    suggestions.classList.toggle(
      'hidden',
      !data.length
    );
  } catch {
    suggestions.replaceChildren();

    suggestions.classList.add('hidden');
  }
}

async function restoreSession() {
  try {
    const user = await apiRequest('/api/auth/me');

    /*
      Do not redirect an admin from /user.
      The User view is intentionally read-only.
      API admin permissions remain protected by
      requireAuth + requireAdmin middleware.
    */
    showApplication(user);
  } catch {
    showLogin();
  }
}

loginForm.addEventListener(
  'submit',
  async (event) => {
    event.preventDefault();

    const formData = new FormData(loginForm);

    const payload = {
      email: String(
        formData.get('email') || ''
      ).trim(),

      password: String(
        formData.get('password') || ''
      )
    };

    try {
      setMessage(
        loginMessage,
        'Signing in...'
      );

      const user = await apiRequest(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify(payload)
        }
      );

      loginForm.reset();

      setMessage(loginMessage, '');

      if (user.role === 'admin') {
        window.location.href = '/admin';

        return;
      }

      showApplication(user);
    } catch (error) {
      setMessage(
        loginMessage,
        error.message,
        'error'
      );
    }
  }
);

logoutButton.addEventListener(
  'click',
  async () => {
    try {
      await apiRequest(
        '/api/auth/logout',
        {
          method: 'POST'
        }
      );

      loginForm.reset();

      filtersForm.reset();

      state.page = 1;

      suggestions.replaceChildren();

      suggestions.classList.add('hidden');

      setMessage(loginMessage, '');

      showLogin();
    } catch (error) {
      setMessage(
        loginMessage,
        error.message,
        'error'
      );
    }
  }
);

filtersForm.addEventListener(
  'submit',
  (event) => {
    event.preventDefault();

    state.page = 1;

    suggestions.classList.add('hidden');

    loadConventions();
  }
);

resetFiltersButton.addEventListener(
  'click',
  () => {
    filtersForm.reset();

    state.page = 1;

    suggestions.replaceChildren();

    suggestions.classList.add('hidden');

    loadConventions();
  }
);

searchInput.addEventListener(
  'input',
  () => {
    clearTimeout(state.debounceTimer);

    state.debounceTimer = setTimeout(
      loadSuggestions,
      300
    );
  }
);

previousPageButton.addEventListener(
  'click',
  () => {
    if (state.page <= 1) {
      return;
    }

    state.page -= 1;

    loadConventions();
  }
);

nextPageButton.addEventListener(
  'click',
  () => {
    if (state.page >= state.totalPages) {
      return;
    }

    state.page += 1;

    loadConventions();
  }
);

closeModalButton.addEventListener(
  'click',
  () => {
    detailModal.classList.add('hidden');
  }
);

detailModal.addEventListener(
  'click',
  (event) => {
    if (
      event.target.dataset.closeModal !== undefined
    ) {
      detailModal.classList.add('hidden');
    }
  }
);

document.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Escape') {
      detailModal.classList.add('hidden');
    }
  }
);

restoreSession();