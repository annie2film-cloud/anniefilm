// Google sign-in and post storage. The key only names the project; the Firebase rules decide who may write.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore-lite.js';
const app = initializeApp({ apiKey: 'AIzaSyAQ_S-oav5noZdNgffO-dUBrqsBXV3usB0', authDomain: 'anniefilm-cloud.firebaseapp.com', projectId: 'anniefilm-cloud', appId: '1:767793405103:web:88cd85d79d2252182d085a' });
const auth = getAuth(app), db = getFirestore(app);
auth.languageCode = 'ko';
const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: 'select_account' });
export const login = () => signInWithPopup(auth, google);
export const logout = () => signOut(auth);
export const onUser = (f) => onAuthStateChanged(auth, f);
// readable only by the admin account
export const isAdmin = async () => { try { await getDoc(doc(db, 'admin', 'check')); return true; } catch (e) { if (e.code === 'permission-denied') return false; throw e; } };
export const all = async (kind) => (await getDocs(collection(db, kind))).docs.map((d) => ({ id: d.id, ...d.data() }));
export const onePhoto = async (id) => (await getDoc(doc(db, 'photos', id))).data()?.data;
export const save = (kind, id, data) => setDoc(doc(db, kind, id), data);
export const remove = (kind, id) => deleteDoc(doc(db, kind, id));
export const allPosts = () => all('posts');
