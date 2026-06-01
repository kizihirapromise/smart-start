// ===== FIREBASE SETUP =====
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getDatabase, ref, set, get } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCpP-tllN0jjJkNcEFUhpV6tijlshw-nHw",
  authDomain: "smart-start-rwanda.firebaseapp.com",
  projectId: "smart-start-rwanda",
  storageBucket: "smart-start-rwanda.firebasestorage.app",
  messagingSenderId: "197329767993",
  appId: "1:197329767963:web:5a2cda34e644649d9a32be",
  databaseURL: "https://smart-start-rwanda-default-rtdb.europe-west1.firebasedatabase.app"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

// ===== AUTH STATE LISTENER =====
onAuthStateChanged(auth, async (user) => {
  if (user) {
    const userRef = ref(db, `users/${user.uid}`);
    const snapshot = await get(userRef);
    const userData = snapshot.exists() ? snapshot.val() : {};
    const name = userData.fullName || user.displayName || 'User';
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2);
    const phone = userData.phone || 'Not set';
    const memberSince = userData.createdAt ? new Date(userData.createdAt).toLocaleDateString('en-US', {month:'long', year:'numeric'}) : 'Recently';

    // Sidebar user info
    document.querySelectorAll('.uname').forEach(el => el.textContent = name);
    document.querySelectorAll('.avatar').forEach(el => el.textContent = initials);

    // Profile screen - real data
    const profileName = document.getElementById('profileName');
    const profileInitials = document.getElementById('profileInitials');
    const profilePhone = document.getElementById('profilePhone');
    const profileMember = document.getElementById('profileMember');

    if (profileName) profileName.textContent = name;
    if (profileInitials) profileInitials.textContent = initials;
    if (profilePhone) profilePhone.textContent = phone;
    if (profileMember) profileMember.textContent = `Member since ${memberSince}`;

    // Topbar greeting
    document.getElementById('pageSub').textContent = `Welcome back, ${name.split(' ')[0]} 👋`;

    // Admin panel visibility
    const adminNavItem = document.getElementById('adminNavItem');
    if (adminNavItem) {
      adminNavItem.style.display = userData.role === 'admin' ? 'flex' : 'none';
    }

    showApp();
  } else {
    showWelcome();
  }
});
// ===== LOGIN =====
window.handleLogin = async function() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errorEl = document.getElementById('loginError');
  const btn = document.getElementById('loginBtn');

  if (!email || !password) {
    errorEl.textContent = 'Please fill in all fields.';
    errorEl.style.display = 'block';
    return;
  }

  btn.textContent = 'Logging in...';
  btn.disabled = true;
  errorEl.style.display = 'none';

  try {
    await signInWithEmailAndPassword(auth, email, password);
    // onAuthStateChanged will handle the redirect
  } catch (err) {
    errorEl.textContent = 'Invalid email or password. Please try again.';
    errorEl.style.display = 'block';
    btn.textContent = 'Login';
    btn.disabled = false;
  }
}

// ===== REGISTER =====
window.handleRegister = async function() {
  const fullName = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const phone = document.getElementById('regPhone').value.trim();
  const password = document.getElementById('regPassword').value;
  const confirm = document.getElementById('regConfirm').value;
  const errorEl = document.getElementById('registerError');
  const btn = document.getElementById('registerBtn');

  if (!fullName || !email || !phone || !password || !confirm) {
    errorEl.textContent = 'Please fill in all fields.';
    errorEl.style.display = 'block';
    return;
  }

  if (password !== confirm) {
    errorEl.textContent = 'Passwords do not match.';
    errorEl.style.display = 'block';
    return;
  }

  if (password.length < 6) {
    errorEl.textContent = 'Password must be at least 6 characters.';
    errorEl.style.display = 'block';
    return;
  }

  btn.textContent = 'Creating Account...';
  btn.disabled = true;
  errorEl.style.display = 'none';

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    await updateProfile(user, { displayName: fullName });

    await set(ref(db, `users/${user.uid}`), {
      fullName,
      email,
      phone,
      role: 'user',
      walletBalance: 0,
      totalSavings: 0,
      activeLoan: 0,
      createdAt: new Date().toISOString()
    });

    // onAuthStateChanged will handle redirect
  } catch (err) {
    if (err.code === 'auth/email-already-in-use') {
      errorEl.textContent = 'This email is already registered. Please login.';
    } else {
      errorEl.textContent = 'Something went wrong. Please try again.';
    }
    errorEl.style.display = 'block';
    btn.textContent = 'Create Account';
    btn.disabled = false;
  }
}

// ===== LOGOUT =====
window.handleLogout = async function() {
  await signOut(auth);
}

// ===== NAVIGATION =====
window.showScreen = function(name, el) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('screen-' + name).classList.add('active');
  if (el) el.classList.add('active');
  const titles = {
    dashboard: ['Dashboard', ''],
    borrow: ['Borrow Money', 'Choose your loan amount'],
    savings: ['Save Money', 'Track your savings goals'],
    repayment: ['Repayment', 'Manage your loan repayments'],
    transactions: ['Transaction History', 'All your financial activity'],
    admin: ['Admin Panel', 'Manage users & loans'],
    notifications: ['Notifications', 'Stay up to date'],
    profile: ['Settings & Profile', 'Manage your account']
  };
  if (titles[name]) {
    document.getElementById('pageTitle').textContent = titles[name][0];
  }
}

window.selectAmount = function(el, amt, interest, days) {
  document.querySelectorAll('.amount-chip').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  document.getElementById('loanAmt').textContent = 'RWF ' + amt;
  document.getElementById('loanInt').textContent = 'RWF ' + interest.toLocaleString();
  document.getElementById('loanDays').textContent = days + ' days';
  const due = new Date();
  due.setDate(due.getDate() + days);
  document.getElementById('loanDue').textContent = due.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const total = parseInt(amt.replace(/,/g, '')) + interest;
  document.getElementById('loanTotal').textContent = 'RWF ' + total.toLocaleString();
}

window.setFilter = function(el, f) {
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
}

window.showLogin = function() {
  document.getElementById('welcomeScreen').style.display = 'none';
  document.getElementById('loginScreen').style.display = 'flex';
  document.getElementById('registerScreen').style.display = 'none';
}

window.showRegister = function() {
  document.getElementById('welcomeScreen').style.display = 'none';
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('registerScreen').style.display = 'flex';
}

window.showWelcome = function() {
  document.getElementById('appShell').style.display = 'none';
  document.getElementById('welcomeScreen').style.display = 'flex';
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('registerScreen').style.display = 'none';
}

window.showApp = function() {
  document.getElementById('welcomeScreen').style.display = 'none';
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('registerScreen').style.display = 'none';
  document.getElementById('appShell').style.display = 'flex';
}