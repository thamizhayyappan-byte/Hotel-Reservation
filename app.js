/* ============================================================
   Hotel Reservation System — OOP + localStorage Persistence
   ============================================================ */

// ─── Room Class ─────────────────────────────────────────────
class Room {
  constructor(id, name, category, price, description, amenities, maxGuests, totalRooms, imageUrl) {
    this.id = id;
    this.name = name;
    this.category = category;          // 'standard' | 'deluxe' | 'suite'
    this.pricePerNight = price;
    this.description = description;
    this.amenities = amenities;        // string[]
    this.maxGuests = maxGuests;
    this.totalRooms = totalRooms;
    this.imageUrl = imageUrl;
  }

  getAvailableCount(reservations, checkIn, checkOut) {
    if (!checkIn || !checkOut) return this.totalRooms;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const booked = reservations.filter(r =>
      r.roomId === this.id &&
      r.status === 'confirmed' &&
      new Date(r.checkIn) < end &&
      new Date(r.checkOut) > start
    ).length;
    return Math.max(0, this.totalRooms - booked);
  }

  isAvailable(reservations, checkIn, checkOut) {
    return this.getAvailableCount(reservations, checkIn, checkOut) > 0;
  }
}

// ─── Reservation Class ──────────────────────────────────────
class Reservation {
  constructor(roomId, guestName, email, phone, checkIn, checkOut, guests, totalPrice) {
    this.id = Reservation.generateId();
    this.roomId = roomId;
    this.guestName = guestName;
    this.email = email;
    this.phone = phone;
    this.checkIn = checkIn;
    this.checkOut = checkOut;
    this.guests = guests;
    this.totalPrice = totalPrice;
    this.status = 'confirmed';         // 'confirmed' | 'cancelled'
    this.paymentStatus = 'paid';
    this.createdAt = new Date().toISOString();
  }

  static generateId() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let id = 'RES-';
    for (let i = 0; i < 8; i++) id += chars.charAt(Math.floor(Math.random() * chars.length));
    return id;
  }

  cancel() {
    this.status = 'cancelled';
    this.paymentStatus = 'refunded';
  }

  getNights() {
    const ms = new Date(this.checkOut) - new Date(this.checkIn);
    return Math.max(1, Math.ceil(ms / 86400000));
  }
}

// ─── Payment Class ──────────────────────────────────────────
class Payment {
  constructor(reservationId, amount, cardLast4) {
    this.id = 'PAY-' + Date.now().toString(36).toUpperCase();
    this.reservationId = reservationId;
    this.amount = amount;
    this.cardLast4 = cardLast4;
    this.status = 'completed';
    this.processedAt = new Date().toISOString();
  }

  static validate(cardNumber, expiry, cvv, name) {
    const errors = [];
    if (!name || name.trim().length < 2) errors.push('Cardholder name is required');
    const cleanCard = (cardNumber || '').replace(/\s/g, '');
    if (!/^\d{16}$/.test(cleanCard)) errors.push('Card number must be 16 digits');
    if (!/^\d{2}\/\d{2}$/.test(expiry || '')) errors.push('Expiry must be MM/YY format');
    if (!/^\d{3,4}$/.test(cvv || '')) errors.push('CVV must be 3-4 digits');
    return errors;
  }

  static simulate() {
    return new Promise(resolve => setTimeout(resolve, 1800));
  }
}

// ─── DataStore (localStorage wrapper) ───────────────────────
class DataStore {
  static KEYS = { reservations: 'hotel_reservations', payments: 'hotel_payments' };

  static load(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; }
    catch { return []; }
  }

  static save(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  static getReservations() { return this.load(this.KEYS.reservations); }
  static saveReservations(data) { this.save(this.KEYS.reservations, data); }
  static getPayments() { return this.load(this.KEYS.payments); }
  static savePayments(data) { this.save(this.KEYS.payments, data); }
}

// ─── HotelApp (Main Controller) ─────────────────────────────
class HotelApp {
  constructor() {
    this.rooms = this.initRooms();
    this.reservations = DataStore.getReservations();
    this.payments = DataStore.getPayments();
    this.currentPage = 'home';
    this.bookingRoom = null;
    this.bookingStep = 1;
    this.viewingReservation = null;

    this.init();
  }

  // ── Seed Room Data ──
  initRooms() {
    return [
      new Room(1, 'Classic Comfort Room', 'standard', 89,
        'A cozy retreat with modern amenities, perfect for business travelers and weekend getaways.',
        ['Wi-Fi', 'TV', 'Mini Bar', 'Air Conditioning', 'Room Service'],
        2, 10,
        'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600&q=80'),
      new Room(2, 'Urban Standard Room', 'standard', 99,
        'Contemporary design meets comfort with city views and a relaxing workspace.',
        ['Wi-Fi', 'TV', 'Work Desk', 'Coffee Maker', 'Safe'],
        2, 8,
        'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&q=80'),
      new Room(3, 'Deluxe Garden View', 'deluxe', 179,
        'Spacious room overlooking the lush gardens, featuring premium bedding and a spa-style bathroom.',
        ['Wi-Fi', 'TV', 'Mini Bar', 'Bathrobe', 'Garden View', 'Breakfast'],
        3, 6,
        'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600&q=80'),
      new Room(4, 'Deluxe Ocean Breeze', 'deluxe', 219,
        'Wake up to ocean panoramas with floor-to-ceiling windows and a private balcony.',
        ['Wi-Fi', 'TV', 'Balcony', 'Ocean View', 'Minibar', 'Breakfast', 'Spa Access'],
        3, 5,
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80'),
      new Room(5, 'Presidential Suite', 'suite', 449,
        'The pinnacle of luxury — a sprawling suite with a living room, dining area, and private terrace.',
        ['Wi-Fi', 'TV', 'Living Room', 'Dining Area', 'Terrace', 'Butler Service', 'Jacuzzi', 'Breakfast'],
        4, 3,
        'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=600&q=80'),
      new Room(6, 'Royal Penthouse Suite', 'suite', 699,
        'Our crown jewel — an exclusive penthouse with 360° views, private pool, and bespoke concierge.',
        ['Wi-Fi', 'TV', 'Private Pool', 'Panoramic View', 'Butler', 'Concierge', 'Helicopter Pad', 'All Meals'],
        6, 2,
        'https://images.unsplash.com/photo-1602002418816-5c0aeef426aa?w=600&q=80'),
    ];
  }

  // ── Initialize App ──
  init() {
    this.cacheDOM();
    this.bindEvents();
    this.renderPage('home');
    this.setupNavScroll();
    this.createParticles();
    this.updateStats();
  }

  cacheDOM() {
    this.navLinks = document.querySelectorAll('.nav-links a');
    this.pageViews = document.querySelectorAll('.page-view');
    this.toastContainer = document.getElementById('toast-container');
    this.modalOverlay = document.getElementById('modal-overlay');
    this.modalContent = document.getElementById('modal-content');
    this.roomsGrid = document.getElementById('rooms-grid');
    this.reservationsList = document.getElementById('reservations-list');
    this.searchInput = document.getElementById('search-input');
    this.filterCategory = document.getElementById('filter-category');
    this.filterPrice = document.getElementById('filter-price');
    this.filterAvailability = document.getElementById('filter-availability');
    this.particlesContainer = document.getElementById('hero-particles');
  }

  bindEvents() {
    // Nav
    this.navLinks.forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        this.renderPage(link.dataset.page);
      });
    });

    // Hero CTA
    document.getElementById('cta-explore')?.addEventListener('click', () => this.renderPage('rooms'));
    document.getElementById('cta-reservations')?.addEventListener('click', () => this.renderPage('reservations'));

    // Search & Filter
    this.searchInput?.addEventListener('input', () => this.renderRooms());
    this.filterCategory?.addEventListener('change', () => this.renderRooms());
    this.filterPrice?.addEventListener('change', () => this.renderRooms());
    this.filterAvailability?.addEventListener('change', () => this.renderRooms());

    // Modal close
    this.modalOverlay?.addEventListener('click', e => {
      if (e.target === this.modalOverlay) this.closeModal();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') this.closeModal(); });
  }

  // ── Navigation ──
  renderPage(page) {
    this.currentPage = page;
    this.pageViews.forEach(v => v.classList.toggle('active', v.id === `page-${page}`));
    this.navLinks.forEach(l => l.classList.toggle('active', l.dataset.page === page));

    if (page === 'rooms') this.renderRooms();
    if (page === 'reservations') this.renderReservations();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  setupNavScroll() {
    const nav = document.querySelector('.navbar');
    window.addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', window.scrollY > 40);
    });
  }

  // ── Particles ──
  createParticles() {
    if (!this.particlesContainer) return;
    for (let i = 0; i < 30; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      p.style.left = Math.random() * 100 + '%';
      p.style.animationDuration = (6 + Math.random() * 10) + 's';
      p.style.animationDelay = (Math.random() * 8) + 's';
      p.style.width = p.style.height = (2 + Math.random() * 4) + 'px';
      this.particlesContainer.appendChild(p);
    }
  }

  updateStats() {
    const confirmed = this.reservations.filter(r => r.status === 'confirmed').length;
    document.getElementById('stat-rooms').textContent = this.rooms.reduce((a, r) => a + r.totalRooms, 0);
    document.getElementById('stat-bookings').textContent = confirmed;
    document.getElementById('stat-categories').textContent = '3';
  }

  // ── Rooms Rendering ──
  renderRooms() {
    const q = (this.searchInput?.value || '').toLowerCase();
    const cat = this.filterCategory?.value || 'all';
    const price = this.filterPrice?.value || 'all';
    const avail = this.filterAvailability?.value || 'all';

    let filtered = this.rooms.filter(r => {
      if (q && !r.name.toLowerCase().includes(q) && !r.category.includes(q) && !r.description.toLowerCase().includes(q)) return false;
      if (cat !== 'all' && r.category !== cat) return false;
      if (avail === 'available' && !r.isAvailable(this.reservations)) return false;
      if (avail === 'unavailable' && r.isAvailable(this.reservations)) return false;
      return true;
    });

    if (price === 'low') filtered.sort((a, b) => a.pricePerNight - b.pricePerNight);
    else if (price === 'high') filtered.sort((a, b) => b.pricePerNight - a.pricePerNight);

    if (!filtered.length) {
      this.roomsGrid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <div class="empty-icon">🔍</div>
          <h3>No Rooms Found</h3>
          <p>Try adjusting your search or filters.</p>
        </div>`;
      return;
    }

    this.roomsGrid.innerHTML = filtered.map(room => {
      const avCount = room.getAvailableCount(this.reservations);
      const isAvail = avCount > 0;
      return `
        <div class="room-card" id="room-card-${room.id}">
          <div class="room-card-image">
            <img src="${room.imageUrl}" alt="${room.name}" loading="lazy">
            <span class="category-badge ${room.category}">${room.category}</span>
            <span class="availability-dot ${isAvail ? 'available' : 'unavailable'}">
              <span class="dot"></span> ${isAvail ? avCount + ' left' : 'Sold Out'}
            </span>
          </div>
          <div class="room-card-body">
            <h3 class="room-card-title">${room.name}</h3>
            <p class="room-card-desc">${room.description}</p>
            <div class="room-card-amenities">
              ${room.amenities.slice(0, 5).map(a => `<span class="amenity-tag">✦ ${a}</span>`).join('')}
              ${room.amenities.length > 5 ? `<span class="amenity-tag">+${room.amenities.length - 5}</span>` : ''}
            </div>
            <div class="room-card-footer">
              <div class="room-price">
                <span class="amount">$${room.pricePerNight}</span>
                <span class="period">/ night</span>
              </div>
              <button class="btn btn-primary btn-sm" onclick="app.startBooking(${room.id})" ${!isAvail ? 'disabled style="opacity:.4;pointer-events:none"' : ''}>
                Book Now →
              </button>
            </div>
          </div>
        </div>`;
    }).join('');
  }

  // ── Booking Flow ──
  startBooking(roomId) {
    this.bookingRoom = this.rooms.find(r => r.id === roomId);
    if (!this.bookingRoom) return;
    this.bookingStep = 1;
    this.renderBookingModal();
    this.openModal();
  }

  renderBookingModal() {
    const room = this.bookingRoom;
    const step = this.bookingStep;
    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

    const stepsHTML = `
      <div class="progress-steps">
        <div class="progress-step ${step >= 1 ? (step > 1 ? 'completed' : 'active') : ''}">
          <span class="step-num">${step > 1 ? '✓' : '1'}</span> Details
        </div>
        <div class="progress-connector ${step > 1 ? 'active' : ''}"></div>
        <div class="progress-step ${step >= 2 ? (step > 2 ? 'completed' : 'active') : ''}">
          <span class="step-num">${step > 2 ? '✓' : '2'}</span> Payment
        </div>
        <div class="progress-connector ${step > 2 ? 'active' : ''}"></div>
        <div class="progress-step ${step >= 3 ? 'active' : ''}">
          <span class="step-num">3</span> Confirm
        </div>
      </div>`;

    let bodyHTML = '';

    if (step === 1) {
      bodyHTML = `
        ${stepsHTML}
        <div style="display:flex;gap:14px;align-items:center;margin-bottom:24px;padding:16px;background:var(--bg-glass);border-radius:var(--radius-md);border:1px solid var(--border-subtle);">
          <img src="${room.imageUrl}" style="width:64px;height:64px;border-radius:var(--radius-sm);object-fit:cover;">
          <div>
            <div style="font-weight:600;font-size:1rem;">${room.name}</div>
            <div style="color:var(--text-secondary);font-size:.82rem;">
              <span class="category-badge ${room.category}" style="font-size:.68rem;padding:2px 8px;">${room.category}</span>
              &nbsp;$${room.pricePerNight}/night • Up to ${room.maxGuests} guests
            </div>
          </div>
        </div>
        <div class="form-group">
          <label>Full Name</label>
          <input type="text" id="book-name" placeholder="John Doe" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Email</label>
            <input type="email" id="book-email" placeholder="john@example.com">
          </div>
          <div class="form-group">
            <label>Phone</label>
            <input type="tel" id="book-phone" placeholder="+1 234 567 890">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Check-in Date</label>
            <input type="date" id="book-checkin" min="${today}" value="${today}">
          </div>
          <div class="form-group">
            <label>Check-out Date</label>
            <input type="date" id="book-checkout" min="${tomorrow}" value="${tomorrow}">
          </div>
        </div>
        <div class="form-group">
          <label>Number of Guests</label>
          <select id="book-guests">
            ${Array.from({ length: room.maxGuests }, (_, i) => `<option value="${i + 1}">${i + 1} Guest${i ? 's' : ''}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary btn-lg" style="width:100%;justify-content:center;" onclick="app.bookingStepNext()">
          Continue to Payment →
        </button>`;
    } else if (step === 2) {
      const name = this._tempBooking.guestName;
      const nights = this._tempBooking.nights;
      const subtotal = room.pricePerNight * nights;
      const tax = Math.round(subtotal * 0.12);
      const total = subtotal + tax;
      this._tempBooking.totalPrice = total;

      bodyHTML = `
        ${stepsHTML}
        <div class="payment-summary">
          <div class="payment-row"><span class="label">${room.name} × ${nights} night${nights > 1 ? 's' : ''}</span><span class="value">$${subtotal}</span></div>
          <div class="payment-row"><span class="label">Taxes & Fees (12%)</span><span class="value">$${tax}</span></div>
          <div class="payment-row total"><span class="label">Total</span><span class="value">$${total}</span></div>
        </div>
        <div class="form-group">
          <label>Cardholder Name</label>
          <input type="text" id="pay-name" value="${name}" placeholder="Name on card">
        </div>
        <div class="form-group card-input-group">
          <label>Card Number</label>
          <input type="text" id="pay-card" placeholder="1234 5678 9012 3456" maxlength="19" oninput="this.value=this.value.replace(/[^\\d ]/g,'')">
          <span class="card-icon">💳</span>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Expiry</label>
            <input type="text" id="pay-expiry" placeholder="MM/YY" maxlength="5">
          </div>
          <div class="form-group">
            <label>CVV</label>
            <input type="password" id="pay-cvv" placeholder="•••" maxlength="4">
          </div>
        </div>
        <button class="btn btn-primary btn-lg" style="width:100%;justify-content:center;" onclick="app.processPayment()">
          Pay $${total} →
        </button>
        <button class="btn btn-secondary" style="width:100%;justify-content:center;margin-top:10px;" onclick="app.bookingStepBack()">
          ← Back
        </button>`;
    } else if (step === 3) {
      const res = this._tempBooking.reservation;
      bodyHTML = `
        ${stepsHTML}
        <div class="success-animation">
          <div class="success-checkmark">✓</div>
          <h3 style="font-size:1.4rem;">Booking Confirmed!</h3>
          <p style="color:var(--text-secondary);max-width:340px;">Your reservation has been confirmed. A confirmation will be sent to <strong>${res.email}</strong>.</p>
        </div>
        <div class="payment-summary" style="margin-top:0;">
          <div class="payment-row"><span class="label">Booking ID</span><span class="value" style="color:var(--color-primary-light);font-family:monospace;">${res.id}</span></div>
          <div class="payment-row"><span class="label">Room</span><span class="value">${this.bookingRoom.name}</span></div>
          <div class="payment-row"><span class="label">Guest</span><span class="value">${res.guestName}</span></div>
          <div class="payment-row"><span class="label">Check-in</span><span class="value">${this.formatDate(res.checkIn)}</span></div>
          <div class="payment-row"><span class="label">Check-out</span><span class="value">${this.formatDate(res.checkOut)}</span></div>
          <div class="payment-row total"><span class="label">Total Paid</span><span class="value">$${res.totalPrice}</span></div>
        </div>
        <button class="btn btn-primary btn-lg" style="width:100%;justify-content:center;" onclick="app.closeModal(); app.renderPage('reservations');">
          View My Reservations →
        </button>`;
    }

    this.modalContent.innerHTML = `
      <div class="modal-header">
        <h2>${step === 3 ? '🎉 Success' : '📋 Book ' + room.name}</h2>
        <button class="modal-close" onclick="app.closeModal()">✕</button>
      </div>
      <div class="modal-body">${bodyHTML}</div>`;
  }

  bookingStepNext() {
    const name = document.getElementById('book-name')?.value.trim();
    const email = document.getElementById('book-email')?.value.trim();
    const phone = document.getElementById('book-phone')?.value.trim();
    const checkIn = document.getElementById('book-checkin')?.value;
    const checkOut = document.getElementById('book-checkout')?.value;
    const guests = parseInt(document.getElementById('book-guests')?.value || '1');

    if (!name) return this.toast('Please enter your full name.', 'error');
    if (!email || !/\S+@\S+\.\S+/.test(email)) return this.toast('Please enter a valid email.', 'error');
    if (!checkIn || !checkOut) return this.toast('Please select check-in and check-out dates.', 'error');
    if (new Date(checkOut) <= new Date(checkIn)) return this.toast('Check-out must be after check-in.', 'error');
    if (!this.bookingRoom.isAvailable(this.reservations, checkIn, checkOut)) return this.toast('Room unavailable for selected dates.', 'error');

    const nights = Math.ceil((new Date(checkOut) - new Date(checkIn)) / 86400000);

    this._tempBooking = { guestName: name, email, phone, checkIn, checkOut, guests, nights };
    this.bookingStep = 2;
    this.renderBookingModal();
  }

  bookingStepBack() {
    this.bookingStep = 1;
    this.renderBookingModal();
  }

  async processPayment() {
    const cardName = document.getElementById('pay-name')?.value;
    const cardNum = document.getElementById('pay-card')?.value;
    const expiry = document.getElementById('pay-expiry')?.value;
    const cvv = document.getElementById('pay-cvv')?.value;

    const errors = Payment.validate(cardNum, expiry, cvv, cardName);
    if (errors.length) return errors.forEach(e => this.toast(e, 'error'));

    // Show loading
    const btn = this.modalContent.querySelector('.btn-primary');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<span class="spinner" style="width:20px;height:20px;border-width:2px;"></span> Processing…';
    btn.disabled = true;

    await Payment.simulate();

    // Create reservation
    const b = this._tempBooking;
    const reservation = new Reservation(
      this.bookingRoom.id, b.guestName, b.email, b.phone,
      b.checkIn, b.checkOut, b.guests, b.totalPrice
    );
    this.reservations.push(reservation);
    DataStore.saveReservations(this.reservations);

    // Create payment
    const payment = new Payment(reservation.id, b.totalPrice, cardNum.slice(-4));
    this.payments.push(payment);
    DataStore.savePayments(this.payments);

    this._tempBooking.reservation = reservation;
    this.bookingStep = 3;
    this.renderBookingModal();
    this.updateStats();
    this.toast('Reservation confirmed successfully!', 'success');
  }

  // ── Reservations Page ──
  renderReservations() {
    const list = this.reservations.slice().reverse();

    if (!list.length) {
      this.reservationsList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📋</div>
          <h3>No Reservations Yet</h3>
          <p>Your bookings will appear here once you reserve a room.</p>
          <button class="btn btn-primary" onclick="app.renderPage('rooms')">Browse Rooms →</button>
        </div>`;
      return;
    }

    this.reservationsList.innerHTML = `
      <div class="reservations-container">
        <div class="reservations-table-wrapper">
          <table class="reservations-table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Room</th>
                <th>Guest</th>
                <th>Check-in</th>
                <th>Check-out</th>
                <th>Total</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(r => {
      const room = this.rooms.find(rm => rm.id === r.roomId);
      return `<tr>
                  <td style="font-family:monospace;color:var(--color-primary-light);font-weight:600;font-size:.82rem;">${r.id}</td>
                  <td>${room ? room.name : 'Unknown'}</td>
                  <td>${r.guestName}</td>
                  <td>${this.formatDate(r.checkIn)}</td>
                  <td>${this.formatDate(r.checkOut)}</td>
                  <td style="font-weight:600;">$${r.totalPrice}</td>
                  <td><span class="status-badge ${r.status}">${r.status}</span></td>
                  <td>
                    <div style="display:flex;gap:6px;">
                      <button class="btn btn-secondary btn-sm" onclick="app.viewReservation('${r.id}')">View</button>
                      ${r.status === 'confirmed' ? `<button class="btn btn-danger btn-sm" onclick="app.cancelReservation('${r.id}')">Cancel</button>` : ''}
                    </div>
                  </td>
                </tr>`;
    }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  viewReservation(id) {
    const res = this.reservations.find(r => r.id === id);
    if (!res) return;
    const room = this.rooms.find(r => r.id === res.roomId);
    const payment = this.payments.find(p => p.reservationId === id);
    const nights = Math.ceil((new Date(res.checkOut) - new Date(res.checkIn)) / 86400000);

    this.modalContent.innerHTML = `
      <div class="modal-header">
        <h2>📄 Booking Details</h2>
        <button class="modal-close" onclick="app.closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="booking-detail-card" style="background:transparent;border:none;padding:0;">
          <div class="booking-detail-header">
            <div>
              <h3 style="font-size:1.2rem;">${room ? room.name : 'Unknown Room'}</h3>
              <div class="booking-id">${res.id}</div>
            </div>
            <span class="status-badge ${res.status}">${res.status}</span>
          </div>
          <div class="booking-detail-row"><span class="label">Guest Name</span><span class="value">${res.guestName}</span></div>
          <div class="booking-detail-row"><span class="label">Email</span><span class="value">${res.email}</span></div>
          <div class="booking-detail-row"><span class="label">Phone</span><span class="value">${res.phone || '—'}</span></div>
          <div class="booking-detail-row"><span class="label">Check-in</span><span class="value">${this.formatDate(res.checkIn)}</span></div>
          <div class="booking-detail-row"><span class="label">Check-out</span><span class="value">${this.formatDate(res.checkOut)}</span></div>
          <div class="booking-detail-row"><span class="label">Nights</span><span class="value">${nights}</span></div>
          <div class="booking-detail-row"><span class="label">Guests</span><span class="value">${res.guests}</span></div>
          <div class="booking-detail-row"><span class="label">Room Category</span><span class="value"><span class="category-badge ${room?.category}" style="font-size:.72rem;padding:3px 10px;">${room?.category || ''}</span></span></div>
          <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border-subtle);">
            <div class="booking-detail-row"><span class="label">Payment Status</span><span class="value" style="color:${res.paymentStatus === 'paid' ? 'var(--color-success)' : 'var(--color-error)'};">${res.paymentStatus}</span></div>
            ${payment ? `<div class="booking-detail-row"><span class="label">Payment ID</span><span class="value" style="font-family:monospace;font-size:.8rem;">${payment.id}</span></div>
            <div class="booking-detail-row"><span class="label">Card</span><span class="value">•••• ${payment.cardLast4}</span></div>` : ''}
            <div class="booking-detail-row"><span class="label">Total</span><span class="value" style="color:var(--color-primary-light);font-size:1.1rem;">$${res.totalPrice}</span></div>
          </div>
          <div style="margin-top:20px;font-size:.75rem;color:var(--text-muted);">Booked on ${this.formatDate(res.createdAt)}</div>
        </div>
        <div style="display:flex;gap:10px;margin-top:24px;">
          ${res.status === 'confirmed' ? `<button class="btn btn-danger" style="flex:1;justify-content:center;" onclick="app.cancelReservation('${res.id}'); app.closeModal();">Cancel Reservation</button>` : ''}
          <button class="btn btn-secondary" style="flex:1;justify-content:center;" onclick="app.closeModal()">Close</button>
        </div>
      </div>`;
    this.openModal();
  }

  cancelReservation(id) {
    const res = this.reservations.find(r => r.id === id);
    if (!res || res.status !== 'confirmed') return;

    if (!confirm(`Cancel reservation ${id}? This will issue a simulated refund of $${res.totalPrice}.`)) return;

    res.cancel();
    DataStore.saveReservations(this.reservations);
    this.updateStats();
    this.renderReservations();
    this.toast(`Reservation ${id} cancelled. Refund of $${res.totalPrice} processed.`, 'info');
  }

  // ── Modal Helpers ──
  openModal() {
    this.modalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  closeModal() {
    this.modalOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  // ── Toast Notifications ──
  toast(message, type = 'info') {
    const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `
      <span class="toast-icon">${icons[type]}</span>
      <span class="toast-msg">${message}</span>
      <button class="toast-close" onclick="this.parentElement.classList.add('toast-exit'); setTimeout(()=>this.parentElement.remove(),300)">✕</button>`;
    this.toastContainer.appendChild(el);
    setTimeout(() => {
      el.classList.add('toast-exit');
      setTimeout(() => el.remove(), 300);
    }, 4500);
  }

  // ── Helpers ──
  formatDate(d) {
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }
}

// ── Boot ──
let app;
document.addEventListener('DOMContentLoaded', () => { app = new HotelApp(); });
