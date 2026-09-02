'use strict';

(() => {
  const STORAGE_KEY = 'billingfixpro.invoiceTracker.v2';
  const STATUS_LABELS = {
    sent: 'Sent', viewed: 'Viewed', partial: 'Partially paid', paid: 'Paid',
    disputed: 'Disputed', written_off: 'Written off',
  };
  const AGING_BUCKETS = ['Current', '1-30 days', '31-60 days', '61-90 days', '90+ days'];
  const $ = (id) => document.getElementById(id);
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  let records = loadRecords();

  function localISO(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function utcDay(value) {
    const parts = String(value || '').split('-').map(Number);
    return parts.length === 3 && parts.every(Number.isFinite) ? Date.UTC(parts[0], parts[1] - 1, parts[2]) : NaN;
  }

  function daysPastDue(dueDate) {
    const due = utcDay(dueDate);
    const today = utcDay(localISO());
    return Number.isFinite(due) ? Math.max(0, Math.floor((today - due) / 86400000)) : 0;
  }

  function balance(record) {
    return Math.max(0, Number(record.amount) - Number(record.amountPaid));
  }

  function isClosed(record) {
    return record.status === 'paid' || record.status === 'written_off' || balance(record) === 0;
  }

  function agingBucket(record) {
    if (isClosed(record)) return null;
    const days = daysPastDue(record.dueDate);
    if (days === 0) return 'Current';
    if (days <= 30) return '1-30 days';
    if (days <= 60) return '31-60 days';
    if (days <= 90) return '61-90 days';
    return '90+ days';
  }

  function cleanRecord(value) {
    if (!value || typeof value !== 'object') return null;
    const amount = Number(value.amount);
    const amountPaid = Number(value.amountPaid);
    if (!value.id || !value.invoiceNumber || !value.client || !value.issueDate || !value.dueDate) return null;
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(amountPaid) || amountPaid < 0 || amountPaid > amount) return null;
    return {
      id: String(value.id), invoiceNumber: String(value.invoiceNumber).slice(0, 60), client: String(value.client).slice(0, 100),
      issueDate: String(value.issueDate), dueDate: String(value.dueDate), amount, amountPaid,
      status: STATUS_LABELS[value.status] ? value.status : 'sent', owner: String(value.owner || '').slice(0, 80),
      lastContact: String(value.lastContact || ''), nextActionDate: String(value.nextActionDate || ''),
      nextAction: String(value.nextAction || '').slice(0, 300), updatedAt: String(value.updatedAt || ''),
    };
  }

  function loadRecords() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.map(cleanRecord).filter(Boolean) : [];
    } catch (_) {
      return [];
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      return true;
    } catch (_) {
      message('This browser could not save local records. Export a CSV before leaving the page.', 'error');
      return false;
    }
  }

  function message(text, kind = '') {
    const node = $('trackerMessage');
    node.textContent = text;
    node.className = `tracker-message ${kind}`.trim();
  }

  function appendTextCell(row, text, className = '') {
    const cell = document.createElement('td');
    if (className) cell.className = className;
    cell.textContent = text;
    row.appendChild(cell);
    return cell;
  }

  function renderSummary() {
    const open = records.reduce((sum, record) => sum + (isClosed(record) ? 0 : balance(record)), 0);
    const overdue = records.reduce((sum, record) => sum + (!isClosed(record) && daysPastDue(record.dueDate) > 0 ? balance(record) : 0), 0);
    const paid = records.reduce((sum, record) => sum + Number(record.amountPaid), 0);
    $('summaryOutstanding').textContent = money.format(open);
    $('summaryOverdue').textContent = money.format(overdue);
    $('summaryPaid').textContent = money.format(paid);
    $('summaryCount').textContent = String(records.length);
  }

  function renderAging() {
    const sums = Object.fromEntries(AGING_BUCKETS.map((key) => [key, 0]));
    records.forEach((record) => {
      const bucket = agingBucket(record);
      if (bucket) sums[bucket] += balance(record);
    });
    const grid = $('agingGrid');
    grid.replaceChildren();
    AGING_BUCKETS.forEach((bucket) => {
      const item = document.createElement('div');
      item.className = 'aging-cell';
      const label = document.createElement('span');
      const value = document.createElement('strong');
      label.textContent = bucket;
      value.textContent = money.format(sums[bucket]);
      item.append(label, value);
      grid.appendChild(item);
    });
  }

  function renderRows() {
    const body = $('trackerRows');
    body.replaceChildren();
    const sorted = [...records].sort((a, b) => b.dueDate.localeCompare(a.dueDate) * -1);
    sorted.forEach((record) => {
      const row = document.createElement('tr');
      const identity = appendTextCell(row, `${record.invoiceNumber}\n${record.client}`);
      identity.style.whiteSpace = 'pre-line';

      const due = document.createElement('td');
      due.append(document.createTextNode(record.dueDate));
      if (!isClosed(record) && daysPastDue(record.dueDate) > 0) {
        due.append(document.createElement('br'));
        const badge = document.createElement('span');
        badge.className = 'badge overdue';
        badge.textContent = `${daysPastDue(record.dueDate)} days past due`;
        due.appendChild(badge);
      } else {
        due.append(document.createElement('br'));
        const badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = agingBucket(record) || 'Closed';
        due.appendChild(badge);
      }
      row.appendChild(due);

      const statusCell = document.createElement('td');
      const select = document.createElement('select');
      select.setAttribute('aria-label', `Status for ${record.invoiceNumber}`);
      Object.entries(STATUS_LABELS).forEach(([value, label]) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        option.selected = record.status === value;
        select.appendChild(option);
      });
      select.addEventListener('change', () => updateStatus(record.id, select.value));
      statusCell.appendChild(select);
      row.appendChild(statusCell);

      const actionText = [record.owner || 'Unassigned', record.nextActionDate || 'No action date', record.nextAction || 'No next action'].join('\n');
      const actionCell = appendTextCell(row, actionText);
      actionCell.style.whiteSpace = 'pre-line';
      appendTextCell(row, money.format(record.amount), 'amount');
      appendTextCell(row, money.format(balance(record)), 'amount');

      const actions = document.createElement('td');
      actions.className = 'row-actions';
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.textContent = 'Edit';
      edit.addEventListener('click', () => editRecord(record.id));
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Delete';
      remove.addEventListener('click', () => deleteRecord(record.id));
      actions.append(edit, remove);
      row.appendChild(actions);
      body.appendChild(row);
    });
    $('emptyState').hidden = records.length > 0;
  }

  function render() {
    renderSummary();
    renderAging();
    renderRows();
  }

  function formValue(id) {
    return $(id).value.trim();
  }

  function saveRecord(event) {
    event.preventDefault();
    const amount = Number(formValue('invoiceAmount'));
    const amountPaid = Number(formValue('amountPaid'));
    const issueDate = formValue('issueDate');
    const dueDate = formValue('dueDate');
    const recordId = formValue('recordId');
    const invoiceNumber = formValue('invoiceNumber');
    if (!invoiceNumber || !formValue('clientName') || !issueDate || !dueDate || !Number.isFinite(amount) || amount <= 0) {
      message('Enter an invoice number, client, both dates, and an amount greater than zero.', 'error');
      return;
    }
    if (!Number.isFinite(amountPaid) || amountPaid < 0 || amountPaid > amount) {
      message('Amount paid must be between zero and the invoice amount.', 'error');
      return;
    }
    if (utcDay(dueDate) < utcDay(issueDate)) {
      message('Due date cannot be earlier than the issue date.', 'error');
      return;
    }
    if (records.some((record) => record.id !== recordId && record.invoiceNumber.toLowerCase() === invoiceNumber.toLowerCase())) {
      message('Invoice numbers must be unique in this browser ledger.', 'error');
      return;
    }
    let status = formValue('invoiceStatus');
    if (amountPaid === amount) status = 'paid';
    else if (amountPaid > 0 && status !== 'disputed') status = 'partial';
    const record = cleanRecord({
      id: recordId || `${Date.now()}-${Math.random().toString(16).slice(2)}`, invoiceNumber,
      client: formValue('clientName'), issueDate, dueDate, amount, amountPaid, status,
      owner: formValue('owner'), lastContact: formValue('lastContact'), nextActionDate: formValue('nextActionDate'),
      nextAction: formValue('nextAction'), updatedAt: new Date().toISOString(),
    });
    if (recordId) records = records.map((item) => item.id === recordId ? record : item);
    else records.push(record);
    persist();
    resetForm();
    render();
    message(recordId ? 'Invoice record updated.' : 'Invoice record saved in this browser.', 'success');
  }

  function updateStatus(id, status) {
    records = records.map((record) => {
      if (record.id !== id) return record;
      return { ...record, status, amountPaid: status === 'paid' ? record.amount : record.amountPaid, updatedAt: new Date().toISOString() };
    });
    persist();
    render();
    message('Status updated. Reconcile the amount paid with your payment evidence.', 'success');
  }

  function editRecord(id) {
    const record = records.find((item) => item.id === id);
    if (!record) return;
    const values = {
      recordId: record.id, invoiceNumber: record.invoiceNumber, clientName: record.client, issueDate: record.issueDate,
      dueDate: record.dueDate, invoiceAmount: record.amount, amountPaid: record.amountPaid, invoiceStatus: record.status,
      owner: record.owner, lastContact: record.lastContact, nextActionDate: record.nextActionDate, nextAction: record.nextAction,
    };
    Object.entries(values).forEach(([id, value]) => { $(id).value = value; });
    $('saveRecord').textContent = 'Update invoice record';
    $('cancelEdit').hidden = false;
    $('trackerForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
    message(`Editing ${record.invoiceNumber}.`, '');
  }

  function deleteRecord(id) {
    const record = records.find((item) => item.id === id);
    if (!record || !window.confirm(`Delete ${record.invoiceNumber} from this browser ledger?`)) return;
    records = records.filter((item) => item.id !== id);
    persist();
    render();
    message('Invoice record deleted from this browser.', 'success');
  }

  function resetForm() {
    $('trackerForm').reset();
    $('recordId').value = '';
    $('amountPaid').value = '0';
    $('issueDate').value = localISO();
    const due = new Date();
    due.setDate(due.getDate() + 30);
    $('dueDate').value = localISO(due);
    $('saveRecord').textContent = 'Save invoice record';
    $('cancelEdit').hidden = true;
  }

  function loadSample() {
    if (records.length) {
      message('Clear the current browser ledger before loading demo records.', 'error');
      return;
    }
    const day = (offset) => { const date = new Date(); date.setDate(date.getDate() + offset); return localISO(date); };
    records = [
      { id: 'demo-1', invoiceNumber: 'DEMO-1001', client: 'Demo North Studio', issueDate: day(-52), dueDate: day(-22), amount: 2400, amountPaid: 800, status: 'partial', owner: 'Demo: Alex', lastContact: day(-4), nextActionDate: day(1), nextAction: 'Demo: confirm remittance date and attach the prior reply', updatedAt: new Date().toISOString() },
      { id: 'demo-2', invoiceNumber: 'DEMO-1002', client: 'Demo Harbor Works', issueDate: day(-18), dueDate: day(12), amount: 1250, amountPaid: 0, status: 'viewed', owner: 'Demo: Morgan', lastContact: day(-2), nextActionDate: day(8), nextAction: 'Demo: verify approval before due date', updatedAt: new Date().toISOString() },
      { id: 'demo-3', invoiceNumber: 'DEMO-1003', client: 'Demo Cedar Shop', issueDate: day(-95), dueDate: day(-65), amount: 3100, amountPaid: 0, status: 'disputed', owner: 'Demo: Casey', lastContact: day(-1), nextActionDate: day(2), nextAction: 'Demo: reconcile signed scope and disputed line item', updatedAt: new Date().toISOString() },
    ].map(cleanRecord);
    persist();
    render();
    message('Loaded three synthetic demo records. They are not customer data.', 'success');
  }

  function csvCell(value) {
    return `"${String(value ?? '').replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    if (!records.length) { message('Add an invoice record before exporting.', 'error'); return; }
    const headings = ['invoice_number','client','issue_date','due_date','status','days_past_due','amount','amount_paid','balance','aging_bucket','owner','last_contact','next_action_date','next_action','updated_at'];
    const rows = records.map((record) => [record.invoiceNumber,record.client,record.issueDate,record.dueDate,record.status,daysPastDue(record.dueDate),record.amount.toFixed(2),record.amountPaid.toFixed(2),balance(record).toFixed(2),agingBucket(record)||'closed',record.owner,record.lastContact,record.nextActionDate,record.nextAction,record.updatedAt]);
    const csv = [headings, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
    link.download = `invoice-tracker-${localISO()}.csv`;
    document.body.appendChild(link);
    link.click();
    URL.revokeObjectURL(link.href);
    link.remove();
    message('CSV exported. Reconcile it against the accounting system.', 'success');
  }

  function reviewText() {
    const open = records.filter((record) => !isClosed(record)).sort((a, b) => daysPastDue(b.dueDate) - daysPastDue(a.dueDate));
    const total = open.reduce((sum, record) => sum + balance(record), 0);
    const lines = [`WEEKLY INVOICE REVIEW - ${localISO()}`, `Open balance: ${money.format(total)} across ${open.length} invoice(s)`, ''];
    open.forEach((record) => lines.push(`${record.invoiceNumber} | ${record.client} | ${money.format(balance(record))} open | ${daysPastDue(record.dueDate)} days past due | ${STATUS_LABELS[record.status]} | Owner: ${record.owner || 'Unassigned'} | Next: ${record.nextActionDate || 'No date'} - ${record.nextAction || 'No action'}`));
    lines.push('', 'Verify against invoices, payment records, credits, and dispute evidence.');
    return lines.join('\n');
  }

  async function copyReview() {
    if (!records.length) { message('Add an invoice record before copying a review.', 'error'); return; }
    const text = reviewText();
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      if (!document.execCommand('copy')) { area.remove(); message('Copy failed. Use CSV export instead.', 'error'); return; }
      area.remove();
    }
    message('Weekly review copied as plain text.', 'success');
  }

  function clearRecords() {
    if (!records.length) { message('The browser ledger is already empty.', ''); return; }
    if (!window.confirm('Clear every saved invoice record from this browser? Export first if needed.')) return;
    records = [];
    persist();
    resetForm();
    render();
    message('All saved invoice records were cleared from this browser.', 'success');
  }

  $('trackerForm').addEventListener('submit', saveRecord);
  $('cancelEdit').addEventListener('click', () => { resetForm(); message('Edit cancelled.', ''); });
  $('loadSample').addEventListener('click', loadSample);
  $('exportCsv').addEventListener('click', exportCsv);
  $('copyReview').addEventListener('click', copyReview);
  $('clearRecords').addEventListener('click', clearRecords);
  resetForm();
  render();
})();
