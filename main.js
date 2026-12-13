// Access control: private pages need a login
var PRIVATE_PAGES = ['appointments.html', 'cart.html', 'hospital.html', 'orders.html', 'pharmacy.html', 'settings.html'];
var GUEST_MED_LIMIT = 20;

var currentPage = location.pathname.split('/').pop() || 'index.html';
if (currentPage.indexOf('.') === -1) currentPage += '.html';

var loggedIn = false;
try { loggedIn = !!localStorage.getItem('user'); } catch (e) {}

function loginUrl(next) {
  return 'login.html?next=' + encodeURIComponent(next || currentPage + location.search);
}

if (!loggedIn) {
  document.documentElement.classList.add('logged-out');
  if (PRIVATE_PAGES.indexOf(currentPage) !== -1) location.replace(loginUrl());
}

var CART_KEY = 'mh-cart';

// read the cart from the browser (a list of {name, price, qty})
function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch (e) {
    return [];
  }
}

// save the cart in the browser
function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (e) {}
}

// read and save the placed orders (shown on the Orders page)
var ORDERS_KEY = 'mh-orders';

function getOrders() {
  try {
    return JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function saveOrders(orders) {
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  } catch (e) {}
}

// show the total number of items in "Cart (0)"
function updateCartCount() {
  var total = 0;
  getCart().forEach(function (item) {
    total += item.qty;
  });
  var el = document.getElementById('cartCount');
  if (el) {
    el.textContent = total;
  }
}

updateCartCount();



// ALL PAGES


// Highlight the current page in the menu
document.querySelectorAll('.links a').forEach(function (link) {
  if (link.getAttribute('href') === currentPage) {
    link.classList.add('active');
  } else {
    link.classList.remove('active');
  }
});


// Mobile menu: add the 3-line button and open/close the menu
(function () {
  var header = document.querySelector('.nav');
  var brand = header ? header.querySelector('.brand') : null;
  var links = header ? header.querySelector('.links') : null;
  if (!header || !brand || !links) {
    return;
  }

  var toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'menu-toggle';
  toggle.setAttribute('aria-label', 'Open menu');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML = '<span></span><span></span><span></span>';
  brand.after(toggle);

  function setMenu(open) {
    header.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  toggle.addEventListener('click', function () {
    setMenu(!header.classList.contains('open'));
  });

  // Escape closes the menu
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      setMenu(false);
    }
  });

  // going back to a wide screen resets the menu
  window.addEventListener('resize', function () {
    if (window.innerWidth > 900) {
      setMenu(false);
    }
  });
})();


// Guests get Login and Sign Up; users get an "Orders" button next to Cart
(function () {
  var right = document.querySelector('.right');
  if (right && !loggedIn) {
    [['Login', 'login.html'], ['Sign Up', 'login.html#signup']].forEach(function (item) {
      var link = document.createElement('a');
      link.className = 'btn';
      link.textContent = item[0];
      link.href = item[1];
      right.appendChild(link);
    });
    return;
  }
  var cartLink = document.querySelector('.right a[href="cart.html"]');
  if (!cartLink) {
    return;
  }
  var link = document.createElement('a');
  link.className = 'btn' + (currentPage === 'orders.html' ? ' solid-botton' : '');
  link.href = 'orders.html';
  link.textContent = 'Orders';
  cartLink.before(link);
})();


//Back to top" links scroll up smoothly
document.querySelectorAll('a[href="#"]').forEach(function (link) {
  link.addEventListener('click', function (event) {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});


// Saved profile (from the Settings or sign-up page), used to fill forms
var savedName = '';
var savedPhone = '';
var savedEmail = '';
try {
  savedName = localStorage.getItem('mh-fullname') || '';
  savedPhone = localStorage.getItem('mh-phone') || '';
  savedEmail = localStorage.getItem('mh-email') || '';
} catch (e) {}



// HOME PAGE


//  Greet a returning visitor
var homeHeading = document.querySelector('.home h1');

if (savedName && homeHeading) {
  var greeting = document.createElement('p');
  greeting.textContent = 'Welcome back, ' + savedName + '!';
  homeHeading.after(greeting);
}


// Do not allow an empty search
var homeForm = document.querySelector('.searchbar');
var homeInput = document.querySelector('.searchbar input[name="q"]');

if (homeForm && homeInput) {
  homeForm.addEventListener('submit', function (event) {
    if (homeInput.value.trim() === '') {
      event.preventDefault();
      homeInput.focus();
      homeInput.placeholder = 'Type a medicine name first';
    }
  });
}



// MEDICINE PAGE 


// Guests see a sample of 20, spread evenly so every category has something
if (!loggedIn && currentPage === 'medicine.html') {
  var seen = {};
  var kept = 0;
  document.querySelectorAll('.medgrid .med').forEach(function (card) {
    var type = card.classList[2];
    seen[type] = (seen[type] || 0) + 1;
    if (seen[type] <= 2 && kept < GUEST_MED_LIMIT) {
      kept++;
    } else {
      card.remove();
    }
  });

  var note = document.createElement('p');
  note.className = 'sectext';
  note.innerHTML = 'Showing ' + kept + ' medicines. <a class="link" href="login.html?next=medicine.html">Log in</a> to see them all and order.';
  document.querySelector('.medgrid').before(note);
}

var allMeds = document.querySelectorAll('.med');
var medInput = document.querySelector('.search input');

// 5. Live search, plus ?q= and ?c= from the address
if (medInput && allMeds.length > 0) {

  var noResults = document.createElement('p');
  noResults.className = 'sectext';
  noResults.textContent = 'No medicine found. Try another name.';
  noResults.style.display = 'none';
  allMeds[0].parentElement.after(noResults);

  function filterMeds() {
    var text = medInput.value.trim().toLowerCase();
    var shown = 0;

    allMeds.forEach(function (card) {
      var matches = card.textContent.toLowerCase().includes(text);
      card.style.display = matches ? '' : 'none';
      if (matches) {
        shown = shown + 1;
      }
    });

    noResults.style.display = shown === 0 ? '' : 'none';
  }

  medInput.addEventListener('input', filterMeds);

  if (medInput.form) {
    medInput.form.addEventListener('submit', function (event) {
      event.preventDefault();
    });
  }

  var params = new URLSearchParams(window.location.search);

  var searchWord = params.get('q');
  if (searchWord) {
    medInput.value = searchWord;
    filterMeds();
  }

  var categoryIds = {
    'Pain relief': 'c-pain',
    'Vitamins': 'c-vit',
    'Allergy': 'c-all-g',
    'Antibiotics': 'c-antibiotic',
    'Heart & BP': 'c-heart',
    'Diabetes': 'c-diab',
    'Stomach': 'c-gut',
    'Respiratory': 'c-resp',
    'Mental health': 'c-mind',
    'Hormones & others': 'c-other'
  };

  var category = params.get('c');
  if (category && categoryIds[category]) {
    var radio = document.getElementById(categoryIds[category]);
    if (radio) {
      radio.checked = true;
    }
  }
}


//"Order now" buttons add the medicine to the cart
allMeds.forEach(function (card) {
  var button = card.querySelector('.btn');

  if (!button) {
    return;
  }
  if (!loggedIn) {
    button.textContent = 'Log in to buy';
  }

  button.addEventListener('click', function (event) {
    event.preventDefault();
    if (!loggedIn) {
      location.href = loginUrl('medicine.html');
      return;
    }

    var nameEl = card.querySelector('b');
    var priceEl = card.querySelector('.price');
    if (!nameEl || !priceEl) {
      return;
    }

    var name = nameEl.textContent;
    var price = parseFloat(priceEl.textContent);

    var cart = getCart();
    var found = cart.find(function (item) {
      return item.name === name;
    });

    if (found) {
      found.qty = found.qty + 1;
    } else {
      cart.push({ name: name, price: price, qty: 1 });
    }

    saveCart(cart);
    updateCartCount();
    window.location.href = 'cart.html';
  });
});


// ABOUT US PAGE


//  Summary, value cards and team cards fade in as you scroll down
var revealItems = document.querySelectorAll('.summary, .stand .card, .team-id');

if ('IntersectionObserver' in window && revealItems.length > 0) {

  revealItems.forEach(function (item) {
    item.style.opacity = '0';
    item.style.transform = 'translateY(20px)';
    item.style.transition = 'opacity 0.6s, transform 0.6s';
  });

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'none';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  revealItems.forEach(function (item) {
    observer.observe(item);
  });
}


// SERVICES PAGE - only usable when logged in (emergency stays open to everyone)

if (!loggedIn && currentPage === 'services.html') {
  document.querySelectorAll('.services .card .btn:not(.call)').forEach(function (btn) {
    btn.href = loginUrl(btn.getAttribute('href').charAt(0) === '#' ? 'services.html' : btn.getAttribute('href'));
    btn.textContent = 'Log in to use';
  });

  var rxCard = document.querySelector('#prescription + .card');
  rxCard.innerHTML =
    '<p class="sectext">Log in to upload a prescription.</p>' +
    '<a class="btn solid-botton" href="login.html?next=services.html">Log in</a>';
}

// Upload prescription form

// Check the file, show a preview, and confirm the request
var fileInput = document.querySelector('input[type="file"]');

if (fileInput && fileInput.form) {
  var rxForm = fileInput.form;
  var rxButton = rxForm.querySelector('button[type="submit"]');

  // message line (errors show here)
  var rxMsg = document.createElement('p');
  rxMsg.className = 'auth-msg';
  rxMsg.setAttribute('role', 'alert');
  if (rxButton) {
    rxButton.before(rxMsg);
  }

  // picture preview
  var preview = document.createElement('img');
  preview.alt = 'Prescription preview';
  preview.style.cssText = 'display:none; max-width:200px; max-height:200px; border-radius:10px; margin:6px 0;';
  fileInput.parentElement.after(preview);

  // fill name and phone from the saved profile
  var rxName = rxForm.querySelector('input[name="name"]');
  var rxPhone = rxForm.querySelector('input[name="phone"]');
  if (rxName && !rxName.value) { rxName.value = savedName; }
  if (rxPhone && !rxPhone.value) { rxPhone.value = savedPhone; }

  fileInput.addEventListener('change', function () {
    var file = fileInput.files[0];
    rxMsg.textContent = '';
    preview.style.display = 'none';

    if (!file) {
      return;
    }

    var okType = file.type.startsWith('image/') || file.type === 'application/pdf';
    if (!okType) {
      rxMsg.textContent = 'Please choose a photo or a PDF file.';
      fileInput.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      rxMsg.textContent = 'The file is too big. The maximum is 5 MB.';
      fileInput.value = '';
      return;
    }

    if (file.type.startsWith('image/')) {
      preview.src = URL.createObjectURL(file);
      preview.style.display = 'block';
    }
  });

  rxForm.addEventListener('submit', function (event) {
    event.preventDefault();
    rxMsg.textContent = '';

    var name = rxName ? rxName.value.trim() : '';
    var phone = rxPhone ? rxPhone.value.replace(/[\s-]/g, '') : '';

    if (name === '') {
      rxMsg.textContent = 'Please enter your full name.';
      return;
    }
    if (!/^(09|\+639)\d{9}$/.test(phone)) {
      rxMsg.textContent = 'Please enter a valid mobile number, like 09123456789.';
      return;
    }
    if (fileInput.files.length === 0) {
      rxMsg.textContent = 'Please choose your prescription file.';
      return;
    }

    rxForm.innerHTML =
      '<h3>Prescription received</h3>' +
      '<p class="sectext">Thank you, ' + name.replace(/</g, '&lt;') + '. A partner pharmacy will check your prescription and contact you.</p>' +
      '<a class="btn solid-botton" href="medicine.html">Browse medicine</a>';
  });
}



// CONTACT PAGE

//  Check the message, then open the visitor's email app, ready to send
var contactForm = document.querySelector('form[action^="mailto:"]');

if (contactForm) {
  var cName = contactForm.querySelector('input[name="name"]');
  var cEmail = contactForm.querySelector('input[name="email"]');
  var cMessage = contactForm.querySelector('textarea[name="message"]');
  var cButton = contactForm.querySelector('button[type="submit"]');

  // use our own messages instead of the browser's pop-up ones
  contactForm.noValidate = true;

  var cMsg = document.createElement('p');
  cMsg.className = 'auth-msg';
  cMsg.setAttribute('role', 'alert');
  if (cButton) {
    cButton.before(cMsg);
  }

  if (cName && !cName.value) { cName.value = savedName; }
  if (cEmail && !cEmail.value) { cEmail.value = savedEmail; }

  contactForm.addEventListener('submit', function (event) {
    event.preventDefault();
    cMsg.style.color = '';
    cMsg.textContent = '';

    var name = cName.value.trim();
    var email = cEmail.value.trim();
    var message = cMessage.value.trim();

    if (name === '') {
      cMsg.textContent = 'Please enter your name.';
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      cMsg.textContent = 'Please enter a valid email address.';
      return;
    }
    if (message.length < 10) {
      cMsg.textContent = 'Please write a message of at least 10 characters.';
      return;
    }

    var to = contactForm.getAttribute('action').replace('mailto:', '');
    var subject = 'Message from ' + name + ' (Mati Health Hub website)';
    var body = 'Name: ' + name + '\nEmail: ' + email + '\n\n' + message;

    cMsg.style.color = '#247d82';
    cMsg.textContent = 'Opening your email app. Press Send there to finish.';

    window.location.href =
      'mailto:' + to +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
  });
}



// APPOINTMENTS PAGE

// 10. Book, list and cancel appointments
var bookingForm = document.getElementById('bookingForm');

if (bookingForm) {
  var APPT_KEY = 'mh-appts';

  var getAppts = function () {
    try {
      return JSON.parse(localStorage.getItem(APPT_KEY)) || [];
    } catch (e) {
      return [];
    }
  };

  var saveAppts = function (list) {
    try {
      localStorage.setItem(APPT_KEY, JSON.stringify(list));
    } catch (e) {}
  };

  var apHospital = document.getElementById('ap-hospital');
  var apDoctor = document.getElementById('ap-doctor');
  var apDate = document.getElementById('ap-date');
  var apTime = document.getElementById('ap-time');
  var apName = document.getElementById('ap-name');
  var apPhone = document.getElementById('ap-phone');
  var apReason = document.getElementById('ap-reason');
  var upList = document.getElementById('upList');
  var canList = document.getElementById('canList');

  // message line above the Book button
  var apMsg = document.createElement('p');
  apMsg.className = 'auth-msg';
  apMsg.setAttribute('role', 'alert');
  bookingForm.querySelector('button[type="submit"]').before(apMsg);

  // do not allow dates in the past
  var pad = function (n) {
    return n < 10 ? '0' + n : '' + n;
  };
  var now = new Date();
  apDate.min = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());

  // fill name and phone from the saved profile
  apName.value = savedName;
  apPhone.value = savedPhone;

  // choose an option only if it exists in the list
  var selectIfExists = function (select, value) {
    for (var i = 0; i < select.options.length; i++) {
      if (select.options[i].value === value) {
        select.value = value;
      }
    }
  };

  // read ?hospital= and ?doctor= from the address (sent by the Book buttons)
  var apParams = new URLSearchParams(window.location.search);
  if (apParams.get('hospital')) { selectIfExists(apHospital, apParams.get('hospital')); }
  if (apParams.get('doctor')) { selectIfExists(apDoctor, apParams.get('doctor')); }

  // "2026-12-01" -> "Tue, Dec 1, 2026"
  var formatDate = function (iso) {
    var p = iso.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return d.toLocaleDateString('en-PH', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  };

  // "13:00" -> "1:00 PM"
  var formatTime = function (t) {
    var p = t.split(':');
    var h = Number(p[0]);
    var suffix = h >= 12 ? 'PM' : 'AM';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + p[1] + ' ' + suffix;
  };

  // build one row of the list
  var makeApptRow = function (appt, canCancel) {
    var row = document.createElement('div');
    row.className = 'row';

    var info = document.createElement('span');

    var title = document.createElement('b');
    title.textContent = appt.hospital;
    info.appendChild(title);

    var line = document.createElement('small');
    line.className = 'sectext';
    line.textContent = formatDate(appt.date) + ' · ' + formatTime(appt.time) +
      (appt.doctor ? ' · ' + appt.doctor : '');
    info.appendChild(line);

    if (appt.reason) {
      var why = document.createElement('small');
      why.className = 'sectext';
      why.textContent = 'Reason: ' + appt.reason;
      info.appendChild(why);
    }

    row.appendChild(info);

    if (canCancel) {
      var side = document.createElement('span');
      side.className = 'rightside';

      var cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'btn call';
      cancel.textContent = 'Cancel';
      cancel.addEventListener('click', function () {
        if (!confirm('Cancel this appointment?')) {
          return;
        }
        var list = getAppts();
        list.forEach(function (a) {
          if (a.id === appt.id) {
            a.status = 'cancelled';
          }
        });
        saveAppts(list);
        renderAppts();
      });

      side.appendChild(cancel);
      row.appendChild(side);
    }

    return row;
  };

  // draw both lists
  var renderAppts = function () {
    var list = getAppts();

    var upcoming = list.filter(function (a) {
      return a.status === 'upcoming';
    }).sort(function (a, b) {
      return (a.date + a.time).localeCompare(b.date + b.time);
    });

    var cancelled = list.filter(function (a) {
      return a.status === 'cancelled';
    });

    upList.innerHTML = '';
    canList.innerHTML = '';

    if (upcoming.length === 0) {
      var none1 = document.createElement('p');
      none1.className = 'sectext';
      none1.textContent = 'No upcoming appointments.';
      upList.appendChild(none1);
    }
    upcoming.forEach(function (a) {
      upList.appendChild(makeApptRow(a, true));
    });

    if (cancelled.length === 0) {
      var none2 = document.createElement('p');
      none2.className = 'sectext';
      none2.textContent = 'No cancelled appointments.';
      canList.appendChild(none2);
    }
    cancelled.forEach(function (a) {
      canList.appendChild(makeApptRow(a, false));
    });
  };

  // when "Book appointment" is pressed
  bookingForm.addEventListener('submit', function (event) {
    event.preventDefault();
    apMsg.style.color = '';
    apMsg.textContent = '';

    var name = apName.value.trim();
    var phone = apPhone.value.replace(/[\s-]/g, '');

    if (name === '') {
      apMsg.textContent = 'Please enter your name.';
      return;
    }
    if (!/^(09|\+639)\d{9}$/.test(phone)) {
      apMsg.textContent = 'Please enter a valid mobile number, like 09123456789.';
      return;
    }
    if (apDate.value === '') {
      apMsg.textContent = 'Please choose a date.';
      return;
    }
    if (apDate.value < apDate.min) {
      apMsg.textContent = 'Please choose today or a later date.';
      return;
    }

    var list = getAppts();
    list.push({
      id: Date.now(),
      hospital: apHospital.value,
      doctor: apDoctor.value,
      date: apDate.value,
      time: apTime.value,
      reason: apReason.value.trim(),
      name: name,
      phone: phone,
      status: 'upcoming'
    });
    saveAppts(list);

    apDate.value = '';
    apReason.value = '';
    renderAppts();

    apMsg.style.color = '#247d82';
    apMsg.textContent = 'Your appointment is booked. See it in the list below.';

    document.getElementById('a-up').checked = true;
    document.getElementById('myAppts').scrollIntoView({ behavior: 'smooth' });
  });

  renderAppts();
}
const removed = [
  "Tramadol 50mg", "Tramadol/Paracetamol 37.5/325mg", "Alprazolam 0.5mg",
  "Clonazepam 0.5mg", "Diazepam 5mg", "Ketorolac 10mg", "Meloxicam 15mg",
  "Etoricoxib 90mg", "Cefaclor 500mg", "Cefixime 200mg", "Levofloxacin 500mg",
  "Moxifloxacin 400mg", "Roxithromycin 150mg", "Irbesartan 150mg",
  "Atenolol 50mg", "Glibenclamide 5mg", "Vildagliptin 50mg",
  "Dapagliflozin 10mg", "Esomeprazole 40mg", "Lansoprazole 30mg",
  "Ivermectin 6mg", "Sildenafil 50mg", "Tadalafil 20mg"
];

document.querySelectorAll('.med .add').forEach(function (btn) {
  if (removed.includes(btn.dataset.name)) btn.closest('.med').remove();
});