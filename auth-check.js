// auth-check.js - Authentication check for all protected pages
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { app } from "./firebase-config.js";

const auth = getAuth(app);
const db = getFirestore(app);

// Global user object to store current user data
export let currentUser = null;
export let currentUserData = null;

// Function to check authentication - returns promise that resolves when auth is checked
export function checkAuthentication() {
    return new Promise((resolve, reject) => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            unsubscribe(); // Unsubscribe after first check
            
            if (!user) {
                // User not logged in - redirect to login page
                window.location.href = 'login.html';
                reject(new Error('Not authenticated'));
            } else {
                // User is logged in - fetch their data
                try {
                    const userDocRef = doc(db, "users", user.uid);
                    const userDoc = await getDoc(userDocRef);
                    
                    currentUser = user;
                    
                    if (userDoc.exists()) {
                        currentUserData = userDoc.data();
                    } else {
                        // Create minimal user data if document doesn't exist
                        currentUserData = {
                            uid: user.uid,
                            name: user.displayName || 'User',
                            email: user.email,
                            role: 'patient'
                        };
                    }
                    
                    // Store in localStorage for quick access
                    localStorage.setItem('arogya-user-id', user.uid);
                    localStorage.setItem('arogya-user-email', user.email);
                    if (currentUserData.role) {
                        localStorage.setItem('arogya-role', currentUserData.role);
                    }
                    
                    // Update navbar UI
                    updateNavbarAuthUI();
                    
                    resolve({ user, userData: currentUserData });
                } catch (error) {
                    console.error('Error fetching user data:', error);
                    reject(error);
                }
            }
        });
    });
}

// Function to check if user is logged in without protecting page
export function checkAuthenticationOptional() {
    return new Promise((resolve) => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            unsubscribe();
            
            if (user) {
                try {
                    const userDocRef = doc(db, "users", user.uid);
                    const userDoc = await getDoc(userDocRef);
                    
                    currentUser = user;
                    
                    if (userDoc.exists()) {
                        currentUserData = userDoc.data();
                    } else {
                        currentUserData = {
                            uid: user.uid,
                            name: user.displayName || 'User',
                            email: user.email,
                            role: 'patient'
                        };
                    }
                    
                    localStorage.setItem('arogya-user-id', user.uid);
                    localStorage.setItem('arogya-user-email', user.email);
                    if (currentUserData.role) {
                        localStorage.setItem('arogya-role', currentUserData.role);
                    }
                    
                    updateNavbarAuthUI();
                    resolve({ user, userData: currentUserData });
                } catch (error) {
                    console.error('Error fetching user data:', error);
                    resolve(null);
                }
            } else {
                resolve(null);
            }
        });
    });
}

// Update navbar UI based on auth state
export function updateNavbarAuthUI() {
    const authContainer = document.getElementById('auth-container');
    if (!authContainer) return;
    
    if (currentUser && currentUserData) {
        // User is logged in - show user info and logout button
        authContainer.innerHTML = `
            <div style="display: flex; align-items: center; gap: 1rem;">
                <div style="display: flex; flex-direction: column; align-items: flex-end;">
                    <span style="font-weight: 600; color: var(--text-primary);">
                        ${currentUserData.name || currentUser.displayName || 'User'}
                    </span>
                    <span style="font-size: 0.85rem; color: var(--text-secondary);">
                        ${currentUserData.role || 'patient'}
                    </span>
                </div>
                <button onclick="window.logoutUser()" class="btn btn-danger" style="padding: 8px 16px; font-size: 0.9rem; margin: 0;">
                    <i class="fas fa-sign-out-alt"></i> Logout
                </button>
            </div>
        `;
    } else {
        // User is not logged in - show login button
        authContainer.innerHTML = `
            <a href="login.html" class="btn btn-primary">
                <i class="fas fa-sign-in-alt"></i> Login
            </a>
        `;
    }
}

// Logout function
export async function logout() {
    try {
        await auth.signOut();
        localStorage.removeItem('arogya-user-id');
        localStorage.removeItem('arogya-user-email');
        localStorage.removeItem('arogya-role');
        currentUser = null;
        currentUserData = null;
        window.location.href = 'login.html';
    } catch (error) {
        console.error('Error logging out:', error);
    }
}

// Make logout available globally
window.logoutUser = logout;

// Get current auth instance
export function getAuthInstance() {
    return auth;
}

// Get current database instance
export function getDatabaseInstance() {
    return db;
}
