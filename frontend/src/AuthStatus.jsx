import { useEffect, useState } from 'react';

export default function AuthStatus() {
    const [user, setUser] = useState(null);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        fetch('/api/auth/me')
            .then((response) => (response.ok ? response.json() : null))
            .then(setUser)
            .catch(() => setUser(null))
            .finally(() => setLoaded(true));
    }, []);

    async function handleLogout() {
        try {
            const response = await fetch('/api/auth/logout', {
                method: 'POST'
            });

            if (!response.ok) {
                throw new Error('Logout failed');
            }

            setUser(null);
            window.location.href = '/';
        } catch (error) {
            console.error('Logout failed:', error);
        }
    }

    if (!loaded) return null;

    return (
        <div className="auth-status">
            {user ? (
                <>
                    <a href="/account">{user.preferredName} ({user.role.toLowerCase()})</a>
                    <button type="button" onClick={handleLogout}>Log out</button>
                </>
            ) : (
                <a href="/login">Log in</a>
            )}
        </div>
    );
}