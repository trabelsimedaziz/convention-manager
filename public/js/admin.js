const state = {
  page: 1,
  totalPages: 1,
  conventions: [],
  domains: [],
  charts: {
    domain: null,
    role: null,
    city: null,
    byDate: null
  }
};

const ALL_TUNISIA = '__ALL_TUNISIA__';

const $ = (selector) => document.querySelector(selector);

const pageMessage = $('#pageMessage');
const formMessage = $('#formMessage');
const domainMessage = $('#domainMessage');

const adminUser = $('#adminUser');
const logoutButton = $('#logoutButton');

const totalStat = $('#totalStat');
const activeStat = $('#activeStat');
const expiredStat = $('#expiredStat');
const expiringSoonStat = $('#expiringSoonStat');

const conventionForm = $('#conventionForm');
const formTitle = $('#formTitle');
const conventionId = $('#conventionId');

const titleInput = $('#titleInput');
const descriptionInput = $('#descriptionInput');
const conventionTypeInput = $('#conventionTypeInput');
const groupInput = $('#groupInput');
const scopeInput = $('#scopeInput');

const partnerTypeInput = $('#partnerTypeInput');
const partnerNameInput = $('#partnerNameInput');
const domainInput = $('#domainInput');
const cityInput = $('#cityInput');

const externalContactInput = $('#externalContactInput');
const nauContactInput = $('#nauContactInput');
const documentUrlInput = $('#documentUrlInput');

const goalInput = $('#goalInput');
const startDateInput = $('#startDateInput');
const endDateInput = $('#endDateInput');
const observationInput = $('#observationInput');
const cancelEditButton = $('#cancelEditButton');

const searchForm = $('#searchForm');
const searchInput = $('#searchInput');
const typeFilter = $('#typeFilter');
const cityFilter = $('#cityFilter');
const goalFilter = $('#goalFilter');
const resetSearchButton = $('#resetSearchButton');

const conventionsTableBody = $('#conventionsTableBody');
const previousPageButton = $('#previousPageButton');
const nextPageButton = $('#nextPageButton');
const paginationInfo = $('#paginationInfo');
const alertsList = $('#alertsList');

const domainForm = $('#domainForm');
const newDomainInput = $('#newDomainInput');
const domainsList = $('#domainsList');
const exportButton = $('#exportButton');

function setMessage(element, message, type = '') {
  if (!element) {
    return;
  }

  element.textContent = message;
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

function text(tag, value, className = '') {
  const element = document.createElement(tag);

  element.textContent = value ?? '';

  if (className) {
    element.className = className;
  }

  return element;
}

function formatDate(value) {
  if (!value) {
    return 'Not specified';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not specified';
  }

  return date.toLocaleDateString();
}

function getInputValue(element) {
  return element?.value?.trim() || '';
}

function getSelectValue(element) {
  return element?.value || '';
}

/* -----------------------------------
   City dropdown selector
----------------------------------- */

function cityValues() {
  if (!cityInput || !cityInput.options) {
    return [];
  }

  return [...cityInput.options]
    .map((option) => option.value)
    .filter(
      (value) =>
        value &&
        value !== ALL_TUNISIA
    );
}

function selectedCities() {
  if (!cityInput || !cityInput.value) {
    return [];
  }

  if (cityInput.value === ALL_TUNISIA) {
    return cityValues();
  }

  return [cityInput.value];
}

function setCities(cities) {
  if (!cityInput) {
    return;
  }

  const normalizedCities = Array.isArray(cities)
    ? cities.filter(Boolean)
    : [];

  if (!normalizedCities.length) {
    cityInput.value = '';
    return;
  }

  const allCities = cityValues();

  const allTunisiaSelected =
    allCities.length > 0 &&
    normalizedCities.length === allCities.length &&
    allCities.every((city) =>
      normalizedCities.includes(city)
    );

  if (allTunisiaSelected) {
    cityInput.value = ALL_TUNISIA;
    return;
  }

  cityInput.value = normalizedCities[0];
}

function conventionCities(convention) {
  if (Array.isArray(convention.cities)) {
    return convention.cities.filter(Boolean);
  }

  if (Array.isArray(convention.city)) {
    return convention.city.filter(Boolean);
  }

  return convention.city
    ? [convention.city]
    : [];
}

function cityLabel(convention) {
  const cities = conventionCities(convention);

  if (!cities.length) {
    return 'Not specified';
  }

  const allCities = cityValues();

  const allTunisiaSelected =
    allCities.length > 0 &&
    cities.length === allCities.length &&
    allCities.every((city) =>
      cities.includes(city)
    );

  if (allTunisiaSelected) {
    return 'All Tunisia';
  }

  return cities.join(', ');
}

function searchParams() {
  const params = new URLSearchParams();

  const values = {
    search: getInputValue(searchInput),
    partner_type: getSelectValue(typeFilter),
    city: getSelectValue(cityFilter),
    partner_goal: getSelectValue(goalFilter)
  };

  Object.entries(values).forEach(([key, value]) => {
    if (value) {
      params.set(key, value);
    }
  });

  params.set('page', String(state.page));

  return params.toString();
}

/* -----------------------------------
   Statistics and convention table
----------------------------------- */

function renderStats(stats) {
  if (totalStat) {
    totalStat.textContent = Number(stats.total || 0);
  }

  if (activeStat) {
    activeStat.textContent = Number(stats.active || 0);
  }

  if (expiredStat) {
    expiredStat.textContent = Number(stats.expired || 0);
  }

  if (expiringSoonStat) {
    expiringSoonStat.textContent = Number(
      stats.expiringSoon || 0
    );
  }
}

function statusElement(status) {
  const value = status || 'unknown';

  let label = value;

  if (value === 'active') {
    label = '✅ Active';
  } else if (value === 'expired') {
    label = '❌ Expired';
  } else if (value === 'archived') {
    label = '❌ Archived';
  }

  return text(
    'span',
    label,
    `status status-${value}`
  );
}

function actionButton(label, className, handler) {
  const button = text(
    'button',
    label,
    `button ${className} small-button`
  );

  button.type = 'button';
  button.addEventListener('click', handler);

  return button;
}

function renderConventions(result) {
  if (!conventionsTableBody) {
    return;
  }

  state.conventions = result.rows || [];

  conventionsTableBody.replaceChildren();

  if (!state.conventions.length) {
    const row = document.createElement('tr');

    const cell = text(
      'td',
      'No conventions found.'
    );

    cell.colSpan = 9;

    row.append(cell);
    conventionsTableBody.append(row);
  } else {
    state.conventions.forEach((convention) => {
      const row = document.createElement('tr');

      const statusCell = document.createElement('td');

      statusCell.append(
        statusElement(convention.status)
      );

      const actionsCell = document.createElement('td');

      actionsCell.className = 'table-actions';

      actionsCell.append(
        actionButton(
          'Edit',
          'button-secondary',
          () => startEditing(convention.id)
        ),
        actionButton(
          'Archive',
          'button-secondary',
          () => archiveConvention(convention.id)
        )
      );

      row.append(
        text(
          'td',
          convention.title || 'Untitled'
        ),
        text(
          'td',
          convention.partner_name || 'Not specified'
        ),
        text(
          'td',
          convention.partner_type || 'Not specified'
        ),
        text(
          'td',
          convention.convention_type || 'Not specified'
        ),
        text(
          'td',
          convention.domain_name || 'Not specified'
        ),
        text(
          'td',
          cityLabel(convention)
        ),
        text(
          'td',
          formatDate(convention.end_date)
        ),
        statusCell,
        actionsCell
      );

      conventionsTableBody.append(row);
    });
  }

  const page = Number(result.page || 1);
  const limit = Number(result.limit || 10);
  const total = Number(result.total || 0);

  state.page = page;

  state.totalPages = Math.max(
    Math.ceil(total / limit),
    1
  );

  if (paginationInfo) {
    paginationInfo.textContent =
      `Page ${state.page} of ${state.totalPages}`;
  }

  if (previousPageButton) {
    previousPageButton.disabled = state.page <= 1;
  }

  if (nextPageButton) {
    nextPageButton.disabled =
      state.page >= state.totalPages;
  }
}

async function loadStats() {
  const stats = await apiRequest(
    '/api/admin/conventions/stats'
  );

  renderStats(stats);
}

async function loadConventions() {
  const result = await apiRequest(
    `/api/admin/conventions?${searchParams()}`
  );

  renderConventions(result);
  renderAlerts(result.rows || []);
}

/* -----------------------------------
   Domains
----------------------------------- */

function createDomainNameInput(domain) {
  const input = document.createElement('input');

  input.type = 'text';
  input.value = domain.name;
  input.maxLength = 100;
  input.className = 'domain-edit-input';

  input.setAttribute(
    'aria-label',
    `Edit domain ${domain.name}`
  );

  return input;
}

function renderDomainItem(domain) {
  const item = document.createElement('div');

  item.className = 'domain-item';

  const content = document.createElement('div');

  content.append(
    text('strong', domain.name),
    text('small', `ID: ${domain.id}`)
  );

  const actions = document.createElement('div');

  actions.className = 'table-actions';

  actions.append(
    actionButton(
      'Edit',
      'button-secondary',
      () => editDomain(domain)
    ),
    actionButton(
      'Delete',
      'button-secondary',
      () => deleteDomain(domain)
    )
  );

  item.append(content, actions);

  return item;
}

function renderDomains(domains) {
  state.domains = [...domains].sort(
    (first, second) =>
      first.name.localeCompare(
        second.name,
        undefined,
        { sensitivity: 'base' }
      )
  );

  const currentDomain = domainInput?.value || '';

  if (domainInput) {
    domainInput.replaceChildren();

    const emptyOption = text(
      'option',
      'Select domain'
    );

    emptyOption.value = '';

    domainInput.append(emptyOption);

    state.domains.forEach((domain) => {
      const option = text(
        'option',
        domain.name
      );

      option.value = String(domain.id);

      domainInput.append(option);
    });

    if (currentDomain) {
      domainInput.value = currentDomain;
    }
  }

  if (!domainsList) {
    return;
  }

  domainsList.replaceChildren();

  if (!state.domains.length) {
    domainsList.append(
      text('p', 'No domains available.')
    );

    return;
  }

  state.domains.forEach((domain) => {
    domainsList.append(renderDomainItem(domain));
  });
}

async function loadDomains() {
  const domains = await apiRequest(
    '/api/admin/domains'
  );

  renderDomains(domains);
}

/* -----------------------------------
   Deadline alerts
----------------------------------- */

function renderAlerts(conventions) {
  if (!alertsList) {
    return;
  }

  alertsList.replaceChildren();

  const today = new Date();

  today.setHours(0, 0, 0, 0);

  const alerts = conventions.filter(
    (convention) => {
      if (
        convention.is_archived ||
        !convention.end_date
      ) {
        return false;
      }

      const endDate = new Date(convention.end_date);

      endDate.setHours(0, 0, 0, 0);

      const daysUntilEnd =
        (endDate.getTime() - today.getTime()) /
        86400000;

      return (
        daysUntilEnd >= 0 &&
        daysUntilEnd <= 30
      );
    }
  );

  if (!alerts.length) {
    alertsList.append(
      text(
        'p',
        'No active conventions are expiring within 30 days.'
      )
    );

    return;
  }

  const list = document.createElement('ul');

  alerts.forEach((convention) => {
    list.append(
      text(
        'li',
        `${convention.title} — ends ${formatDate(
          convention.end_date
        )}`
      )
    );
  });

  alertsList.append(list);
}

/* -----------------------------------
   Convention form
----------------------------------- */

function resetConventionForm() {
  conventionForm?.reset();

  if (conventionId) {
    conventionId.value = '';
  }

  setCities([]);

  if (formTitle) {
    formTitle.textContent = 'Add convention';
  }

  cancelEditButton?.classList.add('hidden');

  setMessage(formMessage, '');
}

async function startEditing(id) {
  try {
    const convention = await apiRequest(
      `/api/admin/conventions/${encodeURIComponent(id)}`
    );

    if (conventionId) {
      conventionId.value = convention.id;
    }

    if (titleInput) {
      titleInput.value = convention.title || '';
    }

    if (descriptionInput) {
      descriptionInput.value =
        convention.description || '';
    }

    if (conventionTypeInput) {
      conventionTypeInput.value =
        convention.convention_type || '';
    }

    if (groupInput) {
      groupInput.value =
        convention.convention_group || '';
    }

    if (scopeInput) {
      scopeInput.value =
        convention.scope || '';
    }

    if (partnerTypeInput) {
      partnerTypeInput.value =
        convention.partner_type || '';
    }

    if (partnerNameInput) {
      partnerNameInput.value =
        convention.partner_name || '';
    }

    if (domainInput) {
      domainInput.value = String(
        convention.domain_id || ''
      );
    }

    setCities(conventionCities(convention));

    if (externalContactInput) {
      externalContactInput.value =
        convention.external_contact || '';
    }

    if (nauContactInput) {
      nauContactInput.value =
        convention.nau_contact || '';
    }

    if (documentUrlInput) {
      documentUrlInput.value =
        convention.document_url || '';
    }

    if (goalInput) {
      goalInput.value =
        convention.partner_goal || '';
    }

    if (startDateInput) {
      startDateInput.value = String(
        convention.start_date || ''
      ).slice(0, 10);
    }

    if (endDateInput) {
      endDateInput.value = String(
        convention.end_date || ''
      ).slice(0, 10);
    }

    if (observationInput) {
      observationInput.value =
        convention.observation || '';
    }

    if (formTitle) {
      formTitle.textContent = 'Edit convention';
    }

    cancelEditButton?.classList.remove('hidden');

    const formSection = conventionForm?.closest(
      '.admin-section'
    );

    if (formSection) {
      window.scrollTo({
        top: formSection.offsetTop,
        behavior: 'smooth'
      });
    }
  } catch (error) {
    setMessage(
      pageMessage,
      error.message,
      'error'
    );
  }
}

function conventionPayload() {
  const cities = selectedCities();

  return {
    title: getInputValue(titleInput),
    description: getInputValue(descriptionInput),
    convention_type: getInputValue(
      conventionTypeInput
    ),
    convention_group: getInputValue(groupInput),
    scope: getInputValue(scopeInput),
    partner_type: getSelectValue(
      partnerTypeInput
    ),
    partner_name: getInputValue(
      partnerNameInput
    ),
    domain_id: Number(
      getSelectValue(domainInput) || 0
    ),
    cities,
    city: cities[0] || '',
    external_contact: getInputValue(
      externalContactInput
    ),
    nau_contact: getInputValue(nauContactInput),
    document_url: getInputValue(
      documentUrlInput
    ),
    partner_goal: getSelectValue(goalInput),
    start_date: getSelectValue(startDateInput),
    end_date: getSelectValue(endDateInput),
    observation: getInputValue(observationInput)
  };
}

async function saveConvention(event) {
  event.preventDefault();

  const payload = conventionPayload();

  if (!payload.title) {
    setMessage(
      formMessage,
      'Title is required.',
      'error'
    );

    return;
  }

  if (!payload.convention_type) {
    setMessage(
      formMessage,
      'Convention type is required.',
      'error'
    );

    return;
  }

  if (!payload.partner_type) {
    setMessage(
      formMessage,
      'Organization type is required.',
      'error'
    );

    return;
  }

  if (!payload.partner_name) {
    setMessage(
      formMessage,
      'Organization is required.',
      'error'
    );

    return;
  }

  if (!payload.domain_id) {
    setMessage(
      formMessage,
      'Select a domain.',
      'error'
    );

    return;
  }

  if (!payload.cities.length) {
    setMessage(
      formMessage,
      'Select a city.',
      'error'
    );

    return;
  }

  if (!payload.start_date) {
    setMessage(
      formMessage,
      'Signature date is required.',
      'error'
    );

    return;
  }

  if (!payload.end_date) {
    setMessage(
      formMessage,
      'Expiration date is required.',
      'error'
    );

    return;
  }

  if (payload.end_date < payload.start_date) {
    setMessage(
      formMessage,
      'Expiration date must be after signature date.',
      'error'
    );

    return;
  }

  const id = conventionId?.value || '';
  const isEditing = Boolean(id);

  try {
    setMessage(
      formMessage,
      'Saving convention...'
    );

    await apiRequest(
      isEditing
        ? `/api/admin/conventions/${encodeURIComponent(id)}`
        : '/api/admin/conventions',
      {
        method: isEditing ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      }
    );

    setMessage(
      formMessage,
      isEditing
        ? 'Convention updated successfully.'
        : 'Convention created successfully.',
      'success'
    );

    resetConventionForm();

    await Promise.all([
      loadStats(),
      loadConventions(),
      loadConventionsByDate()
    ]);
  } catch (error) {
    console.error('Save convention error:', error);

    setMessage(
      formMessage,
      error.message,
      'error'
    );
  }
}

async function archiveConvention(id) {
  const confirmed = window.confirm(
    'Archive this convention? It will no longer appear in the user list.'
  );

  if (!confirmed) {
    return;
  }

  try {
    await apiRequest(
      `/api/admin/conventions/${encodeURIComponent(id)}`,
      {
        method: 'DELETE'
      }
    );

    setMessage(
      pageMessage,
      'Convention archived successfully.',
      'success'
    );

    await Promise.all([
      loadStats(),
      loadConventions(),
      loadConventionsByDate()
    ]);
  } catch (error) {
    setMessage(
      pageMessage,
      error.message,
      'error'
    );
  }
}

/* -----------------------------------
   Domain CRUD
----------------------------------- */

async function createDomain(event) {
  event.preventDefault();

  const name = getInputValue(newDomainInput);

  if (!name) {
    setMessage(
      domainMessage,
      'Domain name is required.',
      'error'
    );

    return;
  }

  try {
    await apiRequest('/api/admin/domains', {
      method: 'POST',
      body: JSON.stringify({ name })
    });

    newDomainInput.value = '';

    setMessage(
      domainMessage,
      'Domain created successfully.',
      'success'
    );

    await loadDomains();
  } catch (error) {
    setMessage(
      domainMessage,
      error.message,
      'error'
    );
  }
}

async function editDomain(domain) {
  const item = [
    ...(domainsList?.children || [])
  ].find(
    (element) =>
      element.querySelector('strong')?.textContent ===
      domain.name
  );

  if (!item) {
    return;
  }

  const content = item.firstElementChild;
  const actions = item.lastElementChild;

  const input = createDomainNameInput(domain);

  content.replaceChildren(input);
  actions.replaceChildren();

  actions.append(
    actionButton(
      'Save',
      'button-primary',
      async () => {
        const name = input.value.trim();

        if (!name) {
          setMessage(
            domainMessage,
            'Domain name is required.',
            'error'
          );

          return;
        }

        try {
          await apiRequest(
            `/api/admin/domains/${encodeURIComponent(
              domain.id
            )}`,
            {
              method: 'PUT',
              body: JSON.stringify({ name })
            }
          );

          setMessage(
            domainMessage,
            'Domain updated successfully.',
            'success'
          );

          await loadDomains();
        } catch (error) {
          setMessage(
            domainMessage,
            error.message,
            'error'
          );
        }
      }
    ),
    actionButton(
      'Cancel',
      'button-secondary',
      () => loadDomains()
    )
  );

  input.focus();
}

async function deleteDomain(domain) {
  const confirmed = window.confirm(
    `Delete the domain "${domain.name}"?`
  );

  if (!confirmed) {
    return;
  }

  try {
    await apiRequest(
      `/api/admin/domains/${encodeURIComponent(
        domain.id
      )}`,
      {
        method: 'DELETE'
      }
    );

    setMessage(
      domainMessage,
      'Domain deleted successfully.',
      'success'
    );

    await loadDomains();
  } catch (error) {
    setMessage(
      domainMessage,
      error.message,
      'error'
    );
  }
}

/* -----------------------------------
   Analytics charts
----------------------------------- */

function renderChart(
  key,
  canvasId,
  type,
  chartData,
  colors,
  label = 'Usage count'
) {
  const canvas = $(`#${canvasId}`);

  if (!canvas || typeof Chart === 'undefined') {
    return;
  }

  if (state.charts[key]) {
    state.charts[key].destroy();
  }

  const isDoughnut = type === 'doughnut';
  const isLine = type === 'line';
  const hasData =
    Array.isArray(chartData?.data) &&
    chartData.data.length > 0;

  const data = hasData
    ? chartData
    : {
        labels: ['No data'],
        data: [0]
      };

  state.charts[key] = new Chart(canvas, {
    type,

    data: {
      labels: data.labels,

      datasets: [
        {
          label,
          data: data.data,

          backgroundColor: isLine
            ? 'rgba(23, 105, 170, 0.16)'
            : hasData
              ? colors
              : '#cbd5e1',

          borderColor: isLine
            ? '#1769aa'
            : isDoughnut
              ? '#ffffff'
              : hasData
                ? colors
                : '#cbd5e1',

          borderWidth: isLine ? 3 : 2,

          borderRadius:
            type === 'bar' ? 7 : 0,

          borderSkipped:
            type === 'bar' ? false : undefined,

          fill: isLine,

          tension: isLine ? 0.35 : 0,

          pointBackgroundColor: isLine
            ? '#1769aa'
            : undefined,

          pointBorderColor: isLine
            ? '#ffffff'
            : undefined,

          pointBorderWidth: isLine ? 2 : undefined,

          pointRadius: isLine ? 4 : undefined,

          pointHoverRadius: isLine ? 6 : undefined,

          hoverOffset: isDoughnut ? 8 : 0
        }
      ]
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      animation: {
        duration: 700
      },

      plugins: {
        legend: {
          display: isDoughnut,
          position: 'top',
          labels: {
            padding: 16,
            usePointStyle: true
          }
        },

        tooltip: {
          enabled: hasData,

          callbacks: {
            label(context) {
              const value = context.raw ?? 0;

              return ` ${context.label}: ${value}`;
            }
          }
        }
      },

      scales: isDoughnut
        ? {}
        : {
            x: {
              grid: {
                display: false
              },

              ticks: {
                maxRotation: 45,
                minRotation: 0,
                color: '#52606d'
              }
            },

            y: {
              beginAtZero: true,

              ticks: {
                precision: 0,
                color: '#52606d'
              },

              grid: {
                color: '#e5e7eb'
              }
            }
          }
    }
  });
}

async function loadAnalytics() {
  const results = await Promise.allSettled([
    apiRequest('/api/analytics/usage/by-domain'),
    apiRequest('/api/analytics/usage/by-role'),
    apiRequest('/api/analytics/usage/by-city')
  ]);

  const [
    domainResult,
    roleResult,
    cityResult
  ] = results;

  if (domainResult.status === 'fulfilled') {
    renderChart(
      'domain',
      'domainChart',
      'bar',
      domainResult.value,
      [
        '#1769aa',
        '#2f855a',
        '#d69e2e',
        '#805ad5',
        '#dd6b20',
        '#0f766e'
      ],
      'Usage count'
    );
  }

  if (roleResult.status === 'fulfilled') {
    renderChart(
      'role',
      'roleChart',
      'doughnut',
      roleResult.value,
      [
        '#1769aa',
        '#2f855a',
        '#d69e2e'
      ],
      'Usage count'
    );
  }

  if (cityResult.status === 'fulfilled') {
    renderChart(
      'city',
      'cityChart',
      'bar',
      cityResult.value,
      [
        '#1769aa',
        '#d69e2e',
        '#805ad5',
        '#2f855a'
      ],
      'Usage count'
    );
  }

  const failed = results.find(
    (result) => result.status === 'rejected'
  );

  if (failed) {
    console.error(
      'Analytics loading error:',
      failed.reason
    );

    setMessage(
      pageMessage,
      'Some analytics charts could not be loaded.',
      'error'
    );
  }
}

function hideByDateChart() {
  const canvas = $('#byDateChart');

  if (!canvas) {
    return;
  }

  const chartCard = canvas.closest('.chart-card');

  if (chartCard) {
    chartCard.style.display = 'none';
  }
}

async function loadConventionsByDate() {
  const canvas = $('#byDateChart');

  if (!canvas) {
    return;
  }

  try {
    const byDateData = await apiRequest(
      '/api/admin/conventions/by-date'
    );

    renderChart(
      'byDate',
      'byDateChart',
      'line',
      byDateData,
      ['#1769aa'],
      'Conventions started'
    );
  } catch (error) {
    /*
      The route is optional. The current project routes shown
      in the repository do not define this endpoint, so hiding
      its card prevents a 404 error from breaking the dashboard.
    */
    console.warn(
      'The optional by-date chart is unavailable:',
      error.message
    );

    hideByDateChart();
  }
}

/* -----------------------------------
   CSV export
----------------------------------- */

function csvEscape(value) {
  const textValue = String(value ?? '');

  return `"${textValue.replaceAll('"', '""')}"`;
}

function exportCsv() {
  const headers = [
    'Title',
    'Description',
    'Convention type',
    'Group',
    'Scope',
    'Organization type',
    'Organization',
    'Domain',
    'City',
    'External contact',
    'NAU contact',
    'Signature date',
    'Expiration date',
    'Status',
    'Document URL',
    'Observation'
  ];

  const rows = state.conventions.map(
    (convention) => [
      convention.title,
      convention.description,
      convention.convention_type,
      convention.convention_group,
      convention.scope,
      convention.partner_type,
      convention.partner_name,
      convention.domain_name,
      cityLabel(convention),
      convention.external_contact,
      convention.nau_contact,
      convention.start_date,
      convention.end_date,
      convention.status,
      convention.document_url,
      convention.observation
    ]
  );

  const csv = [headers, ...rows]
    .map((row) =>
      row.map(csvEscape).join(',')
    )
    .join('\r\n');

  const blob = new Blob([csv], {
    type: 'text/csv;charset=utf-8;'
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = 'nau-conventions.csv';

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

/* -----------------------------------
   Logout and initialization
----------------------------------- */

async function logout() {
  try {
    await apiRequest('/api/auth/logout', {
      method: 'POST'
    });

    window.location.href = '/';
  } catch (error) {
    setMessage(
      pageMessage,
      error.message,
      'error'
    );
  }
}

async function initialize() {
  try {
    await apiRequest(
      '/api/admin/conventions/stats'
    );

    if (adminUser) {
      adminUser.textContent = 'Administrator';
    }

    await Promise.all([
      loadStats(),
      loadDomains(),
      loadConventions(),
      loadAnalytics(),
      loadConventionsByDate()
    ]);
  } catch (error) {
    if (
      error.message === 'Not authenticated' ||
      error.message === 'Admin access required'
    ) {
      window.location.href = '/';
      return;
    }

    setMessage(
      pageMessage,
      error.message,
      'error'
    );
  }
}

conventionForm?.addEventListener(
  'submit',
  saveConvention
);

cancelEditButton?.addEventListener(
  'click',
  resetConventionForm
);

searchForm?.addEventListener(
  'submit',
  (event) => {
    event.preventDefault();

    state.page = 1;

    loadConventions().catch((error) => {
      setMessage(
        pageMessage,
        error.message,
        'error'
      );
    });
  }
);

resetSearchButton?.addEventListener(
  'click',
  () => {
    searchForm.reset();

    state.page = 1;

    loadConventions().catch((error) => {
      setMessage(
        pageMessage,
        error.message,
        'error'
      );
    });
  }
);

previousPageButton?.addEventListener(
  'click',
  () => {
    if (state.page <= 1) {
      return;
    }

    state.page -= 1;

    loadConventions().catch((error) => {
      setMessage(
        pageMessage,
        error.message,
        'error'
      );
    });
  }
);

nextPageButton?.addEventListener(
  'click',
  () => {
    if (state.page >= state.totalPages) {
      return;
    }

    state.page += 1;

    loadConventions().catch((error) => {
      setMessage(
        pageMessage,
        error.message,
        'error'
      );
    });
  }
);

domainForm?.addEventListener(
  'submit',
  createDomain
);

logoutButton?.addEventListener(
  'click',
  logout
);

exportButton?.addEventListener(
  'click',
  exportCsv
);

initialize();