import { createContext, useCallback, useContext, useEffect, useState } from "react";
import axiosInstance, { setAccessToken } from "../api/axiosInstance";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accessToken, setTokenState] = useState(null);
  const [loading, setLoading] = useState(true);

  const syncToken = useCallback((token) => {
    setAccessToken(token);
    setTokenState(token || null);
  }, []);

  const fetchMe = useCallback(async () => {
    const res = await axiosInstance.get("/api/auth/me");
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const initAuth = useCallback(async () => {
    try {
      const refreshRes = await axiosInstance.post("/api/auth/refresh");
      const token = refreshRes.data?.accessToken;
      if (token) {
        syncToken(token);
        await fetchMe();
      } else {
        syncToken(null);
        setUser(null);
      }
    } catch {
      syncToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [fetchMe, syncToken]);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  const login = async ({ email, password }) => {
    const res = await axiosInstance.post("/api/auth/login", { email, password });
    syncToken(res.data.accessToken);
    const fullUser = await fetchMe();
    return fullUser;
  };

  const registerOrg = async ({ name, email, password, orgName }) => {
    const res = await axiosInstance.post("/api/auth/register-org", {
      name,
      email,
      password,
      orgName,
    });
    syncToken(res.data.accessToken);
    const fullUser = await fetchMe();
    return { user: fullUser, organisation: res.data.organisation };
  };

  const joinOrg = async ({ name, email, password, inviteCode }) => {
    const res = await axiosInstance.post("/api/auth/join-org", {
      name,
      email,
      password,
      inviteCode,
    });
    syncToken(res.data.accessToken);
    const fullUser = await fetchMe();
    return fullUser;
  };

  const logout = async () => {
    try {
      await axiosInstance.post("/api/auth/logout");
    } finally {
      syncToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        loading,
        login,
        registerOrg,
        joinOrg,
        logout,
        refreshUser: fetchMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
};
