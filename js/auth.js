/**
 * Civic-Resolve - Authentication Module
 * Supabase Authentication Integration
 */

const CivicAuth = (function () {
  'use strict';

  // --- OAuth / redirect safety: prevent open redirects (allowlist only) ---
  var ALLOWED_REDIRECT_PATHS = [
    'dashboard.html', 'dashboard',
    'report.html', 'report',
    'map.html', 'map',
    'authority.html', 'authority',
    'worker.html', 'worker',
    'forgot-password.html', 'forgot-password',
    'reset-password.html', 'reset-password',
    'index.html', ''
  ];

  function isAllowedRedirect(value) {
    if (typeof value !== 'string' || value.includes('//') || value.includes(':')) return false;
    var path = (value.split('?')[0].split('#')[0] || '').trim();
    return ALLOWED_REDIRECT_PATHS.indexOf(path) !== -1;
  }

  function getSafeRedirectUrl(redirect) {
    if (!redirect) return null;
    return isAllowedRedirect(redirect) ? redirect : null;
  }

  // Supabase client will be initialized when config is available
  let supabaseClient = null;

  /**
   * Initialize Supabase client
   */
  function initSupabase() {
    if (typeof window === 'undefined') return null;

    // Use pre-initialized client from config loader if available
    if (window.supabaseClient) {
      return window.supabaseClient;
    }

    // Try to get config from window (set by config loader)
    const supabaseUrl = window.__SUPABASE_URL__ || '';
    const supabaseAnonKey = window.__SUPABASE_ANON_KEY__ || '';

    if (!supabaseUrl || !supabaseAnonKey) {
      console.warn('Supabase configuration not found. Auth features may not work.');
      return null;
    }

    // Check if Supabase client library is loaded
    if (typeof window.supabase === 'undefined') {
      console.warn('Supabase client library not loaded. Please include supabase-config-loader.js before auth.js.');
      return null;
    }

    return window.supabase.createClient(supabaseUrl, supabaseAnonKey);
  }

  /**
   * Initialize authentication handlers
   */
  function init() {
    // 1. Initialize UI components immediately (fixes toggle delay)
    initPasswordToggle();
    animateAuthCard();

    // 2. Wait for Supabase to be ready
    function initializeAuth() {
      supabaseClient = initSupabase();

      // Always run auth guard first to show/hide page appropriately
      initAuthGuard();

      if (!supabaseClient) {
        console.warn('Supabase client not initialized. Auth features may be limited.');
        // For public pages, show them even without Supabase
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        const publicPages = [
          'login.html', 'login',
          'signup.html', 'signup',
          'forgot-password.html', 'forgot-password',
          'reset-password.html', 'reset-password',
          'index.html', 'index', ''
        ];
        if (publicPages.includes(currentPage)) {
          document.body.style.visibility = 'visible';
        }
        return;
      }

      // Initialize auth features
      initLoginForm();
      initSignupForm();
      initForgotPasswordForm();
      initResetPasswordForm();
      checkSession();

      // Handle password reset token in URL
      handlePasswordResetHash();
    }

    // Check if Supabase is already ready
    if (window.supabaseClient) {
      initializeAuth();
    } else {
      // Wait for Supabase to be ready
      window.addEventListener('supabaseReady', initializeAuth, { once: true });
      // Fallback: try after a delay
      setTimeout(initializeAuth, 500);
    }
  }

  /**
   * Check existing session on page load
   */
  async function checkSession() {
    if (!supabaseClient) return;

    try {
      const { data: { session }, error } = await supabaseClient.auth.getSession();

      if (session && !error) {
        const user = session.user;
        const userMetadata = user.user_metadata || {};
        const ADMIN_EMAIL = 'tanmay365210mogabeera@gmail.com';

        // Fetch user profile from Supabase users table
        const profile = await fetchUserProfile(user.id);

        // Determine role — always grant 'authority' to admin email
        let userRole = profile?.role || userMetadata.role || 'citizen';
        if (user.email?.toLowerCase() === ADMIN_EMAIL) {
          userRole = 'authority';
        }

        const sessionData = {
          id: user.id,
          userId: user.id,
          email: user.email,
          name: profile?.name || userMetadata.name || user.email.split('@')[0],
          role: userRole,
          createdAt: user.created_at,
        };

        saveSessionToStorage(sessionData);
        updateNavigation(sessionData);
      }
    } catch (error) {
      console.error('Error checking session:', error);
    }
  }

  /**
   * Fetch user profile from Supabase users table directly (works on both localhost and Vercel)
   */
  async function fetchUserProfile(userId) {
    try {
      // Use supabaseClient directly instead of /api/users/:id (no backend needed)
      const client = supabaseClient || window.supabaseClient;
      if (!client) return null;

      const { data, error } = await client
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error || !data) return null;
      return data;
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
    return null;
  }

  /**
   * Handle Password Reset Hash (for reset-password.html)
   */
  async function handlePasswordResetHash() {
    const hash = window.location.hash;
    if (hash && hash.includes('type=recovery')) {
      // Supabase automatically handles the session exchange for recovery links
      // We just need to wait a moment for the session to be established
      // Then checkSession() will pick it up
      console.log('Recovery link detected');
    }
  }

  /**
   * Initialize login form
   */
  function initLoginForm() {
    const form = document.getElementById('login-form');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      if (!supabaseClient) {
        showError('email', 'Authentication service not available');
        return;
      }

      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const remember = document.getElementById('remember')?.checked || false;

      // Clear previous errors
      clearErrors();

      // Validate
      let valid = true;
      if (!email) {
        showError('email', 'Email is required');
        valid = false;
      } else if (!isValidEmail(email)) {
        showError('email', 'Please enter a valid email address');
        valid = false;
      }

      if (!password) {
        showError('password', 'Password is required');
        valid = false;
      }

      if (!valid) return;

      // Process login
      setLoading(true);

      try {
        // Check if this is a worker login (predefined worker emails)
        const workerEmails = ['worker1@gmail.com', 'worker2@gmail.com', 'worker3@gmail.com'];
        const isWorkerEmail = workerEmails.includes(email.toLowerCase());

        if (isWorkerEmail) {
          // Worker authentication flow - query Supabase workers table directly
          if (password !== '12345678') {
            setLoading(false);
            showError('password', 'Incorrect email or password');
            return;
          }

          const { data: workerData, error: workerError } = await supabaseClient
            .from('workers')
            .select('*')
            .eq('email', email.toLowerCase())
            .single();

          if (workerError || !workerData) {
            setLoading(false);
            showError('password', 'Incorrect email or password');
            return;
          }

          const sessionData = {
            id: workerData.id,
            userId: workerData.id,
            workerId: workerData.id,
            email: workerData.email,
            name: workerData.name,
            role: 'worker',
            createdAt: new Date().toISOString(),
            remember: remember
          };

          saveSessionToStorage(sessionData);
          redirectAfterAuth('worker');
          return;
        }

        // Regular user authentication via Supabase
        const { data, error } = await supabaseClient.auth.signInWithPassword({
          email: email.toLowerCase(),
          password: password,
        });

        if (error) {
          setLoading(false);
          if (error.message.includes('Invalid login credentials')) {
            showError('password', 'Incorrect email or password');
          } else {
            showError('email', error.message);
          }
          return;
        }

        if (data.user && data.session) {
          // Fetch user profile
          const profile = await fetchUserProfile(data.user.id);

          // Create user profile in Supabase directly (no backend needed on Vercel)
          if (!profile) {
            try {
              const client = supabaseClient || window.supabaseClient;
              if (client) {
                await client.from('users').upsert({
                  id: data.user.id,
                  email: data.user.email,
                  name: data.user.user_metadata?.name || data.user.email.split('@')[0],
                  role: data.user.user_metadata?.role || 'citizen',
                }, { onConflict: 'id' });
              }
            } catch (err) {
              console.error('Error creating user profile:', err);
            }
          }

          // Determine role — check email directly for admin (handles RLS/metadata gaps)
          const ADMIN_EMAIL = 'tanmay365210mogabeera@gmail.com';
          let userRole = profile?.role || data.user.user_metadata?.role || 'citizen';
          if (data.user.email?.toLowerCase() === ADMIN_EMAIL) {
            userRole = 'authority';
          }

          const sessionData = {
            id: data.user.id,
            userId: data.user.id,
            email: data.user.email,
            name: profile?.name || data.user.user_metadata?.name || data.user.email.split('@')[0],
            role: userRole,
            createdAt: data.user.created_at,
            remember: remember
          };

          saveSessionToStorage(sessionData);

          // Redirect immediately based on role
          redirectAfterAuth(sessionData.role);
        }
      } catch (error) {
        setLoading(false);
        showError('email', 'An error occurred during login. Please try again.');
        console.error('Login error:', error);
      }
    });
  }

  /**
   * Initialize signup form
   */
  function initSignupForm() {
    const form = document.getElementById('signup-form');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      if (!supabaseClient) {
        showError('email', 'Authentication service not available');
        return;
      }

      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const role = 'citizen'; // Always citizen for new signups
      const termsAccepted = document.getElementById('terms')?.checked || false;

      // Clear previous errors
      clearErrors();

      // Validate
      let valid = true;
      if (!name) {
        showError('name', 'Name is required');
        valid = false;
      } else if (name.length < 2) {
        showError('name', 'Name must be at least 2 characters');
        valid = false;
      }

      if (!email) {
        showError('email', 'Email is required');
        valid = false;
      } else if (!isValidEmail(email)) {
        showError('email', 'Please enter a valid email address');
        valid = false;
      }

      if (!password) {
        showError('password', 'Password is required');
        valid = false;
      } else if (password.length < 8) {
        showError('password', 'Password must be at least 8 characters');
        valid = false;
      }

      if (!termsAccepted) {
        showError('terms', 'You must accept the terms to continue');
        valid = false;
      }

      if (!valid) return;

      // Process signup
      setLoading(true);

      try {
        // Sign up with Supabase Auth
        const { data: authData, error: authError } = await supabaseClient.auth.signUp({
          email: email.toLowerCase(),
          password: password,
          options: {
            data: {
              name: name,
              role: role,
            }
          }
        });

        if (authError) {
          setLoading(false);
          if (authError.message.includes('already registered')) {
            showError('email', 'An account with this email already exists');
          } else {
            showError('email', authError.message);
          }
          return;
        }

        if (authData.user) {
          // The database trigger will automatically create the user profile
          // Wait a moment for the trigger to complete, then fetch the profile
          setTimeout(async () => {
            try {
              // Fetch the user profile (created by trigger)
              const profile = await fetchUserProfile(authData.user.id);

              // If profile doesn't exist, create it in Supabase directly (no backend needed)
              if (!profile) {
                try {
                  const client = supabaseClient || window.supabaseClient;
                  if (client) {
                    await client.from('users').upsert({
                      id: authData.user.id,
                      email: authData.user.email,
                      name: name,
                      role: role,
                    }, { onConflict: 'id' });
                  }
                } catch (upsertErr) {
                  console.error('Error creating user profile via Supabase:', upsertErr);
                }
              }

              // Auto-login after signup
              const sessionData = {
                id: authData.user.id,
                userId: authData.user.id,
                email: authData.user.email,
                name: name,
                role: role,
                createdAt: authData.user.created_at,
              };

              saveSessionToStorage(sessionData);

              // Redirect immediately based on role
              redirectAfterAuth(role);
            } catch (error) {
              setLoading(false);
              showError('email', 'Account created but profile setup failed. Please try logging in.');
              console.error('Profile creation error:', error);
            }
          }, 500); // Wait 500ms for trigger to complete
        }
      } catch (error) {
        setLoading(false);
        showError('email', 'An error occurred during signup. Please try again.');
        console.error('Signup error:', error);
      }
    });
  }

  /**
   * Initialize Forgot Password Form
   */
  function initForgotPasswordForm() {
    const form = document.getElementById('forgot-password-form');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      if (!supabaseClient) {
        showError('email', 'Authentication service not available');
        return;
      }

      const email = document.getElementById('email').value.trim();

      clearErrors();

      // Validate
      if (!email) {
        showError('email', 'Email is required');
        return;
      } else if (!isValidEmail(email)) {
        showError('email', 'Please enter a valid email address');
        return;
      }

      setLoading(true);

      try {
        const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + '/reset-password.html',
        });

        if (error) {
          setLoading(false);
          showError('email', error.message);
          return;
        }

        // Show success
        setLoading(false);
        // Replace form with success message
        const container = form.closest('.auth-card');
        container.innerHTML = `
          <div class="auth-header">
            <div class="auth-brand-icon" style="margin: 0 auto 1.5rem;">CR</div>
            <h1 class="auth-title">Email Sent</h1>
            <p class="auth-subtitle">Check your email for the password recovery link.</p>
          </div>
          <div class="auth-footer">
            <p><a href="login.html" class="auth-link">Return to Sign In</a></p>
          </div>
        `;
      } catch (error) {
        setLoading(false);
        showError('email', 'An error occurred. Please try again.');
        console.error('Forgot password error:', error);
      }
    });
  }

  /**
   * Initialize Reset Password Form
   */
  function initResetPasswordForm() {
    const form = document.getElementById('reset-password-form');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      if (!supabaseClient) {
        showError('password', 'Authentication service not available');
        return;
      }

      const password = document.getElementById('password').value;

      clearErrors();

      // Validate
      if (!password) {
        showError('password', 'New password is required');
        return;
      } else if (password.length < 8) {
        showError('password', 'Password must be at least 8 characters');
        return;
      }

      setLoading(true);

      try {
        const { error } = await supabaseClient.auth.updateUser({
          password: password
        });

        if (error) {
          setLoading(false);
          showError('password', error.message);
          return;
        }

        // Show success
        setLoading(false);

        // Replace form with success message
        const container = form.closest('.auth-card');
        container.innerHTML = `
          <div class="auth-header">
            <div class="auth-brand-icon" style="margin: 0 auto 1.5rem; background: #10b981;">✓</div>
            <h1 class="auth-title">Password Updated</h1>
            <p class="auth-subtitle">Your password has been reset successfully.</p>
          </div>
          <div style="text-align: center; margin-top: 1.5rem;">
            <a href="login.html" class="btn btn-primary btn-full">Sign In with New Password</a>
          </div>
        `;

        // Clear session so they have to log in with new password
        await supabaseClient.auth.signOut();
        localStorage.removeItem('civic_resolve_session');

      } catch (error) {
        setLoading(false);
        showError('password', 'An error occurred. Please try again.');
        console.error('Reset password error:', error);
      }
    });
  }

  /**
   * Initialize password visibility toggle
   */
  function initPasswordToggle() {
    document.querySelectorAll('.password-toggle').forEach(btn => {
      // Remove any existing listeners to prevent duplicates
      const newBtn = btn.cloneNode(true);
      btn.parentNode.replaceChild(newBtn, btn);

      newBtn.addEventListener('click', function () {
        const wrapper = this.closest('.password-input-wrapper');
        const input = wrapper.querySelector('input');
        const showIcon = this.querySelector('.icon-show');
        const hideIcon = this.querySelector('.icon-hide');

        if (input.type === 'password') {
          input.type = 'text';
          showIcon.style.display = 'none';
          hideIcon.style.display = 'block';
        } else {
          input.type = 'password';
          showIcon.style.display = 'block';
          hideIcon.style.display = 'none';
        }
      });
    });
  }

  /**
   * Initialize auth guard for protected pages
   */
  function initAuthGuard() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    // Public pages (include both .html and clean URLs for Vercel: /login, /signup)
    const publicPages = [
      'login.html', 'login',
      'signup.html', 'signup',
      'forgot-password.html', 'forgot-password',
      'reset-password.html', 'reset-password',
      'index.html', 'index', ''
    ];
    const authPages = [
      'login.html', 'login',
      'signup.html', 'signup',
      'forgot-password.html', 'forgot-password'
    ];
    const session = getSession();

    // Keep login/signup pages visible immediately to prevent flicker (no hide then show)
    if (publicPages.includes(currentPage)) {
      document.body.style.visibility = 'visible';
    }

    // If on auth page and already logged in, redirect
    // EXCEPTION: reset-password page might be clicked while logged in from another session, allow it?
    // Usually best to allow reset-password access even if logged in, but typically it opens in new context.
    // For now, redirect only from login/signup/forgot
    if (authPages.includes(currentPage) && session && currentPage !== 'reset-password.html') {
      redirectAfterAuth(session.role);
      return;
    }

    // If on protected page and not logged in, redirect to login immediately
    if (!publicPages.includes(currentPage) && !session) {
      // Skip redirect if we are in the middle of logging out
      if (sessionStorage.getItem('civic_logging_out') === '1') {
        sessionStorage.removeItem('civic_logging_out');
        return;
      }
      document.body.style.visibility = 'hidden';
      // Store intended destination only if allowlisted (OAuth-safe, no open redirect)
      if (isAllowedRedirect(currentPage)) {
        sessionStorage.setItem('civic_redirect', currentPage);
      }
      window.location.replace('login.html');
      return;
    }

    // Worker portal is only accessible to worker role
    if (currentPage === 'worker.html' || currentPage === 'worker') {
      if (!session || session.role !== 'worker') {
        document.body.style.visibility = 'hidden';
        window.location.replace(session ? 'dashboard.html' : 'login.html');
        return;
      }
    }

    // Authority portal is only accessible to authority role users seeking the specific admin email
    if (currentPage === 'authority.html' || currentPage === 'authority') {
      const allowedAdminEmail = 'tanmay365210mogabeera@gmail.com';
      if (!session || session.role !== 'authority' || session.email !== allowedAdminEmail) {
        // Hide page content immediately
        document.body.style.visibility = 'hidden';
        window.location.replace(session ? 'dashboard.html' : 'login.html');
        return;
      }
    }

    // Worker users can ONLY access worker portal - redirect them if on other pages
    if (session && session.role === 'worker') {
      const workerOnlyPage = 'worker.html';
      const allowedForWorker = ['worker.html', 'worker', 'login.html', 'login'];
      if (!allowedForWorker.includes(currentPage)) {
        document.body.style.visibility = 'hidden';
        window.location.replace(workerOnlyPage);
        return;
      }
    }

    // Admin users can ONLY access authority portal - redirect them if on other pages
    if (session && session.role === 'authority') {
      const allowedAdminEmail = 'tanmay365210mogabeera@gmail.com';
      if (session.email !== allowedAdminEmail) {
        // Demote invalid authority users to dashboard (security fallback)
        window.location.replace('dashboard.html');
        return;
      }

      const adminOnlyPage = 'authority.html';
      const allowedForAdmin = ['authority.html', 'authority', 'login.html', 'login', 'signup.html', 'signup'];
      if (!allowedForAdmin.includes(currentPage)) {
        document.body.style.visibility = 'hidden';
        window.location.replace(adminOnlyPage);
        return;
      }
    }

    // Show page content (auth passed)
    document.body.style.visibility = 'visible';

    // Hide Authority Portal link for non-admin users
    hideAuthorityLinkForNonAdmin(session);

    // Update navigation based on auth state
    if (session) {
      updateNavigation(session);
    } else {
      addAuthButtons();
    }
  }

  /**
   * Hide Authority Portal link from navigation for non-admin users
   */
  function hideAuthorityLinkForNonAdmin(session) {
    // Hide authority links if user is not the specific admin
    const allowedAdminEmail = 'tanmay365210mogabeera@gmail.com';
    const isAuthority = session && session.role === 'authority' && session.email === allowedAdminEmail;

    document.querySelectorAll('a[href="authority.html"], a[href="/authority"]').forEach(link => {
      const menuItem = link.closest('.nav-menu-item') || link.parentElement;
      if (menuItem && !isAuthority) {
        menuItem.style.display = 'none';
      }
    });
  }

  /**
   * Add Sign In/Sign Up buttons when user is not logged in
   */
  function addAuthButtons() {
    const nav = document.querySelector('.nav-container');
    if (!nav) return;

    // Remove existing auth buttons if any
    const existingAuthButtons = nav.querySelector('.auth-buttons');
    if (existingAuthButtons) return;

    // Remove user menu if it exists
    const existingUserMenu = nav.querySelector('.user-menu');
    if (existingUserMenu) {
      existingUserMenu.remove();
    }

    // Create auth buttons container
    const authButtons = document.createElement('div');
    authButtons.className = 'auth-buttons';
    authButtons.innerHTML = `
      <a href="login.html" class="btn btn-outline btn-sm nav-auth-btn">Sign In</a>
      <a href="signup.html" class="btn btn-primary btn-sm nav-auth-btn">Sign Up</a>
    `;

    nav.appendChild(authButtons);
  }

  /**
   * Update navigation with user info
   */
  function updateNavigation(session) {
    // Add user menu to navigation if not on auth pages
    const nav = document.querySelector('.nav-container');
    if (!nav) return;

    // Remove auth buttons if they exist
    const existingAuthButtons = nav.querySelector('.auth-buttons');
    if (existingAuthButtons) {
      existingAuthButtons.remove();
    }

    // Check if user menu already exists
    if (nav.querySelector('.user-menu')) return;

    const userMenu = document.createElement('div');
    userMenu.className = 'user-menu';
    userMenu.innerHTML = `
      <button class="user-menu-btn" data-testid="button-user-menu">
        <span class="user-avatar">${getInitials(session.name)}</span>
        <span class="user-name">${session.name}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>
      <div class="user-dropdown" hidden>
        <div class="user-dropdown-header">
          <span class="user-dropdown-name">${session.name}</span>
          <span class="user-dropdown-email">${session.email}</span>
          <span class="user-dropdown-role">${session.role === 'authority' ? 'Authority' : 'Citizen'}</span>
        </div>
        <div class="user-dropdown-divider"></div>
        <a href="dashboard.html" class="user-dropdown-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
          Dashboard
        </a>
        ${session.role === 'authority' ? `
        <a href="authority.html" class="user-dropdown-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
          Authority Portal
        </a>
        ` : ''}
        <button class="user-dropdown-item logout-btn" data-testid="button-logout">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          Sign Out
        </button>
      </div>
    `;

    nav.appendChild(userMenu);

    // Toggle dropdown
    const menuBtn = userMenu.querySelector('.user-menu-btn');
    const dropdown = userMenu.querySelector('.user-dropdown');

    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.hidden = !dropdown.hidden;
    });

    // Close on outside click
    document.addEventListener('click', () => {
      dropdown.hidden = true;
    });

    // Logout
    userMenu.querySelector('.logout-btn').addEventListener('click', () => {
      logout();
    });
  }

  /**
   * Redirect after authentication (OAuth-safe: allowlisted paths only, no open redirects)
   */
  function redirectAfterAuth(role) {
    var redirect = sessionStorage.getItem('civic_redirect');
    sessionStorage.removeItem('civic_redirect');

    var safeRedirect = getSafeRedirectUrl(redirect);

    setTimeout(function () {
      if (safeRedirect && safeRedirect !== 'index.html' && safeRedirect !== '') {
        window.location.replace(safeRedirect);
        return;
      }

      if (role === 'authority') {
        window.location.replace('authority.html');
      } else if (role === 'worker') {
        window.location.replace('worker.html');
      } else {
        window.location.replace('dashboard.html');
      }
    }, 50);
  }

  /**
   * Logout user
   */
  async function logout() {
    // Set flag FIRST so initAuthGuard won't re-redirect during page transition
    sessionStorage.setItem('civic_logging_out', '1');

    // Clear localStorage session immediately
    localStorage.removeItem('civic_resolve_session');
    localStorage.removeItem('worker_session');
    sessionStorage.removeItem('civic_redirect');

    // Sign out from Supabase (try both module-level and window client)
    const client = supabaseClient || window.supabaseClient;
    if (client) {
      try {
        await client.auth.signOut();
      } catch (error) {
        console.error('Logout error:', error);
      }
    }

    // Redirect to login
    window.location.replace('login.html');
  }

  /**
   * Get current session
   */
  function getSession() {
    try {
      const session = localStorage.getItem('civic_resolve_session');
      return session ? JSON.parse(session) : null;
    } catch {
      return null;
    }
  }

  /**
   * Save session to localStorage (for UI purposes)
   */
  function saveSessionToStorage(session) {
    localStorage.setItem('civic_resolve_session', JSON.stringify(session));
  }

  /**
   * Show form error
   */
  function showError(fieldId, message) {
    const errorEl = document.getElementById(`${fieldId}-error`);
    const inputEl = document.getElementById(fieldId);

    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.add('visible');
    }
    if (inputEl) {
      inputEl.classList.add('error');
    }
  }

  /**
   * Clear all form errors
   */
  function clearErrors() {
    document.querySelectorAll('.form-error').forEach(el => {
      el.textContent = '';
      el.classList.remove('visible');
    });
    document.querySelectorAll('.form-input.error').forEach(el => {
      el.classList.remove('error');
    });
  }

  /**
   * Set loading state
   */
  function setLoading(loading) {
    const btn = document.querySelector('button[type="submit"]');
    if (!btn) return;

    const textEl = btn.querySelector('.btn-text');
    const loadingEl = btn.querySelector('.btn-loading');

    if (loading) {
      btn.disabled = true;
      if (textEl) textEl.style.display = 'none';
      if (loadingEl) loadingEl.style.display = 'flex';
    } else {
      btn.disabled = false;
      if (textEl) textEl.style.display = 'block';
      if (loadingEl) loadingEl.style.display = 'none';
    }
  }

  /**
   * Animate auth card on load
   */
  function animateAuthCard() {
    if (typeof gsap === 'undefined') return;

    const card = document.querySelector('.auth-card');
    if (!card) return;

    gsap.fromTo(card,
      { opacity: 0, y: 30, scale: 0.98 },
      { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'power2.out' }
    );

    gsap.fromTo('.form-group',
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.4, stagger: 0.1, delay: 0.2 }
    );
  }

  // Utility functions
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function getInitials(name) {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substr(0, 2);
  }

  // Initialize when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Public API
  return {
    getSession,
    logout,
    isAuthenticated: () => !!getSession()
  };

})();

// Make globally available
window.CivicAuth = CivicAuth;
