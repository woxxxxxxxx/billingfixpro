'use strict';
(function () {
  const el = id => document.getElementById(id);
  const money = cents => '$' + (cents / 100).toFixed(2);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let generatedText = '';

  function invalidate() {
    generatedText = '';
    el('output').style.display = 'none';
    el('preview').replaceChildren();
    el('preview-txt').textContent = '';
    el('copyFallback').hidden = true;
    el('copyFallback').value = '';
    el('copyStatus').textContent = '';
    el('formError').textContent = '';
  }
  function number(input, label, maximum, precision) {
    const raw = input.value.trim();
    const value = Number(raw);
    if (!raw || !Number.isFinite(value) || value < 0 || value > maximum || Math.abs(value * 10 ** precision - Math.round(value * 10 ** precision)) > 0.000001) {
      throw new Error(label + ' must be between 0 and ' + maximum + ', with at most ' + precision + ' decimal places.');
    }
    return value;
  }
  function values() {
    let subtotal = 0;
    const items = [];
    for (const [index, row] of Array.from(el('lineItems').rows).entries()) {
      const inputs = row.querySelectorAll('input');
      const description = inputs[0].value.trim();
      const qty = number(inputs[1], 'Item ' + (index + 1) + ' quantity', 1000000, 4);
      const price = number(inputs[2], 'Item ' + (index + 1) + ' unit price', 1000000000, 2);
      // Ignore only a pristine unused row; partial rows must not disappear silently.
      if (!description && qty === 1 && price === 0) continue;
      if (!description || qty <= 0) throw new Error('Each item needs a description and a quantity greater than zero.');
      const cents = Math.round((qty * price + Number.EPSILON) * 100);
      subtotal += cents;
      if (!Number.isSafeInteger(subtotal) || subtotal > 100000000000) throw new Error('The subtotal must not exceed $1,000,000,000.00.');
      items.push({ description, qty, price, cents, row });
    }
    const discountRate = number(el('discount'), 'Discount', 100, 2);
    const taxRate = number(el('taxRate'), 'Tax rate', 100, 2);
    const discount = Math.round(subtotal * discountRate / 100);
    const tax = Math.round((subtotal - discount) * taxRate / 100);
    return { items, subtotal, discountRate, taxRate, discount, tax, total: subtotal - discount + tax };
  }
  function calcTotals() {
    try {
      const v = values();
      Array.from(el('lineItems').rows).forEach(row => { row.cells[3].textContent = '$0.00'; });
      v.items.forEach(item => { item.row.cells[3].textContent = money(item.cents); });
      el('subtotal').textContent = money(v.subtotal);
      el('discountAmt').textContent = '-' + money(v.discount);
      el('taxAmt').textContent = money(v.tax);
      el('totalAmt').textContent = money(v.total);
    } catch (_) {
      ['subtotal', 'discountAmt', 'taxAmt', 'totalAmt'].forEach(id => { el(id).textContent = 'Check inputs'; });
    }
  }
  function addRow() {
    const row = el('lineItems').insertRow();
    row.innerHTML = '<td data-label="Description"><input type="text" aria-label="Line item description" placeholder="Item description"></td>' +
      '<td data-label="Qty"><input type="number" aria-label="Line item quantity" value="1" min="0.0001" step="0.0001"></td>' +
      '<td data-label="Rate ($)"><input type="number" aria-label="Line item unit price" value="0" min="0" step="0.01"></td>' +
      '<td data-label="Total">$0.00</td><td><button type="button" class="remove-item" aria-label="Remove item" title="Remove item">&times;</button></td>';
    row.querySelector('button').addEventListener('click', () => { row.remove(); invalidate(); calcTotals(); });
    invalidate();
    calcTotals();
  }
  function generateDoc() {
    invalidate();
    try {
      const v = values();
      for (const [id, label] of [['from', 'Purchasing organization'], ['to', 'Vendor'], ['invNum', 'BPO number'], ['invDate', 'Effective date'], ['dueDate', 'Expiration date']]) {
        if (!el(id).value.trim()) throw new Error(label + ' is required.');
      }
      if (el('dueDate').value < el('invDate').value) throw new Error('Expiration date must be on or after the effective date.');
      const maximum = number(el('maxVal'), 'Maximum BPO value', 1000000000, 2);
      if (maximum <= 0) throw new Error('Maximum BPO value must be greater than zero.');
      if (!v.items.length) throw new Error('Add at least one item with a description and quantity.');
      if (v.total > Math.round(maximum * 100)) throw new Error('The estimated order total exceeds the maximum BPO value.');
      const period = el('contractPeriod').value.trim();
      const notes = el('notes').value.trim();
      const extra = [period ? 'Contract period: ' + period : '', 'Maximum authorized value: ' + money(Math.round(maximum * 100))].filter(Boolean).join(' | ');
      const lines = v.items.map(i => '<tr><td>' + esc(i.description) + '</td><td>' + i.qty + '</td><td>' + money(Math.round(i.price * 100)) + '</td><td>' + money(i.cents) + '</td></tr>').join('');
      el('preview').innerHTML = generateInvoiceHTML(esc(el('from').value.trim()), esc(el('to').value.trim()), esc(el('invNum').value.trim()), el('invDate').value, el('dueDate').value, lines, v.subtotal / 100, v.discount / 100, v.tax / 100, v.total / 100, esc(notes), v.taxRate, esc(extra));
      generatedText = ['Blanket Purchase Order', 'BPO #: ' + el('invNum').value.trim(), 'Purchaser: ' + el('from').value.trim(), 'Vendor: ' + el('to').value.trim(), 'Effective: ' + el('invDate').value, 'Expires: ' + el('dueDate').value, extra, '', 'Items:', ...v.items.map(i => i.description + ' | Qty: ' + i.qty + ' | Unit price: ' + money(Math.round(i.price * 100)) + ' | Total: ' + money(i.cents)), '', 'Subtotal: ' + money(v.subtotal), 'Discount (' + v.discountRate + '%): -' + money(v.discount), 'Tax (' + v.taxRate + '%): ' + money(v.tax), 'Order total: ' + money(v.total), notes ? 'Terms / notes:\n' + notes : ''].filter(x => x !== '').join('\n');
      el('preview-txt').textContent = generatedText;
      el('output').style.display = 'block';
      el('output').scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (typeof gtag === 'function') gtag('event', 'document_generated', { document_type: 'blanket_purchase_order' });
    } catch (error) {
      el('formError').textContent = error.message;
      el('formError').focus();
    }
  }
  async function copyText() {
    if (!generatedText) return;
    const text = generatedText;
    try {
      await navigator.clipboard.writeText(text);
      if (generatedText !== text) return;
      el('copyStatus').textContent = 'Copied.';
      el('copyFallback').hidden = true;
    } catch (_) {
      if (generatedText !== text) return;
      el('copyStatus').textContent = 'Clipboard access is unavailable. Select and copy the text below.';
      el('copyFallback').value = text;
      el('copyFallback').hidden = false;
      el('copyFallback').focus();
      el('copyFallback').select();
    }
  }
  function printDoc() { if (generatedText) window.print(); }
  Object.assign(window, { addRow, calcTotals, generateInvoice: generateDoc, generateDoc, copyText, printDoc });
  document.querySelectorAll('.form-card').forEach(form => form.addEventListener('input', () => { invalidate(); calcTotals(); }));
  addRow();
  document.querySelectorAll('.faq-item h3').forEach(q => q.addEventListener('click', () => q.parentElement.classList.toggle('open')));
})();
