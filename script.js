const $ = id => document.getElementById(id);

const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; }
  catch { return fallback; }
};
const save = () => {
  localStorage.setItem('trains', JSON.stringify(trains));
  localStorage.setItem('bookings', JSON.stringify(bookings));
};

let trains = load('trains', [
  { no: '12951', name: 'Mumbai Rajdhani', from: 'Mumbai', to: 'Delhi', time: '17:00', fare: 2800, seats: 100 },
  { no: '12301', name: 'Howrah Rajdhani', from: 'Kolkata', to: 'Delhi', time: '16:50', fare: 2900, seats: 80 },
  { no: '12007', name: 'Shatabdi Express', from: 'Chennai', to: 'Mysuru', time: '06:00', fare: 1200, seats: 60 }
]);
let bookings = load('bookings', []);

// Escape user text before putting it into HTML
const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Today's date in local time (YYYY-MM-DD)
const today = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

const seatsLeft = (train, date) => train.seats - bookings
  .filter(b => b.trainNo === train.no && b.date === date)
  .reduce((sum, b) => sum + b.seats, 0);

function show(message, isError = false) {
  $('msg').textContent = message;
  $('msg').className = isError ? 'error' : '';
}

function openTab(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.id === name));
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  show('');
}

function renderTrains() {
  const from = $('from').value.trim().toLowerCase();
  const to = $('to').value.trim().toLowerCase();
  const list = trains.filter(t => t.from.toLowerCase().includes(from) && t.to.toLowerCase().includes(to));

  $('trainRows').innerHTML = list.map(t => `
    <tr>
      <td>${esc(t.no)}</td><td>${esc(t.name)}</td>
      <td>${esc(t.from)} → ${esc(t.to)}</td><td>${esc(t.time)}</td>
      <td>₹${t.fare}</td><td>${t.seats}</td>
      <td>
        <button data-book="${esc(t.no)}">Book</button>
        <button class="danger" data-delete="${esc(t.no)}">Delete</button>
      </td>
    </tr>`).join('') || '<tr><td colspan="7">No trains found</td></tr>';

  $('bTrain').innerHTML = trains.map(t =>
    `<option value="${esc(t.no)}">${esc(t.no)} - ${esc(t.name)} (₹${t.fare})</option>`).join('');
}

function renderBookings() {
  const q = $('pnrSearch').value.trim().toLowerCase();
  const list = bookings.filter(b => b.pnr.includes(q) || b.name.toLowerCase().includes(q));

  $('bookingRows').innerHTML = list.map(b => `
    <tr>
      <td>${b.pnr}</td><td>${esc(b.name)} (${b.age})</td><td>${esc(b.trainName)}</td>
      <td>${b.date}</td><td>${b.seats}</td><td>₹${b.total}</td>
      <td><button class="danger" data-cancel="${b.pnr}">Cancel</button></td>
    </tr>`).join('') || '<tr><td colspan="7">No bookings found</td></tr>';
}

document.querySelector('nav').addEventListener('click', e => {
  if (e.target.dataset.tab) openTab(e.target.dataset.tab);
});
['from', 'to'].forEach(id => $(id).addEventListener('input', renderTrains));
$('pnrSearch').addEventListener('input', renderBookings);

$('trainRows').addEventListener('click', e => {
  const { book, delete: del } = e.target.dataset;
  if (book) { openTab('book'); $('bTrain').value = book; }
  if (del) {
    if (bookings.some(b => b.trainNo === del && b.date >= today()))
      return show('Cancel upcoming bookings for this train first.', true);
    if (!confirm('Delete this train?')) return;
    trains = trains.filter(t => t.no !== del);
    save(); renderTrains(); show('Train deleted.');
  }
});

$('bookForm').addEventListener('submit', e => {
  e.preventDefault();
  const train = trains.find(t => t.no === $('bTrain').value);
  const name = $('bName').value.trim();
  const date = $('bDate').value;
  const seats = Number($('bSeats').value);

  if (!train || !name) return show('Choose a train and enter a name.', true);
  if (date < today()) return show('Journey date cannot be in the past.', true);
  const left = seatsLeft(train, date);
  if (seats > left) return show(`Only ${left} seats left on that date.`, true);

  let pnr;
  do { pnr = String(Math.floor(1e9 + Math.random() * 9e9)); }
  while (bookings.some(b => b.pnr === pnr));

  bookings.push({ pnr, name, age: Number($('bAge').value), date, seats,
    trainNo: train.no, trainName: train.name, total: seats * train.fare });
  save(); renderBookings();
  e.target.reset();
  show(`Ticket booked! Your PNR is ${pnr}`);
});

$('bookingRows').addEventListener('click', e => {
  const pnr = e.target.dataset.cancel;
  if (!pnr || !confirm('Cancel this ticket?')) return;
  bookings = bookings.filter(b => b.pnr !== pnr);
  save(); renderBookings(); show('Ticket cancelled.');
});

$('trainForm').addEventListener('submit', e => {
  e.preventDefault();
  const no = $('tNo').value.trim();
  if (trains.some(t => t.no === no)) return show('Train number already exists.', true);
  trains.push({ no, name: $('tName').value.trim(), from: $('tFrom').value.trim(),
    to: $('tTo').value.trim(), time: $('tTime').value,
    fare: Number($('tFare').value), seats: Number($('tSeats').value) });
  save(); renderTrains();
  e.target.reset();
  openTab('trains');
  show('Train added.');
});

$('bDate').min = today();
renderTrains();
renderBookings();
