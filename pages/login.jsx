import React, { useState } from 'react';

const API_BASE_URL = 'http://localhost:4000/api';

const AUTH_STYLES = {
  container: "bg-gray-800/80 backdrop-blur-md rounded-xl p-10 max-w-md w-full shadow-2xl border border-gray-700/50 animate-fadeInUp",
  heading: "text-3xl font-bold mb-8 text-blue-400 drop-shadow-lg",
  input: "w-full p-3.5 rounded-xl border border-gray-700 bg-gray-900/50 text-white placeholder-gray-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition duration-200 transform hover:scale-[1.005]",
  cta: "bg-gradient-to-r from-blue-500 to-cyan-500 text-gray-900 font-extrabold py-3 rounded-full cursor-pointer transition duration-300 transform hover:-translate-y-1 shadow-lg shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed",
  link: "text-blue-400 font-semibold hover:text-blue-300 hover:underline transition duration-200"
};

const PageHead = ({ title }) => {
  if (typeof document !== 'undefined') {
    document.title = title;
  }
  return null;
};

const GlowBackground = () => (
    <div className="absolute inset-0 overflow-hidden -z-10">
        <div className="absolute w-72 h-72 rounded-full bg-blue-500/10 filter blur-3xl opacity-70 top-1/4 left-1/4 animate-pulse-slow"></div>
        <div className="absolute w-64 h-64 rounded-full bg-cyan-500/10 filter blur-3xl opacity-70 bottom-1/4 right-1/4 animate-pulse-slow delay-1000"></div>
    </div>
);

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const navigateToDashboard = () => {
    console.log("Simulating navigation to /dashboard");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!email || !password) {
      setMessage("Please fill in all fields.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        const token = data.token;
        if (token) {
            localStorage.setItem('token', token);
        }
        setMessage("✅ Login successful! Redirecting to dashboard...");
        setTimeout(navigateToDashboard, 1500);
      } else {
        setMessage("❌ " + (data.message || "Login failed. Invalid credentials."));
      }
    } catch (err) {
      console.error("Login error:", err);
      setMessage("⚠️ Unable to connect to the server. Check your backend API status.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950 text-white p-4">
      <PageHead title="Login | ShoeVerse" />

      <GlowBackground />

      <div className={AUTH_STYLES.container}>
        <h2 className={AUTH_STYLES.heading}>Welcome Back</h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <input
            type="email"
            id="email"
            placeholder="Email Address"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={AUTH_STYLES.input}
          />
          <input
            type="password"
            id="password"
            placeholder="Password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={AUTH_STYLES.input}
          />
          <button
            type="submit"
            className={AUTH_STYLES.cta}
            disabled={isLoading}
          >
            {isLoading ? 'Authenticating...' : 'Login'}
          </button>
        </form>

        {message && (
          <p className={`mt-4 font-medium ${message.startsWith('✅') ? 'text-green-400' : 'text-red-400'}`}>
            {message}
          </p>
        )}

        <p className="mt-6 text-gray-400 text-sm">
          Don't have an account?
          <a href="/register" className={`ml-1 ${AUTH_STYLES.link}`}>Sign up</a>
        </p>
      </div>
    </div>
  );
}
