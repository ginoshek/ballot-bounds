import { InputError, solve, search } from './solve.mjs';

const $ = id => document.getElementById(id);
const option = i => i < 26 ? String.fromCharCode(65+i) : 'A' + String.fromCharCode(65+i-26);
const fmt = n => BigInt(n).toLocaleString('en-US');
const el = (name, cls, text) => {
  const obj = document.createElement(name);
  if (cls) obj.className = cls;
  if (text !== undefined) obj.textContent = text;
  return obj;
};
const presets = {
  shift: ['33.3 33.4 33','10000'],
  short: ['33 33 34','101'],
  over: ['13 88','8'],
  seek: ['50 50','97','103']
};

function reason(data) {
  const { kind, index, below, above, limit } = data.failure;
  if (kind === 'gap') return 'Option ' + option(index) + ' falls between whole votes. ' +
    fmt(below) + ' is too few and ' + fmt(above) + ' is too many to display ' + data.labels[index] + '.';
  const direction = kind === 'excess' ? 'at least ' : 'at most ';
  return 'These percentages allow ' + direction + fmt(limit) +
    ' votes in total. The stated total is ' + fmt(data.total) + '.';
}

function header(parent, label, title, desc, tone) {
  parent.append(el('div','mono badge ' + tone,label), el('h2','title',title), el('p','note',desc));
  $('status').textContent = label + '. ' + title + ' ' + desc;
}

function leadersTitle(rows) {
  const names = rows.flatMap((r,i) => r.solo ? [option(i)] : []);
  if (!names.length) return 'First place must be shared.';
  if (names.length === 1) return 'Only ' + names[0] + ' can win outright.';
  if (names.length === 2) return names.join(' or ') + ' could win.';
  return names.length + ' options could win.';
}

function margin(votes) {
  const order = votes.map((x,i) => ({ count: BigInt(x), i }));
  order.sort((a,b) => a.count < b.count ? 1 : a.count === b.count ? 0 : -1);
  const diff = order[0].count - order[1].count;
  if (!diff) return 'A tie for first place';
  return option(order[0].i) + ' leads by ' + fmt(diff) + (diff === 1n ? ' vote' : ' votes');
}

function voteTable(data) {
  const table = el('table','counts');
  table.append(el('caption','sr','Published shares, tight vote bounds, possible leaders and selected example'));
  const headings = el('tr');
  for (const label of ['Share','Possible votes','First place','Example']) {
    headings.append(el('th','',label));
  }
  table.createTHead().append(headings);
  const body = table.createTBody();
  const rows = [];
  for (const [i,label] of data.labels.entries()) {
    const row = body.insertRow();
    const name = el('th','group');
    name.scope = 'row';
    name.append(el('span','letter',option(i)),document.createTextNode(label));
    row.append(name);
    const low = fmt(data.min[i]), high = fmt(data.max[i]);
    row.insertCell().textContent = low === high ? low : low + '–' + high;
    const leader = data.leaders[i];
    const labelText = leader.solo ? 'Can win' : leader.votes ? 'Tie only' : 'Out';
    row.insertCell().append(el('span',leader.votes ? 'possible':'out',labelText));
    rows.push(row.insertCell());
  }
  return { table, rows };
}

function illustration(data, parent) {
  const {table,rows} = voteTable(data);
  const lead = el('h3');
  const choices = el('div','choices');
  const description = el('p','caption');
  const all = [];
  const add = (title,votes) => {
    // A leader's example can coincide with one of the two extreme tallies.
    if (all.some(a => a.votes.join() === votes.join())) return;
    all.push({title,votes});
  };
  data.leaders.forEach((l,i) => {
    if (l.votes) add(option(i) + (l.solo ? ' wins' : ' ties'),l.votes);
  });
  data.examples.forEach((v,i) => add('Tally ' + (i+1),v));
  const buttons = all.map(({title,votes},i) => {
    const b = el('button','',title);
    b.type = 'button';
    b.onclick = () => select(i,votes);
    choices.append(b);
    return b;
  });
  function select(idx, votes) {
    buttons.forEach((b,j) => b.setAttribute('aria-pressed',String(j===idx)));
    const largest = votes.map(BigInt).reduce((x,y) => x>y?x:y);
    rows.forEach((cell,j) => {
      cell.textContent = fmt(votes[j]);
      cell.parentElement.classList.toggle('lead', BigInt(votes[j]) === largest);
    });
    lead.textContent = margin(votes);
    description.textContent = 'Whole votes · ' + fmt(data.total) + ' in all';
    $('status').textContent = $('report').querySelector('h2').textContent + ' ' + lead.textContent + '. ' + votes.map((n,i) => option(i) + ' ' + fmt(n)).join(', ');
  }
  // Show the last available leader first. The opening example exposes
  // the surprising outcome that a lower printed percentage can win.
  const initial = Math.max(0, all.findLastIndex(x => x.title.endsWith(' wins')));
  select(initial,all[initial].votes);
  const head = el('div','heading');
  head.append(lead,description);
  const witness = el('div','witness');
  witness.append(head);
  if (all.length > 1) {
    witness.append(el('p','switch-label','Show another possible tally'),choices);
  }
  parent.append(table,witness);
  if (data.status === 'multiple') {
    parent.append(el('p','foot','Each range is exact for that option. The endpoints may require different tallies. The highlighted example always adds up.'));
  }
}

function draw(data) {
  const report = $('report');
  report.replaceChildren();
  if (data.failure) {
    header(report,fmt(data.total) + ' votes · No solution','The numbers don’t fit.',reason(data),'no');
    report.append(el('p','notice','Check the total, rounding convention and omitted categories before drawing conclusions.'));
    return;
  }
  const unique = data.status === 'unique';
  header(report, fmt(data.total) + ' votes · ' + (unique ? 'Unique tally' : 'Multiple tallies'),
    leadersTitle(data.leaders), unique ? 'Only one set of whole votes matches these figures.' :
    'The published shares allow more than one set of whole votes.','yes');
  illustration(data,report);
}

function rangeMode(isRange) {
  $('single').hidden = isRange;
  $('both').hidden = !isRange;
}

function listMatches(values, shares) {
  const slot = $('range');
  const report = $('report');
  if (!values.length) {
    header(report,'Search complete','No matching total.','No integer total from ' +
      fmt($('from').value) + ' through ' + fmt($('to').value) + ' fits these percentages.','no');
    return;
  }
  const list = el('select');
  list.id = 'matched';
  const label = el('label','',fmt(values.length) + (values.length===1?' matching total':' matching totals'));
  label.htmlFor = list.id;
  for (const n of values) list.append(new Option(fmt(n) + ' votes',n));
  list.onchange = () => draw(solve(list.value, shares));
  slot.replaceChildren(label,list);
  slot.hidden = false;
  list.onchange();
}

function invalidate() {
  $('status').textContent = '';
  $('error').hidden = true;
  $('range').hidden = true;
  $('report').replaceChildren();
  for (const field of ['shares','total','from','to']) $(field).removeAttribute('aria-invalid');
}
function run(scroll = true) {
  invalidate();
  const shares = $('shares').value;
  const multi = $('form').elements.mode.value === 'range';
  rangeMode(multi);
  try {
    if (multi) listMatches(search($('from').value,$('to').value,shares),shares);
    else draw(solve($('total').value,shares));
  } catch (error) {
    if (!(error instanceof InputError)) throw error;
    const fields = error.field === 'shares' ? ['shares'] : multi ? ['from','to'] : ['total'];
    for (const key of fields) $(key).setAttribute('aria-invalid','true');
    $('error').textContent = error.message;
    $('error').hidden = false;
    if (scroll) $(fields[0]).focus();
    return;
  }
  if (scroll && matchMedia('(max-width: 880px)').matches) $('results').scrollIntoView({block:'start'});
}
$('form').onsubmit = event => { event.preventDefault(); run(); };
$('form').oninput = () => {
  invalidate();
  rangeMode($('form').elements.mode.value === 'range');
  $('report').append(el('p','mono','Awaiting a check'),el('p','note','Check the new figures to see the compatible tallies.'));
};
function loadExample(key) {
  const [text,a,b] = presets[key];
  $('shares').value = text;
  $('form').elements.mode.value = b ? 'range':'one';
  if (b) { $('from').value = a; $('to').value = b; }
  else $('total').value = a;
  run();
}
for (const button of $('cases').children) button.onclick = () => loadExample(button.dataset.id);
// The first render doesn't steal focus or scroll away from the form.
run(false);
