import { createContext, useContext, useEffect, useState } from "react";
import API from "../api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  // The token lives in React state (so the app updates when it changes)
  // and in localStorage (so it survives a page refresh).
  const [token, setToken] = useState(() => localStorage.getItem("token"));

  // api.js fires this event when the server rejects the token (401)
  useEffect(() => {
    const handleExpired = () => {
      setToken(null);
      setUser(null);
    };

    window.addEventListener("auth:expired", handleExpired);
    return () => window.removeEventListener("auth:expired", handleExpired);
  }, []);

  const login = async (email, password) => {
    const response = await API.post("/auth/login", {
      email: email.trim().toLowerCase(),
      password: password,
    });

    const newToken = response.data.access_token;

    if (!newToken) {
      throw new Error("Login token was not received.");
    }

    // Save token (storage + state)
    localStorage.setItem("token", newToken);
    setToken(newToken);

    return newToken;
  };

  const signup = async (name, email, password) => {
    const response = await API.post("/auth/signup", {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: password,
    });

    return response.data;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, setUser, token, login, signup, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}