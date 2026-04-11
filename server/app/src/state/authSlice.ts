import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getApiURL } from "./util";

interface AuthState {
  isAuthenticated: boolean;
  user: string | null;
  isAdmin: boolean;
  isLoading: boolean;
  error: string | null;
  isCheckingAuth: boolean;
  isInitialized: boolean;
}

const initialState: AuthState = {
  isAuthenticated: false,
  user: null,
  isAdmin: false,
  isLoading: false,
  error: null,
  isCheckingAuth: true,
  isInitialized: true,
};

const authApiUrl = (path: string): string => {
  const url = getApiURL();
  url.pathname += `api/${path}`;
  return url.href;
};

export const checkAuth = createAsyncThunk(
  "auth/checkAuth",
  async (_, { rejectWithValue }) => {
    try {
      // 1. Check if the system is initialized
      const statusRes = await fetch(authApiUrl("auth/status"));
      const { initialized } = await statusRes.json();

      // 2. Check if the user is authenticated
      const res = await fetch(authApiUrl("me"), {
        credentials: "include",
      });

      if (!res.ok) {
        return { authenticated: false, initialized };
      }

      const data = await res.json();
      return { 
        authenticated: true, 
        username: data.username, 
        isAdmin: data.isAdmin,
        initialized 
      };
    } catch {
      return rejectWithValue("Network error");
    }
  }
);

export const login = createAsyncThunk(
  "auth/login",
  async (
    { username, password }: { username: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      const res = await fetch(authApiUrl("login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const data = await res.json();
        return rejectWithValue(data.error || "Login failed");
      }
      const data = await res.json();
      return { username: data.username, isAdmin: data.isAdmin };
    } catch {
      return rejectWithValue("Network error");
    }
  }
);

export const register = createAsyncThunk(
  "auth/register",
  async (
    { username, password }: { username: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      const res = await fetch(authApiUrl("register"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const data = await res.json();
        return rejectWithValue(data.error || "Registration failed");
      }
      const data = await res.json();
      return data.username as string;
    } catch {
      return rejectWithValue("Network error");
    }
  }
);

export const logout = createAsyncThunk("auth/logout", async () => {
  await fetch(authApiUrl("logout"), {
    method: "POST",
    credentials: "include",
  });
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // checkAuth
    builder.addCase(checkAuth.pending, (state) => {
      state.isCheckingAuth = true;
    });
    builder.addCase(checkAuth.fulfilled, (state, action) => {
      const { authenticated, username, isAdmin, initialized } = action.payload as any;
      state.isAuthenticated = authenticated;
      state.user = username || null;
      state.isAdmin = isAdmin || false;
      state.isInitialized = initialized;
      state.isCheckingAuth = false;
    });
    builder.addCase(checkAuth.rejected, (state) => {
      state.isAuthenticated = false;
      state.user = null;
      state.isAdmin = false;
      state.isCheckingAuth = false;
    });

    // login
    builder.addCase(login.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(login.fulfilled, (state, action) => {
      state.isAuthenticated = true;
      state.user = action.payload.username;
      state.isAdmin = action.payload.isAdmin;
      state.isLoading = false;
      state.error = null;
    });
    builder.addCase(login.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });

    // register
    builder.addCase(register.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(register.fulfilled, (state, action) => {
      state.isLoading = false;
      state.error = null;
    });
    builder.addCase(register.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });

    // logout
    builder.addCase(logout.fulfilled, (state) => {
      state.isAuthenticated = false;
      state.user = null;
      state.isAdmin = false;
    });
  },
});

export const { clearError } = authSlice.actions;
export default authSlice.reducer;
