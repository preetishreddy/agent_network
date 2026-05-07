"use client";

import React, { createContext, useContext, useState } from "react";

interface User {
  id: string;
  name: string;
  email: string;
  companyName: string;
}

interface MockContextType {
  user: User | null;
  login: () => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const MockContext = createContext<MockContextType | undefined>(undefined);

export function MockProvider({ children }: { children: React.ReactNode }) {
  // Default to logged-in AcmeCo user for UI development
  const [user, setUser] = useState<User | null>({
    id: "user-1",
    name: "Ops Manager",
    email: "ops@acmeco.demo",
    companyName: "AcmeCo",
  });

  const login = () => {
    setUser({
      id: "user-1",
      name: "Ops Manager",
      email: "ops@acmeco.demo",
      companyName: "AcmeCo",
    });
  };

  const logout = () => setUser(null);

  return (
    <MockContext.Provider
      value={{
        user,
        login,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </MockContext.Provider>
  );
}

export function useMockAuth() {
  const context = useContext(MockContext);
  if (context === undefined) {
    throw new Error("useMockAuth must be used within a MockProvider");
  }
  return context;
}
