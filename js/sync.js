/* =========================================================
   MessMate2.0 — Zero-Config Per-Gmail Firebase Cloud Sync
   Strict isolation: /users/{uid}/appData/main
   Anti-wipe guard: Always pulls cloud BEFORE allowing writes.
   ========================================================= */

window.MM = window.MM || {};

MM.sync = {
  app: null,
  auth: null,
  db: null,
  user: null,
  unsubDoc: null,
  initialCloudLoaded: false,
  pushTimer: null,
  status: 'local', // 'local' | 'connecting' | 'syncing' | 'synced' | 'error'
  statusText: 'Local Mode',
  fbModules: null,

  setStatus(status, text) {
    this.status = status;
    this.statusText = text;
    const pill = document.getElementById('sync-pill');
    const pillText = document.getElementById('sync-pill-text');
    if (pill) {
      pill.className = 'sync-pill ' + status;
    }
    if (pillText) {
      pillText.textContent = text;
    }
  },

  async loadFirebaseSDK() {
    if (this.fbModules) return this.fbModules;
    const [appMod, authMod, fsMod] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js')
    ]);
    this.fbModules = { appMod, authMod, fsMod };
    return this.fbModules;
  },

  async init() {
    const cfg = MM.getFirebaseConfig();
    if (!cfg) {
      this.setStatus('local', 'Local Mode');
      return false;
    }

    try {
      this.setStatus('connecting', 'Ready to Sync');
      const { appMod, authMod, fsMod } = await this.loadFirebaseSDK();

      const existingApps = appMod.getApps();
      if (existingApps.length > 0) {
        this.app = existingApps[0];
      } else {
        this.app = appMod.initializeApp(cfg);
      }

      this.auth = authMod.getAuth(this.app);
      this.db = fsMod.getFirestore(this.app);

      authMod.onAuthStateChanged(this.auth, async (user) => {
        if (user) {
          this.user = user;
          await this.onSignedIn(user);
        } else {
          this.onSignedOut();
        }
      });
      return true;
    } catch (err) {
      console.error('Firebase init failed:', err);
      this.setStatus('local', 'Local Mode');
      return false;
    }
  },

  async signInWithGoogle() {
    const cfg = MM.getFirebaseConfig();
    if (!cfg) {
      MM.toast('Cloud sync service unavailable.', true);
      return;
    }
    try {
      if (!this.auth) {
        const ok = await this.init();
        if (!ok) return;
      }
      const { authMod } = await this.loadFirebaseSDK();
      const provider = new authMod.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await authMod.signInWithPopup(this.auth, provider);
      MM.toast('Signed in with Google!');
    } catch (err) {
      console.error('Google Sign-In error:', err);
      let msg = err.message || 'Sign-in failed';
      if (err.code === 'auth/unauthorized-domain') {
        msg = 'Authorize this domain in Firebase Auth or use Local Mode.';
      }
      MM.toast(msg, true);
    }
  },

  async signOut() {
    // Anti-wipe: cancel any pending writes and stop listener BEFORE signing out
    if (this.pushTimer) {
      clearTimeout(this.pushTimer);
      this.pushTimer = null;
    }
    if (this.unsubDoc) {
      this.unsubDoc();
      this.unsubDoc = null;
    }
    this.initialCloudLoaded = false;

    try {
      if (this.auth && this.fbModules) {
        await this.fbModules.authMod.signOut(this.auth);
      }
      this.user = null;
      this.setStatus('local', 'Local Mode');
      MM.toast('Signed out safely. Local data kept intact.');
      if (MM.render) MM.render();
    } catch (err) {
      console.error('Sign out error:', err);
      MM.toast('Sign out failed.', true);
    }
  },

  getUserDocRef(uid) {
    const { fsMod } = this.fbModules;
    return fsMod.doc(this.db, 'users', uid, 'appData', 'main');
  },

  async onSignedIn(user) {
    this.initialCloudLoaded = false;
    this.setStatus('syncing', 'Loading Cloud...');

    try {
      const { fsMod } = this.fbModules;
      const docRef = this.getUserDocRef(user.uid);

      // Step 1 (Anti-Wipe Guard): Fetch existing cloud data BEFORE enabling any writes
      const snap = await fsMod.getDoc(docRef);

      if (snap.exists() && snap.data() && snap.data().payload) {
        const cloudState = MM.normalizeState(snap.data().payload);
        MM.saveSnapshot();
        MM.state = cloudState;
        MM.saveState({ skipCloud: true, reRender: true });
        this.initialCloudLoaded = true;
        this.setStatus('synced', user.email.split('@')[0]);
        MM.toast('Cloud data loaded for ' + user.email);
      } else {
        this.initialCloudLoaded = true;
        await this.pushNow(true);
        MM.toast('Cloud backup initialized for ' + user.email);
      }

      // Step 2: Live listener for updates from other devices
      if (this.unsubDoc) this.unsubDoc();
      this.unsubDoc = fsMod.onSnapshot(docRef, (docSnap) => {
        if (!docSnap.exists() || !docSnap.data() || !docSnap.data().payload) return;
        const remote = docSnap.data().payload;
        if (remote.updatedAt && remote.updatedAt > (MM.state.updatedAt || 0)) {
          MM.state = MM.normalizeState(remote);
          MM.saveState({ skipCloud: true, reRender: true });
          this.setStatus('synced', user.email.split('@')[0]);
        }
      }, (err) => {
        console.error('Snapshot listener error:', err);
        this.setStatus('error', 'Sync Error');
      });

      if (MM.render) MM.render();
    } catch (err) {
      console.error('Cloud load error:', err);
      this.setStatus('error', 'Sync Error');
      MM.toast('Could not load cloud data.', true);
    }
  },

  onSignedOut() {
    if (this.unsubDoc) {
      this.unsubDoc();
      this.unsubDoc = null;
    }
    this.user = null;
    this.initialCloudLoaded = false;
    this.setStatus('local', 'Local Mode');
    if (MM.render) MM.render();
  },

  schedulePush() {
    if (!this.user || !this.initialCloudLoaded) return;
    if (this.pushTimer) clearTimeout(this.pushTimer);
    this.setStatus('syncing', 'Syncing...');
    this.pushTimer = setTimeout(() => {
      this.pushNow(false);
    }, 650);
  },

  async pushNow(silent = false) {
    if (!this.user || !this.initialCloudLoaded || !this.fbModules) return;
    try {
      this.setStatus('syncing', 'Syncing...');
      const { fsMod } = this.fbModules;
      const docRef = this.getUserDocRef(this.user.uid);
      await fsMod.setDoc(docRef, {
        email: this.user.email || '',
        updatedAt: MM.state.updatedAt || Date.now(),
        payload: JSON.parse(JSON.stringify(MM.state))
      }, { merge: true });
      this.setStatus('synced', this.user.email.split('@')[0]);
      if (!silent) MM.toast('Synced to Google Cloud!');
    } catch (err) {
      console.error('Cloud push failed:', err);
      this.setStatus('error', 'Sync Error');
      MM.toast('Cloud sync failed. Local copy is safe.', true);
    }
  },

  async pullNow() {
    if (!this.user || !this.fbModules) return;
    try {
      this.setStatus('syncing', 'Pulling...');
      const { fsMod } = this.fbModules;
      const snap = await fsMod.getDoc(this.getUserDocRef(this.user.uid));
      if (snap.exists() && snap.data() && snap.data().payload) {
        MM.saveSnapshot();
        MM.state = MM.normalizeState(snap.data().payload);
        MM.saveState({ skipCloud: true, reRender: true });
        this.setStatus('synced', this.user.email.split('@')[0]);
        MM.toast('Pulled latest data from Google Cloud!');
      } else {
        MM.toast('No cloud backup found yet for this Gmail.');
        this.setStatus('synced', this.user.email.split('@')[0]);
      }
    } catch (err) {
      console.error('Pull failed:', err);
      this.setStatus('error', 'Sync Error');
      MM.toast('Cloud pull failed.', true);
    }
  }
};
